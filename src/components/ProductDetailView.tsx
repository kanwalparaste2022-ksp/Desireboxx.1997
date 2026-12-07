import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, Palette, ShieldCheck, ShoppingBag, Star } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import type { ProductRecord } from '../types.ts';
import { formatCurrency } from '../utils/commission.ts';
import {
  TEMPLATE_BACKDROP_OPTIONS,
  resolveBackdropForGroup,
  type TemplateBackdropId,
} from '../utils/templateBackgrounds.ts';

interface ReviewItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  buyerName: string;
  buyerCountry: string;
}

export const ProductDetailView: React.FC = () => {
  const {
    selectedProductSlug,
    navigate,
    addToCart,
    setCartOpen,
    currency,
    user,
    getToken,
    showToast,
    publicSettings,
  } = useMarketplace();

  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [related, setRelated] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [backdropMode, setBackdropMode] = useState<TemplateBackdropId>('auto');

  useEffect(() => {
    if (!selectedProductSlug) return;
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(selectedProductSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.product) {
          setProduct(data.product);
          setReviews(data.reviews || []);
          setRelated(data.related || []);
        } else {
          setProduct(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedProductSlug]);

  const handleWishlist = async () => {
    if (!product) return;
    const token = getToken();
    if (!token) {
      navigate('auth');
      return;
    }
    const res = await fetch('/api/buyer/wishlist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId: product.id }),
    });
    if (res.ok) {
      const data = await res.json();
      showToast(data.saved ? 'Saved to your wishlist.' : 'Removed from wishlist.');
    }
  };

  const handleBuyNow = () => {
    if (!product) return;
    addToCart(product);
    setCartOpen(true);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div
          className="h-96 rounded-2xl border animate-pulse"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
        />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--dbx-text)' }}>
          Product not found
        </h1>
        <button
          type="button"
          onClick={() => navigate('home')}
          className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  let features: string[] = [];
  try {
    features = JSON.parse(product.featuresJson || '[]');
  } catch {
    features = [];
  }

  const effectiveUsd =
    product.discountPercent > 0
      ? product.priceUsd * (1 - product.discountPercent / 100)
      : product.priceUsd;

  const activeBackdrop = resolveBackdropForGroup(product.groupName, backdropMode);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer hover:underline"
          style={{ color: 'var(--dbx-text-muted)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('category_detail', { categorySlug: product.categorySlug })}
          className="text-xs font-medium cursor-pointer hover:underline"
          style={{ color: 'var(--dbx-accent)' }}
        >
          {product.categoryName}
        </button>
      </div>

      {/* Contiguous Purchase Module (PDP) */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Visual Framed in Interactive Template Design Background & Description */}
        <div className="lg:col-span-7 space-y-6">
          <div
            className="rounded-2xl border overflow-hidden p-4 sm:p-6 space-y-4 transition-colors"
            style={{
              backgroundColor: activeBackdrop.frameBg,
              backgroundImage: activeBackdrop.patternImage,
              backgroundSize: activeBackdrop.patternSize,
              borderColor: 'var(--dbx-border)',
            }}
          >
            <div className="flex items-center justify-between text-xs" style={{ color: activeBackdrop.badgeText }}>
              <span className="font-medium">Template Stage · {activeBackdrop.name}</span>
              <span className="font-mono-num opacity-85">{activeBackdrop.tagline}</span>
            </div>

            <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'rgba(255,255,255,0.2)' }}>
              <img
                src={product.imageUrl}
                alt={product.title}
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>

            {/* Interactive Template Design Background Switcher */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-medium mr-1"
                style={{ color: activeBackdrop.badgeText }}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Stage Design:</span>
              </span>
              {TEMPLATE_BACKDROP_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBackdropMode(opt.id)}
                  className="px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors"
                  style={
                    backdropMode === opt.id
                      ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                      : {
                          backgroundColor: 'rgba(20, 20, 22, 0.55)',
                          color: '#f3f4f6',
                          border: '1px solid rgba(255,255,255,0.18)',
                        }
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className="p-6 sm:p-8 rounded-2xl border space-y-6"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold" style={{ color: 'var(--dbx-text)' }}>
                Product Overview & Description
              </h2>
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--dbx-text-muted)' }}>
                {product.description}
              </p>
            </div>

            {features.length > 0 && (
              <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--dbx-border)' }}>
                <h3 className="font-display text-base font-semibold" style={{ color: 'var(--dbx-text)' }}>
                  Included Features & Deliverables
                </h3>
                <ul className="grid sm:grid-cols-2 gap-2.5 text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
                  {features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--dbx-accent)' }} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Reviews */}
          <div
            className="p-6 sm:p-8 rounded-2xl border space-y-4"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <h2 className="font-display text-xl font-bold" style={{ color: 'var(--dbx-text)' }}>
              Verified Buyer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
                No verified reviews yet. Only buyers with a verified completed purchase can submit a review.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl border space-y-1.5"
                    style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}
                  >
                    <div className="flex items-center justify-between text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                      <span className="font-semibold" style={{ color: 'var(--dbx-text)' }}>
                        {rev.buyerName} · {rev.buyerCountry}
                      </span>
                      <span className="font-mono-num" style={{ color: 'var(--dbx-accent)' }}>
                        {rev.rating} / 5 ★
                      </span>
                    </div>
                    <p className="text-sm" style={{ color: 'var(--dbx-text-muted)' }}>
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Sticky Purchase Module & Technical Specifications */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div
            className="p-6 sm:p-8 rounded-2xl border space-y-6"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <div className="space-y-2">
              <div className="text-xs font-medium" style={{ color: 'var(--dbx-text-muted)' }}>
                {product.categoryName} · {product.isDemo ? 'Demo Listing' : 'Verified Creator Listing'}
              </div>
              <h1 className="font-display text-2xl font-bold leading-snug" style={{ color: 'var(--dbx-text)' }}>
                {product.title}
              </h1>
              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                <Star className="w-3.5 h-3.5" style={{ color: 'var(--dbx-accent)' }} />
                <span className="tabular-nums">
                  {product.reviewCount > 0
                    ? `${product.ratingAvg} (${product.reviewCount} reviews)`
                    : 'No reviews yet'}
                </span>
                <span>·</span>
                <span className="tabular-nums">{product.downloadCount} verified downloads</span>
              </div>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-mono-num text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
                {formatCurrency(effectiveUsd, currency)}
              </span>
              {product.discountPercent > 0 && (
                <>
                  <span className="font-mono-num text-base line-through" style={{ color: 'var(--dbx-text-muted)' }}>
                    {formatCurrency(product.priceUsd, currency)}
                  </span>
                  <span className="text-xs font-semibold" style={{ color: 'var(--dbx-accent)' }}>
                    Save {product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBuyNow}
                className="px-4 py-3 rounded-lg text-sm font-semibold cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
              >
                Buy Now
              </button>
              <button
                type="button"
                onClick={() => addToCart(product)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold border cursor-pointer"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen((v) => !v)}
                className="text-xs font-semibold underline cursor-pointer"
                style={{ color: 'var(--dbx-accent)' }}
              >
                {previewOpen ? 'Hide Live Spec Preview' : 'Open Package Preview'}
              </button>
              <button
                type="button"
                onClick={handleWishlist}
                className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                style={{ color: 'var(--dbx-text-muted)' }}
              >
                <Heart className="w-3.5 h-3.5" />
                <span>{user ? 'Save to Wishlist' : 'Sign in to Save'}</span>
              </button>
            </div>

            {previewOpen && (
              <div
                className="p-4 rounded-xl border text-xs space-y-1.5 font-mono-num"
                style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}
              >
                <p>Package: {product.slug}-v{product.version}</p>
                <p>Format: {product.fileFormat} ({product.fileSize})</p>
                <p>Compatibility: {product.compatibility}</p>
                <p>Delivery: Purchase-verified watermarked JSON/ZIP bundle</p>
              </div>
            )}

            {/* Specifications Table */}
            <dl className="divide-y text-sm border-t" style={{ borderColor: 'var(--dbx-border)' }}>
              <div className="py-2.5 flex justify-between gap-4">
                <dt style={{ color: 'var(--dbx-text-muted)' }}>File Format</dt>
                <dd className="font-medium text-right" style={{ color: 'var(--dbx-text)' }}>{product.fileFormat}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt style={{ color: 'var(--dbx-text-muted)' }}>File Size</dt>
                <dd className="font-mono-num text-right" style={{ color: 'var(--dbx-text)' }}>{product.fileSize}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt style={{ color: 'var(--dbx-text-muted)' }}>Compatibility</dt>
                <dd className="text-right" style={{ color: 'var(--dbx-text)' }}>{product.compatibility}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt style={{ color: 'var(--dbx-text-muted)' }}>Version</dt>
                <dd className="font-mono-num text-right" style={{ color: 'var(--dbx-text)' }}>v{product.version}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt style={{ color: 'var(--dbx-text-muted)' }}>License & Rights</dt>
                <dd className="text-right" style={{ color: 'var(--dbx-text)' }}>{product.licenseType}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt style={{ color: 'var(--dbx-text-muted)' }}>Creator</dt>
                <dd className="text-right flex items-center gap-1" style={{ color: 'var(--dbx-text)' }}>
                  <span>{product.sellerName}</span>
                  {product.sellerKycStatus === 'verified' && (
                    <ShieldCheck className="w-4 h-4" style={{ color: 'var(--dbx-accent)' }} />
                  )}
                </dd>
              </div>
            </dl>

            <p className="text-xs leading-relaxed pt-2 border-t" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}>
              Transparent Marketplace Economics: DesireBoxx charges {publicSettings?.firstSaleCommissionRate ?? 2.9}% on a seller’s first sale ({publicSettings?.standardCommissionRate ?? 5.4}% standard thereafter), plus disclosed gateway processing fees at checkout.
            </p>
          </div>
        </aside>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            Related Digital Assets
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate('product_detail', { productSlug: item.slug })}
                className="text-left rounded-xl border overflow-hidden cursor-pointer hover:opacity-90"
                style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover"
                />
                <div className="p-4 space-y-1">
                  <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                    {item.categoryName}
                  </p>
                  <p className="font-semibold text-sm line-clamp-1" style={{ color: 'var(--dbx-text)' }}>
                    {item.title}
                  </p>
                  <p className="font-mono-num text-sm font-bold" style={{ color: 'var(--dbx-accent)' }}>
                    {formatCurrency(item.priceUsd, currency)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
