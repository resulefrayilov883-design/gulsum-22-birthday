import {
  buildSessionCookie,
  checkRateLimit,
  clearFailedAttempts,
  createSessionToken,
  getClientIp,
  recordFailedAttempt,
  verifyPassword
} from '../../_lib/auth.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const ip = getClientIp(request);

  const rl = await checkRateLimit(ip, env);
  if (rl.blocked) {
    return new Response(
      JSON.stringify({
        authenticated: false,
        blocked: true,
        retryAfterSeconds: rl.retryAfterSeconds,
        error: 'Çok fazla hatalı deneme yaptınız. Lütfen 15 dakika sonra tekrar deneyin.'
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Retry-After': String(rl.retryAfterSeconds),
          'Cache-Control': 'no-store'
        }
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ authenticated: false, error: 'Geçersiz istek.' }),
      { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }
    );
  }

  const valid = await verifyPassword(body?.password, env);
  if (!valid) {
    const failed = await recordFailedAttempt(ip, env);
    if (failed.blocked) {
      return new Response(
        JSON.stringify({
          authenticated: false,
          blocked: true,
          attemptsRemaining: 0,
          retryAfterSeconds: failed.retryAfterSeconds,
          error: '3 kez hatalı şifre girildi. Güvenlik nedeniyle 15 dakika engellendiniz.'
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Retry-After': String(failed.retryAfterSeconds),
            'Cache-Control': 'no-store'
          }
        }
      );
    }

    return new Response(
      JSON.stringify({
        authenticated: false,
        blocked: false,
        attemptsRemaining: failed.attemptsRemaining,
        error: `Hatalı şifre. Kalan deneme hakkı: ${failed.attemptsRemaining}`
      }),
      {
        status: 401,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      }
    );
  }

  await clearFailedAttempts(ip, env);
  const token = await createSessionToken(env);
  const cookie = buildSessionCookie(token, request.url);

  return new Response(
    JSON.stringify({ authenticated: true }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': cookie,
        'Cache-Control': 'no-store'
      }
    }
  );
}
