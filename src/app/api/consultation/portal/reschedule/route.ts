import { NextResponse } from 'next/server';
import { getAuthenticatedClientSession } from '@/lib/client-auth';
import {
  createRescheduleRequest,
  toPublicClientBooking,
} from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const session = await getAuthenticatedClientSession();
  if (!session) {
    return NextResponse.json({ error: 'Please verify your email to access your consultation.' }, { status: 401 });
  }

  let body: { reason?: string; preferredDate?: string; preferredTime?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const reason = body.reason?.trim() ?? '';
  if (reason.length < 5) {
    return NextResponse.json(
      { error: 'Please share a brief reason for your rescheduling request.' },
      { status: 400 },
    );
  }

  const result = await createRescheduleRequest({
    bookingRecordId: session.bookingRecordId,
    reason,
    preferredDate: body.preferredDate?.trim() ?? '',
    preferredTime: body.preferredTime?.trim() ?? '',
  });

  if (!result) {
    return NextResponse.json({ error: 'Consultation booking not found.' }, { status: 404 });
  }

  return NextResponse.json({
    booking: toPublicClientBooking(result.booking),
    request: result.request,
  });
}
