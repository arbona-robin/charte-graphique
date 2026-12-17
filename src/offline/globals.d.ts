/** The version of the tool, which names the service worker's cache: set by vite.config.ts from the names of the files the build made. */
declare const __SITE_VERSION__: string;
/** The addresses of the tool's pages on the site, one per language (ADR 0019): set by vite.config.ts from the catalogue, which the service worker cannot import. */
declare const __PAGE_ADDRESSES__: string[];
