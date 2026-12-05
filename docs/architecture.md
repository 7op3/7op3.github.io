# Architecture in plain English

This guide explains what `7op3/7op3.github.io` does and how its pieces fit together. It is for someone who wants to understand the repo without reading every source file first.

## What the site is

Amelia's personal site at <https://seven.oops.wtf>. Eleventy turns the files in `site/` into a static website, and Cloudflare Pages serves the result. GitHub Actions refresh two JSON snapshots every six hours, a small Cloudflare Worker powers the live "latest scrobble" lookup used by the listening widgets, and the Home page can show live Discord presence through Lanyard.

## System map

```mermaid
flowchart LR
  repo["GitHub repo<br/>content, templates, snapshots"]
  actions["GitHub Actions<br/>AniList + Sonosphere refreshes"]
  pages["Cloudflare Pages<br/>static site + Function"]
  relay["Pages Function<br/>/api/sonosphere"]
  browser["Visitor browser"]
  worker["Cloudflare Worker<br/>lastfm-proxy"]
  anilist["AniList API"]
  sonosphere["Sonosphere API"]
  lanyard["Lanyard API<br/>public Discord presence"]
  discordcdn["Discord CDN<br/>avatar images"]

  anilist -->|"GraphQL snapshot"| actions
  sonosphere -->|"API snapshot"| actions
  actions -->|"commit JSON to main"| repo
  repo -->|"push triggers build"| pages
  browser -->|"static pages"| pages
  browser -->|"latest-scrobble widget"| relay
  browser -->|"Discord presence poll"| lanyard
  lanyard -->|"presence JSON"| browser
  browser -->|"avatar image request"| discordcdn
  discordcdn -->|"avatar image"| browser
  relay -->|"fixed upstream request"| worker
  worker -->|"latest track"| sonosphere
```

## Build path

`npm run build` and the Cloudflare Pages build both run Eleventy. The input is `site/`; the output is `_site/`.

```mermaid
flowchart TD
  content["site/*.md<br/>copy and page content"]
  data["site/_data/*.json<br/>AniList + Sonosphere snapshots"]
  templates["site/_layouts + _includes<br/>shared page chrome"]
  config["eleventy.config.mjs<br/>globals + Liquid filters"]
  assets["site/assets<br/>CSS, fonts, browser JS"]
  output["_site output<br/>HTML, CSS, JS, feed.xml"]
  eleventy["Eleventy build"]

  content --> eleventy
  data --> eleventy
  templates --> eleventy
  config --> eleventy
  assets --> eleventy
  eleventy --> output
```

`eleventy.config.mjs` defines the global `site` data, build timestamp, empty posts collection, Liquid filters, and passthrough copies for `site/assets`, `_redirects`, and `site/_routes.json`. Pages Functions are separate: `functions/` stays at the repo root, and Cloudflare Pages runs it. `_routes.json` tells Pages to invoke the Function only for `/api/sonosphere`.

## Data refresh path

The media lists are snapshots, not live browser API calls. Two GitHub Actions keep them fresh.

```mermaid
flowchart LR
  schedule["GitHub Actions schedule<br/>every 6 hours"] --> fetch["Fetch AniList or Sonosphere"]
  fetch --> write["Write site/_data JSON"]
  write --> commit["Commit and push to main"]
  commit --> rebuild["Cloudflare Pages rebuilds site"]
```

- `.github/workflows/update-anilist.yml` queries the AniList GraphQL API for user `warps` and writes the response shape to `site/_data/anilist.json`.
- `.github/workflows/update-sonosphere.yml` calls Sonosphere's public JSON API for user `ame` by default, normalizes the result, and writes `site/_data/sonosphere.json`.
- `lib/anilist.js` groups and deduplicates the AniList snapshot during the Eleventy build.
- The Sonosphere workflow tolerates partial API failures; if every request fails, it keeps the existing JSON.
- Both workflows commit to `main`, and that push triggers a production Pages deploy.

## Runtime listening path

The AniList and Sonosphere pages are rendered from the snapshots at build time. The latest scrobble widget is the live request described here; the Home Discord presence card is covered in the next section.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as Cloudflare Pages
  participant F as Pages Function
  participant W as lastfm-proxy Worker
  participant S as Sonosphere API

  B->>P: GET static page and assets
  P-->>B: HTML with snapshot data, CSS, JS
  B->>F: GET /api/sonosphere
  F->>F: Check shared 30-second edge cache
  alt Cache miss
    F->>W: Fixed GET, no cookies/input, 8s timeout
    W->>W: Rate limit by IP and check 30s cache
    W->>S: user.getrecenttracks limit 1
    S-->>W: Latest track JSON
    W-->>F: Normalized track JSON
  end
  F-->>B: Track JSON
  B->>B: Update listening tiles and keep snapshot on failure
```

On the published site, `site/assets/sonosphere.js` calls same-origin `/api/sonosphere`. On local Eleventy ports 4000/8080, it calls the Worker directly because Pages Functions are not running.

`functions/api/sonosphere.js` accepts GET only, uses one fixed upstream URL, forwards no query input or cookies, preserves upstream status and `Retry-After`, returns a retryable 503 on failure, and caches successful responses for 30 seconds.

`src/index.js` is the separate `lastfm-proxy` Worker. It allows only GET/OPTIONS, applies a per-IP rate limit, checks its own 30-second edge cache, calls Sonosphere's `user.getrecenttracks` with `limit=1`, and returns a normalized track object. `site/assets/sonosphere.js` polls every 30 seconds while a track is marked as playing and every 120 seconds otherwise; failures keep the snapshot visible and retry after 15 seconds up to three times.

## Discord presence path

The Home page includes `site/_includes/discord-presence.liquid` inside the "Listening, in numbers" tile and loads `site/assets/discord.js` as a module. The markup is also the no-JavaScript fallback: it links to the Discord profile and starts as "Status unavailable".

`discord.js` reads the rendered `data-discord-id` attribute, which comes from `site.discordId` in `eleventy.config.mjs`, and calls Lanyard's `https://api.lanyard.rest/v1/users/` endpoint for that ID directly from the browser. Lanyard is a public, opt-in presence API, so no token or Discord login is involved. The request sends no credentials or cookies, uses `cache: 'no-store'`, and has an 8-second timeout.

The script polls on load, every 30 seconds, when the tab becomes visible again, and on `pageshow`; it skips polls while the tab is hidden or another request is running. A valid response must belong to the configured user and carry a known Discord status (`online`, `idle`, `dnd`, or `offline`). The card prefers a recognized game/app activity, then a custom status, and suppresses activities when Discord reports offline. Names, handles, statuses, and activities are written with `textContent`; avatar images load only when the response has a valid Discord avatar hash, and the image URL is rebuilt from the configured user ID rather than copied from the response.

Any failed or malformed poll renders the fallback state instead of leaving an old status visible, so Lanyard or Discord CDN problems degrade to "Status unavailable" while the profile link keeps working.

```mermaid
flowchart LR
  config["site.discordId<br/>eleventy.config.mjs"] --> script["site/assets/discord.js<br/>browser module"]
  markup["site/_includes/discord-presence.liquid<br/>card + fallback"] --> script
  script -->|"GET presence every 30s while visible<br/>8s timeout, no credentials"| lanyard["Lanyard API<br/>api.lanyard.rest"]
  lanyard -->|"presence JSON"| script
  script -->|"validate user + status<br/>render text-only update"| card["Discord card<br/>status, activity, avatar"]
  script -->|"valid avatar hash only"| cdn["Discord CDN<br/>cdn.discordapp.com"]
  cdn -->|"avatar image"| card
  script -->|"failure or malformed response"| fallback["Status unavailable<br/>profile link remains"]
```

## Page and rendering map

| Path | What it does |
| --- | --- |
| `site/index.md` | Home bento grid: intro, latest scrobble, current media, Now update, socials, listening totals, and Discord presence. |
| `site/anilist.md` | Anime/manga collection grouped by status, with search/filter and show-more enhancements. |
| `site/sonosphere.md` | Listening page: totals, latest scrobble, top artists/albums/tracks, and recent scrobbles. |
| `site/now.md` | Monthly update; `lib/now.js` splits the rendered headings into tiles. |
| `site/projects.md`, `site/recs.md`, `site/socials.md`, `site/contact.md` | Secondary content pages. |
| `site/404.md` | Not-found page at `/404.html`. |
| `site/feed.liquid` | Atom feed at `/feed.xml`; the posts collection is currently empty. |
| `site/_layouts/base.liquid` | HTML shell: head, skip link, header, main, footer. |
| `site/_includes/header.liquid` | Primary pill navigation with four hardcoded links. |
| `site/_includes/footer.liquid` | Footer with theme toggle, secondary links from `navigation.json`, and RSS. |
| `site/_includes/discord-presence.liquid` | Home Discord card markup and no-JavaScript fallback. |
| `site/assets/main.css` | Tokyo Night/Tokyo Night Light theme and all layout styling. |
| `site/assets/site.js` | Theme toggle, system-theme fallback, and optional artwork fallback. |
| `site/assets/discord.js` | Browser module that polls Lanyard and updates the Discord card. |
| `site/assets/sonosphere.js` | Live latest-scrobble polling and DOM updates. |
| `site/assets/pagination.js` | Search/filter buttons, category buttons, and show-more controls. |
| `lib/anilist.js` | Build-time filter that groups, deduplicates, and counts AniList entries. |
| `lib/now.js` | Build-time filter that turns rendered Now headings into sections. |

## Navigation and content editing

The primary pill navigation is hardcoded in `site/_includes/header.liquid`: Home, AniList, Sonosphere, and Now. The footer's "More pages" list comes from `site/_data/navigation.json` and excludes those four primary destinations automatically.

To add a normal page, create `site/<name>.md` with front matter and add it to `site/_data/navigation.json`. To make it one of the four primary destinations, also add it to `site/_includes/header.liquid`.

Site-wide title, description, Discord ID, socials, and URL live in `eleventy.config.mjs`. The Now page's date and summary come from `site/now.md` front matter; its body is ordinary Markdown.

## Deployment

```mermaid
flowchart LR
  feature["Push to feature branch"] --> preview["Cloudflare Pages preview"]
  commit["Push to main"] --> prod["Cloudflare Pages production<br/>seven.oops.wtf"]
  data["Scheduled data refresh"] -->|"commit to main"| commit
```

Cloudflare Pages project `sevens` builds with `npx @11ty/eleventy` and publishes `_site/`. Pushes to `main` go to the custom domain; other branches get previews. Scheduled data commits to `main` therefore trigger production deploys too.

The Pages Function is deployed with the site because it lives in `functions/`. The Worker in `src/index.js` is deployed separately with `npm run worker:deploy` / `wrangler deploy`; Pages builds do not deploy it.

## Local development and verification

```sh
npm install
npm run dev       # Eleventy dev server with watch
npm run build     # write _site/
npm test          # helper, Discord presence, and Pages relay tests
npm run lint      # pre-commit hooks
npm run worker:dev # optional local Worker
```

To test the Pages Function path locally after a build:

```sh
npx wrangler pages dev _site --port 8788 --compatibility-date 2026-11-26
```

## Where to look first

- Threat boundaries and security controls: `SECURITY_MODEL.md`
- Contributor commands and template notes: `AGENTS.md`
- This file: plain-English architecture and data flow
