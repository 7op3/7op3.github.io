# 7op3.github.io

This repo is the source for Amelia's personal site, [seven.oops.wtf](https://seven.oops.wtf).

Four services keep it running:

- Eleventy turns the files in `site/` into plain HTML pages.
- Cloudflare Pages hosts those pages and rebuilds them on every push to `main`.
- GitHub Actions download fresh AniList and Sonosphere data every six hours.
- A small Cloudflare Worker fetches the latest track for the live "latest scrobble" tile.

The Home page also shows Amelia's Discord status. The visitor's browser asks Lanyard, a public Discord status service, for it directly.

## Development

```sh
npm install
npm run dev        # build the site and serve it, usually at http://localhost:8080
npm run build      # write the finished site to _site/
npm test           # run the Node tests for the helpers, the Discord card and the Pages relay
npm run lint       # run the pre-commit checks
npm run worker:dev # optional: run the Worker in src/index.js locally
```

If Node was installed with nvm and the shell can't find it, run `source ~/.nvm/nvm.sh` first.

## How it fits together

[docs/architecture.md](docs/architecture.md) explains the whole repo in plain English. It has diagrams for the build, the data refreshes, the requests a visitor's browser makes, and deployment.

The short version:

- `site/` holds the pages, the templates, the CSS and JavaScript, and the saved AniList and Sonosphere data.
- `eleventy.config.mjs` sets site-wide values such as the title and social links, adds template helpers, and copies static files into `_site/`.
- `.github/workflows/` holds the two scheduled jobs that rewrite `site/_data/anilist.json` and `site/_data/sonosphere.json` every six hours.
- `functions/api/sonosphere.js` answers requests to `/api/sonosphere` on the live site. It passes each request on to the Worker in `src/index.js`.
- `site/_includes/discord-presence.liquid` and `site/assets/discord.js` build the Discord card on the Home page. The browser calls Lanyard itself, so no Worker or API key is involved.
- Cloudflare Pages builds `_site/` and serves it together with the function above.

## Content and navigation

| File or folder | What it holds |
| --- | --- |
| `site/*.md` | The text of each page, including the `now.md` index and the `404.md` not-found page. |
| `site/now/*.md` | Monthly Now updates, tagged `now`. The newest shows at `/now/`; older ones stay at `/now/YYYY-MM/`. |
| `site/feed.liquid` | The Atom feed at `/feed.xml`, built from the monthly Now updates. |
| `site/_layouts/`, `site/_includes/` | The page frame and the pieces shared between pages. |
| `site/_data/navigation.json` | The "More pages" list in the footer. |
| `site/_includes/header.liquid` | The four main links at the top of every page. They are written into this file by hand. |
| `site/assets/main.css` | All styling, including the Tokyo Night dark and light color themes. |
| `site/assets/site.js` | The light/dark switch, and a fallback for cover images that fail to load. |
| `site/_includes/discord-presence.liquid` | The Discord card, and what it shows when JavaScript is off. |
| `site/assets/discord.js` | Asks Lanyard for Amelia's Discord status and updates the card. |
| `site/assets/sonosphere.js` | Updates the "latest scrobble" tiles while the page is open. |
| `site/assets/pagination.js` | Adds search, filter buttons and "show more" buttons to long lists. |
| `lib/anilist.js` | Groups the AniList entries by status, removes duplicates and sums progress and score totals. |
| `lib/anilist-data.js` | Builds the AniList query, merges API answers into the saved snapshot and detects real changes. |
| `lib/now.js` | Splits the Now page into one tile per heading. |
| `site/_data/anilist.json`, `site/_data/sonosphere.json` | Saved copies of the AniList and Sonosphere data. The scheduled jobs rewrite them every six hours. |
| `scripts/check-links.mjs` | Checks internal links in `_site/` after a build. CI runs it on every push and pull request. |

The links bar at the top of every page has Home, AniList, Sonosphere and Now, on phones and desktops alike. The footer links the other pages, the RSS feed and the light/dark switch.

Every page and every full media list works without JavaScript. The scripts only add filtering, "show more" buttons, live listening updates and the Discord status.

## Listening data

`src/index.js` is a Cloudflare Worker called `lastfm-proxy`. Pages builds don't deploy it. Run `npm run worker:deploy` to deploy it by hand.

On the live site, `site/assets/sonosphere.js` asks the site's own `/api/sonosphere` address for the latest track. `functions/api/sonosphere.js` handles that address. It follows these rules:

- It always calls the same Worker address.
- It accepts only GET requests.
- It passes on nothing from the visitor, not even cookies.
- It passes the Worker's errors and rate-limit replies back to the browser unchanged.
- It gives up after eight seconds.
- Cloudflare keeps each good answer for 30 seconds and gives it to every visitor in that window.

`site/_routes.json` makes Cloudflare run the function for `/api/sonosphere` only.

When you run the site locally with `npm run dev`, the function isn't running. On ports 4000 and 8080 the script calls the Worker directly instead, and the Worker accepts requests from localhost. To test the function locally, build the site and run:

```sh
npx wrangler pages dev _site --port 8788 --compatibility-date 2026-11-26
```

The Sonosphere page itself doesn't use the live request. Eleventy builds it from the saved data. The AniList page is built from saved data too.

## Discord status

The "Listening, in numbers" tile on the Home page has a Discord card. `site/_includes/discord-presence.liquid` writes the card into the page as a link to Amelia's Discord profile that says "Status unavailable". `site/assets/discord.js` then fills in the real status.

The script asks Lanyard for the status when the page loads and every 30 seconds after that while the tab is visible. It asks for the Discord user set as `site.discordId` in `eleventy.config.mjs`. Lanyard only tracks people who joined it, and anyone can read their status.

The request carries no cookies or login details, and the browser doesn't cache it. The script gives up after eight seconds and checks that the answer looks right. If anything fails, the card goes back to "Status unavailable" so it never shows an old status. When Discord sends a valid avatar, the browser loads the image from Discord's image server. The site's content security policy already allows images from any `https:` address.

No Pages function or Worker sits in the middle. The only change the security policy needed was to allow `https://api.lanyard.rest` in `connect-src`. `test/discord.test.js` tests how the script checks answers, picks which activity to show, writes text safely and recovers from failures.

## Deployment and previews

Cloudflare Pages project `sevens` runs `npx @11ty/eleventy` and publishes the `_site` folder.

- A push to `main` updates `seven.oops.wtf`.
- A push to any other branch gets its own preview address.
- The scheduled data jobs push to `main` when their data changes, so each refresh also updates the live site.
- GitHub Actions doesn't build or deploy the site; Cloudflare Pages does. CI runs the tests, builds the site, checks its internal links and runs the lint hooks.

The Worker in `src/index.js` is deployed by `.github/workflows/deploy-worker.yml` when a push to `main` changes `src/`, `wrangler.toml`, `package.json`, `package-lock.json` or `.nvmrc`. The workflow runs the tests first and needs the `CLOUDFLARE_API_TOKEN` repository secret with Workers Scripts:Edit permission. Run it by hand from the Actions tab, or deploy manually with `npm run worker:deploy`.
