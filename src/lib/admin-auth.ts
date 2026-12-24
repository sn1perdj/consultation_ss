import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'shiva_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function getAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || process.env.ADMIN_EMAIL || 'admin').trim();
}

export function getAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || 'admin').trim();
}

export function isUsingDefaultCredentials(): boolean {
  const hasCustomUser = Boolean((process.env.ADMIN_USERNAME || process.env.ADMIN_EMAIL)?.trim());
  const hasCustomPass = Boolean((process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSCODE)?.trim());
  return (
    (!hasCustomUser && !hasCustomPass) ||
    (getAdminUsername().toLowerCase() === 'admin' && getAdminPassword() === 'admin')
  );
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    `${getAdminUsername()}:${getAdminPassword()}::shiva-science-local-secret`
  );
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(usernameInput: string, passwordInput: string): boolean {
  const expectedUser = getAdminUsername().toLowerCase();
  const expectedPass = getAdminPassword();
  const userOk = safeEqual(usernameInput.trim().toLowerCase(), expectedUser);
  const passOk = safeEqual(passwordInput, expectedPass);
  return userOk && passOk;
}

export function signAdminToken(timestamp = Date.now()): string {
  const payload = `${timestamp}.${crypto.randomBytes(12).toString('hex')}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [tsStr, nonce, sig] = parts;
  const ts = Number(tsStr);
  if (!Number.isFinite(ts) || !nonce || !sig) return false;
  if (Date.now() - ts > SESSION_TTL_MS || ts > Date.now() + 60_000) return false;

  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${tsStr}.${nonce}`)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE_NAME)?.value);
}
