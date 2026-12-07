import { GENERATED_ASSET_IMAGES } from './catalog.ts';

export type TemplateBackdropId =
  | 'auto'
  | 'swiss_grid'
  | 'basalt_slate'
  | 'travertine_paper'
  | 'emerald_botanical'
  | 'architectural_cad';

export interface TemplateBackdropSpec {
  id: Exclude<TemplateBackdropId, 'auto'>;
  name: string;
  tagline: string;
  frameBg: string;
  patternImage: string;
  patternSize: string;
  accentLine: string;
  badgeText: string;
  cardOverlay: string;
  motif: 'grid' | 'diagonal' | 'dots' | 'blueprint' | 'frames';
}

export const TEMPLATE_BACKDROPS: Record<Exclude<TemplateBackdropId, 'auto'>, TemplateBackdropSpec> = {
  swiss_grid: {
    id: 'swiss_grid',
    name: 'Swiss Minimal Grid',
    tagline: 'Clean typographic studio layout',
    frameBg: '#eff1f5',
    patternImage:
      'linear-gradient(to right, rgba(21,21,21,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(21,21,21,0.06) 1px, transparent 1px)',
    patternSize: '20px 20px',
    accentLine: '#1d4ed8',
    badgeText: '#151515',
    cardOverlay: 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(235,240,248,0.05) 100%)',
    motif: 'grid',
  },
  basalt_slate: {
    id: 'basalt_slate',
    name: 'Basalt Studio Slate',
    tagline: 'Precision dark slate engineering',
    frameBg: '#11161d',
    patternImage:
      'radial-gradient(circle at 80% 20%, rgba(255,201,40,0.14), transparent 55%), radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
    patternSize: 'auto, 16px 16px',
    accentLine: '#ffc928',
    badgeText: '#e5e7eb',
    cardOverlay: 'linear-gradient(160deg, rgba(17,22,29,0.08) 0%, rgba(17,22,29,0.52) 100%)',
    motif: 'dots',
  },
  travertine_paper: {
    id: 'travertine_paper',
    name: 'Warm Travertine Folio',
    tagline: 'Editorial stationery & print grain',
    frameBg: '#efe9df',
    patternImage:
      'radial-gradient(circle at 20% 15%, rgba(168,125,62,0.14), transparent 50%), linear-gradient(45deg, rgba(120,90,45,0.04) 25%, transparent 25%, transparent 75%, rgba(120,90,45,0.04) 75%)',
    patternSize: 'auto, 28px 28px',
    accentLine: '#926323',
    badgeText: '#2c2419',
    cardOverlay: 'linear-gradient(145deg, rgba(239,233,223,0.12) 0%, rgba(44,36,25,0.22) 100%)',
    motif: 'frames',
  },
  emerald_botanical: {
    id: 'emerald_botanical',
    name: 'Emerald Archive',
    tagline: 'Deep forest fintech & growth',
    frameBg: '#063d2d',
    patternImage:
      'radial-gradient(circle at 18% 12%, rgba(221,245,229,0.15), transparent 52%), linear-gradient(to right, rgba(221,245,229,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(221,245,229,0.07) 1px, transparent 1px)',
    patternSize: 'auto, 24px 24px, 24px 24px',
    accentLine: '#34d399',
    badgeText: '#ddf5e5',
    cardOverlay: 'linear-gradient(160deg, rgba(6,61,45,0.12) 0%, rgba(4,34,25,0.48) 100%)',
    motif: 'diagonal',
  },
  architectural_cad: {
    id: 'architectural_cad',
    name: 'Blueprint Drafting',
    tagline: 'Technical CAD & isometric vectors',
    frameBg: '#0f1c2e',
    patternImage:
      'linear-gradient(to right, rgba(147,197,253,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(147,197,253,0.12) 1px, transparent 1px), linear-gradient(135deg, rgba(147,197,253,0.06) 1px, transparent 1px)',
    patternSize: '22px 22px, 22px 22px, 44px 44px',
    accentLine: '#60a5fa',
    badgeText: '#dbeafe',
    cardOverlay: 'linear-gradient(155deg, rgba(15,28,46,0.1) 0%, rgba(9,16,28,0.5) 100%)',
    motif: 'blueprint',
  },
};

export const TEMPLATE_BACKDROP_OPTIONS: Array<{ id: TemplateBackdropId; label: string }> = [
  { id: 'auto', label: 'Per-Category Design' },
  { id: 'swiss_grid', label: 'Swiss Minimal Grid' },
  { id: 'basalt_slate', label: 'Basalt Studio Slate' },
  { id: 'travertine_paper', label: 'Warm Travertine Folio' },
  { id: 'emerald_botanical', label: 'Emerald Archive' },
  { id: 'architectural_cad', label: 'Blueprint Drafting' },
];

export function resolveBackdropForGroup(
  groupName?: string,
  override: TemplateBackdropId = 'auto'
): TemplateBackdropSpec {
  if (override !== 'auto') {
    return TEMPLATE_BACKDROPS[override];
  }

  switch (groupName) {
    case 'Web & UI Templates':
    case 'Productivity & Planners':
      return TEMPLATE_BACKDROPS.swiss_grid;
    case 'Mobile & Cross-Platform':
    case 'Business & Enterprise Software':
      return TEMPLATE_BACKDROPS.emerald_botanical;
    case 'Code, Scripts & Systems':
    case 'Visual Media, 3D & CAD':
      return TEMPLATE_BACKDROPS.architectural_cad;
    case 'Branding & Graphic Design':
    case 'Presentations & Documents':
    case 'Education & Learning':
      return TEMPLATE_BACKDROPS.travertine_paper;
    case 'AI & Automation':
    case 'Video, Motion & Audio':
    case 'Photography & Creative Tools':
    case 'Gaming, Web3 & Growth':
    default:
      return TEMPLATE_BACKDROPS.basalt_slate;
  }
}

export interface CatalogCollectionSpec {
  id: string;
  label: string;
  description: string;
  groups: string[];
  featuredBackdrop: TemplateBackdropId;
}

export const CATALOG_COLLECTIONS: CatalogCollectionSpec[] = [
  {
    id: 'all',
    label: 'All Catalogs',
    description: 'Every verified digital category with category-matched design backgrounds.',
    groups: [],
    featuredBackdrop: 'auto',
  },
  {
    id: 'web_mobile',
    label: 'Web, SaaS & Mobile Kits',
    description: 'Minimalist Swiss web templates, Next.js starters, Shopify themes, and fintech mobile UI.',
    groups: ['Web & UI Templates', 'Mobile & Cross-Platform'],
    featuredBackdrop: 'swiss_grid',
  },
  {
    id: 'code_ai',
    label: 'Code, CRM & AI Workflows',
    description: 'Backend scripts, self-hosted CRM/ERP engines, Gemini prompt libraries, and AI orchestration.',
    groups: ['Code, Scripts & Systems', 'Business & Enterprise Software', 'AI & Automation'],
    featuredBackdrop: 'architectural_cad',
  },
  {
    id: 'brand_docs',
    label: 'Brand, Print & Education',
    description: 'Editorial stationery systems, presentation decks, Notion planners, and multilingual PDFs.',
    groups: ['Branding & Graphic Design', 'Presentations & Documents', 'Productivity & Planners', 'Education & Learning'],
    featuredBackdrop: 'travertine_paper',
  },
  {
    id: 'media_3d_games',
    label: '3D, CAD, Video & Games',
    description: 'Architectural CAD plans, PBR 3D kits, cinema LUT scopes, audio packs, and game UI.',
    groups: ['Visual Media, 3D & CAD', 'Video, Motion & Audio', 'Photography & Creative Tools', 'Gaming, Web3 & Growth'],
    featuredBackdrop: 'basalt_slate',
  },
];

export const SELLER_COVER_PRESETS: Array<{ label: string; url: string; styleTag: string }> = [
  { label: 'SaaS Scandinavian Minimal', url: GENERATED_ASSET_IMAGES.saasMinimal, styleTag: 'Swiss Grid' },
  { label: 'Dark Web Templates Studio', url: GENERATED_ASSET_IMAGES.webTemplates, styleTag: 'Studio Slate' },
  { label: 'Mobile Fintech Slate UI', url: GENERATED_ASSET_IMAGES.mobileFintech, styleTag: 'Emerald Slate' },
  { label: 'Code & Enterprise Systems', url: GENERATED_ASSET_IMAGES.codeSoftware, styleTag: 'Blueprint' },
  { label: 'AI & Neural Workflows', url: GENERATED_ASSET_IMAGES.aiAutomation, styleTag: 'Basalt Tech' },
  { label: 'Editorial Brand & Travertine', url: GENERATED_ASSET_IMAGES.editorialBrand, styleTag: 'Warm Folio' },
  { label: 'Workbook & Multilingual Docs', url: GENERATED_ASSET_IMAGES.eduWorkbook, styleTag: 'Oak Study' },
  { label: 'Cinema LUT & Motion Suite', url: GENERATED_ASSET_IMAGES.motionStudio, styleTag: 'Tungsten Dark' },
  { label: 'Architecture CAD & Isometric', url: GENERATED_ASSET_IMAGES.architectureCad, styleTag: 'Drafting Grid' },
  { label: '3D Sculptural Assets', url: GENERATED_ASSET_IMAGES.graphics3d, styleTag: 'Studio Render' },
];
