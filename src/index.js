const CACHE_TTL = 30;
const USERNAME = 'ame';
const httpsUrl = (value) => (value || '').replace(/^http:\/\/sonosphere\.fm/, 'https://sonosphere.fm');

const respond = (data, jsonHeaders, ctx, cache, cacheKey, { status = 200, cacheable = true } = {}) => {
  const body = JSON.stringify(data);
  if (cacheable) {
    ctx.waitUntil(cache.put(cacheKey, new Response(body, {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${CACHE_TTL}` }
    })));
  }
  return new Response(body, {
    status,
    headers: { ...jsonHeaders, 'Cache-Control': cacheable ? `public, max-age=${CACHE_TTL}` : 'no-store' }
  });
};

export default {
  async fetch(request, env, ctx) {
    // CORS configuration - restrict to specific origins
    const allowedOrigins = [
      'https://seven.oops.wtf',
      'https://7op3.github.io',
      'http://localhost:4000',
      'http://127.0.0.1:4000',
      'http://localhost:8080',
      'http://127.0.0.1:8080'
    ];

    const origin = request.headers.get('Origin');
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : 'https://seven.oops.wtf',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    };

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Only allow GET requests
    if (request.method !== 'GET') {
      return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

    const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json' };

    if (env.RATE_LIMITER) {
      const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.RATE_LIMITER.limit({ key: `sonosphere:${clientIP}` });
      if (!success) {
        return new Response(JSON.stringify({ available: false }), {
          status: 429,
          headers: { ...jsonHeaders, 'Retry-After': '60' }
        });
      }
    }

    // Shared edge cache so repeated GETs don't each spend the owner's Sonosphere quota.
    const cache = caches.default;
    const cacheKey = new Request(new URL('/__sonosphere-recent', request.url).toString());
    const cached = await cache.match(cacheKey);
    if (cached) {
      return new Response(cached.body, {
        headers: { ...jsonHeaders, 'Cache-Control': `public, max-age=${CACHE_TTL}` }
      });
    }

    const username = env.SONOSPHERE_USERNAME || USERNAME;
    const profileUrl = `https://sonosphere.fm/user/${username}`;
    const params = new URLSearchParams({
      method: 'user.getrecenttracks',
      user: username,
      format: 'json',
      limit: '1'
    });

    try {
      const response = await fetch(`https://sonosphere.fm/2.0/?${params}`, {
        headers: {
          'User-Agent': '7op3-personal-site/1.0'
        },
        signal: AbortSignal.timeout(8000)
      });

      if (!response.ok) throw new Error(`Sonosphere returned ${response.status}`);

      const payload = await response.json();
      if (payload.error) throw new Error(payload.message || 'Sonosphere returned an error.');

      const tracks = payload.recenttracks?.track;
      const track = Array.isArray(tracks) ? tracks[0] : tracks;

      if (!track || !track.name || !track.artist) {
        return respond({ available: false }, jsonHeaders, ctx, cache, cacheKey);
      }

      const artist = typeof track.artist === 'string'
        ? track.artist
        : track.artist?.['#text'] || track.artist?.name || '';
      const images = Array.isArray(track?.image) ? track.image : [];
      const image = images.find(item => item.size === 'extralarge' && item['#text'])
        || images.find(item => item.size === 'large' && item['#text'])
        || images.find(item => item['#text']);

      const data = {
        available: true,
        profileUrl,
        nowPlaying: track['@attr']?.nowplaying === 'true',
        name: track.name,
        artist,
        album: track.album?.['#text'] || '',
        image: httpsUrl(image?.['#text'] || ''),
        url: httpsUrl(track.url) || profileUrl,
        timestamp: track.date?.uts || ''
      };

      return respond(data, jsonHeaders, ctx, cache, cacheKey);
    } catch (error) {
      console.error('Sonosphere proxy error:', error);
      // Upstream failures are transient: report them as such and never cache
      // them, so a short outage isn't served as a valid "nothing playing".
      return respond({ available: false }, jsonHeaders, ctx, cache, cacheKey, {
        status: 503,
        cacheable: false
      });
    }
  }
}
