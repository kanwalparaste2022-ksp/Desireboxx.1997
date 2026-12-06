export type GatewayId =
  | 'stripe'
  | 'razorpay'
  | 'paypal'
  | 'payu'
  | 'upi'
  | 'bank_transfer';

export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP' | 'AED' | 'SGD' | 'JPY';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  rateFromUsd: number;
  label: string;
}

export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: 'USD', symbol: '$', rateFromUsd: 1.0, label: 'US Dollar' },
  INR: { code: 'INR', symbol: '₹', rateFromUsd: 84.5, label: 'Indian Rupee' },
  EUR: { code: 'EUR', symbol: '€', rateFromUsd: 0.92, label: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', rateFromUsd: 0.79, label: 'British Pound' },
  AED: { code: 'AED', symbol: 'د.إ', rateFromUsd: 3.67, label: 'UAE Dirham' },
  SGD: { code: 'SGD', symbol: 'S$', rateFromUsd: 1.34, label: 'Singapore Dollar' },
  JPY: { code: 'JPY', symbol: '¥', rateFromUsd: 152.0, label: 'Japanese Yen' },
};

export interface GatewayFeeSchedule {
  id: GatewayId;
  name: string;
  regions: string;
  percentFee: number;
  fixedFeeUsd: number;
  disclosure: string;
}

export const GATEWAY_FEES: Record<GatewayId, GatewayFeeSchedule> = {
  stripe: {
    id: 'stripe',
    name: 'Stripe Global Cards',
    regions: 'US, EU, UK, SG, Global',
    percentFee: 2.9,
    fixedFeeUsd: 0.3,
    disclosure: '2.9% + $0.30 USD standard card processing fee',
  },
  razorpay: {
    id: 'razorpay',
    name: 'Razorpay India',
    regions: 'India (INR Cards, NetBanking, Wallets)',
    percentFee: 2.0,
    fixedFeeUsd: 0.0,
    disclosure: '2.0% domestic Indian payment processing fee (excl. GST on gateway fee)',
  },
  paypal: {
    id: 'paypal',
    name: 'PayPal International',
    regions: '200+ Countries',
    percentFee: 3.49,
    fixedFeeUsd: 0.49,
    disclosure: '3.49% + $0.49 USD international commercial transaction fee',
  },
  payu: {
    id: 'payu',
    name: 'PayU Regional',
    regions: 'India, LATAM, EMEA',
    percentFee: 2.2,
    fixedFeeUsd: 0.0,
    disclosure: '2.2% regional gateway processing fee',
  },
  upi: {
    id: 'upi',
    name: 'UPI Direct (India)',
    regions: 'India (NPCI UPI)',
    percentFee: 0.0,
    fixedFeeUsd: 0.0,
    disclosure: '0% NPCI UPI merchant processing fee (verified via bank reference)',
  },
  bank_transfer: {
    id: 'bank_transfer',
    name: 'SWIFT / SEPA / NEFT Bank Transfer',
    regions: 'Global Wire & Local Clearing',
    percentFee: 0.5,
    fixedFeeUsd: 0.0,
    disclosure: '0.5% settlement clearing fee (verified against bank reference)',
  },
};

export interface CommissionInput {
  priceUsd: number;
  discountPercent?: number;
  couponDiscountPercent?: number;
  priorCompletedSalesCount: number;
  firstSaleRate?: number; // default 2.9%
  standardRate?: number; // default 5.4%
  gateway: GatewayId;
  taxRatePercent?: number;
  commissionAlreadyDeducted?: boolean;
}

export interface TransactionBreakdown {
  basePriceUsd: number;
  productDiscountUsd: number;
  couponDiscountUsd: number;
  subtotalAfterDiscountsUsd: number;
  taxRatePercent: number;
  taxAmountUsd: number;
  totalChargedToBuyerUsd: number;
  gatewayId: GatewayId;
  gatewayFeeUsd: number;
  isFirstSale: boolean;
  commissionRateApplied: number;
  platformCommissionUsd: number;
  sellerNetEarningsUsd: number;
  commissionDeducted: boolean;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateTransactionBreakdown(input: CommissionInput): TransactionBreakdown {
  if (input.priceUsd < 0) {
    throw new Error('Product price cannot be negative.');
  }
  if (input.commissionAlreadyDeducted) {
    throw new Error('Duplicate commission deduction prevented: commission already deducted for this order.');
  }

  const firstSaleRate = input.firstSaleRate ?? 2.9;
  const standardRate = input.standardRate ?? 5.4;
  const taxRatePercent = Math.max(0, input.taxRatePercent ?? 0);

  const productDiscountPct = Math.min(90, Math.max(0, input.discountPercent ?? 0));
  const couponDiscountPct = Math.min(90, Math.max(0, input.couponDiscountPercent ?? 0));

  const basePriceUsd = round2(input.priceUsd);
  const productDiscountUsd = round2(basePriceUsd * (productDiscountPct / 100));
  const afterProductDiscount = Math.max(0, round2(basePriceUsd - productDiscountUsd));
  const couponDiscountUsd = round2(afterProductDiscount * (couponDiscountPct / 100));
  const subtotalAfterDiscountsUsd = Math.max(0, round2(afterProductDiscount - couponDiscountUsd));

  const taxAmountUsd = round2(subtotalAfterDiscountsUsd * (taxRatePercent / 100));
  const totalChargedToBuyerUsd = round2(subtotalAfterDiscountsUsd + taxAmountUsd);

  const gatewaySchedule = GATEWAY_FEES[input.gateway] ?? GATEWAY_FEES.stripe;
  const gatewayFeeUsd =
    subtotalAfterDiscountsUsd <= 0
      ? 0
      : round2(totalChargedToBuyerUsd * (gatewaySchedule.percentFee / 100) + gatewaySchedule.fixedFeeUsd);

  const isFirstSale = input.priorCompletedSalesCount === 0;
  const commissionRateApplied = isFirstSale ? firstSaleRate : standardRate;
  const platformCommissionUsd = round2(subtotalAfterDiscountsUsd * (commissionRateApplied / 100));

  // Transparent seller net: subtotal minus DesireBoxx commission and disclosed gateway processing fee
  const sellerNetEarningsUsd = Math.max(
    0,
    round2(subtotalAfterDiscountsUsd - platformCommissionUsd - gatewayFeeUsd)
  );

  return {
    basePriceUsd,
    productDiscountUsd,
    couponDiscountUsd,
    subtotalAfterDiscountsUsd,
    taxRatePercent,
    taxAmountUsd,
    totalChargedToBuyerUsd,
    gatewayId: gatewaySchedule.id,
    gatewayFeeUsd,
    isFirstSale,
    commissionRateApplied,
    platformCommissionUsd,
    sellerNetEarningsUsd,
    commissionDeducted: true,
  };
}

export function formatCurrency(amountUsd: number, currency: CurrencyCode = 'USD'): string {
  const meta = SUPPORTED_CURRENCIES[currency] ?? SUPPORTED_CURRENCIES.USD;
  const converted = amountUsd * meta.rateFromUsd;
  const decimals = currency === 'JPY' ? 0 : 2;
  return `${meta.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function validateWithdrawalRequest(params: {
  requestedAmountUsd: number;
  availableBalanceUsd: number;
  minWithdrawalAmountUsd: number;
  kycStatus: string;
}): { valid: boolean; reason?: string } {
  const { requestedAmountUsd, availableBalanceUsd, minWithdrawalAmountUsd, kycStatus } = params;
  if (!Number.isFinite(requestedAmountUsd) || requestedAmountUsd <= 0) {
    return { valid: false, reason: 'Withdrawal amount must be greater than zero.' };
  }
  if (requestedAmountUsd < minWithdrawalAmountUsd) {
    return {
      valid: false,
      reason: `Minimum withdrawal amount is $${minWithdrawalAmountUsd.toFixed(2)} USD.`,
    };
  }
  if (requestedAmountUsd > availableBalanceUsd) {
    return {
      valid: false,
      reason: `Requested amount ($${requestedAmountUsd.toFixed(2)}) exceeds available balance ($${availableBalanceUsd.toFixed(2)}).`,
    };
  }
  if (kycStatus !== 'verified') {
    return {
      valid: false,
      reason: 'Seller KYC verification must be approved before requesting a payout.',
    };
  }
  return { valid: true };
}
