---
name: testing-site
description: Build, serve, and test the Eleventy personal site end-to-end. Use when verifying page rendering, nav, or link changes on seven.oops.wtf.
---

# Testing the personal site (Eleventy + Cloudflare Pages)

Static site built with Eleventy and Liquid. Content lives in `site/`; shared
chrome lives in `site/_layouts/` and `site/_includes/`; snapshots live in
`site/_data/`; global site values live in `eleventy.config.mjs`.

## Setup / local run

From the repo root:

```bash
npm install
npm run dev        # Eleventy build + dev server with watch, usually http://localhost:8080
npm run build      # production static output in _site/
npm test           # helper and Pages relay regression tests
```

For a production-like Pages Function test after `npm run build`:

```bash
npx wrangler pages dev _site --port 8788 --compatibility-date 2026-11-26
```

Cloudflare Pages also creates branch previews for non-`main` pushes.

## What to verify

- **Home `/`**: Tokyo Night tile layout is styled, not bare HTML. Tab title is
  `Home · Amelia`.
- **Primary nav**: the top pill has Home, AniList, Sonosphere, and Now. The
  footer has the remaining pages from `site/_data/navigation.json`, plus RSS
  and the theme toggle.
- **Theme**: the footer toggle switches `data-theme`, persists to
  `localStorage`, and falls back to the OS preference before a choice is made.
- **Content pages**: `/anilist/`, `/sonosphere/`, `/now/`, `/socials/`,
  `/recs/`, `/projects/`, `/contact/`, and `/404.html` render their headings.
- **Media lists**: AniList and Sonosphere lists come from `site/_data/*.json`
  snapshots. Without JavaScript, the complete lists remain visible; with
  JavaScript, `pagination.js` adds filtering and show-more controls.
- **Live listening widget**: `sonosphere.js` updates the latest-scrobble tiles
  through `/api/sonosphere` on Pages, or directly against the Worker on local
  ports 4000/8080. Snapshot content should remain if the request fails.
- **External links**: check hrefs in the DOM, not just text. Socials include
  YouTube `https://youtube.com/@7op3` and Twitter/X
  `https://twitter.com/shockhorrors`.
- **Images**: cover art comes from AniList/Sonosphere URLs; optional artwork
  falls back gracefully if a CDN fails.

## Checks before committing

```bash
npm test
npm run build
npm run lint
```

`npm run lint` uses pre-commit; install it first if needed with
`pip install pre-commit && pre-commit install`.

## Devin Secrets Needed

None — the site is public and testing is entirely local.
