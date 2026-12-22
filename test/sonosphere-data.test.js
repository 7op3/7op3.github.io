import test from 'node:test';
import assert from 'node:assert/strict';
import { RANGES, mergeSnapshot, snapshotChanged } from '../lib/sonosphere-data.js';

const previousRange = {
  topArtists: [{ name: 'Old artist', plays: 5, url: 'https://sonosphere.fm/old', image: '' }],
  topAlbums: [{ name: 'Old album', artist: 'A', plays: 2, url: 'https://sonosphere.fm/a', image: '' }],
  topTracks: [{ name: 'Old track', artist: 'A', plays: 1, url: 'https://sonosphere.fm/t', image: '' }],
};
const previous = {
  fetchedAt: '2026-01-01T00:00:00.000Z',
  user: 'ame',
  profileUrl: 'https://sonosphere.fm/user/ame',
  stats: { playcount: 100 },
  ranges: RANGES.map(({ id, label }) => ({ id, label, ...structuredClone(previousRange) })),
  recentTracks: [{
    name: 'Old track', artist: 'A', album: '', url: 'https://sonosphere.fm/old',
    image: '', date: '', uts: 1, nowPlaying: false,
  }],
};

const artistResponse = { topartists: { artist: [{
  name: 'New artist', playcount: '9', url: 'http://sonosphere.fm/artist',
  image: [{ size: 'large', '#text': 'http://sonosphere.fm/a.png' }],
}] } };

test('a failed section keeps the previous snapshot data while good sections update', () => {
  const next = mergeSnapshot({
    user: 'ame',
    info: null,
    ranges: {
      overall: { topArtists: artistResponse, topAlbums: null, topTracks: null },
      week: { topArtists: null, topAlbums: null, topTracks: null },
    },
    recent: null,
  }, previous);
  assert.deepEqual(next.stats, previous.stats);
  assert.deepEqual(next.recentTracks, previous.recentTracks);
  const overall = next.ranges.find(range => range.id === 'overall');
  assert.deepEqual(overall.topArtists, [
    { name: 'New artist', plays: 9, url: 'https://sonosphere.fm/artist', image: 'https://sonosphere.fm/a.png' },
  ]);
  assert.deepEqual(overall.topAlbums, previousRange.topAlbums);
  assert.deepEqual(overall.topTracks, previousRange.topTracks);
  const week = next.ranges.find(range => range.id === 'week');
  assert.deepEqual(week.topArtists, previousRange.topArtists);
  assert.equal(next.ranges.length, RANGES.length);
});

test('all requests failing returns null so the existing file stays untouched', () => {
  const failedRanges = Object.fromEntries(RANGES.map(({ id }) => [id, {
    topArtists: null, topAlbums: null, topTracks: null,
  }]));
  assert.equal(mergeSnapshot({ user: 'ame', info: null, ranges: failedRanges, recent: null }, previous), null);
  assert.equal(mergeSnapshot({ user: 'ame', info: null, ranges: {}, recent: null }, previous), null);
});

test('an old snapshot without ranges keeps the overall section when a request fails', () => {
  const legacy = {
    fetchedAt: '2026-01-01T00:00:00.000Z', user: 'ame', stats: { playcount: 100 },
    topArtists: previousRange.topArtists, topAlbums: previousRange.topAlbums,
    topTracks: previousRange.topTracks, recentTracks: previous.recentTracks,
  };
  const next = mergeSnapshot({
    user: 'ame', info: { user: { playcount: '100' } }, recent: null,
    ranges: { overall: { topArtists: null, topAlbums: null, topTracks: null } },
  }, legacy);
  const overall = next.ranges.find(range => range.id === 'overall');
  assert.deepEqual(overall.topArtists, previousRange.topArtists);
  assert.deepEqual(overall.topAlbums, previousRange.topAlbums);
  assert.deepEqual(overall.topTracks, previousRange.topTracks);
});

test('identical content is not rewritten even though fetchedAt moves', () => {
  const snapshot = mergeSnapshot({
    user: 'ame',
    info: { user: { playcount: '100' } },
    ranges: { overall: {
      topArtists: artistResponse,
      topAlbums: { topalbums: { album: [] } },
      topTracks: { toptracks: { track: [] } },
    } },
    recent: { recenttracks: { track: [] } },
  }, previous);
  const withFetchedAt = { fetchedAt: '2026-01-01T00:00:00.000Z', ...snapshot };
  const next = mergeSnapshot({
    user: 'ame',
    info: { user: { playcount: '100' } },
    ranges: { overall: {
      topArtists: artistResponse,
      topAlbums: { topalbums: { album: [] } },
      topTracks: { toptracks: { track: [] } },
    } },
    recent: { recenttracks: { track: [] } },
  }, withFetchedAt);
  assert.deepEqual(next, snapshot);
  assert.equal(snapshotChanged(withFetchedAt, next), false);
  assert.equal(snapshotChanged(withFetchedAt, { ...withFetchedAt, fetchedAt: '2026-02-02T00:00:00.000Z' }), false);
  assert.equal(snapshotChanged(withFetchedAt, { ...next, stats: { playcount: 101 } }), true);
  assert.equal(snapshotChanged(null, next), true);
});
