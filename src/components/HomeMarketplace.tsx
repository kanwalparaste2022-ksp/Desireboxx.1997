import React, { useMemo, useState } from 'react';
import { ArrowRight, Film, Palette, Search, Sparkles, ShieldCheck, Globe2, Percent } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import { ProductCard } from './ProductCard.tsx';
import {
  CATEGORY_GROUPS,
  GENERATED_ASSET_IMAGES,
  UI_TRANSLATIONS,
  filterAndSortProducts,
} from '../utils/catalog.ts';
import {
  CATALOG_COLLECTIONS,
  TEMPLATE_BACKDROPS,
  TEMPLATE_BACKDROP_OPTIONS,
  type TemplateBackdropId,
} from '../utils/templateBackgrounds.ts';

export const HomeMarketplace: React.FC = () => {
  const {
    navigate,
    products,
    categories,
    catalogLoading,
    publicSettings,
    language,
    user,
  } = useMarketplace();

  const t = UI_TRANSLATIONS[language] ?? UI_TRANSLATIONS.en;

  const [collectionId, setCollectionId] = useState<string>('all');
  const [backdropMode, setBackdropMode] = useState<TemplateBackdropId>('auto');
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest'>('featured');
  const [onlyFlashSale, setOnlyFlashSale] = useState(false);

  // AI Smart Product Matcher state
  const [aiGoal, setAiGoal] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMatches, setAiMatches] = useState<Array<{ slug: string; reason: string }>>([]);

  const activeCollection = useMemo(
    () => CATALOG_COLLECTIONS.find((c) => c.id === collectionId) ?? CATALOG_COLLECTIONS[0],
    [collectionId]
  );

  const filteredProducts = useMemo(() => {
    return filterAndSortProducts(products, {
      query,
      groupName: groupFilter || undefined,
      allowedGroups: !groupFilter && activeCollection.groups.length > 0 ? activeCollection.groups : undefined,
      categorySlug: categoryFilter || undefined,
      sortBy,
      onlyFlashSale,
    });
  }, [products, query, groupFilter, activeCollection, categoryFilter, sortBy, onlyFlashSale]);

  const activeCanvasBackdrop =
    backdropMode !== 'auto' ? TEMPLATE_BACKDROPS[backdropMode] : null;

  const handleSelectCollection = (id: string) => {
    setCollectionId(id);
    setGroupFilter('');
    setCategoryFilter('');
    const found = CATALOG_COLLECTIONS.find((c) => c.id === id);
    if (found) {
      setBackdropMode(found.featuredBackdrop);
    }
  };

  const handleAiRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiGoal.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: aiGoal.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'AI recommendation unavailable.');
      } else {
        setAiMatches(data.recommendations || []);
      }
    } catch {
      setAiError('Unable to reach AI recommender.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-16 pb-20">
      {/* 1. Storefront Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div
          className="rounded-2xl border overflow-hidden grid lg:grid-cols-12 items-stretch"
          style={{
            backgroundColor: 'var(--dbx-surface)',
            borderColor: 'var(--dbx-border)',
          }}
        >
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center gap-4 sm:gap-5">
            <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--dbx-accent)' }}>
              {t.tagline}
            </p>
            <h1
              className="font-display font-bold leading-tight text-balance"
              style={{
                fontSize: 'clamp(1.85rem, 3.2vw, 3rem)',
                color: 'var(--dbx-text)',
              }}
            >
              {t.heroTitle}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed max-w-xl" style={{ color: 'var(--dbx-text-muted)' }}>
              {t.heroSubtitle}
            </p>

            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 pt-1">
              <a
                href="#catalog-explorer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--dbx-accent)',
                  color: 'var(--dbx-accent-ink)',
                }}
              >
                <span>{t.exploreCatalog}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={() => navigate(user ? 'seller_dashboard' : 'auth')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  borderColor: 'var(--dbx-border)',
                  backgroundColor: 'var(--dbx-surface-alt)',
                  color: 'var(--dbx-text)',
                }}
              >
                <span>{t.becomeSeller}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('film')}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer hover:underline underline-offset-4"
                style={{ color: 'var(--dbx-text-muted)' }}
              >
                <Film className="w-4 h-4" />
                <span>{t.watchFilm}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[360px]">
            <img
              src={GENERATED_ASSET_IMAGES.hero}
              alt="DesireBoxx global digital marketplace workstation displaying web templates, 3D assets, and analytics"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Full-Width 4-Column KPI & Trust Strip Below Hero */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
              First-Sale Commission
            </p>
            <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-accent)' }}>
              {publicSettings?.firstSaleCommissionRate ?? 2.9}%
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
              Standard {publicSettings?.standardCommissionRate ?? 5.4}% thereafter
            </p>
          </div>

          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
              Digital Categories
            </p>
            <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
              {categories.length || 100}
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
              10,000-listing target catalog
            </p>
          </div>

          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
              Global Payment Gateways
            </p>
            <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
              6 Rails
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
              Stripe, Razorpay, PayPal, PayU, UPI, Bank
            </p>
          </div>

          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
              Verified Delivery
            </p>
            <p className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--dbx-text)' }}>
              Watermarked
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
              Purchase-verified license keys
            </p>
          </div>
        </div>
      </section>

      {/* 2. Catalog Collections, Template Background Studio & Product Explorer */}
      <section id="catalog-explorer" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
              Specialized Catalogs & Template Designs
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
              Switch specialized asset catalogs or preview different template design backgrounds across listings.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('categories')}
            className="inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:underline underline-offset-4"
            style={{ color: 'var(--dbx-accent)' }}
          >
            <span>Browse all 100 categories</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Catalog Track Switcher + Template Background Switcher */}
        <div
          className="p-4 sm:p-5 rounded-2xl border space-y-4 transition-colors"
          style={{
            backgroundColor: activeCanvasBackdrop ? activeCanvasBackdrop.frameBg : 'var(--dbx-surface)',
            backgroundImage: activeCanvasBackdrop ? activeCanvasBackdrop.patternImage : undefined,
            backgroundSize: activeCanvasBackdrop ? activeCanvasBackdrop.patternSize : undefined,
            borderColor: 'var(--dbx-border)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {CATALOG_COLLECTIONS.map((col) => {
                const active = collectionId === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => handleSelectCollection(col.id)}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    style={
                      active
                        ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                        : {
                            backgroundColor: 'var(--dbx-surface-alt)',
                            color: 'var(--dbx-text)',
                            border: '1px solid var(--dbx-border)',
                          }
                    }
                  >
                    {col.label}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2 text-xs shrink-0">
              <Palette
                className="w-4 h-4 shrink-0"
                style={{ color: activeCanvasBackdrop ? activeCanvasBackdrop.accentLine : 'var(--dbx-accent)' }}
              />
              <span
                className="font-medium whitespace-nowrap"
                style={{ color: activeCanvasBackdrop ? activeCanvasBackdrop.badgeText : 'var(--dbx-text-muted)' }}
              >
                Template Background:
              </span>
              <select
                aria-label="Select template design background"
                value={backdropMode}
                onChange={(e) => setBackdropMode(e.target.value as TemplateBackdropId)}
                className="px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--dbx-surface)',
                  borderColor: 'var(--dbx-border)',
                  color: 'var(--dbx-text)',
                }}
              >
                {TEMPLATE_BACKDROP_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#1f1f1f] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p
            className="text-xs"
            style={{ color: activeCanvasBackdrop ? activeCanvasBackdrop.badgeText : 'var(--dbx-text-muted)' }}
          >
            {activeCollection.description} Demo items are clearly marked as Demo Listings until independent creators publish new items.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div
          className="p-4 rounded-xl border grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
        >
          <div className="md:col-span-4 relative">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--dbx-text-muted)' }}
            />
            <input
              type="search"
              aria-label="Search digital products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search templates, scripts, AI packs, 3D..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm bg-transparent"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by category group"
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value);
                setCategoryFilter('');
              }}
              className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent cursor-pointer"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            >
              <option value="" className="bg-[#1f1f1f] text-white">
                All Category Groups
              </option>
              {CATEGORY_GROUPS.map((g) => (
                <option key={g} value={g} className="bg-[#1f1f1f] text-white">
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by specific category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent cursor-pointer"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            >
              <option value="" className="bg-[#1f1f1f] text-white">
                All 100 Categories
              </option>
              {categories
                .filter((c) => !groupFilter || c.groupName === groupFilter)
                .map((c) => (
                  <option key={c.slug} value={c.slug} className="bg-[#1f1f1f] text-white">
                    {c.categoryNumber}. {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2.5 rounded-lg border text-sm bg-transparent cursor-pointer"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            >
              <option value="featured" className="bg-[#1f1f1f] text-white">
                Featured
              </option>
              <option value="price_asc" className="bg-[#1f1f1f] text-white">
                Price: Low-High
              </option>
              <option value="price_desc" className="bg-[#1f1f1f] text-white">
                Price: High-Low
              </option>
              <option value="rating" className="bg-[#1f1f1f] text-white">
                Top Rated
              </option>
              <option value="newest" className="bg-[#1f1f1f] text-white">
                New Arrivals
              </option>
            </select>
          </div>
        </div>

        {/* Flash Sales & AI Matcher Strip */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFlashSale(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={
                !onlyFlashSale
                  ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                  : { backgroundColor: 'var(--dbx-surface)', color: 'var(--dbx-text-muted)' }
              }
            >
              Showing ({filteredProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyFlashSale(true)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={
                onlyFlashSale
                  ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                  : { backgroundColor: 'var(--dbx-surface)', color: 'var(--dbx-text-muted)' }
              }
            >
              Discounted & Flash Deals
            </button>
            {(query || groupFilter || categoryFilter || onlyFlashSale || collectionId !== 'all' || backdropMode !== 'auto') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setGroupFilter('');
                  setCategoryFilter('');
                  setOnlyFlashSale(false);
                  setCollectionId('all');
                  setBackdropMode('auto');
                }}
                className="px-3 py-2 text-xs font-medium underline cursor-pointer whitespace-nowrap shrink-0"
                style={{ color: 'var(--dbx-text-muted)' }}
              >
                Reset filters
              </button>
            )}
          </div>

          <form onSubmit={handleAiRecommend} className="flex items-center gap-2 flex-1 max-w-lg">
            <input
              type="text"
              aria-label="Describe your project for AI recommendations"
              value={aiGoal}
              onChange={(e) => setAiGoal(e.target.value)}
              placeholder="Ask AI Matcher: e.g. launch a SaaS startup in India..."
              className="flex-1 px-3 py-2 rounded-lg border text-xs bg-transparent"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--dbx-secondary-soft)',
                color: 'var(--dbx-secondary-ink)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? 'Matching...' : 'AI Match'}</span>
            </button>
          </form>
        </div>

        {aiError && (
          <p className="text-xs px-4 py-2 rounded-lg border" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-accent)' }}>
            {aiError}
          </p>
        )}

        {aiMatches.length > 0 && (
          <div
            className="p-5 rounded-xl border space-y-3"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-accent)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--dbx-accent)' }}>
                AI Recommended Matches for Your Goal
              </h3>
              <button
                type="button"
                onClick={() => setAiMatches([])}
                className="text-xs underline cursor-pointer"
                style={{ color: 'var(--dbx-text-muted)' }}
              >
                Dismiss
              </button>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {aiMatches.map((m) => {
                const prod = products.find((p) => p.slug === m.slug);
                if (!prod) return null;
                return (
                  <button
                    key={m.slug}
                    type="button"
                    onClick={() => navigate('product_detail', { productSlug: prod.slug })}
                    className="text-left p-4 rounded-lg border hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}
                  >
                    <p className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>
                      {prod.title}
                    </p>
                    <p className="text-xs mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
                      {m.reason}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Product Grid */}
        {catalogLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 rounded-xl border animate-pulse"
                style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div
            className="p-12 rounded-xl border text-center space-y-3"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <p className="font-display text-lg font-semibold" style={{ color: 'var(--dbx-text)' }}>
              No listings match these filters yet
            </p>
            <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--dbx-text-muted)' }}>
              Clear your filters or register as a creator to upload the first verified product in this category.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setGroupFilter('');
                setCategoryFilter('');
                setOnlyFlashSale(false);
                setCollectionId('all');
                setBackdropMode('auto');
              }}
              className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                backdropOverride={backdropMode}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. Unique Value Proposition & Seller Spotlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div
          className="rounded-2xl border overflow-hidden grid lg:grid-cols-12 items-stretch"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
        >
          <div className="lg:col-span-5 relative min-h-[260px]">
            <img
              src={GENERATED_ASSET_IMAGES.globalCreators}
              alt="Global creators and engineers publishing digital products on DesireBoxx"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 space-y-6">
            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
                Built for Global Digital Creators & Buyers
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
                DesireBoxx unifies website source code, SaaS kits, AI automation packs, educational PDFs, and design assets under one transparent commission ledger.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <Percent className="w-5 h-5" style={{ color: 'var(--dbx-accent)' }} />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>
                  2.9% First-Sale Rate
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
                  Automatically detected on your first completed sale, then 5.4% standard with itemized fee receipts.
                </p>
              </div>
              <div className="space-y-1.5">
                <Globe2 className="w-5 h-5" style={{ color: 'var(--dbx-accent)' }} />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>
                  Regional Payout Rails
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
                  Accept Stripe, Razorpay, PayPal, PayU, UPI, and bank transfers in multiple currencies.
                </p>
              </div>
              <div className="space-y-1.5">
                <ShieldCheck className="w-5 h-5" style={{ color: 'var(--dbx-accent)' }} />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>
                  Verified Licensing
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
                  Every download requires server-side payment verification and embeds a unique license key.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('compare')}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
              >
                Compare vs 10 Marketplaces
              </button>
              <button
                type="button"
                onClick={() => navigate('film')}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold border cursor-pointer"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                Watch 15s Brand Commercial
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
