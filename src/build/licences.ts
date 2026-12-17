/// <reference types="node" />
/**
 * The licence notices of what the site serves (#65), gathered at build time into one file at the
 * tool's root, licences.txt: the tool's own licence, the model's, then the licence text of every
 * package whose code or files the build put in the site, found from the bundle's own modules and
 * files rather than listed by hand. A package that publishes no licence text has a copy kept in
 * third-party-licences/, which names where it comes from; a package with neither stops the build.
 * The page links to nothing: the file is there for whoever looks for it.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

/** A package of node_modules whose code or files the site serves, with the licence text that goes with it. */
export interface ShippedPackage {
  name: string;
  version: string;
  /** The licence its package.json names. */
  licence: string;
  text: string;
  /** The package whose published file carries this one's code, inlined, when it is not a module of its own. */
  inside?: string;
  /** What the notice needs said besides the text. */
  note?: string;
}

/** A licence text kept in the repository for a package that publishes none, and why. */
interface KeptLicence {
  file: string;
  note: string;
}

/**
 * The commit of the runtime's repository from which its licence text was copied: the one
 * onnxruntime-web 1.31.0-dev.20260914-8d85527a0 was built from (its __commit.txt). The text is the
 * same at v1.30.0, the tag of the onnxruntime-common the worker bundles.
 */
const ONNXRUNTIME_COMMIT = '8d85527a010e294a26b274749f74294b2a32cec5';
const ONNXRUNTIME_SOURCE =
  'Its package publishes no licence text: the text below is the LICENSE of github.com/microsoft/onnxruntime ' +
  `at ${ONNXRUNTIME_COMMIT}.`;

/** The packages the site ships that publish no licence text, by name. */
const KEPT_LICENCES: Record<string, KeptLicence> = {
  'onnxruntime-web': {
    file: 'third-party-licences/onnxruntime.LICENSE',
    note:
      `${ONNXRUNTIME_SOURCE} Its WebAssembly file holds code of other projects, whose notices are at ` +
      `https://github.com/microsoft/onnxruntime/blob/${ONNXRUNTIME_COMMIT}/ThirdPartyNotices.txt`,
  },
  'onnxruntime-common': { file: 'third-party-licences/onnxruntime.LICENSE', note: ONNXRUNTIME_SOURCE },
  brotli: {
    file: 'third-party-licences/brotli-decoder.LICENSE',
    note:
      'Its package.json and readme name the MIT licence, with no licence text and no copyright line. The part ' +
      'the site ships, its decoder (dec/), carries the notice of Google Inc. and the Apache License 2.0, below.',
  },
};

/** The files a package's licence text may be in, at its root. */
const LICENCE_FILE = /^(licen[cs]e|copying)(\.(md|txt))?$/i;

/** The path in an identifier of the bundle, without the bundler's marks: a leading null character, a query. */
const pathOf = (id: string) => id.replace(/^\0/, '').replace(/\?.*$/, '');

/**
 * The folder, in node_modules, of the package a module or a file of the bundle comes from, or
 * undefined for the tool's own. Module identifiers are absolute; the original names of files are
 * relative to the project's root, given as `root`.
 */
export function packageFolderOf(id: string, root: string): string | undefined {
  const path = pathOf(id);
  const matches = [...path.matchAll(/(?:^|\/)node_modules\/((?:@[^/]+\/)?[^/]+)/g)];
  const last = matches.at(-1);
  if (!last) return undefined;
  const folder = path.slice(0, last.index + last[0].length);
  return isAbsolute(folder) ? folder : join(root, folder);
}

/**
 * The packages a published file carries inlined, as its bundler named them in a comment before
 * each, such as "// ../../node_modules/.pnpm/@huggingface+jinja@0.5.10/node_modules/@huggingface/jinja/dist/index.js".
 */
export function inlinedPackages(code: string): { name: string; version?: string }[] {
  const found = new Map<string, string | undefined>();
  for (const [, store, name] of code.matchAll(
    /^\/\/ (?:\.\.\/)*node_modules\/(?:\.pnpm\/([^/]+)\/node_modules\/)?((?:@[^/\s]+\/)?[^/\s]+)\//gm,
  ))
    found.set(name!, store ? /@([^@]+)$/.exec(store)?.[1] : undefined);
  return [...found].map(([name, version]) => ({ name, ...(version ? { version } : {}) }));
}

/** The licence text a package publishes at its root, if any. */
function publishedLicence(folder: string): string | undefined {
  const file = readdirSync(folder).find((name) => LICENCE_FILE.test(name));
  return file ? readFileSync(join(folder, file), 'utf8') : undefined;
}

/**
 * The package in a folder of node_modules, with its licence text: the one it publishes, or the
 * copy kept in the repository at `root`. Throws, naming the package, when there is neither.
 */
export function shippedPackage(folder: string, root: string): ShippedPackage {
  const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as Record<string, string>;
  const [name, version] = [manifest.name!, manifest.version!];
  const kept = KEPT_LICENCES[name];
  const text = publishedLicence(folder) ?? (kept && readFileSync(join(root, kept.file), 'utf8'));
  if (!text)
    throw new Error(
      `${name} ${version} (${folder}) ships in the site but publishes no licence text: copy its licence into ` +
        'third-party-licences/, from the release it was published from, and name it in KEPT_LICENCES (src/build/licences.ts).',
    );
  return { name, version, licence: manifest.license ?? 'not named', text, ...(kept ? { note: kept.note } : {}) };
}

/**
 * The packages inlined in a module file of a package, found as installed under it or beside it in
 * node_modules. The installed version may differ from the inlined one, which the notice says.
 */
function inlinedIn(file: string, carrierFolder: string, carrier: ShippedPackage, root: string): ShippedPackage[] {
  return inlinedPackages(readFileSync(file, 'utf8')).map(({ name, version }) => {
    const besides = carrierFolder.slice(0, carrierFolder.lastIndexOf('/node_modules/') + '/node_modules/'.length);
    const folder = [join(carrierFolder, 'node_modules', name), join(besides, name)].find((candidate) =>
      existsSync(join(candidate, 'package.json')),
    );
    if (!folder)
      throw new Error(`${name}, inlined in ${carrier.name}, is not installed: its licence text cannot be read.`);
    const installed = shippedPackage(folder, root);
    const other = version && version !== installed.version;
    return {
      ...installed,
      version: version ?? installed.version,
      inside: carrier.name,
      ...(other ? { note: `Licence text read from version ${installed.version}, as installed.` } : {}),
    };
  });
}

/**
 * The packages of node_modules that a build put in the site, from the identifiers of its modules
 * and the original names of its files, with those inlined in their scripts. Throws when one has no
 * licence text.
 */
export function shippedPackages(ids: Iterable<string>, root: string): ShippedPackage[] {
  const packages = new Map<string, ShippedPackage>();
  for (const id of ids) {
    const folder = packageFolderOf(id, root);
    if (!folder) continue;
    const carrier = packages.get(folder) ?? shippedPackage(folder, root);
    packages.set(folder, carrier);
    const path = pathOf(id);
    const file = isAbsolute(path) ? path : join(root, path);
    if (/\.(m?js|cjs)$/.test(file) && existsSync(file))
      for (const inlined of inlinedIn(file, folder, carrier, root)) packages.set(`${folder} ${inlined.name}`, inlined);
  }
  // A package installed twice, at two versions, is listed once per version.
  const unique = new Map([...packages.values()].map((shipped) => [`${shipped.name}@${shipped.version}`, shipped]));
  return [...unique.values()];
}

/** A licence's copyright lines, which differ from one package to the next, and the text they head. */
function splitCopyright(text: string): { lines: string[]; body: string } {
  const isCopyright = (line: string) =>
    /^\s*(Copyright\s*(\(c\)|©|\d{4})|©|\(c\)\s*\d{4})/i.test(line) && !line.includes('[yyyy]');
  const all = text.split(/\r?\n/);
  return {
    lines: all.filter(isCopyright).map((line) => line.trim()),
    // Blank lines around the text go, the indent of its first line stays.
    body: all
      .filter((line) => !isCopyright(line))
      .join('\n')
      .replace(/^(\s*\n)+/, '')
      .trimEnd(),
  };
}

/** The line drawn between two notices. */
const RULE = '-'.repeat(78);

/**
 * The text of licences.txt: the tool's licence, the model's, then each licence text once, after
 * the packages it covers and their copyright lines. Two packages share a text when it is the same
 * once their copyright lines are set apart, whatever its line breaks, as the ten typefaces share
 * the SIL Open Font License.
 */
export function licencesFile(own: string, model: { about: string; text: string }, packages: ShippedPackage[]): string {
  const groups = new Map<string, { body: string; packages: ShippedPackage[]; lines: string[] }>();
  const sorted = [...packages].sort((p, q) => p.name.localeCompare(q.name));
  for (const shipped of sorted) {
    const { lines, body } = splitCopyright(shipped.text);
    const key = body.replace(/\s+/g, ' ');
    const group = groups.get(key) ?? { body, packages: [], lines: [] };
    group.packages.push(shipped);
    for (const line of lines) if (!group.lines.includes(line)) group.lines.push(line);
    groups.set(key, group);
  }
  const heading = (shipped: ShippedPackage) =>
    [
      `${shipped.name} ${shipped.version} (${shipped.licence})`,
      shipped.inside ? `, inside ${shipped.inside}` : '',
      shipped.note ? `. ${shipped.note}` : '',
    ].join('');
  return [
    'Licences of what this site serves',
    '',
    'This file is written when the site is built. It holds the licence of the tool, that of the model it',
    'downloads on request, and that of every package whose code or files the site serves.',
    '',
    RULE,
    'The tool',
    '',
    own.trim(),
    '',
    RULE,
    model.about,
    '',
    model.text.trim(),
    ...[...groups.values()].flatMap(({ body, packages: covered, lines }) => [
      '',
      RULE,
      ...covered.map(heading),
      '',
      ...(lines.length > 0 ? [...lines, ''] : []),
      body,
    ]),
    '',
  ].join('\n');
}
