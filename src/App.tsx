import React from 'react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HomeMarketplace } from './components/HomeMarketplace.tsx';
import { CategoriesDirectory } from './components/CategoriesDirectory.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { CommercialPlayer } from './components/CommercialPlayer.tsx';
import { CompetitorComparison } from './components/CompetitorComparison.tsx';
import { AuthView } from './components/AuthView.tsx';
import { BuyerDashboard } from './components/BuyerDashboard.tsx';
import { SellerDashboard } from './components/SellerDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer.tsx';
import { AiConciergeWidget } from './components/AiConciergeWidget.tsx';
import { Footer, PoliciesView } from './components/FooterAndPolicies.tsx';

const MarketplaceShell: React.FC = () => {
  const { view, toastMessage } = useMarketplace();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {view === 'home' && <HomeMarketplace />}
        {(view === 'categories' || view === 'category_detail') && <CategoriesDirectory />}
        {view === 'product_detail' && <ProductDetailView />}
        {view === 'compare' && <CompetitorComparison />}
        {view === 'film' && <CommercialPlayer />}
        {view === 'auth' && <AuthView />}
        {view === 'buyer_dashboard' && <BuyerDashboard />}
        {view === 'seller_dashboard' && <SellerDashboard />}
        {view === 'admin_dashboard' && <AdminDashboard />}
        {view === 'policies' && <PoliciesView />}
      </main>

      <Footer />
      <CartCheckoutDrawer />
      <AiConciergeWidget />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 px-4 py-3 rounded-xl border shadow-xl text-xs font-semibold max-w-sm"
          style={{
            backgroundColor: 'var(--dbx-surface)',
            borderColor: 'var(--dbx-accent)',
            color: 'var(--dbx-text)',
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <MarketplaceProvider>
      <MarketplaceShell />
    </MarketplaceProvider>
  );
}
