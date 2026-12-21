// Lanyard's public, opt-in presence API: no token or Discord login is needed.
const STATUSES = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };
const ACTIVITY_VERBS = { 0: 'Playing', 1: 'Streaming', 3: 'Watching', 5: 'Competing in' };
const text = value => typeof value === 'string' ? value.trim() : '';

export function presenceFromResponse(payload, userId) {
  const data = payload?.data;
  const user = data?.discord_user;
  if (payload?.success !== true || user?.id !== userId ||
      !text(user.username) || !Object.hasOwn(STATUSES, data.discord_status)) {
    throw new Error('Presence unavailable');
  }
  const activities = Array.isArray(data.activities) ? data.activities : [];
  // Music already has its own Sonosphere tiles. Prefer a game/app, then custom status.
  const activity = data.discord_status !== 'offline' && activities.find(item =>
    item && Object.hasOwn(ACTIVITY_VERBS, item.type) && text(item.name));
  const custom = activities.find(item => item?.type === 4 && text(item.state));
  let summary = 'No activity shared';
  let detail = '';
  if (data.discord_status !== 'offline') {
    if (activity) {
      summary = `${ACTIVITY_VERBS[activity.type]} ${text(activity.name)}`;
      detail = text(activity.details) || text(custom?.state);
    } else if (custom) {
      summary = text(custom.state);
    }
  }
  const avatar = text(user.avatar);
  return {
    status: data.discord_status,
    statusLabel: STATUSES[data.discord_status],
    name: text(user.global_name) || text(user.username),
    handle: `@${text(user.username)}`,
    activity: summary,
    detail,
    avatar: /^(a_)?[a-f0-9]{32}$/i.test(avatar)
      ? `https://cdn.discordapp.com/avatars/${userId}/${avatar}.webp?size=96` : '',
  };
}

export async function loadPresence(userId, { fetcher = fetch, signal } = {}) {
  if (!/^\d{17,20}$/.test(userId)) throw new Error('Invalid Discord ID');
  const response = await fetcher(`https://api.lanyard.rest/v1/users/${userId}`, {
    signal, credentials: 'omit', cache: 'no-store',
  });
  if (!response.ok) throw new Error('Presence request failed');
  return presenceFromResponse(await response.json(), userId);
}

export function renderPresence(card, presence) {
  const fields = presence || {
    statusLabel: 'Status unavailable', activity: 'View my Discord profile', detail: '',
  };
  card.dataset.status = presence?.status || 'unknown';
  for (const field of ['status', 'name', 'handle', 'activity', 'detail']) {
    const value = field === 'status' ? fields.statusLabel : fields[field];
    if (value === undefined) continue;
    const node = card.querySelector(`[data-discord-${field}]`);
    // Identical polls should not repeatedly announce the same live region.
    if (node.textContent !== value) node.textContent = value;
    if (field === 'detail') node.hidden = !value;
  }
  const avatar = card.querySelector('[data-discord-avatar]');
  if (!presence || !presence.avatar) {
    avatar.hidden = true;
    avatar.removeAttribute('src');
  } else if (avatar.getAttribute('src') !== presence.avatar) {
    avatar.hidden = true;
    avatar.src = presence.avatar;
  }
}

function startPresence(card) {
  const avatar = card.querySelector('[data-discord-avatar]');
  avatar.addEventListener('load', () => { avatar.hidden = false; });
  avatar.addEventListener('error', () => { avatar.hidden = true; });
  let loading = false;
  async function refresh() {
    if (document.hidden || loading) return;
    loading = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      renderPresence(card, await loadPresence(card.dataset.discordId, { signal: controller.signal }));
    } catch {
      // A failed poll is unknown, not offline; never leave an old green dot showing.
      renderPresence(card, null);
    } finally {
      clearTimeout(timeout);
      loading = false;
    }
  }
  refresh();
  setInterval(refresh, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
}

if (typeof document !== 'undefined') {
  const card = document.querySelector('[data-discord-id]');
  if (card) startPresence(card);
}
