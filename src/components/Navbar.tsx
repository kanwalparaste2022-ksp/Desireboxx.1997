import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import type { ThemeId } from '../types.ts';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '../utils/commission.ts';
import type { LanguageCode } from '../utils/catalog.ts';

const THEME_OPTIONS: Array<{ id: ThemeId; label: string }> = [
  { id: 'dark', label: 'Premium Dark' },
  { id: 'light', label: 'Light Pro' },
  { id: 'green', label: 'Modern Green' },
  { id: 'luxury', label: 'Luxury Gold' },
];

const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'HI' },
  { code: 'es', label: 'ES' },
  { code: 'fr', label: 'FR' },
  { code: 'de', label: 'DE' },
];

export const Navbar: React.FC = () => {
  const {
    view,
    navigate,
    theme,
    setTheme,
    currency,
    setCurrency,
    language,
    setLanguage,
    user,
    cart,
    setCartOpen,
    publicSettings,
    logout,
  } = useMarketplace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const dashboardView =
    user?.role === 'admin'
      ? 'admin_dashboard'
      : user?.role === 'seller'
      ? 'seller_dashboard'
      : 'buyer_dashboard';

  const handleNav = (next: Parameters<typeof navigate>[0]) => {
    setMobileMenuOpen(false);
    if (
      (next === 'buyer_dashboard' || next === 'seller_dashboard' || next === 'admin_dashboard') &&
      !user
    ) {
      navigate('auth');
      return;
    }
    navigate(next);
  };

  return (
    <div className="no-print sticky top-0 z-40">
      {!bannerDismissed && publicSettings?.announcementBanner && (
        <div
          className="px-4 py-1.5 text-xs font-medium flex items-center justify-between gap-4 border-b"
          style={{
            backgroundColor: 'var(--dbx-secondary-soft)',
            color: 'var(--dbx-secondary-ink)',
            borderColor: 'var(--dbx-border)',
          }}
        >
          <p className="truncate mx-auto text-center">{publicSettings.announcementBanner}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="shrink-0 p-1 rounded hover:opacity-75 transition-opacity"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header
        className="border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--dbx-bg)',
          borderColor: 'var(--dbx-border)',
        }}
      >
        {/* Strict 3-Zone Top Bar Contract */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ color: 'var(--dbx-text)' }}
          >
            DESIRE<span style={{ color: 'var(--dbx-accent)' }}>BOXX</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline underline-offset-4"
              style={{ color: view === 'home' ? 'var(--dbx-accent)' : 'var(--dbx-text-muted)' }}
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => handleNav('categories')}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline underline-offset-4"
              style={{
                color:
                  view === 'categories' || view === 'category_detail'
                    ? 'var(--dbx-accent)'
                    : 'var(--dbx-text-muted)',
              }}
            >
              100 Categories
            </button>
            <button
              type="button"
              onClick={() => handleNav('compare')}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline underline-offset-4"
              style={{ color: view === 'compare' ? 'var(--dbx-accent)' : 'var(--dbx-text-muted)' }}
            >
              Compare
            </button>
            <button
              type="button"
              onClick={() => handleNav('film')}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline underline-offset-4"
              style={{ color: view === 'film' ? 'var(--dbx-accent)' : 'var(--dbx-text-muted)' }}
            >
              15s Film
            </button>
            <button
              type="button"
              onClick={() => handleNav(dashboardView)}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline underline-offset-4"
              style={{
                color: view.endsWith('_dashboard') ? 'var(--dbx-accent)' : 'var(--dbx-text-muted)',
              }}
            >
              Dashboards
            </button>
          </nav>

          {/* Zone 3: Cart & Primary Account Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping cart with ${cart.length} items`}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--dbx-surface)',
                borderColor: 'var(--dbx-border)',
                color: 'var(--dbx-text)',
              }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">Cart ({cart.length})</span>
            </button>

            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNav(dashboardView)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: 'var(--dbx-accent)',
                    color: 'var(--dbx-accent-ink)',
                  }}
                >
                  {user.role === 'admin'
                    ? 'Admin Panel'
                    : user.role === 'seller'
                    ? 'Seller Hub'
                    : 'My Account'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="hidden sm:inline-flex px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--dbx-accent)',
                  color: 'var(--dbx-accent-ink)',
                }}
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-lg border cursor-pointer"
              style={{
                borderColor: 'var(--dbx-border)',
                color: 'var(--dbx-text)',
              }}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Workspace Preferences Strip (Theme, Currency, Language, Role Shortcuts) */}
        <div
          className="hidden md:block border-t"
          style={{
            backgroundColor: 'var(--dbx-surface)',
            borderColor: 'var(--dbx-border)',
          }}
        >
          <div className="max-w-7xl mx-auto px-6 py-2 flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span style={{ color: 'var(--dbx-text-muted)' }}>Theme:</span>
              <div className="flex items-center gap-1">
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className="px-2.5 py-1 rounded-md font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    style={
                      theme === opt.id
                        ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                        : { color: 'var(--dbx-text-muted)' }
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleNav('buyer_dashboard')}
                    className="hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ color: 'var(--dbx-text-muted)' }}
                  >
                    Buyer Dashboard
                  </button>
                  <span style={{ color: 'var(--dbx-text-muted)' }}>·</span>
                  <button
                    type="button"
                    onClick={() => handleNav('seller_dashboard')}
                    className="hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ color: 'var(--dbx-text-muted)' }}
                  >
                    Seller Dashboard
                  </button>
                  {user.role === 'admin' && (
                    <>
                      <span style={{ color: 'var(--dbx-text-muted)' }}>·</span>
                      <button
                        type="button"
                        onClick={() => handleNav('admin_dashboard')}
                        className="hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        style={{ color: 'var(--dbx-accent)' }}
                      >
                        Owner Admin
                      </button>
                    </>
                  )}
                  <span style={{ color: 'var(--dbx-text-muted)' }}>·</span>
                  <button
                    type="button"
                    onClick={logout}
                    className="hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ color: 'var(--dbx-text-muted)' }}
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('auth', { authTab: 'admin' });
                  }}
                  className="hover:underline whitespace-nowrap shrink-0 cursor-pointer font-semibold"
                  style={{ color: 'var(--dbx-accent)' }}
                >
                  Admin Passcode Login
                </button>
              )}

              <label className="flex items-center gap-1.5">
                <span style={{ color: 'var(--dbx-text-muted)' }}>Currency</span>
                <select
                  aria-label="Select currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="px-2 py-1 rounded border text-xs bg-transparent cursor-pointer"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                >
                  {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                    <option key={c.code} value={c.code} className="bg-[#1f1f1f] text-white">
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5">
                <span style={{ color: 'var(--dbx-text-muted)' }}>Language</span>
                <select
                  aria-label="Select language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="px-2 py-1 rounded border text-xs bg-transparent cursor-pointer"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
                >
                  {LANGUAGE_OPTIONS.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#1f1f1f] text-white">
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="lg:hidden border-t px-4 py-4 space-y-3"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <div className="grid grid-cols-2 gap-2 text-sm">
              <button
                type="button"
                onClick={() => handleNav('home')}
                className="text-left px-3 py-2.5 rounded-lg border"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                Marketplace
              </button>
              <button
                type="button"
                onClick={() => handleNav('categories')}
                className="text-left px-3 py-2.5 rounded-lg border"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                100 Categories
              </button>
              <button
                type="button"
                onClick={() => handleNav('compare')}
                className="text-left px-3 py-2.5 rounded-lg border"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                Compare Platforms
              </button>
              <button
                type="button"
                onClick={() => handleNav('film')}
                className="text-left px-3 py-2.5 rounded-lg border"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                15s Brand Film
              </button>
              <button
                type="button"
                onClick={() => handleNav('buyer_dashboard')}
                className="text-left px-3 py-2.5 rounded-lg border"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                Buyer Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNav('seller_dashboard')}
                className="text-left px-3 py-2.5 rounded-lg border"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
              >
                Seller Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (user?.role === 'admin') navigate('admin_dashboard');
                  else navigate('auth', { authTab: 'admin' });
                }}
                className="col-span-2 text-left px-3 py-2.5 rounded-lg border font-semibold"
                style={{ borderColor: 'var(--dbx-accent)', color: 'var(--dbx-accent)' }}
              >
                {user?.role === 'admin' ? 'Owner / Admin Panel' : 'Admin Passcode Login'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--dbx-border)' }}>
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className="px-2.5 py-1.5 rounded text-xs font-medium"
                  style={
                    theme === opt.id
                      ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                      : { backgroundColor: 'var(--dbx-surface-alt)', color: 'var(--dbx-text)' }
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <select
                aria-label="Mobile currency selector"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="px-2 py-2 rounded border text-xs"
                style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)', backgroundColor: 'var(--dbx-bg)' }}
              >
                {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>

              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                >
                  Logout ({user.name})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('auth')}
                  className="px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
                >
                  Sign In / Register
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </div>
  );
};
