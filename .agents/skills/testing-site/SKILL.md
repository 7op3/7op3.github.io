---
name: testing-site
description: Build, serve, and test the Eleventy personal site end-to-end. Use when verifying page rendering, nav, or link changes on seven.oops.wtf.
---

# Testing the personal site (Eleventy and Cloudflare Pages)

Eleventy builds this static site from Markdown and Liquid templates.

- Page text lives in `site/`.
- The page frame and shared pieces live in `site/_layouts/` and
  `site/_includes/`.
- Saved AniList and Sonosphere data lives in `site/_data/`.
- Site-wide values live in `eleventy.config.mjs`.

## Setup and local run

From the repo root:

```bash
npm install
npm run dev        # build and serve with rebuilds on change, usually at http://localhost:8080
npm run build      # write the finished site to _site/
npm test           # run the tests in test/
```

To test the Pages function the way Cloudflare runs it, run `npm run build` and
then:

```bash
npx wrangler pages dev _site --port 8788 --compatibility-date 2026-11-26
```

Cloudflare Pages also builds a preview for every push to a branch other than
`main`.

## What to verify

- **Home `/`.** The Tokyo Night tile layout is styled, not bare HTML. The tab
  title is `Home · Amelia`.
- **Navigation.** The top bar has Home, AniList, Sonosphere and Now. The footer
  has the other pages from `site/_data/navigation.json`, the light/dark switch
  and, once the feed has posts, the RSS link.
- **Theme.** The footer switch changes `data-theme` on the page and saves the
  choice to `localStorage`. Before any choice is saved, the site follows the
  operating system setting.
- **Content pages.** `/anilist/`, `/sonosphere/`, `/now/`, `/socials/`,
  `/recs/`, `/projects/`, `/contact/` and `/404.html` each show their heading.
- **Media lists.** The AniList and Sonosphere lists come from the saved
  `site/_data/*.json` files. Without JavaScript the full lists show. With
  JavaScript, `pagination.js` adds filters and "show more" buttons. On
  `/anilist/`, planned sections start collapsed and open when clicked; a
  search opens a planned section when a title inside matches.
- **Latest scrobble tiles.** `sonosphere.js` updates them through
  `/api/sonosphere` on Pages. On local ports 4000 and 8080 it calls the Worker
  directly. If the request fails, the saved track should stay on the page.
- **Discord card.** On Home, the card starts as "Status unavailable" and
  `discord.js` fills in the status from Lanyard. If Lanyard fails, it should go
  back to "Status unavailable" with the profile link still working.
- **External links.** Check each `href` in the DOM, not just the link text. The
  socials include YouTube `https://youtube.com/@7op3` and Twitter/X
  `https://twitter.com/shockhorrors`.
- **Images.** Cover art comes from AniList and Sonosphere image addresses. If
  an image server fails, the page should show its fallback instead of a broken
  image.

## Checks before committing

```bash
npm test
npm run build
npm run lint
```

`npm run lint` uses pre-commit. If it isn't installed, run
`pip install pre-commit && pre-commit install` first.

## Devin secrets needed

None. The site is public and all testing runs locally.
