import type { CurrencyCode, GatewayId } from './utils/commission.ts';
import type { LanguageCode } from './utils/catalog.ts';

export type ThemeId = 'dark' | 'light' | 'green' | 'luxury';

export type AppView =
  | 'home'
  | 'categories'
  | 'category_detail'
  | 'product_detail'
  | 'compare'
  | 'film'
  | 'buyer_dashboard'
  | 'seller_dashboard'
  | 'admin_dashboard'
  | 'auth'
  | 'policies';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'buyer' | 'seller' | 'admin';
  avatarUrl: string | null;
  bio: string | null;
  country: string;
  preferredCurrency: CurrencyCode;
  preferredLanguage: LanguageCode;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  kycStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  payoutMethod: string | null;
  payoutDetails: string | null;
  referralCode: string;
  referralCreditsUsd: number;
  subscriptionPlan: string;
  isSuspended: boolean;
  createdAt: string;
}

export interface CategoryRecord {
  id: number;
  categoryNumber: number;
  slug: string;
  name: string;
  groupName: string;
  description: string;
  bannerImage: string;
  targetListings: number;
  activeListingsCount: number;
}

export interface ProductRecord {
  id: number;
  sellerId: number;
  categoryId: number;
  title: string;
  slug: string;
  summary: string;
  description: string;
  featuresJson: string;
  priceUsd: number;
  discountPercent: number;
  fileFormat: string;
  fileSize: string;
  compatibility: string;
  version: string;
  licenseType: string;
  previewUrl: string | null;
  imageUrl: string;
  isDemo: boolean;
  isFeatured: boolean;
  isFlashSale: boolean;
  isBundle: boolean;
  status: string;
  salesCount: number;
  downloadCount: number;
  ratingAvg: number;
  reviewCount: number;
  createdAt: string;
  sellerName: string;
  sellerBio?: string | null;
  sellerKycStatus: string;
  sellerCountry: string;
  categoryName: string;
  categorySlug: string;
  groupName: string;
}

export interface GatewayStatus {
  id: GatewayId;
  name: string;
  regions: string;
  mode: 'live_api' | 'manual_verification';
  configured: boolean;
  publicKey?: string;
  disclosure: string;
}

export interface PublicSettings {
  firstSaleCommissionRate: number;
  standardCommissionRate: number;
  minWithdrawalAmount: number;
  taxRatePercent: number;
  announcementBanner: string;
  adCampaignEnabled: boolean;
  gateways: GatewayStatus[];
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  productId: number;
  productTitle: string;
  productSlug: string;
  productFormat: string;
  productVersion: string;
  sellerName: string;
  gateway: GatewayId;
  gatewayTransactionId: string;
  currency: CurrencyCode;
  grossAmountUsd: number;
  discountAmountUsd: number;
  gatewayFeeUsd: number;
  taxAmountUsd: number;
  commissionRateApplied: number;
  platformCommissionUsd: number;
  sellerNetEarningsUsd: number;
  paymentStatus: 'pending_verification' | 'completed' | 'failed' | 'refunded';
  licenseKey: string;
  watermarkId: string;
  createdAt: string;
}
