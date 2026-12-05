# Personal Site Development Guide

This is an Eleventy-based personal site with a hand-authored Tokyo Night
CSS theme. Node only — no Ruby, no build step for CSS.

## Development Setup

### Prerequisites

- Node.js (for Eleventy and the Cloudflare Worker)
- Pre-commit (optional, for code quality checks)

### Installation

```bash
npm install

# Install pre-commit hooks (optional)
pip install pre-commit
pre-commit install
```

## Development Commands

```bash
npm run dev          # build + dev server (watch mode)
npm run build        # build to _site/
npm test             # normalization and Pages relay regression tests
npm run clean        # remove _site/
npm run lint         # pre-commit hooks across all files
```

## Project Structure

- `site/` — the website input directory
  - `index.md`, `socials.md`, `recs.md`, `projects.md`, `contact.md`,
    `anilist.md`, `sonosphere.md` — content pages
  - `404.md` — not-found page, `feed.liquid` — Atom feed at `/feed.xml`
  - `_layouts/` — `base.liquid` (shell), `home.liquid`, `page.liquid`, `now.liquid`
  - `_includes/` — head, pill navigation, footer, media/track partials
  - `_data/anilist.json`, `_data/sonosphere.json` — external data
    (updated by GitHub Actions)
  - `assets/` — `main.css` (single hand-authored stylesheet), `sonosphere.js`,
    `pagination.js` (show-more pagination for `/sonosphere/` + `/anilist/` lists),
    favicons
- `eleventy.config.mjs` — config, global site data, Liquid filter shims
  (`relativeUrl`, `first_where` replaces Jekyll's `where_exp`, `jsonify`)
- `src/index.js` — existing Cloudflare Worker for the Sonosphere API proxy
- `functions/api/sonosphere.js` — fixed same-origin listening relay for Pages
- `lib/anilist.js` — deduplicated media/status sections for templates
- `.github/workflows/update-anilist.yml` — refreshes AniList data every 6 hours
- `.github/workflows/update-sonosphere.yml` — refreshes Sonosphere data every 6 hours

## Deploy

The site is deployed with **Cloudflare Pages** (project `sevens`):

- Pushes to `main` build and deploy automatically (build command
  `npx @11ty/eleventy`, output `_site`)
- Other branches get preview deployments; PR comments are enabled
- The custom domain `seven.oops.wtf` is attached to the Pages project
- The data bots (AniList, Sonosphere) push to `main` every 6 hours, which also
  triggers a production redeploy

GitHub Actions is only used for the AniList/Sonosphere data refreshes, not deploys.

## Key Features

- **Theme Toggle**: light/dark via CSS custom properties, persisted in
  `localStorage`, falls back to OS preference, no flash of wrong theme
- **Navigation**: Amelia's approved four-link floating pill at every width.
  Secondary routes, RSS and the theme switch remain available in the footer.
- **AniList Integration**: auto-updated data with client-side filtering
- **Sonosphere Widget**: live updates enhance the latest-scrobble tiles.
  Static snapshots remain visible without JavaScript or if requests fail.
- **Sonosphere page**: top artists/albums/tracks + recent plays, rendered
  statically from `_data/sonosphere.json` (no runtime API calls, so no
  rate-limit exposure)
- **Visual system**: approved Rounded tiles bento layout, Tokyo Night and
  Tokyo Night Light, locally hosted DM Sans, cover shelves and listening lists.
  The monthly date and copy come from `site/now.md`, not hardcoded templates.
- **Accessibility**: skip link, focus states, ARIA labels, reduced-motion support
- **Security**: CSP meta tag controls the Worker, AniList, and Lanyard browser-callable origins

## Templates notes (Eleventy + Liquid)

- Includes use `{% include "file.liquid", var: value %}` — LiquidJS includes
  share the parent scope, so `site.*` / `build.*` globals are visible inside
  them. `{% render %}` does NOT share scope; prefer `include`.
- Site-wide values (title, description, socials, url) live in
  `eleventy.config.mjs` under `addGlobalData("site", ...)`, not a data file.
- To add a nav page: create `site/<name>.md` with front matter
  (`layout: page.liquid`, `title`, `permalink`), then add the link in
  `site/_data/navigation.json`. The four primary destinations live in
  `site/_includes/header.liquid`; other destinations are linked in the footer.

## Verification Steps

1. `npm run dev` and check all pages
2. Theme toggle: light/dark switch, persistence, no flash
3. Mobile: tiles collapse without overflow; the pill and footer links remain
   usable without JavaScript
4. Sonosphere and AniList widgets load (check console for CSP errors)
5. All nav links and in-page links work; `/404.html` renders for unknown paths
6. `npm test` and `npm run lint` before committing

## Troubleshooting

- **Build fails with "duplicated else"** — an unclosed `{% if %}` in a Liquid
  template; check nesting of if/else/endif.
- **Assets 404 locally** — `site/assets` is copied via
  `addPassthroughCopy({ "site/assets": "assets" })`; don't remove it.
- **Sonosphere widget not loading** — verify the worker is deployed and
  test the worker endpoint directly. Public Sonosphere reads need no API key.
- **AniList/Sonosphere data stale** — check the `update-anilist.yml` /
  `update-sonosphere.yml` workflows run; they write to `site/_data/*.json`.
  The Sonosphere workflow uses `SONOSPHERE_USERNAME` (default `ame`).
