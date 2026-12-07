export interface CategorySpec {
  categoryNumber: number;
  slug: string;
  name: string;
  groupName: string;
  description: string;
  bannerImage: string;
  targetListings: number;
}

const RAW_100_CATEGORIES: Array<{ name: string; group: string }> = [
  { name: 'HTML Website Templates', group: 'Web & UI Templates' },
  { name: 'CSS Templates', group: 'Web & UI Templates' },
  { name: 'JavaScript Templates', group: 'Web & UI Templates' },
  { name: 'React Templates', group: 'Web & UI Templates' },
  { name: 'Next.js Templates', group: 'Web & UI Templates' },
  { name: 'WordPress Themes', group: 'Web & UI Templates' },
  { name: 'Shopify Themes', group: 'Web & UI Templates' },
  { name: 'Ecommerce Templates', group: 'Web & UI Templates' },
  { name: 'Landing Page Templates', group: 'Web & UI Templates' },
  { name: 'Portfolio Templates', group: 'Web & UI Templates' },
  { name: 'Business Website Templates', group: 'Web & UI Templates' },
  { name: 'SaaS Website Templates', group: 'Web & UI Templates' },
  { name: 'Mobile App UI Kits', group: 'Mobile & Cross-Platform' },
  { name: 'Android App Templates', group: 'Mobile & Cross-Platform' },
  { name: 'iOS App Templates', group: 'Mobile & Cross-Platform' },
  { name: 'Flutter Templates', group: 'Mobile & Cross-Platform' },
  { name: 'React Native Templates', group: 'Mobile & Cross-Platform' },
  { name: 'PHP Scripts', group: 'Code, Scripts & Systems' },
  { name: 'Node.js Scripts', group: 'Code, Scripts & Systems' },
  { name: 'Python Scripts', group: 'Code, Scripts & Systems' },
  { name: 'Laravel Projects', group: 'Code, Scripts & Systems' },
  { name: 'Website Source Codes', group: 'Code, Scripts & Systems' },
  { name: 'Full Website Projects', group: 'Code, Scripts & Systems' },
  { name: 'Admin Dashboard Templates', group: 'Code, Scripts & Systems' },
  { name: 'CRM Software', group: 'Business & Enterprise Software' },
  { name: 'ERP Software', group: 'Business & Enterprise Software' },
  { name: 'POS Software', group: 'Business & Enterprise Software' },
  { name: 'Inventory Management Software', group: 'Business & Enterprise Software' },
  { name: 'Accounting Templates', group: 'Business & Enterprise Software' },
  { name: 'Business Management Tools', group: 'Business & Enterprise Software' },
  { name: 'AI Website Tools', group: 'AI & Automation' },
  { name: 'AI Chatbot Templates', group: 'AI & Automation' },
  { name: 'AI Automation Workflows', group: 'AI & Automation' },
  { name: 'AI Prompt Packs', group: 'AI & Automation' },
  { name: 'ChatGPT Prompt Templates', group: 'AI & Automation' },
  { name: 'Gemini Prompt Templates', group: 'AI & Automation' },
  { name: 'Graphic Design Templates', group: 'Branding & Graphic Design' },
  { name: 'Logo Templates', group: 'Branding & Graphic Design' },
  { name: 'Brand Identity Kits', group: 'Branding & Graphic Design' },
  { name: 'Business Card Templates', group: 'Branding & Graphic Design' },
  { name: 'Social Media Templates', group: 'Branding & Graphic Design' },
  { name: 'Instagram Templates', group: 'Branding & Graphic Design' },
  { name: 'YouTube Templates', group: 'Branding & Graphic Design' },
  { name: 'Presentation Templates', group: 'Presentations & Documents' },
  { name: 'PowerPoint Templates', group: 'Presentations & Documents' },
  { name: 'Canva Templates', group: 'Presentations & Documents' },
  { name: 'Infographic Templates', group: 'Presentations & Documents' },
  { name: 'Resume Templates', group: 'Presentations & Documents' },
  { name: 'CV Templates', group: 'Presentations & Documents' },
  { name: 'Invoice Templates', group: 'Presentations & Documents' },
  { name: 'Excel Templates', group: 'Productivity & Planners' },
  { name: 'Google Sheets Templates', group: 'Productivity & Planners' },
  { name: 'Notion Templates', group: 'Productivity & Planners' },
  { name: 'Project Management Templates', group: 'Productivity & Planners' },
  { name: 'Digital Planners', group: 'Productivity & Planners' },
  { name: 'Printable Planners', group: 'Productivity & Planners' },
  { name: 'Educational PDFs', group: 'Education & Learning' },
  { name: 'E-books', group: 'Education & Learning' },
  { name: 'Online Course Materials', group: 'Education & Learning' },
  { name: 'Worksheets', group: 'Education & Learning' },
  { name: "Children's Learning Materials", group: 'Education & Learning' },
  { name: 'Hindi Learning PDFs', group: 'Education & Learning' },
  { name: 'Language Learning Resources', group: 'Education & Learning' },
  { name: 'Mathematics Worksheets', group: 'Education & Learning' },
  { name: 'Science Learning Resources', group: 'Education & Learning' },
  { name: 'Stock Photos', group: 'Visual Media, 3D & CAD' },
  { name: 'Digital Illustrations', group: 'Visual Media, 3D & CAD' },
  { name: 'Vector Graphics', group: 'Visual Media, 3D & CAD' },
  { name: 'SVG Icons', group: 'Visual Media, 3D & CAD' },
  { name: 'Icon Packs', group: 'Visual Media, 3D & CAD' },
  { name: '3D Models', group: 'Visual Media, 3D & CAD' },
  { name: '3D Assets', group: 'Visual Media, 3D & CAD' },
  { name: 'CAD Designs', group: 'Visual Media, 3D & CAD' },
  { name: 'Architecture Plans', group: 'Visual Media, 3D & CAD' },
  { name: 'Interior Design Resources', group: 'Visual Media, 3D & CAD' },
  { name: 'Video Templates', group: 'Video, Motion & Audio' },
  { name: 'Motion Graphics', group: 'Video, Motion & Audio' },
  { name: 'Animation Assets', group: 'Video, Motion & Audio' },
  { name: 'Video Editing Presets', group: 'Video, Motion & Audio' },
  { name: 'LUT Color Presets', group: 'Video, Motion & Audio' },
  { name: 'Audio Effects', group: 'Video, Motion & Audio' },
  { name: 'Sound Effects', group: 'Video, Motion & Audio' },
  { name: 'Royalty-Free Music', group: 'Video, Motion & Audio' },
  { name: 'Podcast Templates', group: 'Video, Motion & Audio' },
  { name: 'Photography Presets', group: 'Photography & Creative Tools' },
  { name: 'Lightroom Presets', group: 'Photography & Creative Tools' },
  { name: 'Photoshop Actions', group: 'Photography & Creative Tools' },
  { name: 'Photoshop Brushes', group: 'Photography & Creative Tools' },
  { name: 'Fonts and Typography', group: 'Photography & Creative Tools' },
  { name: 'Digital Art Resources', group: 'Photography & Creative Tools' },
  { name: 'Game Assets', group: 'Gaming, Web3 & Growth' },
  { name: 'Game UI Kits', group: 'Gaming, Web3 & Growth' },
  { name: 'Unity Assets', group: 'Gaming, Web3 & Growth' },
  { name: 'Unreal Engine Assets', group: 'Gaming, Web3 & Growth' },
  { name: 'Blockchain Development Tools', group: 'Gaming, Web3 & Growth' },
  { name: 'Web3 Templates', group: 'Gaming, Web3 & Growth' },
  { name: 'Cybersecurity Learning Resources', group: 'Gaming, Web3 & Growth' },
  { name: 'Digital Marketing Resources', group: 'Gaming, Web3 & Growth' },
  { name: 'SEO Tools and Templates', group: 'Gaming, Web3 & Growth' },
  { name: 'Business Startup Digital Kits', group: 'Gaming, Web3 & Growth' },
];

export const GENERATED_ASSET_IMAGES = {
  hero: '/src/assets/images/hero_marketplace_showcase_1796525828612.jpg',
  webTemplates: '/src/assets/images/category_web_templates_1796525828724.jpg',
  codeSoftware: '/src/assets/images/category_code_software_1796525829752.jpg',
  graphics3d: '/src/assets/images/category_graphics_3d_1796525829702.jpg',
  aiAutomation: '/src/assets/images/category_ai_automation_1796525831023.jpg',
  globalCreators: '/src/assets/images/ad_global_creators_1796525830487.jpg',
  femalePresenter: '/src/assets/images/ad_female_presenter_1796526389826.jpg',
  saasMinimal: '/src/assets/images/tpl_bg_saas_minimal_1796661270287.jpg',
  mobileFintech: '/src/assets/images/tpl_bg_mobile_fintech_1796661271327.jpg',
  editorialBrand: '/src/assets/images/tpl_bg_editorial_brand_1796661270901.jpg',
  eduWorkbook: '/src/assets/images/tpl_bg_edu_workbook_1796661271375.jpg',
  motionStudio: '/src/assets/images/tpl_bg_motion_studio_1796661271185.jpg',
  architectureCad: '/src/assets/images/tpl_bg_architecture_cad_1796661272212.jpg',
} as const;

export function pickBannerForGroup(group: string, categoryNumber = 1): string {
  switch (group) {
    case 'Web & UI Templates':
      return categoryNumber % 2 === 0
        ? GENERATED_ASSET_IMAGES.saasMinimal
        : GENERATED_ASSET_IMAGES.webTemplates;
    case 'Mobile & Cross-Platform':
      return GENERATED_ASSET_IMAGES.mobileFintech;
    case 'Code, Scripts & Systems':
      return GENERATED_ASSET_IMAGES.codeSoftware;
    case 'Business & Enterprise Software':
      return categoryNumber % 2 === 0
        ? GENERATED_ASSET_IMAGES.saasMinimal
        : GENERATED_ASSET_IMAGES.codeSoftware;
    case 'AI & Automation':
      return GENERATED_ASSET_IMAGES.aiAutomation;
    case 'Branding & Graphic Design':
      return GENERATED_ASSET_IMAGES.editorialBrand;
    case 'Presentations & Documents':
      return categoryNumber % 2 === 0
        ? GENERATED_ASSET_IMAGES.editorialBrand
        : GENERATED_ASSET_IMAGES.saasMinimal;
    case 'Productivity & Planners':
      return GENERATED_ASSET_IMAGES.eduWorkbook;
    case 'Education & Learning':
      return GENERATED_ASSET_IMAGES.eduWorkbook;
    case 'Visual Media, 3D & CAD':
      return categoryNumber % 2 === 0
        ? GENERATED_ASSET_IMAGES.architectureCad
        : GENERATED_ASSET_IMAGES.graphics3d;
    case 'Video, Motion & Audio':
      return GENERATED_ASSET_IMAGES.motionStudio;
    case 'Photography & Creative Tools':
      return categoryNumber % 2 === 0
        ? GENERATED_ASSET_IMAGES.editorialBrand
        : GENERATED_ASSET_IMAGES.motionStudio;
    case 'Gaming, Web3 & Growth':
    default:
      return categoryNumber % 2 === 0
        ? GENERATED_ASSET_IMAGES.mobileFintech
        : GENERATED_ASSET_IMAGES.graphics3d;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const ALL_100_CATEGORIES: CategorySpec[] = RAW_100_CATEGORIES.map((item, idx) => ({
  categoryNumber: idx + 1,
  slug: slugify(item.name),
  name: item.name,
  groupName: item.group,
  description: `Curated digital downloads, source packages, and commercial-ready assets in ${item.name}. Target marketplace capacity: 100 verified listings.`,
  bannerImage: pickBannerForGroup(item.group, idx + 1),
  targetListings: 100,
}));

export const CATEGORY_GROUPS = Array.from(new Set(RAW_100_CATEGORIES.map((c) => c.group)));

export interface CompetitorRow {
  platform: string;
  isDesireBoxx?: boolean;
  dataBasis: 'Publicly Verified Overview' | 'DesireBoxx Proposed Architecture';
  marketplaceFocus: string;
  digitalProductAvailability: string;
  websiteSourceCodeSelling: string;
  sellerDashboardAndAnalytics: string;
  withdrawalAndGlobalPayments: string;
  feesAndCommissions: string;
  productDiscoveryAndBuyerUx: string;
}

export const COMPETITOR_MATRIX: CompetitorRow[] = [
  {
    platform: 'DesireBoxx',
    isDesireBoxx: true,
    dataBasis: 'DesireBoxx Proposed Architecture',
    marketplaceFocus: 'Unified global digital assets, website source code, SaaS kits, graphics & AI workflows',
    digitalProductAvailability: '100 dedicated digital categories (10,000-listing target architecture)',
    websiteSourceCodeSelling: 'Core focus: HTML/React/Next.js, Laravel, Node.js, CRM/ERP & full projects',
    sellerDashboardAndAnalytics: 'Built-in sales charts, first-sale tracker, coupon builder & payout ledger',
    withdrawalAndGlobalPayments: 'Razorpay, Stripe, PayPal, PayU, UPI & SWIFT/Bank Transfers; configurable payout threshold',
    feesAndCommissions: '2.9% introductory first-sale commission; 5.4% standard rate; transparent fee breakdown',
    productDiscoveryAndBuyerUx: '100-category taxonomy, multi-currency, multi-language & AI-assisted matching',
  },
  {
    platform: 'Amazon',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'General physical retail e-commerce with Kindle/digital media verticals',
    digitalProductAvailability: 'Primarily physical goods; limited digital categories (Kindle, software keys)',
    websiteSourceCodeSelling: 'Not designed for independent developer source code or template licensing',
    sellerDashboardAndAnalytics: 'Seller Central focused on physical inventory, fulfillment & FBA logistics',
    withdrawalAndGlobalPayments: 'Bank disbursements on regional schedules; broad consumer card coverage',
    feesAndCommissions: 'Category-based referral fees plus fulfillment/FBA fees (varies by category/region)',
    productDiscoveryAndBuyerUx: 'Mass-market search optimized for consumer physical SKUs',
  },
  {
    platform: 'Etsy',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Handmade goods, vintage items, craft supplies & printable digital downloads',
    digitalProductAvailability: 'Strong for printables, planners & SVG craft files; limited software',
    websiteSourceCodeSelling: 'Not built for production software scripts, full-stack source code, or SaaS kits',
    sellerDashboardAndAnalytics: 'Shop Manager with listing stats and basic traffic analytics',
    withdrawalAndGlobalPayments: 'Etsy Payments in supported countries via bank deposit',
    feesAndCommissions: 'Per-listing fee plus transaction and payment processing fees (see Etsy published schedule)',
    productDiscoveryAndBuyerUx: 'Craft & aesthetic search; mixed physical and digital results',
  },
  {
    platform: 'eBay',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Consumer-to-consumer auctions and fixed-price physical goods marketplace',
    digitalProductAvailability: 'Restricted digitally delivered goods policy for most seller tiers',
    websiteSourceCodeSelling: 'Not built for versioned digital code distribution or license key delivery',
    sellerDashboardAndAnalytics: 'Seller Hub tailored to shipping labels, returns & physical inventory',
    withdrawalAndGlobalPayments: 'Managed payouts to linked checking accounts',
    feesAndCommissions: 'Final value fees + per-order fees varying by category',
    productDiscoveryAndBuyerUx: 'Condition-based auction/buy-it-now filters',
  },
  {
    platform: 'Fiverr',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Freelance custom services marketplace (gig-based time & deliverables)',
    digitalProductAvailability: 'Custom client work rather than instant off-the-shelf digital product catalog',
    websiteSourceCodeSelling: 'Custom contract development rather than scalable multi-buyer template store',
    sellerDashboardAndAnalytics: 'Gig order queue, response metrics & freelancer level tracking',
    withdrawalAndGlobalPayments: 'PayPal, Payoneer, bank transfer after clearing period',
    feesAndCommissions: 'Service commission on completed gig orders per Fiverr Terms of Service',
    productDiscoveryAndBuyerUx: 'Service gig search with turnaround tiers rather than instant asset download',
  },
  {
    platform: 'Envato Market',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Creative digital assets umbrella (themes, code, video, audio, graphics)',
    digitalProductAvailability: 'Broad creative digital catalog across specialized sub-sites',
    websiteSourceCodeSelling: 'Split across separate sub-marketplaces rather than one unified cart/dashboard',
    sellerDashboardAndAnalytics: 'Author dashboard with statement exports across Envato properties',
    withdrawalAndGlobalPayments: 'PayPal, Payoneer, SWIFT payouts on monthly schedules',
    feesAndCommissions: 'Exclusivity-dependent author fee structure plus buyer fees (per Envato terms)',
    productDiscoveryAndBuyerUx: 'Separate sub-sites per asset type',
  },
  {
    platform: 'Creative Market',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Curated graphic design, fonts, Canva/social templates & illustrations',
    digitalProductAvailability: 'Strong in design, typography & branding; minimal backend source code',
    websiteSourceCodeSelling: 'Rarely covers Node.js, Python, Laravel, or full-stack SaaS systems',
    sellerDashboardAndAnalytics: 'Shop stats & payout summaries for approved design shops',
    withdrawalAndGlobalPayments: 'Payouts via supported processors on scheduled cycles',
    feesAndCommissions: 'Platform commission per Creative Market shop terms',
    productDiscoveryAndBuyerUx: 'Design-first visual browsing with curated collections',
  },
  {
    platform: 'Gumroad',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Direct-to-audience creator storefront links for indie e-books, courses & files',
    digitalProductAvailability: 'Flexible file hosting for individual creators',
    websiteSourceCodeSelling: 'Creators must drive their own traffic; limited marketplace category depth',
    sellerDashboardAndAnalytics: 'Simple sales totals, audience email updates & license keys',
    withdrawalAndGlobalPayments: 'Stripe/PayPal payouts where supported',
    feesAndCommissions: 'Flat platform fee + payment processing (per Gumroad pricing page)',
    productDiscoveryAndBuyerUx: 'Primarily creator-driven links rather than deep multi-vertical storefront discovery',
  },
  {
    platform: 'ThemeForest',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Website themes & HTML/WordPress/CMS templates (Envato sub-site)',
    digitalProductAvailability: 'Focused strictly on web themes/UI templates',
    websiteSourceCodeSelling: 'Web frontend/CMS themes only (excludes backend scripts, e-books, 3D, audio)',
    sellerDashboardAndAnalytics: 'Envato author statements & item review queue',
    withdrawalAndGlobalPayments: 'Envato payout channels (PayPal, Payoneer, SWIFT)',
    feesAndCommissions: 'Envato exclusivity-tiered author fee + buyer fee structure',
    productDiscoveryAndBuyerUx: 'Template live preview & technical compatibility filters',
  },
  {
    platform: 'CodeCanyon',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Scripts, plugins & mobile code snippets (Envato sub-site)',
    digitalProductAvailability: 'Focused strictly on code scripts and plugins',
    websiteSourceCodeSelling: 'Strong for scripts/plugins; excludes graphics, educational PDFs, 3D & audio',
    sellerDashboardAndAnalytics: 'Envato author dashboard & support comment threads',
    withdrawalAndGlobalPayments: 'Envato payout channels (PayPal, Payoneer, SWIFT)',
    feesAndCommissions: 'Envato exclusivity-tiered author fee + buyer fee structure',
    productDiscoveryAndBuyerUx: 'Technical stack filters for developers',
  },
  {
    platform: 'Shopify Marketplace',
    dataBasis: 'Publicly Verified Overview',
    marketplaceFocus: 'Apps & themes exclusively built for Shopify merchant stores',
    digitalProductAvailability: 'Strictly scoped to Shopify ecosystem extensions and themes',
    websiteSourceCodeSelling: 'No general source code, React/Next.js apps, Python tools, or non-Shopify assets',
    sellerDashboardAndAnalytics: 'Partner Dashboard for Shopify app/theme install metrics',
    withdrawalAndGlobalPayments: 'Shopify Partner payouts on bi-weekly cycles',
    feesAndCommissions: 'Shopify Partner revenue share terms for themes/apps',
    productDiscoveryAndBuyerUx: 'Merchant-focused app store discovery',
  },
];

export interface SearchFilterOptions {
  query?: string;
  categorySlug?: string;
  groupName?: string;
  allowedGroups?: string[];
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest';
  onlyFeatured?: boolean;
  onlyFlashSale?: boolean;
}

export function filterAndSortProducts<
  T extends {
    title: string;
    summary: string;
    categorySlug?: string;
    groupName?: string;
    priceUsd: number;
    discountPercent?: number;
    ratingAvg?: number;
    isFeatured?: boolean;
    isFlashSale?: boolean;
    createdAt?: string | Date;
  }
>(items: T[], opts: SearchFilterOptions): T[] {
  const q = (opts.query ?? '').trim().toLowerCase();

  const effectivePrice = (p: T) =>
    p.discountPercent ? p.priceUsd * (1 - p.discountPercent / 100) : p.priceUsd;

  const filtered = items.filter((item) => {
    if (q) {
      const hay = `${item.title} ${item.summary} ${item.categorySlug ?? ''} ${item.groupName ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (opts.categorySlug && item.categorySlug !== opts.categorySlug) return false;
    if (opts.groupName && item.groupName !== opts.groupName) return false;
    if (opts.allowedGroups && opts.allowedGroups.length > 0 && (!item.groupName || !opts.allowedGroups.includes(item.groupName))) {
      return false;
    }
    if (opts.onlyFeatured && !item.isFeatured) return false;
    if (opts.onlyFlashSale && !item.isFlashSale) return false;
    const price = effectivePrice(item);
    if (opts.minPrice !== undefined && price < opts.minPrice) return false;
    if (opts.maxPrice !== undefined && price > opts.maxPrice) return false;
    return true;
  });

  const sorted = [...filtered];
  switch (opts.sortBy) {
    case 'price_asc':
      sorted.sort((a, b) => effectivePrice(a) - effectivePrice(b));
      break;
    case 'price_desc':
      sorted.sort((a, b) => effectivePrice(b) - effectivePrice(a));
      break;
    case 'rating':
      sorted.sort((a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0));
      break;
    case 'newest':
      sorted.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
      break;
  }
  return sorted;
}

export type LanguageCode = 'en' | 'hi' | 'es' | 'fr' | 'de';

export const UI_TRANSLATIONS: Record<
  LanguageCode,
  {
    tagline: string;
    heroTitle: string;
    heroSubtitle: string;
    exploreCatalog: string;
    becomeSeller: string;
    watchFilm: string;
  }
> = {
  en: {
    tagline: 'Buy, Sell, Create, Earn and Grow Globally.',
    heroTitle: 'Your Digital World. Your Marketplace. Your Opportunity.',
    heroSubtitle:
      'Discover source code, website templates, AI workflows, and design kits from verified creators worldwide—with a 2.9% introductory first-sale commission.',
    exploreCatalog: 'Explore Marketplace',
    becomeSeller: 'Start Selling at 2.9%',
    watchFilm: 'Watch 15s Brand Film',
  },
  hi: {
    tagline: 'दुनिया भर में खरीदें, बेचें, बनाएं, कमाएं और आगे बढ़ें।',
    heroTitle: 'आपकी डिजिटल दुनिया। आपका मार्केटप्लेस। आपका अवसर।',
    heroSubtitle:
      'वेबसाइट टेम्प्लेट, सोर्स कोड, AI वर्कफ़्लो और डिजिटल एसेट्स खरीदें और बेचें—पहली सफल बिक्री पर केवल 2.9% कमीशन।',
    exploreCatalog: 'मार्केटप्लेस देखें',
    becomeSeller: '2.9% से बेचना शुरू करें',
    watchFilm: '15 सेकंड की फिल्म देखें',
  },
  es: {
    tagline: 'Compra, vende, crea, gana y crece globalmente.',
    heroTitle: 'Tu Mundo Digital. Tu Mercado. Tu Oportunidad.',
    heroSubtitle:
      'Explora código fuente, plantillas web, flujos de IA y activos digitales de creadores verificados con solo 2.9% en tu primera venta.',
    exploreCatalog: 'Explorar Mercado',
    becomeSeller: 'Vender al 2.9%',
    watchFilm: 'Ver Anuncio de 15s',
  },
  fr: {
    tagline: 'Achetez, vendez, créez, gagnez et évoluez à l’échelle mondiale.',
    heroTitle: 'Votre Monde Numérique. Votre Place de Marché. Votre Opportunité.',
    heroSubtitle:
      'Découvrez des modèles web, codes sources, workflows IA et kits graphiques avec 2,9 % de commission sur votre première vente.',
    exploreCatalog: 'Explorer le Catalogue',
    becomeSeller: 'Vendre à 2,9 %',
    watchFilm: 'Voir le Film 15s',
  },
  de: {
    tagline: 'Weltweit kaufen, verkaufen, erstellen, verdienen und wachsen.',
    heroTitle: 'Deine Digitale Welt. Dein Marktplatz. Deine Chance.',
    heroSubtitle:
      'Entdecke Website-Templates, Quellcode, KI-Workflows und Design-Assets mit nur 2,9 % Provision beim ersten erfolgreichen Verkauf.',
    exploreCatalog: 'Marktplatz entdecken',
    becomeSeller: 'Für 2,9 % verkaufen',
    watchFilm: '15s Spot ansehen',
  },
};
