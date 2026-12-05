# 7op3.github.io

Amelia’s personal site — [seven.oops.wtf](https://seven.oops.wtf).

Eleventy generates the static pages, Cloudflare Pages hosts them, and GitHub
Actions refresh the AniList and Sonosphere snapshots every six hours. A small
Cloudflare Worker powers the live “latest scrobble” widget.

## Development

```sh
npm install
npm run dev        # Eleventy dev server, usually http://localhost:8080
npm run build      # static output in _site/
npm test           # Node tests for helpers and the Pages relay
npm run lint       # pre-commit hooks
npm run worker:dev # optional local Worker for src/index.js
```

If Node is installed through nvm but missing from the shell’s PATH, source
`~/.nvm/nvm.sh` before running these commands.

## How it fits together

See [docs/architecture.md](docs/architecture.md) for the plain-English map,
including Mermaid diagrams for the build, data refreshes, live listening, and
deployment.

The short version:

- `site/` contains the Markdown/Liquid pages, layouts, includes, assets, and
  JSON snapshots.
- `eleventy.config.mjs` adds global site data, Liquid filters, and copies
  static assets into `_site/`.
- `.github/workflows/` refreshes `site/_data/anilist.json` and
  `site/_data/sonosphere.json` every six hours.
- `functions/api/sonosphere.js` is the Pages Function behind
  `/api/sonosphere`; `src/index.js` is the separate Worker it calls.
- Cloudflare Pages builds `_site/` and serves the site plus the Function.

## Content and navigation

- `site/*.md`: page content, including the monthly `now.md` update and `404.md`.
- `site/feed.liquid`: Atom feed at `/feed.xml` (currently no posts).
- `site/_layouts/`, `site/_includes/`: shared page shell and components.
- `site/_data/navigation.json`: footer “More pages” list. The four primary
  destinations are hardcoded in `site/_includes/header.liquid`.
- `site/assets/main.css`: Tokyo Night/Tokyo Night Light theme and layout.
- `site/assets/site.js`: theme toggle and optional-art fallback.
- `site/assets/sonosphere.js`: live latest-scrobble updates.
- `site/assets/pagination.js`: search/filter and show-more enhancements.
- `lib/anilist.js`: groups and dedupes AniList entries for templates.
- `lib/now.js`: splits the rendered Now page into sections.
- `site/_data/anilist.json` and `site/_data/sonosphere.json`: snapshots
  refreshed by the corresponding GitHub Actions every six hours.

The top pill navigation has Home, AniList, Sonosphere, and Now at every width.
The footer links the remaining pages, RSS, and the theme toggle. All pages and
complete media lists remain available without JavaScript; the scripts add
filtering, show-more controls, and live listening updates.

## Listening integration

`src/index.js` is the `lastfm-proxy` Cloudflare Worker. It is deployed
separately from Pages with `npm run worker:deploy`; Pages builds do not deploy
it.

On the published site, `site/assets/sonosphere.js` calls same-origin
`/api/sonosphere`. `functions/api/sonosphere.js` relays one fixed Worker URL,
accepts GET only, forwards no visitor input or cookies, preserves upstream
errors/rate limits, times out after eight seconds, and shares a 30-second Pages
edge cache for successful responses. `site/_routes.json` restricts Function
invocations to this route.

Local Eleventy development on ports 4000/8080 uses the Worker’s existing
localhost CORS support and calls it directly. To exercise the Pages Function
locally after a build:

```sh
npx wrangler pages dev _site --port 8788 --compatibility-date 2026-11-26
```

The Sonosphere history page is rendered from its snapshot, independent of the
live latest-scrobble request. AniList is also fully build-time data.

## Deployment and previews

Cloudflare Pages project `sevens` builds `npx @11ty/eleventy`, output `_site`.
Pushes to `main` publish to `seven.oops.wtf`; other branches get preview
deployments. The scheduled data refreshes commit to `main`, which also triggers
a production redeploy. GitHub Actions is used for data refreshes, not site
deploys.

Worker deployment is separate: run `npm run worker:deploy` only when
`src/index.js` or `wrangler.toml` changes.
