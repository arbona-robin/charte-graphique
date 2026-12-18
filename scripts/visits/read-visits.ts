/**
 * `npm run visits -- [days]` (#74): prints the visits of the tool's two pages over the last days,
 * thirty unless fewer are asked for, read from Cloudflare's analytics with the request and report
 * of visits.ts. It is a local script, never part of the site.
 *
 * The token and the zone's id come from the environment, CLOUDFLARE_ANALYTICS_TOKEN and
 * CLOUDFLARE_ZONE_ID, never from a file of this repository, which is public. The token needs only
 * the zone's Analytics Read permission. Any fault is said in plain words, and the script exits with 1.
 */
import { daysAsked, formatReport, periodEnding, readAnswer, visitsRequest } from './visits.ts';

/** Cloudflare's GraphQL analytics endpoint. */
const ENDPOINT = 'https://api.cloudflare.com/client/v4/graphql';
/** The longest the request may take before it counts as a fault. */
const TIMEOUT_MS = 30_000;

async function main(): Promise<number> {
  const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN;
  const zone = process.env.CLOUDFLARE_ZONE_ID;
  const missing = [
    token ? undefined : "CLOUDFLARE_ANALYTICS_TOKEN, an API token allowed to read the zone's analytics",
    zone ? undefined : "CLOUDFLARE_ZONE_ID, the id of arbona.app's zone, shown on its overview page in Cloudflare",
  ].filter(Boolean);
  if (!token || !zone) {
    console.error(`To read the visits, set in the environment, never in a file of this repository:`);
    for (const what of missing) console.error(`  ${what}`);
    return 1;
  }

  const asked = daysAsked(process.argv[2]);
  if ('fault' in asked) {
    console.error(asked.fault);
    return 1;
  }
  const period = periodEnding(new Date(), asked.days);

  let status: number;
  let body: string;
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(visitsRequest(zone, period)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    status = response.status;
    body = await response.text();
  } catch (error) {
    console.error(`Cloudflare's analytics could not be reached: ${(error as Error).message}`);
    return 1;
  }

  const report = readAnswer(status, body);
  if ('fault' in report) {
    console.error(report.fault);
    return 1;
  }
  for (const line of formatReport(report, period)) console.log(line);
  return 0;
}

process.exitCode = await main();
