import { parseJsonBody } from '../shared/parse-body.js';
import { created, noContent, ok } from '../shared/response.js';
import { buildAuthCookie } from '../shared/auth.js';
import {
  getCurrentUser,
  listMyDownloads,
  listMySubmissions,
  login,
  logout,
  register
} from './service.js';

export async function registerHandler({ req }) {
  const body = await parseJsonBody(req);
  const result = await register(body);
  return {
    ...created(result),
    headers: {
      'Set-Cookie': buildAuthCookie(result.token)
    }
  };
}

export async function loginHandler({ req }) {
  const body = await parseJsonBody(req);
  const result = await login(body);
  return {
    ...ok(result),
    headers: {
      'Set-Cookie': buildAuthCookie(result.token)
    }
  };
}

export async function logoutHandler() {
  await logout();
  return {
    ...noContent(),
    headers: {
      'Set-Cookie': buildAuthCookie('', { clear: true })
    }
  };
}

export async function meHandler({ user }) {
  return ok(await getCurrentUser(user));
}

export async function myDownloadsHandler({ user, query }) {
  return ok(await listMyDownloads(user, query));
}

export async function mySubmissionsHandler({ user, query }) {
  return ok(await listMySubmissions(user, query));
}
