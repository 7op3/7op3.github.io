# Security model — seven.oops.wtf (7op3/7op3.github.io)

_Threat model used by Devin security scans. Facts marked **(user)** come from
the site owner._

## System overview and trust boundaries

Personal static site built with Eleventy + Liquid, deployed by **Cloudflare
Pages** (project `sevens`) on every push to `main`. No user accounts, no
server-side state, no forms. Trust boundaries:

1. **Third-party data → build**: GitHub Actions fetch Sonosphere (`user.*` APIs for
   `ame`) and AniList (GraphQL, user `warps`) every 6 h, commit
   `site/_data/sonosphere.json` / `anilist.json` to `main`, which triggers a
   production deploy. The content of those fields (track/artist/album names,
   URLs, image URLs, AniList titles/descriptions/cover URLs) is controlled by
   Sonosphere/AniList and partly by anyone who can edit their metadata (e.g.
   scrobbled track names, AniList entries).
2. **Browser ↔ Pages Function ↔ Sonosphere proxy Worker**:
   `functions/api/sonosphere.js` relays same-origin `/api/sonosphere` requests
   to `lastfm-proxy.unkwngly28.workers.dev` (`src/index.js`), which is public
   and uses Sonosphere's public reads (no API key).
3. **GitHub repo/Actions**: workflows run with `contents: write` and push to
   `main` (= production).

## Components

- **Site templates**: `site/*.md`, `site/feed.liquid`, `site/_layouts/`,
  `site/_includes/`, `eleventy.config.mjs`
- **Client scripts**: `site/assets/site.js`, `site/assets/sonosphere.js`,
  `site/assets/pagination.js`, inline theme bootstrap in
  `site/_includes/head.liquid`
- **Sonosphere relay**: `functions/api/sonosphere.js`, `site/_routes.json`
- **Sonosphere proxy Worker**: `src/index.js`, `wrangler.toml`
- **Data workflows**: `.github/workflows/update-anilist.yml`,
  `.github/workflows/update-sonosphere.yml`
- **Dev tooling**: `.opencode/`, `.entire/`, `.agents/`,
  `.pre-commit-config.yaml`, `package.json`

## Entry points and who can reach them

- Every page on `seven.oops.wtf` (and Pages preview deployments) — anyone on the
  internet.
- Pages Function `GET /api/sonosphere` — anyone; fixed upstream, GET only.
- Worker `GET /api/sonosphere` (any path) — anyone; CORS reflects an allow-list
  including localhost origins, default `https://seven.oops.wtf`.
- Third-party metadata flowing through the data workflows into rendered HTML:
  titles, names, URLs, and image URLs are escaped into `href`, `src`, and text
  by Liquid templates; no AniList/Sonosphere JSON is embedded in inline scripts.
- GitHub: `workflow_dispatch` (repo writers only), scheduled runs.

## Assets and data sensitivity

- Integrity of the published site (no injected script / defacement).
- `SONOSPHERE_USERNAME` (optional Worker/Actions variable) — low-value config,
  quota abuse via the public Worker remains rate-limited per IP.
- GitHub repo write access / `GITHUB_TOKEN` with `contents: write` (push to
  `main` = deploy).
- No personal data beyond what is already public on Sonosphere/AniList.
- **(user)** All of the above matter equally: site integrity, the
  `SONOSPHERE_USERNAME` variable, and GitHub repo/Actions write access.

## Attacker profiles

- **(user)** Every attacker below matters; none is ruled out.
- Anonymous internet visitor (no login exists anywhere — settled by the code).
- Party controlling third-party metadata returned by Sonosphere/AniList.
- Abuser of the public Worker (quota exhaustion, using it as a proxy).
- Supply chain: npm devDependencies, GitHub Actions (`actions/checkout@v7.0.1`,
  `actions/github-script@v9`, by tag), pre-commit hooks.

## Existing controls

- CSP meta tag in `site/_includes/head.liquid`: `script-src` allows
  `'unsafe-inline'`, so it does not stop inline-script injection.
- Liquid `escape` on most text outputs; `sonosphere.js` uses `textContent`/DOM APIs,
  not `innerHTML`.
- Pages Function: fixed upstream URL, GET only, and does not forward query
  strings, cookies, or visitor headers; successful responses share a 30-second
  edge cache.
- Worker: GET/OPTIONS only, fixed upstream URL/user, generic error responses,
  per-IP rate limit, and a 30-second edge cache.

## Out of scope / accepted risk

- **(user)** Nothing is out of scope or accepted risk (Worker quota abuse,
  localhost CORS origins and dev tooling included).

## Open questions

- **(user)** No infrastructure repository exists; Cloudflare Pages/Worker
  settings live in the Cloudflare dashboard and are not modelled (custom
  headers, WAF/rate-limit rules unknown).
