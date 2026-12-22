# Personal site development guide

This is Amelia's personal site. Eleventy builds it, and one hand-written CSS
file styles it with the Tokyo Night color theme. Everything runs on Node. There
is no Ruby and no CSS build step.

## Development setup

### Prerequisites

- Node.js 20 or newer (`.nvmrc` pins 22), for Eleventy and the Cloudflare Worker
- pre-commit, optional, for the lint checks

### Installation

```bash
npm install

# Optional: install the pre-commit hooks
pip install pre-commit
pre-commit install
```

## Development commands

```bash
npm run dev          # build the site and serve it, rebuilding when files change
npm run build        # write the finished site to _site/
npm test             # run the tests in test/
npm run clean        # delete _site/
npm run lint         # run the pre-commit hooks on every file
npm run worker:dev   # run the Worker in src/index.js locally
npm run worker:deploy # deploy the Worker by hand; Pages builds don't deploy it
```

## Project structure

- `site/` holds everything Eleventy builds.
  - `index.md`, `socials.md`, `recs.md`, `projects.md`, `contact.md`,
    `anilist.md`, `sonosphere.md` and `now.md` are the content pages.
  - `now.md` is the `/now/` index. Monthly updates live in `site/now/*.md`
    with `tags: [now]`; the newest one shows on `/now/`.
  - `404.md` is the not-found page. `feed.liquid` is the Atom feed at
    `/feed.xml`, built from the monthly Now updates. `sitemap.liquid` and
    `robots.liquid` build `/sitemap.xml` and `/robots.txt`.
  - `_headers` holds the Cloudflare Pages response headers, including the
    content security policy. Eleventy copies it to `_site/_headers`.
  - `_layouts/` holds the page frames: `base.liquid` wraps every page, and
    `home.liquid`, `page.liquid` and `now.liquid` sit inside it.
  - `_includes/` holds shared pieces: the head, the top links bar, the footer,
    the Discord card, and the media and track lists.
  - `_data/anilist.json` and `_data/sonosphere.json` are saved copies of the
    AniList and Sonosphere data. GitHub Actions rewrites them.
  - `_data/navigation.json` is the footer's "More pages" list.
  - `assets/` holds `main.css`, the only stylesheet, and the browser scripts:
    `theme-init.js` for the pre-paint theme attribute, `site.js` for the
    light/dark switch, `sonosphere.js` for the live latest track (loaded only
    on pages with listening tiles), `discord.js` for the Discord card, and
    `pagination.js` for search, filters, time ranges and "show more" on the
    `/sonosphere/` and `/anilist/` lists. It also holds the fonts and favicons.
- `eleventy.config.mjs` sets the site-wide values and adds the template
  helpers. `relativeUrl` and `jsonify` fill in for Jekyll filters, and
  `first_where` replaces Jekyll's `where_exp`.
- `src/index.js` is the Cloudflare Worker that fetches the latest track from
  Sonosphere.
- `functions/api/sonosphere.js` is the Pages function behind
  `/api/sonosphere`. It always calls the same Worker address.
- `lib/anilist.js` groups the AniList entries by status and removes
  duplicates for the templates.
- `lib/anilist-data.js` builds the AniList query, merges API answers into the
  snapshot and decides whether anything actually changed.
- `lib/now.js` splits the rendered Now page into one section per heading.
- `lib/sonosphere-data.js` merges Sonosphere API answers into the snapshot and
  decides whether anything actually changed.
- `scripts/update-anilist.mjs` is the fetch-and-write script run by the
  AniList workflow.
- `scripts/update-sonosphere.mjs` is the fetch-and-write script run by the
  Sonosphere workflow.
- `scripts/check-links.mjs` checks internal links and fragments in `_site/`
  after a build.
- `.github/workflows/update-anilist.yml` refreshes the AniList data every six
  hours using `scripts/update-anilist.mjs`. It reads the `ANILIST_USERNAME`
  variable and uses `warps` when it isn't set.
- `.github/workflows/update-sonosphere.yml` refreshes the Sonosphere data every
  six hours using `scripts/update-sonosphere.mjs`. It reads the
  `SONOSPHERE_USERNAME` variable and uses `ame` when it isn't set.
- `.github/workflows/ci.yml` runs tests, the build, the internal link check and
  pre-commit on pull requests and pushes to `main`.
- `.github/workflows/deploy-worker.yml` runs the tests and deploys the Worker
  when a push to `main` changes Worker files or dependencies. It reads the
  `CLOUDFLARE_API_TOKEN` Actions secret.

## Deploy

Cloudflare Pages project `sevens` deploys the site.

- A push to `main` builds and deploys the site. The build command is
  `npx @11ty/eleventy` and the output folder is `_site`.
- A push to any other branch gets a preview deployment, and Cloudflare comments
  on the pull request with its address.
- The custom domain `seven.oops.wtf` points at the Pages project.
- The AniList and Sonosphere jobs push to `main` every six hours, so each push
  also deploys the live site.
- A push to `main` that changes `src/`, `wrangler.toml`, `package.json`,
  `package-lock.json` or `.nvmrc` deploys the Worker through
  `.github/workflows/deploy-worker.yml`. It needs the `CLOUDFLARE_API_TOKEN`
  repository secret, a Cloudflare API token with Workers Scripts:Edit
  permission. The workflow can also be run by hand from the Actions tab.

GitHub Actions runs the AniList and Sonosphere data refreshes, the CI checks
and the Worker deploy. It doesn't deploy the site.

## Key features

- **Light/dark switch.** CSS custom properties hold both themes. The choice is
  saved in `localStorage`. With no saved choice the site follows the operating
  system setting. `theme-init.js` applies the theme before the page draws, so
  the wrong theme never flashes.
- **Navigation.** A floating bar at the top of every page has four links, at
  every screen width. Amelia approved this layout. The footer links the other
  pages, the RSS feed and the light/dark switch.
- **AniList page.** It is built from the saved data, with episode, chapter
  and score totals and the snapshot's last-updated time. The browser adds
  search, media type and status filters.
  Planned anime and manga render as collapsed sections that open on click
  (native `<details>`, so they work without JavaScript). The Home "On my
  shelf" tile counts only non-planned titles.
- **Latest scrobble tiles.** The page shows the saved latest track. While the
  page is open, `sonosphere.js` replaces it with the live one. If JavaScript is
  off or the request fails, the saved track stays.
- **Sonosphere page.** Top artists, albums and tracks for all time, 1 year,
  3 months, 1 month and 1 week, plus recent plays, come from
  `_data/sonosphere.json` at build time. The page makes no API calls, so it
  can't hit a rate limit. The browser switches between the time ranges and
  listening categories; all-time lists stay visible without JavaScript.
- **Discord card.** `discord.js` asks Lanyard for Amelia's Discord status
  every 30 seconds while the tab is visible. It shows "Status unavailable"
  when a request fails.
- **Visual design.** Amelia approved the rounded-tile grid layout, the Tokyo
  Night and Tokyo Night Light themes, the self-hosted DM Sans font, the rows of
  cover art and the listening lists. The Now page's date and text come from
  the newest `site/now/*.md` update, not from the templates. Add a monthly
  file with `date`, `updated`, `summary` and `tags: [now]`; `/now/` picks it
  automatically and older updates stay archived.
- **Accessibility.** The site has a skip link, visible focus outlines, ARIA
  labels and support for the reduced-motion setting.
- **Security.** `site/_headers` sends a content security policy and the other
  security headers as real response headers on Cloudflare Pages. Scripts are
  same-origin only; the outside addresses the browser may call are the Worker,
  Discord avatars and Lanyard.

## Template notes (Eleventy and Liquid)

- Include a partial with `{% include "file.liquid", var: value %}`. LiquidJS
  includes see the parent template's variables, so `site.*` and `build.*` work
  inside them. `{% render %}` doesn't share variables, so use `include`.
- Site-wide values such as the title, description, social links and address
  live in `eleventy.config.mjs` under `addGlobalData("site", ...)`, not in a
  data file.
- To add a page, create `site/<name>.md` with `layout: page.liquid`, `title`
  and `permalink` in its front matter. Then add it to
  `site/_data/navigation.json` so it shows in the footer. The four top links
  are written into `site/_includes/header.liquid`. Edit that file only to
  change those four.

## Verification steps

1. Run `npm run dev` and open every page.
2. Check the light/dark switch: it changes the theme, remembers the choice, and
   never flashes the wrong theme on load.
3. On a phone-sized window, check that the tiles stack without spilling off the
   screen, and that the top links and footer links work without JavaScript.
4. Check that the latest scrobble tiles and the AniList lists load, and that the
   browser console shows no content security policy errors.
5. Click every link in the top bar, the footer and the page text. Check that an
   unknown address shows `/404.html`.
6. Run `npm test`, `npm run build`, `node scripts/check-links.mjs` and
   `npm run lint` before you commit.

## Troubleshooting

- **The build fails with "duplicated else".** A Liquid template has an
  `{% if %}` without its `{% endif %}`. Check how the if, else and endif tags
  nest.
- **CSS, scripts or images return 404 locally.** `eleventy.config.mjs` copies
  `site/assets` and the Pages files with `addPassthroughCopy`. Don't remove
  that line.
- **The latest scrobble tiles don't update.** Check that the Worker is
  deployed, then call the Worker's address directly. Reading public Sonosphere
  data needs no API key.
- **The AniList or Sonosphere data is out of date.** Check that the
  `update-anilist.yml` and `update-sonosphere.yml` workflows are running. They
  run `scripts/update-anilist.mjs` and `scripts/update-sonosphere.mjs`, write
  to `site/_data/*.json` and fail in Actions when the refresh can't complete.
  The workflows read `ANILIST_USERNAME` (default `warps`) and
  `SONOSPHERE_USERNAME` (default `ame`).
