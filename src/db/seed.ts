import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { categories, platformSettings, products, users } from './schema.ts';
import { ALL_100_CATEGORIES, GENERATED_ASSET_IMAGES, slugify } from '../utils/catalog.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Database seed error:', err);
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Ensure platform settings exist
  const [{ value: settingsCount }] = await db.select({ value: count() }).from(platformSettings);
  if (settingsCount === 0) {
    await db.insert(platformSettings).values({
      firstSaleCommissionRate: 2.9,
      standardCommissionRate: 5.4,
      minWithdrawalAmount: 25.0,
      taxRatePercent: 0.0,
      announcementBanner:
        'Launch Offer: First eligible seller sale is only 2.9% commission (5.4% standard thereafter).',
      adCampaignEnabled: true,
    });
  }

  // 2. Ensure all 100 digital product categories exist & keep distinct banners synced
  const existingCats = await db.select().from(categories);
  if (existingCats.length < 100) {
    await db
      .insert(categories)
      .values(
        ALL_100_CATEGORIES.map((c) => ({
          categoryNumber: c.categoryNumber,
          slug: c.slug,
          name: c.name,
          groupName: c.groupName,
          description: c.description,
          bannerImage: c.bannerImage,
          targetListings: c.targetListings,
        }))
      )
      .onConflictDoNothing();
  } else {
    const existingBannerBySlug = new Map(existingCats.map((c) => [c.slug, c.bannerImage]));
    for (const c of ALL_100_CATEGORIES) {
      if (existingBannerBySlug.get(c.slug) !== c.bannerImage) {
        await db
          .update(categories)
          .set({ bannerImage: c.bannerImage })
          .where(eq(categories.slug, c.slug));
      }
    }
  }

  // 3. Ensure clearly-labelled Demo Catalog Studio account & varied demo products exist
  const [demoStudio] = await db
    .insert(users)
    .values({
      uid: 'demo-studio-official',
      email: 'demo-catalog@desireboxx.example',
      name: 'DesireBoxx Demo Catalog',
      role: 'seller',
      bio: 'Official clearly-labelled demonstration catalog showcasing asset formats across DesireBoxx categories until real creators upload their listings.',
      country: 'Global',
      emailVerified: true,
      kycStatus: 'verified',
      referralCode: 'DBX-DEMO01',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { name: 'DesireBoxx Demo Catalog' },
    })
    .returning();

  const allCats = await db.select().from(categories);
  const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

  const demoCatalogSpecs = [
    {
      categorySlug: 'nextjs-templates',
      title: 'Apex SaaS Starter Kit (Demo Listing)',
      summary: 'Full-stack Next.js 15 & Tailwind CSS SaaS marketing + billing boilerplate.',
      description:
        'Clearly labelled demonstration listing showing a Next.js template package with responsive pricing matrices, authentication layout, and modular UI components.',
      features: ['App Router Architecture', 'Responsive Grid System', 'TypeScript Strict Types', 'Dark & Light Tokens'],
      priceUsd: 59,
      discountPercent: 15,
      fileFormat: 'ZIP (TSX + CSS)',
      fileSize: '18.2 MB',
      compatibility: 'Next.js 15, React 19, Tailwind v4',
      version: '2.4.0',
      imageUrl: GENERATED_ASSET_IMAGES.saasMinimal,
      isFeatured: true,
      isFlashSale: true,
    },
    {
      categorySlug: 'react-templates',
      title: 'Meridian Analytics Console UI (Demo Listing)',
      summary: 'Enterprise React 19 dashboard template with tabular data tables and SVG charts.',
      description:
        'Clearly labelled demonstration listing for a production React dashboard featuring multi-role sidebar navigation, tabular numeric reporting, and exportable views.',
      features: ['32 Modular Components', 'Tabular Financials', 'Accessible Keyboard Nav', 'Zero External CSS Bloat'],
      priceUsd: 49,
      discountPercent: 0,
      fileFormat: 'ZIP (React + TS)',
      fileSize: '14.6 MB',
      compatibility: 'React 19, Vite 8, TypeScript',
      version: '1.8.0',
      imageUrl: GENERATED_ASSET_IMAGES.webTemplates,
      isFeatured: true,
      isFlashSale: false,
    },
    {
      categorySlug: 'crm-software',
      title: 'NexusFlow Modular CRM Source (Demo Listing)',
      summary: 'Self-hosted Node.js + PostgreSQL pipeline CRM with lead scoring and invoicing.',
      description:
        'Clearly labelled demonstration listing showcasing full-stack business CRM source code with role permissions, REST endpoints, and PostgreSQL schema.',
      features: ['Node.js + Express API', 'PostgreSQL Drizzle Schema', 'Pipeline Kanban', 'CSV Export Engine'],
      priceUsd: 129,
      discountPercent: 20,
      fileFormat: 'ZIP (Full Source)',
      fileSize: '31.5 MB',
      compatibility: 'Node.js 22, PostgreSQL 16',
      version: '3.1.0',
      imageUrl: GENERATED_ASSET_IMAGES.codeSoftware,
      isFeatured: true,
      isFlashSale: true,
    },
    {
      categorySlug: 'ai-automation-workflows',
      title: 'OmniFlow AI Support & Triage Pack (Demo Listing)',
      summary: '24 structured workflow blueprints and Gemini API server orchestration templates.',
      description:
        'Clearly labelled demonstration listing containing verified server-side AI automation pipelines for customer support routing, summarization, and structured JSON extraction.',
      features: ['24 Workflow Blueprints', 'Structured Schema Prompts', 'Server-Side SDK Hooks', 'Deployment Guide'],
      priceUsd: 39,
      discountPercent: 0,
      fileFormat: 'JSON + Markdown Bundle',
      fileSize: '4.8 MB',
      compatibility: 'Gemini API, Node.js, n8n',
      version: '1.2.0',
      imageUrl: GENERATED_ASSET_IMAGES.aiAutomation,
      isFeatured: true,
      isFlashSale: false,
    },
    {
      categorySlug: 'brand-identity-kits',
      title: 'Aurelia Editorial Brand System (Demo Listing)',
      summary: 'Complete logo suite, typography specimens, stationery, and brand guidelines.',
      description:
        'Clearly labelled demonstration listing of a luxury brand identity kit including vector marks, print-ready business cards, and comprehensive visual usage guidelines.',
      features: ['Vector SVG & EPS', 'Typography Guidelines', 'Print-Ready Stationery', 'Social Kit Included'],
      priceUsd: 44,
      discountPercent: 10,
      fileFormat: 'SVG + Figma + PDF',
      fileSize: '64.0 MB',
      compatibility: 'Figma, Illustrator, Affinity',
      version: '1.5.0',
      imageUrl: GENERATED_ASSET_IMAGES.editorialBrand,
      isFeatured: true,
      isFlashSale: false,
    },
    {
      categorySlug: 'mobile-app-ui-kits',
      title: 'Veloce Fintech & Wallet UI Kit (Demo Listing)',
      summary: '65+ responsive mobile screens for multi-currency wallets and payout flows.',
      description:
        'Clearly labelled demonstration listing of a comprehensive mobile UI kit designed for financial, marketplace, and SaaS iOS/Android applications.',
      features: ['65+ Auto-Layout Screens', 'Dark & Light Variants', 'Icon System Included', 'Design Tokens JSON'],
      priceUsd: 42,
      discountPercent: 15,
      fileFormat: 'FIG + SVG',
      fileSize: '47.2 MB',
      compatibility: 'Figma, Flutter, React Native',
      version: '2.1.0',
      imageUrl: GENERATED_ASSET_IMAGES.mobileFintech,
      isFeatured: true,
      isFlashSale: true,
    },
    {
      categorySlug: 'hindi-learning-pdfs',
      title: 'Devanagari & Conversational Hindi Workbook (Demo Listing)',
      summary: 'Printable 140-page illustrated Hindi script and vocabulary learning pack.',
      description:
        'Clearly labelled demonstration listing of an educational Hindi learning PDF workbook with stroke-order guides, phonetic drills, and audio pronunciation notes.',
      features: ['140 Printable Pages', 'Stroke-Order Practice', 'Bilingual Vocabulary', 'Classroom License'],
      priceUsd: 19,
      discountPercent: 0,
      fileFormat: 'PDF (Print + Tablet)',
      fileSize: '28.5 MB',
      compatibility: 'Adobe Reader, GoodNotes, Print',
      version: '1.0.0',
      imageUrl: GENERATED_ASSET_IMAGES.eduWorkbook,
      isFeatured: false,
      isFlashSale: false,
    },
    {
      categorySlug: 'lut-color-presets',
      title: 'Tungsten Cinema LUT & Motion Pack (Demo Listing)',
      summary: '40 Rec.709 film emulation LUTs and animated lower-thirds for creators.',
      description:
        'Clearly labelled demonstration listing for video editors featuring calibrated film grain overlays, DaVinci Resolve power grades, and clean broadcast title templates.',
      features: ['40 .CUBE Color LUTs', 'Animated Lower Thirds', 'DaVinci & Premiere Ready', '4K ProRes Overlays'],
      priceUsd: 36,
      discountPercent: 15,
      fileFormat: 'CUBE + MOGRT + WAV',
      fileSize: '185.0 MB',
      compatibility: 'DaVinci Resolve, Premiere Pro, Final Cut',
      version: '2.0.0',
      imageUrl: GENERATED_ASSET_IMAGES.motionStudio,
      isFeatured: true,
      isFlashSale: true,
    },
    {
      categorySlug: 'architecture-plans',
      title: 'Pinnacle Modern Villa CAD & BIM Kit (Demo Listing)',
      summary: 'Complete floor plans, section elevations, and structural BIM model blueprints.',
      description:
        'Clearly labelled demonstration listing containing layered architectural DWG drafting sheets, elevation schedules, and isometric massing models.',
      features: ['Layered DWG & DXF', 'Section Elevations', 'BIM Material Schedule', 'High-Res PDF Sheets'],
      priceUsd: 89,
      discountPercent: 0,
      fileFormat: 'DWG + RVT + PDF',
      fileSize: '96.4 MB',
      compatibility: 'AutoCAD, Revit, Rhino 3D',
      version: '1.4.0',
      imageUrl: GENERATED_ASSET_IMAGES.architectureCad,
      isFeatured: false,
      isFlashSale: false,
    },
    {
      categorySlug: 'gemini-prompt-templates',
      title: 'Gemini Studio Production Prompt Library (Demo Listing)',
      summary: '120 tested system instructions and JSON response schemas for SaaS builders.',
      description:
        'Clearly labelled demonstration listing featuring domain-tested Gemini prompt packs for structured extraction, commerce copy, and technical documentation.',
      features: ['120 Structured Prompts', 'Type Schema Examples', 'Multi-Language Kits', 'Evaluation Rubrics'],
      priceUsd: 24,
      discountPercent: 0,
      fileFormat: 'PDF + JSON + MD',
      fileSize: '6.2 MB',
      compatibility: 'Gemini 4 Series, @google/genai',
      version: '2.0.0',
      imageUrl: GENERATED_ASSET_IMAGES.aiAutomation,
      isFeatured: false,
      isFlashSale: true,
    },
    {
      categorySlug: 'ecommerce-templates',
      title: 'Kanso Minimalist Storefront Theme (Demo Listing)',
      summary: 'High-converting editorial e-commerce template with slide-over cart & PDP.',
      description:
        'Clearly labelled demonstration listing of an editorial storefront layout engineered for digital and boutique brands with variant selectors and accessible checkout UX.',
      features: ['Contiguous PDP Layout', 'Slide-Over Cart Drawer', 'SEO Structured Data', 'Mobile Responsive'],
      priceUsd: 68,
      discountPercent: 0,
      fileFormat: 'ZIP (HTML/React)',
      fileSize: '21.0 MB',
      compatibility: 'React, Tailwind CSS, Shopify Headless',
      version: '1.4.2',
      imageUrl: GENERATED_ASSET_IMAGES.webTemplates,
      isFeatured: true,
      isFlashSale: false,
    },
    {
      categorySlug: '3d-models',
      title: 'Geometric Architectural 3D Kit (Demo Listing)',
      summary: '30 clean PBR-ready geometric hardware and architectural display props.',
      description:
        'Clearly labelled demonstration listing of optimized 3D assets in GLB and OBJ formats for product renders, WebGL scenes, and editorial mockups.',
      features: ['30 GLB & OBJ Meshes', '2K PBR Material Maps', 'Clean Quad Topology', 'Commercial License'],
      priceUsd: 54,
      discountPercent: 0,
      fileFormat: 'GLB + OBJ + PNG',
      fileSize: '142.0 MB',
      compatibility: 'Blender, Three.js, Unreal, Unity',
      version: '1.1.0',
      imageUrl: GENERATED_ASSET_IMAGES.graphics3d,
      isFeatured: false,
      isFlashSale: false,
    },
    {
      categorySlug: 'nodejs-scripts',
      title: 'Express Multi-Tenant Webhook Engine (Demo Listing)',
      summary: 'Signed webhook dispatcher with exponential retries and PostgreSQL queue.',
      description:
        'Clearly labelled demonstration listing of a production Node.js TypeScript script for reliable outbound webhook delivery and HMAC signature verification.',
      features: ['HMAC-SHA256 Signing', 'Idempotency Keys', 'PostgreSQL Queue', 'Unit Test Suite'],
      priceUsd: 35,
      discountPercent: 0,
      fileFormat: 'ZIP (TypeScript)',
      fileSize: '3.4 MB',
      compatibility: 'Node.js 20+, PostgreSQL',
      version: '1.3.0',
      imageUrl: GENERATED_ASSET_IMAGES.codeSoftware,
      isFeatured: false,
      isFlashSale: false,
    },
    {
      categorySlug: 'business-startup-digital-kits',
      title: 'Global SaaS Launch & Financial Model Bundle (Demo Listing)',
      summary: 'Pitch deck, financial spreadsheet, legal checklist, and brand launch kit.',
      description:
        'Clearly labelled demonstration listing bundling startup financial spreadsheets, investor slide layouts, and digital operations checklists.',
      features: ['36-Month Financial Model', '28-Slide Pitch Deck', 'Unit Economics Sheet', 'Bundle Savings'],
      priceUsd: 79,
      discountPercent: 25,
      fileFormat: 'XLSX + PPTX + PDF',
      fileSize: '22.8 MB',
      compatibility: 'Excel, Google Sheets, PowerPoint',
      version: '1.6.0',
      imageUrl: GENERATED_ASSET_IMAGES.saasMinimal,
      isFeatured: true,
      isFlashSale: false,
      isBundle: true,
    },
    {
      categorySlug: 'notion-templates',
      title: 'Studio Operations & Sprint Notion OS (Demo Listing)',
      summary: 'Unified client portal, OKR tracker, and sprint capacity Notion workspace.',
      description:
        'Clearly labelled demonstration listing designed for creative agencies and indie founders to run projects, invoices, and editorial calendars inside Notion.',
      features: ['Client Portal Hub', 'Automated Sprint Rollups', 'Invoice Ledger View', 'Duplicate in 1 Click'],
      priceUsd: 29,
      discountPercent: 0,
      fileFormat: 'Notion Link + PDF Guide',
      fileSize: '5.1 MB',
      compatibility: 'Notion Web, Desktop & Mobile',
      version: '3.0.0',
      imageUrl: GENERATED_ASSET_IMAGES.eduWorkbook,
      isFeatured: false,
      isFlashSale: false,
    },
    {
      categorySlug: 'resume-templates',
      title: 'Swiss Typography CV & Portfolio Folio (Demo Listing)',
      summary: 'ATS-friendly executive resume templates in Figma, InDesign, and Word.',
      description:
        'Clearly labelled demonstration listing featuring 6 precision Swiss-grid resume layouts paired with matching cover letter and portfolio case-study spreads.',
      features: ['6 Layout Variants', 'ATS-Safe Hierarchy', 'Figma & DOCX Included', 'A4 + US Letter'],
      priceUsd: 22,
      discountPercent: 10,
      fileFormat: 'FIG + INDD + DOCX',
      fileSize: '19.4 MB',
      compatibility: 'Figma, Adobe InDesign, Word',
      version: '1.2.0',
      imageUrl: GENERATED_ASSET_IMAGES.editorialBrand,
      isFeatured: false,
      isFlashSale: true,
    },
    {
      categorySlug: 'game-ui-kits',
      title: 'Vanguard Tactical HUD & Inventory UI Kit (Demo Listing)',
      summary: 'Modular vector HUD bars, skill trees, and inventory screens for game engines.',
      description:
        'Clearly labelled demonstration listing built for Unity and Unreal Engine developers needing sharp scalable vector interfaces and responsive controller prompts.',
      features: ['80+ Sliced Vector Panels', 'Controller Button Prompts', 'Dark & Tactical Themes', 'Unity Prefab Guide'],
      priceUsd: 48,
      discountPercent: 0,
      fileFormat: 'FIG + SVG + PNG',
      fileSize: '74.0 MB',
      compatibility: 'Unity UI, Unreal UMG, Godot',
      version: '1.7.0',
      imageUrl: GENERATED_ASSET_IMAGES.graphics3d,
      isFeatured: false,
      isFlashSale: false,
    },
    {
      categorySlug: 'wordpress-themes',
      title: 'Broadsheet Editorial Magazine WordPress Theme (Demo Listing)',
      summary: 'Ultra-fast block theme for online journals, newsletters, and multi-author blogs.',
      description:
        'Clearly labelled demonstration listing for a WordPress Full-Site Editing magazine theme with clean serif typography, dark-mode toggle, and ad-free reading.',
      features: ['FSE Block Patterns', 'Core Web Vitals Ready', 'Multi-Author Support', 'WooCommerce Styles'],
      priceUsd: 52,
      discountPercent: 0,
      fileFormat: 'ZIP (WP Theme)',
      fileSize: '9.8 MB',
      compatibility: 'WordPress 6.6+, PHP 8.2+',
      version: '2.3.0',
      imageUrl: GENERATED_ASSET_IMAGES.saasMinimal,
      isFeatured: false,
      isFlashSale: false,
    },
  ];

  const existingDemoProducts = await db
    .select({ id: products.id, slug: products.slug, imageUrl: products.imageUrl })
    .from(products)
    .where(eq(products.sellerId, demoStudio.id));
  const existingBySlug = new Map(existingDemoProducts.map((p) => [p.slug, p]));

  for (const item of demoCatalogSpecs) {
    const slug = slugify(item.title);
    const existing = existingBySlug.get(slug);
    if (existing) {
      if (existing.imageUrl !== item.imageUrl) {
        await db
          .update(products)
          .set({ imageUrl: item.imageUrl })
          .where(eq(products.id, existing.id));
      }
      continue;
    }

    const categoryId = catBySlug.get(item.categorySlug) ?? allCats[0]?.id;
    if (!categoryId) continue;
    await db
      .insert(products)
      .values({
        sellerId: demoStudio.id,
        categoryId,
        title: item.title,
        slug,
        summary: item.summary,
        description: item.description,
        featuresJson: JSON.stringify(item.features),
        priceUsd: item.priceUsd,
        discountPercent: item.discountPercent,
        fileFormat: item.fileFormat,
        fileSize: item.fileSize,
        compatibility: item.compatibility,
        version: item.version,
        licenseType: 'Standard Commercial License (Demo Showcase)',
        previewUrl: 'https://desireboxx.example/preview',
        imageUrl: item.imageUrl,
        assetPayload: JSON.stringify({
          package: item.title,
          format: item.fileFormat,
          version: item.version,
          readme: `Thank you for downloading ${item.title} from DesireBoxx.\nIncludes full documentation, license terms, and starter files.`,
          files: ['README.md', 'LICENSE.txt', 'src/index.ts', 'manifest.json'],
        }),
        isDemo: true,
        isFeatured: item.isFeatured,
        isFlashSale: item.isFlashSale,
        isBundle: Boolean(item.isBundle),
        status: 'approved',
        salesCount: 0,
        downloadCount: 0,
        ratingAvg: 0,
        reviewCount: 0,
      })
      .onConflictDoNothing();
  }
}
