import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createPaymentOrder } from '@/lib/consultation-payments';
import {
  createPendingBooking,
  getConsultationSettings,
} from '@/lib/consultation-store';
import {
  isValidEmail,
  isValidPhone,
  type ConsultationCurrency,
} from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: {
    idempotencyKey?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    countryCode?: string;
    country?: string;
    preferredLanguage?: string;
    category?: string;
    concerns?: string;
    questions?: string[];
    documentIds?: string[];
    currency?: ConsultationCurrency;
    termsAccepted?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const fullName = body.fullName?.trim() ?? '';
  const email = body.email?.trim() ?? '';
  const phone = body.phone?.trim() ?? '';
  const countryCode = body.countryCode?.trim() || '+91';
  const country = body.country?.trim() || '';
  const category = body.category?.trim() ?? '';
  const concerns = body.concerns?.trim() ?? '';
  const currency: ConsultationCurrency = body.currency === 'USD' ? 'USD' : 'INR';

  if (fullName.length < 2) {
    return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (!isValidPhone(phone)) {
    return NextResponse.json({ error: 'Please enter a valid mobile number.' }, { status: 400 });
  }
  if (!country) {
    return NextResponse.json({ error: 'Please select or enter your country.' }, { status: 400 });
  }
  if (!category) {
    return NextResponse.json({ error: 'Please select a consultation category.' }, { status: 400 });
  }
  if (concerns.length < 10) {
    return NextResponse.json(
      { error: 'Please describe your concerns and circumstances (at least 10 characters).' },
      { status: 400 },
    );
  }
  if (!body.termsAccepted) {
    return NextResponse.json(
      { error: 'Please accept the consultation terms and privacy policy to continue.' },
      { status: 400 },
    );
  }

  try {
    const settings = await getConsultationSettings();
    const amount = currency === 'INR' ? settings.feeInr : settings.feeUsd;
    const idempotencyKey =
      body.idempotencyKey?.trim() || `idem_${crypto.randomBytes(10).toString('hex')}`;

    const order = await createPaymentOrder({
      bookingRecordId: idempotencyKey,
      currency,
      amount,
    });

    const booking = await createPendingBooking({
      idempotencyKey,
      fullName,
      email,
      phone,
      countryCode,
      country,
      preferredLanguage: body.preferredLanguage?.trim() || 'English',
      category,
      concerns,
      questions: Array.isArray(body.questions) ? body.questions.slice(0, 30) : [],
      documentIds: Array.isArray(body.documentIds)
        ? body.documentIds.slice(0, settings.maxUploadsPerBooking)
        : [],
      currency,
      amount,
      gateway: order.gateway,
      gatewayOrderId: order.orderId,
    });

    return NextResponse.json(
      {
        bookingRecordId: booking.id,
        paymentOrder: order,
        amount,
        currency,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('Failed to initiate consultation booking:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to start consultation booking.' },
      { status: 500 },
    );
  }
}
