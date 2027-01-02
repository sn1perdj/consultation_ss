import { NextResponse } from 'next/server';
import { verifyRazorpayWebhookSignature } from '@/lib/consultation-payments';
import {
  confirmBookingPayment,
  markBookingPaymentFailed,
} from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature');

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: { id?: string; order_id?: string; status?: string };
      };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const payment = payload.payload?.payment?.entity;
  if (payload.event === 'payment.captured' && payment?.order_id && payment?.id) {
    await confirmBookingPayment({
      gatewayOrderId: payment.order_id,
      gatewayPaymentId: payment.id,
    });
  } else if (payload.event === 'payment.failed' && payment?.order_id) {
    await markBookingPaymentFailed({
      gatewayOrderId: payment.order_id,
      status: 'failed',
      reason: 'Razorpay webhook reported payment failure.',
    });
  }

  return NextResponse.json({ ok: true });
}
