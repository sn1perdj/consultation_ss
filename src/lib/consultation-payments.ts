import crypto from 'node:crypto';
import type { ConsultationCurrency, PaymentGateway } from '@/lib/consultation-types';

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim(),
  );
}

export function isPayPalConfigured(): boolean {
  return Boolean(
    process.env.PAYPAL_CLIENT_ID?.trim() &&
      process.env.PAYPAL_CLIENT_SECRET?.trim(),
  );
}

export interface CreatedPaymentOrder {
  gateway: PaymentGateway;
  orderId: string;
  currency: ConsultationCurrency;
  amount: number;
  mode: 'live' | 'test_unconfigured';
  publicKey?: string;
}

export async function createPaymentOrder(params: {
  bookingRecordId: string;
  currency: ConsultationCurrency;
  amount: number;
}): Promise<CreatedPaymentOrder> {
  const gateway: PaymentGateway = params.currency === 'INR' ? 'razorpay' : 'paypal';

  if (gateway === 'razorpay' && isRazorpayConfigured()) {
    const keyId = process.env.RAZORPAY_KEY_ID!.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(params.amount * 100), // paise
        currency: 'INR',
        receipt: params.bookingRecordId.slice(0, 40),
        notes: { bookingRecordId: params.bookingRecordId },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Razorpay order creation failed: ${errText}`);
    }

    const order = (await res.json()) as { id: string };
    return {
      gateway: 'razorpay',
      orderId: order.id,
      currency: 'INR',
      amount: params.amount,
      mode: 'live',
      publicKey: keyId,
    };
  }

  if (gateway === 'paypal' && isPayPalConfigured()) {
    const baseUrl =
      process.env.PAYPAL_API_BASE?.trim() || 'https://api-m.sandbox.paypal.com';
    const auth = Buffer.from(
      `${process.env.PAYPAL_CLIENT_ID!.trim()}:${process.env.PAYPAL_CLIENT_SECRET!.trim()}`,
    ).toString('base64');

    const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!tokenRes.ok) {
      throw new Error('Unable to authenticate with PayPal.');
    }
    const tokenJson = (await tokenRes.json()) as { access_token: string };

    const orderRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: params.bookingRecordId,
            amount: {
              currency_code: 'USD',
              value: params.amount.toFixed(2),
            },
          },
        ],
      }),
    });

    if (!orderRes.ok) {
      const errText = await orderRes.text();
      throw new Error(`PayPal order creation failed: ${errText}`);
    }
    const order = (await orderRes.json()) as { id: string };
    return {
      gateway: 'paypal',
      orderId: order.id,
      currency: 'USD',
      amount: params.amount,
      mode: 'live',
    };
  }

  // Fallback order ID when gateway credentials aren't configured yet
  return {
    gateway,
    orderId: `ord_${gateway}_${crypto.randomBytes(6).toString('hex')}`,
    currency: params.currency,
    amount: params.amount,
    mode: 'test_unconfigured',
  };
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  const sigBuf = Buffer.from(params.signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
