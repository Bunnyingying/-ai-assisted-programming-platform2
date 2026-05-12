import {
  createStudentUser,
  findUserByEmail,
  findUserByEmailForAuth,
  listDownloadsByUser,
  listSubmissionsByUser
} from '../db/repositories/users-repository.js';
import { createAuthToken } from '../shared/jwt.js';
import { hashPassword, verifyPassword } from '../shared/password.js';
import { assert, HttpError } from '../shared/http-error.js';

function mapUser(user) {
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    status: user.status
  };
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validatePasswordStrength(password) {
  const value = String(password || '');
  const failures = [];

  if (value.length < 8) failures.push('至少 8 个字符');
  if (!/[A-Z]/.test(value)) failures.push('1 个大写字母');
  if (!/[a-z]/.test(value)) failures.push('1 个小写字母');
  if (!/\d/.test(value)) failures.push('1 个数字');
  if (!/[^A-Za-z0-9]/.test(value)) failures.push('1 个特殊字符');

  if (failures.length) {
    throw new HttpError(422, '密码强度不足', `密码必须包含${failures.join('、')}。`);
  }
}

function buildAuthPayload(user) {
  return {
    token: createAuthToken({
      sub: user.id,
      role: user.role,
      email: user.email
    }),
    token_type: 'Bearer',
    user: mapUser(user),
    mode: 'jwt'
  };
}

export async function register({ name, email, password }) {
  assert(name?.trim(), 400, 'name is required');
  assert(email, 400, 'email is required');
  assert(password, 400, 'password is required');

  const normalizedEmail = normalizeEmail(email);
  const normalizedName = String(name).trim();

  validatePasswordStrength(password);

  const existingUser = await findUserByEmail(normalizedEmail);
  if (existingUser) {
    throw new HttpError(409, 'Email already registered');
  }

  const user = await createStudentUser({
    name: normalizedName,
    email: normalizedEmail,
    password_hash: hashPassword(password),
    status: 'active'
  });

  return buildAuthPayload(user);
}

export async function login({ email, password }) {
  assert(email, 400, 'email is required');
  assert(password, 400, 'password is required');

  const user = await findUserByEmailForAuth(normalizeEmail(email));
  if (!user) {
    throw new HttpError(401, 'Invalid email or password');
  }

  if (user.status !== 'active') {
    throw new HttpError(403, 'User account is disabled');
  }

  if (!verifyPassword(password, user.password_hash)) {
    throw new HttpError(401, 'Invalid email or password');
  }

  return buildAuthPayload(user);
}

export async function logout() {
  return {
    success: true
  };
}

export async function getCurrentUser(user) {
  return mapUser(user);
}

export async function listMyDownloads(user, query) {
  return listDownloadsByUser(user.id, query);
}

export async function listMySubmissions(user, query) {
  return listSubmissionsByUser(user.id, query);
}
