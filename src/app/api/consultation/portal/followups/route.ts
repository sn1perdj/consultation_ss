import { NextResponse } from 'next/server';
import { getAuthenticatedClientSession } from '@/lib/client-auth';
import { dispatchConsultationEmail } from '@/lib/consultation-email';
import {
  addFollowUpMessage,
  recordOutboxEmail,
  toPublicClientBooking,
} from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const session = await getAuthenticatedClientSession();
  if (!session) {
    return NextResponse.json({ error: 'Please verify your email to access your consultation.' }, { status: 401 });
  }

  let body: { threadId?: string; subject?: string; body?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const messageBody = body.body?.trim() ?? '';
  if (messageBody.length < 3) {
    return NextResponse.json({ error: 'Please enter your follow-up question.' }, { status: 400 });
  }

  const result = await addFollowUpMessage({
    bookingRecordId: session.bookingRecordId,
    threadId: body.threadId?.trim() || undefined,
    subject: body.subject?.trim() || undefined,
    sender: 'client',
    senderName: 'Client',
    body: messageBody,
  });

  if (!result) {
    return NextResponse.json({ error: 'Consultation booking not found.' }, { status: 404 });
  }

  const mail = await dispatchConsultationEmail({
    to: process.env.ADMIN_NOTIFY_EMAIL || 'connect@shivascience.com',
    subject: `New Follow-up Question (${result.booking.bookingId})`,
    template: 'followup_received',
    bookingId: result.booking.bookingId,
    heading: 'New Follow-up Question',
    bodyLines: [
      `Client ${result.booking.fullName} (${result.booking.bookingId}) submitted a follow-up question.`,
      `Subject: ${result.thread.subject}`,
      'Open the Shiva Science admin panel to view and reply.',
    ],
  });
  await recordOutboxEmail(mail);

  return NextResponse.json({
    booking: toPublicClientBooking(result.booking),
    thread: result.thread,
  });
}
