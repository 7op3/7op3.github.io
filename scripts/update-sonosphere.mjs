import { readFileSync, writeFileSync } from 'node:fs';
import { mergeSnapshot, snapshotChanged } from '../lib/sonosphere-data.js';

const user = process.env.SONOSPHERE_USERNAME || 'ame';
const file = new URL('../site/_data/sonosphere.json', import.meta.url);
const BASE = 'https://sonosphere.fm/2.0/';

async function sono(method, extra = {}) {
  const params = new URLSearchParams({ method, user, format: 'json', ...extra });
  const res = await fetch(`${BASE}?${params}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.message || `error ${json.error}`);
  return json;
}

async function safe(name, fn) {
  try {
    return await fn();
  } catch (err) {
    console.log(`${name} failed: ${err.message}`);
    return null;
  }
}

async function main() {
  let previous = null;
  try {
    previous = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    console.log(`No readable previous snapshot: ${err.message}`);
  }

  const [info, topArtists, topAlbums, topTracks, recent] = await Promise.all([
    safe('user.getinfo', () => sono('user.getinfo')),
    safe('user.gettopartists', () => sono('user.gettopartists', { period: 'overall', limit: '50' })),
    safe('user.gettopalbums', () => sono('user.gettopalbums', { period: 'overall', limit: '50' })),
    safe('user.gettoptracks', () => sono('user.gettoptracks', { period: 'overall', limit: '50' })),
    safe('user.getrecenttracks', () => sono('user.getrecenttracks', { limit: '50' }))
  ]);

  const next = mergeSnapshot({ user, info, topArtists, topAlbums, topTracks, recent }, previous);
  if (!next) {
    console.log('All Sonosphere requests failed, keeping existing data');
    return;
  }
  if (!snapshotChanged(previous, next)) {
    console.log('Sonosphere data unchanged; keeping existing snapshot');
    return;
  }

  const data = { fetchedAt: new Date().toISOString(), ...next };
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  console.log('Sonosphere data updated successfully');
}

await main();
