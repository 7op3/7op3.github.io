import test from 'node:test';
import assert from 'node:assert/strict';
import { presenceFromResponse, loadPresence, renderPresence } from '../site/assets/discord.js';

const userId = '882124409945587773';
function payload(status = 'online', activities = []) {
  return { success: true, data: {
    discord_user: { id: userId, username: '7op3', global_name: '7o', avatar: 'a'.repeat(32) },
    discord_status: status, activities,
  } };
}

test('presence prefers the public game/activity over music and custom status', () => {
  const model = presenceFromResponse(payload('online', [
    { type: 4, state: 'A custom status' }, { type: 2, name: 'Spotify' },
    { type: 0, name: 'NIKKE', details: 'In a battle' },
  ]), userId);
  assert.equal(model.activity, 'Playing NIKKE');
  assert.equal(model.detail, 'In a battle');
  assert.equal(model.name, '7o');
  assert.equal(model.handle, '@7op3');
  assert.match(model.avatar, /^https:\/\/cdn\.discordapp\.com\/avatars\//);
});

test('all availability states have labels; offline suppresses stale shared activities', () => {
  for (const [status, label] of Object.entries({ online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' })) {
    assert.equal(presenceFromResponse(payload(status), userId).statusLabel, label);
  }
  const offline = presenceFromResponse(payload('offline', [{ type: 0, name: 'Old game' }, { type: 4, state: 'Old status' }]), userId);
  assert.equal(offline.activity, 'No activity shared');
  assert.equal(offline.detail, '');
});

test('custom status, missing avatars and missing display names have honest fallbacks', () => {
  const response = payload('idle', [{ type: 4, state: 'Taking a break' }]);
  response.data.discord_user.global_name = null;
  response.data.discord_user.avatar = null;
  const model = presenceFromResponse(response, userId);
  assert.equal(model.name, '7op3');
  assert.equal(model.avatar, '');
  assert.equal(model.activity, 'Taking a break');
  assert.equal(presenceFromResponse(payload('online', [{ type: 2, name: 'Spotify' }]), userId).activity, 'No activity shared');
});

test('failed, malformed, unknown-status and wrong-user responses are never shown as offline', async () => {
  const fetcher = async () => ({ ok: false });
  await assert.rejects(loadPresence(userId, { fetcher }));
  for (const response of [null, { success: false }, payload('invisible'), payload()]) {
    if (response?.data?.discord_status === 'online') response.data.discord_user.id = '111111111111111111';
    assert.throws(() => presenceFromResponse(response, userId));
  }
  await assert.rejects(loadPresence('bad/id', { fetcher }));
});

function cardFixture() {
  const nodes = Object.fromEntries(['status', 'name', 'handle', 'activity', 'detail', 'avatar'].map(field => {
    let value = '';
    return [field, {
      writes: 0, hidden: false,
      get textContent() { return value; },
      set textContent(text) { value = text; this.writes++; },
      getAttribute() { return this.src; },
      removeAttribute() { delete this.src; },
    }];
  }));
  return { nodes, dataset: {}, querySelector(selector) { return nodes[selector.slice(14, -1)]; } };
}

test('a failed poll clears an old online dot and activity, then live presence recovers', () => {
  const card = cardFixture();
  const model = presenceFromResponse(payload('online', [{ type: 0, name: 'NIKKE' }]), userId);
  renderPresence(card, model);
  assert.equal(card.dataset.status, 'online');
  renderPresence(card, null);
  assert.equal(card.dataset.status, 'unknown');
  assert.equal(card.nodes.status.textContent, 'Status unavailable');
  assert.equal(card.nodes.activity.textContent, 'View my Discord profile');
  assert.equal(card.nodes.detail.hidden, true);
  assert.equal(card.nodes.avatar.hidden, true);
  assert.equal(card.nodes.avatar.src, undefined);
  renderPresence(card, model);
  assert.equal(card.nodes.status.textContent, 'Online');
  assert.equal(card.nodes.activity.textContent, 'Playing NIKKE');
});

test('presence updates use text, and identical polls do not repeat live announcements', () => {
  const card = cardFixture();
  const model = presenceFromResponse(payload('online', [{ type: 4, state: '<img src=x onerror=alert(1)>' }]), userId);
  renderPresence(card, model);
  assert.equal(card.nodes.activity.textContent, '<img src=x onerror=alert(1)>');
  const writes = Object.values(card.nodes).map(node => node.writes);
  renderPresence(card, model);
  assert.deepEqual(Object.values(card.nodes).map(node => node.writes), writes);
});
