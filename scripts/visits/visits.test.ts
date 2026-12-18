/**
 * The visits of the two pages (#74): the request `npm run visits` sends to Cloudflare's analytics,
 * and the report it makes of the answer. The answers below follow the shape Cloudflare returned on
 * 2026-12-18 for the real zone on the free plan, written out by hand with made-up figures.
 */
import { describe, expect, it } from 'vitest';
import { daysAsked, formatReport, periodEnding, readAnswer, visitsRequest, type Report } from './visits.ts';

const FRENCH = '/outils/charte-graphique/';
const ENGLISH = '/en/tools/brand-guide/';

/** One row of Cloudflare's answer: a page's requests and visits on a day. */
const row = (path: string, date: string, count: number, visits: number, sampleInterval = 1) => ({
  avg: { sampleInterval },
  count,
  dimensions: { clientRequestPath: path, date },
  sum: { visits },
});
const answer = (rows: unknown[]) =>
  JSON.stringify({ data: { viewer: { zones: [{ httpRequestsAdaptiveGroups: rows }] } }, errors: null });

const APPROXIMATE =
  'These figures are approximate: robots are counted among the visits, and Cloudflare may estimate the figures of a day from a sample of its requests.';

describe('the request', () => {
  it('asks for the two pages, between the start and the end, for the zone given', () => {
    const body = visitsRequest('zone-id', {
      start: new Date('2026-11-18T09:30:00Z'),
      end: new Date('2026-12-18T09:30:00Z'),
    });
    expect(body.variables).toEqual({
      zone: 'zone-id',
      start: '2026-11-18T09:30:00.000Z',
      end: '2026-12-18T09:30:00.000Z',
      paths: [FRENCH, ENGLISH],
    });
  });

  it('sends the query as it was tried on the real zone on 2026-12-18', () => {
    const { query } = visitsRequest('zone-id', {
      start: new Date('2026-11-18T00:00:00Z'),
      end: new Date('2026-12-18T00:00:00Z'),
    });
    // Copied from the request sent that day, which Cloudflare answered on the free plan: page views
    // answered with the page or with "not modified" (200, 304), from visitors ("eyeball"), by day and page.
    expect(query).toBe(
      'query($zone:string,$start:Time,$end:Time,$paths:[string!]){viewer{zones(filter:{zoneTag:$zone}){' +
        'httpRequestsAdaptiveGroups(limit:1000,orderBy:[date_ASC],filter:{datetime_geq:$start,datetime_lt:$end,' +
        'requestSource:"eyeball",clientRequestPath_in:$paths,edgeResponseStatus_in:[200,304]}){' +
        'count avg{sampleInterval} sum{visits} dimensions{date clientRequestPath}}}}}',
    );
  });
});

describe('the period', () => {
  it('ends at the moment given and starts the number of days before', () => {
    expect(periodEnding(new Date('2026-12-18T09:30:00Z'), 30)).toEqual({
      start: new Date('2026-11-18T09:30:00Z'),
      end: new Date('2026-12-18T09:30:00Z'),
    });
  });

  it('is thirty days when no number is given', () => {
    expect(daysAsked(undefined)).toEqual({ days: 30 });
  });

  it('takes a number of days from 1 to 30', () => {
    expect(daysAsked('7')).toEqual({ days: 7 });
    expect(daysAsked('1')).toEqual({ days: 1 });
    expect(daysAsked('30')).toEqual({ days: 30 });
  });

  it('refuses more than 30 days, the longest the free plan answers, in plain words', () => {
    expect(daysAsked('31')).toEqual({
      fault: "31 days is more than the free plan's analytics answer for: give a number of days from 1 to 30.",
    });
  });

  it('refuses what is not a whole number of days', () => {
    for (const given of ['0', '-3', '2.5', 'week', '']) {
      expect(daysAsked(given)).toEqual({ fault: `'${given}' is not a number of days: give one from 1 to 30.` });
    }
  });
});

describe('reading the answer', () => {
  it('gives each page its days and a total over the period', () => {
    const read = readAnswer(
      200,
      answer([
        row(FRENCH, '2026-12-11', 58, 49),
        row(ENGLISH, '2026-12-11', 4, 3),
        row(FRENCH, '2026-12-12', 117, 104),
      ]),
    );
    expect(read).toEqual({
      pages: [
        {
          name: 'French page',
          path: FRENCH,
          days: [
            { date: '2026-12-11', requests: 58, visits: 49, sampled: false },
            { date: '2026-12-12', requests: 117, visits: 104, sampled: false },
          ],
          total: { requests: 175, visits: 153 },
        },
        {
          name: 'English page',
          path: ENGLISH,
          days: [{ date: '2026-12-11', requests: 4, visits: 3, sampled: false }],
          total: { requests: 4, visits: 3 },
        },
      ],
    });
  });

  it('gives a page without any request no day and a total of zero', () => {
    const read = readAnswer(200, answer([row(FRENCH, '2026-12-11', 2, 1)]));
    expect(read).toMatchObject({
      pages: [{ path: FRENCH }, { path: ENGLISH, days: [], total: { requests: 0, visits: 0 } }],
    });
  });

  it('marks a day whose figures Cloudflare estimated from a sample', () => {
    const read = readAnswer(200, answer([row(FRENCH, '2026-12-11', 580, 490, 10)]));
    expect(read).toMatchObject({ pages: [{ days: [{ date: '2026-12-11', sampled: true }] }, {}] });
  });

  it('reports the errors Cloudflare gives, in its words', () => {
    const read = readAnswer(
      200,
      JSON.stringify({ data: null, errors: [{ message: 'not authorized for that account' }, { message: 'second' }] }),
    );
    expect(read).toEqual({
      fault: "Cloudflare's analytics refused the request: not authorized for that account; second",
    });
  });

  it('reports an answer without data as a fault, not as zero visits', () => {
    expect(readAnswer(200, JSON.stringify({ data: null, errors: null }))).toEqual({
      fault: "Cloudflare's analytics answered without any data.",
    });
  });

  it('reports a zone it does not find as a fault, not as zero visits', () => {
    expect(readAnswer(200, JSON.stringify({ data: { viewer: { zones: [] } }, errors: null }))).toEqual({
      fault:
        "Cloudflare's analytics found no zone for CLOUDFLARE_ZONE_ID: check the zone's id, and that the token can read its analytics.",
    });
  });

  it('reports a refused token by its HTTP status, with the errors given', () => {
    const body = JSON.stringify({ success: false, errors: [{ code: 10000, message: 'Authentication error' }] });
    expect(readAnswer(403, body)).toEqual({
      fault:
        "Cloudflare's analytics refused the request (HTTP 403): Authentication error. Check that CLOUDFLARE_ANALYTICS_TOKEN is right and may read the zone's analytics.",
    });
  });

  it('reports another HTTP status, even when the body is not JSON', () => {
    expect(readAnswer(502, '<html>Bad gateway</html>')).toEqual({
      fault: "Cloudflare's analytics answered with HTTP 502.",
    });
  });

  it('reports an answer that is not JSON', () => {
    expect(readAnswer(200, 'oops')).toEqual({
      fault: "Cloudflare's analytics answered with something other than JSON.",
    });
  });
});

describe('the report', () => {
  const period = { start: new Date('2026-11-18T09:30:00Z'), end: new Date('2026-12-18T09:30:00Z') };
  const report: Report = {
    pages: [
      {
        name: 'French page',
        path: FRENCH,
        days: [
          { date: '2026-12-11', requests: 58, visits: 49, sampled: false },
          { date: '2026-12-12', requests: 117, visits: 104, sampled: false },
        ],
        total: { requests: 175, visits: 153 },
      },
      { name: 'English page', path: ENGLISH, days: [], total: { requests: 0, visits: 0 } },
    ],
  };

  it('lists each page by day with its total, says what each figure is, and ends saying they are approximate', () => {
    expect(formatReport(report, period)).toEqual([
      "Visits to the tool's pages from 2026-11-18 09:30 to 2026-12-18 09:30 UTC, from Cloudflare's analytics.",
      '',
      'French page, /outils/charte-graphique/',
      '  day           requests    visits',
      '  2026-12-11          58        49',
      '  2026-12-12         117       104',
      '  total              175       153',
      '',
      'English page, /en/tools/brand-guide/',
      '  day           requests    visits',
      '  no request over the period',
      '  total                0         0',
      '',
      'Requests: the requests for the page that the site answered, with the page (status 200) or by saying the browser',
      'already holds it (304). Visits: those of them that came from outside the site (their referer is not the site itself),',
      'as Cloudflare counts visits. A day not listed had no request. A change of language made in place asks for the other',
      'page too, to keep it for offline use, and counts as a request there.',
      '',
      APPROXIMATE,
    ]);
  });

  it('marks the days estimated from a sample and says what the mark means', () => {
    const sampled: Report = {
      pages: [
        {
          name: 'French page',
          path: FRENCH,
          days: [{ date: '2026-12-11', requests: 580, visits: 490, sampled: true }],
          total: { requests: 580, visits: 490 },
        },
        { name: 'English page', path: ENGLISH, days: [], total: { requests: 0, visits: 0 } },
      ],
    };
    const lines = formatReport(sampled, period);
    expect(lines).toContain('  2026-12-11         580       490  *');
    expect(lines).toContain('* Cloudflare estimated the figures of this day from a sample of its requests.');
    expect(lines.at(-1)).toBe(APPROXIMATE);
  });
});
