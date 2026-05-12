import crypto from 'node:crypto';

const DEFAULT_SECRET = process.env.AUTH_JWT_SECRET || 'ai-course-platform-dev-secret';
const DEFAULT_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 7;

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function sign(input, secret = DEFAULT_SECRET) {
  return crypto.createHmac('sha256', secret).update(input).digest('base64url');
}

export function createAuthToken(payload, options = {}) {
  const now = Math.floor(Date.now() / 1000);
  const expiresIn = Number(options.expiresInSeconds || DEFAULT_EXPIRES_IN_SECONDS);

  const header = { alg: 'HS256', typ: 'JWT' };
  const body = {
    ...payload,
    iat: now,
    exp: now + expiresIn
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedBody = base64UrlEncode(JSON.stringify(body));
  const signature = sign(`${encodedHeader}.${encodedBody}`, options.secret);

  return `${encodedHeader}.${encodedBody}.${signature}`;
}

export function verifyAuthToken(token, options = {}) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedBody, signature] = parts;
  const expectedSignature = sign(`${encodedHeader}.${encodedBody}`, options.secret);

  const expectedBuffer = Buffer.from(expectedSignature, 'base64url');
  const actualBuffer = Buffer.from(signature, 'base64url');
  if (expectedBuffer.length !== actualBuffer.length) return null;
  if (!crypto.timingSafeEqual(expectedBuffer, actualBuffer)) return null;

  let header;
  let body;
  try {
    header = JSON.parse(base64UrlDecode(encodedHeader));
    body = JSON.parse(base64UrlDecode(encodedBody));
  } catch {
    return null;
  }

  if (header?.alg !== 'HS256' || header?.typ !== 'JWT') return null;
  if (!body?.exp || Math.floor(Date.now() / 1000) >= Number(body.exp)) return null;

  return body;
}
