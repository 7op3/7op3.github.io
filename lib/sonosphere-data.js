// Normalizes Sonosphere API answers into the snapshot used by the templates.
// Missing sections (a failed request) fall back to the previous snapshot so a
// single flaky endpoint never wipes good data.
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

export function mergeSnapshot(responses, previous = {}) {
  const { user, info, topArtists, topAlbums, topTracks, recent } = responses;
  if (!info && !topArtists && !topAlbums && !topTracks && !recent) return null;
  const prev = previous || {};

  const rawArtists = asArray(topArtists && topArtists.topartists && topArtists.topartists.artist);
  const rawAlbums = asArray(topAlbums && topAlbums.topalbums && topAlbums.topalbums.album);
  const rawTracks = asArray(topTracks && topTracks.toptracks && topTracks.toptracks.track);
  const rawRecent = asArray(recent && recent.recenttracks && recent.recenttracks.track);

  return {
    user,
    profileUrl: `https://sonosphere.fm/user/${user}`,
    stats: info && info.user ? { playcount: toInt(info.user.playcount) } : (prev.stats ?? null),
    topArtists: topArtists ? rawArtists.map((a) => ({
      name: a.name || '',
      plays: toInt(a.playcount),
      url: https(a.url),
      image: art(a.image)
    })) : (prev.topArtists ?? []),
    topAlbums: topAlbums ? rawAlbums.map((a) => ({
      name: a.name || '',
      artist: artistName(a.artist),
      plays: toInt(a.playcount),
      url: https(a.url),
      image: art(a.image)
    })) : (prev.topAlbums ?? []),
    topTracks: topTracks ? rawTracks.map((t) => ({
      name: t.name || '',
      artist: artistName(t.artist),
      plays: toInt(t.playcount),
      url: https(t.url),
      image: art(t.image)
    })) : (prev.topTracks ?? []),
    recentTracks: recent ? rawRecent.map((t) => {
      const d = t.date || {};
      return {
        name: t.name || '',
        artist: artistName(t.artist),
        album: (t.album && t.album['#text']) || '',
        url: https(t.url) || `https://sonosphere.fm/user/${user}`,
        image: art(t.image),
        date: d['#text'] || '',
        uts: toInt(d.uts),
        nowPlaying: t['@attr'] && t['@attr'].nowplaying === 'true'
      };
    }) : (prev.recentTracks ?? [])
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
