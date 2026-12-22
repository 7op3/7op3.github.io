import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function extractLinks(html) {
  const links = [];
  const markup = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const tag of markup.matchAll(/<[a-z][^>]*>/gi)) {
    for (const attr of tag[0].matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      links.push(decodeEntities(attr[1] ?? attr[2] ?? ''));
    }
  }
  return links;
}

function collectHtmlFiles(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectHtmlFiles(full, files);
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

function hasFragment(html, rawFragment) {
  if (!rawFragment) return true;
  let fragment = rawFragment;
  try {
    fragment = decodeURIComponent(rawFragment);
  } catch {
    // Keep the raw fragment; an invalid escape just won't match an id.
  }
  const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)(?:id|name)\\s*=\\s*["']${escaped}["']`, 'i').test(html);
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export function checkSite(siteDir) {
  const root = path.resolve(siteDir);
  const pages = collectHtmlFiles(root);
  const htmlCache = new Map();
  const readHtml = (file) => {
    if (!htmlCache.has(file)) htmlCache.set(file, readFileSync(file, 'utf8'));
    return htmlCache.get(file);
  };
  const broken = [];
  const report = (page, href, reason) => broken.push({ page, href, reason });
  let checked = 0;

  for (const page of pages) {
    const html = readHtml(page);
    const pageName = path.relative(root, page).split(path.sep).join('/');

    for (const rawLink of extractLinks(html)) {
      const link = rawLink.trim();
      if (!link) {
        report(pageName, rawLink, 'empty link');
        continue;
      }
      if (link.startsWith('//') || SCHEME.test(link)) continue;

      const hashIndex = link.indexOf('#');
      const beforeHash = hashIndex === -1 ? link : link.slice(0, hashIndex);
      const fragment = hashIndex === -1 ? '' : link.slice(hashIndex + 1);
      const queryIndex = beforeHash.indexOf('?');
      const rawPath = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);

      if (!rawPath) {
        checked++;
        if (fragment && !hasFragment(html, fragment)) {
          report(pageName, link, `missing fragment #${fragment}`);
        }
        continue;
      }

      let decodedPath;
      try {
        decodedPath = decodeURIComponent(rawPath);
      } catch {
        report(pageName, link, 'invalid URL encoding');
        continue;
      }

      const target = decodedPath.startsWith('/')
        ? path.resolve(root, `.${decodedPath}`)
        : path.resolve(path.dirname(page), decodedPath);
      if (!isInside(root, target)) {
        report(pageName, link, 'points outside _site');
        continue;
      }

      checked++;
      let resolved = target;
      if (decodedPath.endsWith('/')) {
        resolved = path.join(target, 'index.html');
      } else if (existsSync(target) && statSync(target).isDirectory()) {
        resolved = path.join(target, 'index.html');
      } else if (!existsSync(target) && !path.extname(target) && existsSync(`${target}.html`)) {
        resolved = `${target}.html`;
      }

      if (!existsSync(resolved) || !statSync(resolved).isFile()) {
        const missing = path.relative(root, resolved).split(path.sep).join('/');
        report(pageName, link, `missing ${missing}`);
        continue;
      }

      if (fragment && resolved.endsWith('.html') && !hasFragment(readHtml(resolved), fragment)) {
        report(pageName, link, `missing fragment #${fragment}`);
      }
    }
  }

  return { pages: pages.length, links: checked, broken };
}

function main() {
  const siteDir = process.argv[2]
    ? path.resolve(process.argv[2])
    : fileURLToPath(new URL('../_site/', import.meta.url));
  if (!existsSync(siteDir)) {
    console.error(`Site folder not found: ${siteDir}. Run npm run build first.`);
    process.exitCode = 1;
    return;
  }

  const result = checkSite(siteDir);
  if (result.broken.length > 0) {
    for (const item of result.broken) {
      console.error(`${item.page}: ${item.href} (${item.reason})`);
    }
    console.error(`Found ${result.broken.length} broken internal link(s) across ${result.pages} HTML pages`);
    process.exitCode = 1;
    return;
  }
  console.log(`Checked ${result.links} internal links across ${result.pages} HTML pages`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
