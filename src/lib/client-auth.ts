import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const CLIENT_SESSION_COOKIE = 'shiva_client_session';
const CLIENT_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const DOWNLOAD_TOKEN_TTL_MS = 1000 * 60 * 10; // 10 minutes

function getSecret(): string {
  return (
    process.env.CLIENT_SESSION_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    'shiva-science-consultation-client-local-secret'
  );
}

export interface ClientSessionPayload {
  bookingRecordId: string;
  bookingId: string;
  email: string;
  issuedAt: number;
}

export function signClientSession(payload: Omit<ClientSessionPayload, 'issuedAt'>): string {
  const data: ClientSessionPayload = { ...payload, issuedAt: Date.now() };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyClientSession(token: string | undefined): ClientSessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as ClientSessionPayload;
    if (!parsed.bookingRecordId || !parsed.bookingId || !parsed.email || !parsed.issuedAt) {
      return null;
    }
    if (Date.now() - parsed.issuedAt > CLIENT_SESSION_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAuthenticatedClientSession(): Promise<ClientSessionPayload | null> {
  const store = await cookies();
  return verifyClientSession(store.get(CLIENT_SESSION_COOKIE)?.value);
}

export function signDocumentDownloadUrl(docId: string): { url: string; expiresAt: number } {
  const expiresAt = Date.now() + DOWNLOAD_TOKEN_TTL_MS;
  const payload = `${docId}.${expiresAt}`;
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return {
    url: `/api/consultation/documents/${encodeURIComponent(docId)}?expires=${expiresAt}&token=${sig}`,
    expiresAt,
  };
}

export function verifyDocumentDownloadToken(docId: string, expiresRaw: string | null, token: string | null): boolean {
  if (!expiresRaw || !token) return false;
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const payload = `${docId}.${expiresAt}`;
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  const tokBuf = Buffer.from(token);
  const expBuf = Buffer.from(expected);
  if (tokBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(tokBuf, expBuf);
}

export function generateOtpCode(): string {
  const value = crypto.randomInt(100000, 999999);
  return String(value);
}

export function hashOtp(code: string): string {
  return crypto.createHmac('sha256', getSecret()).update(code.trim()).digest('hex');
}

export function verifyOtpHash(code: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashOtp(code));
  const expected = Buffer.from(expectedHash);
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}
