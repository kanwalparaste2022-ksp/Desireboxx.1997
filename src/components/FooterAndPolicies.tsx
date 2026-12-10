import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';

export const PoliciesView: React.FC = () => {
  const { navigate } = useMarketplace();
  const [gdprAnalytics, setGdprAnalytics] = useState(true);
  const [gdprSaved, setGdprSaved] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
          Terms, Privacy, GDPR & Refund Policy
        </h1>
        <button
          type="button"
          onClick={() => navigate('home')}
          className="text-xs font-semibold underline cursor-pointer"
          style={{ color: 'var(--dbx-accent)' }}
        >
          Back to Marketplace
        </button>
      </div>

      <section className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
        <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
          1. Commission & Transparent Fee Policy
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
          DesireBoxx charges an introductory 2.9% platform commission on a seller’s first eligible completed sale and 5.4% standard commission on subsequent sales (configurable by administration). Payment gateway processing fees and applicable regional taxes are disclosed separately prior to checkout.
        </p>
      </section>

      <section className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
        <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
          2. Buyer Protection, Licensing & Refunds
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
          Digital downloads unlock only after server-side payment verification and include a unique license key and watermark ID. If an asset is materially corrupted or fails to match its published technical specifications, buyers may file a refund dispute within their Buyer Dashboard for administrative review.
        </p>
      </section>

      <section className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
        <h2 className="font-display text-lg font-bold" style={{ color: 'var(--dbx-text)' }}>
          3. GDPR Privacy & Data Controls
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
          DesireBoxx never stores raw payment card numbers. Authentication tokens stay strictly in secure memory, and passwords are hashed on the server.
        </p>
        <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--dbx-text)' }}>
          <input
            type="checkbox"
            checked={gdprAnalytics}
            onChange={(e) => {
              setGdprAnalytics(e.target.checked);
              setGdprSaved(false);
            }}
          />
          <span>Allow anonymized marketplace product discovery analytics</span>
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setGdprSaved(true)}
            className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
          >
            Save Privacy Preferences
          </button>
          {gdprSaved && (
            <span className="text-xs" style={{ color: 'var(--dbx-accent)' }}>
              Preferences updated for this session.
            </span>
          )}
        </div>
      </section>
    </div>
  );
};

export const Footer: React.FC = () => {
  const { navigate, user } = useMarketplace();
  return (
    <footer
      className="no-print border-t mt-16"
      style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
        <div className="space-y-2">
          <p className="font-display text-base font-extrabold" style={{ color: 'var(--dbx-text)' }}>
            DESIRE<span style={{ color: 'var(--dbx-accent)' }}>BOXX</span>
          </p>
          <p className="leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
            Buy, Sell, Create, Earn and Grow Globally. Trusted marketplace for digital templates, source code, AI assets, and creative kits.
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>Marketplace</p>
          <ul className="space-y-1.5" style={{ color: 'var(--dbx-text-muted)' }}>
            <li><button type="button" onClick={() => navigate('home')} className="hover:underline cursor-pointer">Browse Products</button></li>
            <li><button type="button" onClick={() => navigate('categories')} className="hover:underline cursor-pointer">All 100 Categories</button></li>
            <li><button type="button" onClick={() => navigate('compare')} className="hover:underline cursor-pointer">Competitor Comparison</button></li>
            <li><button type="button" onClick={() => navigate('film')} className="hover:underline cursor-pointer">15s Brand Commercial</button></li>
          </ul>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>Dashboards</p>
          <ul className="space-y-1.5" style={{ color: 'var(--dbx-text-muted)' }}>
            <li><button type="button" onClick={() => navigate(user ? 'buyer_dashboard' : 'auth', { authTab: 'login' })} className="hover:underline cursor-pointer">Buyer Dashboard</button></li>
            <li><button type="button" onClick={() => navigate(user ? 'seller_dashboard' : 'auth', { authTab: 'register' })} className="hover:underline cursor-pointer">Seller Studio</button></li>
            <li>
              <button
                type="button"
                onClick={() =>
                  user?.role === 'admin'
                    ? navigate('admin_dashboard')
                    : navigate('auth', { authTab: 'admin' })
                }
                className="hover:underline cursor-pointer"
              >
                Admin Passcode Login
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-sm" style={{ color: 'var(--dbx-text)' }}>Trust & Legal</p>
          <ul className="space-y-1.5" style={{ color: 'var(--dbx-text-muted)' }}>
            <li><button type="button" onClick={() => navigate('policies')} className="hover:underline cursor-pointer">Terms & Privacy (GDPR)</button></li>
            <li><button type="button" onClick={() => navigate('policies')} className="hover:underline cursor-pointer">Refund & Dispute Policy</button></li>
            <li><a href="/sitemap.xml" className="hover:underline">XML Sitemap</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t py-4 px-4 sm:px-6 text-center text-xs" style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}>
        © {new Date().getFullYear()} DesireBoxx Global Digital Marketplace. Your Digital World. Your Marketplace. Your Opportunity.
      </div>
    </footer>
  );
};
