# Security model for seven.oops.wtf (7op3/7op3.github.io)

_Devin security scans use this threat model. Lines marked **(user)** are facts
from Amelia, the site owner._

## System overview and trust boundaries

This is a personal static site. Eleventy builds it from Markdown and Liquid
templates, and Cloudflare Pages project `sevens` deploys it on every push to
`main`. The site has no user accounts, no forms and no data stored on a server.

A trust boundary is a place where data from someone else enters the system.
The site has four:

1. **Third-party data entering the build.** Every six hours, GitHub Actions
   downloads Sonosphere data for user `ame` through Sonosphere's `user.*` API
   calls, and AniList data for user `warps` through AniList's GraphQL API. The
   jobs commit `site/_data/sonosphere.json` and `site/_data/anilist.json` to
   `main`, and that push deploys the live site. Sonosphere and AniList control
   the text in those files: track, artist and album names, links, image links,
   and AniList titles and cover links. Anyone who can edit that
   metadata also controls part of it, for example by scrobbling a track with
   a crafted name or editing an AniList entry.
2. **Browser, Pages function and Sonosphere proxy Worker.** The visitor's
   browser calls `/api/sonosphere` on the site. `functions/api/sonosphere.js`
   passes that request on to the Worker at
   `lastfm-proxy.unkwngly28.workers.dev`, whose code is `src/index.js`. Anyone
   can call the Worker. It reads public Sonosphere data and needs no API key.
3. **Browser, Lanyard and the Discord image server.** On the Home page,
   `site/assets/discord.js` asks Lanyard's public API for the status of the
   Discord user set in `site.discordId`. It may then load an avatar from
   Discord's image server. Discord and Lanyard control the status data. The
   script writes it into the page as plain text, and it shows "Status
   unavailable" when a request fails.
4. **GitHub repo and Actions.** The data workflows have `contents: write`
   permission and push to `main`. A push to `main` is a production deploy. The
   Worker deploy workflow has `contents: read` and uses the
   `CLOUDFLARE_API_TOKEN` secret to deploy `src/index.js`.

## Components

- **Site templates:** `site/*.md`, `site/now/*.md`, `site/feed.liquid`, `site/_layouts/`,
  `site/_includes/`, `eleventy.config.mjs`
- **Browser scripts:** `site/assets/discord.js`, `site/assets/pagination.js`,
  `site/assets/site.js`, `site/assets/sonosphere.js`, and
  `site/assets/theme-init.js`, which applies the saved theme before the page
  draws
- **Response headers:** `site/_headers`, copied to `_site/_headers` for
  Cloudflare Pages
- **Sonosphere relay:** `functions/api/sonosphere.js`, `site/_routes.json`
- **Sonosphere proxy Worker:** `src/index.js`, `wrangler.toml`
- **Data workflows:** `.github/workflows/update-anilist.yml`,
  `.github/workflows/update-sonosphere.yml`
- **Developer tooling:** `.opencode/`, `.entire/`, `.agents/`,
  `.pre-commit-config.yaml`, `package.json`

## Entry points and who can reach them

- Every page on `seven.oops.wtf` and on Pages preview deployments. Anyone on
  the internet can reach them.
- The Pages function at `GET /api/sonosphere`. Anyone can call it. It accepts
  only GET and always calls the same upstream address.
- The Worker at `GET /api/sonosphere`, which answers on any path. Anyone can
  call it. Its CORS header names the caller's origin when that origin is on an
  allow-list that includes localhost addresses. Otherwise it names
  `https://seven.oops.wtf`.
- Browser requests from the Home page to Lanyard's user status endpoint.
  Anyone who views Home makes them. The Discord ID is set at build time, so a
  visitor can't change it, and the request sends no cookies or login details.
  When Lanyard returns a valid avatar ID, the browser may also request the
  avatar from Discord's image server.
- Third-party metadata that the data workflows save and the templates render.
  Liquid templates escape titles, names, links and image links before writing
  them into `href`, `src` and page text. No AniList or Sonosphere JSON goes
  into an inline script.
- Discord status fields from Lanyard. `discord.js` writes them with
  `textContent`. It builds the avatar address from a checked Discord ID and
  avatar ID and never uses an address from Lanyard's answer.
- GitHub: `workflow_dispatch`, which only people with write access to the repo
  can trigger, and the scheduled runs.

## Assets and data sensitivity

- The integrity of the published site: nobody should be able to inject a
  script into it or change what it shows.
- `SONOSPHERE_USERNAME`, an optional Worker and Actions variable. It is
  low-value configuration. Someone could try to use up the Sonosphere quota
  through the public Worker, but the Worker limits requests per IP address.
- Write access to the GitHub repo, and the `GITHUB_TOKEN` with
  `contents: write`. A push to `main` deploys the site.
- `CLOUDFLARE_API_TOKEN`, the GitHub Actions secret used to deploy the Worker.
  It can edit Workers scripts, so a leak would let someone change the public
  Worker or other Workers in the account.
- No personal data beyond what is already public on Sonosphere and AniList,
  and the Discord status Amelia chose to share through Lanyard.
- **(user)** All of the above matter equally: site integrity, the
  `SONOSPHERE_USERNAME` variable, and write access to the GitHub repo and
  Actions.

## Attacker profiles

- **(user)** Every attacker below matters. None is ruled out.
- An anonymous visitor. The code has no login anywhere, so every visitor is
  anonymous.
- Someone who controls metadata that Sonosphere or AniList returns, or status
  data that Lanyard returns.
- Someone who abuses the public Worker to use up its quota or to use it as a
  proxy.
- The supply chain: npm dev dependencies, GitHub Actions pinned by full commit
  SHA (`actions/checkout`, `actions/github-script`, `actions/setup-node`,
  `actions/setup-python`), and pre-commit hooks.

## Existing controls

- A content security policy sent as a real response header from
  `site/_headers` on Cloudflare Pages, so it also covers the stylesheet and
  scripts in `<head>`. `script-src 'self'` allows no inline scripts (the theme
  bootstrap is an external file); `connect-src` allows the site's own Pages
  functions, the Worker and `https://api.lanyard.rest`; `img-src` lists only
  the hosts cover art and avatars come from (`sonosphere.fm`, `s4.anilist.co`,
  `cdn.discordapp.com`) plus `data:`. `style-src` still allows inline style
  attributes, which the play-bar bars use. The same file sends HSTS,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and
  `X-Frame-Options`.
- Liquid `escape` on most text output. `sonosphere.js` and `discord.js` write
  to the page with `textContent` and other DOM calls, never `innerHTML`.
- `discord.js` calls one fixed Lanyard address built from the numeric
  `site.discordId`. It sends no login details, caches nothing and gives up
  after eight seconds. It checks that the answer is about the right user and
  has a known status. It asks every 30 seconds, and only while the tab is
  visible. On any failure it resets the card to "Status unavailable" so it
  never shows an old status.
- The Pages function calls one fixed upstream address and accepts only GET.
  It doesn't forward query strings, cookies or visitor headers. Cloudflare
  keeps each successful answer for 30 seconds and serves it to every visitor
  in that window; failures are not kept.
- The data workflows merge new Sonosphere answers with the previous snapshot
  per section, so one failed request keeps the old section instead of wiping
  it. They only commit when the content actually changed, keeping the build
  history tied to real data changes.
- The Worker accepts only GET and OPTIONS, always asks for the same user,
  returns generic error messages and gives up on upstream requests after
  eight seconds. It limits requests per IP address and keeps each good answer
  for 30 seconds. A failed upstream request is a `503` with `no-store`, so an
  outage is never cached or mistaken for an empty answer.

## Out of scope / accepted risk

- **(user)** Nothing is out of scope or accepted as a risk. That includes
  Worker quota abuse, the localhost CORS origins and developer tooling.

## Open questions

- **(user)** No infrastructure repository exists. Cloudflare Pages and Worker
  settings live in the Cloudflare dashboard and aren't described here, so
  custom headers and firewall or rate-limit rules are unknown.
