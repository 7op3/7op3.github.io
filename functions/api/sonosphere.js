// A fixed-destination relay keeps the widget same-origin on Pages previews.
// Cache here too: cross-zone requests share an IP at the upstream rate limiter.
export async function onRequest(context) {
  const { request } = context;
  const headers = { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' };
  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ available: false }), {
      status: 405, headers: { ...headers, Allow: 'GET' },
    });
  }
  const cache = caches.default;
  // Query strings and visitor headers must not split this public-data cache.
  const cacheKey = new Request(new URL('/api/sonosphere', request.url));
  const cached = await cache.match(cacheKey);
  if (cached) return cached;
  try {
    const upstream = await fetch('https://lastfm-proxy.unkwngly28.workers.dev/api/sonosphere', {
      signal: AbortSignal.timeout(8000),
    });
    const response = new Response(upstream.body, {
      status: upstream.status,
      headers: {
        ...headers,
        'Cache-Control': upstream.ok ? 'public, max-age=30' : 'no-store',
        ...(upstream.headers.has('Retry-After') ? { 'Retry-After': upstream.headers.get('Retry-After') } : {}),
      },
    });
    if (upstream.ok) {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch {
    return new Response(JSON.stringify({ available: false }), {
      status: 503, headers: { ...headers, 'Cache-Control': 'no-store' },
    });
  }
}
