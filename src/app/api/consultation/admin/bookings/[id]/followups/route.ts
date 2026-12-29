import { NextResponse } from 'next/server';
import { getAdminUsername, isAdminAuthenticated } from '@/lib/admin-auth';
import { dispatchConsultationEmail } from '@/lib/consultation-email';
import {
  addFollowUpMessage,
  recordOutboxEmail,
} from '@/lib/consultation-store';
import { deriveWorkflowStage, getDeadlineState } from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: { threadId?: string; body?: string; subject?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const replyText = body.body?.trim() ?? '';
  if (!replyText) {
    return NextResponse.json({ error: 'Please write a reply before publishing.' }, { status: 400 });
  }

  const result = await addFollowUpMessage({
    bookingRecordId: id,
    threadId: body.threadId?.trim() || undefined,
    subject: body.subject?.trim() || undefined,
    sender: 'admin',
    senderName: getAdminUsername() || 'Shiva Science Team',
    body: replyText,
  });

  if (!result) {
    return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
  }

  const origin = request.headers.get('origin') || '';
  const mail = await dispatchConsultationEmail({
    to: result.booking.email,
    subject: `New Reply to Your Follow-up Question (${result.booking.bookingId})`,
    template: 'followup_replied',
    bookingId: result.booking.bookingId,
    heading: 'Follow-up Reply Published',
    bodyLines: [
      `Namaste ${result.booking.fullName},`,
      `Our team has replied to your follow-up question regarding consultation ${result.booking.bookingId}.`,
      'Open your private consultation portal to read the full response.',
    ],
    ctaLabel: 'Read Reply',
    ctaUrl: origin ? `${origin}/consultation#track` : undefined,
  });
  await recordOutboxEmail(mail);

  return NextResponse.json({
    booking: {
      ...result.booking,
      workflowStage: deriveWorkflowStage(result.booking),
      deadlineState: getDeadlineState(result.booking),
    },
    thread: result.thread,
  });
}
