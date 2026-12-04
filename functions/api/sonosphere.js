// A fixed-destination relay keeps the widget same-origin on Pages previews.
// The existing public Worker retains its upstream cache and rate limit.
export async function onRequest({ request }) {
  const headers = { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' };
  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ available: false }), {
      status: 405, headers: { ...headers, Allow: 'GET' },
    });
  }
  try {
    const upstream = await fetch('https://lastfm-proxy.unkwngly28.workers.dev/api/sonosphere', {
      signal: AbortSignal.timeout(8000),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        ...headers,
        'Cache-Control': upstream.ok ? 'public, max-age=30' : 'no-store',
        ...(upstream.headers.has('Retry-After') ? { 'Retry-After': upstream.headers.get('Retry-After') } : {}),
      },
    });
  } catch {
    return new Response(JSON.stringify({ available: false }), {
      status: 503, headers: { ...headers, 'Cache-Control': 'no-store' },
    });
  }
}
