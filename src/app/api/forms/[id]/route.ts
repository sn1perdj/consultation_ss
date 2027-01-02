import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { REGISTRATION_STATUSES, type RegistrationStatus } from '@/lib/registration';
import { updateRegistration, validRegistrationId } from '@/lib/registration-store';

export const runtime = 'nodejs';
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const { id } = await context.params;
  if (!validRegistrationId(id)) return NextResponse.json({ error: 'Invalid submission ID.' }, { status: 400 });
  let value: unknown;
  try { const text = await request.text(); if (text.length > 12000) throw new Error(); value = JSON.parse(text); }
  catch { return NextResponse.json({ error: 'Invalid update.' }, { status: 400 }); }
  const body = value as { status?: unknown; adminNotes?: unknown } | null;
  if (!body || !REGISTRATION_STATUSES.some(s => s === body.status) || typeof body.adminNotes !== 'string' || body.adminNotes.length > 4000) return NextResponse.json({ error: 'Choose a valid status and notes up to 4,000 characters.' }, { status: 400 });
  try {
    const submission = await updateRegistration(id, body.status as RegistrationStatus, body.adminNotes.trim());
    return submission ? NextResponse.json({ submission }, { headers: { 'Cache-Control': 'private, no-store' } }) : NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  } catch { return NextResponse.json({ error: 'Unable to save changes.' }, { status: 503 }); }
}
