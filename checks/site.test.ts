/**
 * The published site seen from outside (#71): the checks of `npm run check:site`, run against a fake
 * site, a fetch over answers held in memory. The good site below answers as the hosting is meant to
 * (hosting/_headers, hosting/_redirects), written out by hand; each case spoils one thing of it and
 * expects that fault alone, on each page it touches: an article shares its link preview with the tool's page.
 */
import { describe, expect, it } from 'vitest';
import { checkSite } from './site.ts';

const FRENCH = '/outils/charte-graphique/';
const ENGLISH = '/en/tools/brand-guide/';
const FRENCH_ARTICLE = '/outils/charte-graphique/faut-il-integrer-un-llm/';
const ENGLISH_ARTICLE = '/en/tools/brand-guide/should-you-integrate-an-llm/';
const PDF = `${FRENCH_ARTICLE}charte-llm-1.pdf`;
const ASSETS = `${FRENCH}assets/`;
const PICTURE = `${ASSETS}tool-1-BaAObfGr.webp`;
const MODEL = `${FRENCH}models/tinyclip-vision/onnx/vision_model_quantized.onnx`;
const WASM = `${ASSETS}ort-wasm-simd-threaded-4byDm7i3.wasm`;
const SCRIPT = `${ASSETS}index-CsiAifDa.js`;

const PAGE_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; " +
  "font-src 'self'; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const WORKER_POLICY = "default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src 'self'";
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const FOR_A_YEAR = 'public, max-age=31536000, immutable';
const AT_EACH_VISIT = 'public, max-age=0, must-revalidate';

const PREVIEWS = { fr: `${ASSETS}preview-fr-DpCHbITe.jpg`, en: `${ASSETS}preview-en-DFwsIP4f.jpg` };

/** What the head of every page holds: its link preview. */
const preview = (language: 'fr' | 'en') =>
  `<meta property="og:image" content="https://arbona.app${PREVIEWS[language]}" />` +
  `<meta property="og:image:width" content="1200" />` +
  `<meta property="og:image:height" content="630" />` +
  `<meta name="twitter:card" content="summary_large_image" />`;
/** A page as built: its link preview in its head, the explainer's contact link kept from the host's e-mail obfuscation, and its link to the article. */
const page = (language: 'fr' | 'en') =>
  `<!doctype html>\n<html lang="${language}">\n<head>${preview(language)}` +
  `<script type="module" src="${SCRIPT}"></script></head>\n<body><section class="explainer">` +
  `<!--email_off--><a class="link" href="mailto:contact@arbona.app?subject=x">x</a><!--/email_off-->` +
  `<a class="link" href="${language === 'fr' ? FRENCH_ARTICLE : ENGLISH_ARTICLE}">x</a>` +
  `</section></body>\n</html>\n`;
/** An article as built: no script, its link to the tool, its 46 pictures (here one file 46 times) and the three PDFs. */
const article = (language: 'fr' | 'en') =>
  `<!doctype html>\n<html lang="${language}">\n<head>${preview(language)}</head>\n<body>` +
  `<a class="link" href="${language === 'fr' ? FRENCH : ENGLISH}">x</a>` +
  `<img src="${PICTURE}" alt="x" />`.repeat(46) +
  ['charte-outil', 'charte-llm-1', 'charte-llm-2']
    .map((name) => `<a class="link" href="${FRENCH_ARTICLE}${name}.pdf">x</a>`)
    .join('') +
  `</body>\n</html>\n`;
const portfolio =
  '<!doctype html><html lang="fr"><script type="application/ld+json">' +
  '{"@context":"https://schema.org","@graph":[{"@type":"Person","@id":"https://arbona.app/#robin-arbona"}]}' +
  '</script></html>';

/** The built folder, by public address: what `npm run build` writes, in small. */
const builtSite = () =>
  new Map<string, string>([
    [`${FRENCH}index.html`, page('fr')],
    [`${ENGLISH}index.html`, page('en')],
    [`${FRENCH_ARTICLE}index.html`, article('fr')],
    [`${ENGLISH_ARTICLE}index.html`, article('en')],
    [`${FRENCH_ARTICLE}charte-outil.pdf`, '%PDF tool'],
    [PDF, '%PDF first'],
    [`${FRENCH_ARTICLE}charte-llm-2.pdf`, '%PDF second'],
    [PICTURE, 'RIFF webp'],
    [`${FRENCH}sw.js`, 'self.addEventListener("fetch", () => {});'],
    [`${ENGLISH}sw.js`, 'self.addEventListener("fetch", () => {});'],
    [SCRIPT, 'console.log("page");'],
    [`${ASSETS}model-worker-BjHj39AA.js`, 'console.log("worker");'],
    [WASM, '\0asm runtime'],
    [`${ASSETS}ort-wasm-simd-threaded-BQJNh0bu.mjs`, 'export default 1;'],
    [`${ASSETS}inter-latin-wght-normal-Dx4kXJAl.woff2`, 'wOF2'],
    [PREVIEWS.fr, '\xff\xd8 jpeg fr'],
    [PREVIEWS.en, '\xff\xd8 jpeg en'],
    [`${FRENCH}models/tinyclip-vision/config.json`, '{}'],
    [MODEL, 'onnx weights'],
  ]);

type Answer = { status: number; headers: Record<string, string>; body?: string };

const typeOf = (path: string) =>
  path.endsWith('.html')
    ? 'text/html; charset=utf-8'
    : path.endsWith('.wasm')
      ? 'application/wasm'
      : /\.m?js$/.test(path)
        ? 'text/javascript; charset=utf-8'
        : path.endsWith('.jpg')
          ? 'image/jpeg'
          : path.endsWith('.webp')
            ? 'image/webp'
            : path.endsWith('.pdf')
              ? 'application/pdf'
              : 'application/octet-stream';

/**
 * The good site at an origin: every built file at its address with its headers, the redirects, one
 * of them written as an absolute address and one as a relative one, the portfolio and robots.txt.
 */
function goodSite(built: Map<string, string>, origin: string): Map<string, Answer> {
  const site = new Map<string, Answer>();
  for (const [path, body] of built) {
    const headers = {
      ...SECURITY,
      'Content-Security-Policy': path.includes('/model-worker-') ? WORKER_POLICY : PAGE_POLICY,
      'Cache-Control': path.startsWith(ASSETS) ? FOR_A_YEAR : AT_EACH_VISIT,
      'Content-Type': typeOf(path),
    };
    site.set(path.replace(/index\.html$/, ''), { status: 200, headers, body });
  }
  const redirect = (status: number, location: string): Answer => ({ status, headers: { Location: location } });
  site.set('/outils', redirect(302, FRENCH));
  site.set('/outils/', redirect(302, FRENCH));
  site.set('/en/tools', redirect(302, ENGLISH));
  site.set('/en/tools/', redirect(302, ENGLISH));
  site.set('/outils/charte-graphique', redirect(307, `${origin}${FRENCH}`));
  site.set('/en/tools/brand-guide', redirect(307, 'brand-guide/'));
  site.set(FRENCH_ARTICLE.slice(0, -1), redirect(307, FRENCH_ARTICLE));
  site.set(ENGLISH_ARTICLE.slice(0, -1), redirect(307, ENGLISH_ARTICLE));
  site.set('/', { status: 200, headers: { 'Content-Type': 'text/html' }, body: portfolio });
  site.set('/robots.txt', { status: 200, headers: {}, body: 'User-agent: *\nAllow: /\nDisallow: /charte/\n' });
  site.set('/favicon.ico', { status: 200, headers: { 'Content-Type': 'image/x-icon' }, body: 'icon' });
  return site;
}

/** A fetch over the site's answers; a path in `failing` fails as a network error would. */
const fetchOver =
  (site: Map<string, Answer>, failing: Set<string>, hanging: Set<string>): typeof fetch =>
  async (input, init) => {
    const { pathname } = new URL(String(input));
    if (failing.has(pathname)) throw new TypeError('fetch failed');
    if (hanging.has(pathname))
      return new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)));
    const answer = site.get(pathname) ?? { status: 404, headers: {} };
    return new Response(answer.body ?? null, { status: answer.status, headers: answer.headers });
  };

const LOCAL = 'http://127.0.0.1:8787';
const ARBONA = 'https://arbona.app';

type Spoil = (site: Map<string, Answer>, built: Map<string, string>) => void;

/** What the checks find at an address, once the site and the build are spoiled as asked. */
async function resultsOf(address: string, spoil: Spoil = () => {}, failing: string[] = [], hanging: string[] = []) {
  const built = builtSite();
  const site = goodSite(built, address);
  spoil(site, built);
  const encoded = new Map([...built].map(([path, text]) => [path, new TextEncoder().encode(text)]));
  return checkSite(new URL(address), encoded, fetchOver(site, new Set(failing), new Set(hanging)), { timeoutMs: 50 });
}

/** The faults the checks find, all together. */
const faultsOf = async (...args: Parameters<typeof resultsOf>) =>
  (await resultsOf(...args)).flatMap((result) => result.faults);

/** Changes one header of the answer at a path; undefined removes it. */
const header =
  (path: string, name: string, value?: string): Spoil =>
  (site) => {
    const answer = site.get(path)!;
    const headers = { ...answer.headers };
    if (value === undefined) delete headers[name];
    else headers[name] = value;
    site.set(path, { ...answer, headers });
  };

/** Changes the body of the page at a path, as served, and as built too when the build itself did it. */
const body =
  (path: string, change: (html: string) => string, inTheBuildToo = false): Spoil =>
  (site, built) => {
    const answer = site.get(path)!;
    site.set(path, { ...answer, body: change(answer.body!) });
    if (inTheBuildToo) built.set(`${path}index.html`, change(built.get(`${path}index.html`)!));
  };

describe('the checks of the site from outside', () => {
  it.each([LOCAL, ARBONA])('find no fault on a site served as built, at %s', async (address) => {
    expect(await faultsOf(address)).toEqual([]);
  });

  it('name each check, so that the command prints one line for each that passed', async () => {
    const results = await resultsOf(ARBONA);
    expect(results.map((result) => result.check)).toEqual([
      'the pages and files answer',
      'the French page is in French, as built',
      'the English page is in English, as built',
      'the French article is in French, as built',
      'the English article is in English, as built',
      'the model, the runtime and the service workers are served as built',
      'the pages carry the security headers',
      "the model's worker runs under its own policy",
      'nothing bars the pages from indexing',
      'files named after their content are kept for a year',
      'the pages, the service workers and the model are checked again at each visit',
      'the tools’ folders and the pages without final slash redirect temporarily',
      'each page’s link preview answers as an image',
      'the contact address is kept from the host’s e-mail obfuscation',
      'the articles run no script, and their pictures and PDFs answer',
      'each article and the tool’s page of its language link to each other',
      'the portfolio still answers at /',
      'the portfolio’s icon, which the pages declare, answers as an image',
    ]);
  });

  it.each<[string, Spoil, string | string[]]>([
    [
      'a page in the wrong language',
      body(FRENCH, (html) => html.replace('lang="fr"', 'lang="en"')),
      `${FRENCH} is written in en, not fr`,
    ],
    [
      'a script injected on the way',
      body(ENGLISH, (html) => html.replace('</head>', '<script src="https://beacon.example/b.js"></script></head>')),
      `${ENGLISH} differs from the built page: something changed it on the way`,
    ],
    [
      'a page served as another type',
      header(ENGLISH, 'Content-Type', 'text/plain'),
      `${ENGLISH} is served as 'text/plain', not as HTML`,
    ],
    ['a missing header', header(FRENCH, 'X-Frame-Options'), `${FRENCH} lacks X-Frame-Options`],
    [
      'another value of a header',
      header(ENGLISH, 'Referrer-Policy', 'unsafe-url'),
      `${ENGLISH} has Referrer-Policy 'unsafe-url', not 'strict-origin-when-cross-origin'`,
    ],
    [
      'a weakened connect-src',
      header(FRENCH, 'Content-Security-Policy', PAGE_POLICY.replace("connect-src 'self'", "connect-src 'self' https:")),
      `${FRENCH} lets the page connect to 'self' https:, not to the site's own origin alone`,
    ],
    [
      'a policy that allows more',
      header(
        FRENCH,
        'Content-Security-Policy',
        PAGE_POLICY.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'"),
      ),
      `${FRENCH} has another Content-Security-Policy: '${PAGE_POLICY.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'")}'`,
    ],
    [
      'a cross-origin isolation header',
      header(FRENCH, 'Cross-Origin-Embedder-Policy', 'require-corp'),
      `${FRENCH} sets Cross-Origin-Embedder-Policy, which the tool does not need`,
    ],
    [
      "the page's policy on the model's worker",
      header(`${ASSETS}model-worker-BjHj39AA.js`, 'Content-Security-Policy', PAGE_POLICY),
      `${ASSETS}model-worker-BjHj39AA.js has another Content-Security-Policy: '${PAGE_POLICY}'`,
    ],
    [
      "a weakened connect-src in the model's worker",
      header(`${ASSETS}model-worker-BjHj39AA.js`, 'Content-Security-Policy', `${WORKER_POLICY} https://hf.co`),
      `${ASSETS}model-worker-BjHj39AA.js lets the worker connect to 'self' https://hf.co, not to the site's own origin alone`,
    ],
    [
      'a header that bars indexing',
      header(ENGLISH, 'X-Robots-Tag', 'noindex'),
      `${ENGLISH} has X-Robots-Tag 'noindex', which bars indexing`,
    ],
    [
      'a meta tag that bars indexing, written by the build',
      body(FRENCH, (html) => html.replace('<head>', '<head><meta content="noindex, nofollow" name="robots">'), true),
      `${FRENCH} has a robots meta tag 'noindex, nofollow', which bars indexing`,
    ],
    [
      'a permanent redirect',
      (site) => site.set('/outils/', { status: 301, headers: { Location: FRENCH } }),
      '/outils/ redirects permanently (301), not temporarily',
    ],
    [
      'a redirect elsewhere',
      (site) => site.set('/en/tools', { status: 302, headers: { Location: FRENCH } }),
      `/en/tools leads to ${ARBONA}${FRENCH}, not ${ARBONA}${ENGLISH}`,
    ],
    [
      'a page without final slash served as it is',
      (site) => site.set('/outils/charte-graphique', site.get(FRENCH)!),
      `/outils/charte-graphique answers 200, not a temporary redirect to ${FRENCH}`,
    ],
    [
      'a short cache on an asset',
      header(SCRIPT, 'Cache-Control', 'public, max-age=3600'),
      `${SCRIPT} is not kept for a year: Cache-Control is 'public, max-age=3600'`,
    ],
    [
      'a long cache on a page',
      header(ENGLISH, 'Cache-Control', 'public, max-age=86400'),
      `${ENGLISH} is not checked again at each visit: Cache-Control is 'public, max-age=86400'`,
    ],
    ['the model missing', (site) => site.delete(MODEL), `${MODEL} answers 404, not 200`],
    [
      'the runtime served as another type',
      header(WASM, 'Content-Type', 'application/octet-stream'),
      `${WASM} is served as 'application/octet-stream', not as application/wasm`,
    ],
    [
      'the model changed on the way',
      (site) => site.set(MODEL, { ...site.get(MODEL)!, body: 'other weights' }),
      `${MODEL} differs from the built file`,
    ],
    [
      'a link preview served as a page',
      header(PREVIEWS.en, 'Content-Type', 'text/html'),
      [
        `the link preview of ${ENGLISH}, ${PREVIEWS.en}, is served as 'text/html', not as an image`,
        `the link preview of ${ENGLISH_ARTICLE}, ${PREVIEWS.en}, is served as 'text/html', not as an image`,
      ],
    ],
    [
      'a link preview that does not answer, the build lacking it',
      (site, built) => {
        site.delete(PREVIEWS.fr);
        built.delete(PREVIEWS.fr);
      },
      [
        `the link preview of ${FRENCH}, ${PREVIEWS.fr}, answers 404, not 200`,
        `the link preview of ${FRENCH_ARTICLE}, ${PREVIEWS.fr}, answers 404, not 200`,
      ],
    ],
    [
      'a link preview at a relative address',
      body(FRENCH, (html) => html.replace(`https://arbona.app${PREVIEWS.fr}`, PREVIEWS.fr), true),
      `${FRENCH} names its link preview at ${PREVIEWS.fr}, not at an address on https://arbona.app`,
    ],
    [
      'a link preview of another size',
      body(ENGLISH, (html) => html.replace('content="630"', 'content="600"'), true),
      `${ENGLISH} gives its link preview as 1200 by 600, not 1200 by 630`,
    ],
    [
      'no large picture for the preview',
      body(ENGLISH, (html) => html.replace('<meta name="twitter:card" content="summary_large_image" />', ''), true),
      `${ENGLISH} asks for no large picture in its preview: twitter:card is not summary_large_image`,
    ],
    [
      'the contact address left to the host’s e-mail obfuscation by the build',
      body(FRENCH, (html) => html.replace('<!--/email_off-->', ''), true),
      `${FRENCH} has no mailto: link between <!--email_off--> and <!--/email_off-->`,
    ],
    [
      'an article changed on the way',
      body(FRENCH_ARTICLE, (html) => html.replace('</body>', 'x</body>')),
      `${FRENCH_ARTICLE} differs from the built page: something changed it on the way`,
    ],
    [
      'an article under a weaker policy',
      header(ENGLISH_ARTICLE, 'Content-Security-Policy', PAGE_POLICY.replace("connect-src 'self'", 'connect-src *')),
      `${ENGLISH_ARTICLE} lets the page connect to *, not to the site's own origin alone`,
    ],
    [
      'an article barred from indexing by the build',
      body(ENGLISH_ARTICLE, (html) => html.replace('<head>', '<head><meta name="robots" content="noindex">'), true),
      `${ENGLISH_ARTICLE} has a robots meta tag 'noindex', which bars indexing`,
    ],
    [
      'a script in an article, written by the build',
      body(FRENCH_ARTICLE, (html) => html.replace('</head>', '<script src="/x.js"></script></head>'), true),
      `${FRENCH_ARTICLE} holds a script`,
    ],
    [
      'an article short of a picture',
      body(ENGLISH_ARTICLE, (html) => html.replace(`<img src="${PICTURE}" alt="x" />`, ''), true),
      `${ENGLISH_ARTICLE} shows 45 pictures, not 46`,
    ],
    [
      'an article with a picture of another site',
      body(FRENCH_ARTICLE, (html) => html.replace(`src="${PICTURE}"`, 'src="https://example.com/a.webp"'), true),
      `${FRENCH_ARTICLE} loads a picture from another site: https://example.com/a.webp`,
    ],
    [
      'a picture of the articles served as another type',
      header(PICTURE, 'Content-Type', 'text/plain'),
      `the articles’ picture ${PICTURE} is served as 'text/plain', not as an image`,
    ],
    [
      'a PDF served as another type',
      header(PDF, 'Content-Type', 'application/octet-stream'),
      `${PDF} is served as 'application/octet-stream', not as a PDF`,
    ],
    ['a PDF missing', (site) => site.delete(PDF), `${PDF} answers 404, not 200`],
    [
      'an article that does not link to a PDF',
      body(ENGLISH_ARTICLE, (html) => html.replace(`href="${PDF}"`, 'href="/x"'), true),
      `${ENGLISH_ARTICLE} has no link to ${PDF}`,
    ],
    [
      'an article that does not link to the tool of its language',
      body(ENGLISH_ARTICLE, (html) => html.replace(`href="${ENGLISH}"`, `href="${FRENCH}"`), true),
      `${ENGLISH_ARTICLE} has no link to ${ENGLISH}`,
    ],
    [
      'a tool’s page that does not link to the article',
      body(FRENCH, (html) => html.replace(`href="${FRENCH_ARTICLE}"`, 'href="/x"'), true),
      `${FRENCH} has no link to ${FRENCH_ARTICLE}`,
    ],
    ['the portfolio missing', (site) => site.delete('/'), '/ answers 404, not 200'],
    ['the portfolio’s icon missing', (site) => site.delete('/favicon.ico'), '/favicon.ico answers 404, not 200'],
    [
      'the portfolio’s icon served as a page',
      header('/favicon.ico', 'Content-Type', 'text/html'),
      "/favicon.ico is served as 'text/html', not as an image",
    ],
    [
      'another page in place of the portfolio',
      (site) => site.set('/', site.get(FRENCH)!),
      '/ is not the portfolio: it does not describe the person https://arbona.app/#robin-arbona',
    ],
    [
      'robots.txt barring a page',
      (site) => site.set('/robots.txt', { status: 200, headers: {}, body: 'User-agent: Googlebot\nDisallow: /en/\n' }),
      [`robots.txt bars ${ENGLISH} to Googlebot`, `robots.txt bars ${ENGLISH_ARTICLE} to Googlebot`],
    ],
    [
      'robots.txt barring a page by a pattern',
      (site) =>
        site.set('/robots.txt', {
          status: 200,
          headers: {},
          body: 'User-agent: *\nAllow: /\nDisallow: /*/brand-guide/$\n',
        }),
      `robots.txt bars ${ENGLISH} to *`,
    ],
  ])('report %s, and that alone', async (_, spoil, faults) => {
    expect(await faultsOf(ARBONA, spoil)).toEqual([faults].flat());
  });

  it('lets robots.txt bar an AI crawler, which indexes nothing for a search engine', async () => {
    const barsAnAiCrawler: Spoil = (site) =>
      site.set('/robots.txt', { status: 200, headers: {}, body: 'User-agent: GPTBot\nDisallow: /\n' });
    expect(await faultsOf(ARBONA, barsAnAiCrawler)).toEqual([]);
  });

  it('checks the portfolio, its icon and robots.txt on arbona.app only', async () => {
    const elsewhere = (site: Map<string, Answer>) => {
      site.delete('/');
      site.delete('/favicon.ico');
      site.set('/robots.txt', { status: 200, headers: {}, body: 'User-agent: *\nDisallow: /\n' });
    };
    expect(await faultsOf(LOCAL, elsewhere)).toEqual([]);
  });

  it('asks for each address as a browser asks for a page, so that what the host adds for browsers alone is seen', async () => {
    // Seen on arbona.app on 2026-12-18: Cloudflare added its analytics script to a page asked for
    // with "Accept: text/html", and served it as built to a request without it.
    const accepted: (string | null)[] = [];
    const recording: typeof fetch = async (_input, init) => {
      accepted.push(new Headers(init?.headers).get('Accept'));
      throw new TypeError('fetch failed');
    };
    await checkSite(new URL(ARBONA), new Map(), recording, { timeoutMs: 50 });
    expect(accepted.length).toBeGreaterThan(0);
    expect(new Set(accepted)).toEqual(new Set(['text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8']));
  });

  it('reports a request that fails or gives no answer in plain words, once, and goes on with the other checks', async () => {
    const results = await resultsOf(LOCAL, undefined, [MODEL], [WASM]);
    expect(results.flatMap((result) => result.faults)).toEqual([
      `${MODEL} could not be fetched: fetch failed`,
      `${WASM} could not be fetched: no answer within 0.05 s`,
    ]);
    // The checks of their content name them as not checked, rather than passing in silence.
    const content = results.find((result) => result.check.startsWith('the model, the runtime'));
    expect(content?.unchecked).toEqual([MODEL, WASM]);
  });

  it('reports a file the build does not hold', async () => {
    const spoil: Spoil = (_, built) => built.delete(`${ASSETS}model-worker-BjHj39AA.js`);
    expect(await faultsOf(LOCAL, spoil)).toEqual(["the build lacks the model's worker (assets/model-worker-*.js)"]);
  });
});
