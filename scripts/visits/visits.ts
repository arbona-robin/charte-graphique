/**
 * The visits of the tool's two pages (#74), read from Cloudflare's analytics by `npm run visits`
 * (read-visits.ts), a local script that is never part of the site: the request to send, the report
 * made of the answer, and its lines of text. It holds no fetch, no clock and no environment, so
 * that the tests can give it the answers Cloudflare gives.
 *
 * The query was tried once, on 2026-12-18, against the real zone on the free plan, for the
 * portfolio's home page, in each of its two forms (status 200 alone, then 200 or 304): the tool's
 * pages had no address yet. It counts the requests
 * from visitors ("eyeball", not Cloudflare's own) for each page that the site answered with the page (200) or with
 * "not modified" (304, a browser that already holds it), by day, and what Cloudflare calls visits among them: requests whose referer is not the site itself.
 * Robots are counted too, so the figures are approximate, and the report says so.
 */

/** The pages whose visits are read, by their address on the site. */
const PAGES = [
  { name: 'French page', path: '/outils/charte-graphique/' },
  { name: 'English page', path: '/en/tools/brand-guide/' },
];

/** The days a report covers when none are asked for. */
const DEFAULT_DAYS = 30;
/**
 * The longest period one query may cover on the free plan, in days (Cloudflare's documentation,
 * read on 2026-12-18); the analytics keep at least 31 days.
 */
const MAX_DAYS = 30;
const DAY_MS = 86_400_000;
/** The most rows the answer may hold: two pages for each of the days at most, with room to spare. */
const ROW_LIMIT = 1000;

/** The GraphQL query: per day and page, the answered requests, the visits, and the sampling. */
const QUERY =
  'query($zone:string,$start:Time,$end:Time,$paths:[string!]){viewer{zones(filter:{zoneTag:$zone}){' +
  `httpRequestsAdaptiveGroups(limit:${ROW_LIMIT},orderBy:[date_ASC],filter:{datetime_geq:$start,datetime_lt:$end,` +
  'requestSource:"eyeball",clientRequestPath_in:$paths,edgeResponseStatus_in:[200,304]}){' +
  'count avg{sampleInterval} sum{visits} dimensions{date clientRequestPath}}}}}';

/** Where the answer's faults are said to come from. */
const SOURCE = "Cloudflare's analytics";
/** The HTTP statuses of a token Cloudflare refused. */
const TOKEN_REFUSED_STATUSES = [401, 403];

/** A page's figures on a day: requests answered 200 or 304, visits among them, and whether they were estimated from a sample. */
export type Day = { date: string; requests: number; visits: number; sampled: boolean };
/** A page's days with any request, in order, and its total over the period. */
export type PageVisits = {
  name: string;
  path: string;
  days: Day[];
  total: { requests: number; visits: number };
};
/** Each page's visits over the period. */
export type Report = { pages: PageVisits[] };
/** What went wrong, in plain words. */
export type Fault = { fault: string };
/** The instants a report covers: from the start, included, to the end, excluded. */
export type Period = { start: Date; end: Date };

/** The body of the POST that asks Cloudflare's GraphQL analytics for the pages' visits in a zone over a period. */
export function visitsRequest(zone: string, { start, end }: Period) {
  return {
    query: QUERY,
    variables: { zone, start: start.toISOString(), end: end.toISOString(), paths: PAGES.map(({ path }) => path) },
  };
}

/** The period of the given number of days that ends at the given moment. */
export function periodEnding(end: Date, days: number): Period {
  return { start: new Date(end.getTime() - days * DAY_MS), end };
}

/** The number of days asked for on the command line, thirty when none is given, or why it cannot be used. */
export function daysAsked(given: string | undefined): { days: number } | Fault {
  if (given === undefined) return { days: DEFAULT_DAYS };
  if (!/^\d+$/.test(given) || Number(given) < 1) {
    return { fault: `'${given}' is not a number of days: give one from 1 to ${MAX_DAYS}.` };
  }
  const days = Number(given);
  if (days > MAX_DAYS) {
    return {
      fault: `${days} days is more than the free plan's analytics answer for: give a number of days from 1 to ${MAX_DAYS}.`,
    };
  }
  return { days };
}

/** One row of the answer, as Cloudflare gives it. */
type Row = {
  count: number;
  avg: { sampleInterval: number };
  sum: { visits: number };
  dimensions: { date: string; clientRequestPath: string };
};
/** The answer of the GraphQL endpoint, as far as it is read. */
type Answer = {
  data?: { viewer?: { zones?: { httpRequestsAdaptiveGroups?: Row[] }[] } } | null;
  errors?: { message?: string }[] | null;
};

/** The messages of the errors an answer holds, joined into one sentence part, empty when it holds none. */
const errorMessages = (answer: Answer | undefined) =>
  (answer?.errors ?? [])
    .map(({ message }) => message)
    .filter(Boolean)
    .join('; ');

/**
 * The report made of Cloudflare's answer, its HTTP status and its body; or the fault, in plain words.
 * An answer without data or without the zone is a fault, never zero visits. A day without a row had
 * no request: it is left out, and the totals add up the days there are.
 */
export function readAnswer(status: number, body: string): Report | Fault {
  let answer: Answer | undefined;
  try {
    answer = JSON.parse(body) as Answer;
  } catch {
    answer = undefined;
  }
  const errors = errorMessages(answer);
  const because = errors ? `: ${errors}` : '';
  if (TOKEN_REFUSED_STATUSES.includes(status)) {
    return {
      fault:
        `${SOURCE} refused the request (HTTP ${status})${because}. ` +
        "Check that CLOUDFLARE_ANALYTICS_TOKEN is right and may read the zone's analytics.",
    };
  }
  if (status < 200 || status > 299) return { fault: `${SOURCE} answered with HTTP ${status}${because}.` };
  if (!answer) return { fault: `${SOURCE} answered with something other than JSON.` };
  if (errors) return { fault: `${SOURCE} refused the request: ${errors}` };
  if (!answer.data) return { fault: `${SOURCE} answered without any data.` };
  const zone = answer.data.viewer?.zones?.[0];
  if (!zone) {
    return {
      fault: `${SOURCE} found no zone for CLOUDFLARE_ZONE_ID: check the zone's id, and that the token can read its analytics.`,
    };
  }
  const rows = zone.httpRequestsAdaptiveGroups ?? [];
  return {
    pages: PAGES.map(({ name, path }) => {
      const days = rows
        .filter(({ dimensions }) => dimensions.clientRequestPath === path)
        .map(({ count, avg, sum, dimensions }) => ({
          date: dimensions.date,
          requests: count,
          visits: sum.visits,
          sampled: avg.sampleInterval > 1,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
      const total = {
        requests: days.reduce((sum, day) => sum + day.requests, 0),
        visits: days.reduce((sum, day) => sum + day.visits, 0),
      };
      return { name, path, days, total };
    }),
  };
}

/** The widths of the report's columns: the day, the requests and the visits, in characters. */
const DAY_WIDTH = 10;
const REQUESTS_WIDTH = 12;
const VISITS_WIDTH = 10;
/** What marks a day whose figures were estimated from a sample. */
const SAMPLED_MARK = '*';

/** An instant as the report shows it, to the minute: '2026-12-18 09:30'. */
const minute = (instant: Date) => instant.toISOString().slice(0, 16).replace('T', ' ');

/** A line of the table: the day's column, the requests, the visits, and the sample's mark if any. */
const tableLine = (day: string, requests: string | number, visits: string | number, sampled = false) =>
  `  ${day.padEnd(DAY_WIDTH)}${String(requests).padStart(REQUESTS_WIDTH)}${String(visits).padStart(VISITS_WIDTH)}` +
  (sampled ? `  ${SAMPLED_MARK}` : '');

/**
 * The report as lines of text: the period, each page's days and total, what each figure is, the
 * mark of sampled days when there are any, and last, that the figures are approximate.
 */
export function formatReport({ pages }: Report, { start, end }: Period): string[] {
  const lines = [
    `Visits to the tool's pages from ${minute(start)} to ${minute(end)} UTC, from Cloudflare's analytics.`,
    '',
  ];
  for (const { name, path, days, total } of pages) {
    lines.push(`${name}, ${path}`, tableLine('day', 'requests', 'visits'));
    if (!days.length) lines.push('  no request over the period');
    for (const { date, requests, visits, sampled } of days) lines.push(tableLine(date, requests, visits, sampled));
    lines.push(tableLine('total', total.requests, total.visits), '');
  }
  lines.push(
    'Requests: the requests for the page that the site answered, with the page (status 200) or by saying the browser',
    'already holds it (304). Visits: those of them that came from outside the site (their referer is not the site itself),',
    'as Cloudflare counts visits. A day not listed had no request. A change of language made in place asks for the other',
    'page too, to keep it for offline use, and counts as a request there.',
  );
  if (pages.some(({ days }) => days.some(({ sampled }) => sampled))) {
    lines.push(`${SAMPLED_MARK} Cloudflare estimated the figures of this day from a sample of its requests.`);
  }
  lines.push(
    '',
    'These figures are approximate: robots are counted among the visits, and Cloudflare may estimate the figures of a day from a sample of its requests.',
  );
  return lines;
}
