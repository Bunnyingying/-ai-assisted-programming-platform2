import { config } from '../config.js';
import { findUserByEmail, findUserById } from '../db/repositories/users-repository.js';
import { HttpError } from './http-error.js';
import { verifyAuthToken } from './jwt.js';

const AUTH_COOKIE_NAME = 'ai_course_auth';
const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function parseCookies(req) {
  const cookieHeader = req.headers.cookie || '';
  return Object.fromEntries(
    cookieHeader
      .split(';')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [name, ...rest] = item.split('=');
        return [name, decodeURIComponent(rest.join('='))];
      })
  );
}

function extractCookieToken(req) {
  return parseCookies(req)[AUTH_COOKIE_NAME] || null;
}

function tokenToLookup(token) {
  if (!token) return null;
  const jwtPayload = verifyAuthToken(token);
  if (jwtPayload?.sub) {
    return { type: 'id', value: jwtPayload.sub };
  }
  if (token.startsWith('dev-user:')) {
    return { type: 'id', value: token.slice('dev-user:'.length) };
  }
  if (token.startsWith('email:')) {
    return { type: 'email', value: token.slice('email:'.length) };
  }
  if (token === 'demo-admin') return { type: 'id', value: config.devUsers.admin };
  if (token === 'demo-teacher') return { type: 'id', value: config.devUsers.teacher };
  if (token === 'demo-student') return { type: 'id', value: config.devUsers.student };
  return { type: 'id', value: token };
}

export async function resolveRequestUser(req, options = {}) {
  const token = extractBearerToken(req) || extractCookieToken(req);
  const lookup = tokenToLookup(token);

  if (!lookup) {
    if (config.allowDevAuth && req.headers['x-dev-user-id']) {
      const devUser = await findUserById(req.headers['x-dev-user-id']);
      if (devUser) return devUser;
    }
    if (options.optional) return null;
    throw new HttpError(401, 'Authentication required');
  }

  const user =
    lookup.type === 'email'
      ? await findUserByEmail(lookup.value)
      : await findUserById(lookup.value);

  if (!user) {
    if (options.optional) return null;
    throw new HttpError(401, 'Invalid user token');
  }

  if (user.status !== 'active') {
    throw new HttpError(403, 'User account is disabled');
  }

  return user;
}

export function buildAuthCookie(token, options = {}) {
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token || '')}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax'
  ];

  if (options.clear) {
    parts.push('Max-Age=0');
  } else {
    parts.push(`Max-Age=${AUTH_COOKIE_MAX_AGE_SECONDS}`);
  }

  return parts.join('; ');
}

export function requireRoles(user, roles) {
  if (!user) {
    throw new HttpError(401, 'Authentication required');
  }

  if (!roles.includes(user.role)) {
    throw new HttpError(403, 'Insufficient permissions');
  }
}
