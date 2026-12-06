import React, { useEffect, useState } from 'react';
import { Trash2, X, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import { formatCurrency, GATEWAY_FEES, type GatewayId, type TransactionBreakdown } from '../utils/commission.ts';

interface PreviewItem {
  productId: number;
  title: string;
  breakdown: TransactionBreakdown;
}

export const CartCheckoutDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    removeFromCart,
    clearCart,
    currency,
    user,
    getToken,
    publicSettings,
    navigate,
    showToast,
  } = useMarketplace();

  const [gateway, setGateway] = useState<GatewayId>('upi');
  const [couponCode, setCouponCode] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [previewItems, setPreviewItems] = useState<PreviewItem[]>([]);
  const [validCoupon, setValidCoupon] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!cartOpen || cart.length === 0) {
      setPreviewItems([]);
      return;
    }
    let active = true;
    fetch('/api/checkout/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productIds: cart.map((c) => c.id),
        gateway,
        couponCode: couponCode.trim() || undefined,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setPreviewItems(data.items || []);
        setValidCoupon(data.validCouponCode || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cartOpen, cart, gateway, couponCode]);

  if (!cartOpen) return null;

  const totals = previewItems.reduce(
    (acc, item) => {
      acc.gross += item.breakdown.subtotalAfterDiscountsUsd;
      acc.tax += item.breakdown.taxAmountUsd;
      acc.total += item.breakdown.totalChargedToBuyerUsd;
      acc.gatewayFee += item.breakdown.gatewayFeeUsd;
      acc.commission += item.breakdown.platformCommissionUsd;
      acc.sellerNet += item.breakdown.sellerNetEarningsUsd;
      return acc;
    },
    { gross: 0, tax: 0, total: 0, gatewayFee: 0, commission: 0, sellerNet: 0 }
  );

  const selectedGwStatus = publicSettings?.gateways.find((g) => g.id === gateway);
  const requiresReference = gateway === 'upi' || gateway === 'bank_transfer';

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const token = getToken();
    if (!token || !user) {
      setCartOpen(false);
      navigate('auth');
      showToast('Please sign in or register before checking out.');
      return;
    }
    if (cart.length === 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productIds: cart.map((c) => c.id),
          gateway,
          currency,
          couponCode: couponCode.trim() || undefined,
          paymentReference: paymentReference.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Checkout could not be completed.');
        return;
      }

      clearCart();
      setPaymentReference('');
      setCartOpen(false);
      navigate('buyer_dashboard');
      showToast('Order created! Check Payment Verification status in your Buyer Dashboard.');
    } catch {
      setErrorMsg('Network error during checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
    >
      <div
        className="w-full max-w-lg h-full overflow-y-auto border-l p-6 flex flex-col justify-between gap-6"
        style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--dbx-border)' }}>
            <h2 className="font-display text-xl font-bold" style={{ color: 'var(--dbx-text)' }}>
              Cart & Transparent Checkout ({cart.length})
            </h2>
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              aria-label="Close cart drawer"
              className="p-2 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
                Your shopping cart is empty.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('home');
                }}
                className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
              >
                Browse Digital Assets
              </button>
            </div>
          ) : (
            <form onSubmit={handleCheckout} className="space-y-5">
              {/* Cart Items */}
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border flex items-center justify-between gap-3"
                    style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--dbx-text)' }}>
                        {item.title}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                        {item.sellerName} · {item.fileFormat}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--dbx-text)' }}>
                        {formatCurrency(
                          item.discountPercent > 0
                            ? item.priceUsd * (1 - item.discountPercent / 100)
                            : item.priceUsd,
                          currency
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.title} from cart`}
                        className="p-1.5 rounded hover:opacity-75 cursor-pointer"
                        style={{ color: 'var(--dbx-text-muted)' }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                  Seller Promotional Coupon Code (optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2 rounded-lg border text-sm bg-transparent"
                    style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                  />
                  {validCoupon && (
                    <span className="text-xs font-semibold" style={{ color: 'var(--dbx-accent)' }}>
                      Applied: {validCoupon}
                    </span>
                  )}
                </div>
              </div>

              {/* Payment Gateway Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                  Payment Gateway & Verification Rail
                </label>
                <select
                  aria-label="Select payment gateway"
                  value={gateway}
                  onChange={(e) => setGateway(e.target.value as GatewayId)}
                  className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent cursor-pointer"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                >
                  {(publicSettings?.gateways || Object.values(GATEWAY_FEES)).map((gw) => {
                    const statusObj = publicSettings?.gateways.find((s) => s.id === gw.id);
                    return (
                      <option key={gw.id} value={gw.id} className="bg-[#1f1f1f] text-white">
                        {gw.name} — {statusObj?.configured ? 'Ready' : 'Requires Server Key'}
                      </option>
                    );
                  })}
                </select>
                {selectedGwStatus && (
                  <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                    {selectedGwStatus.disclosure}
                    {!selectedGwStatus.configured && ' (Not configured in server secrets yet.)'}
                  </p>
                )}
              </div>

              {requiresReference && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                    {gateway === 'upi' ? 'UPI UTR / Transaction Reference ID' : 'Bank Wire / NEFT Reference ID'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. UTR429817462910"
                    className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent font-mono-num"
                    style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                  />
                  <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                    Order enters Payment Verification queue; downloads unlock immediately once verified.
                  </p>
                </div>
              )}

              {/* Transparent Transaction Breakdown */}
              <div
                className="p-4 rounded-xl border space-y-2 text-xs"
                style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}
              >
                <div className="flex items-center gap-1.5 font-semibold text-sm pb-1" style={{ color: 'var(--dbx-text)' }}>
                  <ShieldCheck className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
                  <span>Transparent Transaction Breakdown</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--dbx-text-muted)' }}>Subtotal (after discounts)</span>
                  <span className="font-mono-num" style={{ color: 'var(--dbx-text)' }}>
                    {formatCurrency(totals.gross, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--dbx-text-muted)' }}>
                    Applicable Taxes ({publicSettings?.taxRatePercent ?? 0}%)
                  </span>
                  <span className="font-mono-num" style={{ color: 'var(--dbx-text)' }}>
                    {formatCurrency(totals.tax, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--dbx-text-muted)' }}>Disclosed Payment Gateway Fee</span>
                  <span className="font-mono-num" style={{ color: 'var(--dbx-text)' }}>
                    {formatCurrency(totals.gatewayFee, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--dbx-text-muted)' }}>
                    DesireBoxx Platform Commission (
                    {previewItems[0]?.breakdown.isFirstSale ? '2.9% First Sale' : `${publicSettings?.standardCommissionRate ?? 5.4}% Standard`}
                    )
                  </span>
                  <span className="font-mono-num" style={{ color: 'var(--dbx-text)' }}>
                    {formatCurrency(totals.commission, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--dbx-text-muted)' }}>Creator Net Payout</span>
                  <span className="font-mono-num" style={{ color: 'var(--dbx-accent)' }}>
                    {formatCurrency(totals.sellerNet, currency)}
                  </span>
                </div>
                <div className="pt-2 border-t flex justify-between text-sm font-bold" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}>
                  <span>Total Buyer Charge</span>
                  <span className="font-mono-num">{formatCurrency(totals.total, currency)}</span>
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs p-3 rounded-lg border border-red-500/40 text-red-400">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-lg text-sm font-semibold cursor-pointer transition-transform active:scale-[0.99]"
                style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
              >
                {submitting ? 'Submitting Order...' : `Submit Order (${formatCurrency(totals.total, currency)})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
