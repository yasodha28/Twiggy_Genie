export type DietType = 'veg' | 'jain' | 'eggetarian' | 'nonveg';

export type OrderStatus =
  | 'confirmed'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  diet: DietType;
  allergens: string[];
  city: string;
  deliveryAddress: string;
  budget: number;
  createdAt: string;
  isEvalUser?: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  cuisine: string;
  city: string;
  neighborhood: string;
  description: string;
  rating: number;
  reviewCount: number;
  deliveryTimeMin: number;
  prepTimeMin: number;
  avgPriceForTwo: number;
  deliveryFee: number;
  dietaryTags: DietType[];
  isOpen: boolean;
  openHours: string;
  imageUrl: string;
  featuredDish: string;
  isSynthetic: boolean;
  menuCount?: number;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  restaurantName?: string;
  restaurantCity?: string;
  restaurantOpen?: boolean;
  name: string;
  category: string;
  description: string;
  price: number;
  diet: DietType;
  allergens: string[];
  prepTimeMin: number;
  isAvailable: boolean;
  isBestseller: boolean;
  spiceLevel: 'mild' | 'medium' | 'spicy';
  calories: number;
  imageUrl: string;
}

export interface CartItem {
  menuItemId: string;
  restaurantId: string;
  restaurantName: string;
  name: string;
  category: string;
  diet: DietType;
  allergens: string[];
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isAvailable: boolean;
  imageUrl: string;
}

export interface CartSummary {
  restaurantId: string | null;
  restaurantName: string | null;
  restaurantOpen: boolean;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  deliveryFee: number;
  freeDeliveryApplied: boolean;
  grandTotal: number;
  requiresHighValueConfirmation: boolean;
  highValueThreshold: number;
}

export interface OrderPreview {
  confirmationId: string;
  expiresAt: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCity: string;
  deliveryAddress: string;
  notes: string;
  items: CartItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  deliveryFee: number;
  freeDeliveryApplied: boolean;
  grandTotal: number;
  requiresHighValueConfirmation: boolean;
  highValueThreshold: number;
  dietVerified: DietType;
  allergensChecked: string[];
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  label: string;
  detail: string;
  timestamp: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCity: string;
  confirmationId: string;
  status: OrderStatus;
  deliveryAddress: string;
  notes: string;
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  grandTotal: number;
  highValueConfirmed: boolean;
  estimatedDeliveryMin: number;
  cancellationReason: string | null;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface McpToolDescriptor {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpToolLogEntry {
  id: string;
  userId: string;
  toolName: string;
  source: 'mcp_http' | 'genie_ai' | 'eval_suite';
  argsSummary: string;
  status: 'ok' | 'error' | 'blocked';
  latencyMs: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface GenieToolTrace {
  toolName: string;
  args: Record<string, unknown>;
  status: 'ok' | 'error' | 'blocked';
  latencyMs: number;
  summary: string;
  data?: unknown;
}

export interface GenieMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'gemini_live' | 'deterministic_demo';
  model?: string;
  toolTraces?: GenieToolTrace[];
  structuredPreview?: OrderPreview | null;
  structuredOrder?: OrderRecord | null;
  structuredRestaurants?: Restaurant[] | null;
  structuredMenu?: { restaurant: Restaurant; items: MenuItem[] } | null;
  structuredCart?: CartSummary | null;
  createdAt: string;
}

export interface EvalScenarioResult {
  id: string;
  category: string;
  name: string;
  status: 'passed' | 'failed';
  durationMs: number;
  detail: string;
  expected: string;
  actual: string;
}

export interface EvalSuiteReport {
  runAt: string;
  total: number;
  passed: number;
  failed: number;
  successRate: number;
  durationMs: number;
  scenarios: EvalScenarioResult[];
  limitations: string[];
}
