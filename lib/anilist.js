// Normalize every status for both media types, including future data refreshes.
export function library(data) {
  const sections = [];
  const result = {
    sections, watching: [], reading: [],
    animeCount: 0, mangaCount: 0,
    shelfAnimeCount: 0, shelfMangaCount: 0,
    completedCount: 0,
  };
  const statuses = ['CURRENT', 'REPEATING', 'COMPLETED', 'PAUSED', 'DROPPED', 'PLANNING'];
  for (const kind of ['anime', 'manga']) {
    const entries = new Map();
    for (const list of data?.data?.[kind]?.lists || []) {
      for (const entry of list.entries || []) {
        if (entry?.media?.id) entries.set(entry.media.id, entry);
      }
    }
    result[kind + 'Count'] = entries.size;
    // The Home "On my shelf" tile counts only titles that aren't merely planned.
    result[kind === 'anime' ? 'shelfAnimeCount' : 'shelfMangaCount'] =
      Array.from(entries.values()).filter(entry => entry.status !== 'PLANNING').length;
    const names = {
      CURRENT: kind === 'anime' ? 'Watching' : 'Reading',
      REPEATING: kind === 'anime' ? 'Rewatching' : 'Rereading',
      PLANNING: kind === 'anime' ? 'Plan to watch' : 'Plan to read',
      COMPLETED: 'Completed ' + kind,
      PAUSED: 'Paused ' + kind,
      DROPPED: 'Dropped ' + kind,
    };
    const presentStatuses = [...new Set([...statuses, ...Array.from(entries.values(), entry => entry.status)])];
    for (const status of presentStatuses) {
      const matching = Array.from(entries.values()).filter(entry => entry.status === status);
      if (!matching.length) continue;
      sections.push({
        id: kind + '-' + String(status).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        kind,
        title: names[status] || kind + ' — ' + status,
        status,
        planned: status === 'PLANNING',
        entries: matching,
      });
      if (status === 'CURRENT') result[kind === 'anime' ? 'watching' : 'reading'] = matching;
      if (status === 'COMPLETED') result.completedCount += matching.length;
    }
  }
  // Planned titles stay collapsed and sit after the active lists.
  sections.sort((a, b) => Number(a.planned) - Number(b.planned));
  result.current = [
    ...result.watching.map(entry => ({ ...entry, kind: 'anime' })),
    ...result.reading.map(entry => ({ ...entry, kind: 'manga' })),
  ];
  return result;
}
