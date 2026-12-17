# Each tool is a Worker of static files, on routes in front of the portfolio

arbona.app is served by Cloudflare Pages, and the tools must live on the same origin. Each tool is its own Cloudflare Worker that only serves static files, attached to its own addresses by routes, which run before Pages. The portfolio stays on Pages, unchanged; each tool is published on its own with its own response headers, and removing its routes takes it offline. This replaces the separate routing repository the roadmap foresaw.

Requests for static files are free and unlimited on Workers, and each file may weigh 25 MiB: the runtime's (14 MB) and the model's (8.5 MB) fit (Cloudflare documentation, read on 2026-12-17).

## Considered Options

- **Moving the portfolio from Pages to a Worker and serving everything from it.** Rejected: it touches a site that works, and ties the publication of every tool to it.
- **One routing Worker in front of every tool.** Rejected: its code would run on every request and count against the free daily quota, where static files do not.
