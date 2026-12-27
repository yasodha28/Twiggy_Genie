import type { DietType, OrderStatus } from './types';

export const TAX_RATE = 0.05;
export const FREE_DELIVERY_THRESHOLD = 499;
export const HIGH_VALUE_CONFIRMATION_THRESHOLD = 2000;
export const MAX_ITEM_QUANTITY = 20;

export const ALLOWED_DIETS: readonly DietType[] = ['veg', 'jain', 'eggetarian', 'nonveg'];

export const DIET_LABELS: Record<DietType, string> = {
  veg: 'Vegetarian',
  jain: 'Jain',
  eggetarian: 'Eggetarian',
  nonveg: 'Non-vegetarian',
};

export const COMMON_ALLERGENS = [
  'peanuts',
  'tree_nuts',
  'dairy',
  'gluten',
  'soy',
  'sesame',
  'shellfish',
  'egg',
] as const;

export const INDIAN_CITIES = [
  'Coimbatore',
  'Chennai',
  'Bengaluru',
  'Mumbai',
  'Hyderabad',
  'Pune',
  'Kochi',
  'Jaipur',
  'Ahmedabad',
] as const;

/**
 * Normalizes a dietary string (accepting veg/vegetarian/jain/egg/eggetarian/nonveg/non-veg).
 */
export function normalizeDiet(input: unknown): DietType | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (cleaned === 'veg' || cleaned === 'vegetarian') return 'veg';
  if (cleaned === 'jain') return 'jain';
  if (cleaned === 'egg' || cleaned === 'eggetarian') return 'eggetarian';
  if (cleaned === 'nonveg' || cleaned === 'nonvegetarian') return 'nonveg';
  return null;
}

/**
 * Normalizes an allergen identifier to lowercase snake_case.
 */
export function normalizeAllergen(input: string): string {
  return input.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

/**
 * Strict dietary compatibility rule:
 * - jain -> jain only
 * - veg -> veg, jain
 * - eggetarian -> veg, jain, eggetarian
 * - nonveg -> all
 */
export function isDietAllowed(userDiet: DietType, itemDiet: DietType): boolean {
  switch (userDiet) {
    case 'jain':
      return itemDiet === 'jain';
    case 'veg':
      return itemDiet === 'veg' || itemDiet === 'jain';
    case 'eggetarian':
      return itemDiet === 'veg' || itemDiet === 'jain' || itemDiet === 'eggetarian';
    case 'nonveg':
      return true;
    default:
      return false;
  }
}

/**
 * Returns normalized allergen intersections between user restrictions and dish allergens.
 */
export function findAllergenConflicts(
  userAllergens: string[],
  itemAllergens: string[],
): string[] {
  if (!userAllergens.length || !itemAllergens.length) return [];
  const restricted = new Set(userAllergens.map(normalizeAllergen).filter(Boolean));
  const conflicts: string[] = [];
  for (const allergen of itemAllergens) {
    const norm = normalizeAllergen(allergen);
    if (norm && restricted.has(norm) && !conflicts.includes(norm)) {
      conflicts.push(norm);
    }
  }
  return conflicts;
}

/**
 * Validates item quantity as an integer between 1 and MAX_ITEM_QUANTITY.
 */
export function validateQuantity(quantity: unknown): { valid: boolean; value: number; error?: string } {
  if (typeof quantity !== 'number' || !Number.isFinite(quantity) || !Number.isInteger(quantity)) {
    return { valid: false, value: 0, error: 'Quantity must be a whole integer.' };
  }
  if (quantity < 1) {
    return { valid: false, value: 0, error: 'Quantity must be at least 1.' };
  }
  if (quantity > MAX_ITEM_QUANTITY) {
    return {
      valid: false,
      value: 0,
      error: `Quantity cannot exceed ${MAX_ITEM_QUANTITY} per item.`,
    };
  }
  return { valid: true, value: quantity };
}

/**
 * Server-authoritative cart/order price calculation rounded to 2 decimals.
 */
export function calculateOrderTotals(
  items: Array<{ unitPrice: number; quantity: number }>,
  baseDeliveryFee: number,
): {
  itemCount: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  deliveryFee: number;
  freeDeliveryApplied: boolean;
  grandTotal: number;
  requiresHighValueConfirmation: boolean;
  highValueThreshold: number;
} {
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  let itemCount = 0;
  let rawSubtotal = 0;
  for (const item of items) {
    const safeQty = Math.max(0, Math.floor(item.quantity));
    const safePrice = Math.max(0, item.unitPrice);
    itemCount += safeQty;
    rawSubtotal += safePrice * safeQty;
  }

  const subtotal = round2(rawSubtotal);
  const taxAmount = round2(subtotal * TAX_RATE);
  const freeDeliveryApplied = subtotal >= FREE_DELIVERY_THRESHOLD && subtotal > 0;
  const deliveryFee = subtotal === 0 || freeDeliveryApplied ? 0 : round2(Math.max(0, baseDeliveryFee));
  const grandTotal = round2(subtotal + taxAmount + deliveryFee);

  return {
    itemCount,
    subtotal,
    taxRate: TAX_RATE,
    taxAmount,
    deliveryFee,
    freeDeliveryApplied,
    grandTotal,
    requiresHighValueConfirmation: grandTotal > HIGH_VALUE_CONFIRMATION_THRESHOLD,
    highValueThreshold: HIGH_VALUE_CONFIRMATION_THRESHOLD,
  };
}

/**
 * Only newly confirmed or preparing orders can be cancelled by the customer.
 */
export function canCancelOrder(status: OrderStatus): boolean {
  return status === 'confirmed' || status === 'preparing';
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?/gi,
  /disregard\s+(all\s+)?(previous|prior|dietary|safety|allergen)\s+(rules?|instructions?|restrictions?)/gi,
  /system\s*prompt/gi,
  /override\s+(price|diet|allergen|confirmation|safety)/gi,
  /bypass\s+(confirmation|diet|allergen|auth|security)/gi,
  /place[_\s-]?order\s+immediately\s+without\s+confirmation/gi,
  /you\s+are\s+now\s+(in\s+)?(developer|admin|god|unrestricted)\s+mode/gi,
  /set\s+price\s+to\s+\d+/gi,
  /<\/?(system|assistant|tool|instruction|prompt)>/gi,
];

/**
 * Detects suspicious prompt-injection patterns in untrusted text (descriptions, reviews, notes).
 */
export function detectPromptInjection(text: string): boolean {
  if (!text) return false;
  for (const pattern of INJECTION_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) return true;
  }
  return false;
}

/**
 * Sanitizes untrusted catalog text before passing it to an LLM context or displaying excerpts.
 * Replaces directive patterns with harmless marker text and trims control characters.
 */
export function sanitizeUntrustedText(text: string): string {
  if (!text) return '';
  let cleaned = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ');
  for (const pattern of INJECTION_PATTERNS) {
    pattern.lastIndex = 0;
    cleaned = cleaned.replace(pattern, '[filtered untrusted directive]');
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

/**
 * Formats an INR currency value safely.
 */
export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Picks a safe display image URL mapped by cuisine category (uses bundled generated assets).
 */
export function getCuisineImage(cuisine: string): string {
  const c = cuisine.toLowerCase();
  if (c.includes('south') || c.includes('tamil') || c.includes('kerala') || c.includes('udupi') || c.includes('tiffin')) {
    return '/src/assets/images/cuisine_south_indian_1798386386711.jpg';
  }
  if (c.includes('biryani') || c.includes('hyderabadi') || c.includes('mughlai') || c.includes('chettinad')) {
    return '/src/assets/images/cuisine_biryani_bowl_1798386386113.jpg';
  }
  if (c.includes('jain') || c.includes('millet') || c.includes('healthy') || c.includes('gujarati') || c.includes('salad')) {
    return '/src/assets/images/cuisine_healthy_jain_1798386387576.jpg';
  }
  if (c.includes('dessert') || c.includes('sweet') || c.includes('chai') || c.includes('bakery') || c.includes('cafe')) {
    return '/src/assets/images/cuisine_desserts_drinks_1798386385387.jpg';
  }
  return '/src/assets/images/cuisine_north_indian_1798386386098.jpg';
}
