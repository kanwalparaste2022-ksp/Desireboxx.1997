import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileText, Heart, LifeBuoy, ShieldCheck, Star } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import type { OrderRecord } from '../types.ts';
import { formatCurrency } from '../utils/commission.ts';

interface BuyerOverviewData {
  orders: OrderRecord[];
  wishlist: Array<{
    wishlistId: number;
    productId: number;
    title: string;
    slug: string;
    summary: string;
    priceUsd: number;
    discountPercent: number;
    imageUrl: string;
    categoryName: string;
  }>;
  disputes: Array<{ id: number; orderId: number; reason: string; status: string; createdAt: string }>;
  tickets: Array<{ id: number; subject: string; message: string; status: string; reply: string | null }>;
  notifications: Array<{ id: number; title: string; body: string; isRead: boolean; createdAt: string }>;
}

export const BuyerDashboard: React.FC = () => {
  const { user, getToken, currency, navigate, refreshProfile, showToast, products } = useMarketplace();

  const [data, setData] = useState<BuyerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist' | 'profile' | 'support'>('orders');

  const [verifyCode, setVerifyCode] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [reviewOrderId, setReviewOrderId] = useState<number | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [disputeOrderId, setDisputeOrderId] = useState<number | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [twoFaPreview, setTwoFaPreview] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/buyer/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--dbx-text)' }}>
          Sign in to open your Buyer Dashboard
        </h1>
        <button
          type="button"
          onClick={() => navigate('auth')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  const handleDownload = async (order: OrderRecord) => {
    const token = getToken();
    if (!token) return;
    const res = await fetch(`/api/orders/${order.id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const err = await res.json();
      showToast(err.error || 'Download blocked.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.productSlug}-v${order.productVersion}-licensed.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded licensed package for ${order.productTitle}.`);
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    const res = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code: verifyCode }),
    });
    const payload = await res.json();
    if (!res.ok) {
      showToast(payload.error || 'Verification failed.');
      return;
    }
    await refreshProfile();
    showToast('Email verified!');
  };

  const handleToggle2FA = async () => {
    const token = getToken();
    if (!token) return;
    const res = await fetch('/api/auth/2fa/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ enable: !user.twoFactorEnabled }),
    });
    const payload = await res.json();
    if (res.ok) {
      setTwoFaPreview(payload.twoFactorPreviewCode || null);
      await refreshProfile();
      showToast(payload.user.twoFactorEnabled ? '2FA Enabled.' : '2FA Disabled.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrderId) return;
    const token = getToken();
    if (!token) return;
    const res = await fetch(`/api/orders/${reviewOrderId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Could not submit review.');
      return;
    }
    setReviewOrderId(null);
    setReviewComment('');
    showToast('Verified review published!');
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeOrderId) return;
    const token = getToken();
    if (!token) return;
    const res = await fetch(`/api/orders/${disputeOrderId}/dispute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reason: disputeReason }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Could not submit refund request.');
      return;
    }
    setDisputeOrderId(null);
    setDisputeReason('');
    loadOverview();
    showToast('Refund/dispute ticket submitted for admin review.');
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    const res = await fetch('/api/support/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ roleContext: 'buyer', subject: ticketSubject, message: ticketMessage }),
    });
    if (res.ok) {
      setTicketSubject('');
      setTicketMessage('');
      loadOverview();
      showToast('Support ticket submitted.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            Buyer Dashboard — {user.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
            Referral Code: <span className="font-mono-num">{user.referralCode}</span> · Referral Credits:{' '}
            <span className="font-mono-num">{formatCurrency(user.referralCreditsUsd, currency)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('seller_dashboard')}
            className="px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer"
            style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
          >
            {user.role === 'buyer' ? 'Become a Seller (2.9% First Sale)' : 'Switch to Seller Dashboard'}
          </button>
        </div>
      </div>

      {/* Email Verification Prompt */}
      {!user.emailVerified && (
        <form
          onSubmit={handleVerifyEmail}
          className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-accent)' }}
        >
          <span className="text-xs" style={{ color: 'var(--dbx-text)' }}>
            Verify your email address using the 6-digit code shown at registration.
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              required
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              placeholder="6-digit code"
              className="px-3 py-1.5 rounded-lg border text-xs bg-transparent font-mono-num"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              Verify Email
            </button>
          </div>
        </form>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3" style={{ borderColor: 'var(--dbx-border)' }}>
        {(
          [
            ['orders', `Orders & Downloads (${data?.orders.length ?? 0})`],
            ['wishlist', `Wishlist (${data?.wishlist.length ?? 0})`],
            ['profile', 'Profile & Security'],
            ['support', `Support & Alerts (${data?.notifications.length ?? 0})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={
              activeTab === id
                ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                : { backgroundColor: 'var(--dbx-surface)', color: 'var(--dbx-text-muted)' }
            }
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 rounded-xl border animate-pulse" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }} />
      ) : (
        <>
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {!data || data.orders.length === 0 ? (
                <div className="p-10 rounded-xl border text-center space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                  <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
                    You have not placed any orders yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                  >
                    Explore Marketplace
                  </button>
                </div>
              ) : (
                data.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-5 rounded-xl border space-y-4"
                    style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                          <span className="font-mono-num font-semibold" style={{ color: 'var(--dbx-text)' }}>
                            {ord.orderNumber}
                          </span>
                          <span>·</span>
                          <span>Gateway: {ord.gateway.toUpperCase()} ({ord.gatewayTransactionId})</span>
                          <span>·</span>
                          <span style={{ color: ord.paymentStatus === 'completed' ? 'var(--dbx-accent)' : 'var(--dbx-text-muted)' }}>
                            Status: {ord.paymentStatus.replace('_', ' ')}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-semibold" style={{ color: 'var(--dbx-text)' }}>
                          {ord.productTitle}
                        </h3>
                        <p className="text-xs font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
                          License: {ord.licenseKey} · Gross: {formatCurrency(ord.grossAmountUsd, currency)} · Commission ({ord.commissionRateApplied}%): {formatCurrency(ord.platformCommissionUsd, currency)} · Gateway Fee: {formatCurrency(ord.gatewayFeeUsd, currency)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {ord.paymentStatus === 'completed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDownload(ord)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download Asset</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewOrderId(ord.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>Review</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(ord)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                          style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Invoice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDisputeOrderId(ord.id)}
                          className="px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                          style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}
                        >
                          Refund Request
                        </button>
                      </div>
                    </div>

                    {reviewOrderId === ord.id && (
                      <form onSubmit={handleSubmitReview} className="pt-3 border-t flex flex-wrap items-center gap-3" style={{ borderColor: 'var(--dbx-border)' }}>
                        <select
                          value={reviewRating}
                          onChange={(e) => setReviewRating(Number(e.target.value))}
                          className="px-2.5 py-2 rounded-lg border text-xs bg-transparent"
                          style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n} className="bg-[#1f1f1f] text-white">{n} Stars</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          required
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share your verified buyer feedback..."
                          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border text-xs bg-transparent"
                          style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                        >
                          Post Review
                        </button>
                      </form>
                    )}

                    {disputeOrderId === ord.id && (
                      <form onSubmit={handleSubmitDispute} className="pt-3 border-t flex flex-wrap items-center gap-3" style={{ borderColor: 'var(--dbx-border)' }}>
                        <input
                          type="text"
                          required
                          minLength={8}
                          value={disputeReason}
                          onChange={(e) => setDisputeReason(e.target.value)}
                          placeholder="Describe why you are requesting a refund..."
                          className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border text-xs bg-transparent"
                          style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                        >
                          Submit Refund Request
                        </button>
                      </form>
                    )}
                  </div>
                ))
              )}

              {/* Recommended Products */}
              <div className="pt-6 space-y-3">
                <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
                  Recommended Digital Assets
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  {products.slice(0, 3).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate('product_detail', { productSlug: p.slug })}
                      className="text-left p-4 rounded-xl border cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
                    >
                      <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>{p.categoryName}</p>
                      <p className="font-semibold text-sm mt-1 truncate" style={{ color: 'var(--dbx-text)' }}>{p.title}</p>
                      <p className="font-mono-num text-sm font-bold mt-1" style={{ color: 'var(--dbx-accent)' }}>
                        {formatCurrency(p.priceUsd, currency)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data?.wishlist.length ? (
                data.wishlist.map((w) => (
                  <button
                    key={w.wishlistId}
                    type="button"
                    onClick={() => navigate('product_detail', { productSlug: w.slug })}
                    className="text-left p-4 rounded-xl border cursor-pointer"
                    style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
                  >
                    <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>{w.categoryName}</p>
                    <p className="font-semibold text-base mt-1" style={{ color: 'var(--dbx-text)' }}>{w.title}</p>
                    <p className="font-mono-num text-sm font-bold mt-2" style={{ color: 'var(--dbx-accent)' }}>
                      {formatCurrency(w.priceUsd, currency)}
                    </p>
                  </button>
                ))
              ) : (
                <div className="col-span-full p-8 rounded-xl border text-center" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                  <Heart className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--dbx-text-muted)' }} />
                  <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>No saved wishlist items yet.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
                  Account & Security
                </h2>
                <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                  Email: {user.email} ({user.emailVerified ? 'Verified' : 'Unverified'})
                </p>
                <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                  Country: {user.country} · Plan: {user.subscriptionPlan}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleToggle2FA}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{user.twoFactorEnabled ? 'Disable 2FA' : 'Enable Two-Factor Authentication'}</span>
                  </button>
                  {twoFaPreview && (
                    <p className="text-xs font-mono-num mt-2" style={{ color: 'var(--dbx-accent)' }}>
                      Active 2FA Code Preview: {twoFaPreview}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="grid md:grid-cols-2 gap-6">
              <form onSubmit={handleCreateTicket} className="p-6 rounded-xl border space-y-4" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                <h2 className="font-display text-lg font-bold flex items-center gap-2" style={{ color: 'var(--dbx-text)' }}>
                  <LifeBuoy className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
                  <span>Contact Buyer Support</span>
                </h2>
                <input
                  type="text"
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
                <textarea
                  required
                  rows={3}
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  placeholder="Describe your issue..."
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                >
                  Submit Ticket
                </button>
              </form>

              <div className="p-6 rounded-xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
                  Notifications
                </h2>
                {data?.notifications.map((n) => (
                  <div key={n.id} className="p-3 rounded-lg border text-xs" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}>
                    <p className="font-semibold" style={{ color: 'var(--dbx-text)' }}>{n.title}</p>
                    <p className="mt-0.5" style={{ color: 'var(--dbx-text-muted)' }}>{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Printable Invoice & Receipt Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="max-w-lg w-full rounded-2xl border p-6 space-y-4 bg-white text-[#151515]">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 className="font-display text-xl font-bold">DESIREBOXX TAX INVOICE & RECEIPT</h3>
                <p className="text-xs text-slate-500">Order {invoiceOrder.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="text-xs font-semibold px-2.5 py-1 rounded border cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              <p><strong>Buyer:</strong> {user.name} ({user.email})</p>
              <p><strong>Asset:</strong> {invoiceOrder.productTitle} (v{invoiceOrder.productVersion})</p>
              <p><strong>Seller:</strong> {invoiceOrder.sellerName}</p>
              <p><strong>Gateway:</strong> {invoiceOrder.gateway.toUpperCase()} · Ref: {invoiceOrder.gatewayTransactionId}</p>
              <p><strong>License Key:</strong> {invoiceOrder.licenseKey}</p>
              <p><strong>Watermark ID:</strong> {invoiceOrder.watermarkId}</p>
            </div>
            <div className="border-t pt-3 space-y-1 text-xs font-mono-num">
              <div className="flex justify-between"><span>Gross Subtotal</span><span>${invoiceOrder.grossAmountUsd.toFixed(2)} USD</span></div>
              <div className="flex justify-between"><span>Taxes</span><span>${invoiceOrder.taxAmountUsd.toFixed(2)} USD</span></div>
              <div className="flex justify-between"><span>Payment Gateway Fee</span><span>${invoiceOrder.gatewayFeeUsd.toFixed(2)} USD</span></div>
              <div className="flex justify-between"><span>DesireBoxx Commission ({invoiceOrder.commissionRateApplied}%)</span><span>${invoiceOrder.platformCommissionUsd.toFixed(2)} USD</span></div>
              <div className="flex justify-between font-bold pt-1 border-t"><span>Seller Net Earnings</span><span>${invoiceOrder.sellerNetEarningsUsd.toFixed(2)} USD</span></div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#151515] text-white cursor-pointer"
              >
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
