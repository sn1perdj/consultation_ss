import { NextResponse } from 'next/server';
import {
  CLIENT_SESSION_COOKIE,
  signClientSession,
  verifyOtpHash,
} from '@/lib/client-auth';
import {
  consumeOtpRecord,
  getBookingById,
  toPublicClientBooking,
} from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { bookingId?: string; email?: string; otp?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const bookingId = body.bookingId?.trim().toUpperCase() ?? '';
  const email = body.email?.trim().toLowerCase() ?? '';
  const otp = body.otp?.trim() ?? '';

  if (!bookingId || !email || !/^\d{6}$/.test(otp)) {
    return NextResponse.json(
      { error: 'Please provide your Booking ID, email, and 6-digit verification code.' },
      { status: 400 },
    );
  }

  const result = await consumeOtpRecord({
    bookingId,
    email,
    verify: hash => verifyOtpHash(otp, hash),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  const booking = await getBookingById(result.bookingRecordId);
  if (!booking) {
    return NextResponse.json({ error: 'Consultation record not found.' }, { status: 404 });
  }

  const token = signClientSession({
    bookingRecordId: booking.id,
    bookingId: result.bookingId,
    email: result.email,
  });

  const response = NextResponse.json({
    authenticated: true,
    booking: toPublicClientBooking(booking),
  });

  response.cookies.set(CLIENT_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
