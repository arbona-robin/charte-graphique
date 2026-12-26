/**
 * The published site seen from outside (#71): what a visitor, a search engine or the author gets
 * from an address, checked against the folder the build made. The pages in their language and
 * byte for byte as built, the security headers, nothing that bars indexing, the caching, the
 * redirects, the model, the runtime and the service workers, each page's link preview and the
 * contact address kept from the host's rewriting (#72); the article's two pages, their pictures,
 * their PDFs and the links between them and the tool (#75); on arbona.app, the portfolio's home
 * page and its icon too. `npm run check:site` runs it (check-site.ts).
 *
 * What is expected is written here by hand, never read from the catalogue or from hosting/, so that
 * a change there that breaks the site is caught. Only the built files come from the built folder:
 * their bytes, and the names of those named after their content.
 */

/** The built folder: each file's bytes, by the public address it is served at ('/outils/…/index.html'). */
export type BuiltSite = ReadonlyMap<string, Uint8Array>;

/**
 * One check: a name, the faults it found in plain words, and the addresses it could not look at
 * since they did not answer, which the check that they answer reports. It passed when both are empty.
 */
export type CheckResult = { check: string; faults: string[]; unchecked: string[] };

/** An answer read whole, or the fault that kept it from being read. */
type Answer = { status: number; headers: Headers; body: Uint8Array; url: URL } | { fault: string };
type Answered = (path: string) => Promise<Extract<Answer, { status: number }> | undefined>;
/** A check: its name, and what it finds with the answers of the addresses it asks for. */
type Check = [string, (answered: Answered) => Promise<string[]>];

/** The longest a request may take, body included, before it counts as a fault. */
const TIMEOUT_MS = 60_000;

/** The French page, where the tool's files are served too. */
export const FRENCH = '/outils/charte-graphique/';
const ENGLISH = '/en/tools/brand-guide/';
const ASSETS = `${FRENCH}assets/`;

const PAGES = [
  { path: FRENCH, language: 'fr', name: 'French' },
  { path: ENGLISH, language: 'en', name: 'English' },
];
/** The article (#75), one page per language, each under the tool's page of its language, `tool`. */
const ARTICLES = [
  { path: `${FRENCH}faut-il-integrer-un-llm/`, language: 'fr', name: 'French', tool: FRENCH },
  { path: `${ENGLISH}should-you-integrate-an-llm/`, language: 'en', name: 'English', tool: ENGLISH },
];
/** The PDFs of the trial, beside the French article, which both articles link to. */
const ARTICLE_PDFS = [
  '/outils/charte-graphique/faut-il-integrer-un-llm/charte-outil.pdf',
  '/outils/charte-graphique/faut-il-integrer-un-llm/charte-llm-1.pdf',
  '/outils/charte-graphique/faut-il-integrer-un-llm/charte-llm-2.pdf',
];
/** The pictures of an article: the 27 reference images, the painting, and the six pages of three brand guides. */
const ARTICLE_PICTURES = 46;
const SERVICE_WORKERS = [`${FRENCH}sw.js`, `${ENGLISH}sw.js`];
/** The two files of the model the library fetches (src/model/model-files.ts). */
const MODEL_FILES = [
  `${FRENCH}models/tinyclip-vision/config.json`,
  `${FRENCH}models/tinyclip-vision/onnx/vision_model_quantized.onnx`,
];

/** Files the build names after their content, found by the part of their name that does not change. */
const NAMED_BY_CONTENT = {
  wasm: {
    pattern: /^\/outils\/charte-graphique\/assets\/ort-wasm-simd-threaded-[\w-]+\.wasm$/,
    what: "the runtime's WebAssembly (assets/ort-wasm-simd-threaded-*.wasm)",
  },
  loader: {
    pattern: /^\/outils\/charte-graphique\/assets\/ort-wasm-simd-threaded-[\w-]+\.mjs$/,
    what: "the runtime's loader (assets/ort-wasm-simd-threaded-*.mjs)",
  },
  worker: {
    pattern: /^\/outils\/charte-graphique\/assets\/model-worker-[\w-]+\.js$/,
    what: "the model's worker (assets/model-worker-*.js)",
  },
};

/** The headers every answer carries, the portfolio's (ADR 0020). */
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
/** The pages' policy: connections to the site's own origin alone, and what the page needs. */
const PAGE_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; font-src 'self'; " +
  "connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
/** The model's worker's own policy: WebAssembly, and the runtime's loader from a blob: address. */
const WORKER_POLICY = "default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src 'self'";
/** Headers of cross-origin isolation, which the runtime's single thread does not need. */
const ISOLATION_HEADERS = ['Cross-Origin-Opener-Policy', 'Cross-Origin-Embedder-Policy'];

/** A year, in seconds: how long browsers keep a file whose name changes with its content. */
const A_YEAR = 31_536_000;

/** Addresses that lead to a page, temporarily, and where. */
const REDIRECTS: [string, string][] = [
  ['/outils', FRENCH],
  ['/outils/', FRENCH],
  ['/en/tools', ENGLISH],
  ['/en/tools/', ENGLISH],
  ['/outils/charte-graphique', FRENCH],
  ['/en/tools/brand-guide', ENGLISH],
  ['/outils/charte-graphique/faut-il-integrer-un-llm', '/outils/charte-graphique/faut-il-integrer-un-llm/'],
  ['/en/tools/brand-guide/should-you-integrate-an-llm', '/en/tools/brand-guide/should-you-integrate-an-llm/'],
];
const TEMPORARY = [302, 307];
const PERMANENT = [301, 308];

/** The size of a link preview, as LinkedIn and others ask for it, and the card that shows it large. */
const PREVIEW_SIZE = { width: '1200', height: '630' };
const LARGE_CARD = 'summary_large_image';
/** The types of picture a link preview may be, which LinkedIn reads. */
const PREVIEW_TYPES = /^image\/(jpeg|png)\b/;
/** The site a link preview must be named on: a preview is fetched from elsewhere, by its absolute address. */
const PREVIEW_SITE = 'https://arbona.app';
/** The comments that keep what they hold from Cloudflare's e-mail obfuscation, which would rewrite the page on the way. */
const EMAIL_OFF = /<!--email_off-->([\s\S]*?)<!--\/email_off-->/g;

/** The host of the published site, the only one where the portfolio and robots.txt are checked. */
const PUBLIC_HOST = 'arbona.app';
/** The portfolio describes its author under this identifier; the tool's pages only refer to it. */
const PORTFOLIO_PERSON = 'https://arbona.app/#robin-arbona';
/** The portfolio's icon, which the tool's pages declare at the root of the site (prefill-html.ts): only arbona.app answers it. */
const PORTFOLIO_ICON = '/favicon.ico';

/**
 * What a browser sends when it asks for a page. A host may add to a page asked for so what it
 * leaves out of other answers: on 2026-12-18 Cloudflare added its analytics script to the pages of
 * arbona.app asked for with it, and served them as built without it.
 */
const BROWSER_ACCEPT = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';

/** The site at an address, each address fetched once as a browser asks for a page, without following redirects. */
function siteAt(address: URL, fetcher: typeof fetch, timeoutMs: number) {
  const answers = new Map<string, Promise<Answer>>();
  const read = async (path: string): Promise<Answer> => {
    const url = new URL(path, address);
    try {
      const response = await fetcher(url, {
        redirect: 'manual',
        headers: { Accept: BROWSER_ACCEPT },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const body = new Uint8Array(await response.arrayBuffer());
      return { status: response.status, headers: response.headers, body, url };
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      const reason = timedOut ? `no answer within ${timeoutMs / 1000} s` : plainReason(error);
      return { fault: `${path} could not be fetched: ${reason}` };
    }
  };
  return (path: string) => {
    if (!answers.has(path)) answers.set(path, read(path));
    return answers.get(path)!;
  };
}

/** The words of a network error: Node's fetch puts the cause (refused, unknown host) under `cause`. */
function plainReason(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause = error.cause instanceof Error ? `: ${error.cause.message}` : '';
  return `${error.message}${cause}`;
}

const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, i) => byte === b[i]);
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const isJavaScript = (type: string) => /^(text|application)\/javascript\b/.test(type);

/** The directives of a policy, by name. */
const directives = (policy: string) =>
  new Map(
    policy
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name!.toLowerCase(), sources.join(' ')]),
  );

/** The faults of a policy against the one expected: connections first, the one promise the explainer makes. */
function policyFaults(path: string, policy: string | null, expected: string, who: string): string[] {
  if (policy === null) return [`${path} lacks Content-Security-Policy`];
  const connect = directives(policy).get('connect-src');
  if (connect !== "'self'")
    return [`${path} lets the ${who} connect to ${connect ?? 'anywhere'}, not to the site's own origin alone`];
  return policy.trim() === expected ? [] : [`${path} has another Content-Security-Policy: '${policy}'`];
}

const isolationFaults = (path: string, headers: Headers) =>
  ISOLATION_HEADERS.filter((name) => headers.has(name)).map(
    (name) => `${path} sets ${name}, which the tool does not need`,
  );

/** The attributes of each meta tag of a page. */
const metaTags = (html: string) =>
  [...html.matchAll(/<meta\b([^>]*)>/gi)].map(
    ([, attributes]) =>
      new Map(
        [...attributes!.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)].map(([, name, value]) => [name!.toLowerCase(), value!]),
      ),
  );
/** The agents whose reading of robots.txt decides indexing: every robot, and the search engines by name. A robot of another use, such as an AI crawler, may be barred. */
const SEARCH_AGENTS = ['*', 'googlebot', 'bingbot'];
const barsIndexing = (value: string) => /\b(noindex|none)\b/i.test(value);

/**
 * The search engines' agents robots.txt bars from a path: for each group, the longest rule that matches the
 * path decides, an Allow winning a tie, as search engines read it (RFC 9309).
 */
function barredBy(robots: string, path: string): string[] {
  const groups: { agents: string[]; rules: { allow: boolean; pattern: string }[] }[] = [];
  let collectingAgents = false;
  for (const line of robots.split(/\r?\n/)) {
    const [field, ...rest] = line.replace(/#.*/, '').split(':');
    const name = field!.trim().toLowerCase();
    const value = rest.join(':').trim();
    if (name === 'user-agent') {
      if (!collectingAgents) groups.push({ agents: [], rules: [] });
      groups.at(-1)!.agents.push(value);
      collectingAgents = true;
    } else if ((name === 'allow' || name === 'disallow') && groups.length) {
      collectingAgents = false;
      if (value) groups.at(-1)!.rules.push({ allow: name === 'allow', pattern: value });
    }
  }
  const matches = (pattern: string) =>
    new RegExp(
      `^${pattern
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*')
        .replace(/\\\$$/, '$')}`,
    ).test(path);
  return groups.flatMap(({ agents, rules }) => {
    const decisive = rules
      .filter((rule) => matches(rule.pattern))
      .sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow))[0];
    return decisive && !decisive.allow ? agents.filter((agent) => SEARCH_AGENTS.includes(agent.toLowerCase())) : [];
  });
}

/**
 * Checks the site at an address against the built folder. Each request has a time limit. A page or
 * file that fails to answer 200 is a fault of the check that they answer, and the checks of its
 * content pass over it and name it as unchecked, so that each fault is told once; the redirects,
 * robots.txt and the portfolio are asked for by one check each, which tells their failure itself.
 */
export async function checkSite(
  address: URL,
  built: BuiltSite,
  fetcher: typeof fetch,
  { timeoutMs = TIMEOUT_MS }: { timeoutMs?: number } = {},
): Promise<CheckResult[]> {
  const get = siteAt(address, fetcher, timeoutMs);
  /** The faults found at each path, for the checks that look at the content of several answers. */
  const faultsAt = async (
    paths: string[],
    answered: Answered,
    faultsOf: (path: string, answer: Extract<Answer, { status: number }>) => string[],
  ) => {
    const faults = await Promise.all(
      paths.map(async (path) => {
        const answer = await answered(path);
        return answer ? faultsOf(path, answer) : [];
      }),
    );
    return faults.flat();
  };
  const builtPaths = [...built.keys()].sort();
  /** The path of a file named after its content, or the fault of a build that does not hold it. */
  const namedByContent = (key: keyof typeof NAMED_BY_CONTENT): { path: string } | { fault: string } => {
    const { pattern, what } = NAMED_BY_CONTENT[key];
    const path = builtPaths.find((candidate) => pattern.test(candidate));
    return path ? { path } : { fault: `the build lacks ${what}` };
  };
  const assets = builtPaths.filter((path) => path.startsWith(ASSETS));
  const builtFile = (path: string) => built.get(path.endsWith('/') ? `${path}index.html` : path);
  const onPublicHost = address.hostname === PUBLIC_HOST;
  /** The faults of an address that must answer as an image of a type its pattern accepts, named as `what` in them. */
  const imageFaults = async (path: string, types: RegExp, what: string): Promise<string[]> => {
    const answer = await get(path);
    if ('fault' in answer) return [answer.fault];
    if (answer.status !== 200) return [`${what} answers ${answer.status}, not 200`];
    const type = answer.headers.get('Content-Type') ?? '';
    return types.test(type) ? [] : [`${what} is served as '${type}', not as an image`];
  };
  const toolPaths = PAGES.map((page) => page.path);
  const articlePaths = ARTICLES.map((article) => article.path);
  const pagePaths = [...toolPaths, ...articlePaths];
  const revalidated = [...pagePaths, ...SERVICE_WORKERS, ...MODEL_FILES, ...ARTICLE_PDFS];
  /** The fault of a page that has no link to an address of the site. */
  const linkFaults = (path: string, body: Uint8Array, to: string) =>
    text(body).includes(`href="${to}"`) ? [] : [`${path} has no link to ${to}`];

  const checks: Check[] = [
    [
      'the pages and files answer',
      async () => {
        const paths = [...new Set([...revalidated, ...assets])];
        const answers = await Promise.all(paths.map(async (path) => [path, await get(path)] as const));
        const faults = answers.flatMap(([path, answer]) =>
          'fault' in answer
            ? [answer.fault]
            : answer.status === 200
              ? []
              : [`${path} answers ${answer.status}, not 200`],
        );
        return [...faults, ...paths.filter((path) => !builtFile(path)).map((path) => `the build lacks ${path}`)];
      },
    ],
    ...[
      ...PAGES.map((page) => ({ ...page, what: 'page' })),
      ...ARTICLES.map((article) => ({ ...article, what: 'article' })),
    ].map(({ path, language, name, what }): Check => [
      `the ${name} ${what} is in ${name}, as built`,
      async (answered) => {
        const answer = await answered(path);
        const file = builtFile(path);
        if (!answer || !file) return [];
        const type = answer.headers.get('Content-Type') ?? '';
        if (!type.startsWith('text/html')) return [`${path} is served as '${type}', not as HTML`];
        const lang = /<html\b[^>]*\blang="([^"]*)"/i.exec(text(answer.body))?.[1];
        if (lang !== language) return [`${path} is written in ${lang ?? 'no language'}, not ${language}`];
        return sameBytes(answer.body, file)
          ? []
          : [`${path} differs from the built page: something changed it on the way`];
      },
    ]),
    [
      'the model, the runtime and the service workers are served as built',
      async (answered) => {
        const typeFaults = (path: string, type: string) => {
          if (path.endsWith('.wasm'))
            return type === 'application/wasm' ? [] : [`${path} is served as '${type}', not as application/wasm`];
          if (/\.m?js$/.test(path))
            return isJavaScript(type) ? [] : [`${path} is served as '${type}', not as JavaScript`];
          return [];
        };
        const runtime = [namedByContent('wasm'), namedByContent('loader')];
        const unbuilt = runtime.flatMap((file) => ('fault' in file ? [file.fault] : []));
        const runtimePaths = runtime.flatMap((file) => ('path' in file ? [file.path] : []));
        const faults = await faultsAt(
          [...MODEL_FILES, ...runtimePaths, ...SERVICE_WORKERS],
          answered,
          (path, { body, headers }) => {
            const file = builtFile(path);
            if (!file) return [];
            const differs = sameBytes(body, file) ? [] : [`${path} differs from the built file`];
            return [...typeFaults(path, headers.get('Content-Type') ?? ''), ...differs];
          },
        );
        return [...unbuilt, ...faults];
      },
    ],
    [
      'the pages carry the security headers',
      (answered) =>
        faultsAt(pagePaths, answered, (path, { headers }) => {
          const securityFaults = Object.entries(SECURITY_HEADERS).flatMap(([name, value]) => {
            const served = headers.get(name);
            if (served === null) return [`${path} lacks ${name}`];
            return served === value ? [] : [`${path} has ${name} '${served}', not '${value}'`];
          });
          return [
            ...securityFaults,
            ...policyFaults(path, headers.get('Content-Security-Policy'), PAGE_POLICY, 'page'),
            ...isolationFaults(path, headers),
          ];
        }),
    ],
    [
      "the model's worker runs under its own policy",
      async (answered) => {
        const worker = namedByContent('worker');
        if ('fault' in worker) return [worker.fault];
        const answer = await answered(worker.path);
        if (!answer) return [];
        return [
          ...policyFaults(worker.path, answer.headers.get('Content-Security-Policy'), WORKER_POLICY, 'worker'),
          ...isolationFaults(worker.path, answer.headers),
        ];
      },
    ],
    [
      'nothing bars the pages from indexing',
      async (answered) => {
        const faults = await faultsAt(pagePaths, answered, (path, { body, headers }) => {
          const robotsHeader = headers.get('X-Robots-Tag');
          const headerFaults =
            robotsHeader !== null && barsIndexing(robotsHeader)
              ? [`${path} has X-Robots-Tag '${robotsHeader}', which bars indexing`]
              : [];
          const metaFaults = metaTags(text(body))
            .filter(
              (meta) =>
                /^(robots|googlebot|bingbot)$/i.test(meta.get('name') ?? '') && barsIndexing(meta.get('content') ?? ''),
            )
            .map((meta) => `${path} has a ${meta.get('name')} meta tag '${meta.get('content')}', which bars indexing`);
          return [...headerFaults, ...metaFaults];
        });
        if (!onPublicHost) return faults;
        const robots = await get('/robots.txt');
        if ('fault' in robots) return [...faults, robots.fault];
        const robotsFaults =
          robots.status === 200
            ? pagePaths.flatMap((path) =>
                barredBy(text(robots.body), path).map((agent) => `robots.txt bars ${path} to ${agent}`),
              )
            : [];
        return [...faults, ...robotsFaults];
      },
    ],
    [
      'files named after their content are kept for a year',
      (answered) =>
        faultsAt(assets, answered, (path, { headers }) => {
          const cache = headers.get('Cache-Control') ?? '';
          const maxAge = Number(/\bmax-age=(\d+)/i.exec(cache)?.[1] ?? 0);
          return maxAge >= A_YEAR && /\bimmutable\b/i.test(cache)
            ? []
            : [`${path} is not kept for a year: Cache-Control is '${cache}'`];
        }),
    ],
    [
      'the pages, the service workers and the model are checked again at each visit',
      (answered) =>
        faultsAt(revalidated, answered, (path, { headers }) => {
          const cache = headers.get('Cache-Control') ?? '';
          return /\b(max-age=0|no-cache)\b/i.test(cache)
            ? []
            : [`${path} is not checked again at each visit: Cache-Control is '${cache}'`];
        }),
    ],
    [
      'the tools’ folders and the pages without final slash redirect temporarily',
      async () => {
        const faults = await Promise.all(
          REDIRECTS.map(async ([from, to]) => {
            const answer = await get(from);
            if ('fault' in answer) return [answer.fault];
            const target = new URL(to, address).href;
            if (!TEMPORARY.includes(answer.status)) {
              if (PERMANENT.includes(answer.status))
                return [`${from} redirects permanently (${answer.status}), not temporarily`];
              return [`${from} answers ${answer.status}, not a temporary redirect to ${to}`];
            }
            const location = answer.headers.get('Location');
            if (location === null) return [`${from} redirects nowhere: it has no Location`];
            const reached = new URL(location, answer.url).href;
            return reached === target ? [] : [`${from} leads to ${reached}, not ${target}`];
          }),
        );
        return faults.flat();
      },
    ],
    [
      'each page’s link preview answers as an image',
      async (answered) => {
        const faults = await Promise.all(
          pagePaths.map(async (path) => {
            const answer = await answered(path);
            if (!answer) return [];
            const tags = metaTags(text(answer.body));
            const content = (key: string) =>
              tags.find((meta) => meta.get('property') === key || meta.get('name') === key)?.get('content');
            const faults: string[] = [];
            const { width, height } = { width: content('og:image:width'), height: content('og:image:height') };
            if (width !== PREVIEW_SIZE.width || height !== PREVIEW_SIZE.height)
              faults.push(
                `${path} gives its link preview as ${width} by ${height}, not ${PREVIEW_SIZE.width} by ${PREVIEW_SIZE.height}`,
              );
            if (content('twitter:card') !== LARGE_CARD)
              faults.push(`${path} asks for no large picture in its preview: twitter:card is not ${LARGE_CARD}`);
            const image = content('og:image');
            if (!image) return [...faults, `${path} names no link preview`];
            if (!image.startsWith(`${PREVIEW_SITE}/`))
              return [...faults, `${path} names its link preview at ${image}, not at an address on ${PREVIEW_SITE}`];
            // Fetched where the site is checked, at the path it will have on arbona.app.
            const preview = new URL(image).pathname;
            return [
              ...faults,
              ...(await imageFaults(preview, PREVIEW_TYPES, `the link preview of ${path}, ${preview},`)),
            ];
          }),
        );
        return faults.flat();
      },
    ],
    [
      'the contact address is kept from the host’s e-mail obfuscation',
      (answered) =>
        faultsAt(toolPaths, answered, (path, { body }) =>
          [...text(body).matchAll(EMAIL_OFF)].some(([, kept]) => kept!.includes('href="mailto:'))
            ? []
            : [`${path} has no mailto: link between <!--email_off--> and <!--/email_off-->`],
        ),
    ],
    [
      'the articles run no script, and their pictures and PDFs answer',
      async (answered) => {
        const pictures = new Set<string>();
        const pageFaults = await faultsAt(articlePaths, answered, (path, { body }) => {
          const html = text(body);
          const shown = [...html.matchAll(/<img\b[^>]*?\ssrc="([^"]*)"/g)].map(([, src]) => src!);
          const foreign = shown.filter((src) => !/^\/(?!\/)/.test(src));
          for (const src of shown) if (!foreign.includes(src)) pictures.add(src);
          return [
            ...(/<script\b/i.test(html) ? [`${path} holds a script`] : []),
            ...(shown.length === ARTICLE_PICTURES
              ? []
              : [`${path} shows ${shown.length} pictures, not ${ARTICLE_PICTURES}`]),
            ...foreign.map((src) => `${path} loads a picture from another site: ${src}`),
            ...ARTICLE_PDFS.flatMap((pdf) => linkFaults(path, body, pdf)),
          ];
        });
        const pictureFaults = await Promise.all(
          [...pictures].map((src) => imageFaults(src, /^image\/webp\b/, `the articles’ picture ${src}`)),
        );
        const pdfFaults = await faultsAt(ARTICLE_PDFS, answered, (path, { body, headers }) => {
          const type = headers.get('Content-Type') ?? '';
          if (!/^application\/pdf\b/.test(type)) return [`${path} is served as '${type}', not as a PDF`];
          const file = builtFile(path);
          return !file || sameBytes(body, file) ? [] : [`${path} differs from the built file`];
        });
        return [...pageFaults, ...pictureFaults.flat(), ...pdfFaults];
      },
    ],
    [
      'each article and the tool’s page of its language link to each other',
      async (answered) => {
        const faults = await Promise.all(
          ARTICLES.flatMap(({ path, tool }) => [
            faultsAt([path], answered, (_, { body }) => linkFaults(path, body, tool)),
            faultsAt([tool], answered, (_, { body }) => linkFaults(tool, body, path)),
          ]),
        );
        return faults.flat();
      },
    ],
  ];
  if (onPublicHost)
    checks.push(
      [
        'the portfolio still answers at /',
        async () => {
          const answer = await get('/');
          if ('fault' in answer) return [answer.fault];
          if (answer.status !== 200) return [`/ answers ${answer.status}, not 200`];
          return describesThePerson(text(answer.body))
            ? []
            : [`/ is not the portfolio: it does not describe the person ${PORTFOLIO_PERSON}`];
        },
      ],
      [
        'the portfolio’s icon, which the pages declare, answers as an image',
        () => imageFaults(PORTFOLIO_ICON, /^image\//, PORTFOLIO_ICON),
      ],
    );

  return Promise.all(
    checks.map(async ([check, run]) => {
      const unchecked: string[] = [];
      /** The answer at a path if it answered 200, for the checks of its content; noted as unchecked otherwise. */
      const answered = async (path: string) => {
        const answer = await get(path);
        if (!('fault' in answer) && answer.status === 200) return answer;
        unchecked.push(path);
        return undefined;
      };
      return { check, faults: await run(answered), unchecked };
    }),
  );
}

/**
 * Whether a page's structured data describes the portfolio's author, a Person with its identifier.
 * The tool's pages name the same identifier, but only to refer to it: they give it no type.
 */
function describesThePerson(html: string): boolean {
  const nodes: unknown[] = [];
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      nodes.push(JSON.parse(json!));
    } catch {
      // Structured data that does not parse describes nothing.
    }
  }
  const describes = (node: unknown): boolean => {
    if (Array.isArray(node)) return node.some(describes);
    if (typeof node !== 'object' || node === null) return false;
    const record = node as Record<string, unknown>;
    if (record['@id'] === PORTFOLIO_PERSON && record['@type'] === 'Person') return true;
    return Object.values(record).some(describes);
  };
  return describes(nodes);
}
