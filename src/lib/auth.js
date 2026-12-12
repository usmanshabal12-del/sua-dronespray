import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export const AUTH_COOKIE_NAME = 'sua_token';
export const ADMIN_EMAIL = 'usmanshabal12@gmail.com';
const JWT_EXPIRES_IN = '7d';

export function resolveUserRole(email, dbRole = 'user') {
  if (String(email || '').trim().toLowerCase() === ADMIN_EMAIL) {
    return 'admin';
  }
  return dbRole === 'admin' ? 'admin' : 'user';
}

function getJwtSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      'JWT_SECRET is missing or too short (minimum 16 characters). Configure JWT_SECRET in .env.local.'
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signToken(payload) {
  const secretKey = getJwtSecretKey();
  const role = resolveUserRole(payload.email, payload.role);
  return new SignJWT({
    userId: String(payload.userId),
    email: payload.email,
    name: payload.name,
    role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRES_IN)
    .sign(secretKey);
}

export async function verifyToken(token) {
  if (!token) return null;
  try {
    const secretKey = getJwtSecretKey();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ['HS256'],
    });
    if (!payload?.userId) return null;
    const email = String(payload.email || '');
    return {
      userId: String(payload.userId),
      email,
      name: String(payload.name || ''),
      role: resolveUserRole(email, payload.role),
    };
  } catch {
    return null;
  }
}

export async function getAuthUser() {
  const cookieStore = await Promise.resolve(cookies());
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function attachAuthCookie(response, token) {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}