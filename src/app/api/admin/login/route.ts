import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  getAdminUsername,
  isUsingDefaultCredentials,
  signAdminToken,
  verifyAdminCredentials,
} from '@/lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { username?: string; email?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const username = typeof body.username === 'string'
    ? body.username
    : typeof body.email === 'string'
      ? body.email
      : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username.trim() || !password) {
    return NextResponse.json(
      { error: 'Please enter both username/email and password.' },
      { status: 400 },
    );
  }

  if (!verifyAdminCredentials(username, password)) {
    return NextResponse.json(
      { error: 'Invalid username/email or password.' },
      { status: 401 },
    );
  }

  const token = signAdminToken();
  const isHttps =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https';

  const res = NextResponse.json({
    authenticated: true,
    username: getAdminUsername(),
    usingDefaultCredentials: isUsingDefaultCredentials(),
  });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
