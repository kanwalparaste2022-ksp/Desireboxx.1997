import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTransactionBreakdown,
  formatCurrency,
  validateWithdrawalRequest,
} from './commission';

test('applies 2.9% commission on seller first eligible successful sale', () => {
  const breakdown = calculateTransactionBreakdown({
    priceUsd: 100,
    priorCompletedSalesCount: 0,
    gateway: 'stripe',
  });
  assert.equal(breakdown.isFirstSale, true);
  assert.equal(breakdown.commissionRateApplied, 2.9);
  assert.equal(breakdown.platformCommissionUsd, 2.9);
  assert.equal(breakdown.gatewayFeeUsd, 3.2);
  assert.equal(breakdown.sellerNetEarningsUsd, 93.9);
  assert.equal(breakdown.commissionDeducted, true);
});

test('applies 5.4% standard commission on subsequent sales', () => {
  const breakdown = calculateTransactionBreakdown({
    priceUsd: 100,
    priorCompletedSalesCount: 1,
    gateway: 'razorpay',
  });
  assert.equal(breakdown.isFirstSale, false);
  assert.equal(breakdown.commissionRateApplied, 5.4);
  assert.equal(breakdown.platformCommissionUsd, 5.4);
  assert.equal(breakdown.gatewayFeeUsd, 2.0);
  assert.equal(breakdown.sellerNetEarningsUsd, 92.6);
});

test('supports admin-editable commission rates, discounts, coupons, and taxes', () => {
  const breakdown = calculateTransactionBreakdown({
    priceUsd: 200,
    discountPercent: 25,
    couponDiscountPercent: 10,
    priorCompletedSalesCount: 3,
    firstSaleRate: 2.5,
    standardRate: 4.5,
    gateway: 'upi',
    taxRatePercent: 18,
  });
  // 200 - 25% = 150; 150 - 10% = 135; tax 18% of 135 = 24.30; commission 4.5% of 135 = 6.08
  assert.equal(breakdown.productDiscountUsd, 50);
  assert.equal(breakdown.couponDiscountUsd, 15);
  assert.equal(breakdown.subtotalAfterDiscountsUsd, 135);
  assert.equal(breakdown.taxAmountUsd, 24.3);
  assert.equal(breakdown.totalChargedToBuyerUsd, 159.3);
  assert.equal(breakdown.gatewayFeeUsd, 0);
  assert.equal(breakdown.platformCommissionUsd, 6.08);
  assert.equal(breakdown.sellerNetEarningsUsd, 128.92);
});

test('prevents duplicate commission deduction on already-deducted orders', () => {
  assert.throws(() => {
    calculateTransactionBreakdown({
      priceUsd: 50,
      priorCompletedSalesCount: 0,
      gateway: 'stripe',
      commissionAlreadyDeducted: true,
    });
  }, /Duplicate commission deduction prevented/);
});

test('validates seller withdrawal eligibility against balance, minimum, and KYC', () => {
  const rejectedKyc = validateWithdrawalRequest({
    requestedAmountUsd: 50,
    availableBalanceUsd: 100,
    minWithdrawalAmountUsd: 25,
    kycStatus: 'pending',
  });
  assert.equal(rejectedKyc.valid, false);

  const belowMin = validateWithdrawalRequest({
    requestedAmountUsd: 10,
    availableBalanceUsd: 100,
    minWithdrawalAmountUsd: 25,
    kycStatus: 'verified',
  });
  assert.equal(belowMin.valid, false);

  const valid = validateWithdrawalRequest({
    requestedAmountUsd: 75,
    availableBalanceUsd: 100,
    minWithdrawalAmountUsd: 25,
    kycStatus: 'verified',
  });
  assert.equal(valid.valid, true);
});

test('formats multi-currency amounts accurately', () => {
  assert.equal(formatCurrency(10, 'USD'), '$10.00');
  assert.equal(formatCurrency(10, 'INR'), '₹845.00');
  assert.equal(formatCurrency(10, 'JPY'), '¥1,520');
});
