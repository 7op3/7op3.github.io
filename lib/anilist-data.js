// Builds the AniList query and turns its answer into the snapshot used by the
// templates. A missing media section falls back to the previous snapshot so a
// partial answer never wipes good data.
export const DEFAULT_ANILIST_USER = 'warps';
export const ANILIST_STATUSES = [
  'CURRENT', 'COMPLETED', 'PAUSED', 'DROPPED', 'REPEATING', 'PLANNING',
];

export function buildQuery(user = DEFAULT_ANILIST_USER) {
  const statuses = ANILIST_STATUSES.join(', ');
  const fields = `
    lists {
      name
      entries {
        status
        progress
        score
        media {
          id
          title { romaji english native }
          episodes
          chapters
          coverImage { large }
        }
      }
    }
  `;
  return `{
    anime: MediaListCollection(
      userName: ${JSON.stringify(user)}
      type: ANIME
      status_in: [${statuses}]
    ) {${fields}}
    manga: MediaListCollection(
      userName: ${JSON.stringify(user)}
      type: MANGA
      status_in: [${statuses}]
    ) {${fields}}
  }`;
}

const hasLists = (section) => Array.isArray(section?.lists);

export function mergeSnapshot(response, previous = {}, fetchedAt = new Date().toISOString()) {
  const prev = previous || {};
  const incoming = response?.data || {};
  const hasAnime = hasLists(incoming.anime);
  const hasManga = hasLists(incoming.manga);
  if (!hasAnime && !hasManga) return null;
  const anime = hasAnime ? incoming.anime : (hasLists(prev.data?.anime) ? prev.data.anime : null);
  const manga = hasManga ? incoming.manga : (hasLists(prev.data?.manga) ? prev.data.manga : null);
  if (!anime || !manga) return null;

  return {
    fetchedAt,
    data: { anime, manga },
  };
}

// fetchedAt changes on every run, so compare only the actual snapshot content.
export function snapshotChanged(previous, next) {
  const comparable = (value) => {
    if (!value) return '';
    const { fetchedAt, ...rest } = value;
    return JSON.stringify(rest);
  };
  return comparable(previous) !== comparable(next);
}
