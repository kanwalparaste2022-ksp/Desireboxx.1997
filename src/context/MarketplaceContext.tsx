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
import { isTrustedOAuthOrigin } from '../utils/oauthOrigin.ts';

export type AuthTabId = 'login' | 'register' | 'recovery' | 'admin';

export interface GoogleOAuthStatus {
  configured: boolean;
  callbackUrl: string;
  altCallbackUrl?: string;
}

interface MarketplaceContextValue {
  view: AppView;
  authInitialTab: AuthTabId;
  setAuthInitialTab: (tab: AuthTabId) => void;
  selectedCategorySlug: string | null;
  selectedProductSlug: string | null;
  navigate: (
    view: AppView,
    opts?: { categorySlug?: string; productSlug?: string; authTab?: AuthTabId }
  ) => void;

  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  language: LanguageCode;
  setLanguage: (l: LanguageCode) => void;

  user: UserProfile | null;
  authLoading: boolean;
  googleOAuthStatus: GoogleOAuthStatus | null;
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
  const [authInitialTab, setAuthInitialTab] = useState<AuthTabId>('login');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);

  const [theme, setThemeState] = useState<ThemeId>('dark');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [language, setLanguage] = useState<LanguageCode>('en');

  // Auth token stored strictly in React memory (never localStorage)
  const tokenRef = useRef<string | null>(null);
  const oauthPopupRef = useRef<Window | null>(null);
  const oauthPollRef = useRef<number | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [googleOAuthStatus, setGoogleOAuthStatus] = useState<GoogleOAuthStatus | null>(null);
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
    (
      nextView: AppView,
      opts?: { categorySlug?: string; productSlug?: string; authTab?: AuthTabId }
    ) => {
      if (opts?.authTab) setAuthInitialTab(opts.authTab);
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

  const setSessionToken = useCallback((token: string | null, nextUser: UserProfile | null) => {
    tokenRef.current = token;
    setUser(nextUser);
    if (nextUser) {
      setCurrency(nextUser.preferredCurrency || 'USD');
      setLanguage(nextUser.preferredLanguage || 'en');
    }
  }, []);

  const exchangeOAuthCookieSession = useCallback(
    async (navigateOnSuccess = true): Promise<boolean> => {
      try {
        const res = await fetch('/api/auth/oauth/exchange', {
          method: 'POST',
          credentials: 'include',
        });
        if (!res.ok) return false;
        const data = (await res.json()) as {
          token: string;
          user: UserProfile;
          unreadNotifications?: number;
        };
        setSessionToken(data.token, data.user);
        setUnreadNotifications(data.unreadNotifications ?? 0);
        if (navigateOnSuccess) {
          showToast(`Signed in as ${data.user.name}`);
          if (data.user.role === 'admin') setView('admin_dashboard');
          else if (data.user.role === 'seller') setView('seller_dashboard');
          else setView('buyer_dashboard');
        }
        return true;
      } catch {
        return false;
      }
    },
    [setSessionToken, showToast]
  );

  useEffect(() => {
    reloadCatalog();

    fetch('/api/auth/google/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: GoogleOAuthStatus | null) => {
        if (d) setGoogleOAuthStatus(d);
      })
      .catch(() => {});

    // Check URL deep-links (/admin, ?tab=admin, ?category=, ?product=)
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname.toLowerCase();
    const cat = params.get('category');
    const prod = params.get('product');
    const tabParam = params.get('tab');
    const viewParam = params.get('view');

    const wantsAdminAuth =
      pathname === '/admin' ||
      pathname === '/admin/' ||
      tabParam === 'admin' ||
      viewParam === 'admin_dashboard';

    if (prod) {
      setSelectedProductSlug(prod);
      setView('product_detail');
    } else if (cat) {
      setSelectedCategorySlug(cat);
      setView('category_detail');
    } else if (wantsAdminAuth) {
      setAuthInitialTab('admin');
      setView('auth');
    }

    // Restore server OAuth cookie session silently if one is active
    fetch('/api/auth/oauth/status', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (status: { connected?: boolean } | null) => {
        if (status?.connected) {
          await exchangeOAuthCookieSession(wantsAdminAuth);
        }
      })
      .catch(() => {});
  }, [reloadCatalog, exchangeOAuthCookieSession]);

  const stopOAuthPolling = useCallback(() => {
    if (oauthPollRef.current !== null) {
      window.clearInterval(oauthPollRef.current);
      oauthPollRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!oauthPopupRef.current || event.source !== oauthPopupRef.current) return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopOAuthPolling();
        oauthPopupRef.current = null;
        await exchangeOAuthCookieSession(true);
        setAuthLoading(false);
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopOAuthPolling();
        oauthPopupRef.current = null;
        setAuthLoading(false);
        showToast(event.data.error || 'Google authentication failed.');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopOAuthPolling();
    };
  }, [exchangeOAuthCookieSession, showToast, stopOAuthPolling]);

  const getToken = useCallback(() => tokenRef.current, []);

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
      // 1. Prefer server Google OAuth 2.0 popup flow when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are configured
      const statusRes = await fetch('/api/auth/google/status');
      const statusData = statusRes.ok
        ? ((await statusRes.json()) as GoogleOAuthStatus)
        : null;
      if (statusData) setGoogleOAuthStatus(statusData);

      if (statusData?.configured) {
        const urlRes = await fetch('/api/auth/google/url', { credentials: 'include' });
        if (!urlRes.ok) {
          const errData = await urlRes.json().catch(() => ({}));
          throw new Error(errData.error || 'Unable to start Google OAuth.');
        }
        const { url } = (await urlRes.json()) as { url: string };
        const popup = window.open(url, 'desireboxx_google_oauth', 'width=560,height=680');
        if (!popup) {
          setAuthLoading(false);
          showToast('Please allow popups for this site to connect your Google account.');
          return;
        }
        oauthPopupRef.current = popup;
        stopOAuthPolling();
        oauthPollRef.current = window.setInterval(async () => {
          if (!popup.closed) return;
          stopOAuthPolling();
          oauthPopupRef.current = null;
          setAuthLoading(false);
          try {
            const checkRes = await fetch('/api/auth/oauth/status', { credentials: 'include' });
            if (checkRes.ok) {
              const { connected } = (await checkRes.json()) as { connected: boolean };
              if (connected) await exchangeOAuthCookieSession(true);
            }
          } catch {
            // Ignore transient close check error
          }
        }, 500);
        return;
      }

      // 2. Fallback to Firebase Google Popup Sign-In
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
      setAuthLoading(false);
    } catch (err: any) {
      setAuthLoading(false);
      showToast(err?.message || 'Google Sign-In failed.');
    }
  }, [exchangeOAuthCookieSession, showToast, stopOAuthPolling]);

  const logout = useCallback(async () => {
    tokenRef.current = null;
    setUser(null);
    setUnreadNotifications(0);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore network errors during logout
    }
    try {
      await signOut(auth);
    } catch {
      // Ignore if signed in via email/password or passcode session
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
        authInitialTab,
        setAuthInitialTab,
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
        googleOAuthStatus,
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
