import React, { useState } from 'react';
import { Layers, ShoppingBag, Star } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext.tsx';
import type { ProductRecord } from '../types.ts';
import { formatCurrency } from '../utils/commission.ts';
import { resolveBackdropForGroup, type TemplateBackdropId } from '../utils/templateBackgrounds.ts';

interface ProductCardProps {
  product: ProductRecord;
  backdropOverride?: TemplateBackdropId;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, backdropOverride = 'auto' }) => {
  const { navigate, addToCart, currency } = useMarketplace();
  const [imgFailed, setImgFailed] = useState(false);

  const effectiveUsd =
    product.discountPercent > 0
      ? product.priceUsd * (1 - product.discountPercent / 100)
      : product.priceUsd;

  const backdrop = resolveBackdropForGroup(product.groupName, backdropOverride);

  return (
    <article
      className="group rounded-xl border overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
      style={{
        backgroundColor: 'var(--dbx-surface)',
        borderColor: 'var(--dbx-border)',
      }}
    >
      {/* Product 4:3 Visual framed inside its Category / Template Design Background */}
      <button
        type="button"
        onClick={() => navigate('product_detail', { productSlug: product.slug })}
        className="relative aspect-[4/3] w-full overflow-hidden text-left cursor-pointer p-2.5"
        style={{
          backgroundColor: backdrop.frameBg,
          backgroundImage: backdrop.patternImage,
          backgroundSize: backdrop.patternSize,
        }}
      >
        <div
          className="relative w-full h-full rounded-lg overflow-hidden border"
          style={{ borderColor: 'rgba(255,255,255,0.16)' }}
        >
          {!imgFailed && product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
              <Layers className="w-8 h-8 mb-2" style={{ color: backdrop.accentLine }} />
              <span className="text-xs font-medium" style={{ color: backdrop.badgeText }}>
                {product.categoryName}
              </span>
            </div>
          )}

          {/* Bottom measured gradient scrim + subtle template design caption */}
          <div
            className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 flex items-center justify-between text-[11px] font-medium"
            style={{
              background: 'linear-gradient(to top, rgba(12,12,14,0.82), rgba(12,12,14,0.0))',
              color: '#f3f4f6',
            }}
          >
            <span className="truncate">{backdrop.name}</span>
            <span className="font-mono-num shrink-0 opacity-90">{product.fileFormat}</span>
          </div>
        </div>
      </button>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          {/* Unboxed Zero-Pill Metadata */}
          <div
            className="flex flex-wrap items-center gap-1.5 text-xs"
            style={{ color: 'var(--dbx-text-muted)' }}
          >
            <span className="truncate max-w-[160px]">{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{product.isDemo ? 'Demo Listing' : 'Creator Asset'}</span>
            {product.sellerKycStatus === 'verified' && !product.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Verified Seller</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('product_detail', { productSlug: product.slug })}
            className="text-left block w-full cursor-pointer"
          >
            <h3
              className="font-display text-base font-semibold leading-snug line-clamp-1 group-hover:underline underline-offset-4"
              style={{ color: 'var(--dbx-text)' }}
            >
              {product.title}
            </h3>
          </button>

          <p className="text-sm line-clamp-2 leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
            {product.summary}
          </p>
        </div>

        <div className="pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--dbx-border)' }}>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-base font-bold" style={{ color: 'var(--dbx-text)' }}>
                {formatCurrency(effectiveUsd, currency)}
              </span>
              {product.discountPercent > 0 && (
                <span
                  className="font-mono-num text-xs line-through"
                  style={{ color: 'var(--dbx-text-muted)' }}
                >
                  {formatCurrency(product.priceUsd, currency)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs mt-0.5" style={{ color: 'var(--dbx-text-muted)' }}>
              <Star className="w-3 h-3" style={{ color: 'var(--dbx-accent)' }} />
              <span className="tabular-nums">
                {product.reviewCount > 0 ? `${product.ratingAvg} (${product.reviewCount})` : 'New listing'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.groupName}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => addToCart(product)}
            aria-label={`Add ${product.title} to cart`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--dbx-accent)',
              color: 'var(--dbx-accent-ink)',
            }}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
};
