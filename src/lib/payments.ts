import crypto from 'node:crypto';
import type { GatewayId } from '../utils/commission.ts';

export interface GatewayConfigStatus {
  id: GatewayId;
  name: string;
  regions: string;
  mode: 'live_api' | 'manual_verification';
  configured: boolean;
  publicKey?: string;
  disclosure: string;
}

export function getGatewayStatuses(): GatewayConfigStatus[] {
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const paypalConfigured = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  const payuConfigured = Boolean(process.env.PAYU_MERCHANT_KEY && process.env.PAYU_MERCHANT_SALT);

  return [
    {
      id: 'stripe',
      name: 'Stripe Global Cards',
      regions: 'US, EU, UK, SG, Global',
      mode: 'live_api',
      configured: stripeConfigured,
      disclosure: '2.9% + $0.30 USD standard card processing fee',
    },
    {
      id: 'razorpay',
      name: 'Razorpay India',
      regions: 'India (INR Cards, NetBanking, Wallets)',
      mode: 'live_api',
      configured: razorpayConfigured,
      publicKey: razorpayConfigured ? process.env.RAZORPAY_KEY_ID : undefined,
      disclosure: '2.0% domestic Indian payment processing fee',
    },
    {
      id: 'paypal',
      name: 'PayPal International',
      regions: '200+ Countries',
      mode: 'live_api',
      configured: paypalConfigured,
      publicKey: paypalConfigured ? process.env.PAYPAL_CLIENT_ID : undefined,
      disclosure: '3.49% + $0.49 USD international commercial transaction fee',
    },
    {
      id: 'payu',
      name: 'PayU Regional',
      regions: 'India, LATAM, EMEA',
      mode: 'live_api',
      configured: payuConfigured,
      publicKey: payuConfigured ? process.env.PAYU_MERCHANT_KEY : undefined,
      disclosure: '2.2% regional gateway processing fee',
    },
    {
      id: 'upi',
      name: 'UPI Direct (India)',
      regions: 'India (NPCI UPI Reference Verification)',
      mode: 'manual_verification',
      configured: true,
      disclosure: '0% NPCI UPI merchant fee; verified against submitted UTR reference',
    },
    {
      id: 'bank_transfer',
      name: 'SWIFT / SEPA / NEFT Bank Transfer',
      regions: 'Global Wire & Local Clearing',
      mode: 'manual_verification',
      configured: true,
      disclosure: '0.5% settlement clearing fee; verified against bank transfer reference',
    },
  ];
}

export async function createStripePaymentIntent(amountUsd: number, orderNumber: string) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('Stripe secret key is not configured on the server.');
  }
  const params = new URLSearchParams();
  params.set('amount', String(Math.round(amountUsd * 100)));
  params.set('currency', 'usd');
  params.set('metadata[orderNumber]', orderNumber);

  const resp = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });
  const data = (await resp.json()) as { id?: string; client_secret?: string; error?: { message?: string } };
  if (!resp.ok || !data.id) {
    throw new Error(data.error?.message || 'Stripe PaymentIntent creation failed.');
  }
  return { intentId: data.id, clientSecret: data.client_secret };
}

export async function verifyStripePaymentIntent(paymentIntentId: string): Promise<{ verified: boolean; status: string }> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('Stripe secret key is not configured on the server.');
  }
  const resp = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(paymentIntentId)}`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  const data = (await resp.json()) as { status?: string };
  if (!resp.ok) {
    return { verified: false, status: 'api_error' };
  }
  return { verified: data.status === 'succeeded', status: data.status || 'unknown' };
}

export async function createRazorpayOrder(amountUsd: number, orderNumber: string) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials are not configured on the server.');
  }
  const amountPaise = Math.round(amountUsd * 84.5 * 100);
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const resp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: orderNumber,
    }),
  });
  const data = (await resp.json()) as { id?: string; error?: { description?: string } };
  if (!resp.ok || !data.id) {
    throw new Error(data.error?.description || 'Razorpay order creation failed.');
  }
  return { razorpayOrderId: data.id, amountPaise, keyId };
}

export function verifyRazorpaySignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(params.razorpaySignature, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function verifyPayPalOrder(paypalOrderId: string): Promise<{ verified: boolean; status: string }> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !secret) {
    throw new Error('PayPal credentials are not configured on the server.');
  }
  const baseUrl =
    process.env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  const auth = Buffer.from(`${clientId}:${secret}`).toString('base64');
  const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error('Failed to authenticate with PayPal API.');
  }
  const orderRes = await fetch(`${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const orderData = (await orderRes.json()) as { status?: string };
  return {
    verified: orderData.status === 'COMPLETED' || orderData.status === 'APPROVED',
    status: orderData.status || 'unknown',
  };
}

export function verifyPayUHash(params: {
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  status: string;
  receivedHash: string;
}): boolean {
  const key = process.env.PAYU_MERCHANT_KEY;
  const salt = process.env.PAYU_MERCHANT_SALT;
  if (!key || !salt) return false;
  const hashString = `${salt}|${params.status}|||||||||||${params.email}|${params.firstname}|${params.productinfo}|${params.amount}|${params.txnid}|${key}`;
  const expected = crypto.createHash('sha512').update(hashString).digest('hex');
  return expected === params.receivedHash;
}
