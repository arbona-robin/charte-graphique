/// <reference types="node" />
/**
 * The article's two pages (#75, ADR 0022), made from src/article/fr.md and en.md. The build writes
 * each at its address, with its style sheet and its pictures among the site's versioned files
 * (assets/), under names that change with their content, and the PDFs of the trial beside the French
 * page under their own names. The development server answers the same addresses, the pages made again
 * from the files at each request.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Plugin } from 'vite';
import { ARTICLE_ADDRESSES, SERVED_PDFS } from '../article/addresses.ts';
import { ARTICLE_STYLE, articleHtml } from '../article/article-html.ts';
import { ARTICLE_PICTURES_FOLDER } from '../article/pictures.ts';
import { CATALOGUE, LANGUAGES } from '../messages/catalogue.ts';

/** The PDFs of the trial, in the repository. */
const PDFS_FOLDER = 'trials/llm-comparison/outputs';

/** The plugin that serves and builds the article, the site being built into a folder that mirrors its addresses. */
export function articlePages(siteFolder: string): Plugin {
  let root = '';
  const read = (file: string) => readFileSync(`${root}/${file}`);
  const markdown = (language: string) => read(`src/article/${language}.md`).toString('utf8');
  return {
    name: 'article-pages',
    config: (_config, { command }) =>
      command === 'build' ? { build: { rollupOptions: { input: { article: ARTICLE_STYLE } } } } : undefined,
    configResolved: (config) => {
      root = config.root;
    },
    buildStart() {
      if (this.environment.config.command !== 'build') return;
      for (const name of readdirSync(`${root}/${ARTICLE_PICTURES_FOLDER}`)) {
        const file = `${ARTICLE_PICTURES_FOLDER}/${name}`;
        this.emitFile({ type: 'asset', name, originalFileName: file, source: read(file) });
      }
      const beside = ARTICLE_ADDRESSES.fr.slice(CATALOGUE.fr.address.length);
      for (const [name, file] of Object.entries(SERVED_PDFS))
        this.emitFile({ type: 'asset', fileName: `${beside}${name}`, source: read(`${PDFS_FOLDER}/${file}`) });
    },
    writeBundle(_options, bundle) {
      // The name the build gave each file, after its content.
      const built = new Map<string, string>();
      for (const output of Object.values(bundle))
        if (output.type === 'asset') for (const file of output.originalFileNames) built.set(file, output.fileName);
      const addressOf = (file: string) => {
        const name = built.get(file);
        if (!name) throw new Error(`The build holds no ${file}, which the article needs`);
        return `${CATALOGUE.fr.address}${name}`;
      };
      for (const language of LANGUAGES) {
        const page = `${root}/${siteFolder}${ARTICLE_ADDRESSES[language]}index.html`;
        mkdirSync(dirname(page), { recursive: true });
        writeFileSync(page, articleHtml(markdown(language), language, addressOf));
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const { pathname } = new URL(request.url ?? '/', 'http://localhost');
        const language = LANGUAGES.find((candidate) => ARTICLE_ADDRESSES[candidate] === pathname);
        if (language) {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(articleHtml(markdown(language), language, (file) => `/${file}`));
          return;
        }
        // Without its final slash, the address leads to the one with it, as on the site.
        if (LANGUAGES.some((candidate) => ARTICLE_ADDRESSES[candidate] === `${pathname}/`)) {
          response.statusCode = 307;
          response.setHeader('Location', `${pathname}/`);
          response.end();
          return;
        }
        const pdf = Object.entries(SERVED_PDFS).find(([name]) => pathname === `${ARTICLE_ADDRESSES.fr}${name}`)?.[1];
        if (!pdf) return next();
        response.setHeader('Content-Type', 'application/pdf');
        response.end(read(`${PDFS_FOLDER}/${pdf}`));
      });
    },
  };
}
