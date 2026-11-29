import { isAuthenticatedRequest } from './_lib/auth.js';

const PUBLIC_PATHS = new Set([
  '/',
  '/index.html',
  '/css/main.css',
  '/css/animations.css',
  '/css/responsive.css',
  '/js/login.js',
  '/favicon.ico'
]);

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Auth API endpoints are always reachable
  if (pathname.startsWith('/api/auth/')) {
    return next();
  }

  const authenticated = await isAuthenticatedRequest(request, env);

  // If already logged in and visiting login root, redirect to protected app
  if ((pathname === '/' || pathname === '/index.html') && authenticated) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: '/app.html',
        'Cache-Control': 'no-store'
      }
    });
  }

  if (PUBLIC_PATHS.has(pathname)) {
    return next();
  }

  if (!authenticated) {
    if (pathname === '/app.html' || pathname === '/app') {
      return new Response(null, {
        status: 302,
        headers: {
          Location: '/',
          'Cache-Control': 'no-store'
        }
      });
    }

    return new Response(
      JSON.stringify({ error: 'Oturum gerekli. Lütfen giriş yapın.' }),
      {
        status: 401,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate'
        }
      }
    );
  }

  const response = await next();
  const headers = new Headers(response.headers);
  if (pathname === '/app.html' || pathname.startsWith('/data/')) {
    headers.set('Cache-Control', 'private, no-store');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
