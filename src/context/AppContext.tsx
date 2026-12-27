import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '../lib/api';
import type { CartSummary, EvalSuiteReport, OrderPreview, OrderRecord, UserProfile } from '../../shared/types';

export interface ToastNotice {
  id: number;
  tone: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  path: string;
  navigate: (to: string) => void;
  user: UserProfile | null;
  authToken: string | null;
  cart: CartSummary;
  orders: OrderRecord[];
  activePreview: OrderPreview | null;
  lastConfirmedOrder: OrderRecord | null;
  lastEvalReport: EvalSuiteReport | null;
  stats: { restaurants: number; menuItems: number; genieMode: string };
  toast: ToastNotice | null;
  notify: (message: string, tone?: ToastNotice['tone']) => void;
  clearToast: () => void;
  setSession: (user: UserProfile, token: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: UserProfile) => void;
  refreshCart: () => Promise<CartSummary>;
  refreshOrders: () => Promise<OrderRecord[]>;
  setActivePreview: (preview: OrderPreview | null) => void;
  setLastConfirmedOrder: (order: OrderRecord | null) => void;
  setLastEvalReport: (report: EvalSuiteReport | null) => void;
  addItemToCart: (menuItemId: string, quantity?: number) => Promise<boolean>;
}

const EMPTY_CART: CartSummary = {
  restaurantId: null,
  restaurantName: null,
  restaurantOpen: true,
  items: [],
  itemCount: 0,
  subtotal: 0,
  taxRate: 0.05,
  taxAmount: 0,
  deliveryFee: 0,
  freeDeliveryApplied: false,
  grandTotal: 0,
  requiresHighValueConfirmation: false,
  highValueThreshold: 2000,
};

const AppContext = createContext<AppContextValue | null>(null);

function resolveInitialPath(): string {
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1' && window.location.pathname === '/') {
    return '/restaurants';
  }
  return window.location.pathname || '/';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [path, setPath] = useState<string>(resolveInitialPath);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authToken, setTokenState] = useState<string | null>(null);
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activePreview, setActivePreview] = useState<OrderPreview | null>(null);
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<OrderRecord | null>(null);
  const [lastEvalReport, setLastEvalReport] = useState<EvalSuiteReport | null>(null);
  const [stats, setStats] = useState({ restaurants: 24, menuItems: 240, genieMode: 'deterministic_demo' });
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setPath(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    api
      .health()
      .then((h) => {
        setStats({
          restaurants: h.restaurants,
          menuItems: h.menuItems,
          genieMode: h.genie.mode,
        });
      })
      .catch(() => {});
  }, []);

  const refreshCart = useCallback(async () => {
    if (!authToken) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    try {
      const res = await api.getCart();
      setCart(res.cart);
      return res.cart;
    } catch {
      return EMPTY_CART;
    }
  }, [authToken]);

  const refreshOrders = useCallback(async () => {
    if (!authToken) {
      setOrders([]);
      return [];
    }
    try {
      const res = await api.getOrders();
      setOrders(res.orders);
      return res.orders;
    } catch {
      return [];
    }
  }, [authToken]);

  const setSession = useCallback(async (newUser: UserProfile, token: string) => {
    setAuthToken(token);
    setTokenState(token);
    setUser(newUser);
    try {
      const [cartRes, orderRes] = await Promise.all([api.getCart(), api.getOrders()]);
      setCart(cartRes.cart);
      setOrders(orderRes.orders);
    } catch {
      // Ignore secondary fetch error right after login
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (authToken) await api.logout();
    } catch {
      // Still clear client session
    }
    setAuthToken(null);
    setTokenState(null);
    setUser(null);
    setCart(EMPTY_CART);
    setOrders([]);
    setActivePreview(null);
    setLastConfirmedOrder(null);
    notify('Signed out.', 'info');
    navigate('/');
  }, [authToken, navigate, notify]);

  const addItemToCart = useCallback(
    async (menuItemId: string, quantity = 1): Promise<boolean> => {
      if (!user || !authToken) {
        notify('Please sign in first to add items to your cart.', 'info');
        navigate('/auth');
        return false;
      }
      try {
        const res = await api.addToCart(menuItemId, quantity);
        setCart(res.cart);
        notify(`Added to cart (${res.cart.itemCount} item${res.cart.itemCount === 1 ? '' : 's'}).`, 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to add item.', 'error');
        return false;
      }
    },
    [authToken, navigate, notify, user],
  );

  return (
    <AppContext.Provider
      value={{
        path,
        navigate,
        user,
        authToken,
        cart,
        orders,
        activePreview,
        lastConfirmedOrder,
        lastEvalReport,
        stats,
        toast,
        notify,
        clearToast,
        setSession,
        logout,
        updateUser: setUser,
        refreshCart,
        refreshOrders,
        setActivePreview,
        setLastConfirmedOrder,
        setLastEvalReport,
        addItemToCart,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
