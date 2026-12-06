import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Edit3, PlusCircle, Ticket, Wallet } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import { formatCurrency } from '../utils/commission.ts';
import { GENERATED_ASSET_IMAGES } from '../utils/catalog.ts';

interface SellerOverviewData {
  metrics: {
    totalProducts: number;
    completedSalesCount: number;
    nextSaleCommissionRate: number;
    isEligibleForFirstSaleRate: boolean;
    totalGrossSalesUsd: number;
    totalCommissionPaidUsd: number;
    totalGatewayFeesUsd: number;
    totalNetEarningsUsd: number;
    availableBalanceUsd: number;
    pendingWithdrawalBalanceUsd: number;
    minWithdrawalAmount: number;
  };
  products: Array<{
    id: number;
    title: string;
    slug: string;
    summary: string;
    description: string;
    featuresJson: string;
    priceUsd: number;
    discountPercent: number;
    fileFormat: string;
    fileSize: string;
    compatibility: string;
    version: string;
    licenseType: string;
    imageUrl: string;
    categoryId: number;
    categoryName: string;
    status: string;
    salesCount: number;
    downloadCount: number;
  }>;
  orders: Array<{
    id: number;
    orderNumber: string;
    productTitle: string;
    gateway: string;
    grossAmountUsd: number;
    gatewayFeeUsd: number;
    commissionRateApplied: number;
    isFirstSale: boolean;
    platformCommissionUsd: number;
    sellerNetEarningsUsd: number;
    paymentStatus: string;
    createdAt: string;
  }>;
  withdrawals: Array<{
    id: number;
    amountUsd: number;
    payoutMethod: string;
    payoutAccountMasked: string;
    transactionRef: string;
    status: string;
    adminNotes: string | null;
    createdAt: string;
  }>;
  coupons: Array<{ id: number; code: string; discountPercent: number; usedCount: number; maxUses: number }>;
  reviews: Array<{ id: number; rating: number; comment: string; productTitle: string; buyerName: string }>;
}

export const SellerDashboard: React.FC = () => {
  const { user, getToken, categories, currency, navigate, refreshProfile, reloadCatalog, showToast } =
    useMarketplace();

  const [data, setData] = useState<SellerOverviewData | null>(null);
  const [loading, setLoading] = useState(false);

  // Become Seller Onboarding state
  const [bio, setBio] = useState('');
  const [country, setCountry] = useState(user?.country || 'India');
  const [payoutMethod, setPayoutMethod] = useState<'bank_transfer' | 'paypal' | 'razorpay_payout' | 'upi'>('bank_transfer');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [kycRef, setKycRef] = useState('');

  // Product Upload / Edit form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState('Source Code, Documentation, Commercial License');
  const [priceUsd, setPriceUsd] = useState('49');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [fileFormat, setFileFormat] = useState('ZIP Archive');
  const [fileSize, setFileSize] = useState('14.5 MB');
  const [compatibility, setCompatibility] = useState('React 19, TypeScript, Tailwind CSS');
  const [version, setVersion] = useState('1.0.0');
  const [licenseType, setLicenseType] = useState('Standard Commercial License');
  const [imageUrl, setImageUrl] = useState<string>(GENERATED_ASSET_IMAGES.webTemplates);
  const [assetContent, setAssetContent] = useState('DesireBoxx Creator Release Package v1.0.0 - Production Source Bundle.');

  // Coupon & Withdrawal state
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState('15');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAccount, setWithdrawAccount] = useState('');

  const loadSellerOverview = useCallback(async () => {
    const token = getToken();
    if (!token || !user || (user.role !== 'seller' && user.role !== 'admin')) return;
    setLoading(true);
    try {
      const res = await fetch('/api/seller/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [getToken, user]);

  useEffect(() => {
    loadSellerOverview();
  }, [loadSellerOverview]);

  useEffect(() => {
    if (categories.length > 0 && !categoryId) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--dbx-text)' }}>
          Sign in to access Seller Studio
        </h1>
        <button
          type="button"
          onClick={() => navigate('auth')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
        >
          Sign In / Register as Seller
        </button>
      </div>
    );
  }

  if (user.role === 'buyer') {
    const handleBecomeSeller = async (e: React.FormEvent) => {
      e.preventDefault();
      const token = getToken();
      if (!token) return;
      const res = await fetch('/api/auth/become-seller', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          bio,
          country,
          payoutMethod,
          payoutDetails,
          kycDocumentRef: kycRef,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        showToast(payload.error || 'Could not register seller profile.');
        return;
      }
      await refreshProfile();
      showToast('Seller profile activated! Your first eligible sale carries only 2.9% commission.');
    };

    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <form
          onSubmit={handleBecomeSeller}
          className="p-8 rounded-2xl border space-y-5"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
        >
          <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            Register Your Seller Studio
          </h1>
          <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
            Unlock product uploads across 100 categories with a 2.9% introductory commission on your first successful sale.
          </p>
          <div className="space-y-1">
            <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Studio Bio</label>
            <input
              type="text"
              required
              minLength={5}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Independent full-stack and UI template studio"
              className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Country</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Payout Method</label>
              <select
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value as typeof payoutMethod)}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                <option value="bank_transfer" className="bg-[#1f1f1f] text-white">Bank Transfer</option>
                <option value="upi" className="bg-[#1f1f1f] text-white">UPI (India)</option>
                <option value="paypal" className="bg-[#1f1f1f] text-white">PayPal</option>
                <option value="razorpay_payout" className="bg-[#1f1f1f] text-white">RazorpayX</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Payout Account / UPI ID</label>
              <input
                type="text"
                required
                value={payoutDetails}
                onChange={(e) => setPayoutDetails(e.target.value)}
                placeholder="Account / UPI"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>KYC ID / Tax Reference</label>
              <input
                type="text"
                required
                value={kycRef}
                onChange={(e) => setKycRef(e.target.value)}
                placeholder="PAN / Passport / Business ID"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-lg text-sm font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
          >
            Activate Seller Account
          </button>
        </form>
      </div>
    );
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    const payload = {
      categoryId: Number(categoryId),
      title,
      summary,
      description,
      features: featuresText.split(',').map((s) => s.trim()).filter(Boolean),
      priceUsd: Number(priceUsd),
      discountPercent: Number(discountPercent),
      fileFormat,
      fileSize,
      compatibility,
      version,
      licenseType,
      imageUrl,
      assetContent,
    };
    const url = editingId ? `/api/seller/products/${editingId}` : '/api/seller/products';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Could not save product.');
      return;
    }
    showToast(editingId ? 'Product updated!' : 'Product published to global catalog!');
    setEditingId(null);
    setTitle('');
    setSummary('');
    setDescription('');
    await Promise.all([loadSellerOverview(), reloadCatalog()]);
  };

  const handleEditClick = (p: SellerOverviewData['products'][number]) => {
    setEditingId(p.id);
    setCategoryId(p.categoryId);
    setTitle(p.title);
    setSummary(p.summary);
    setDescription(p.description);
    setPriceUsd(String(p.priceUsd));
    setDiscountPercent(String(p.discountPercent));
    setFileFormat(p.fileFormat);
    setFileSize(p.fileSize);
    setCompatibility(p.compatibility);
    setVersion(p.version);
    setLicenseType(p.licenseType);
    setImageUrl(p.imageUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    const res = await fetch('/api/seller/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code: couponCode, discountPercent: Number(couponPct), maxUses: 200 }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Coupon creation failed.');
      return;
    }
    setCouponCode('');
    loadSellerOverview();
    showToast(`Coupon ${d.code} created!`);
  };

  const handleWithdrawalRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    const res = await fetch('/api/seller/withdrawals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        amountUsd: Number(withdrawAmount),
        payoutMethod: user.payoutMethod || 'bank_transfer',
        payoutAccount: withdrawAccount || user.payoutDetails || 'Bank Account',
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Withdrawal rejected.');
      return;
    }
    setWithdrawAmount('');
    loadSellerOverview();
    showToast(`Withdrawal ${d.transactionRef} submitted for admin approval.`);
  };

  const m = data?.metrics;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            Seller Studio — {user.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
            KYC Status: <span className="font-semibold" style={{ color: 'var(--dbx-accent)' }}>{user.kycStatus.toUpperCase()}</span> · Next Sale Commission Rate:{' '}
            <span className="font-mono-num font-bold" style={{ color: 'var(--dbx-accent)' }}>
              {m?.nextSaleCommissionRate ?? 2.9}% {m?.isEligibleForFirstSaleRate ? '(First-Sale Promo)' : '(Standard)'}
            </span>
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Total Net Earnings</p>
          <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
            {formatCurrency(m?.totalNetEarningsUsd ?? 0, currency)}
          </p>
          <p className="text-xs mt-1 font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
            {m?.completedSalesCount ?? 0} completed sales
          </p>
        </div>
        <div className="p-5 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Available Withdrawal Balance</p>
          <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-accent)' }}>
            {formatCurrency(m?.availableBalanceUsd ?? 0, currency)}
          </p>
          <p className="text-xs mt-1 font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
            Min payout: ${m?.minWithdrawalAmount ?? 25} USD
          </p>
        </div>
        <div className="p-5 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Pending Withdrawals</p>
          <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
            {formatCurrency(m?.pendingWithdrawalBalanceUsd ?? 0, currency)}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--dbx-text-muted)' }}>Awaiting disbursement</p>
        </div>
        <div className="p-5 rounded-xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Commission & Gateway Fees</p>
          <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
            {formatCurrency((m?.totalCommissionPaidUsd ?? 0) + (m?.totalGatewayFeesUsd ?? 0), currency)}
          </p>
          <p className="text-xs mt-1 font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
            Comm: {formatCurrency(m?.totalCommissionPaidUsd ?? 0, currency)}
          </p>
        </div>
      </div>

      {/* Product Upload & Editing + Performance Chart */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSaveProduct}
          className="lg:col-span-7 p-6 rounded-2xl border space-y-4"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold flex items-center gap-2" style={{ color: 'var(--dbx-text)' }}>
              <PlusCircle className="w-5 h-5" style={{ color: 'var(--dbx-accent)' }} />
              <span>{editingId ? 'Edit Digital Product' : 'Upload New Digital Product'}</span>
            </h2>
            {editingId && (
              <button type="button" onClick={() => setEditingId(null)} className="text-xs underline cursor-pointer" style={{ color: 'var(--dbx-text-muted)' }}>
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Category (100 Categories)</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#1f1f1f] text-white">
                    {c.categoryNumber}. {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Cover Visual Preset</label>
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                <option value={GENERATED_ASSET_IMAGES.webTemplates} className="bg-[#1f1f1f] text-white">Web & UI Templates Showcase</option>
                <option value={GENERATED_ASSET_IMAGES.codeSoftware} className="bg-[#1f1f1f] text-white">Source Code & Software Studio</option>
                <option value={GENERATED_ASSET_IMAGES.graphics3d} className="bg-[#1f1f1f] text-white">Branding, Print & 3D Art</option>
                <option value={GENERATED_ASSET_IMAGES.aiAutomation} className="bg-[#1f1f1f] text-white">AI & Automation Systems</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Product Title</label>
            <input
              type="text"
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FinLedger Pro Next.js SaaS Boilerplate"
              className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Short Summary</label>
            <input
              type="text"
              required
              minLength={10}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="One-sentence overview shown on product cards"
              className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Full Description</label>
            <textarea
              required
              minLength={20}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed architecture, installation notes, and use cases..."
              className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Price (USD)</label>
              <input type="number" min="1" step="0.01" required value={priceUsd} onChange={(e) => setPriceUsd(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Discount %</label>
              <input type="number" min="0" max="80" required value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Format</label>
              <input type="text" required value={fileFormat} onChange={(e) => setFileFormat(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Version</label>
              <input type="text" required value={version} onChange={(e) => setVersion(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent font-mono-num" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Compatibility</label>
              <input type="text" required value={compatibility} onChange={(e) => setCompatibility(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Features (comma-separated)</label>
              <input type="text" required value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }} />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>Digital Asset Bundle / Delivery Manifest</label>
            <textarea
              required
              rows={2}
              value={assetContent}
              onChange={(e) => setAssetContent(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent font-mono-num"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-lg text-sm font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
          >
            {editingId ? 'Save Product Changes' : 'Publish Digital Product'}
          </button>
        </form>

        {/* Right Column: Product Performance, Coupons & Withdrawals */}
        <div className="lg:col-span-5 space-y-6">
          {/* Seller Revenue Chart */}
          <div className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
            <h2 className="font-display text-lg font-bold flex items-center gap-2" style={{ color: 'var(--dbx-text)' }}>
              <BarChart3 className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
              <span>Product Performance</span>
            </h2>
            {loading ? (
              <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Loading...</p>
            ) : !data?.products.length ? (
              <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>Publish your first product to track sales & downloads.</p>
            ) : (
              <div className="space-y-3">
                {data.products.slice(0, 5).map((p) => {
                  const maxSales = Math.max(1, ...data.products.map((x) => x.salesCount));
                  const pct = Math.max(8, Math.round((p.salesCount / maxSales) * 100));
                  return (
                    <div key={p.id} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="truncate max-w-[200px]" style={{ color: 'var(--dbx-text)' }}>{p.title}</span>
                        <span className="font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
                          {p.salesCount} sales · {p.downloadCount} dl
                        </span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--dbx-surface-alt)' }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--dbx-accent)' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Withdrawal Request */}
          <form onSubmit={handleWithdrawalRequest} className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
            <h2 className="font-display text-lg font-bold flex items-center gap-2" style={{ color: 'var(--dbx-text)' }}>
              <Wallet className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
              <span>Request Seller Payout</span>
            </h2>
            <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
              Available: <strong className="font-mono-num">{formatCurrency(m?.availableBalanceUsd ?? 0, currency)}</strong> · Min: ${m?.minWithdrawalAmount ?? 25} USD · KYC: {user.kycStatus}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Amount USD"
                className="px-3 py-2 rounded-lg border text-xs bg-transparent font-mono-num"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
              <input
                type="text"
                required
                value={withdrawAccount}
                onChange={(e) => setWithdrawAccount(e.target.value)}
                placeholder={user.payoutDetails || 'Bank/UPI/PayPal'}
                className="px-3 py-2 rounded-lg border text-xs bg-transparent"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              Submit Withdrawal Request
            </button>
          </form>

          {/* Coupon Promotional Tool */}
          <form onSubmit={handleCreateCoupon} className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
            <h2 className="font-display text-lg font-bold flex items-center gap-2" style={{ color: 'var(--dbx-text)' }}>
              <Ticket className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
              <span>Promotional Coupons</span>
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="LAUNCH20"
                className="flex-1 px-3 py-2 rounded-lg border text-xs bg-transparent font-mono-num uppercase"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
              <input
                type="number"
                min="5"
                max="75"
                required
                value={couponPct}
                onChange={(e) => setCouponPct(e.target.value)}
                className="w-20 px-2 py-2 rounded-lg border text-xs bg-transparent font-mono-num"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
              >
                Create
              </button>
            </div>
            {data?.coupons.map((c) => (
              <div key={c.id} className="flex justify-between text-xs font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
                <span>{c.code} ({c.discountPercent}% off)</span>
                <span>{c.usedCount}/{c.maxUses} used</span>
              </div>
            ))}
          </form>
        </div>
      </div>

      {/* Published Products Table & Sales Ledger */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
            Your Catalog Listings ({data?.products.length ?? 0})
          </h2>
          <div className="space-y-2.5">
            {data?.products.map((p) => (
              <div key={p.id} className="p-3 rounded-xl border flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--dbx-text)' }}>{p.title}</p>
                  <p className="text-xs font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
                    {p.categoryName} · ${p.priceUsd.toFixed(2)} · {p.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleEditClick(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
          <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
            Withdrawal History & Sales Breakdown
          </h2>
          <div className="space-y-2">
            {data?.withdrawals.map((w) => (
              <div key={w.id} className="p-3 rounded-xl border flex justify-between text-xs" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}>
                <div>
                  <p className="font-mono-num font-semibold" style={{ color: 'var(--dbx-text)' }}>
                    {w.transactionRef} · ${w.amountUsd.toFixed(2)} USD
                  </p>
                  <p style={{ color: 'var(--dbx-text-muted)' }}>{w.payoutMethod} ({w.payoutAccountMasked})</p>
                </div>
                <span className="font-semibold uppercase" style={{ color: 'var(--dbx-accent)' }}>{w.status}</span>
              </div>
            ))}
            {data?.orders.map((o) => (
              <div key={o.id} className="p-3 rounded-xl border text-xs flex justify-between gap-2" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}>
                <div>
                  <p className="font-semibold" style={{ color: 'var(--dbx-text)' }}>{o.orderNumber} · {o.productTitle}</p>
                  <p className="font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
                    Comm {o.commissionRateApplied}% ({o.isFirstSale ? 'First Sale' : 'Standard'}): -${o.platformCommissionUsd.toFixed(2)} · Net: +${o.sellerNetEarningsUsd.toFixed(2)}
                  </p>
                </div>
                <span style={{ color: o.paymentStatus === 'completed' ? 'var(--dbx-accent)' : 'var(--dbx-text-muted)' }}>{o.paymentStatus}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
