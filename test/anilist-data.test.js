import test from 'node:test';
import assert from 'node:assert/strict';
import { ANILIST_STATUSES, buildQuery, mergeSnapshot, snapshotChanged } from '../lib/anilist-data.js';

const previousData = {
  anime: { lists: [{ name: 'Watching', entries: [{ status: 'CURRENT', media: { id: 1 } }] }] },
  manga: { lists: [{ name: 'Reading', entries: [{ status: 'CURRENT', media: { id: 2 } }] }] },
};
const previous = { fetchedAt: '2026-01-01T00:00:00.000Z', data: previousData };

test('query asks for both media types and all statuses with a safe username', () => {
  const query = buildQuery('warps');
  assert.equal(query.match(/MediaListCollection/g).length, 2);
  assert.ok(query.includes('userName: "warps"'));
  assert.ok(query.includes(ANILIST_STATUSES.join(', ')));
  assert.ok(query.includes('type: ANIME'));
  assert.ok(query.includes('type: MANGA'));
  assert.ok(buildQuery('bad"name').includes('userName: "bad\\"name"'));
});

test('a good answer is normalized into a timestamped snapshot', () => {
  const next = mergeSnapshot({ data: previousData }, previous, '2026-02-02T00:00:00.000Z');
  assert.deepEqual(next, {
    fetchedAt: '2026-02-02T00:00:00.000Z',
    data: previousData,
  });
});

test('a missing media section keeps the previous section while the other updates', () => {
  const newAnime = { lists: [{ name: 'Completed', entries: [{ status: 'COMPLETED', media: { id: 3 } }] }] };
  const next = mergeSnapshot({ data: { anime: newAnime, manga: null } }, previous, '2026-02-02T00:00:00.000Z');
  assert.deepEqual(next.data.anime, newAnime);
  assert.deepEqual(next.data.manga, previousData.manga);
});

test('invalid or empty answers return null so the existing file stays untouched', () => {
  for (const input of [null, {}, { data: {} }, { data: { anime: null, manga: null } }]) {
    assert.equal(mergeSnapshot(input, previous), null);
  }
  assert.equal(mergeSnapshot({ data: { anime: { lists: [] }, manga: { lists: [] } } }, previous, '2026-02-02T00:00:00.000Z').data.anime.lists.length, 0);
});

test('identical content is not rewritten even though fetchedAt moves', () => {
  const next = mergeSnapshot({ data: previousData }, previous, '2026-02-02T00:00:00.000Z');
  assert.equal(snapshotChanged(previous, next), false);
  assert.equal(snapshotChanged(previous, { ...next, fetchedAt: '2026-03-03T00:00:00.000Z' }), false);
  const changed = { ...next, data: { ...previousData, anime: { lists: [] } } };
  assert.equal(snapshotChanged(previous, changed), true);
  assert.equal(snapshotChanged(null, next), true);
});
