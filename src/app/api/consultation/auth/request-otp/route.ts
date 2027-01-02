import { NextResponse } from 'next/server';
import { generateOtpCode, hashOtp } from '@/lib/client-auth';
import { dispatchConsultationEmail, isEmailConfigured } from '@/lib/consultation-email';
import {
  getBookingByCodeAndEmail,
  recordOutboxEmail,
  saveOtpRecord,
} from '@/lib/consultation-store';
import { isValidEmail } from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { bookingId?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const bookingId = body.bookingId?.trim().toUpperCase() ?? '';
  const email = body.email?.trim().toLowerCase() ?? '';

  if (!bookingId) {
    return NextResponse.json({ error: 'Please enter your Booking ID.' }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter your registered email address.' }, { status: 400 });
  }

  const booking = await getBookingByCodeAndEmail(bookingId, email);
  if (!booking || !booking.bookingId) {
    return NextResponse.json(
      { error: 'We could not find a confirmed consultation matching that Booking ID and email address.' },
      { status: 404 },
    );
  }

  const code = generateOtpCode();
  await saveOtpRecord({
    bookingRecordId: booking.id,
    bookingId: booking.bookingId,
    email: booking.email,
    codeHash: hashOtp(code),
    ttlMinutes: 10,
  });

  const mail = await dispatchConsultationEmail({
    to: booking.email,
    subject: 'Your Shiva Science Verification Code',
    template: 'email_verification',
    bookingId: booking.bookingId,
    heading: 'Verify Your Email',
    bodyLines: [
      `Namaste ${booking.fullName},`,
      `Use the verification code below to access your consultation portal (${booking.bookingId}):`,
      `${code}`,
      'This code expires in 10 minutes. If you did not request access, you may safely ignore this message.',
    ],
  });
  await recordOutboxEmail(mail);

  return NextResponse.json({
    sent: true,
    message: 'A 6-digit verification code has been sent to your registered email address.',
    ...(process.env.NODE_ENV !== 'production' && !isEmailConfigured() ? { devPreviewOtp: code } : {}),
  });
}
