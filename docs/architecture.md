# How the site works

This guide explains what `7op3/7op3.github.io` does and how its parts connect. You don't need to read the source code to follow it.

## What the site is

This repo builds Amelia's personal site at <https://seven.oops.wtf>.

- Eleventy turns the files in `site/` into plain HTML pages.
- Cloudflare Pages hosts those pages.
- Every six hours, GitHub Actions downloads Amelia's AniList and Sonosphere data and saves it as two JSON files in the repo.
- A small Cloudflare Worker fetches the track Amelia played most recently, for the "latest scrobble" tiles.
- The Home page shows Amelia's Discord status, which the browser gets from Lanyard, a public Discord status service.

## System map

Each box is one part of the system. Each arrow is a request or a piece of data moving between two parts.

```mermaid
flowchart LR
  repo["GitHub repo<br/>pages, templates, saved data"]
  actions["GitHub Actions<br/>AniList and Sonosphere refreshes"]
  pages["Cloudflare Pages<br/>the site and its function"]
  relay["Pages function<br/>/api/sonosphere"]
  browser["Visitor's browser"]
  worker["Cloudflare Worker<br/>lastfm-proxy"]
  anilist["AniList API"]
  sonosphere["Sonosphere API"]
  lanyard["Lanyard API<br/>public Discord status"]
  discordcdn["Discord image server<br/>avatar images"]

  anilist -->|"anime and manga lists"| actions
  sonosphere -->|"listening history"| actions
  actions -->|"commit JSON to main"| repo
  repo -->|"each push starts a build"| pages
  browser -->|"asks for pages"| pages
  browser -->|"asks for the latest track"| relay
  browser -->|"asks for Discord status every 30 seconds"| lanyard
  lanyard -->|"status"| browser
  browser -->|"asks for the avatar"| discordcdn
  discordcdn -->|"avatar image"| browser
  relay -->|"always the same request"| worker
  worker -->|"asks for the latest track"| sonosphere
```

## Building the site

`npm run build` on your machine and the build on Cloudflare Pages both run Eleventy. Eleventy reads `site/` and writes the finished site to `_site/`.

```mermaid
flowchart TD
  content["site/*.md<br/>page text"]
  data["site/_data/*.json<br/>saved AniList and Sonosphere data"]
  templates["site/_layouts and site/_includes<br/>shared page frame"]
  config["eleventy.config.mjs<br/>site-wide values and template helpers"]
  assets["site/assets<br/>CSS, fonts, browser JavaScript"]
  output["_site/<br/>HTML, CSS, JavaScript, feed.xml"]
  eleventy["Eleventy build"]

  content --> eleventy
  data --> eleventy
  templates --> eleventy
  config --> eleventy
  assets --> eleventy
  eleventy --> output
```

`eleventy.config.mjs` does five jobs:

- It sets the site-wide `site` values, such as the title and social links.
- It records the time of the build.
- It collects the monthly Now updates, newest first, for the Now page and feed.
- It adds the helpers the templates use.
- It copies `site/assets`, `_redirects`, `site/_routes.json` and `site/_headers` into `_site/` unchanged.

The Pages function in `functions/` isn't part of the Eleventy build. It stays at the top of the repo, and Cloudflare Pages runs it next to the built site. `_routes.json` tells Cloudflare to run the function for `/api/sonosphere` only.

## Refreshing the data

The AniList and Sonosphere lists on the site come from saved JSON files, not from live requests in the browser. Two scheduled GitHub Actions jobs keep those files up to date.

```mermaid
flowchart LR
  schedule["GitHub Actions schedule<br/>every 6 hours"] --> fetch["Download AniList or Sonosphere data"]
  fetch --> write["Write the JSON file in site/_data"]
  write --> commit["Commit and push to main"]
  commit --> rebuild["Cloudflare Pages rebuilds the site"]
```

- `.github/workflows/update-anilist.yml` runs `scripts/update-anilist.mjs`, which asks the AniList API for the lists of user `warps` and saves the answer, with a `fetchedAt` timestamp, to `site/_data/anilist.json`. The `ANILIST_USERNAME` setting changes the user. It only rewrites the file when the lists changed.
- `.github/workflows/update-sonosphere.yml` runs `scripts/update-sonosphere.mjs`, which asks Sonosphere's public API for the listening history of user `ame`, including top artists, albums and tracks for all time, 1 year, 3 months, 1 month and 1 week, tidies it into one shape, and saves it to `site/_data/sonosphere.json`. The `SONOSPHERE_USERNAME` setting changes the user.
- If some Sonosphere requests fail, the job keeps that section from the previous snapshot and only replaces the sections that succeeded. If every request fails, it keeps the old file and the job fails, so the failure shows up in GitHub Actions. The AniList job also fails when its request fails. A previous snapshot without ranges keeps its old top lists as the all-time range.
- `lib/sonosphere-data.js` does the merge and compares the result with the old snapshot, ignoring `fetchedAt`. The job writes and commits only when the content actually changed, so scheduled runs with identical data don't trigger a build.
- During the build, `lib/anilist.js` groups the AniList entries by status and removes duplicates.
- Both jobs push to `main` when their data changed, so each real change also updates the live site.

## The live "latest scrobble" tiles

Eleventy builds the AniList and Sonosphere pages from the saved data. The "latest scrobble" tiles are the one part that the browser updates with a live request. This diagram shows that request from start to finish.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as Cloudflare Pages
  participant F as Pages function
  participant W as lastfm-proxy Worker
  participant S as Sonosphere API

  B->>P: Ask for a page
  P-->>B: Page with saved data, CSS and JavaScript
  B->>F: Ask /api/sonosphere for the latest track
  F->>F: Reuse an answer from the last 30 seconds if there is one
  alt No recent answer
    F->>W: Send the same fixed request, with nothing from the visitor, and wait up to 8 seconds
    W->>W: Check this visitor's request limit and reuse an answer from the last 30 seconds if there is one
    W->>S: Ask for the single most recent track
    S-->>W: Latest track
    W-->>F: Latest track in the site's format
  end
  F-->>B: Latest track
  B->>B: Update the tiles, or keep the saved data if the request failed
```

On the live site, `site/assets/sonosphere.js` asks the site's own `/api/sonosphere` address. When you run the site locally on port 4000 or 8080, the Pages function isn't running, so the script calls the Worker directly.

`functions/api/sonosphere.js` handles `/api/sonosphere`:

- It accepts only GET requests.
- It always sends the same request to the same Worker address.
- It passes on nothing from the visitor, not even the query string or cookies.
- It passes the Worker's status code and `Retry-After` header back to the browser unchanged.
- If the Worker can't be reached, it answers with status 503, which tells the browser to try again later.
- Cloudflare keeps each good answer for 30 seconds. Failures are never kept.

`src/index.js` is the `lastfm-proxy` Worker, deployed separately from the site:

- It accepts only GET and OPTIONS requests.
- It limits how often each IP address can call it.
- It keeps its own copy of each good answer for 30 seconds.
- It asks Sonosphere's `user.getrecenttracks` for one track, with an eight-second timeout, and returns it in the site's own format.
- If Sonosphere fails, it answers with status 503 and caches nothing, so a short outage doesn't look like "nothing playing".

`site/assets/sonosphere.js` is loaded only on pages with listening tiles (Home, Now and Sonosphere). It asks again every 30 seconds while a track is playing and every 120 seconds when nothing is playing, and gives up on a request after eight seconds. If a request fails, the tiles keep showing the saved data, and the script tries again after 15 seconds, up to three times.

## The Discord status card

The "Listening, in numbers" tile on the Home page includes `site/_includes/discord-presence.liquid` and loads `site/assets/discord.js`. The card starts as a link to Amelia's Discord profile that says "Status unavailable". Visitors without JavaScript keep seeing that.

`site.discordId` in `eleventy.config.mjs` sets which Discord user the card shows. The template writes that ID into the page, and `discord.js` reads it from there. The script then asks Lanyard's `https://api.lanyard.rest/v1/users/` address for that user, straight from the browser.

Lanyard only tracks people who joined it, and anyone can read their status, so the site needs no token or Discord login. The request carries no cookies or login details, the browser doesn't cache it, and the script gives up after eight seconds.

The script asks for the status at these times:

- when the page loads
- every 30 seconds
- when the tab becomes visible again
- when the browser shows the page again from its back/forward history

It skips a check while the tab is hidden or while the previous request is still running.

The script only accepts an answer that is about the configured user and has one of Discord's four statuses: `online`, `idle`, `dnd` (do not disturb) or `offline`. The card shows a game or app the user is running if it recognizes one. If not, it shows the user's custom status. When the user is offline, it shows no activity.

The script writes every name and status as plain text, so nothing in Lanyard's answer can run as code on the page. It loads an avatar only when the answer has a valid Discord avatar ID, and it builds the image address itself from the configured user ID.

If any check fails or the answer is malformed, the card goes back to "Status unavailable" instead of showing an old status. The profile link keeps working when Lanyard or the Discord image server is down.

```mermaid
flowchart LR
  config["site.discordId<br/>eleventy.config.mjs"] --> script["site/assets/discord.js<br/>runs in the browser"]
  markup["site/_includes/discord-presence.liquid<br/>card and its starting state"] --> script
  script -->|"ask for status every 30 seconds while visible<br/>give up after 8 seconds, no cookies"| lanyard["Lanyard API<br/>api.lanyard.rest"]
  lanyard -->|"status"| script
  script -->|"check the user and status<br/>write them as plain text"| card["Discord card<br/>status, activity, avatar"]
  script -->|"only with a valid avatar ID"| cdn["Discord image server<br/>cdn.discordapp.com"]
  cdn -->|"avatar image"| card
  script -->|"failed or malformed answer"| fallback["Status unavailable<br/>profile link still works"]
```

## Where each page and script lives

| Path | What it does |
| --- | --- |
| `site/index.md` | The Home page: a grid of tiles with an intro, the latest scrobble, current anime and manga, the Now update, socials, listening totals and the Discord card. |
| `site/anilist.md` | Amelia's anime and manga, grouped by status, with collection stats and search, media type and status filters. Planned titles are collapsed until opened. |
| `site/sonosphere.md` | The listening page: totals, the latest scrobble, top artists, albums and tracks for each time range, and recent plays. |
| `site/now.md` | The `/now/` index, showing the newest monthly update. `lib/now.js` turns each heading into its own tile. |
| `site/now/*.md` | Monthly Now updates, tagged `now`. Older updates stay at `/now/YYYY-MM/`. |
| `site/projects.md`, `site/recs.md`, `site/socials.md`, `site/contact.md` | The other content pages. |
| `site/404.md` | The not-found page at `/404.html`. |
| `site/feed.liquid` | The Atom feed at `/feed.xml`, with one entry per monthly Now update. |
| `site/sitemap.liquid` | The sitemap at `/sitemap.xml`. |
| `site/robots.liquid` | The robots file at `/robots.txt`, pointing at the sitemap. |
| `site/_headers` | Cloudflare Pages response headers: content security policy, HSTS, and the other security headers. |
| `site/_layouts/base.liquid` | The frame around every page: the head, the skip link, the header, the main content and the footer. |
| `site/_includes/header.liquid` | The links bar at the top, with four links written in by hand. |
| `site/_includes/footer.liquid` | The footer, with the light/dark switch, the links from `navigation.json` and the RSS link. |
| `site/_includes/discord-presence.liquid` | The Discord card and what it shows without JavaScript. |
| `site/assets/main.css` | All styling, including the Tokyo Night dark and light color themes. |
| `site/assets/theme-init.js` | Applies the saved or system theme to the page before it draws. |
| `site/assets/site.js` | The light/dark switch, the switch to the system theme when no choice is saved, and a fallback for cover images that fail to load. |
| `site/assets/discord.js` | Asks Lanyard for Amelia's Discord status and updates the card. |
| `site/assets/sonosphere.js` | Asks for the latest track and updates the tiles. |
| `site/assets/pagination.js` | The search box, media type and status filters, listening category and time range buttons, and "show more" buttons. |
| `lib/anilist.js` | Groups, deduplicates, counts and totals the AniList entries during the build, marking planned sections so they render collapsed. |
| `lib/anilist-data.js` | Builds the AniList query, merges API answers with the previous snapshot and detects real changes. |
| `lib/now.js` | Splits the Now page into sections during the build. |
| `lib/sonosphere-data.js` | Merges Sonosphere API answers with the previous snapshot and detects real changes. |
| `scripts/update-anilist.mjs` | Fetches AniList data for the scheduled job and writes the snapshot when it changed. |
| `scripts/update-sonosphere.mjs` | Fetches Sonosphere data for the scheduled job and writes the snapshot when it changed. |
| `scripts/check-links.mjs` | Checks internal links, assets and fragments in `_site/`; CI runs it after the build. |

## Navigation and editing content

The links bar at the top of every page has four links written into `site/_includes/header.liquid`: Home, AniList, Sonosphere and Now. The footer's "More pages" list comes from `site/_data/navigation.json`. The footer leaves out those four pages by itself.

To add a page, create `site/<name>.md` with front matter, the settings block at the top of the file. Then add the page to `site/_data/navigation.json`. To put it in the top links bar too, also add it to `site/_includes/header.liquid`.

`eleventy.config.mjs` holds the site title, description, Discord ID, social links and address. Monthly Now updates live in `site/now/*.md` with `date`, `updated`, `summary` and `tags: [now]` in their front matter; the newest one supplies the date and summary on `/now/` and Home.

## Deployment

```mermaid
flowchart LR
  feature["Push to another branch"] --> preview["Cloudflare Pages preview"]
  commit["Push to main"] --> prod["Cloudflare Pages live site<br/>seven.oops.wtf"]
  data["Scheduled data refresh"] -->|"commit to main"| commit
```

Cloudflare Pages project `sevens` runs `npx @11ty/eleventy` and publishes `_site/`. A push to `main` updates `seven.oops.wtf`. A push to any other branch gets its own preview address. The scheduled data jobs push to `main`, so they update the live site too.

The Pages function goes live with the site because it lives in `functions/`. The Worker in `src/index.js` doesn't. `.github/workflows/deploy-worker.yml` runs the tests and deploys it when a push to `main` changes `src/`, `wrangler.toml`, `package.json`, `package-lock.json` or `.nvmrc`. You can also deploy it by hand with `npm run worker:deploy`, which runs `wrangler deploy`, or from the Actions tab. The workflow needs the `CLOUDFLARE_API_TOKEN` repository secret, a Cloudflare API token with Workers Scripts:Edit permission.

## Running and checking it locally

```sh
npm install
npm run dev        # build the site and serve it, rebuilding when files change
npm run build      # write the finished site to _site/
node scripts/check-links.mjs # check internal links in _site/
npm test           # run the tests for the helpers, scripts, Discord card and Pages function
npm run lint       # run the pre-commit checks
npm run worker:dev # optional: run the Worker locally
```

To test the Pages function locally, build the site and run:

```sh
npx wrangler pages dev _site --port 8788 --compatibility-date 2026-11-26
```

## Other docs

- `SECURITY_MODEL.md` lists what could go wrong and what protects the site.
- `AGENTS.md` lists commands and template rules for anyone changing the code.
