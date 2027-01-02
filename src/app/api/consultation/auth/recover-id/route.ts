import { NextResponse } from 'next/server';
import { dispatchConsultationEmail, isEmailConfigured } from '@/lib/consultation-email';
import {
  findConfirmedBookingsByEmail,
  recordOutboxEmail,
} from '@/lib/consultation-store';
import { isValidEmail } from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? '';
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const bookings = await findConfirmedBookingsByEmail(email);
  if (bookings.length > 0) {
    const ids = bookings.map(b => b.bookingId).filter(Boolean).join(', ');
    const mail = await dispatchConsultationEmail({
      to: email,
      subject: 'Your Shiva Science Booking ID(s)',
      template: 'booking_id_recovery',
      bookingId: bookings[0].bookingId,
      heading: 'Booking ID Recovery',
      bodyLines: [
        'Here are the confirmed Booking ID(s) associated with this email address:',
        ids,
        'Use any Booking ID together with this email address to verify your access.',
      ],
    });
    await recordOutboxEmail(mail);
  }

  // Always return neutral confirmation so we do not leak account existence
  return NextResponse.json({
    ok: true,
    message:
      'If a confirmed consultation exists for this email address, we have sent the Booking ID(s) to your inbox.',
    ...(process.env.NODE_ENV !== 'production' && !isEmailConfigured() && bookings.length > 0
      ? { devBookingIds: bookings.map(b => b.bookingId) }
      : {}),
  });
}
