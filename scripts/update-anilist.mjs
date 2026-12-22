import { readFileSync, writeFileSync } from 'node:fs';
import { buildQuery, DEFAULT_ANILIST_USER, mergeSnapshot, snapshotChanged } from '../lib/anilist-data.js';

const user = process.env.ANILIST_USERNAME || DEFAULT_ANILIST_USER;
const file = new URL('../site/_data/anilist.json', import.meta.url);
const ENDPOINT = 'https://graphql.anilist.co';

async function main() {
  let previous = null;
  try {
    previous = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    console.log(`No readable previous snapshot: ${err.message}`);
  }

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: buildQuery(user) }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`AniList API returned HTTP ${response.status}`);
  const json = await response.json();
  if (json.errors) throw new Error(`AniList GraphQL error: ${JSON.stringify(json.errors)}`);

  const next = mergeSnapshot(json, previous, new Date().toISOString());
  if (!next) throw new Error('AniList response did not include anime and manga lists');
  if (!snapshotChanged(previous, next)) {
    console.log('AniList data unchanged; keeping existing snapshot');
    return;
  }

  writeFileSync(file, JSON.stringify(next, null, 2) + '\n');
  console.log('AniList data updated successfully');
}

try {
  await main();
} catch (err) {
  console.error(`AniList update failed: ${err.message}`);
  process.exitCode = 1;
}
