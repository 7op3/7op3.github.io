import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const originalCaches = globalThis.caches;
let stored;
let pending;
beforeEach(() => {
  stored = new Map();
  pending = [];
  globalThis.caches = { default: {
    async match(request) { return stored.get(request.url)?.clone(); },
    async put(request, response) { stored.set(request.url, response); },
  } };
});
afterEach(() => { globalThis.caches = originalCaches; });

async function callWorker(request, env = {}) {
  const response = await worker.fetch(request, env, { waitUntil(task) { pending.push(task); } });
  await Promise.all(pending);
  return response;
}

function trackResponse() {
  return new Response(JSON.stringify({ recenttracks: { track: [{
    name: 'Track', artist: { '#text': 'Artist' }, album: { '#text': 'Album' },
    url: 'http://sonosphere.fm/track', image: [{ size: 'large', '#text': 'http://sonosphere.fm/art.png' }],
    '@attr': { nowplaying: 'true' },
  }] } }), { headers: { 'Content-Type': 'application/json' } });
}

test('a good answer is normalized, cached and sent with a timeout signal', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(url, /^https:\/\/sonosphere\.fm\/2\.0\/\?/);
    assert.ok(options.signal instanceof AbortSignal);
    return trackResponse();
  });
  const response = await callWorker(new Request('https://example.test/api/sonosphere'));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.available, true);
  assert.equal(data.name, 'Track');
  assert.equal(data.artist, 'Artist');
  assert.equal(data.image, 'https://sonosphere.fm/art.png');
  assert.equal(data.nowPlaying, true);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=30');
  assert.equal(stored.size, 1);
  assert.equal(fetch.mock.callCount(), 1);
});

test('a legitimate empty response is a cacheable 200', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ recenttracks: { track: [] } })));
  const response = await callWorker(new Request('https://example.test/api/sonosphere'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { available: false });
  assert.equal(stored.size, 1);
});

test('transient upstream failures are 503 and never cached as a valid answer', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  const response = await callWorker(new Request('https://example.test/api/sonosphere'));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { available: false });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(stored.size, 0);
});

test('upstream error statuses and API errors are 503 and never cached', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('nope', { status: 500 }));
  const failed = await callWorker(new Request('https://example.test/api/sonosphere'));
  assert.equal(failed.status, 503);
  assert.equal(stored.size, 0);
  globalThis.fetch.mock.mockImplementation(async () => new Response(JSON.stringify({ error: 6, message: 'boom' })));
  const apiError = await callWorker(new Request('https://example.test/api/sonosphere'));
  assert.equal(apiError.status, 503);
  assert.equal(stored.size, 0);
});

test('rate limits and unsupported methods stop before upstream', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('must not fetch'));
  const limited = await callWorker(new Request('https://example.test/api/sonosphere'), {
    RATE_LIMITER: { async limit() { return { success: false }; } },
  });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '60');
  const post = await callWorker(new Request('https://example.test/api/sonosphere', { method: 'POST' }));
  assert.equal(post.status, 405);
  assert.equal(fetch.mock.callCount(), 0);
});
