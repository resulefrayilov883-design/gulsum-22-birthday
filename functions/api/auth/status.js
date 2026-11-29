import { checkRateLimit, getClientIp, isAuthenticatedRequest } from '../../_lib/auth.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const authenticated = await isAuthenticatedRequest(request, env);
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip, env);

  return new Response(
    JSON.stringify({
      authenticated,
      blocked: rl.blocked,
      retryAfterSeconds: rl.retryAfterSeconds
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    }
  );
}
