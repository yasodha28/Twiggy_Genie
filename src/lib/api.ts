import type {
  CartSummary,
  DietType,
  EvalSuiteReport,
  GenieMessage,
  McpToolDescriptor,
  McpToolLogEntry,
  MenuItem,
  OrderPreview,
  OrderRecord,
  OrderStatus,
  Restaurant,
  UserProfile,
} from '../../shared/types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      String(data.error || `Request failed (${res.status})`),
      res.status,
      data.code ? String(data.code) : undefined,
    );
  }
  return data as T;
}

export const api = {
  health: () =>
    request<{
      status: string;
      restaurants: number;
      menuItems: number;
      users: number;
      orders: number;
      mcpEndpoint: string;
      mcpTools: string[];
      genie: { liveGeminiConfigured: boolean; model: string; mode: string };
    }>('/api/health'),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    diet: DietType;
    allergens: string[];
    city: string;
    deliveryAddress: string;
    budget: number;
  }) => request<{ user: UserProfile; token: string }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  login: (email: string, password: string) =>
    request<{ user: UserProfile; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  createEvalToken: (payload: { diet: DietType; allergens: string[]; city: string; budget: number }) =>
    request<{ token: string; user: UserProfile }>('/api/eval/token', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getProfile: () => request<{ user: UserProfile }>('/api/profile'),

  updateProfile: (payload: Partial<Pick<UserProfile, 'name' | 'diet' | 'allergens' | 'city' | 'deliveryAddress' | 'budget'>>) =>
    request<{ user: UserProfile }>('/api/profile', { method: 'PATCH', body: JSON.stringify(payload) }),

  getRestaurants: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'all') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return request<{ restaurants: Restaurant[]; cities: string[]; dataNotice: string }>(
      `/api/restaurants${qs ? `?${qs}` : ''}`,
    );
  },

  getRestaurantMenu: (id: string, params: { q?: string; category?: string; includeRestricted?: boolean } = {}) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.category && params.category !== 'all') sp.set('category', params.category);
    if (params.includeRestricted) sp.set('includeRestricted', 'true');
    const qs = sp.toString();
    return request<{ restaurant: Restaurant; items: MenuItem[]; filteredOutCount: number }>(
      `/api/restaurants/${encodeURIComponent(id)}/menu${qs ? `?${qs}` : ''}`,
    );
  },

  browseMenu: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'all') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return request<{ items: MenuItem[]; count: number }>(`/api/menu${qs ? `?${qs}` : ''}`);
  },

  getCart: () => request<{ cart: CartSummary }>('/api/cart'),

  addToCart: (menuItemId: string, quantity: number) =>
    request<{ cart: CartSummary }>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ menuItemId, quantity }),
    }),

  updateCartItem: (menuItemId: string, quantity: number) =>
    request<{ cart: CartSummary }>(`/api/cart/items/${encodeURIComponent(menuItemId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (menuItemId: string) =>
    request<{ cart: CartSummary }>(`/api/cart/items/${encodeURIComponent(menuItemId)}`, {
      method: 'DELETE',
    }),

  clearCart: () => request<{ cart: CartSummary }>('/api/cart', { method: 'DELETE' }),

  previewOrder: (payload: { deliveryAddress?: string; notes?: string }) =>
    request<{ preview: OrderPreview }>('/api/orders/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  placeOrder: (payload: {
    confirmationId: string;
    confirmed: boolean;
    confirmedHighValue?: boolean;
    idempotencyKey?: string;
  }) =>
    request<{ order: OrderRecord }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrders: () => request<{ orders: OrderRecord[] }>('/api/orders'),

  trackOrder: (orderId: string) =>
    request<{ order: OrderRecord }>(`/api/orders/${encodeURIComponent(orderId)}`),

  cancelOrder: (orderId: string, reason: string) =>
    request<{ order: OrderRecord }>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  advanceOrder: (orderId: string, status: OrderStatus) =>
    request<{ order: OrderRecord }>(`/api/orders/${encodeURIComponent(orderId)}/advance`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  getMcpStatus: () =>
    request<{
      connected: boolean;
      transport: string;
      endpoint: string;
      serverName: string;
      protocolVersion: string;
      toolCount: number;
      tools: McpToolDescriptor[];
      activity: McpToolLogEntry[];
      genie: { liveGeminiConfigured: boolean; model: string; mode: string };
    }>('/api/mcp/status'),

  getGenieHistory: () =>
    request<{
      messages: GenieMessage[];
      status: { liveGeminiConfigured: boolean; model: string; mode: string };
    }>('/api/genie/history'),

  clearGenieHistory: () => request<{ ok: boolean }>('/api/genie/history', { method: 'DELETE' }),

  chatGenie: (message: string) =>
    request<{
      userMessage: GenieMessage;
      assistantMessage: GenieMessage;
      status: { liveGeminiConfigured: boolean; model: string; mode: string };
    }>('/api/genie/chat', { method: 'POST', body: JSON.stringify({ message }) }),

  runEvalSuite: () => request<EvalSuiteReport>('/api/eval/run', { method: 'POST' }),
};
