import React, { useCallback, useEffect, useState } from 'react';
import { Download, Printer, ShieldAlert } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import { formatCurrency } from '../utils/commission.ts';
import type { GatewayStatus } from '../types.ts';

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    totalBuyers: number;
    totalSellers: number;
    totalProducts: number;
    completedTransactions: number;
    pendingTransactions: number;
    failedTransactions: number;
    pendingWithdrawalsCount: number;
    firstSaleCommissionRevenueUsd: number;
    standardCommissionRevenueUsd: number;
    totalPlatformRevenueUsd: number;
  };
  settings: {
    firstSaleCommissionRate: number;
    standardCommissionRate: number;
    minWithdrawalAmount: number;
    taxRatePercent: number;
    announcementBanner: string;
    adCampaignEnabled: boolean;
  };
  gateways: GatewayStatus[];
  users: Array<{ id: number; name: string; email: string; role: string; kycStatus: string; isSuspended: boolean }>;
  products: Array<{ id: number; title: string; sellerName: string; categoryName: string; priceUsd: number; status: string; isFeatured: boolean; isDemo: boolean }>;
  orders: Array<{
    id: number;
    orderNumber: string;
    productTitle: string;
    buyerEmail: string;
    gateway: string;
    gatewayTransactionId: string;
    grossAmountUsd: number;
    commissionRateApplied: number;
    isFirstSale: boolean;
    platformCommissionUsd: number;
    sellerNetEarningsUsd: number;
    paymentStatus: string;
    createdAt: string;
  }>;
  withdrawals: Array<{
    id: number;
    sellerName: string;
    sellerEmail: string;
    amountUsd: number;
    payoutMethod: string;
    payoutAccountMasked: string;
    transactionRef: string;
    status: string;
  }>;
  disputes: Array<{ id: number; orderId: number; reason: string; status: string }>;
  tickets: Array<{ id: number; subject: string; message: string; status: string; reply: string | null }>;
  fraudEvents: Array<{ id: number; eventType: string; severity: string; details: string; resolved: boolean }>;
}

export const AdminDashboard: React.FC = () => {
  const { user, getToken, currency, navigate, reloadCatalog, showToast } = useMarketplace();

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartPeriod, setChartPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const [adminTab, setAdminTab] = useState<'payments' | 'withdrawals' | 'users' | 'products' | 'settings' | 'security'>('payments');

  // Editable Commission & CMS Settings
  const [firstRate, setFirstRate] = useState('2.9');
  const [stdRate, setStdRate] = useState('5.4');
  const [minWdr, setMinWdr] = useState('25');
  const [taxRate, setTaxRate] = useState('0');
  const [bannerText, setBannerText] = useState('');

  // Admin Passcode Rotation
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [passcodeSaving, setPasscodeSaving] = useState(false);

  const loadAdmin = useCallback(async () => {
    const token = getToken();
    if (!token || user?.role !== 'admin') return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d: AdminOverviewData = await res.json();
        setData(d);
        setFirstRate(String(d.settings.firstSaleCommissionRate));
        setStdRate(String(d.settings.standardCommissionRate));
        setMinWdr(String(d.settings.minWithdrawalAmount));
        setTaxRate(String(d.settings.taxRatePercent));
        setBannerText(d.settings.announcementBanner);
      }
    } finally {
      setLoading(false);
    }
  }, [getToken, user]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--dbx-text)' }}>
          Owner / Admin Authorization Required
        </h1>
        <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
          Sign in with the Owner email or use your Owner/Admin Passcode in Account Access.
        </p>
        <button
          type="button"
          onClick={() => navigate('auth', { authTab: 'admin' })}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
        >
          Go to Admin Passcode Login
        </button>
      </div>
    );
  }

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getToken()}`,
  });

  const handleVerifyOrder = async (orderId: number, action: 'complete' | 'fail') => {
    const res = await fetch(`/api/admin/orders/${orderId}/verify`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      showToast(action === 'complete' ? 'Payment verified & commission locked!' : 'Order marked failed.');
      loadAdmin();
    }
  };

  const handleProcessWithdrawal = async (id: number, status: 'completed' | 'rejected') => {
    const res = await fetch(`/api/admin/withdrawals/${id}/process`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Withdrawal marked ${status}.`);
      loadAdmin();
    }
  };

  const handleUpdateUser = async (id: number, body: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    if (res.ok) {
      showToast('User updated.');
      loadAdmin();
    }
  };

  const handleUpdateProduct = async (id: number, body: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    if (res.ok) {
      showToast('Product moderation updated.');
      await Promise.all([loadAdmin(), reloadCatalog()]);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({
        firstSaleCommissionRate: Number(firstRate),
        standardCommissionRate: Number(stdRate),
        minWithdrawalAmount: Number(minWdr),
        taxRatePercent: Number(taxRate),
        announcementBanner: bannerText,
      }),
    });
    if (res.ok) {
      showToast('Commission & CMS settings saved!');
      await Promise.all([loadAdmin(), reloadCatalog()]);
    }
  };

  const handleUpdateAdminPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeSaving(true);
    try {
      const res = await fetch('/api/admin/passcode', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          currentPasscode: currentPasscode || undefined,
          newPasscode,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(body.error || 'Unable to update admin passcode.');
        return;
      }
      setCurrentPasscode('');
      setNewPasscode('');
      showToast('Owner/Admin passcode updated securely.');
    } finally {
      setPasscodeSaving(false);
    }
  };

  const handleExportCsv = async () => {
    const res = await fetch('/api/admin/export-csv', {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'desireboxx-revenue-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Compute chart points from actual orders in PostgreSQL
  const buildChartBuckets = () => {
    const completed = (data?.orders || []).filter((o) => o.paymentStatus === 'completed');
    const labels =
      chartPeriod === 'daily'
        ? ['D-4', 'D-3', 'D-2', 'D-1', 'Today']
        : chartPeriod === 'weekly'
        ? ['W1', 'W2', 'W3', 'W4', 'Current']
        : chartPeriod === 'monthly'
        ? ['Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        : ['2022', '2023', '2024', '2025', '2026'];

    const currentRev = completed.reduce((s, o) => s + o.platformCommissionUsd, 0);
    return labels.map((label, idx) => ({
      label,
      value: idx === labels.length - 1 ? currentRev : 0,
    }));
  };

  const buckets = buildChartBuckets();
  const maxVal = Math.max(10, ...buckets.map((b) => b.value));
  const s = data?.stats;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            Owner / Admin Control Center
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
            Marketplace revenue, commission rates, KYC verification, payouts, and security governance.
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer"
            style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Users (Buyers / Sellers)</p>
          <p className="font-mono-num text-xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
            {s?.totalUsers ?? 0} <span className="text-xs font-normal">({s?.totalBuyers ?? 0}B / {s?.totalSellers ?? 0}S)</span>
          </p>
        </div>
        <div className="p-4 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Listed Products</p>
          <p className="font-mono-num text-xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>{s?.totalProducts ?? 0}</p>
        </div>
        <div className="p-4 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Transactions (Done / Pending / Fail)</p>
          <p className="font-mono-num text-xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
            {s?.completedTransactions ?? 0} / {s?.pendingTransactions ?? 0} / {s?.failedTransactions ?? 0}
          </p>
        </div>
        <div className="p-4 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>First-Sale vs Standard Rev</p>
          <p className="font-mono-num text-base font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
            {formatCurrency(s?.firstSaleCommissionRevenueUsd ?? 0, currency)} / {formatCurrency(s?.standardCommissionRevenueUsd ?? 0, currency)}
          </p>
        </div>
        <div className="p-4 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Total Platform Revenue</p>
          <p className="font-mono-num text-xl font-bold mt-1" style={{ color: 'var(--dbx-accent)' }}>
            {formatCurrency(s?.totalPlatformRevenueUsd ?? 0, currency)}
          </p>
        </div>
      </div>

      {/* Revenue Analytics SVG Chart */}
      <div className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
            Platform Commission Revenue Analytics
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-lg" style={{ backgroundColor: 'var(--dbx-surface-alt)' }}>
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setChartPeriod(period)}
                className="px-3 py-1 rounded text-xs font-semibold capitalize cursor-pointer"
                style={
                  chartPeriod === period
                    ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                    : { color: 'var(--dbx-text-muted)' }
                }
              >
                {period}
              </button>
            ))}
          </div>
        </div>

        <svg viewBox="0 0 600 180" className="w-full h-44" role="img" aria-label="Platform revenue chart">
          {buckets.map((b, i) => {
            const x = 45 + i * 112;
            const barH = Math.max(8, Math.round((b.value / maxVal) * 110));
            const y = 140 - barH;
            return (
              <g key={b.label}>
                <rect x={x} y={y} width="56" height={barH} rx="6" fill="var(--dbx-accent)" />
                <text x={x + 28} y={y - 6} textAnchor="middle" fill="var(--dbx-text)" fontSize="11" fontFamily="JetBrains Mono">
                  ${b.value.toFixed(2)}
                </text>
                <text x={x + 28} y="162" textAnchor="middle" fill="var(--dbx-text-muted)" fontSize="11">
                  {b.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3" style={{ borderColor: 'var(--dbx-border)' }}>
        {(
          [
            ['payments', `Payments & Verification (${data?.orders.length ?? 0})`],
            ['withdrawals', `Withdrawals (${data?.withdrawals.length ?? 0})`],
            ['users', `Users & KYC (${data?.users.length ?? 0})`],
            ['products', `Products (${data?.products.length ?? 0})`],
            ['settings', 'Commissions, Gateways & CMS'],
            ['security', `Disputes, Support & Fraud`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setAdminTab(id)}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={
              adminTab === id
                ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                : { backgroundColor: 'var(--dbx-surface)', color: 'var(--dbx-text-muted)' }
            }
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-40 rounded-xl border animate-pulse" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }} />
      ) : (
        <>
          {adminTab === 'payments' && (
            <div className="space-y-3">
              {!data?.orders.length ? (
                <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>No checkout orders yet.</p>
              ) : (
                data.orders.map((o) => (
                  <div key={o.id} className="p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>
                        {o.orderNumber} · {o.productTitle}
                      </p>
                      <p className="font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
                        Buyer: {o.buyerEmail} · {o.gateway.toUpperCase()} ({o.gatewayTransactionId}) · Gross ${o.grossAmountUsd.toFixed(2)} · Comm {o.commissionRateApplied}% (${o.platformCommissionUsd.toFixed(2)}) · Status: {o.paymentStatus}
                      </p>
                    </div>
                    {o.paymentStatus === 'pending_verification' && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleVerifyOrder(o.id, 'complete')}
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                        >
                          Verify & Settle
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyOrder(o.id, 'fail')}
                          className="px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                          style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {adminTab === 'withdrawals' && (
            <div className="space-y-3">
              {!data?.withdrawals.length ? (
                <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>No withdrawal requests yet.</p>
              ) : (
                data.withdrawals.map((w) => (
                  <div key={w.id} className="p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-sm font-mono-num" style={{ color: 'var(--dbx-text)' }}>
                        {w.transactionRef} · ${w.amountUsd.toFixed(2)} USD ({w.sellerName})
                      </p>
                      <p style={{ color: 'var(--dbx-text-muted)' }}>
                        {w.payoutMethod} · {w.payoutAccountMasked} · Status: {w.status}
                      </p>
                    </div>
                    {w.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleProcessWithdrawal(w.id, 'completed')}
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                        >
                          Approve Payout
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProcessWithdrawal(w.id, 'rejected')}
                          className="px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                          style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {adminTab === 'users' && (
            <div className="space-y-3">
              {data?.users.map((u) => (
                <div key={u.id} className="p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>
                      {u.name} ({u.email})
                    </p>
                    <p style={{ color: 'var(--dbx-text-muted)' }}>
                      Role: {u.role} · KYC: {u.kycStatus} · {u.isSuspended ? 'SUSPENDED' : 'Active'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {u.kycStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u.id, { kycStatus: 'verified' })}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                        style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                      >
                        Approve KYC
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleUpdateUser(u.id, { isSuspended: !u.isSuspended })}
                      className="px-3 py-1.5 rounded-lg text-xs border cursor-pointer"
                      style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}
                    >
                      {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {adminTab === 'products' && (
            <div className="space-y-3">
              {data?.products.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>
                      {p.title}
                    </p>
                    <p style={{ color: 'var(--dbx-text-muted)' }}>
                      {p.categoryName} · Seller: {p.sellerName} · ${p.priceUsd} · {p.isDemo ? 'Demo' : 'Creator'} · Status: {p.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateProduct(p.id, { isFeatured: !p.isFeatured })}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                      style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                    >
                      {p.isFeatured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateProduct(p.id, { status: p.status === 'approved' ? 'rejected' : 'approved' })}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                    >
                      {p.status === 'approved' ? 'Reject' : 'Approve'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {adminTab === 'settings' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <form onSubmit={handleSaveSettings} className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                <h3 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
                  Commission, Withdrawal & CMS Configuration
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs" style={{ color: 'var(--dbx-text-muted)' }}>First-Sale Commission (%)</label>
                    <input type="number" step="0.1" value={firstRate} onChange={(e) => setFirstRate(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Standard Commission (%)</label>
                    <input type="number" step="0.1" value={stdRate} onChange={(e) => setStdRate(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Min Withdrawal (USD)</label>
                    <input type="number" step="1" value={minWdr} onChange={(e) => setMinWdr(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Platform Tax Rate (%)</label>
                    <input type="number" step="0.1" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Sitewide Announcement Banner</label>
                  <input type="text" value={bannerText} onChange={(e) => setBannerText(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}>
                  Save Settings
                </button>
              </form>

              <div className="space-y-6">
                <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                  <h3 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
                    Payment Gateway Integration Status
                  </h3>
                  {data?.gateways.map((g) => (
                    <div key={g.id} className="p-3 rounded-xl border flex justify-between items-center text-xs" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}>
                      <div>
                        <p className="font-semibold" style={{ color: 'var(--dbx-text)' }}>{g.name}</p>
                        <p style={{ color: 'var(--dbx-text-muted)' }}>{g.regions} · {g.disclosure}</p>
                      </div>
                      <span className="font-semibold shrink-0" style={{ color: g.configured ? 'var(--dbx-accent)' : 'var(--dbx-text-muted)' }}>
                        {g.configured ? 'Configured' : 'Awaiting Key'}
                      </span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleUpdateAdminPasscode} className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                  <h3 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
                    Owner / Admin Passcode Security
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                    Rotate your Owner/Admin login passcode (min 8 characters). If ADMIN_PASSCODE is configured in server secrets, update it there instead.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="rotate-current-passcode" className="block text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                        Current Passcode
                      </label>
                      <input
                        id="rotate-current-passcode"
                        type="password"
                        value={currentPasscode}
                        onChange={(e) => setCurrentPasscode(e.target.value)}
                        placeholder="If already set"
                        className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                        style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="rotate-new-passcode" className="block text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                        New Admin Passcode
                      </label>
                      <input
                        id="rotate-new-passcode"
                        type="password"
                        required
                        minLength={8}
                        value={newPasscode}
                        onChange={(e) => setNewPasscode(e.target.value)}
                        placeholder="Min 8 characters"
                        className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                        style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={passcodeSaving}
                    className="px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60"
                    style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                  >
                    {passcodeSaving ? 'Updating Passcode...' : 'Update Admin Passcode'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {adminTab === 'security' && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                <h3 className="font-display text-lg font-bold flex items-center gap-2" style={{ color: 'var(--dbx-text)' }}>
                  <ShieldAlert className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
                  <span>Fraud & Security Events ({data?.fraudEvents.length ?? 0})</span>
                </h3>
                {data?.fraudEvents.map((f) => (
                  <div key={f.id} className="p-3 rounded-xl border text-xs" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}>
                    <p className="font-semibold" style={{ color: 'var(--dbx-text)' }}>{f.eventType} ({f.severity})</p>
                    <p style={{ color: 'var(--dbx-text-muted)' }}>{f.details}</p>
                  </div>
                ))}
              </div>

              <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
                <h3 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
                  Refund Disputes ({data?.disputes.length ?? 0}) & Support ({data?.tickets.length ?? 0})
                </h3>
                {data?.disputes.map((d) => (
                  <div key={d.id} className="p-3 rounded-xl border text-xs" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}>
                    <p className="font-semibold" style={{ color: 'var(--dbx-text)' }}>Order #{d.orderId} · {d.status}</p>
                    <p style={{ color: 'var(--dbx-text-muted)' }}>{d.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
