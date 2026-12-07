import React, { useMemo, useState } from 'react';
import { ArrowLeft, FolderKanban, Search } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import { CATEGORY_GROUPS } from '../utils/catalog.ts';
import { resolveBackdropForGroup } from '../utils/templateBackgrounds.ts';
import { ProductCard } from './ProductCard.tsx';

export const CategoriesDirectory: React.FC = () => {
  const {
    view,
    selectedCategorySlug,
    navigate,
    categories,
    products,
  } = useMarketplace();

  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('All');

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === selectedCategorySlug) ?? null,
    [categories, selectedCategorySlug]
  );

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      if (selectedGroup !== 'All' && c.groupName !== selectedGroup) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.groupName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categories, search, selectedGroup]);

  if (view === 'category_detail' && activeCategory) {
    const categoryProducts = products.filter((p) => p.categorySlug === activeCategory.slug);
    const catBackdrop = resolveBackdropForGroup(activeCategory.groupName, 'auto');

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <button
          type="button"
          onClick={() => navigate('categories')}
          className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer hover:underline"
          style={{ color: 'var(--dbx-text-muted)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to all 100 categories</span>
        </button>

        {/* Category Landing Banner with Group Template Design Background */}
        <div
          className="rounded-2xl border overflow-hidden grid lg:grid-cols-12 items-stretch"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
        >
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center gap-3">
            <div className="text-xs font-medium" style={{ color: 'var(--dbx-accent)' }}>
              Category #{activeCategory.categoryNumber} · {activeCategory.groupName} · {catBackdrop.name}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold" style={{ color: 'var(--dbx-text)' }}>
              {activeCategory.name}
            </h1>
            <p className="text-sm leading-relaxed max-w-xl" style={{ color: 'var(--dbx-text-muted)' }}>
              {activeCategory.description}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-mono-num" style={{ color: 'var(--dbx-text-muted)' }}>
              <span>Active Listings: {categoryProducts.length}</span>
              <span>·</span>
              <span>Target Category Capacity: {activeCategory.targetListings}</span>
            </div>
          </div>
          <div
            className="lg:col-span-5 min-h-[240px] p-4 flex items-center justify-center"
            style={{
              backgroundColor: catBackdrop.frameBg,
              backgroundImage: catBackdrop.patternImage,
              backgroundSize: catBackdrop.patternSize,
            }}
          >
            <img
              src={activeCategory.bannerImage}
              alt={activeCategory.name}
              referrerPolicy="no-referrer"
              className="w-full h-full max-h-[260px] object-cover rounded-xl border"
              style={{ borderColor: 'rgba(255,255,255,0.2)' }}
            />
          </div>
        </div>

        {/* Category Product Grid */}
        {categoryProducts.length === 0 ? (
          <div
            className="p-12 rounded-xl border text-center space-y-3"
            style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
          >
            <FolderKanban className="w-8 h-8 mx-auto" style={{ color: 'var(--dbx-accent)' }} />
            <h2 className="font-display text-xl font-semibold" style={{ color: 'var(--dbx-text)' }}>
              Open Category Slot — Be the First Seller in {activeCategory.name}
            </h2>
            <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--dbx-text-muted)' }}>
              DesireBoxx scales each of the 100 categories to 100 authentic listings without fabricating fake products. Upload your genuine asset to launch this category.
            </p>
            <button
              type="button"
              onClick={() => navigate('seller_dashboard')}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              Upload Asset to This Category
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categoryProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            100 Digital Product Categories
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
            Target marketplace inventory: 100 categories × 100 listings = 10,000 verified digital assets.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--dbx-text-muted)' }}
          />
          <input
            type="search"
            aria-label="Filter 100 categories"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a category (e.g. React, 3D, Hindi)..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm bg-transparent"
            style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
          />
        </div>
      </div>

      {/* Group Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...CATEGORY_GROUPS].map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setSelectedGroup(g)}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
            style={
              selectedGroup === g
                ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                : {
                    backgroundColor: 'var(--dbx-surface)',
                    color: 'var(--dbx-text-muted)',
                    border: '1px solid var(--dbx-border)',
                  }
            }
          >
            {g}
          </button>
        ))}
      </div>

      {/* 100 Categories Grid with Distinct Per-Group Template Design Backdrops */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredCategories.map((cat) => {
          const backdrop = resolveBackdropForGroup(cat.groupName, 'auto');
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => navigate('category_detail', { categorySlug: cat.slug })}
              className="text-left rounded-xl border overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between"
              style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
            >
              {/* Bespoke Category Template Design Background Header */}
              <div
                className="relative h-24 w-full p-3 flex flex-col justify-between overflow-hidden"
                style={{
                  backgroundColor: backdrop.frameBg,
                  backgroundImage: backdrop.patternImage,
                  backgroundSize: backdrop.patternSize,
                }}
              >
                <div className="flex items-center justify-between text-[11px] font-mono-num relative z-10" style={{ color: backdrop.badgeText }}>
                  <span>#{String(cat.categoryNumber).padStart(3, '0')}</span>
                  <span className="truncate max-w-[140px] opacity-85">{backdrop.name}</span>
                </div>
                <div className="flex items-center gap-2 relative z-10">
                  <div
                    className="h-0.5 w-8 rounded-full"
                    style={{ backgroundColor: backdrop.accentLine }}
                  />
                  <span className="text-[11px] truncate opacity-90" style={{ color: backdrop.badgeText }}>
                    {cat.groupName}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                <h2 className="font-display text-base font-semibold" style={{ color: 'var(--dbx-text)' }}>
                  {cat.name}
                </h2>

                <div
                  className="pt-2 border-t flex items-center justify-between text-xs font-mono-num"
                  style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text-muted)' }}
                >
                  <span>{cat.activeListingsCount} live</span>
                  <span style={{ color: 'var(--dbx-accent)' }}>Target {cat.targetListings}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
