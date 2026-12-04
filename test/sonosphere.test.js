import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/sonosphere.js';

test('relay has one fixed destination, does not forward input or cookies', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://lastfm-proxy.unkwngly28.workers.dev/api/sonosphere');
    assert.equal(options.headers, undefined);
    return new Response('{"available":true,"name":"track"}', { headers: { 'Set-Cookie': 'upstream=private', 'Access-Control-Allow-Origin': '*' } });
  });
  const response = await onRequest({ request: new Request('https://preview.example/api/sonosphere?url=https://example.com', { headers: { Cookie: 'private=1' } }) });
  assert.equal((await response.json()).name, 'track');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=30');
});
test('rate limits and retry header survive the relay without caching errors', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{"available":false}', { status: 429, headers: { 'Retry-After': '60' } }));
  const response = await onRequest({ request: new Request('https://preview.example/api/sonosphere') });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('retry-after'), '60');
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
test('network failures produce a retryable unavailable response', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  const response = await onRequest({ request: new Request('https://preview.example/api/sonosphere') });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { available: false });
});
test('unsupported methods do not hit upstream', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('must not fetch'));
  const response = await onRequest({ request: new Request('https://preview.example/api/sonosphere', { method: 'POST' }) });
  assert.equal(response.status, 405);
  assert.equal(fetch.mock.callCount(), 0);
});
