var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server.ts
import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { and, desc, eq as eq2, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { GoogleGenAI, Type } from "@google/genai";

// src/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  categories: () => categories,
  categoriesRelations: () => categoriesRelations,
  coupons: () => coupons,
  fraudEvents: () => fraudEvents,
  notifications: () => notifications,
  orders: () => orders,
  platformSettings: () => platformSettings,
  products: () => products,
  productsRelations: () => productsRelations,
  refundDisputes: () => refundDisputes,
  reviews: () => reviews,
  supportTickets: () => supportTickets,
  users: () => users,
  usersRelations: () => usersRelations,
  wishlists: () => wishlists,
  withdrawals: () => withdrawals
});
import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp
} from "drizzle-orm/pg-core";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull().default("buyer"),
  // 'buyer' | 'seller' | 'admin'
  passwordHash: text("password_hash"),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  country: text("country").notNull().default("Global"),
  preferredCurrency: text("preferred_currency").notNull().default("USD"),
  preferredLanguage: text("preferred_language").notNull().default("en"),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerificationCode: text("email_verification_code"),
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  twoFactorSecret: text("two_factor_secret"),
  kycStatus: text("kyc_status").notNull().default("unverified"),
  // 'unverified' | 'pending' | 'verified' | 'rejected'
  kycDocumentRef: text("kyc_document_ref"),
  payoutMethod: text("payout_method").default("bank_transfer"),
  payoutDetails: text("payout_details"),
  referralCode: text("referral_code").notNull().unique(),
  referredBy: text("referred_by"),
  referralCreditsUsd: doublePrecision("referral_credits_usd").notNull().default(0),
  subscriptionPlan: text("subscription_plan").notNull().default("free"),
  // 'free' | 'creator_pro' | 'enterprise'
  isSuspended: boolean("is_suspended").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var platformSettings = pgTable("platform_settings", {
  id: serial("id").primaryKey(),
  firstSaleCommissionRate: doublePrecision("first_sale_commission_rate").notNull().default(2.9),
  standardCommissionRate: doublePrecision("standard_commission_rate").notNull().default(5.4),
  minWithdrawalAmount: doublePrecision("min_withdrawal_amount").notNull().default(25),
  taxRatePercent: doublePrecision("tax_rate_percent").notNull().default(0),
  announcementBanner: text("announcement_banner").notNull().default("Launch Promo: Only 2.9% commission on your first successful sale worldwide."),
  adCampaignEnabled: boolean("ad_campaign_enabled").notNull().default(true),
  maintenanceMode: boolean("maintenance_mode").notNull().default(false),
  adminPasscodeHash: text("admin_passcode_hash"),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  categoryNumber: integer("category_number").notNull().unique(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  groupName: text("group_name").notNull(),
  description: text("description").notNull(),
  bannerImage: text("banner_image").notNull(),
  targetListings: integer("target_listings").notNull().default(100)
});
var products = pgTable("products", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").references(() => users.id).notNull(),
  categoryId: integer("category_id").references(() => categories.id).notNull(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  featuresJson: text("features_json").notNull().default("[]"),
  priceUsd: doublePrecision("price_usd").notNull(),
  discountPercent: integer("discount_percent").notNull().default(0),
  fileFormat: text("file_format").notNull().default("ZIP Archive"),
  fileSize: text("file_size").notNull().default("12.4 MB"),
  compatibility: text("compatibility").notNull().default("Cross-Platform"),
  version: text("version").notNull().default("1.0.0"),
  licenseType: text("license_type").notNull().default("Standard Commercial License"),
  previewUrl: text("preview_url"),
  imageUrl: text("image_url").notNull(),
  assetPayload: text("asset_payload").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  isFlashSale: boolean("is_flash_sale").notNull().default(false),
  isBundle: boolean("is_bundle").notNull().default(false),
  status: text("status").notNull().default("approved"),
  // 'pending' | 'approved' | 'rejected'
  salesCount: integer("sales_count").notNull().default(0),
  downloadCount: integer("download_count").notNull().default(0),
  ratingAvg: doublePrecision("rating_avg").notNull().default(0),
  reviewCount: integer("review_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  buyerId: integer("buyer_id").references(() => users.id).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  sellerId: integer("seller_id").references(() => users.id).notNull(),
  gateway: text("gateway").notNull(),
  // 'stripe' | 'razorpay' | 'paypal' | 'payu' | 'upi' | 'bank_transfer'
  gatewayTransactionId: text("gateway_transaction_id").notNull(),
  currency: text("currency").notNull().default("USD"),
  grossAmountUsd: doublePrecision("gross_amount_usd").notNull(),
  discountAmountUsd: doublePrecision("discount_amount_usd").notNull().default(0),
  couponCode: text("coupon_code"),
  gatewayFeeUsd: doublePrecision("gateway_fee_usd").notNull(),
  taxAmountUsd: doublePrecision("tax_amount_usd").notNull().default(0),
  commissionRateApplied: doublePrecision("commission_rate_applied").notNull(),
  isFirstSale: boolean("is_first_sale").notNull().default(false),
  platformCommissionUsd: doublePrecision("platform_commission_usd").notNull(),
  sellerNetEarningsUsd: doublePrecision("seller_net_earnings_usd").notNull(),
  commissionDeducted: boolean("commission_deducted").notNull().default(false),
  paymentStatus: text("payment_status").notNull().default("pending_verification"),
  // 'pending_verification' | 'completed' | 'failed' | 'refunded'
  licenseKey: text("license_key").notNull(),
  watermarkId: text("watermark_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var withdrawals = pgTable("withdrawals", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").references(() => users.id).notNull(),
  amountUsd: doublePrecision("amount_usd").notNull(),
  payoutMethod: text("payout_method").notNull(),
  payoutAccountMasked: text("payout_account_masked").notNull(),
  transactionRef: text("transaction_ref").notNull(),
  status: text("status").notNull().default("pending"),
  // 'pending' | 'approved' | 'rejected' | 'completed'
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at")
});
var reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id).notNull(),
  buyerId: integer("buyer_id").references(() => users.id).notNull(),
  orderId: integer("order_id").references(() => orders.id).notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var wishlists = pgTable("wishlists", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").references(() => users.id).notNull(),
  code: text("code").notNull().unique(),
  discountPercent: integer("discount_percent").notNull(),
  maxUses: integer("max_uses").notNull().default(100),
  usedCount: integer("used_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var refundDisputes = pgTable("refund_disputes", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id).notNull(),
  buyerId: integer("buyer_id").references(() => users.id).notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("open"),
  // 'open' | 'approved' | 'rejected'
  resolutionNotes: text("resolution_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  roleContext: text("role_context").notNull().default("buyer"),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("open"),
  reply: text("reply"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var fraudEvents = pgTable("fraud_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  eventType: text("event_type").notNull(),
  severity: text("severity").notNull().default("low"),
  // 'low' | 'medium' | 'high'
  details: text("details").notNull(),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var usersRelations = relations(users, ({ many }) => ({
  products: many(products),
  withdrawals: many(withdrawals),
  tickets: many(supportTickets),
  notifications: many(notifications)
}));
var categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products)
}));
var productsRelations = relations(products, ({ one, many }) => ({
  seller: one(users, {
    fields: [products.sellerId],
    references: [users.id]
  }),
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id]
  }),
  reviews: many(reviews)
}));

// src/db/index.ts
var createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      connectionTimeoutMillis: 15e3
    });
    global._postgresPool.on("error", (err) => {
      console.error("Unexpected error on idle SQL pool client:", err);
    });
  }
  return global._postgresPool;
};
var pool = createPool();
var db = drizzle(pool, { schema: schema_exports });

// src/db/seed.ts
import { count } from "drizzle-orm";

// src/utils/catalog.ts
var RAW_100_CATEGORIES = [
  { name: "HTML Website Templates", group: "Web & UI Templates" },
  { name: "CSS Templates", group: "Web & UI Templates" },
  { name: "JavaScript Templates", group: "Web & UI Templates" },
  { name: "React Templates", group: "Web & UI Templates" },
  { name: "Next.js Templates", group: "Web & UI Templates" },
  { name: "WordPress Themes", group: "Web & UI Templates" },
  { name: "Shopify Themes", group: "Web & UI Templates" },
  { name: "Ecommerce Templates", group: "Web & UI Templates" },
  { name: "Landing Page Templates", group: "Web & UI Templates" },
  { name: "Portfolio Templates", group: "Web & UI Templates" },
  { name: "Business Website Templates", group: "Web & UI Templates" },
  { name: "SaaS Website Templates", group: "Web & UI Templates" },
  { name: "Mobile App UI Kits", group: "Mobile & Cross-Platform" },
  { name: "Android App Templates", group: "Mobile & Cross-Platform" },
  { name: "iOS App Templates", group: "Mobile & Cross-Platform" },
  { name: "Flutter Templates", group: "Mobile & Cross-Platform" },
  { name: "React Native Templates", group: "Mobile & Cross-Platform" },
  { name: "PHP Scripts", group: "Code, Scripts & Systems" },
  { name: "Node.js Scripts", group: "Code, Scripts & Systems" },
  { name: "Python Scripts", group: "Code, Scripts & Systems" },
  { name: "Laravel Projects", group: "Code, Scripts & Systems" },
  { name: "Website Source Codes", group: "Code, Scripts & Systems" },
  { name: "Full Website Projects", group: "Code, Scripts & Systems" },
  { name: "Admin Dashboard Templates", group: "Code, Scripts & Systems" },
  { name: "CRM Software", group: "Business & Enterprise Software" },
  { name: "ERP Software", group: "Business & Enterprise Software" },
  { name: "POS Software", group: "Business & Enterprise Software" },
  { name: "Inventory Management Software", group: "Business & Enterprise Software" },
  { name: "Accounting Templates", group: "Business & Enterprise Software" },
  { name: "Business Management Tools", group: "Business & Enterprise Software" },
  { name: "AI Website Tools", group: "AI & Automation" },
  { name: "AI Chatbot Templates", group: "AI & Automation" },
  { name: "AI Automation Workflows", group: "AI & Automation" },
  { name: "AI Prompt Packs", group: "AI & Automation" },
  { name: "ChatGPT Prompt Templates", group: "AI & Automation" },
  { name: "Gemini Prompt Templates", group: "AI & Automation" },
  { name: "Graphic Design Templates", group: "Branding & Graphic Design" },
  { name: "Logo Templates", group: "Branding & Graphic Design" },
  { name: "Brand Identity Kits", group: "Branding & Graphic Design" },
  { name: "Business Card Templates", group: "Branding & Graphic Design" },
  { name: "Social Media Templates", group: "Branding & Graphic Design" },
  { name: "Instagram Templates", group: "Branding & Graphic Design" },
  { name: "YouTube Templates", group: "Branding & Graphic Design" },
  { name: "Presentation Templates", group: "Presentations & Documents" },
  { name: "PowerPoint Templates", group: "Presentations & Documents" },
  { name: "Canva Templates", group: "Presentations & Documents" },
  { name: "Infographic Templates", group: "Presentations & Documents" },
  { name: "Resume Templates", group: "Presentations & Documents" },
  { name: "CV Templates", group: "Presentations & Documents" },
  { name: "Invoice Templates", group: "Presentations & Documents" },
  { name: "Excel Templates", group: "Productivity & Planners" },
  { name: "Google Sheets Templates", group: "Productivity & Planners" },
  { name: "Notion Templates", group: "Productivity & Planners" },
  { name: "Project Management Templates", group: "Productivity & Planners" },
  { name: "Digital Planners", group: "Productivity & Planners" },
  { name: "Printable Planners", group: "Productivity & Planners" },
  { name: "Educational PDFs", group: "Education & Learning" },
  { name: "E-books", group: "Education & Learning" },
  { name: "Online Course Materials", group: "Education & Learning" },
  { name: "Worksheets", group: "Education & Learning" },
  { name: "Children's Learning Materials", group: "Education & Learning" },
  { name: "Hindi Learning PDFs", group: "Education & Learning" },
  { name: "Language Learning Resources", group: "Education & Learning" },
  { name: "Mathematics Worksheets", group: "Education & Learning" },
  { name: "Science Learning Resources", group: "Education & Learning" },
  { name: "Stock Photos", group: "Visual Media, 3D & CAD" },
  { name: "Digital Illustrations", group: "Visual Media, 3D & CAD" },
  { name: "Vector Graphics", group: "Visual Media, 3D & CAD" },
  { name: "SVG Icons", group: "Visual Media, 3D & CAD" },
  { name: "Icon Packs", group: "Visual Media, 3D & CAD" },
  { name: "3D Models", group: "Visual Media, 3D & CAD" },
  { name: "3D Assets", group: "Visual Media, 3D & CAD" },
  { name: "CAD Designs", group: "Visual Media, 3D & CAD" },
  { name: "Architecture Plans", group: "Visual Media, 3D & CAD" },
  { name: "Interior Design Resources", group: "Visual Media, 3D & CAD" },
  { name: "Video Templates", group: "Video, Motion & Audio" },
  { name: "Motion Graphics", group: "Video, Motion & Audio" },
  { name: "Animation Assets", group: "Video, Motion & Audio" },
  { name: "Video Editing Presets", group: "Video, Motion & Audio" },
  { name: "LUT Color Presets", group: "Video, Motion & Audio" },
  { name: "Audio Effects", group: "Video, Motion & Audio" },
  { name: "Sound Effects", group: "Video, Motion & Audio" },
  { name: "Royalty-Free Music", group: "Video, Motion & Audio" },
  { name: "Podcast Templates", group: "Video, Motion & Audio" },
  { name: "Photography Presets", group: "Photography & Creative Tools" },
  { name: "Lightroom Presets", group: "Photography & Creative Tools" },
  { name: "Photoshop Actions", group: "Photography & Creative Tools" },
  { name: "Photoshop Brushes", group: "Photography & Creative Tools" },
  { name: "Fonts and Typography", group: "Photography & Creative Tools" },
  { name: "Digital Art Resources", group: "Photography & Creative Tools" },
  { name: "Game Assets", group: "Gaming, Web3 & Growth" },
  { name: "Game UI Kits", group: "Gaming, Web3 & Growth" },
  { name: "Unity Assets", group: "Gaming, Web3 & Growth" },
  { name: "Unreal Engine Assets", group: "Gaming, Web3 & Growth" },
  { name: "Blockchain Development Tools", group: "Gaming, Web3 & Growth" },
  { name: "Web3 Templates", group: "Gaming, Web3 & Growth" },
  { name: "Cybersecurity Learning Resources", group: "Gaming, Web3 & Growth" },
  { name: "Digital Marketing Resources", group: "Gaming, Web3 & Growth" },
  { name: "SEO Tools and Templates", group: "Gaming, Web3 & Growth" },
  { name: "Business Startup Digital Kits", group: "Gaming, Web3 & Growth" }
];
var GENERATED_ASSET_IMAGES = {
  hero: "/src/assets/images/hero_marketplace_showcase_1796525828612.jpg",
  webTemplates: "/src/assets/images/category_web_templates_1796525828724.jpg",
  codeSoftware: "/src/assets/images/category_code_software_1796525829752.jpg",
  graphics3d: "/src/assets/images/category_graphics_3d_1796525829702.jpg",
  aiAutomation: "/src/assets/images/category_ai_automation_1796525831023.jpg",
  globalCreators: "/src/assets/images/ad_global_creators_1796525830487.jpg",
  femalePresenter: "/src/assets/images/ad_female_presenter_1796526389826.jpg"
};
function pickBannerForGroup(group) {
  switch (group) {
    case "Web & UI Templates":
    case "Mobile & Cross-Platform":
      return GENERATED_ASSET_IMAGES.webTemplates;
    case "Code, Scripts & Systems":
    case "Business & Enterprise Software":
      return GENERATED_ASSET_IMAGES.codeSoftware;
    case "AI & Automation":
      return GENERATED_ASSET_IMAGES.aiAutomation;
    default:
      return GENERATED_ASSET_IMAGES.graphics3d;
  }
}
function slugify(text2) {
  return text2.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
var ALL_100_CATEGORIES = RAW_100_CATEGORIES.map((item, idx) => ({
  categoryNumber: idx + 1,
  slug: slugify(item.name),
  name: item.name,
  groupName: item.group,
  description: `Curated digital downloads, source packages, and commercial-ready assets in ${item.name}. Target marketplace capacity: 100 verified listings.`,
  bannerImage: pickBannerForGroup(item.group),
  targetListings: 100
}));
var CATEGORY_GROUPS = Array.from(new Set(RAW_100_CATEGORIES.map((c) => c.group)));

// src/db/seed.ts
var seedPromise = null;
async function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error("Database seed error:", err);
    });
  }
  return seedPromise;
}
async function runSeed() {
  const [{ value: settingsCount }] = await db.select({ value: count() }).from(platformSettings);
  if (settingsCount === 0) {
    await db.insert(platformSettings).values({
      firstSaleCommissionRate: 2.9,
      standardCommissionRate: 5.4,
      minWithdrawalAmount: 25,
      taxRatePercent: 0,
      announcementBanner: "Launch Offer: First eligible seller sale is only 2.9% commission (5.4% standard thereafter).",
      adCampaignEnabled: true
    });
  }
  const [{ value: catCount }] = await db.select({ value: count() }).from(categories);
  if (catCount < 100) {
    await db.insert(categories).values(
      ALL_100_CATEGORIES.map((c) => ({
        categoryNumber: c.categoryNumber,
        slug: c.slug,
        name: c.name,
        groupName: c.groupName,
        description: c.description,
        bannerImage: c.bannerImage,
        targetListings: c.targetListings
      }))
    ).onConflictDoNothing();
  }
  const [{ value: prodCount }] = await db.select({ value: count() }).from(products);
  if (prodCount === 0) {
    const [demoStudio] = await db.insert(users).values({
      uid: "demo-studio-official",
      email: "demo-catalog@desireboxx.example",
      name: "DesireBoxx Demo Catalog",
      role: "seller",
      bio: "Official clearly-labelled demonstration catalog showcasing asset formats across DesireBoxx categories until real creators upload their listings.",
      country: "Global",
      emailVerified: true,
      kycStatus: "verified",
      referralCode: "DBX-DEMO01"
    }).onConflictDoUpdate({
      target: users.uid,
      set: { name: "DesireBoxx Demo Catalog" }
    }).returning();
    const allCats = await db.select().from(categories);
    const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));
    const demoCatalogSpecs = [
      {
        categorySlug: "nextjs-templates",
        title: "Apex SaaS Starter Kit (Demo Listing)",
        summary: "Full-stack Next.js 15 & Tailwind CSS SaaS marketing + billing boilerplate.",
        description: "Clearly labelled demonstration listing showing a Next.js template package with responsive pricing matrices, authentication layout, and modular UI components.",
        features: ["App Router Architecture", "Responsive Grid System", "TypeScript Strict Types", "Dark & Light Tokens"],
        priceUsd: 59,
        discountPercent: 15,
        fileFormat: "ZIP (TSX + CSS)",
        fileSize: "18.2 MB",
        compatibility: "Next.js 15, React 19, Tailwind v4",
        version: "2.4.0",
        imageUrl: GENERATED_ASSET_IMAGES.webTemplates,
        isFeatured: true,
        isFlashSale: true
      },
      {
        categorySlug: "react-templates",
        title: "Meridian Analytics Console UI (Demo Listing)",
        summary: "Enterprise React 19 dashboard template with tabular data tables and SVG charts.",
        description: "Clearly labelled demonstration listing for a production React dashboard featuring multi-role sidebar navigation, tabular numeric reporting, and exportable views.",
        features: ["32 Modular Components", "Tabular Financials", "Accessible Keyboard Nav", "Zero External CSS Bloat"],
        priceUsd: 49,
        discountPercent: 0,
        fileFormat: "ZIP (React + TS)",
        fileSize: "14.6 MB",
        compatibility: "React 19, Vite 8, TypeScript",
        version: "1.8.0",
        imageUrl: GENERATED_ASSET_IMAGES.codeSoftware,
        isFeatured: true,
        isFlashSale: false
      },
      {
        categorySlug: "crm-software",
        title: "NexusFlow Modular CRM Source (Demo Listing)",
        summary: "Self-hosted Node.js + PostgreSQL pipeline CRM with lead scoring and invoicing.",
        description: "Clearly labelled demonstration listing showcasing full-stack business CRM source code with role permissions, REST endpoints, and PostgreSQL schema.",
        features: ["Node.js + Express API", "PostgreSQL Drizzle Schema", "Pipeline Kanban", "CSV Export Engine"],
        priceUsd: 129,
        discountPercent: 20,
        fileFormat: "ZIP (Full Source)",
        fileSize: "31.5 MB",
        compatibility: "Node.js 22, PostgreSQL 16",
        version: "3.1.0",
        imageUrl: GENERATED_ASSET_IMAGES.codeSoftware,
        isFeatured: true,
        isFlashSale: true
      },
      {
        categorySlug: "ai-automation-workflows",
        title: "OmniFlow AI Support & Triage Pack (Demo Listing)",
        summary: "24 structured workflow blueprints and Gemini API server orchestration templates.",
        description: "Clearly labelled demonstration listing containing verified server-side AI automation pipelines for customer support routing, summarization, and structured JSON extraction.",
        features: ["24 Workflow Blueprints", "Structured Schema Prompts", "Server-Side SDK Hooks", "Deployment Guide"],
        priceUsd: 39,
        discountPercent: 0,
        fileFormat: "JSON + Markdown Bundle",
        fileSize: "4.8 MB",
        compatibility: "Gemini API, Node.js, n8n",
        version: "1.2.0",
        imageUrl: GENERATED_ASSET_IMAGES.aiAutomation,
        isFeatured: true,
        isFlashSale: false
      },
      {
        categorySlug: "brand-identity-kits",
        title: "Aurelia Editorial Brand System (Demo Listing)",
        summary: "Complete logo suite, typography specimens, stationery, and brand guidelines.",
        description: "Clearly labelled demonstration listing of a luxury brand identity kit including vector marks, print-ready business cards, and comprehensive visual usage guidelines.",
        features: ["Vector SVG & EPS", "Typography Guidelines", "Print-Ready Stationery", "Social Kit Included"],
        priceUsd: 44,
        discountPercent: 10,
        fileFormat: "SVG + Figma + PDF",
        fileSize: "64.0 MB",
        compatibility: "Figma, Illustrator, Affinity",
        version: "1.5.0",
        imageUrl: GENERATED_ASSET_IMAGES.graphics3d,
        isFeatured: true,
        isFlashSale: false
      },
      {
        categorySlug: "gemini-prompt-templates",
        title: "Gemini Studio Production Prompt Library (Demo Listing)",
        summary: "120 tested system instructions and JSON response schemas for SaaS builders.",
        description: "Clearly labelled demonstration listing featuring domain-tested Gemini prompt packs for structured extraction, commerce copy, and technical documentation.",
        features: ["120 Structured Prompts", "Type Schema Examples", "Multi-Language Kits", "Evaluation Rubrics"],
        priceUsd: 24,
        discountPercent: 0,
        fileFormat: "PDF + JSON + MD",
        fileSize: "6.2 MB",
        compatibility: "Gemini 4 Series, @google/genai",
        version: "2.0.0",
        imageUrl: GENERATED_ASSET_IMAGES.aiAutomation,
        isFeatured: false,
        isFlashSale: true
      },
      {
        categorySlug: "ecommerce-templates",
        title: "Kanso Minimalist Storefront Theme (Demo Listing)",
        summary: "High-converting editorial e-commerce template with slide-over cart & PDP.",
        description: "Clearly labelled demonstration listing of an editorial storefront layout engineered for digital and boutique brands with variant selectors and accessible checkout UX.",
        features: ["Contiguous PDP Layout", "Slide-Over Cart Drawer", "SEO Structured Data", "Mobile Responsive"],
        priceUsd: 68,
        discountPercent: 0,
        fileFormat: "ZIP (HTML/React)",
        fileSize: "21.0 MB",
        compatibility: "React, Tailwind CSS, Shopify Headless",
        version: "1.4.2",
        imageUrl: GENERATED_ASSET_IMAGES.webTemplates,
        isFeatured: true,
        isFlashSale: false
      },
      {
        categorySlug: "3d-models",
        title: "Geometric Architectural 3D Kit (Demo Listing)",
        summary: "30 clean PBR-ready geometric hardware and architectural display props.",
        description: "Clearly labelled demonstration listing of optimized 3D assets in GLB and OBJ formats for product renders, WebGL scenes, and editorial mockups.",
        features: ["30 GLB & OBJ Meshes", "2K PBR Material Maps", "Clean Quad Topology", "Commercial License"],
        priceUsd: 54,
        discountPercent: 0,
        fileFormat: "GLB + OBJ + PNG",
        fileSize: "142.0 MB",
        compatibility: "Blender, Three.js, Unreal, Unity",
        version: "1.1.0",
        imageUrl: GENERATED_ASSET_IMAGES.graphics3d,
        isFeatured: false,
        isFlashSale: false
      },
      {
        categorySlug: "hindi-learning-pdfs",
        title: "Devanagari & Conversational Hindi Workbook (Demo Listing)",
        summary: "Printable 140-page illustrated Hindi script and vocabulary learning pack.",
        description: "Clearly labelled demonstration listing of an educational Hindi learning PDF workbook with stroke-order guides, phonetic drills, and audio pronunciation notes.",
        features: ["140 Printable Pages", "Stroke-Order Practice", "Bilingual Vocabulary", "Classroom License"],
        priceUsd: 19,
        discountPercent: 0,
        fileFormat: "PDF (Print + Tablet)",
        fileSize: "28.5 MB",
        compatibility: "Adobe Reader, GoodNotes, Print",
        version: "1.0.0",
        imageUrl: GENERATED_ASSET_IMAGES.graphics3d,
        isFeatured: false,
        isFlashSale: false
      },
      {
        categorySlug: "nodejs-scripts",
        title: "Express Multi-Tenant Webhook Engine (Demo Listing)",
        summary: "Signed webhook dispatcher with exponential retries and PostgreSQL queue.",
        description: "Clearly labelled demonstration listing of a production Node.js TypeScript script for reliable outbound webhook delivery and HMAC signature verification.",
        features: ["HMAC-SHA256 Signing", "Idempotency Keys", "PostgreSQL Queue", "Unit Test Suite"],
        priceUsd: 35,
        discountPercent: 0,
        fileFormat: "ZIP (TypeScript)",
        fileSize: "3.4 MB",
        compatibility: "Node.js 20+, PostgreSQL",
        version: "1.3.0",
        imageUrl: GENERATED_ASSET_IMAGES.codeSoftware,
        isFeatured: false,
        isFlashSale: false
      },
      {
        categorySlug: "mobile-app-ui-kits",
        title: "Veloce Fintech & Wallet UI Kit (Demo Listing)",
        summary: "65+ responsive mobile screens for multi-currency wallets and payout flows.",
        description: "Clearly labelled demonstration listing of a comprehensive mobile UI kit designed for financial, marketplace, and SaaS iOS/Android applications.",
        features: ["65+ Auto-Layout Screens", "Dark & Light Variants", "Icon System Included", "Design Tokens JSON"],
        priceUsd: 42,
        discountPercent: 15,
        fileFormat: "FIG + SVG",
        fileSize: "47.2 MB",
        compatibility: "Figma, Flutter, React Native",
        version: "2.1.0",
        imageUrl: GENERATED_ASSET_IMAGES.webTemplates,
        isFeatured: false,
        isFlashSale: true
      },
      {
        categorySlug: "business-startup-digital-kits",
        title: "Global SaaS Launch & Financial Model Bundle (Demo Listing)",
        summary: "Pitch deck, financial spreadsheet, legal checklist, and brand launch kit.",
        description: "Clearly labelled demonstration listing bundling startup financial spreadsheets, investor slide layouts, and digital operations checklists.",
        features: ["36-Month Financial Model", "28-Slide Pitch Deck", "Unit Economics Sheet", "Bundle Savings"],
        priceUsd: 79,
        discountPercent: 25,
        fileFormat: "XLSX + PPTX + PDF",
        fileSize: "22.8 MB",
        compatibility: "Excel, Google Sheets, PowerPoint",
        version: "1.6.0",
        imageUrl: GENERATED_ASSET_IMAGES.graphics3d,
        isFeatured: true,
        isFlashSale: false,
        isBundle: true
      }
    ];
    for (const item of demoCatalogSpecs) {
      const categoryId = catBySlug.get(item.categorySlug) ?? allCats[0]?.id;
      if (!categoryId) continue;
      await db.insert(products).values({
        sellerId: demoStudio.id,
        categoryId,
        title: item.title,
        slug: slugify(item.title),
        summary: item.summary,
        description: item.description,
        featuresJson: JSON.stringify(item.features),
        priceUsd: item.priceUsd,
        discountPercent: item.discountPercent,
        fileFormat: item.fileFormat,
        fileSize: item.fileSize,
        compatibility: item.compatibility,
        version: item.version,
        licenseType: "Standard Commercial License (Demo Showcase)",
        previewUrl: "https://desireboxx.example/preview",
        imageUrl: item.imageUrl,
        assetPayload: JSON.stringify({
          package: item.title,
          format: item.fileFormat,
          version: item.version,
          readme: `Thank you for downloading ${item.title} from DesireBoxx.
Includes full documentation, license terms, and starter files.`,
          files: ["README.md", "LICENSE.txt", "src/index.ts", "manifest.json"]
        }),
        isDemo: true,
        isFeatured: item.isFeatured,
        isFlashSale: item.isFlashSale,
        isBundle: Boolean(item.isBundle),
        status: "approved",
        salesCount: 0,
        downloadCount: 0,
        ratingAvg: 0,
        reviewCount: 0
      }).onConflictDoNothing();
    }
  }
}

// src/lib/auth-crypto.ts
import crypto from "node:crypto";
var EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16 ? process.env.SESSION_SECRET : EPHEMERAL_SESSION_SECRET;
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
function signSessionToken(uid, email, ttlSeconds = 60 * 60 * 24 * 7) {
  const payload = {
    uid,
    email,
    exp: Math.floor(Date.now() / 1e3) + ttlSeconds
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("hex");
  return `dbx.${encoded}.${sig}`;
}
function verifySessionToken(token) {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "dbx") return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("hex");
  const sigBuf = Buffer.from(sig, "hex");
  const expectedBuf = Buffer.from(expectedSig, "hex");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed.uid || !parsed.email || parsed.exp < Math.floor(Date.now() / 1e3)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
function generateShortCode(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}
function generateTwoFactorOtp(secret) {
  const step = Math.floor(Date.now() / 3e4);
  const hmac = crypto.createHmac("sha256", secret).update(String(step)).digest();
  const num = (hmac[0] & 127) << 24 | hmac[1] << 16 | hmac[2] << 8 | hmac[3];
  return String(num % 1e6).padStart(6, "0");
}

// src/middleware/auth.ts
import { eq } from "drizzle-orm";

// src/lib/firebase-admin.ts
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "funky-provider-wq7xb",
  appId: "1:338759945751:web:37eb2a6a7027d07b155652",
  apiKey: "AIzaSyAlJH-RMGrS3qpS_HT2hzO9M7-1D-rJr4I",
  authDomain: "funky-provider-wq7xb.firebaseapp.com",
  storageBucket: "funky-provider-wq7xb.firebasestorage.app",
  messagingSenderId: "338759945751",
  measurementId: "",
  oAuthClientId: "338759945751-af6q27a6q0drob3ml5vjjubfe2m01jrm.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// src/lib/firebase-admin.ts
if (!getApps().length) {
  initializeApp({
    projectId: firebase_applet_config_default.projectId
  });
}
var adminAuth = getAuth();

// src/middleware/auth.ts
var OWNER_ADMIN_EMAIL = "kanwalparaste2022@gmail.com";
async function getOrCreateFirebaseDbUser(params) {
  const emailLower = params.email.toLowerCase();
  const defaultRole = emailLower === OWNER_ADMIN_EMAIL.toLowerCase() ? "admin" : "buyer";
  const existing = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
  if (existing.length > 0) {
    const record = existing[0];
    if (record.uid !== params.uid || emailLower === OWNER_ADMIN_EMAIL.toLowerCase() && record.role !== "admin") {
      const updated = await db.update(users).set({
        uid: params.uid,
        emailVerified: true,
        role: emailLower === OWNER_ADMIN_EMAIL.toLowerCase() ? "admin" : record.role
      }).where(eq(users.id, record.id)).returning();
      return updated[0];
    }
    return record;
  }
  const inserted = await db.insert(users).values({
    uid: params.uid,
    email: emailLower,
    name: params.name || emailLower.split("@")[0],
    role: defaultRole,
    avatarUrl: params.avatarUrl || null,
    emailVerified: true,
    kycStatus: defaultRole === "admin" ? "verified" : "unverified",
    referralCode: generateShortCode("DBX")
  }).onConflictDoUpdate({
    target: users.uid,
    set: { email: emailLower }
  }).returning();
  return inserted[0];
}
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required. Please sign in." });
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return res.status(401).json({ error: "Invalid authorization token." });
  }
  try {
    if (token.startsWith("dbx.")) {
      const payload = verifySessionToken(token);
      if (!payload) {
        return res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
      }
      const found = await db.select().from(users).where(eq(users.uid, payload.uid)).limit(1);
      if (found.length === 0) {
        return res.status(401).json({ error: "User account not found." });
      }
      if (found[0].isSuspended) {
        return res.status(403).json({ error: "This account has been suspended by administration." });
      }
      req.dbUser = found[0];
      return next();
    }
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await getOrCreateFirebaseDbUser({
      uid: decoded.uid,
      email: decoded.email || `${decoded.uid}@users.desireboxx.local`,
      name: decoded.name,
      avatarUrl: decoded.picture
    });
    if (dbUser.isSuspended) {
      return res.status(403).json({ error: "This account has been suspended by administration." });
    }
    req.dbUser = dbUser;
    return next();
  } catch (err) {
    console.error("Auth verification failed:", err);
    return res.status(401).json({ error: "Unauthorized: invalid or expired credentials." });
  }
};
var requireSeller = (req, res, next) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: "Authentication required." });
  }
  if (req.dbUser.role !== "seller" && req.dbUser.role !== "admin") {
    return res.status(403).json({ error: "Seller account required. Please register as a seller first." });
  }
  return next();
};
var requireAdmin = (req, res, next) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: "Authentication required." });
  }
  if (req.dbUser.role !== "admin") {
    return res.status(403).json({ error: "Owner/Admin permissions required." });
  }
  return next();
};

// src/lib/payments.ts
import crypto2 from "node:crypto";
function getGatewayStatuses() {
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const paypalConfigured = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  const payuConfigured = Boolean(process.env.PAYU_MERCHANT_KEY && process.env.PAYU_MERCHANT_SALT);
  return [
    {
      id: "stripe",
      name: "Stripe Global Cards",
      regions: "US, EU, UK, SG, Global",
      mode: "live_api",
      configured: stripeConfigured,
      disclosure: "2.9% + $0.30 USD standard card processing fee"
    },
    {
      id: "razorpay",
      name: "Razorpay India",
      regions: "India (INR Cards, NetBanking, Wallets)",
      mode: "live_api",
      configured: razorpayConfigured,
      publicKey: razorpayConfigured ? process.env.RAZORPAY_KEY_ID : void 0,
      disclosure: "2.0% domestic Indian payment processing fee"
    },
    {
      id: "paypal",
      name: "PayPal International",
      regions: "200+ Countries",
      mode: "live_api",
      configured: paypalConfigured,
      publicKey: paypalConfigured ? process.env.PAYPAL_CLIENT_ID : void 0,
      disclosure: "3.49% + $0.49 USD international commercial transaction fee"
    },
    {
      id: "payu",
      name: "PayU Regional",
      regions: "India, LATAM, EMEA",
      mode: "live_api",
      configured: payuConfigured,
      publicKey: payuConfigured ? process.env.PAYU_MERCHANT_KEY : void 0,
      disclosure: "2.2% regional gateway processing fee"
    },
    {
      id: "upi",
      name: "UPI Direct (India)",
      regions: "India (NPCI UPI Reference Verification)",
      mode: "manual_verification",
      configured: true,
      disclosure: "0% NPCI UPI merchant fee; verified against submitted UTR reference"
    },
    {
      id: "bank_transfer",
      name: "SWIFT / SEPA / NEFT Bank Transfer",
      regions: "Global Wire & Local Clearing",
      mode: "manual_verification",
      configured: true,
      disclosure: "0.5% settlement clearing fee; verified against bank transfer reference"
    }
  ];
}
async function createStripePaymentIntent(amountUsd, orderNumber) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("Stripe secret key is not configured on the server.");
  }
  const params = new URLSearchParams();
  params.set("amount", String(Math.round(amountUsd * 100)));
  params.set("currency", "usd");
  params.set("metadata[orderNumber]", orderNumber);
  const resp = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params.toString()
  });
  const data = await resp.json();
  if (!resp.ok || !data.id) {
    throw new Error(data.error?.message || "Stripe PaymentIntent creation failed.");
  }
  return { intentId: data.id, clientSecret: data.client_secret };
}
async function verifyStripePaymentIntent(paymentIntentId) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("Stripe secret key is not configured on the server.");
  }
  const resp = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(paymentIntentId)}`, {
    headers: { Authorization: `Bearer ${key}` }
  });
  const data = await resp.json();
  if (!resp.ok) {
    return { verified: false, status: "api_error" };
  }
  return { verified: data.status === "succeeded", status: data.status || "unknown" };
}
async function createRazorpayOrder(amountUsd, orderNumber) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured on the server.");
  }
  const amountPaise = Math.round(amountUsd * 84.5 * 100);
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const resp = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: orderNumber
    })
  });
  const data = await resp.json();
  if (!resp.ok || !data.id) {
    throw new Error(data.error?.description || "Razorpay order creation failed.");
  }
  return { razorpayOrderId: data.id, amountPaise, keyId };
}
function verifyRazorpaySignature(params) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto2.createHmac("sha256", secret).update(body).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.razorpaySignature, "utf8");
  return a.length === b.length && crypto2.timingSafeEqual(a, b);
}
async function verifyPayPalOrder(paypalOrderId) {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !secret) {
    throw new Error("PayPal credentials are not configured on the server.");
  }
  const baseUrl = process.env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
  const auth = Buffer.from(`${clientId}:${secret}`).toString("base64");
  const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials"
  });
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error("Failed to authenticate with PayPal API.");
  }
  const orderRes = await fetch(`${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });
  const orderData = await orderRes.json();
  return {
    verified: orderData.status === "COMPLETED" || orderData.status === "APPROVED",
    status: orderData.status || "unknown"
  };
}
function verifyPayUHash(params) {
  const key = process.env.PAYU_MERCHANT_KEY;
  const salt = process.env.PAYU_MERCHANT_SALT;
  if (!key || !salt) return false;
  const hashString = `${salt}|${params.status}|||||||||||${params.email}|${params.firstname}|${params.productinfo}|${params.amount}|${params.txnid}|${key}`;
  const expected = crypto2.createHash("sha512").update(hashString).digest("hex");
  return expected === params.receivedHash;
}

// src/utils/commission.ts
var GATEWAY_FEES = {
  stripe: {
    id: "stripe",
    name: "Stripe Global Cards",
    regions: "US, EU, UK, SG, Global",
    percentFee: 2.9,
    fixedFeeUsd: 0.3,
    disclosure: "2.9% + $0.30 USD standard card processing fee"
  },
  razorpay: {
    id: "razorpay",
    name: "Razorpay India",
    regions: "India (INR Cards, NetBanking, Wallets)",
    percentFee: 2,
    fixedFeeUsd: 0,
    disclosure: "2.0% domestic Indian payment processing fee (excl. GST on gateway fee)"
  },
  paypal: {
    id: "paypal",
    name: "PayPal International",
    regions: "200+ Countries",
    percentFee: 3.49,
    fixedFeeUsd: 0.49,
    disclosure: "3.49% + $0.49 USD international commercial transaction fee"
  },
  payu: {
    id: "payu",
    name: "PayU Regional",
    regions: "India, LATAM, EMEA",
    percentFee: 2.2,
    fixedFeeUsd: 0,
    disclosure: "2.2% regional gateway processing fee"
  },
  upi: {
    id: "upi",
    name: "UPI Direct (India)",
    regions: "India (NPCI UPI)",
    percentFee: 0,
    fixedFeeUsd: 0,
    disclosure: "0% NPCI UPI merchant processing fee (verified via bank reference)"
  },
  bank_transfer: {
    id: "bank_transfer",
    name: "SWIFT / SEPA / NEFT Bank Transfer",
    regions: "Global Wire & Local Clearing",
    percentFee: 0.5,
    fixedFeeUsd: 0,
    disclosure: "0.5% settlement clearing fee (verified against bank reference)"
  }
};
function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
function calculateTransactionBreakdown(input) {
  if (input.priceUsd < 0) {
    throw new Error("Product price cannot be negative.");
  }
  if (input.commissionAlreadyDeducted) {
    throw new Error("Duplicate commission deduction prevented: commission already deducted for this order.");
  }
  const firstSaleRate = input.firstSaleRate ?? 2.9;
  const standardRate = input.standardRate ?? 5.4;
  const taxRatePercent = Math.max(0, input.taxRatePercent ?? 0);
  const productDiscountPct = Math.min(90, Math.max(0, input.discountPercent ?? 0));
  const couponDiscountPct = Math.min(90, Math.max(0, input.couponDiscountPercent ?? 0));
  const basePriceUsd = round2(input.priceUsd);
  const productDiscountUsd = round2(basePriceUsd * (productDiscountPct / 100));
  const afterProductDiscount = Math.max(0, round2(basePriceUsd - productDiscountUsd));
  const couponDiscountUsd = round2(afterProductDiscount * (couponDiscountPct / 100));
  const subtotalAfterDiscountsUsd = Math.max(0, round2(afterProductDiscount - couponDiscountUsd));
  const taxAmountUsd = round2(subtotalAfterDiscountsUsd * (taxRatePercent / 100));
  const totalChargedToBuyerUsd = round2(subtotalAfterDiscountsUsd + taxAmountUsd);
  const gatewaySchedule = GATEWAY_FEES[input.gateway] ?? GATEWAY_FEES.stripe;
  const gatewayFeeUsd = subtotalAfterDiscountsUsd <= 0 ? 0 : round2(totalChargedToBuyerUsd * (gatewaySchedule.percentFee / 100) + gatewaySchedule.fixedFeeUsd);
  const isFirstSale = input.priorCompletedSalesCount === 0;
  const commissionRateApplied = isFirstSale ? firstSaleRate : standardRate;
  const platformCommissionUsd = round2(subtotalAfterDiscountsUsd * (commissionRateApplied / 100));
  const sellerNetEarningsUsd = Math.max(
    0,
    round2(subtotalAfterDiscountsUsd - platformCommissionUsd - gatewayFeeUsd)
  );
  return {
    basePriceUsd,
    productDiscountUsd,
    couponDiscountUsd,
    subtotalAfterDiscountsUsd,
    taxRatePercent,
    taxAmountUsd,
    totalChargedToBuyerUsd,
    gatewayId: gatewaySchedule.id,
    gatewayFeeUsd,
    isFirstSale,
    commissionRateApplied,
    platformCommissionUsd,
    sellerNetEarningsUsd,
    commissionDeducted: true
  };
}
function validateWithdrawalRequest(params) {
  const { requestedAmountUsd, availableBalanceUsd, minWithdrawalAmountUsd, kycStatus } = params;
  if (!Number.isFinite(requestedAmountUsd) || requestedAmountUsd <= 0) {
    return { valid: false, reason: "Withdrawal amount must be greater than zero." };
  }
  if (requestedAmountUsd < minWithdrawalAmountUsd) {
    return {
      valid: false,
      reason: `Minimum withdrawal amount is $${minWithdrawalAmountUsd.toFixed(2)} USD.`
    };
  }
  if (requestedAmountUsd > availableBalanceUsd) {
    return {
      valid: false,
      reason: `Requested amount ($${requestedAmountUsd.toFixed(2)}) exceeds available balance ($${availableBalanceUsd.toFixed(2)}).`
    };
  }
  if (kycStatus !== "verified") {
    return {
      valid: false,
      reason: "Seller KYC verification must be approved before requesting a payout."
    };
  }
  return { valid: true };
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var app = express();
app.use(express.json({ limit: "5mb" }));
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
var ttsApiKey = process.env.GEMINI_API_KEY;
var ttsAi = ttsApiKey && ttsApiKey !== "MY_GEMINI_API_KEY" ? new GoogleGenAI({
  apiKey: ttsApiKey,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build"
    }
  }
}) : null;
var adVoiceoverCache = /* @__PURE__ */ new Map();
async function getSettingsRow() {
  await ensureSeeded();
  const rows = await db.select().from(platformSettings).limit(1);
  if (rows.length > 0) return rows[0];
  const inserted = await db.insert(platformSettings).values({}).returning();
  return inserted[0];
}
function sanitizeUser(u) {
  return {
    id: u.id,
    uid: u.uid,
    email: u.email,
    name: u.name,
    role: u.role,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    country: u.country,
    preferredCurrency: u.preferredCurrency,
    preferredLanguage: u.preferredLanguage,
    emailVerified: u.emailVerified,
    twoFactorEnabled: u.twoFactorEnabled,
    kycStatus: u.kycStatus,
    payoutMethod: u.payoutMethod,
    payoutDetails: u.payoutDetails,
    referralCode: u.referralCode,
    referralCreditsUsd: u.referralCreditsUsd,
    subscriptionPlan: u.subscriptionPlan,
    isSuspended: u.isSuspended,
    createdAt: u.createdAt
  };
}
app.get("/robots.txt", (_req, res) => {
  const baseUrl = process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL" ? process.env.APP_URL : "";
  res.type("text/plain").send(`User-agent: *
Allow: /
${baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml
` : ""}`);
});
app.get("/sitemap.xml", async (_req, res) => {
  try {
    await ensureSeeded();
    const baseUrl = process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL" ? process.env.APP_URL.replace(/\/$/, "") : "https://desireboxx.example";
    const cats = await db.select({ slug: categories.slug }).from(categories);
    const prods = await db.select({ slug: products.slug }).from(products).where(eq2(products.status, "approved"));
    const urls = [
      `${baseUrl}/`,
      `${baseUrl}/compare`,
      `${baseUrl}/film`,
      ...cats.map((c) => `${baseUrl}/?category=${encodeURIComponent(c.slug)}`),
      ...prods.map((p) => `${baseUrl}/?product=${encodeURIComponent(p.slug)}`)
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>`;
    res.type("application/xml").send(xml);
  } catch (err) {
    console.error("Sitemap generation failed:", err);
    res.status(500).send("Unable to generate sitemap");
  }
});
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "DesireBoxx" });
});
app.get("/api/settings/public", async (_req, res) => {
  try {
    const s = await getSettingsRow();
    res.json({
      firstSaleCommissionRate: s.firstSaleCommissionRate,
      standardCommissionRate: s.standardCommissionRate,
      minWithdrawalAmount: s.minWithdrawalAmount,
      taxRatePercent: s.taxRatePercent,
      announcementBanner: s.announcementBanner,
      adCampaignEnabled: s.adCampaignEnabled,
      gateways: getGatewayStatuses()
    });
  } catch (err) {
    console.error("Public settings fetch failed:", err);
    res.status(500).json({ error: "Unable to load platform settings." });
  }
});
var registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters."),
  name: z.string().min(2).max(80),
  role: z.enum(["buyer", "seller"]).default("buyer"),
  country: z.string().min(2).max(60).default("Global"),
  referralCode: z.string().optional(),
  bio: z.string().max(400).optional(),
  payoutMethod: z.string().optional(),
  payoutDetails: z.string().optional()
});
app.post("/api/auth/register", async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid registration data." });
    }
    const emailLower = parsed.data.email.trim().toLowerCase();
    const existing = await db.select().from(users).where(eq2(users.email, emailLower)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists. Please sign in." });
    }
    const uid = `usr_${generateShortCode("DBX").toLowerCase()}`;
    const verificationCode = String(Math.floor(1e5 + Math.random() * 9e5));
    const role = emailLower === OWNER_ADMIN_EMAIL.toLowerCase() ? "admin" : parsed.data.role;
    const [created] = await db.insert(users).values({
      uid,
      email: emailLower,
      name: parsed.data.name.trim(),
      role,
      passwordHash: hashPassword(parsed.data.password),
      country: parsed.data.country,
      bio: parsed.data.bio || null,
      payoutMethod: parsed.data.payoutMethod || "bank_transfer",
      payoutDetails: parsed.data.payoutDetails || null,
      emailVerified: false,
      emailVerificationCode: verificationCode,
      kycStatus: role === "seller" ? "pending" : "unverified",
      referralCode: generateShortCode("DBX"),
      referredBy: parsed.data.referralCode?.trim() || null
    }).returning();
    if (parsed.data.referralCode?.trim()) {
      const refUsers = await db.select().from(users).where(eq2(users.referralCode, parsed.data.referralCode.trim())).limit(1);
      if (refUsers.length > 0) {
        await db.update(users).set({ referralCreditsUsd: refUsers[0].referralCreditsUsd + 5 }).where(eq2(users.id, refUsers[0].id));
      }
    }
    await db.insert(notifications).values({
      userId: created.id,
      title: "Welcome to DesireBoxx",
      body: role === "seller" ? "Your seller account is active! Your first eligible sale carries only a 2.9% commission." : "Welcome! Verify your email code to enable full security protections."
    });
    const token = signSessionToken(created.uid, created.email);
    res.status(201).json({
      token,
      user: sanitizeUser(created),
      verificationCodePreview: verificationCode
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});
var loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  otpCode: z.string().optional()
});
app.post("/api/auth/login", async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Please provide a valid email and password." });
    }
    const emailLower = parsed.data.email.trim().toLowerCase();
    const found = await db.select().from(users).where(eq2(users.email, emailLower)).limit(1);
    if (found.length === 0 || !found[0].passwordHash) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const user = found[0];
    if (!user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await db.insert(fraudEvents).values({
        userId: user.id,
        eventType: "failed_login_attempt",
        severity: "low",
        details: `Failed password attempt for ${emailLower}`
      });
      return res.status(401).json({ error: "Invalid email or password." });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: "This account has been suspended." });
    }
    if (user.twoFactorEnabled && user.twoFactorSecret) {
      const expectedOtp = generateTwoFactorOtp(user.twoFactorSecret);
      if (!parsed.data.otpCode) {
        return res.status(200).json({
          requiresTwoFactor: true,
          otpPreviewHint: expectedOtp,
          message: "Two-factor authentication code required."
        });
      }
      if (parsed.data.otpCode.trim() !== expectedOtp) {
        return res.status(401).json({ error: "Invalid 2FA verification code." });
      }
    }
    const token = signSessionToken(user.uid, user.email);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed." });
  }
});
app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    const full = await db.select().from(users).where(eq2(users.id, req.dbUser.id)).limit(1);
    const unreadRows = await db.select({ value: sql`count(*)::int` }).from(notifications).where(and(eq2(notifications.userId, req.dbUser.id), eq2(notifications.isRead, false)));
    res.json({
      user: sanitizeUser(full[0]),
      unreadNotifications: unreadRows[0]?.value ?? 0
    });
  } catch (err) {
    console.error("Me endpoint failed:", err);
    res.status(500).json({ error: "Unable to fetch user profile." });
  }
});
app.post("/api/auth/become-seller", requireAuth, async (req, res) => {
  try {
    const schema = z.object({
      bio: z.string().min(5).max(500),
      country: z.string().min(2).max(60),
      payoutMethod: z.enum(["bank_transfer", "paypal", "razorpay_payout", "upi"]),
      payoutDetails: z.string().min(4).max(200),
      kycDocumentRef: z.string().min(4).max(120)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Incomplete seller details." });
    }
    const nextRole = req.dbUser.role === "admin" ? "admin" : "seller";
    const [updated] = await db.update(users).set({
      role: nextRole,
      bio: parsed.data.bio,
      country: parsed.data.country,
      payoutMethod: parsed.data.payoutMethod,
      payoutDetails: parsed.data.payoutDetails,
      kycDocumentRef: parsed.data.kycDocumentRef,
      kycStatus: "pending"
    }).where(eq2(users.id, req.dbUser.id)).returning();
    await db.insert(notifications).values({
      userId: updated.id,
      title: "Seller Profile Registered",
      body: "You can now upload digital products! Your KYC document is queued for admin verification."
    });
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error("Become seller failed:", err);
    res.status(500).json({ error: "Unable to register seller account." });
  }
});
app.post("/api/auth/verify-email", requireAuth, async (req, res) => {
  try {
    const code = String(req.body?.code || "").trim();
    const [u] = await db.select().from(users).where(eq2(users.id, req.dbUser.id)).limit(1);
    if (!u) return res.status(404).json({ error: "User not found." });
    if (u.emailVerified) return res.json({ user: sanitizeUser(u) });
    if (!code || code !== u.emailVerificationCode) {
      return res.status(400).json({ error: "Invalid verification code." });
    }
    const [updated] = await db.update(users).set({ emailVerified: true, emailVerificationCode: null }).where(eq2(users.id, u.id)).returning();
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error("Verify email failed:", err);
    res.status(500).json({ error: "Unable to verify email." });
  }
});
app.post("/api/auth/2fa/toggle", requireAuth, async (req, res) => {
  try {
    const enable = Boolean(req.body?.enable);
    const secret = enable ? generateShortCode("2FA") : null;
    const [updated] = await db.update(users).set({ twoFactorEnabled: enable, twoFactorSecret: secret }).where(eq2(users.id, req.dbUser.id)).returning();
    res.json({
      user: sanitizeUser(updated),
      twoFactorPreviewCode: secret ? generateTwoFactorOtp(secret) : null
    });
  } catch (err) {
    console.error("2FA toggle failed:", err);
    res.status(500).json({ error: "Unable to update 2FA settings." });
  }
});
app.post("/api/auth/password-reset/request", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ error: "Email is required." });
    const found = await db.select().from(users).where(eq2(users.email, email)).limit(1);
    if (found.length === 0) {
      return res.json({ sent: true, message: "If an account matches, a reset token has been generated." });
    }
    const resetCode = generateShortCode("RST");
    await db.update(users).set({ emailVerificationCode: resetCode }).where(eq2(users.id, found[0].id));
    res.json({
      sent: true,
      resetCodePreview: resetCode,
      message: "Password recovery token issued."
    });
  } catch (err) {
    console.error("Password reset request failed:", err);
    res.status(500).json({ error: "Unable to process password recovery." });
  }
});
app.post("/api/auth/password-reset/confirm", async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      code: z.string().min(4),
      newPassword: z.string().min(8)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid password recovery fields." });
    }
    const found = await db.select().from(users).where(eq2(users.email, parsed.data.email.trim().toLowerCase())).limit(1);
    if (found.length === 0 || found[0].emailVerificationCode !== parsed.data.code.trim()) {
      return res.status(400).json({ error: "Invalid or expired recovery token." });
    }
    await db.update(users).set({ passwordHash: hashPassword(parsed.data.newPassword), emailVerificationCode: null }).where(eq2(users.id, found[0].id));
    res.json({ success: true });
  } catch (err) {
    console.error("Password reset confirm failed:", err);
    res.status(500).json({ error: "Unable to reset password." });
  }
});
app.patch("/api/auth/profile", requireAuth, async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2).max(80).optional(),
      bio: z.string().max(500).optional(),
      country: z.string().min(2).max(60).optional(),
      preferredCurrency: z.enum(["USD", "INR", "EUR", "GBP", "AED", "SGD", "JPY"]).optional(),
      preferredLanguage: z.enum(["en", "hi", "es", "fr", "de"]).optional(),
      payoutMethod: z.string().optional(),
      payoutDetails: z.string().optional(),
      subscriptionPlan: z.enum(["free", "creator_pro", "enterprise"]).optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid profile update payload." });
    }
    const [updated] = await db.update(users).set(parsed.data).where(eq2(users.id, req.dbUser.id)).returning();
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error("Profile update failed:", err);
    res.status(500).json({ error: "Unable to update profile." });
  }
});
app.get("/api/admin/claim-status", async (_req, res) => {
  try {
    const settings = await getSettingsRow();
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const claimed = envPasscodeSet || Boolean(settings.adminPasscodeHash);
    res.json({ claimed, envManaged: envPasscodeSet });
  } catch (err) {
    console.error("Admin claim status failed:", err);
    res.status(500).json({ error: "Unable to check admin status." });
  }
});
app.post("/api/admin/claim", async (req, res) => {
  try {
    const settings = await getSettingsRow();
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return res.status(403).json({ error: "Admin passcode is managed via server environment configuration." });
    }
    if (settings.adminPasscodeHash) {
      return res.status(403).json({ error: "Owner/Admin credentials have already been claimed." });
    }
    const schema = z.object({
      name: z.string().min(2).max(80).default("DesireBoxx Owner"),
      email: z.string().email().default(OWNER_ADMIN_EMAIL),
      passcode: z.string().min(8, "Admin passcode must be at least 8 characters.")
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid admin claim input." });
    }
    const passcodeHash = hashPassword(parsed.data.passcode);
    await db.update(platformSettings).set({ adminPasscodeHash: passcodeHash, updatedAt: /* @__PURE__ */ new Date() }).where(eq2(platformSettings.id, settings.id));
    const emailLower = parsed.data.email.trim().toLowerCase();
    const existing = await db.select().from(users).where(eq2(users.email, emailLower)).limit(1);
    let adminUser;
    if (existing.length > 0) {
      const [u] = await db.update(users).set({ role: "admin", kycStatus: "verified", emailVerified: true, passwordHash: passcodeHash }).where(eq2(users.id, existing[0].id)).returning();
      adminUser = u;
    } else {
      const [u] = await db.insert(users).values({
        uid: `adm_${generateShortCode("DBX").toLowerCase()}`,
        email: emailLower,
        name: parsed.data.name.trim(),
        role: "admin",
        passwordHash: passcodeHash,
        emailVerified: true,
        kycStatus: "verified",
        referralCode: generateShortCode("ADM")
      }).returning();
      adminUser = u;
    }
    const token = signSessionToken(adminUser.uid, adminUser.email);
    res.json({ token, user: sanitizeUser(adminUser) });
  } catch (err) {
    console.error("Admin claim failed:", err);
    res.status(500).json({ error: "Unable to claim admin workspace." });
  }
});
app.post("/api/admin/login", async (req, res) => {
  try {
    const settings = await getSettingsRow();
    const passcode = String(req.body?.passcode || "");
    if (!passcode) {
      return res.status(400).json({ error: "Admin passcode is required." });
    }
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;
    if (envPass) {
      valid = passcode === envPass;
    } else if (settings.adminPasscodeHash) {
      valid = verifyPassword(passcode, settings.adminPasscodeHash);
    }
    if (!valid) {
      return res.status(401).json({ error: "Invalid Owner/Admin passcode." });
    }
    const existingAdmins = await db.select().from(users).where(eq2(users.role, "admin")).limit(1);
    let adminUser = existingAdmins[0];
    if (!adminUser) {
      const [u] = await db.insert(users).values({
        uid: `adm_${generateShortCode("DBX").toLowerCase()}`,
        email: OWNER_ADMIN_EMAIL,
        name: "DesireBoxx Owner",
        role: "admin",
        emailVerified: true,
        kycStatus: "verified",
        referralCode: generateShortCode("ADM")
      }).returning();
      adminUser = u;
    }
    const token = signSessionToken(adminUser.uid, adminUser.email);
    res.json({ token, user: sanitizeUser(adminUser) });
  } catch (err) {
    console.error("Admin login failed:", err);
    res.status(500).json({ error: "Admin login failed." });
  }
});
app.get("/api/categories", async (_req, res) => {
  try {
    await ensureSeeded();
    const catRows = await db.select().from(categories).orderBy(categories.categoryNumber);
    const prodCounts = await db.select({
      categoryId: products.categoryId,
      count: sql`count(*)::int`
    }).from(products).where(eq2(products.status, "approved")).groupBy(products.categoryId);
    const countMap = new Map(prodCounts.map((r) => [r.categoryId, r.count]));
    res.json(
      catRows.map((c) => ({
        ...c,
        activeListingsCount: countMap.get(c.id) ?? 0
      }))
    );
  } catch (err) {
    console.error("Categories fetch failed:", err);
    res.status(500).json({ error: "Unable to load categories." });
  }
});
app.get("/api/products", async (req, res) => {
  try {
    await ensureSeeded();
    const q = String(req.query.q || "").trim().toLowerCase();
    const categorySlug = String(req.query.category || "").trim();
    const groupName = String(req.query.group || "").trim();
    const sort = String(req.query.sort || "featured");
    const featuredOnly = req.query.featured === "true";
    const flashOnly = req.query.flash === "true";
    const rows = await db.select({
      id: products.id,
      sellerId: products.sellerId,
      categoryId: products.categoryId,
      title: products.title,
      slug: products.slug,
      summary: products.summary,
      description: products.description,
      featuresJson: products.featuresJson,
      priceUsd: products.priceUsd,
      discountPercent: products.discountPercent,
      fileFormat: products.fileFormat,
      fileSize: products.fileSize,
      compatibility: products.compatibility,
      version: products.version,
      licenseType: products.licenseType,
      previewUrl: products.previewUrl,
      imageUrl: products.imageUrl,
      isDemo: products.isDemo,
      isFeatured: products.isFeatured,
      isFlashSale: products.isFlashSale,
      isBundle: products.isBundle,
      status: products.status,
      salesCount: products.salesCount,
      downloadCount: products.downloadCount,
      ratingAvg: products.ratingAvg,
      reviewCount: products.reviewCount,
      createdAt: products.createdAt,
      sellerName: users.name,
      sellerKycStatus: users.kycStatus,
      sellerCountry: users.country,
      categoryName: categories.name,
      categorySlug: categories.slug,
      groupName: categories.groupName
    }).from(products).innerJoin(users, eq2(products.sellerId, users.id)).innerJoin(categories, eq2(products.categoryId, categories.id)).where(eq2(products.status, "approved"));
    let filtered = rows.filter((p) => {
      if (q) {
        const hay = `${p.title} ${p.summary} ${p.categoryName} ${p.groupName} ${p.compatibility}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categorySlug && p.categorySlug !== categorySlug) return false;
      if (groupName && p.groupName !== groupName) return false;
      if (featuredOnly && !p.isFeatured) return false;
      if (flashOnly && !p.isFlashSale) return false;
      return true;
    });
    const eff = (p) => p.discountPercent ? p.priceUsd * (1 - p.discountPercent / 100) : p.priceUsd;
    if (sort === "price_asc") filtered.sort((a, b) => eff(a) - eff(b));
    else if (sort === "price_desc") filtered.sort((a, b) => eff(b) - eff(a));
    else if (sort === "rating") filtered.sort((a, b) => b.ratingAvg - a.ratingAvg);
    else if (sort === "newest")
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    else filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.id - a.id);
    res.json(filtered);
  } catch (err) {
    console.error("Products fetch failed:", err);
    res.status(500).json({ error: "Unable to load products." });
  }
});
app.get("/api/products/:slug", async (req, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || "");
    const rows = await db.select({
      id: products.id,
      sellerId: products.sellerId,
      categoryId: products.categoryId,
      title: products.title,
      slug: products.slug,
      summary: products.summary,
      description: products.description,
      featuresJson: products.featuresJson,
      priceUsd: products.priceUsd,
      discountPercent: products.discountPercent,
      fileFormat: products.fileFormat,
      fileSize: products.fileSize,
      compatibility: products.compatibility,
      version: products.version,
      licenseType: products.licenseType,
      previewUrl: products.previewUrl,
      imageUrl: products.imageUrl,
      isDemo: products.isDemo,
      isFeatured: products.isFeatured,
      isFlashSale: products.isFlashSale,
      isBundle: products.isBundle,
      status: products.status,
      salesCount: products.salesCount,
      downloadCount: products.downloadCount,
      ratingAvg: products.ratingAvg,
      reviewCount: products.reviewCount,
      createdAt: products.createdAt,
      sellerName: users.name,
      sellerBio: users.bio,
      sellerKycStatus: users.kycStatus,
      sellerCountry: users.country,
      categoryName: categories.name,
      categorySlug: categories.slug,
      groupName: categories.groupName
    }).from(products).innerJoin(users, eq2(products.sellerId, users.id)).innerJoin(categories, eq2(products.categoryId, categories.id)).where(eq2(products.slug, slug)).limit(1);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Product not found." });
    }
    const product = rows[0];
    const productReviews = await db.select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      buyerName: users.name,
      buyerCountry: users.country
    }).from(reviews).innerJoin(users, eq2(reviews.buyerId, users.id)).where(eq2(reviews.productId, product.id)).orderBy(desc(reviews.createdAt));
    const related = await db.select({
      id: products.id,
      title: products.title,
      slug: products.slug,
      summary: products.summary,
      priceUsd: products.priceUsd,
      discountPercent: products.discountPercent,
      imageUrl: products.imageUrl,
      isDemo: products.isDemo,
      categoryName: categories.name,
      categorySlug: categories.slug
    }).from(products).innerJoin(categories, eq2(products.categoryId, categories.id)).where(and(eq2(products.status, "approved"), ne(products.id, product.id))).limit(4);
    res.json({ product, reviews: productReviews, related });
  } catch (err) {
    console.error("Product detail failed:", err);
    res.status(500).json({ error: "Unable to load product details." });
  }
});
app.get("/api/seller/overview", requireAuth, requireSeller, async (req, res) => {
  try {
    const sellerId = req.dbUser.id;
    const settings = await getSettingsRow();
    const myProducts = await db.select({
      id: products.id,
      title: products.title,
      slug: products.slug,
      summary: products.summary,
      description: products.description,
      featuresJson: products.featuresJson,
      priceUsd: products.priceUsd,
      discountPercent: products.discountPercent,
      fileFormat: products.fileFormat,
      fileSize: products.fileSize,
      compatibility: products.compatibility,
      version: products.version,
      licenseType: products.licenseType,
      imageUrl: products.imageUrl,
      categoryId: products.categoryId,
      categoryName: categories.name,
      status: products.status,
      isDemo: products.isDemo,
      isFeatured: products.isFeatured,
      isFlashSale: products.isFlashSale,
      salesCount: products.salesCount,
      downloadCount: products.downloadCount,
      ratingAvg: products.ratingAvg,
      reviewCount: products.reviewCount,
      createdAt: products.createdAt
    }).from(products).innerJoin(categories, eq2(products.categoryId, categories.id)).where(eq2(products.sellerId, sellerId)).orderBy(desc(products.createdAt));
    const myOrders = await db.select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      productTitle: products.title,
      gateway: orders.gateway,
      grossAmountUsd: orders.grossAmountUsd,
      gatewayFeeUsd: orders.gatewayFeeUsd,
      commissionRateApplied: orders.commissionRateApplied,
      isFirstSale: orders.isFirstSale,
      platformCommissionUsd: orders.platformCommissionUsd,
      sellerNetEarningsUsd: orders.sellerNetEarningsUsd,
      paymentStatus: orders.paymentStatus,
      createdAt: orders.createdAt
    }).from(orders).innerJoin(products, eq2(orders.productId, products.id)).where(eq2(orders.sellerId, sellerId)).orderBy(desc(orders.createdAt));
    const completedOrders = myOrders.filter((o) => o.paymentStatus === "completed");
    const totalGrossSalesUsd = completedOrders.reduce((s, o) => s + o.grossAmountUsd, 0);
    const totalCommissionPaidUsd = completedOrders.reduce((s, o) => s + o.platformCommissionUsd, 0);
    const totalGatewayFeesUsd = completedOrders.reduce((s, o) => s + o.gatewayFeeUsd, 0);
    const totalNetEarningsUsd = completedOrders.reduce((s, o) => s + o.sellerNetEarningsUsd, 0);
    const myWithdrawals = await db.select().from(withdrawals).where(eq2(withdrawals.sellerId, sellerId)).orderBy(desc(withdrawals.createdAt));
    const reservedWithdrawalsUsd = myWithdrawals.filter((w) => w.status === "pending" || w.status === "approved" || w.status === "completed").reduce((s, w) => s + w.amountUsd, 0);
    const pendingWithdrawalBalanceUsd = myWithdrawals.filter((w) => w.status === "pending" || w.status === "approved").reduce((s, w) => s + w.amountUsd, 0);
    const availableBalanceUsd = Math.max(0, Math.round((totalNetEarningsUsd - reservedWithdrawalsUsd) * 100) / 100);
    const myCoupons = await db.select().from(coupons).where(eq2(coupons.sellerId, sellerId)).orderBy(desc(coupons.createdAt));
    const myReviews = await db.select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      productTitle: products.title,
      buyerName: users.name
    }).from(reviews).innerJoin(products, eq2(reviews.productId, products.id)).innerJoin(users, eq2(reviews.buyerId, users.id)).where(eq2(products.sellerId, sellerId)).orderBy(desc(reviews.createdAt));
    const myTickets = await db.select().from(supportTickets).where(eq2(supportTickets.userId, sellerId)).orderBy(desc(supportTickets.createdAt));
    res.json({
      metrics: {
        totalProducts: myProducts.length,
        completedSalesCount: completedOrders.length,
        nextSaleCommissionRate: completedOrders.length === 0 ? settings.firstSaleCommissionRate : settings.standardCommissionRate,
        isEligibleForFirstSaleRate: completedOrders.length === 0,
        totalGrossSalesUsd,
        totalCommissionPaidUsd,
        totalGatewayFeesUsd,
        totalNetEarningsUsd,
        availableBalanceUsd,
        pendingWithdrawalBalanceUsd,
        minWithdrawalAmount: settings.minWithdrawalAmount
      },
      products: myProducts,
      orders: myOrders,
      withdrawals: myWithdrawals,
      coupons: myCoupons,
      reviews: myReviews,
      tickets: myTickets
    });
  } catch (err) {
    console.error("Seller overview failed:", err);
    res.status(500).json({ error: "Unable to load seller dashboard." });
  }
});
var productUpsertSchema = z.object({
  categoryId: z.number().int().positive(),
  title: z.string().min(4).max(140),
  summary: z.string().min(10).max(240),
  description: z.string().min(20).max(4e3),
  features: z.array(z.string().min(2)).min(1).max(12),
  priceUsd: z.number().min(1).max(1e4),
  discountPercent: z.number().int().min(0).max(80).default(0),
  fileFormat: z.string().min(2).max(60),
  fileSize: z.string().min(2).max(40),
  compatibility: z.string().min(2).max(120),
  version: z.string().min(1).max(24).default("1.0.0"),
  licenseType: z.string().min(4).max(100).default("Standard Commercial License"),
  previewUrl: z.string().optional(),
  imageUrl: z.string().min(4),
  assetContent: z.string().min(10).max(5e4),
  isFlashSale: z.boolean().default(false),
  isBundle: z.boolean().default(false)
});
app.post("/api/seller/products", requireAuth, requireSeller, async (req, res) => {
  try {
    const parsed = productUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid product fields." });
    }
    const baseSlug = slugify(parsed.data.title);
    const uniqueSlug = `${baseSlug}-${generateShortCode("P").toLowerCase()}`;
    const [created] = await db.insert(products).values({
      sellerId: req.dbUser.id,
      categoryId: parsed.data.categoryId,
      title: parsed.data.title.trim(),
      slug: uniqueSlug,
      summary: parsed.data.summary.trim(),
      description: parsed.data.description.trim(),
      featuresJson: JSON.stringify(parsed.data.features),
      priceUsd: parsed.data.priceUsd,
      discountPercent: parsed.data.discountPercent,
      fileFormat: parsed.data.fileFormat,
      fileSize: parsed.data.fileSize,
      compatibility: parsed.data.compatibility,
      version: parsed.data.version,
      licenseType: parsed.data.licenseType,
      previewUrl: parsed.data.previewUrl || null,
      imageUrl: parsed.data.imageUrl,
      assetPayload: parsed.data.assetContent,
      isDemo: false,
      status: "approved",
      isFlashSale: parsed.data.isFlashSale,
      isBundle: parsed.data.isBundle
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    console.error("Create product failed:", err);
    res.status(500).json({ error: "Unable to publish product." });
  }
});
app.patch("/api/seller/products/:id", requireAuth, requireSeller, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.select().from(products).where(eq2(products.id, id)).limit(1);
    if (existing.length === 0) return res.status(404).json({ error: "Product not found." });
    if (existing[0].sellerId !== req.dbUser.id && req.dbUser.role !== "admin") {
      return res.status(403).json({ error: "You can only edit your own products." });
    }
    const parsed = productUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid product update." });
    }
    const updateValues = {};
    if (parsed.data.categoryId !== void 0) updateValues.categoryId = parsed.data.categoryId;
    if (parsed.data.title !== void 0) updateValues.title = parsed.data.title.trim();
    if (parsed.data.summary !== void 0) updateValues.summary = parsed.data.summary.trim();
    if (parsed.data.description !== void 0) updateValues.description = parsed.data.description.trim();
    if (parsed.data.features !== void 0) updateValues.featuresJson = JSON.stringify(parsed.data.features);
    if (parsed.data.priceUsd !== void 0) updateValues.priceUsd = parsed.data.priceUsd;
    if (parsed.data.discountPercent !== void 0) updateValues.discountPercent = parsed.data.discountPercent;
    if (parsed.data.fileFormat !== void 0) updateValues.fileFormat = parsed.data.fileFormat;
    if (parsed.data.fileSize !== void 0) updateValues.fileSize = parsed.data.fileSize;
    if (parsed.data.compatibility !== void 0) updateValues.compatibility = parsed.data.compatibility;
    if (parsed.data.version !== void 0) updateValues.version = parsed.data.version;
    if (parsed.data.licenseType !== void 0) updateValues.licenseType = parsed.data.licenseType;
    if (parsed.data.imageUrl !== void 0) updateValues.imageUrl = parsed.data.imageUrl;
    if (parsed.data.assetContent !== void 0) updateValues.assetPayload = parsed.data.assetContent;
    if (parsed.data.isFlashSale !== void 0) updateValues.isFlashSale = parsed.data.isFlashSale;
    if (parsed.data.isBundle !== void 0) updateValues.isBundle = parsed.data.isBundle;
    const [updated] = await db.update(products).set(updateValues).where(eq2(products.id, id)).returning();
    res.json(updated);
  } catch (err) {
    console.error("Update product failed:", err);
    res.status(500).json({ error: "Unable to update product." });
  }
});
app.post("/api/seller/coupons", requireAuth, requireSeller, async (req, res) => {
  try {
    const schema = z.object({
      code: z.string().min(3).max(24),
      discountPercent: z.number().int().min(5).max(75),
      maxUses: z.number().int().min(1).max(1e4).default(100)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid coupon." });
    }
    const code = parsed.data.code.trim().toUpperCase();
    const [created] = await db.insert(coupons).values({
      sellerId: req.dbUser.id,
      code,
      discountPercent: parsed.data.discountPercent,
      maxUses: parsed.data.maxUses
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    console.error("Coupon create failed:", err);
    res.status(400).json({ error: "Coupon code already exists or could not be created." });
  }
});
app.post("/api/seller/withdrawals", requireAuth, requireSeller, async (req, res) => {
  try {
    const schema = z.object({
      amountUsd: z.number().positive(),
      payoutMethod: z.enum(["bank_transfer", "paypal", "razorpay_payout", "upi"]),
      payoutAccount: z.string().min(4).max(120)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid withdrawal request." });
    }
    const sellerId = req.dbUser.id;
    const settings = await getSettingsRow();
    const completedOrders = await db.select().from(orders).where(and(eq2(orders.sellerId, sellerId), eq2(orders.paymentStatus, "completed")));
    const totalEarned = completedOrders.reduce((s, o) => s + o.sellerNetEarningsUsd, 0);
    const existingWithdrawals = await db.select().from(withdrawals).where(eq2(withdrawals.sellerId, sellerId));
    const reserved = existingWithdrawals.filter((w) => w.status !== "rejected").reduce((s, w) => s + w.amountUsd, 0);
    const availableBalanceUsd = Math.max(0, Math.round((totalEarned - reserved) * 100) / 100);
    const check = validateWithdrawalRequest({
      requestedAmountUsd: parsed.data.amountUsd,
      availableBalanceUsd,
      minWithdrawalAmountUsd: settings.minWithdrawalAmount,
      kycStatus: req.dbUser.kycStatus
    });
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }
    const masked = parsed.data.payoutAccount.length > 4 ? `${"*".repeat(Math.max(4, parsed.data.payoutAccount.length - 4))}${parsed.data.payoutAccount.slice(-4)}` : parsed.data.payoutAccount;
    const [created] = await db.insert(withdrawals).values({
      sellerId,
      amountUsd: Math.round(parsed.data.amountUsd * 100) / 100,
      payoutMethod: parsed.data.payoutMethod,
      payoutAccountMasked: masked,
      transactionRef: generateShortCode("WDR"),
      status: "pending"
    }).returning();
    await db.insert(notifications).values({
      userId: sellerId,
      title: "Withdrawal Request Submitted",
      body: `Request ${created.transactionRef} for $${created.amountUsd.toFixed(2)} USD is awaiting admin payout approval.`
    });
    res.status(201).json(created);
  } catch (err) {
    console.error("Withdrawal request failed:", err);
    res.status(500).json({ error: "Unable to submit withdrawal request." });
  }
});
app.get("/api/buyer/overview", requireAuth, async (req, res) => {
  try {
    const buyerId = req.dbUser.id;
    const myOrders = await db.select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      productId: orders.productId,
      productTitle: products.title,
      productSlug: products.slug,
      productFormat: products.fileFormat,
      productVersion: products.version,
      sellerName: users.name,
      gateway: orders.gateway,
      gatewayTransactionId: orders.gatewayTransactionId,
      currency: orders.currency,
      grossAmountUsd: orders.grossAmountUsd,
      discountAmountUsd: orders.discountAmountUsd,
      gatewayFeeUsd: orders.gatewayFeeUsd,
      taxAmountUsd: orders.taxAmountUsd,
      commissionRateApplied: orders.commissionRateApplied,
      platformCommissionUsd: orders.platformCommissionUsd,
      sellerNetEarningsUsd: orders.sellerNetEarningsUsd,
      paymentStatus: orders.paymentStatus,
      licenseKey: orders.licenseKey,
      watermarkId: orders.watermarkId,
      createdAt: orders.createdAt
    }).from(orders).innerJoin(products, eq2(orders.productId, products.id)).innerJoin(users, eq2(orders.sellerId, users.id)).where(eq2(orders.buyerId, buyerId)).orderBy(desc(orders.createdAt));
    const wishlistRows = await db.select({
      wishlistId: wishlists.id,
      productId: products.id,
      title: products.title,
      slug: products.slug,
      summary: products.summary,
      priceUsd: products.priceUsd,
      discountPercent: products.discountPercent,
      imageUrl: products.imageUrl,
      categoryName: categories.name
    }).from(wishlists).innerJoin(products, eq2(wishlists.productId, products.id)).innerJoin(categories, eq2(products.categoryId, categories.id)).where(eq2(wishlists.userId, buyerId));
    const myDisputes = await db.select().from(refundDisputes).where(eq2(refundDisputes.buyerId, buyerId)).orderBy(desc(refundDisputes.createdAt));
    const myTickets = await db.select().from(supportTickets).where(eq2(supportTickets.userId, buyerId)).orderBy(desc(supportTickets.createdAt));
    const myNotifications = await db.select().from(notifications).where(eq2(notifications.userId, buyerId)).orderBy(desc(notifications.createdAt)).limit(20);
    res.json({
      orders: myOrders,
      wishlist: wishlistRows,
      disputes: myDisputes,
      tickets: myTickets,
      notifications: myNotifications
    });
  } catch (err) {
    console.error("Buyer overview failed:", err);
    res.status(500).json({ error: "Unable to load buyer dashboard." });
  }
});
app.post("/api/buyer/wishlist", requireAuth, async (req, res) => {
  try {
    const productId = Number(req.body?.productId);
    if (!productId) return res.status(400).json({ error: "Product ID required." });
    const existing = await db.select().from(wishlists).where(and(eq2(wishlists.userId, req.dbUser.id), eq2(wishlists.productId, productId))).limit(1);
    if (existing.length > 0) {
      await db.delete(wishlists).where(eq2(wishlists.id, existing[0].id));
      return res.json({ saved: false });
    }
    await db.insert(wishlists).values({ userId: req.dbUser.id, productId });
    res.json({ saved: true });
  } catch (err) {
    console.error("Wishlist toggle failed:", err);
    res.status(500).json({ error: "Unable to update wishlist." });
  }
});
app.post("/api/checkout/preview", async (req, res) => {
  try {
    const schema = z.object({
      productIds: z.array(z.number().int().positive()).min(1),
      gateway: z.enum(["stripe", "razorpay", "paypal", "payu", "upi", "bank_transfer"]),
      couponCode: z.string().optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid checkout preview request." });
    }
    const settings = await getSettingsRow();
    let couponDiscountPercent = 0;
    let validCouponCode = null;
    if (parsed.data.couponCode?.trim()) {
      const code = parsed.data.couponCode.trim().toUpperCase();
      const found = await db.select().from(coupons).where(eq2(coupons.code, code)).limit(1);
      if (found.length > 0 && found[0].isActive && found[0].usedCount < found[0].maxUses) {
        couponDiscountPercent = found[0].discountPercent;
        validCouponCode = found[0].code;
      }
    }
    const items = [];
    for (const pid of parsed.data.productIds) {
      const [prod] = await db.select().from(products).where(eq2(products.id, pid)).limit(1);
      if (!prod) continue;
      const [{ value: priorSales }] = await db.select({ value: sql`count(*)::int` }).from(orders).where(and(eq2(orders.sellerId, prod.sellerId), eq2(orders.paymentStatus, "completed")));
      const breakdown = calculateTransactionBreakdown({
        priceUsd: prod.priceUsd,
        discountPercent: prod.discountPercent,
        couponDiscountPercent,
        priorCompletedSalesCount: priorSales,
        firstSaleRate: settings.firstSaleCommissionRate,
        standardRate: settings.standardCommissionRate,
        gateway: parsed.data.gateway,
        taxRatePercent: settings.taxRatePercent
      });
      items.push({
        productId: prod.id,
        title: prod.title,
        breakdown
      });
    }
    res.json({
      validCouponCode,
      couponDiscountPercent,
      items
    });
  } catch (err) {
    console.error("Checkout preview failed:", err);
    res.status(500).json({ error: "Unable to calculate checkout breakdown." });
  }
});
app.post("/api/checkout/create", requireAuth, async (req, res) => {
  try {
    const schema = z.object({
      productIds: z.array(z.number().int().positive()).min(1),
      gateway: z.enum(["stripe", "razorpay", "paypal", "payu", "upi", "bank_transfer"]),
      currency: z.enum(["USD", "INR", "EUR", "GBP", "AED", "SGD", "JPY"]).default("USD"),
      couponCode: z.string().optional(),
      paymentReference: z.string().optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid checkout input." });
    }
    const gwStatus = getGatewayStatuses().find((g) => g.id === parsed.data.gateway);
    if (!gwStatus || !gwStatus.configured) {
      return res.status(400).json({
        error: `${gwStatus?.name || parsed.data.gateway} server credentials are not configured yet. Configure official gateway keys in environment secrets, or select UPI Direct / Bank Transfer reference verification.`
      });
    }
    if ((parsed.data.gateway === "upi" || parsed.data.gateway === "bank_transfer") && (!parsed.data.paymentReference || parsed.data.paymentReference.trim().length < 6)) {
      return res.status(400).json({
        error: "Please enter a valid UPI UTR or Bank Transfer Reference ID (min 6 characters) for verification."
      });
    }
    const settings = await getSettingsRow();
    let couponDiscountPercent = 0;
    let couponRow = null;
    if (parsed.data.couponCode?.trim()) {
      const found = await db.select().from(coupons).where(eq2(coupons.code, parsed.data.couponCode.trim().toUpperCase())).limit(1);
      if (found.length > 0 && found[0].isActive && found[0].usedCount < found[0].maxUses) {
        couponDiscountPercent = found[0].discountPercent;
        couponRow = found[0];
      }
    }
    const createdOrders = [];
    for (const pid of parsed.data.productIds) {
      const [prod] = await db.select().from(products).where(eq2(products.id, pid)).limit(1);
      if (!prod) continue;
      if (prod.sellerId === req.dbUser.id) {
        return res.status(400).json({ error: `You cannot purchase your own product (${prod.title}).` });
      }
      const [{ value: priorSales }] = await db.select({ value: sql`count(*)::int` }).from(orders).where(and(eq2(orders.sellerId, prod.sellerId), eq2(orders.paymentStatus, "completed")));
      const breakdown = calculateTransactionBreakdown({
        priceUsd: prod.priceUsd,
        discountPercent: prod.discountPercent,
        couponDiscountPercent: couponRow && couponRow.sellerId === prod.sellerId ? couponDiscountPercent : 0,
        priorCompletedSalesCount: priorSales,
        firstSaleRate: settings.firstSaleCommissionRate,
        standardRate: settings.standardCommissionRate,
        gateway: parsed.data.gateway,
        taxRatePercent: settings.taxRatePercent
      });
      const orderNumber = generateShortCode("ORD");
      let gatewayTxId = parsed.data.paymentReference?.trim() || generateShortCode("REF");
      let gatewayPayload = {};
      if (parsed.data.gateway === "stripe") {
        const intent = await createStripePaymentIntent(breakdown.totalChargedToBuyerUsd, orderNumber);
        gatewayTxId = intent.intentId;
        gatewayPayload = { clientSecret: intent.clientSecret };
      } else if (parsed.data.gateway === "razorpay") {
        const rz = await createRazorpayOrder(breakdown.totalChargedToBuyerUsd, orderNumber);
        gatewayTxId = rz.razorpayOrderId;
        gatewayPayload = rz;
      }
      const [order] = await db.insert(orders).values({
        orderNumber,
        buyerId: req.dbUser.id,
        productId: prod.id,
        sellerId: prod.sellerId,
        gateway: parsed.data.gateway,
        gatewayTransactionId: gatewayTxId,
        currency: parsed.data.currency,
        grossAmountUsd: breakdown.subtotalAfterDiscountsUsd,
        discountAmountUsd: breakdown.productDiscountUsd + breakdown.couponDiscountUsd,
        couponCode: couponRow ? couponRow.code : null,
        gatewayFeeUsd: breakdown.gatewayFeeUsd,
        taxAmountUsd: breakdown.taxAmountUsd,
        commissionRateApplied: breakdown.commissionRateApplied,
        isFirstSale: breakdown.isFirstSale,
        platformCommissionUsd: breakdown.platformCommissionUsd,
        sellerNetEarningsUsd: breakdown.sellerNetEarningsUsd,
        commissionDeducted: false,
        // Deducted atomically only when payment is verified
        paymentStatus: "pending_verification",
        licenseKey: generateShortCode("LIC"),
        watermarkId: `WM-${req.dbUser.id}-${generateShortCode("DBX")}`
      }).returning();
      createdOrders.push({ order, gatewayPayload });
    }
    if (couponRow) {
      await db.update(coupons).set({ usedCount: couponRow.usedCount + 1 }).where(eq2(coupons.id, couponRow.id));
    }
    await db.insert(notifications).values({
      userId: req.dbUser.id,
      title: "Order Placed \u2014 Pending Verification",
      body: `${createdOrders.length} order(s) created and awaiting payment settlement verification.`
    });
    res.status(201).json({ orders: createdOrders });
  } catch (err) {
    console.error("Checkout create failed:", err);
    res.status(500).json({ error: err?.message || "Unable to initiate checkout." });
  }
});
app.post("/api/checkout/verify", requireAuth, async (req, res) => {
  try {
    const schema = z.object({
      orderId: z.number().int().positive(),
      razorpayPaymentId: z.string().optional(),
      razorpaySignature: z.string().optional(),
      paypalOrderId: z.string().optional(),
      payuParams: z.record(z.string(), z.string()).optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid verification payload." });
    }
    const [order] = await db.select().from(orders).where(eq2(orders.id, parsed.data.orderId)).limit(1);
    if (!order) return res.status(404).json({ error: "Order not found." });
    if (order.buyerId !== req.dbUser.id && req.dbUser.role !== "admin") {
      return res.status(403).json({ error: "Unauthorized order verification." });
    }
    if (order.paymentStatus === "completed" || order.commissionDeducted) {
      return res.json({ order, alreadyVerified: true });
    }
    let verified = false;
    if (order.gateway === "stripe") {
      const check = await verifyStripePaymentIntent(order.gatewayTransactionId);
      verified = check.verified;
    } else if (order.gateway === "razorpay") {
      verified = verifyRazorpaySignature({
        razorpayOrderId: order.gatewayTransactionId,
        razorpayPaymentId: parsed.data.razorpayPaymentId || "",
        razorpaySignature: parsed.data.razorpaySignature || ""
      });
    } else if (order.gateway === "paypal") {
      const check = await verifyPayPalOrder(parsed.data.paypalOrderId || order.gatewayTransactionId);
      verified = check.verified;
    } else if (order.gateway === "payu" && parsed.data.payuParams) {
      const p = parsed.data.payuParams;
      verified = verifyPayUHash({
        txnid: p.txnid || "",
        amount: p.amount || "",
        productinfo: p.productinfo || "",
        firstname: p.firstname || "",
        email: p.email || "",
        status: p.status || "",
        receivedHash: p.hash || ""
      });
    }
    if (!verified) {
      return res.status(400).json({
        error: "Gateway payment verification has not succeeded yet. For UPI/Bank Transfer, an admin settles the reference after reconciliation."
      });
    }
    const settled = await settleOrderCommissionAtomically(order.id);
    res.json({ order: settled });
  } catch (err) {
    console.error("Checkout verify failed:", err);
    res.status(500).json({ error: err?.message || "Unable to verify payment." });
  }
});
async function settleOrderCommissionAtomically(orderId) {
  return await db.transaction(async (tx) => {
    const [locked] = await tx.select().from(orders).where(eq2(orders.id, orderId)).limit(1);
    if (!locked) throw new Error("Order not found.");
    if (locked.commissionDeducted || locked.paymentStatus === "completed") {
      return locked;
    }
    const settingsRows = await tx.select().from(platformSettings).limit(1);
    const settings = settingsRows[0];
    const [{ value: priorCompleted }] = await tx.select({ value: sql`count(*)::int` }).from(orders).where(and(eq2(orders.sellerId, locked.sellerId), eq2(orders.paymentStatus, "completed")));
    const isFirstSale = priorCompleted === 0;
    const rate = isFirstSale ? settings?.firstSaleCommissionRate ?? 2.9 : settings?.standardCommissionRate ?? 5.4;
    const commissionUsd = Math.round((locked.grossAmountUsd * (rate / 100) + Number.EPSILON) * 100) / 100;
    const sellerNetUsd = Math.max(
      0,
      Math.round((locked.grossAmountUsd - commissionUsd - locked.gatewayFeeUsd + Number.EPSILON) * 100) / 100
    );
    const [updatedOrder] = await tx.update(orders).set({
      isFirstSale,
      commissionRateApplied: rate,
      platformCommissionUsd: commissionUsd,
      sellerNetEarningsUsd: sellerNetUsd,
      commissionDeducted: true,
      paymentStatus: "completed"
    }).where(eq2(orders.id, locked.id)).returning();
    await tx.update(products).set({ salesCount: sql`${products.salesCount} + 1` }).where(eq2(products.id, locked.productId));
    await tx.insert(notifications).values([
      {
        userId: locked.buyerId,
        title: "Payment Verified \u2014 Download Unlocked",
        body: `Order ${locked.orderNumber} is verified. Your licensed download is ready in Buyer Dashboard.`
      },
      {
        userId: locked.sellerId,
        title: isFirstSale ? "First Sale Completed (2.9% Rate)!" : "New Completed Sale",
        body: `Order ${locked.orderNumber} settled. Net earnings $${sellerNetUsd.toFixed(2)} USD credited after ${rate}% commission.`
      }
    ]);
    return updatedOrder;
  });
}
app.get("/api/orders/:id/download", requireAuth, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const [order] = await db.select().from(orders).where(eq2(orders.id, orderId)).limit(1);
    if (!order) return res.status(404).json({ error: "Order not found." });
    if (order.buyerId !== req.dbUser.id && req.dbUser.role !== "admin") {
      return res.status(403).json({ error: "Purchase verification failed: you do not own this order." });
    }
    if (order.paymentStatus !== "completed") {
      return res.status(403).json({ error: "Payment must be verified before downloading this digital asset." });
    }
    const [prod] = await db.select().from(products).where(eq2(products.id, order.productId)).limit(1);
    if (!prod) return res.status(404).json({ error: "Product asset missing." });
    await db.update(products).set({ downloadCount: sql`${products.downloadCount} + 1` }).where(eq2(products.id, prod.id));
    const bundle = {
      marketplace: "DesireBoxx Global Digital Marketplace",
      orderNumber: order.orderNumber,
      licenseKey: order.licenseKey,
      digitalWatermarkId: order.watermarkId,
      licensedTo: req.dbUser.email,
      purchasedAt: order.createdAt,
      productTitle: prod.title,
      version: prod.version,
      fileFormat: prod.fileFormat,
      licenseType: prod.licenseType,
      assetPayload: prod.assetPayload
    };
    res.setHeader("Content-Disposition", `attachment; filename="${prod.slug}-v${prod.version}-licensed.json"`);
    res.setHeader("Content-Type", "application/json");
    res.send(JSON.stringify(bundle, null, 2));
  } catch (err) {
    console.error("Secure download failed:", err);
    res.status(500).json({ error: "Unable to deliver digital asset." });
  }
});
app.post("/api/orders/:id/review", requireAuth, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const schema = z.object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().min(4).max(1e3)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Valid rating (1-5) and comment required." });
    const [order] = await db.select().from(orders).where(eq2(orders.id, orderId)).limit(1);
    if (!order || order.buyerId !== req.dbUser.id || order.paymentStatus !== "completed") {
      return res.status(403).json({ error: "Only verified buyers of completed orders can submit reviews." });
    }
    const existing = await db.select().from(reviews).where(eq2(reviews.orderId, orderId)).limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: "You have already reviewed this order." });
    }
    const [created] = await db.insert(reviews).values({
      productId: order.productId,
      buyerId: req.dbUser.id,
      orderId,
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim()
    }).returning();
    const allRevs = await db.select().from(reviews).where(eq2(reviews.productId, order.productId));
    const avg = allRevs.reduce((s, r) => s + r.rating, 0) / allRevs.length;
    await db.update(products).set({
      ratingAvg: Math.round(avg * 10) / 10,
      reviewCount: allRevs.length
    }).where(eq2(products.id, order.productId));
    res.status(201).json(created);
  } catch (err) {
    console.error("Review submit failed:", err);
    res.status(500).json({ error: "Unable to submit review." });
  }
});
app.post("/api/orders/:id/dispute", requireAuth, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const reason = String(req.body?.reason || "").trim();
    if (reason.length < 8) return res.status(400).json({ error: "Please describe the refund reason (min 8 chars)." });
    const [order] = await db.select().from(orders).where(eq2(orders.id, orderId)).limit(1);
    if (!order || order.buyerId !== req.dbUser.id) {
      return res.status(403).json({ error: "Order not found for your account." });
    }
    const [dispute] = await db.insert(refundDisputes).values({ orderId, buyerId: req.dbUser.id, reason }).returning();
    res.status(201).json(dispute);
  } catch (err) {
    console.error("Dispute create failed:", err);
    res.status(500).json({ error: "Unable to submit refund request." });
  }
});
app.post("/api/support/tickets", requireAuth, async (req, res) => {
  try {
    const schema = z.object({
      roleContext: z.enum(["buyer", "seller"]).default("buyer"),
      subject: z.string().min(4).max(140),
      message: z.string().min(10).max(2e3)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Subject and message are required." });
    const [ticket] = await db.insert(supportTickets).values({
      userId: req.dbUser.id,
      roleContext: parsed.data.roleContext,
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim()
    }).returning();
    res.status(201).json(ticket);
  } catch (err) {
    console.error("Support ticket failed:", err);
    res.status(500).json({ error: "Unable to submit support ticket." });
  }
});
app.post("/api/notifications/read", requireAuth, async (req, res) => {
  try {
    await db.update(notifications).set({ isRead: true }).where(eq2(notifications.userId, req.dbUser.id));
    res.json({ ok: true });
  } catch (err) {
    console.error("Read notifications failed:", err);
    res.status(500).json({ error: "Unable to update notifications." });
  }
});
app.get("/api/admin/overview", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const settings = await getSettingsRow();
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allProducts = await db.select({
      id: products.id,
      title: products.title,
      slug: products.slug,
      priceUsd: products.priceUsd,
      status: products.status,
      isDemo: products.isDemo,
      isFeatured: products.isFeatured,
      salesCount: products.salesCount,
      sellerName: users.name,
      categoryName: categories.name,
      createdAt: products.createdAt
    }).from(products).innerJoin(users, eq2(products.sellerId, users.id)).innerJoin(categories, eq2(products.categoryId, categories.id)).orderBy(desc(products.createdAt));
    const allOrders = await db.select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      productTitle: products.title,
      buyerEmail: users.email,
      gateway: orders.gateway,
      gatewayTransactionId: orders.gatewayTransactionId,
      grossAmountUsd: orders.grossAmountUsd,
      gatewayFeeUsd: orders.gatewayFeeUsd,
      taxAmountUsd: orders.taxAmountUsd,
      commissionRateApplied: orders.commissionRateApplied,
      isFirstSale: orders.isFirstSale,
      platformCommissionUsd: orders.platformCommissionUsd,
      sellerNetEarningsUsd: orders.sellerNetEarningsUsd,
      commissionDeducted: orders.commissionDeducted,
      paymentStatus: orders.paymentStatus,
      createdAt: orders.createdAt
    }).from(orders).innerJoin(products, eq2(orders.productId, products.id)).innerJoin(users, eq2(orders.buyerId, users.id)).orderBy(desc(orders.createdAt));
    const allWithdrawals = await db.select({
      id: withdrawals.id,
      sellerId: withdrawals.sellerId,
      sellerName: users.name,
      sellerEmail: users.email,
      amountUsd: withdrawals.amountUsd,
      payoutMethod: withdrawals.payoutMethod,
      payoutAccountMasked: withdrawals.payoutAccountMasked,
      transactionRef: withdrawals.transactionRef,
      status: withdrawals.status,
      adminNotes: withdrawals.adminNotes,
      createdAt: withdrawals.createdAt
    }).from(withdrawals).innerJoin(users, eq2(withdrawals.sellerId, users.id)).orderBy(desc(withdrawals.createdAt));
    const allDisputes = await db.select().from(refundDisputes).orderBy(desc(refundDisputes.createdAt));
    const allTickets = await db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
    const allFraud = await db.select().from(fraudEvents).orderBy(desc(fraudEvents.createdAt));
    const completedOrders = allOrders.filter((o) => o.paymentStatus === "completed");
    const firstSaleCommissionRevenueUsd = completedOrders.filter((o) => o.isFirstSale).reduce((s, o) => s + o.platformCommissionUsd, 0);
    const standardCommissionRevenueUsd = completedOrders.filter((o) => !o.isFirstSale).reduce((s, o) => s + o.platformCommissionUsd, 0);
    const totalPlatformRevenueUsd = firstSaleCommissionRevenueUsd + standardCommissionRevenueUsd;
    res.json({
      stats: {
        totalUsers: allUsers.length,
        totalBuyers: allUsers.filter((u) => u.role === "buyer").length,
        totalSellers: allUsers.filter((u) => u.role === "seller" || u.role === "admin").length,
        totalProducts: allProducts.length,
        completedTransactions: completedOrders.length,
        pendingTransactions: allOrders.filter((o) => o.paymentStatus === "pending_verification").length,
        failedTransactions: allOrders.filter((o) => o.paymentStatus === "failed").length,
        pendingWithdrawalsCount: allWithdrawals.filter((w) => w.status === "pending").length,
        firstSaleCommissionRevenueUsd,
        standardCommissionRevenueUsd,
        totalPlatformRevenueUsd
      },
      settings: {
        firstSaleCommissionRate: settings.firstSaleCommissionRate,
        standardCommissionRate: settings.standardCommissionRate,
        minWithdrawalAmount: settings.minWithdrawalAmount,
        taxRatePercent: settings.taxRatePercent,
        announcementBanner: settings.announcementBanner,
        adCampaignEnabled: settings.adCampaignEnabled
      },
      gateways: getGatewayStatuses(),
      users: allUsers.map(sanitizeUser),
      products: allProducts,
      orders: allOrders,
      withdrawals: allWithdrawals,
      disputes: allDisputes,
      tickets: allTickets,
      fraudEvents: allFraud
    });
  } catch (err) {
    console.error("Admin overview failed:", err);
    res.status(500).json({ error: "Unable to load admin overview." });
  }
});
app.patch("/api/admin/settings", requireAuth, requireAdmin, async (req, res) => {
  try {
    const schema = z.object({
      firstSaleCommissionRate: z.number().min(0).max(25).optional(),
      standardCommissionRate: z.number().min(0).max(35).optional(),
      minWithdrawalAmount: z.number().min(1).max(1e3).optional(),
      taxRatePercent: z.number().min(0).max(30).optional(),
      announcementBanner: z.string().min(4).max(240).optional(),
      adCampaignEnabled: z.boolean().optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid settings values." });
    const current = await getSettingsRow();
    const [updated] = await db.update(platformSettings).set({ ...parsed.data, updatedAt: /* @__PURE__ */ new Date() }).where(eq2(platformSettings.id, current.id)).returning();
    res.json(updated);
  } catch (err) {
    console.error("Admin settings update failed:", err);
    res.status(500).json({ error: "Unable to update platform settings." });
  }
});
app.post("/api/admin/orders/:id/verify", requireAuth, requireAdmin, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const action = req.body?.action === "fail" ? "fail" : "complete";
    if (action === "fail") {
      const [updated] = await db.update(orders).set({ paymentStatus: "failed" }).where(eq2(orders.id, orderId)).returning();
      return res.json({ order: updated });
    }
    const settled = await settleOrderCommissionAtomically(orderId);
    res.json({ order: settled });
  } catch (err) {
    console.error("Admin order verify failed:", err);
    res.status(400).json({ error: err?.message || "Unable to verify order." });
  }
});
app.post("/api/admin/withdrawals/:id/process", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status === "rejected" ? "rejected" : "completed";
    const adminNotes = String(req.body?.adminNotes || "").trim();
    const transactionRef = String(req.body?.transactionRef || "").trim();
    const [existing] = await db.select().from(withdrawals).where(eq2(withdrawals.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "Withdrawal not found." });
    const [updated] = await db.update(withdrawals).set({
      status,
      adminNotes: adminNotes || (status === "completed" ? "Approved and disbursed by admin" : "Rejected by admin"),
      transactionRef: transactionRef || existing.transactionRef,
      processedAt: /* @__PURE__ */ new Date()
    }).where(eq2(withdrawals.id, id)).returning();
    await db.insert(notifications).values({
      userId: existing.sellerId,
      title: status === "completed" ? "Withdrawal Disbursed" : "Withdrawal Rejected",
      body: `Withdrawal ${updated.transactionRef} ($${updated.amountUsd.toFixed(2)}) marked ${status}.`
    });
    res.json(updated);
  } catch (err) {
    console.error("Admin withdrawal process failed:", err);
    res.status(500).json({ error: "Unable to process withdrawal." });
  }
});
app.patch("/api/admin/users/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      kycStatus: z.enum(["unverified", "pending", "verified", "rejected"]).optional(),
      role: z.enum(["buyer", "seller", "admin"]).optional(),
      isSuspended: z.boolean().optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid user update." });
    const [updated] = await db.update(users).set(parsed.data).where(eq2(users.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "User not found." });
    if (parsed.data.kycStatus) {
      await db.insert(notifications).values({
        userId: updated.id,
        title: `KYC Verification ${parsed.data.kycStatus.toUpperCase()}`,
        body: parsed.data.kycStatus === "verified" ? "Your seller identity verification is approved. Payout withdrawals are now unlocked." : `Your KYC status was updated to ${parsed.data.kycStatus}.`
      });
    }
    res.json(sanitizeUser(updated));
  } catch (err) {
    console.error("Admin user update failed:", err);
    res.status(500).json({ error: "Unable to update user." });
  }
});
app.patch("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(["pending", "approved", "rejected"]).optional(),
      isFeatured: z.boolean().optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid product moderation update." });
    const [updated] = await db.update(products).set(parsed.data).where(eq2(products.id, id)).returning();
    res.json(updated);
  } catch (err) {
    console.error("Admin product update failed:", err);
    res.status(500).json({ error: "Unable to moderate product." });
  }
});
app.patch("/api/admin/disputes/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status === "approved" ? "approved" : "rejected";
    const resolutionNotes = String(req.body?.resolutionNotes || "").trim();
    const [updated] = await db.update(refundDisputes).set({ status, resolutionNotes }).where(eq2(refundDisputes.id, id)).returning();
    if (updated && status === "approved") {
      await db.update(orders).set({ paymentStatus: "refunded" }).where(eq2(orders.id, updated.orderId));
    }
    res.json(updated);
  } catch (err) {
    console.error("Admin dispute update failed:", err);
    res.status(500).json({ error: "Unable to resolve dispute." });
  }
});
app.patch("/api/admin/tickets/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const reply = String(req.body?.reply || "").trim();
    const [updated] = await db.update(supportTickets).set({ reply, status: "resolved" }).where(eq2(supportTickets.id, id)).returning();
    res.json(updated);
  } catch (err) {
    console.error("Ticket resolve failed:", err);
    res.status(500).json({ error: "Unable to resolve ticket." });
  }
});
app.patch("/api/admin/fraud/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [updated] = await db.update(fraudEvents).set({ resolved: true }).where(eq2(fraudEvents.id, id)).returning();
    res.json(updated);
  } catch (err) {
    console.error("Fraud resolve failed:", err);
    res.status(500).json({ error: "Unable to resolve fraud event." });
  }
});
app.get("/api/admin/export-csv", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select({
      orderNumber: orders.orderNumber,
      gateway: orders.gateway,
      status: orders.paymentStatus,
      grossUsd: orders.grossAmountUsd,
      gatewayFeeUsd: orders.gatewayFeeUsd,
      taxUsd: orders.taxAmountUsd,
      commissionRate: orders.commissionRateApplied,
      isFirstSale: orders.isFirstSale,
      commissionUsd: orders.platformCommissionUsd,
      sellerNetUsd: orders.sellerNetEarningsUsd,
      createdAt: orders.createdAt
    }).from(orders).orderBy(desc(orders.createdAt));
    const header = "OrderNumber,Gateway,Status,GrossUSD,GatewayFeeUSD,TaxUSD,CommissionRatePercent,IsFirstSale,PlatformCommissionUSD,SellerNetUSD,CreatedAt\n";
    const lines = rows.map(
      (r) => [
        r.orderNumber,
        r.gateway,
        r.status,
        r.grossUsd.toFixed(2),
        r.gatewayFeeUsd.toFixed(2),
        r.taxUsd.toFixed(2),
        r.commissionRate,
        r.isFirstSale,
        r.commissionUsd.toFixed(2),
        r.sellerNetUsd.toFixed(2),
        new Date(r.createdAt).toISOString()
      ].join(",")
    ).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="desireboxx-revenue-report.csv"');
    res.send(header + lines);
  } catch (err) {
    console.error("CSV export failed:", err);
    res.status(500).json({ error: "Unable to export CSV." });
  }
});
app.post("/api/ai/chat", async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    if (!message) return res.status(400).json({ error: "Message is required." });
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "Gemini AI key is not configured in Settings -> Secrets yet."
      });
    }
    const settings = await getSettingsRow();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: message,
      config: {
        systemInstruction: `You are the DesireBoxx Global Digital Marketplace Concierge. Tagline: "Buy, Sell, Create, Earn and Grow Globally."
Facts:
- 100 digital product categories covering website templates, source code, SaaS kits, mobile templates, AI workflows, graphics, 3D models, educational PDFs, video/audio presets, and game assets.
- First eligible successful sale commission: ${settings.firstSaleCommissionRate}%. Standard subsequent commission: ${settings.standardCommissionRate}%.
- Minimum withdrawal: $${settings.minWithdrawalAmount} USD after seller KYC verification.
- Supported payment gateways: Stripe, Razorpay, PayPal, PayU, UPI Direct, and Bank Transfer.
Keep answers concise, helpful, and grounded strictly in DesireBoxx features.`
      }
    });
    res.json({ reply: response.text || "I can help you explore categories, commissions, or digital assets." });
  } catch (err) {
    console.error("AI chat error:", err);
    res.status(500).json({ error: err?.message || "AI Concierge encountered an error." });
  }
});
app.post("/api/ai/recommend", async (req, res) => {
  try {
    const goal = String(req.body?.goal || "").trim();
    if (!goal) return res.status(400).json({ error: "Please enter what you are building or looking for." });
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "Gemini AI key is not configured in Settings -> Secrets yet."
      });
    }
    await ensureSeeded();
    const catalog = await db.select({
      slug: products.slug,
      title: products.title,
      summary: products.summary,
      priceUsd: products.priceUsd,
      categoryName: categories.name
    }).from(products).innerJoin(categories, eq2(products.categoryId, categories.id)).where(eq2(products.status, "approved")).limit(30);
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `User goal: "${goal}"
Available catalog items:
${JSON.stringify(catalog)}`,
      config: {
        systemInstruction: "Select up to 3 best matching products from the provided catalog JSON for the user goal, and explain concisely why each fits.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  slug: { type: Type.STRING },
                  reason: { type: Type.STRING }
                },
                required: ["slug", "reason"]
              }
            }
          },
          required: ["recommendations"]
        }
      }
    });
    const parsed = JSON.parse((response.text ?? '{"recommendations":[]}').trim());
    res.json(parsed);
  } catch (err) {
    console.error("AI recommend error:", err);
    res.status(500).json({ error: err?.message || "AI recommendation request failed." });
  }
});
app.post("/api/ad/voiceover", async (req, res) => {
  try {
    const text2 = String(req.body?.text || "").trim();
    const cacheKey = String(req.body?.cacheKey || "default").trim().slice(0, 64);
    if (!text2) {
      return res.status(400).json({ error: "Voiceover script text is required." });
    }
    if (text2.length > 600) {
      return res.status(400).json({ error: "Voiceover script is too long." });
    }
    const cached = adVoiceoverCache.get(cacheKey);
    if (cached) {
      return res.json({ audioBase64: cached, mimeType: "audio/wav", cached: true });
    }
    if (!ttsAi) {
      return res.status(503).json({
        error: "Gemini TTS voiceover is unavailable until GEMINI_API_KEY is configured."
      });
    }
    const response = await ttsAi.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: text2,
              speechMetadata: {
                style: "Warm, confident, articulate female spokesperson for a global commercial"
              }
            }
          ]
        }
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" }
          }
        }
      }
    });
    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      return res.status(502).json({ error: "TTS model returned no audio data." });
    }
    adVoiceoverCache.set(cacheKey, audioBase64);
    res.json({ audioBase64, mimeType: "audio/wav", cached: false });
  } catch (err) {
    console.error("Ad voiceover error:", err);
    res.status(503).json({ error: err?.message || "Unable to generate voiceover." });
  }
});
async function startServer() {
  const PORT = Number(process.env.PORT || 3e3);
  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DesireBoxx server listening on http://0.0.0.0:${PORT}`);
  });
}
startServer();
