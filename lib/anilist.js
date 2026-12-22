// Normalize every status for both media types, including future data refreshes.
export function library(data) {
  const sections = [];
  const result = {
    sections, watching: [], reading: [],
    animeCount: 0, mangaCount: 0,
    shelfAnimeCount: 0, shelfMangaCount: 0,
    completedCount: 0,
    episodesWatched: 0, chaptersRead: 0,
    scoredCount: 0, meanScore: null,
    statusFilters: [],
  };
  const statuses = ['CURRENT', 'REPEATING', 'COMPLETED', 'PAUSED', 'DROPPED', 'PLANNING'];
  const statusLabels = {
    CURRENT: 'Current',
    REPEATING: 'Repeating',
    COMPLETED: 'Completed',
    PAUSED: 'Paused',
    DROPPED: 'Dropped',
    PLANNING: 'Planned',
  };
  const seenStatuses = new Set();
  let scoreTotal = 0;
  for (const kind of ['anime', 'manga']) {
    const entries = new Map();
    for (const list of data?.data?.[kind]?.lists || []) {
      for (const entry of list.entries || []) {
        if (entry?.media?.id) entries.set(entry.media.id, entry);
      }
    }
    result[kind + 'Count'] = entries.size;
    const uniqueEntries = Array.from(entries.values());
    // The Home "On my shelf" tile counts only titles that aren't merely planned.
    result[kind === 'anime' ? 'shelfAnimeCount' : 'shelfMangaCount'] =
      uniqueEntries.filter(entry => entry.status !== 'PLANNING').length;
    for (const entry of uniqueEntries) {
      const progress = Number(entry.progress);
      if (Number.isFinite(progress) && progress > 0) {
        if (kind === 'anime') result.episodesWatched += progress;
        else result.chaptersRead += progress;
      }
      const score = Number(entry.score);
      if (Number.isFinite(score) && score > 0) {
        result.scoredCount++;
        scoreTotal += score;
      }
    }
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
      seenStatuses.add(status);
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
  result.meanScore = result.scoredCount
    ? Math.round((scoreTotal / result.scoredCount) * 10) / 10
    : null;
  result.statusFilters = [
    ...statuses,
    ...Array.from(seenStatuses).filter(status => !statuses.includes(status)),
  ]
    .filter(status => seenStatuses.has(status))
    .map(status => ({ value: status, label: statusLabels[status] || status }));
  result.current = [
    ...result.watching.map(entry => ({ ...entry, kind: 'anime' })),
    ...result.reading.map(entry => ({ ...entry, kind: 'manga' })),
  ];
  return result;
}
