// Normalizes Sonosphere API answers into the snapshot used by the templates.
// Missing sections (a failed request) fall back to the previous snapshot so a
// single flaky endpoint never wipes good data.
export const RANGES = [
  { id: 'overall', label: 'All time', period: 'overall' },
  { id: 'year', label: '1 year', period: '12month' },
  { id: 'threeMonths', label: '3 months', period: '3month' },
  { id: 'month', label: '1 month', period: '1month' },
  { id: 'week', label: '1 week', period: '7day' },
];

const https = (url) => (url || '').replace(/^http:\/\/sonosphere\.fm/, 'https://sonosphere.fm');

const asArray = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const toInt = (x) => parseInt(x, 10) || 0;
const artistName = (a) => {
  if (!a) return '';
  if (typeof a === 'string') return a;
  return a.name || a['#text'] || '';
};
const pickImage = (images, size) => {
  const arr = asArray(images);
  const found = arr.find((i) => i.size === size && i['#text']) || arr.find((i) => i['#text']);
  return found ? found['#text'] : '';
};
const art = (images) => https(pickImage(images, 'large'));

const normalizeArtists = (response) => asArray(response.topartists && response.topartists.artist).map((a) => ({
  name: a.name || '',
  plays: toInt(a.playcount),
  url: https(a.url),
  image: art(a.image),
}));

const normalizeAlbums = (response) => asArray(response.topalbums && response.topalbums.album).map((a) => ({
  name: a.name || '',
  artist: artistName(a.artist),
  plays: toInt(a.playcount),
  url: https(a.url),
  image: art(a.image),
}));

const normalizeTracks = (response) => asArray(response.toptracks && response.toptracks.track).map((t) => ({
  name: t.name || '',
  artist: artistName(t.artist),
  plays: toInt(t.playcount),
  url: https(t.url),
  image: art(t.image),
}));

const normalizeRecent = (response, user) => asArray(response.recenttracks && response.recenttracks.track).map((t) => {
  const d = t.date || {};
  return {
    name: t.name || '',
    artist: artistName(t.artist),
    album: (t.album && t.album['#text']) || '',
    url: https(t.url) || `https://sonosphere.fm/user/${user}`,
    image: art(t.image),
    date: d['#text'] || '',
    uts: toInt(d.uts),
    nowPlaying: t['@attr'] && t['@attr'].nowplaying === 'true',
  };
});

export function mergeSnapshot(responses, previous = {}) {
  const { user, info, ranges, recent } = responses;
  const prev = previous || {};
  const rangeInput = ranges || {};
  const prevRanges = Array.isArray(prev.ranges) ? prev.ranges : [];
  const hasRangeSuccess = RANGES.some(({ id }) => {
    const range = rangeInput[id];
    return Boolean(range && (range.topArtists || range.topAlbums || range.topTracks));
  });
  if (!info && !recent && !hasRangeSuccess) return null;

  return {
    user,
    profileUrl: `https://sonosphere.fm/user/${user}`,
    stats: info && info.user ? { playcount: toInt(info.user.playcount) } : (prev.stats ?? null),
    ranges: RANGES.map(({ id, label }) => {
      const incoming = rangeInput[id] || {};
      const prevRange = prevRanges.find((range) => range.id === id)
        || (id === 'overall' ? { topArtists: prev.topArtists, topAlbums: prev.topAlbums, topTracks: prev.topTracks } : {});
      return {
        id,
        label,
        topArtists: incoming.topArtists ? normalizeArtists(incoming.topArtists) : (prevRange.topArtists ?? []),
        topAlbums: incoming.topAlbums ? normalizeAlbums(incoming.topAlbums) : (prevRange.topAlbums ?? []),
        topTracks: incoming.topTracks ? normalizeTracks(incoming.topTracks) : (prevRange.topTracks ?? []),
      };
    }),
    recentTracks: recent ? normalizeRecent(recent, user) : (prev.recentTracks ?? []),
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
