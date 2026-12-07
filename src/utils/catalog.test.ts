import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_100_CATEGORIES,
  CATEGORY_GROUPS,
  COMPETITOR_MATRIX,
  filterAndSortProducts,
} from './catalog';
import {
  CATALOG_COLLECTIONS,
  TEMPLATE_BACKDROPS,
  resolveBackdropForGroup,
} from './templateBackgrounds';

test('contains all 100 unique digital product categories with target 100 listings each', () => {
  assert.equal(ALL_100_CATEGORIES.length, 100);
  const slugs = new Set(ALL_100_CATEGORIES.map((c) => c.slug));
  const numbers = new Set(ALL_100_CATEGORIES.map((c) => c.categoryNumber));
  const banners = new Set(ALL_100_CATEGORIES.map((c) => c.bannerImage));
  assert.equal(slugs.size, 100);
  assert.equal(numbers.size, 100);
  assert.ok(banners.size >= 8, `Expected at least 8 distinct category banners, got ${banners.size}`);
  const totalTarget = ALL_100_CATEGORIES.reduce((acc, c) => acc + c.targetListings, 0);
  assert.equal(totalTarget, 10000);
});

test('includes DesireBoxx plus all 10 named competitors with verified vs proposed attribution', () => {
  assert.equal(COMPETITOR_MATRIX.length, 11);
  const names = COMPETITOR_MATRIX.map((r) => r.platform);
  for (const expected of [
    'DesireBoxx',
    'Amazon',
    'Etsy',
    'eBay',
    'Fiverr',
    'Envato Market',
    'Creative Market',
    'Gumroad',
    'ThemeForest',
    'CodeCanyon',
    'Shopify Marketplace',
  ]) {
    assert.ok(names.includes(expected), `Missing ${expected}`);
  }
});

test('filters and sorts products by query, category, collection groups, and discounted price', () => {
  const sample = [
    {
      title: 'Apex SaaS Next.js Kit',
      summary: 'Production SaaS template',
      categorySlug: 'nextjs-templates',
      groupName: 'Web & UI Templates',
      priceUsd: 80,
      discountPercent: 25, // effective 60
      ratingAvg: 4.9,
      isFeatured: true,
    },
    {
      title: 'Minimal Portfolio HTML',
      summary: 'Clean editorial portfolio',
      categorySlug: 'html-website-templates',
      groupName: 'Web & UI Templates',
      priceUsd: 29,
      discountPercent: 0,
      ratingAvg: 4.5,
      isFeatured: false,
    },
    {
      title: 'Tungsten Cinema LUT Pack',
      summary: 'Film LUT presets',
      categorySlug: 'lut-color-presets',
      groupName: 'Video, Motion & Audio',
      priceUsd: 36,
      discountPercent: 0,
      ratingAvg: 4.8,
      isFeatured: true,
    },
  ];

  const byQuery = filterAndSortProducts(sample, { query: 'saas' });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].title, 'Apex SaaS Next.js Kit');

  const byGroupCollection = filterAndSortProducts(sample, {
    allowedGroups: ['Video, Motion & Audio'],
  });
  assert.equal(byGroupCollection.length, 1);
  assert.equal(byGroupCollection[0].title, 'Tungsten Cinema LUT Pack');

  const sortedAsc = filterAndSortProducts(sample, { sortBy: 'price_asc' });
  assert.equal(sortedAsc[0].title, 'Minimal Portfolio HTML');
});

test('resolves distinct template design backgrounds per category group and override', () => {
  const resolvedIds = new Set(CATEGORY_GROUPS.map((g) => resolveBackdropForGroup(g, 'auto').id));
  assert.equal(resolvedIds.size, Object.keys(TEMPLATE_BACKDROPS).length);

  const forced = resolveBackdropForGroup('Web & UI Templates', 'architectural_cad');
  assert.equal(forced.id, 'architectural_cad');
  assert.ok(CATALOG_COLLECTIONS.length >= 5);
});
