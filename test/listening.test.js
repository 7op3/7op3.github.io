import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setImmediate } from 'node:timers/promises';
import vm from 'node:vm';

const script = await readFile(new URL('../site/assets/sonosphere.js', import.meta.url), 'utf8');
const track = { available: true, name: 'New track', artist: 'New artist', album: 'New album', nowPlaying: false };

async function listeningPage(fetch, art = null, fallback = null) {
  const fields = Object.fromEntries(Object.entries({
    name: 'Snapshot track', artist: 'Snapshot artist', album: 'Snapshot album',
    status: 'LAST SCROBBLED', date: 'At last sync',
  }).map(([key, initial]) => {
    let text = initial;
    return [key, {
      writes: 0,
      get textContent() { return text; },
      set textContent(value) { text = value; this.writes++; },
    }];
  }));
  const scheduled = [];
  const widget = {
    querySelectorAll(selector) { return [fields[selector.slice(12, -1)]]; },
    querySelector(selector) {
      if (selector === 'img[data-optional-art]') return art;
      if (selector === '[data-art-fallback]') return fallback;
      return null;
    },
  };
  vm.runInNewContext(script, {
    document: { hidden: false, querySelectorAll: () => [widget], addEventListener() {} },
    location: { hostname: 'preview.pages.dev', port: '' },
    URL, AbortController, fetch, clearTimeout() {},
    setTimeout(callback, delay) { scheduled.push({ callback, delay }); },
  });
  await setImmediate();
  return { fields, scheduled, async poll() {
    scheduled.at(-1).callback();
    await setImmediate();
  } };
}

test('live listening updates metadata but identical polls do not repeat live-region mutations', async () => {
  let responseTrack = track;
  const page = await listeningPage(async () => ({ ok: true, json: async () => responseTrack }));
  assert.equal(page.fields.name.textContent, 'New track');
  assert.equal(page.fields.artist.textContent, 'New artist');
  const writes = Object.values(page.fields).map(field => field.writes);
  await page.poll();
  assert.deepEqual(Object.values(page.fields).map(field => field.writes), writes);
  responseTrack = { ...track, artist: 'Another artist' };
  await page.poll();
  assert.equal(page.fields.artist.textContent, 'Another artist');
  assert.equal(page.fields.artist.writes, writes[1] + 1);
  assert.equal(page.fields.name.writes, writes[0], 'same title should not be rewritten');
});

test('a failed live request preserves the snapshot metadata and schedules a retry', async () => {
  const page = await listeningPage(async () => { throw new Error('Unavailable'); });
  assert.equal(page.fields.name.textContent, 'Snapshot track');
  assert.equal(page.fields.artist.textContent, 'Snapshot artist');
  assert.equal(page.fields.album.textContent, 'Snapshot album');
  assert.equal(page.fields.status.textContent, 'LAST SYNCED');
  assert.equal(page.scheduled.at(-1).delay, 15000);
});

test('a hanging live request is aborted after eight seconds', async () => {
  let aborted = false;
  const page = await listeningPage((url, options) => {
    options.signal.addEventListener('abort', () => { aborted = true; });
    return new Promise(() => {});
  });
  const timer = page.scheduled.find(item => item.delay === 8000);
  assert.ok(timer, 'expected an eight second abort timer');
  timer.callback();
  assert.equal(aborted, true);
});

test('loaded artwork recovers when the API restores the same URL after missing art', async () => {
  const image = { src: 'https://sonosphere.fm/cover.png', hidden: false, naturalWidth: 200 };
  const fallback = { hidden: true };
  let responseTrack = { ...track, image: '' };
  const page = await listeningPage(async () => ({ ok: true, json: async () => responseTrack }), image, fallback);
  assert.equal(image.hidden, true);
  assert.equal(fallback.hidden, false);
  responseTrack = { ...track, image: image.src };
  await page.poll();
  assert.equal(image.hidden, false);
  assert.equal(fallback.hidden, true);
});
