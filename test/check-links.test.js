import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkSite } from '../scripts/check-links.mjs';

test('checks local pages, assets and fragments while skipping external links', (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'site-links-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'about'));
  mkdirSync(path.join(root, 'assets'));
  mkdirSync(path.join(root, 'nested'));
  writeFileSync(path.join(root, 'assets', 'site.js'), '');
  writeFileSync(path.join(root, 'about', 'index.html'), '<h2 id="section">About</h2>');
  writeFileSync(path.join(root, 'nested', 'page.html'), [
    '<a href="../about/">About</a>',
    '<script src="/assets/missing.js"></script>',
  ].join(''));
  writeFileSync(path.join(root, 'index.html'), [
    '<html><body id="top">',
    '<a href="/about/">About</a>',
    '<a href="/about/#section">About section</a>',
    '<a href="/about/#nope">Broken section</a>',
    '<a href="/missing/">Missing page</a>',
    '<img src="/assets/missing.png" alt="">',
    '<a href="#top">Top</a>',
    '<a href="#nowhere">Broken top</a>',
    '<a href="?filter=all">Same page</a>',
    '<a href="https://example.com/">External</a>',
    '<a href="mailto:amelia@example.com">Mail</a>',
    '<!-- <a href="/commented-out/">Ignored comment</a> -->',
    '</body></html>',
  ].join(''));

  const result = checkSite(root);
  assert.equal(result.pages, 3);
  assert.deepEqual(
    result.broken.map((item) => [item.page, item.href, item.reason]),
    [
      ['index.html', '/about/#nope', 'missing fragment #nope'],
      ['index.html', '/missing/', 'missing missing/index.html'],
      ['index.html', '/assets/missing.png', 'missing assets/missing.png'],
      ['index.html', '#nowhere', 'missing fragment #nowhere'],
      ['nested/page.html', '/assets/missing.js', 'missing assets/missing.js'],
    ],
  );
});

test('flags paths that escape the built site', (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'site-links-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(path.join(root, 'index.html'), '<a href="../outside.html">Outside</a>');
  const result = checkSite(root);
  assert.equal(result.broken.length, 1);
  assert.equal(result.broken[0].reason, 'points outside _site');
});
