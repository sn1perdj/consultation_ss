import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { dispatchConsultationEmail } from '@/lib/consultation-email';
import {
  isPayPalConfigured,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from '@/lib/consultation-payments';
import {
  confirmBookingPayment,
  getBookingById,
  markBookingPaymentFailed,
  recordOutboxEmail,
} from '@/lib/consultation-store';
import { formatConsultationFee } from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: {
    bookingRecordId?: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    razorpaySignature?: string;
    outcome?: 'success' | 'failed' | 'cancelled';
    reason?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const bookingRecordId = body.bookingRecordId?.trim() ?? '';
  if (!bookingRecordId) {
    return NextResponse.json({ error: 'Missing booking record ID.' }, { status: 400 });
  }

  const existing = await getBookingById(bookingRecordId);
  if (!existing) {
    return NextResponse.json({ error: 'Booking record not found.' }, { status: 404 });
  }

  if (body.outcome === 'failed' || body.outcome === 'cancelled') {
    const updated = await markBookingPaymentFailed({
      bookingRecordId,
      gatewayOrderId: body.gatewayOrderId,
      status: body.outcome,
      reason: body.reason,
    });
    return NextResponse.json({
      verified: false,
      paymentStatus: updated?.paymentStatus ?? body.outcome,
    });
  }

  // Server-side verification gate
  if (existing.gateway === 'razorpay' && isRazorpayConfigured()) {
    const paymentId = body.gatewayPaymentId?.trim() ?? '';
    const orderId = body.gatewayOrderId?.trim() || existing.gatewayOrderId;
    const signature = body.razorpaySignature?.trim() ?? '';
    if (!paymentId || !signature) {
      return NextResponse.json({ error: 'Incomplete Razorpay payment verification details.' }, { status: 400 });
    }
    const ok = verifyRazorpayPaymentSignature({ orderId, paymentId, signature });
    if (!ok) {
      await markBookingPaymentFailed({
        bookingRecordId,
        status: 'failed',
        reason: 'Signature verification failed.',
      });
      return NextResponse.json({ error: 'Payment signature verification failed.' }, { status: 400 });
    }
  } else if (existing.gateway === 'paypal' && isPayPalConfigured()) {
    const orderId = body.gatewayOrderId?.trim() || existing.gatewayOrderId;
    const baseUrl = process.env.PAYPAL_API_BASE?.trim() || 'https://api-m.sandbox.paypal.com';
    const auth = Buffer.from(
      `${process.env.PAYPAL_CLIENT_ID!.trim()}:${process.env.PAYPAL_CLIENT_SECRET!.trim()}`,
    ).toString('base64');

    const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    });
    if (!tokenRes.ok) {
      return NextResponse.json({ error: 'Unable to verify PayPal payment.' }, { status: 502 });
    }
    const tokenData = (await tokenRes.json()) as { access_token: string };
    const captureRes = await fetch(`${baseUrl}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenData.access_token}`, 'Content-Type': 'application/json' },
    });
    if (!captureRes.ok) {
      await markBookingPaymentFailed({ bookingRecordId, status: 'failed', reason: 'PayPal capture failed.' });
      return NextResponse.json({ error: 'PayPal payment capture failed.' }, { status: 400 });
    }
  } else if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Payment gateway credentials are not configured on the server.' },
      { status: 503 },
    );
  }

  const paymentId =
    body.gatewayPaymentId?.trim() ||
    `pay_${existing.gateway}_${crypto.randomBytes(6).toString('hex')}`;

  const confirmed = await confirmBookingPayment({
    bookingRecordId,
    gatewayOrderId: body.gatewayOrderId || existing.gatewayOrderId,
    gatewayPaymentId: paymentId,
  });

  if (!confirmed || !confirmed.bookingId) {
    return NextResponse.json({ error: 'Unable to confirm booking payment.' }, { status: 500 });
  }

  const baseUrl = request.headers.get('origin') || '';
  const mail = await dispatchConsultationEmail({
    to: confirmed.email,
    subject: `Consultation Booked — Booking ID ${confirmed.bookingId}`,
    template: 'payment_confirmed',
    bookingId: confirmed.bookingId,
    heading: 'Your Consultation Has Been Booked',
    bodyLines: [
      `Namaste ${confirmed.fullName},`,
      `Your payment of ${formatConsultationFee(confirmed.amount, confirmed.currency)} has been confirmed.`,
      `Your unique Booking ID is ${confirmed.bookingId}.`,
      'Our team will review your consultation details and schedule your appointment. You will receive your date, time and Google Meet link via email.',
    ],
    ctaLabel: 'Track Your Consultation',
    ctaUrl: baseUrl ? `${baseUrl}/consultation#track` : undefined,
  });
  await recordOutboxEmail(mail);

  return NextResponse.json({
    verified: true,
    booking: {
      id: confirmed.id,
      bookingId: confirmed.bookingId,
      fullName: confirmed.fullName,
      email: confirmed.email,
      amount: confirmed.amount,
      currency: confirmed.currency,
      paymentStatus: confirmed.paymentStatus,
      transactionRef: confirmed.gatewayPaymentId,
      bookingDate: confirmed.paidAt || confirmed.createdAt,
      appointmentStatus: confirmed.appointmentStatus,
      category: confirmed.category,
    },
  });
}
