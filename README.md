# 7op3.github.io

Amelia’s personal site — [seven.oops.wtf](https://seven.oops.wtf).

Built with Eleventy and one hand-authored stylesheet. Tokyo Night and Tokyo
Night Light themes, sidebar navigation, live Sonosphere listening, and
automatically refreshed AniList and Sonosphere lists.

## Development

```sh
npm install
npm run dev        # Eleventy at http://localhost:8080
npm run build      # static output in _site/
npm test           # library normalization and listening relay regression tests
npm run lint       # pre-commit hooks
```

If Node is installed through nvm but missing from the shell’s PATH, source
`~/.nvm/nvm.sh` before running these commands.

## Content and styling

- `site/*.md`: all nine pages, including the monthly Now update and 404.
- `site/_layouts/`, `site/_includes/`: shared page shell and media rows.
- `site/_data/navigation.json`: the single navigation list.
- `site/assets/main.css`: shared tokens, components, and responsive layouts.
- `site/assets/site.js`: theme preference and favicon switching.
- `site/assets/pagination.js`: progressive-enhancement filters and show-more.
- `lib/anilist.js`: normalizes all anime/manga statuses and custom lists.
- `site/_data/anilist.json` and `sonosphere.json`: snapshots refreshed by
  the corresponding GitHub Actions every six hours.

Navigation stays in the sidebar. On narrow screens a bottom “Browse pages”
shortcut jumps to that same panel; there is no second header menu.
Without JavaScript, all navigation and complete media lists remain available.

## Listening integration

`src/index.js` is the existing Sonosphere proxy Worker. It is deployed
separately from Pages. The redesign does not change or deploy it.

`functions/api/sonosphere.js` relays one fixed public Worker URL at
`/api/sonosphere`. This makes the live widget work on Pages branch previews
without widening the Worker’s CORS allowlist. It accepts GET only, forwards
no user input or cookies, preserves errors/rate limits, and times out after
eight seconds. Successful responses share a 30-second Pages edge cache before
contacting the Worker, because cross-zone subrequests share an upstream IP.
`site/_routes.json` restricts Function invocations to this route.

Local Eleventy development on ports 8080/4000 uses the Worker’s existing
localhost CORS support. To exercise the Pages Function locally after a build:

```sh
npx wrangler pages dev _site --port 8788 --compatibility-date 2026-11-26
```

The Sonosphere history page is rendered from its snapshot, independent of
the live sidebar request. AniList is also fully build-time data.

## Deployment and previews

Cloudflare Pages project `sevens` builds `npx @11ty/eleventy`, output `_site`.
Branch pushes create previews; pushes to `main` publish to the custom domain.
The repository’s scheduled data refreshes also push to `main`.

Review redesigns on a preview branch before merging. Worker deployment is
separate and is not needed for this redesign.
