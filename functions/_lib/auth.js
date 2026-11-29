const COOKIE_NAME = 'gulsum_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours
const MAX_FAILED_ATTEMPTS = 3;
const BLOCK_DURATION_SECONDS = 15 * 60; // 15 minutes

// In-memory fallback when AUTH_KV binding is not attached (e.g. local tests)
const memoryRateStore = new Map();

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqualBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256Bytes(text) {
  const encoded = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return new Uint8Array(digest);
}

function hexToBytes(hex) {
  const clean = hex.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(clean) || clean.length % 2 !== 0) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function verifyPassword(candidate, env) {
  if (typeof candidate !== 'string' || candidate.length === 0) return false;
  const candidateHash = await sha256Bytes(candidate.trim());

  if (env.SITE_PASSWORD_HASH) {
    const expectedHash = hexToBytes(env.SITE_PASSWORD_HASH);
    if (!expectedHash) return false;
    return timingSafeEqualBytes(candidateHash, expectedHash);
  }

  if (env.SITE_PASSWORD) {
    const expectedHash = await sha256Bytes(String(env.SITE_PASSWORD).trim());
    return timingSafeEqualBytes(candidateHash, expectedHash);
  }

  return false;
}

async function signPayload(payloadB64, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return toBase64Url(new Uint8Array(sig));
}

export async function createSessionToken(env, nowMs = Date.now()) {
  const secret = env.SESSION_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET is not configured.');
  }

  const nowSec = Math.floor(nowMs / 1000);
  const payload = {
    sub: 'gulsum-guest',
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS
  };
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sigB64 = await signPayload(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(token, env, nowMs = Date.now()) {
  if (!token || !env.SESSION_SECRET) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadB64, sigB64] = parts;
  const expectedSig = await signPayload(payloadB64, env.SESSION_SECRET);
  const a = new TextEncoder().encode(sigB64);
  const b = new TextEncoder().encode(expectedSig);
  if (!timingSafeEqualBytes(a, b)) return false;

  try {
    const jsonStr = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(jsonStr);
    const nowSec = Math.floor(nowMs / 1000);
    return typeof payload.exp === 'number' && payload.exp > nowSec;
  } catch {
    return false;
  }
}

export function getCookie(request, name = COOKIE_NAME) {
  const cookieHeader = request.headers.get('Cookie') || '';
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function isAuthenticatedRequest(request, env, nowMs = Date.now()) {
  const token = getCookie(request, COOKIE_NAME);
  return verifySessionToken(token, env, nowMs);
}

export function buildSessionCookie(token, requestUrl) {
  const url = new URL(requestUrl);
  const isLocalHttp =
    url.protocol === 'http:' &&
    (url.hostname === '127.0.0.1' || url.hostname === 'localhost');
  const secureAttr = isLocalHttp ? '' : '; Secure';
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly${secureAttr}; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function buildClearSessionCookie(requestUrl) {
  const url = new URL(requestUrl);
  const isLocalHttp =
    url.protocol === 'http:' &&
    (url.hostname === '127.0.0.1' || url.hostname === 'localhost');
  const secureAttr = isLocalHttp ? '' : '; Secure';
  return `${COOKIE_NAME}=; HttpOnly${secureAttr}; SameSite=Lax; Path=/; Max-Age=0`;
}

export function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get('X-Forwarded-For');
  if (xff) return xff.split(',')[0].trim();
  return 'unknown';
}

async function readRateRecord(key, env) {
  if (env.AUTH_KV) {
    const raw = await env.AUTH_KV.get(key);
    return raw ? JSON.parse(raw) : null;
  }
  return memoryRateStore.get(key) || null;
}

async function writeRateRecord(key, record, env) {
  if (env.AUTH_KV) {
    await env.AUTH_KV.put(key, JSON.stringify(record), { expirationTtl: BLOCK_DURATION_SECONDS });
  } else {
    memoryRateStore.set(key, record);
  }
}

async function deleteRateRecord(key, env) {
  if (env.AUTH_KV) {
    await env.AUTH_KV.delete(key);
  } else {
    memoryRateStore.delete(key);
  }
}

export async function checkRateLimit(ip, env, nowMs = Date.now()) {
  const key = `rl:${ip}`;
  const rec = await readRateRecord(key, env);
  if (!rec) {
    return { blocked: false, attemptsRemaining: MAX_FAILED_ATTEMPTS, retryAfterSeconds: 0 };
  }

  if (rec.blockedUntil && rec.blockedUntil > nowMs) {
    return {
      blocked: true,
      attemptsRemaining: 0,
      retryAfterSeconds: Math.ceil((rec.blockedUntil - nowMs) / 1000)
    };
  }

  if (rec.blockedUntil && rec.blockedUntil <= nowMs) {
    await deleteRateRecord(key, env);
    return { blocked: false, attemptsRemaining: MAX_FAILED_ATTEMPTS, retryAfterSeconds: 0 };
  }

  return {
    blocked: false,
    attemptsRemaining: Math.max(0, MAX_FAILED_ATTEMPTS - (rec.count || 0)),
    retryAfterSeconds: 0
  };
}

export async function recordFailedAttempt(ip, env, nowMs = Date.now()) {
  const key = `rl:${ip}`;
  const current = await readRateRecord(key, env);
  const nextCount = (current && (!current.blockedUntil || current.blockedUntil <= nowMs) ? (current.count || 0) : 0) + 1;

  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    const blockedUntil = nowMs + BLOCK_DURATION_SECONDS * 1000;
    await writeRateRecord(key, { count: nextCount, blockedUntil }, env);
    return {
      blocked: true,
      attemptsRemaining: 0,
      retryAfterSeconds: BLOCK_DURATION_SECONDS
    };
  }

  await writeRateRecord(key, { count: nextCount, blockedUntil: null }, env);
  return {
    blocked: false,
    attemptsRemaining: MAX_FAILED_ATTEMPTS - nextCount,
    retryAfterSeconds: 0
  };
}

export async function clearFailedAttempts(ip, env) {
  await deleteRateRecord(`rl:${ip}`, env);
}
