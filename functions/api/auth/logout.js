import { buildClearSessionCookie } from '../../_lib/auth.js';

export async function onRequestPost(context) {
  const { request } = context;
  return new Response(
    JSON.stringify({ authenticated: false }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': buildClearSessionCookie(request.url),
        'Cache-Control': 'no-store'
      }
    }
  );
}
