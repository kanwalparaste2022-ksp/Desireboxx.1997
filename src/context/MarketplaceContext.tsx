import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import type {
  AppView,
  CategoryRecord,
  ProductRecord,
  PublicSettings,
  ThemeId,
  UserProfile,
} from '../types.ts';
import type { CurrencyCode } from '../utils/commission.ts';
import type { LanguageCode } from '../utils/catalog.ts';

interface MarketplaceContextValue {
  view: AppView;
  selectedCategorySlug: string | null;
  selectedProductSlug: string | null;
  navigate: (view: AppView, opts?: { categorySlug?: string; productSlug?: string }) => void;

  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  language: LanguageCode;
  setLanguage: (l: LanguageCode) => void;

  user: UserProfile | null;
  authLoading: boolean;
  unreadNotifications: number;
  getToken: () => string | null;
  setSessionToken: (token: string | null, user: UserProfile | null) => void;
  signInWithGoogle: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;

  publicSettings: PublicSettings | null;
  categories: CategoryRecord[];
  products: ProductRecord[];
  catalogLoading: boolean;
  reloadCatalog: () => Promise<void>;

  cart: ProductRecord[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: ProductRecord) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [view, setView] = useState<AppView>('home');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);

  const [theme, setThemeState] = useState<ThemeId>('dark');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [language, setLanguage] = useState<LanguageCode>('en');

  // Auth token stored strictly in React memory (never localStorage)
  const tokenRef = useRef<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);

  const [publicSettings, setPublicSettings] = useState<PublicSettings | null>(null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);

  const [cart, setCart] = useState<ProductRecord[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    document.documentElement.setAttribute('data-theme', next);
    if (next === 'dark' || next === 'luxury') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    setTheme('dark');
  }, [setTheme]);

  const navigate = useCallback(
    (nextView: AppView, opts?: { categorySlug?: string; productSlug?: string }) => {
      setView(nextView);
      if (opts?.categorySlug !== undefined) setSelectedCategorySlug(opts.categorySlug);
      if (opts?.productSlug !== undefined) setSelectedProductSlug(opts.productSlug);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const reloadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [settingsRes, catsRes, prodsRes] = await Promise.all([
        fetch('/api/settings/public'),
        fetch('/api/categories'),
        fetch('/api/products'),
      ]);
      if (settingsRes.ok) setPublicSettings(await settingsRes.json());
      if (catsRes.ok) setCategories(await catsRes.json());
      if (prodsRes.ok) setProducts(await prodsRes.json());
    } catch (err) {
      console.error('Failed loading marketplace catalog:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadCatalog();
    // Respect query param deep-links for SEO URLs
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    const prod = params.get('product');
    if (prod) {
      setSelectedProductSlug(prod);
      setView('product_detail');
    } else if (cat) {
      setSelectedCategorySlug(cat);
      setView('category_detail');
    }
  }, [reloadCatalog]);

  const getToken = useCallback(() => tokenRef.current, []);

  const setSessionToken = useCallback((token: string | null, nextUser: UserProfile | null) => {
    tokenRef.current = token;
    setUser(nextUser);
    if (nextUser) {
      setCurrency(nextUser.preferredCurrency || 'USD');
      setLanguage(nextUser.preferredLanguage || 'en');
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${tokenRef.current}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setUnreadNotifications(data.unreadNotifications ?? 0);
      }
    } catch (err) {
      console.error('Refresh profile error:', err);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      tokenRef.current = idToken;
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) {
        throw new Error('Could not verify Google account with DesireBoxx server.');
      }
      const data = await res.json();
      setUser(data.user);
      setUnreadNotifications(data.unreadNotifications ?? 0);
      showToast(`Signed in as ${data.user.name}`);
      if (data.user.role === 'admin') {
        setView('admin_dashboard');
      } else if (data.user.role === 'seller') {
        setView('seller_dashboard');
      } else {
        setView('buyer_dashboard');
      }
    } catch (err: any) {
      showToast(err?.message || 'Google Sign-In failed.');
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    tokenRef.current = null;
    setUser(null);
    setUnreadNotifications(0);
    try {
      await signOut(auth);
    } catch {
      // Ignore if signed in via email/password session
    }
    setView('home');
    showToast('Signed out of DesireBoxx.');
  }, [showToast]);

  const addToCart = useCallback(
    (product: ProductRecord) => {
      setCart((prev) => {
        if (prev.some((p) => p.id === product.id)) {
          showToast(`${product.title} is already in your cart.`);
          return prev;
        }
        showToast(`Added "${product.title}" to cart.`);
        return [...prev, product];
      });
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  return (
    <MarketplaceContext.Provider
      value={{
        view,
        selectedCategorySlug,
        selectedProductSlug,
        navigate,
        theme,
        setTheme,
        currency,
        setCurrency,
        language,
        setLanguage,
        user,
        authLoading,
        unreadNotifications,
        getToken,
        setSessionToken,
        signInWithGoogle,
        refreshProfile,
        logout,
        publicSettings,
        categories,
        products,
        catalogLoading,
        reloadCatalog,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        removeFromCart,
        clearCart,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
