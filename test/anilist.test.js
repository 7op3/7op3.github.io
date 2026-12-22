import test from 'node:test';
import assert from 'node:assert/strict';
import { library } from '../lib/anilist.js';

const entry = (id, status) => ({ status, progress: 1, media: { id } });
test('includes every status for both media and keeps filtered sections separate', () => {
  const statuses = ['CURRENT', 'COMPLETED', 'PAUSED', 'DROPPED', 'PLANNING', 'REPEATING'];
  const data = { data: Object.fromEntries(['anime', 'manga'].map(kind => [
    kind, { lists: [{ name: 'Custom list', entries: statuses.map((status, i) => entry(i + 1, status)) }] },
  ])) };
  const result = library(data);
  assert.equal(result.sections.length, 12);
  assert.equal(result.animeCount, 6);
  assert.equal(result.mangaCount, 6);
  assert.equal(result.shelfAnimeCount, 5);
  assert.equal(result.shelfMangaCount, 5);
  assert.equal(result.completedCount, 2);
  assert.equal(result.watching.length, 1);
  assert.equal(result.reading.length, 1);
  assert.equal(new Set(result.sections.map(section => section.id)).size, 12);
  assert.ok(result.sections.every(section => ['anime', 'manga'].includes(section.kind)));
  assert.deepEqual(
    result.sections.slice(-2).map(section => [section.kind, section.status, section.planned]),
    [['anime', 'PLANNING', true], ['manga', 'PLANNING', true]],
  );
  assert.ok(result.sections.slice(0, -2).every(section => section.planned === false));
});
test('custom lists do not duplicate an entry or inflate stats', () => {
  const current = entry(10, 'CURRENT');
  const result = library({ data: { anime: { lists: [{ entries: [current, { media: null }] }, { entries: [current] }] } } });
  assert.equal(result.animeCount, 1);
  assert.equal(result.watching.length, 1);
  assert.equal(result.sections.length, 1);
});
test('missing data is an empty library, not a broken build', () => {
  for (const input of [null, {}, { data: {} }]) {
    const result = library(input);
    assert.equal(result.sections.length, 0);
    assert.equal(result.completedCount, 0);
    assert.equal(result.shelfAnimeCount, 0);
    assert.equal(result.shelfMangaCount, 0);
    assert.equal(result.episodesWatched, 0);
    assert.equal(result.chaptersRead, 0);
    assert.equal(result.scoredCount, 0);
    assert.equal(result.meanScore, null);
    assert.deepEqual(result.statusFilters, []);
  }
});
test('progress, scores and status filters are summarized without double counting', () => {
  const completed = { status: 'COMPLETED', progress: 12, score: 8, media: { id: 1 } };
  const result = library({ data: {
    anime: { lists: [{ entries: [
      completed,
      { status: 'CURRENT', progress: 5, score: 0, media: { id: 2 } },
      completed,
    ] }] },
    manga: { lists: [{ entries: [
      { status: 'COMPLETED', progress: 30, score: 10, media: { id: 3 } },
      { status: 'PAUSED', progress: 4, score: 0, media: { id: 4 } },
    ] }] },
  } });
  assert.equal(result.episodesWatched, 17);
  assert.equal(result.chaptersRead, 34);
  assert.equal(result.scoredCount, 2);
  assert.equal(result.meanScore, 9);
  assert.deepEqual(
    result.statusFilters.map(filter => [filter.value, filter.label]),
    [['CURRENT', 'Current'], ['COMPLETED', 'Completed'], ['PAUSED', 'Paused']],
  );
});
test('home shelf combines current anime and manga with their correct destinations', () => {
  const anime = entry(10, 'CURRENT');
  const manga = entry(20, 'CURRENT');
  const result = library({ data: {
    anime: { lists: [{ entries: [anime, entry(30, 'PAUSED')] }] },
    manga: { lists: [{ entries: [manga] }] },
  } });
  assert.deepEqual(result.current.map(e => [e.media.id, e.kind]), [[10, 'anime'], [20, 'manga']]);
  assert.equal(anime.kind, undefined, 'must not mutate the feed entry');
  assert.equal(manga.kind, undefined);
  assert.deepEqual(library(null).current, []);
});
