import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('buyer'), // 'buyer' | 'seller' | 'admin'
  passwordHash: text('password_hash'),
  avatarUrl: text('avatar_url'),
  bio: text('bio'),
  country: text('country').notNull().default('Global'),
  preferredCurrency: text('preferred_currency').notNull().default('USD'),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  emailVerified: boolean('email_verified').notNull().default(false),
  emailVerificationCode: text('email_verification_code'),
  twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
  twoFactorSecret: text('two_factor_secret'),
  kycStatus: text('kyc_status').notNull().default('unverified'), // 'unverified' | 'pending' | 'verified' | 'rejected'
  kycDocumentRef: text('kyc_document_ref'),
  payoutMethod: text('payout_method').default('bank_transfer'),
  payoutDetails: text('payout_details'),
  referralCode: text('referral_code').notNull().unique(),
  referredBy: text('referred_by'),
  referralCreditsUsd: doublePrecision('referral_credits_usd').notNull().default(0),
  subscriptionPlan: text('subscription_plan').notNull().default('free'), // 'free' | 'creator_pro' | 'enterprise'
  isSuspended: boolean('is_suspended').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  firstSaleCommissionRate: doublePrecision('first_sale_commission_rate').notNull().default(2.9),
  standardCommissionRate: doublePrecision('standard_commission_rate').notNull().default(5.4),
  minWithdrawalAmount: doublePrecision('min_withdrawal_amount').notNull().default(25.0),
  taxRatePercent: doublePrecision('tax_rate_percent').notNull().default(0.0),
  announcementBanner: text('announcement_banner').notNull().default('Launch Promo: Only 2.9% commission on your first successful sale worldwide.'),
  adCampaignEnabled: boolean('ad_campaign_enabled').notNull().default(true),
  maintenanceMode: boolean('maintenance_mode').notNull().default(false),
  adminPasscodeHash: text('admin_passcode_hash'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  categoryNumber: integer('category_number').notNull().unique(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  groupName: text('group_name').notNull(),
  description: text('description').notNull(),
  bannerImage: text('banner_image').notNull(),
  targetListings: integer('target_listings').notNull().default(100),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id')
    .references(() => users.id)
    .notNull(),
  categoryId: integer('category_id')
    .references(() => categories.id)
    .notNull(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  featuresJson: text('features_json').notNull().default('[]'),
  priceUsd: doublePrecision('price_usd').notNull(),
  discountPercent: integer('discount_percent').notNull().default(0),
  fileFormat: text('file_format').notNull().default('ZIP Archive'),
  fileSize: text('file_size').notNull().default('12.4 MB'),
  compatibility: text('compatibility').notNull().default('Cross-Platform'),
  version: text('version').notNull().default('1.0.0'),
  licenseType: text('license_type').notNull().default('Standard Commercial License'),
  previewUrl: text('preview_url'),
  imageUrl: text('image_url').notNull(),
  assetPayload: text('asset_payload').notNull(),
  isDemo: boolean('is_demo').notNull().default(false),
  isFeatured: boolean('is_featured').notNull().default(false),
  isFlashSale: boolean('is_flash_sale').notNull().default(false),
  isBundle: boolean('is_bundle').notNull().default(false),
  status: text('status').notNull().default('approved'), // 'pending' | 'approved' | 'rejected'
  salesCount: integer('sales_count').notNull().default(0),
  downloadCount: integer('download_count').notNull().default(0),
  ratingAvg: doublePrecision('rating_avg').notNull().default(0),
  reviewCount: integer('review_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  buyerId: integer('buyer_id')
    .references(() => users.id)
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  sellerId: integer('seller_id')
    .references(() => users.id)
    .notNull(),
  gateway: text('gateway').notNull(), // 'stripe' | 'razorpay' | 'paypal' | 'payu' | 'upi' | 'bank_transfer'
  gatewayTransactionId: text('gateway_transaction_id').notNull(),
  currency: text('currency').notNull().default('USD'),
  grossAmountUsd: doublePrecision('gross_amount_usd').notNull(),
  discountAmountUsd: doublePrecision('discount_amount_usd').notNull().default(0),
  couponCode: text('coupon_code'),
  gatewayFeeUsd: doublePrecision('gateway_fee_usd').notNull(),
  taxAmountUsd: doublePrecision('tax_amount_usd').notNull().default(0),
  commissionRateApplied: doublePrecision('commission_rate_applied').notNull(),
  isFirstSale: boolean('is_first_sale').notNull().default(false),
  platformCommissionUsd: doublePrecision('platform_commission_usd').notNull(),
  sellerNetEarningsUsd: doublePrecision('seller_net_earnings_usd').notNull(),
  commissionDeducted: boolean('commission_deducted').notNull().default(false),
  paymentStatus: text('payment_status').notNull().default('pending_verification'), // 'pending_verification' | 'completed' | 'failed' | 'refunded'
  licenseKey: text('license_key').notNull(),
  watermarkId: text('watermark_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const withdrawals = pgTable('withdrawals', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id')
    .references(() => users.id)
    .notNull(),
  amountUsd: doublePrecision('amount_usd').notNull(),
  payoutMethod: text('payout_method').notNull(),
  payoutAccountMasked: text('payout_account_masked').notNull(),
  transactionRef: text('transaction_ref').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected' | 'completed'
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  processedAt: timestamp('processed_at'),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  buyerId: integer('buyer_id')
    .references(() => users.id)
    .notNull(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wishlists = pgTable('wishlists', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id')
    .references(() => users.id)
    .notNull(),
  code: text('code').notNull().unique(),
  discountPercent: integer('discount_percent').notNull(),
  maxUses: integer('max_uses').notNull().default(100),
  usedCount: integer('used_count').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const refundDisputes = pgTable('refund_disputes', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  buyerId: integer('buyer_id')
    .references(() => users.id)
    .notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('open'), // 'open' | 'approved' | 'rejected'
  resolutionNotes: text('resolution_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  roleContext: text('role_context').notNull().default('buyer'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'),
  reply: text('reply'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const fraudEvents = pgTable('fraud_events', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  eventType: text('event_type').notNull(),
  severity: text('severity').notNull().default('low'), // 'low' | 'medium' | 'high'
  details: text('details').notNull(),
  resolved: boolean('resolved').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  products: many(products),
  withdrawals: many(withdrawals),
  tickets: many(supportTickets),
  notifications: many(notifications),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  seller: one(users, {
    fields: [products.sellerId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  reviews: many(reviews),
}));
