/// <reference types="node" />
/**
 * licences.txt (#65): what can be known of it without a build. The packages are read from
 * node_modules as installed; the list of what the site ships was read from the bundles of a build
 * on 2026-12-17 (vite 8.4.2), so that a dependency that stops publishing its licence text is found
 * here before a build fails on it.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import thirdParty from '../../THIRD-PARTY.md?raw';
import { inlinedPackages, licencesFile, packageFolderOf, shippedPackages, type ShippedPackage } from './licences.ts';

const root = fileURLToPath(new URL('../..', import.meta.url)).replace(/\/$/, '');

/** The packages of node_modules the bundles held on 2026-12-17, each by one of its modules or files. */
const SHIPPED_IDS = [
  'node_modules/@huggingface/transformers/dist/transformers.web.js',
  'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
  'node_modules/onnxruntime-common/dist/esm/index.js',
  'node_modules/fontkit/dist/browser/core.js',
  'node_modules/restructure/index.js',
  'node_modules/fflate/esm/browser.js',
  'node_modules/unicode-properties/index.js',
  'node_modules/unicode-trie/index.js',
  'node_modules/brotli/dec/decode.js',
  ...[
    'atkinson-hyperlegible-next',
    'bricolage-grotesque',
    'eb-garamond',
    'fraunces',
    'inter',
    'jost',
    'libre-franklin',
    'literata',
    'nunito',
    'space-grotesk',
  ].map((family) => `node_modules/@fontsource-variable/${family}/files/${family}-latin-wght-normal.woff2`),
];

const MIT = (holder: string) =>
  [
    'MIT License',
    '',
    `Copyright (c) ${holder}`,
    '',
    'Permission is hereby granted, free of charge, to any person obtaining a copy',
    'of this software.',
  ].join('\n');

const shipped = (name: string, text: string): ShippedPackage => ({ name, version: '1.0.0', licence: 'MIT', text });

describe('the package a file of the bundle comes from', () => {
  it('is named by the last node_modules of its path, scoped or not, whatever its query', () => {
    expect(packageFolderOf('/site/node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url', '/site')).toBe(
      '/site/node_modules/onnxruntime-web',
    );
    expect(packageFolderOf('/site/node_modules/a/node_modules/@scope/b/index.js', '/site')).toBe(
      '/site/node_modules/a/node_modules/@scope/b',
    );
  });

  it('is found from the project root for the original name of a file, which is relative', () => {
    expect(packageFolderOf('node_modules/@fontsource-variable/inter/files/inter.woff2', '/site')).toBe(
      '/site/node_modules/@fontsource-variable/inter',
    );
  });

  it("is none for the tool's own modules", () => {
    expect(packageFolderOf('/site/src/main.ts', '/site')).toBeUndefined();
  });
});

describe('the packages a published file carries inlined', () => {
  it('are read from the comments its bundler wrote before each, with their versions', () => {
    const code = [
      '// src/env.js',
      '// ../../node_modules/.pnpm/@huggingface+jinja@0.5.10/node_modules/@huggingface/jinja/dist/index.js',
      'var a = 1;',
      '// ../../node_modules/.pnpm/@huggingface+tokenizers@0.2.0/node_modules/@huggingface/tokenizers/dist/tokenizers.mjs',
      '// node_modules/plain/index.js',
    ].join('\n');
    expect(inlinedPackages(code)).toEqual([
      { name: '@huggingface/jinja', version: '0.5.10' },
      { name: '@huggingface/tokenizers', version: '0.2.0' },
      { name: 'plain' },
    ]);
  });
});

describe('licences.txt', () => {
  const file = licencesFile(
    'MIT License\n\nCopyright (c) 2026 The Author',
    { about: 'The model', text: 'Model licence' },
    [shipped('b', MIT('2020 B')), shipped('a', MIT('2019 A')), shipped('c', 'Another licence')],
  );

  it("opens with the tool's licence, then the model's", () => {
    expect(file.indexOf('2026 The Author')).toBeLessThan(file.indexOf('Model licence'));
  });

  it('gives a text shared by several packages once, after their names and each copyright line', () => {
    expect(file.match(/Permission is hereby granted/g)).toHaveLength(1);
    expect(file).toContain(
      ['a 1.0.0 (MIT)', 'b 1.0.0 (MIT)', '', 'Copyright (c) 2019 A', 'Copyright (c) 2020 B', '', 'MIT License'].join(
        '\n',
      ),
    );
    expect(file).toContain('c 1.0.0 (MIT)\n\nAnother licence');
  });

  it('keeps the lines of a licence that only begin with the word, as the OFL\'s "Copyright Holder"', () => {
    const ofl = 'Copyright 2020 The Authors\n\nreserved by the\nCopyright Holder. This restriction';
    expect(licencesFile('', { about: '', text: '' }, [shipped('font', ofl)])).toContain(
      'reserved by the\nCopyright Holder. This restriction',
    );
  });
});

describe('the packages the site ships, as installed', () => {
  const packages = shippedPackages(SHIPPED_IDS, root);
  const names = packages.map(({ name }) => name);

  it('each have a licence text, published or kept in the repository', () => {
    for (const { name, text } of packages) expect(text.length, name).toBeGreaterThan(200);
  });

  it('are in the tables of THIRD-PARTY.md, the code at the version installed', () => {
    for (const { name, version } of packages) {
      const row = thirdParty.split('\n').find((line) => line.startsWith(`| \`${name}\``));
      expect(row, name).toBeDefined();
      if (!name.startsWith('@fontsource-variable/')) expect(row, name).toContain(`| ${version} |`);
      else expect(thirdParty).toContain(`\`@fontsource-variable/<family>\` ${version}`);
    }
  });

  it('include those that Transformers.js carries inlined in its published file', () => {
    expect(names).toEqual(expect.arrayContaining(['@huggingface/jinja', '@huggingface/tokenizers']));
  });

  it("give the runtime the licence copied from its repository, which names Microsoft, with a link to its WebAssembly file's notices", () => {
    const runtime = packages.find(({ name }) => name === 'onnxruntime-web')!;
    expect(runtime.text).toContain('Copyright (c) Microsoft Corporation');
    expect(runtime.note).toMatch(/ThirdPartyNotices\.txt$/);
  });

  it('give the ten typefaces the SIL Open Font License once, with ten copyright lines', () => {
    const file = licencesFile('', { about: '', text: '' }, packages);
    expect(file.match(/SIL OPEN FONT LICENSE Version 1\.1/g)).toHaveLength(1);
    const typefaces = packages.filter(({ name }) => name.startsWith('@fontsource-variable/'));
    expect(typefaces).toHaveLength(10);
    for (const { text } of typefaces) expect(file).toContain(text.split('\n')[0]);
  });
});

it('stops, naming the package, when a package the site ships publishes no licence text and none is kept', () => {
  const folder = join(mkdtempSync(join(tmpdir(), 'licences-')), 'node_modules', 'unlicensed');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'package.json'), JSON.stringify({ name: 'unlicensed', version: '2.0.0', license: 'MIT' }));
  writeFileSync(join(folder, 'index.js'), '');
  expect(() => shippedPackages([join(folder, 'index.js')], root)).toThrow(
    /unlicensed 2\.0\.0 .*publishes no licence text/,
  );
});
