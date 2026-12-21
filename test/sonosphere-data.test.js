import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSnapshot, snapshotChanged } from '../lib/sonosphere-data.js';

const previous = {
  fetchedAt: '2026-01-01T00:00:00.000Z',
  user: 'ame',
  profileUrl: 'https://sonosphere.fm/user/ame',
  stats: { playcount: 100 },
  topArtists: [{ name: 'Old artist', plays: 5, url: 'https://sonosphere.fm/old', image: '' }],
  topAlbums: [{ name: 'Old album', artist: 'A', plays: 2, url: 'https://sonosphere.fm/a', image: '' }],
  topTracks: [],
  recentTracks: [{
    name: 'Old track', artist: 'A', album: '', url: 'https://sonosphere.fm/old',
    image: '', date: '', uts: 1, nowPlaying: false,
  }],
};

test('a failed section keeps the previous snapshot data while good sections update', () => {
  const next = mergeSnapshot({
    user: 'ame',
    info: null,
    topArtists: { topartists: { artist: [{
      name: 'New artist', playcount: '9', url: 'http://sonosphere.fm/artist',
      image: [{ size: 'large', '#text': 'http://sonosphere.fm/a.png' }],
    }] } },
    topAlbums: null,
    topTracks: null,
    recent: null,
  }, previous);
  assert.deepEqual(next.stats, previous.stats);
  assert.deepEqual(next.topAlbums, previous.topAlbums);
  assert.deepEqual(next.topTracks, previous.topTracks);
  assert.deepEqual(next.recentTracks, previous.recentTracks);
  assert.deepEqual(next.topArtists, [
    { name: 'New artist', plays: 9, url: 'https://sonosphere.fm/artist', image: 'https://sonosphere.fm/a.png' },
  ]);
});

test('all requests failing returns null so the existing file stays untouched', () => {
  const failed = { user: 'ame', info: null, topArtists: null, topAlbums: null, topTracks: null, recent: null };
  assert.equal(mergeSnapshot(failed, previous), null);
});

test('identical content is not rewritten even though fetchedAt moves', () => {
  const snapshot = {
    user: 'ame',
    profileUrl: 'https://sonosphere.fm/user/ame',
    stats: { playcount: 100 },
    topArtists: [{ name: 'Artist', plays: 5, url: 'https://sonosphere.fm/a', image: '' }],
    topAlbums: [],
    topTracks: [],
    recentTracks: [],
  };
  const withFetchedAt = { fetchedAt: '2026-01-01T00:00:00.000Z', ...snapshot };
  const next = mergeSnapshot({
    user: 'ame',
    info: { user: { playcount: '100' } },
    topArtists: { topartists: { artist: [{
      name: 'Artist', playcount: '5', url: 'https://sonosphere.fm/a', image: [],
    }] } },
    topAlbums: { topalbums: { album: [] } },
    topTracks: { toptracks: { track: [] } },
    recent: { recenttracks: { track: [] } },
  }, withFetchedAt);
  assert.deepEqual(next, snapshot);
  assert.equal(snapshotChanged(withFetchedAt, next), false);
  assert.equal(snapshotChanged(withFetchedAt, { ...withFetchedAt, fetchedAt: '2026-02-02T00:00:00.000Z' }), false);
  assert.equal(snapshotChanged(withFetchedAt, { ...next, stats: { playcount: 101 } }), true);
  assert.equal(snapshotChanged(null, next), true);
});
