import crypto from 'node:crypto';
import { db } from './db';
import type {
  CartItem,
  CartSummary,
  DietType,
  McpToolLogEntry,
  MenuItem,
  OrderPreview,
  OrderRecord,
  OrderStatus,
  OrderTimelineEvent,
  Restaurant,
  UserProfile,
} from '../shared/types';
import {
  calculateOrderTotals,
  canCancelOrder,
  findAllergenConflicts,
  isDietAllowed,
  normalizeDiet,
  sanitizeUntrustedText,
  validateQuantity,
} from '../shared/rules';

export class CommerceError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = 'COMMERCE_ERROR') {
    super(message);
    this.name = 'CommerceError';
    this.status = status;
    this.code = code;
  }
}

function parseJsonArray<T = string>(raw: unknown): T[] {
  try {
    const parsed = JSON.parse(String(raw || '[]'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapRestaurant(row: Record<string, unknown>, menuCount?: number): Restaurant {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    cuisine: String(row.cuisine),
    city: String(row.city),
    neighborhood: String(row.neighborhood),
    description: sanitizeUntrustedText(String(row.description || '')),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    deliveryTimeMin: Number(row.delivery_time_min),
    prepTimeMin: Number(row.prep_time_min),
    avgPriceForTwo: Number(row.avg_price_for_two),
    deliveryFee: Number(row.delivery_fee),
    dietaryTags: parseJsonArray<DietType>(row.dietary_tags_json),
    isOpen: Boolean(row.is_open),
    openHours: String(row.open_hours),
    imageUrl: String(row.image_url),
    featuredDish: String(row.featured_dish),
    isSynthetic: Boolean(row.is_synthetic),
    menuCount,
  };
}

function mapMenuItem(row: Record<string, unknown>): MenuItem {
  return {
    id: String(row.id),
    restaurantId: String(row.restaurant_id),
    restaurantName: row.restaurant_name ? String(row.restaurant_name) : undefined,
    restaurantCity: row.restaurant_city ? String(row.restaurant_city) : undefined,
    restaurantOpen:
      row.restaurant_open !== undefined ? Boolean(row.restaurant_open) : undefined,
    name: String(row.name),
    category: String(row.category),
    description: sanitizeUntrustedText(String(row.description || '')),
    price: Number(row.price),
    diet: normalizeDiet(row.diet) ?? 'veg',
    allergens: parseJsonArray<string>(row.allergens_json),
    prepTimeMin: Number(row.prep_time_min),
    isAvailable: Boolean(row.is_available),
    isBestseller: Boolean(row.is_bestseller),
    spiceLevel:
      row.spice_level === 'mild' || row.spice_level === 'spicy' ? row.spice_level : 'medium',
    calories: Number(row.calories || 320),
    imageUrl: String(row.image_url),
  };
}

function mapOrder(row: Record<string, unknown>): OrderRecord {
  let items: CartItem[] = [];
  let timeline: OrderTimelineEvent[] = [];
  try {
    items = JSON.parse(String(row.items_json || '[]'));
  } catch {
    items = [];
  }
  try {
    timeline = JSON.parse(String(row.timeline_json || '[]'));
  } catch {
    timeline = [];
  }
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: String(row.user_id),
    restaurantId: String(row.restaurant_id),
    restaurantName: String(row.restaurant_name),
    restaurantCity: String(row.restaurant_city),
    confirmationId: String(row.confirmation_id),
    status: String(row.status) as OrderStatus,
    deliveryAddress: String(row.delivery_address),
    notes: String(row.notes || ''),
    items,
    subtotal: Number(row.subtotal),
    taxAmount: Number(row.tax_amount),
    deliveryFee: Number(row.delivery_fee),
    grandTotal: Number(row.grand_total),
    highValueConfirmed: Boolean(row.high_value_confirmed),
    estimatedDeliveryMin: Number(row.estimated_delivery_min),
    cancellationReason: row.cancellation_reason ? String(row.cancellation_reason) : null,
    timeline,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function searchRestaurants(
  user: UserProfile | null,
  filters: {
    query?: string;
    city?: string;
    cuisine?: string;
    diet?: DietType;
    maxBudget?: number;
    minRating?: number;
    maxDeliveryMin?: number;
    openOnly?: boolean;
  } = {},
): Restaurant[] {
  const rows = db
    .prepare(`
      SELECT r.*, (SELECT COUNT(*) FROM menu_items m WHERE m.restaurant_id = r.id) AS menu_count
      FROM restaurants r
      ORDER BY r.is_open DESC, r.rating DESC, r.delivery_time_min ASC
    `)
    .all() as Array<Record<string, unknown>>;

  const query = (filters.query || '').trim().toLowerCase();
  const city = (filters.city || '').trim().toLowerCase();
  const cuisine = (filters.cuisine || '').trim().toLowerCase();
  const effectiveDiet = filters.diet ?? user?.diet;
  const maxBudget =
    typeof filters.maxBudget === 'number' && filters.maxBudget > 0 ? filters.maxBudget : null;
  const minRating =
    typeof filters.minRating === 'number' && filters.minRating > 0 ? filters.minRating : null;
  const maxDeliveryMin =
    typeof filters.maxDeliveryMin === 'number' && filters.maxDeliveryMin > 0
      ? filters.maxDeliveryMin
      : null;

  return rows
    .map((row) => mapRestaurant(row, Number(row.menu_count || 0)))
    .filter((r) => {
      if (filters.openOnly && !r.isOpen) return false;
      if (city && city !== 'all' && r.city.toLowerCase() !== city) return false;
      if (cuisine && cuisine !== 'all' && !r.cuisine.toLowerCase().includes(cuisine)) return false;
      if (maxBudget !== null && r.avgPriceForTwo > maxBudget) return false;
      if (minRating !== null && r.rating < minRating) return false;
      if (maxDeliveryMin !== null && r.deliveryTimeMin > maxDeliveryMin) return false;
      if (effectiveDiet && effectiveDiet !== 'nonveg') {
        const compatible = r.dietaryTags.some((tag) => isDietAllowed(effectiveDiet, tag));
        if (!compatible) return false;
      }
      if (query) {
        const haystack = `${r.name} ${r.cuisine} ${r.city} ${r.neighborhood} ${r.featuredDish} ${r.description}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
}

export function getRestaurantById(restaurantId: string): Restaurant | null {
  const row = db
    .prepare(`
      SELECT r.*, (SELECT COUNT(*) FROM menu_items m WHERE m.restaurant_id = r.id) AS menu_count
      FROM restaurants r
      WHERE r.id = ? OR r.slug = ?
    `)
    .get(restaurantId, restaurantId) as Record<string, unknown> | undefined;
  return row ? mapRestaurant(row, Number(row.menu_count || 0)) : null;
}

export function getMenu(
  user: UserProfile | null,
  restaurantId: string,
  options: { includeRestricted?: boolean; search?: string; category?: string } = {},
): { restaurant: Restaurant; items: MenuItem[]; filteredOutCount: number } {
  const restaurant = getRestaurantById(restaurantId);
  if (!restaurant) {
    throw new CommerceError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  const rows = db
    .prepare(`
      SELECT m.*, r.name AS restaurant_name, r.city AS restaurant_city, r.is_open AS restaurant_open
      FROM menu_items m
      JOIN restaurants r ON r.id = m.restaurant_id
      WHERE m.restaurant_id = ?
      ORDER BY m.is_bestseller DESC, m.category ASC, m.price ASC
    `)
    .all(restaurant.id) as Array<Record<string, unknown>>;

  const search = (options.search || '').trim().toLowerCase();
  const category = (options.category || '').trim().toLowerCase();

  let filteredOutCount = 0;
  const items = rows
    .map(mapMenuItem)
    .filter((item) => {
      if (category && category !== 'all' && item.category.toLowerCase() !== category) return false;
      if (search) {
        const hay = `${item.name} ${item.description} ${item.category}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (user && !options.includeRestricted) {
        if (!isDietAllowed(user.diet, item.diet)) {
          filteredOutCount += 1;
          return false;
        }
        if (findAllergenConflicts(user.allergens, item.allergens).length > 0) {
          filteredOutCount += 1;
          return false;
        }
      }
      return true;
    });

  return { restaurant, items, filteredOutCount };
}

export function browseAllMenuItems(
  user: UserProfile | null,
  filters: {
    query?: string;
    city?: string;
    diet?: DietType;
    maxPrice?: number;
    category?: string;
    respectUserProfile?: boolean;
  } = {},
): MenuItem[] {
  const rows = db
    .prepare(`
      SELECT m.*, r.name AS restaurant_name, r.city AS restaurant_city, r.is_open AS restaurant_open
      FROM menu_items m
      JOIN restaurants r ON r.id = m.restaurant_id
      ORDER BY m.is_bestseller DESC, r.rating DESC, m.price ASC
    `)
    .all() as Array<Record<string, unknown>>;

  const query = (filters.query || '').trim().toLowerCase();
  const city = (filters.city || '').trim().toLowerCase();
  const category = (filters.category || '').trim().toLowerCase();
  const maxPrice = typeof filters.maxPrice === 'number' && filters.maxPrice > 0 ? filters.maxPrice : null;
  const effectiveDiet = filters.diet ?? (filters.respectUserProfile && user ? user.diet : undefined);

  return rows.map(mapMenuItem).filter((item) => {
    if (city && city !== 'all' && (item.restaurantCity || '').toLowerCase() !== city) return false;
    if (category && category !== 'all' && item.category.toLowerCase() !== category) return false;
    if (maxPrice !== null && item.price > maxPrice) return false;
    if (effectiveDiet && !isDietAllowed(effectiveDiet, item.diet)) return false;
    if (filters.respectUserProfile && user) {
      if (findAllergenConflicts(user.allergens, item.allergens).length > 0) return false;
    }
    if (query) {
      const hay = `${item.name} ${item.description} ${item.category} ${item.restaurantName || ''} ${item.restaurantCity || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

function validateItemForUser(
  user: UserProfile,
  menuItemId: string,
): { item: MenuItem; restaurant: Restaurant } {
  const row = db
    .prepare(`
      SELECT m.*, r.name AS restaurant_name, r.city AS restaurant_city, r.is_open AS restaurant_open
      FROM menu_items m
      JOIN restaurants r ON r.id = m.restaurant_id
      WHERE m.id = ?
    `)
    .get(menuItemId) as Record<string, unknown> | undefined;

  if (!row) {
    throw new CommerceError('Menu item not found.', 404, 'ITEM_NOT_FOUND');
  }
  const item = mapMenuItem(row);
  const restaurant = getRestaurantById(item.restaurantId);
  if (!restaurant) {
    throw new CommerceError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }
  if (!restaurant.isOpen) {
    throw new CommerceError(
      `${restaurant.name} is currently closed and not accepting orders.`,
      409,
      'RESTAURANT_CLOSED',
    );
  }
  if (!item.isAvailable) {
    throw new CommerceError(`${item.name} is currently unavailable.`, 409, 'ITEM_UNAVAILABLE');
  }
  if (!isDietAllowed(user.diet, item.diet)) {
    throw new CommerceError(
      `Blocked by dietary policy: "${item.name}" is marked ${item.diet}, which violates your ${user.diet} preference.`,
      422,
      'DIET_VIOLATION',
    );
  }
  const conflicts = findAllergenConflicts(user.allergens, item.allergens);
  if (conflicts.length > 0) {
    throw new CommerceError(
      `Blocked by allergen policy: "${item.name}" contains ${conflicts.join(', ')}, which is in your allergen restrictions.`,
      422,
      'ALLERGEN_VIOLATION',
    );
  }
  return { item, restaurant };
}

export function viewCart(user: UserProfile): CartSummary {
  const rows = db
    .prepare(`
      SELECT
        c.menu_item_id, c.quantity, c.restaurant_id,
        m.name, m.category, m.diet, m.allergens_json, m.price, m.is_available, m.image_url,
        r.name AS restaurant_name, r.delivery_fee, r.is_open AS restaurant_open
      FROM cart_items c
      JOIN menu_items m ON m.id = c.menu_item_id
      JOIN restaurants r ON r.id = c.restaurant_id
      WHERE c.user_id = ?
      ORDER BY c.added_at ASC
    `)
    .all(user.id) as Array<Record<string, unknown>>;

  if (rows.length === 0) {
    const emptyTotals = calculateOrderTotals([], 0);
    return {
      restaurantId: null,
      restaurantName: null,
      restaurantOpen: true,
      items: [],
      ...emptyTotals,
    };
  }

  const first = rows[0];
  const baseDeliveryFee = Number(first.delivery_fee || 29);
  const items: CartItem[] = rows.map((row) => {
    const unitPrice = Number(row.price);
    const quantity = Number(row.quantity);
    return {
      menuItemId: String(row.menu_item_id),
      restaurantId: String(row.restaurant_id),
      restaurantName: String(row.restaurant_name),
      name: String(row.name),
      category: String(row.category),
      diet: normalizeDiet(row.diet) ?? 'veg',
      allergens: parseJsonArray<string>(row.allergens_json),
      unitPrice,
      quantity,
      lineTotal: Math.round((unitPrice * quantity + Number.EPSILON) * 100) / 100,
      isAvailable: Boolean(row.is_available),
      imageUrl: String(row.image_url),
    };
  });

  const totals = calculateOrderTotals(items, baseDeliveryFee);
  return {
    restaurantId: String(first.restaurant_id),
    restaurantName: String(first.restaurant_name),
    restaurantOpen: Boolean(first.restaurant_open),
    items,
    ...totals,
  };
}

export function addToCart(
  user: UserProfile,
  menuItemId: string,
  quantity: number,
): CartSummary {
  const qtyCheck = validateQuantity(quantity);
  if (!qtyCheck.valid) {
    throw new CommerceError(qtyCheck.error || 'Invalid quantity.', 400, 'INVALID_QUANTITY');
  }

  const { item, restaurant } = validateItemForUser(user, menuItemId);

  const existingCartRestaurant = db
    .prepare('SELECT restaurant_id FROM cart_items WHERE user_id = ? LIMIT 1')
    .get(user.id) as { restaurant_id: string } | undefined;

  if (existingCartRestaurant && existingCartRestaurant.restaurant_id !== restaurant.id) {
    throw new CommerceError(
      'Your cart currently contains items from another restaurant. Clear your cart first to switch restaurants.',
      409,
      'RESTAURANT_MISMATCH',
    );
  }

  const existing = db
    .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND menu_item_id = ?')
    .get(user.id, item.id) as { quantity: number } | undefined;

  const newQty = (existing ? Number(existing.quantity) : 0) + qtyCheck.value;
  const maxCheck = validateQuantity(newQty);
  if (!maxCheck.valid) {
    throw new CommerceError(maxCheck.error || 'Quantity limit exceeded.', 400, 'INVALID_QUANTITY');
  }

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND menu_item_id = ?').run(
      newQty,
      user.id,
      item.id,
    );
  } else {
    db.prepare(
      'INSERT INTO cart_items (user_id, menu_item_id, restaurant_id, quantity, added_at) VALUES (?, ?, ?, ?, ?)',
    ).run(user.id, item.id, restaurant.id, newQty, new Date().toISOString());
  }

  return viewCart(user);
}

export function updateCartItemQuantity(
  user: UserProfile,
  menuItemId: string,
  quantity: number,
): CartSummary {
  if (quantity === 0) {
    return removeCartItem(user, menuItemId);
  }
  const qtyCheck = validateQuantity(quantity);
  if (!qtyCheck.valid) {
    throw new CommerceError(qtyCheck.error || 'Invalid quantity.', 400, 'INVALID_QUANTITY');
  }
  validateItemForUser(user, menuItemId);
  const res = db
    .prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND menu_item_id = ?')
    .run(qtyCheck.value, user.id, menuItemId);
  if (Number(res.changes) === 0) {
    throw new CommerceError('Cart item not found.', 404, 'CART_ITEM_NOT_FOUND');
  }
  return viewCart(user);
}

export function removeCartItem(user: UserProfile, menuItemId: string): CartSummary {
  db.prepare('DELETE FROM cart_items WHERE user_id = ? AND menu_item_id = ?').run(
    user.id,
    menuItemId,
  );
  return viewCart(user);
}

export function clearCart(user: UserProfile): CartSummary {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(user.id);
  return viewCart(user);
}

export function previewOrder(
  user: UserProfile,
  options: { deliveryAddress?: string; notes?: string } = {},
): OrderPreview {
  const cart = viewCart(user);
  if (cart.items.length === 0 || !cart.restaurantId) {
    throw new CommerceError('Your cart is empty. Add items before previewing an order.', 400, 'EMPTY_CART');
  }

  const restaurant = getRestaurantById(cart.restaurantId);
  if (!restaurant || !restaurant.isOpen) {
    throw new CommerceError(
      'Cannot preview order because the restaurant is currently closed.',
      409,
      'RESTAURANT_CLOSED',
    );
  }

  // Re-verify dietary and allergen rules server-side on every preview
  for (const cartItem of cart.items) {
    validateItemForUser(user, cartItem.menuItemId);
  }

  const deliveryAddress =
    (options.deliveryAddress || '').trim() ||
    user.deliveryAddress ||
    `Central Street, ${user.city}`;
  const notes = sanitizeUntrustedText((options.notes || '').slice(0, 240));
  const confirmationId = `CNF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);

  db.prepare(`
    INSERT INTO order_previews (
      confirmation_id, user_id, restaurant_id, delivery_address, notes,
      items_snapshot_json, subtotal, tax_amount, delivery_fee, grand_total,
      requires_high_value, diet_verified, allergens_checked_json,
      used_at, expires_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
  `).run(
    confirmationId,
    user.id,
    restaurant.id,
    deliveryAddress,
    notes,
    JSON.stringify(cart.items),
    cart.subtotal,
    cart.taxAmount,
    cart.deliveryFee,
    cart.grandTotal,
    cart.requiresHighValueConfirmation ? 1 : 0,
    user.diet,
    JSON.stringify(user.allergens),
    expiresAt.toISOString(),
    now.toISOString(),
  );

  return {
    confirmationId,
    expiresAt: expiresAt.toISOString(),
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantCity: restaurant.city,
    deliveryAddress,
    notes,
    items: cart.items,
    subtotal: cart.subtotal,
    taxRate: cart.taxRate,
    taxAmount: cart.taxAmount,
    deliveryFee: cart.deliveryFee,
    freeDeliveryApplied: cart.freeDeliveryApplied,
    grandTotal: cart.grandTotal,
    requiresHighValueConfirmation: cart.requiresHighValueConfirmation,
    highValueThreshold: cart.highValueThreshold,
    dietVerified: user.diet,
    allergensChecked: user.allergens,
  };
}

export function placeOrder(
  user: UserProfile,
  input: {
    confirmationId?: string;
    confirmed?: boolean;
    confirmedHighValue?: boolean;
    idempotencyKey?: string;
  },
): OrderRecord {
  if (!input.confirmationId || typeof input.confirmationId !== 'string') {
    throw new CommerceError(
      'Explicit confirmation required: run preview_order first and pass the returned confirmationId.',
      400,
      'CONFIRMATION_REQUIRED',
    );
  }
  if (input.confirmed !== true) {
    throw new CommerceError(
      'Explicit user confirmation is required before placing an order (confirmed: true).',
      400,
      'EXPLICIT_CONFIRMATION_MISSING',
    );
  }

  const confirmationId = input.confirmationId.trim().toUpperCase();

  // Idempotency guard for duplicate requests
  if (input.idempotencyKey) {
    const existingByIdem = db
      .prepare('SELECT * FROM orders WHERE idempotency_key = ? AND user_id = ?')
      .get(input.idempotencyKey.trim(), user.id) as Record<string, unknown> | undefined;
    if (existingByIdem) {
      throw new CommerceError(
        `Duplicate order prevented. Order ${String(existingByIdem.order_number)} was already placed.`,
        409,
        'DUPLICATE_ORDER',
      );
    }
  }

  const previewRow = db
    .prepare('SELECT * FROM order_previews WHERE confirmation_id = ?')
    .get(confirmationId) as Record<string, unknown> | undefined;

  if (!previewRow) {
    throw new CommerceError('Invalid or unknown confirmation ID.', 404, 'INVALID_CONFIRMATION_ID');
  }
  if (String(previewRow.user_id) !== user.id) {
    throw new CommerceError(
      'Access denied: confirmation ID belongs to a different user.',
      403,
      'FORBIDDEN',
    );
  }
  if (previewRow.used_at) {
    throw new CommerceError(
      'Duplicate order prevented: this confirmation ID has already been used.',
      409,
      'DUPLICATE_ORDER',
    );
  }
  if (new Date(String(previewRow.expires_at)).getTime() < Date.now()) {
    throw new CommerceError(
      'Confirmation ID expired. Please run preview_order again.',
      409,
      'CONFIRMATION_EXPIRED',
    );
  }

  const requiresHighValue = Boolean(previewRow.requires_high_value);
  if (requiresHighValue && input.confirmedHighValue !== true) {
    throw new CommerceError(
      `High-value order safeguard: this order exceeds ₹2,000 (₹${Number(previewRow.grand_total).toFixed(2)}). Please explicitly confirm with confirmedHighValue: true.`,
      422,
      'HIGH_VALUE_CONFIRMATION_REQUIRED',
    );
  }

  const restaurant = getRestaurantById(String(previewRow.restaurant_id));
  if (!restaurant || !restaurant.isOpen) {
    throw new CommerceError(
      'Cannot place order: restaurant is currently closed.',
      409,
      'RESTAURANT_CLOSED',
    );
  }

  // Recompute prices purely from live database menu prices (never trusting client or stale snapshots)
  const snapshotItems: CartItem[] = JSON.parse(String(previewRow.items_snapshot_json || '[]'));
  if (snapshotItems.length === 0) {
    throw new CommerceError('Order preview has no items.', 400, 'EMPTY_CART');
  }

  const authoritativeItems: CartItem[] = snapshotItems.map((snap) => {
    const { item } = validateItemForUser(user, snap.menuItemId);
    const qtyCheck = validateQuantity(snap.quantity);
    if (!qtyCheck.valid) {
      throw new CommerceError(qtyCheck.error || 'Invalid quantity.', 400, 'INVALID_QUANTITY');
    }
    return {
      menuItemId: item.id,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      name: item.name,
      category: item.category,
      diet: item.diet,
      allergens: item.allergens,
      unitPrice: item.price,
      quantity: qtyCheck.value,
      lineTotal: Math.round((item.price * qtyCheck.value + Number.EPSILON) * 100) / 100,
      isAvailable: item.isAvailable,
      imageUrl: item.imageUrl,
    };
  });

  const totals = calculateOrderTotals(authoritativeItems, restaurant.deliveryFee);
  if (totals.requiresHighValueConfirmation && input.confirmedHighValue !== true) {
    throw new CommerceError(
      `High-value order safeguard: live total is ₹${totals.grandTotal.toFixed(2)} (above ₹2,000). Explicit high-value confirmation required.`,
      422,
      'HIGH_VALUE_CONFIRMATION_REQUIRED',
    );
  }

  const orderId = `ord-${crypto.randomUUID()}`;
  const orderNumber = `TG-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();
  const timeline: OrderTimelineEvent[] = [
    {
      status: 'confirmed',
      label: 'Order confirmed',
      detail: `Confirmed via Twiggy Genie with ID ${confirmationId}.`,
      timestamp: now,
    },
    {
      status: 'preparing',
      label: 'Kitchen notified',
      detail: `${restaurant.name} received your ticket and will begin prep shortly.`,
      timestamp: now,
    },
  ];

  db.prepare('BEGIN').run();
  try {
    db.prepare('UPDATE order_previews SET used_at = ? WHERE confirmation_id = ?').run(
      now,
      confirmationId,
    );
    db.prepare(`
      INSERT INTO orders (
        id, order_number, user_id, restaurant_id, restaurant_name, restaurant_city,
        confirmation_id, idempotency_key, status, delivery_address, notes,
        items_json, subtotal, tax_amount, delivery_fee, grand_total,
        high_value_confirmed, estimated_delivery_min, cancellation_reason,
        timeline_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)
    `).run(
      orderId,
      orderNumber,
      user.id,
      restaurant.id,
      restaurant.name,
      restaurant.city,
      confirmationId,
      input.idempotencyKey ? input.idempotencyKey.trim() : null,
      String(previewRow.delivery_address),
      String(previewRow.notes || ''),
      JSON.stringify(authoritativeItems),
      totals.subtotal,
      totals.taxAmount,
      totals.deliveryFee,
      totals.grandTotal,
      totals.requiresHighValueConfirmation ? 1 : 0,
      restaurant.deliveryTimeMin,
      JSON.stringify(timeline),
      now,
      now,
    );
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(user.id);
    db.prepare('COMMIT').run();
  } catch (err) {
    db.prepare('ROLLBACK').run();
    throw err;
  }

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<
    string,
    unknown
  >;
  return mapOrder(created);
}

export function listUserOrders(user: UserProfile): OrderRecord[] {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(user.id) as Array<Record<string, unknown>>;
  return rows.map(mapOrder);
}

export function trackOrder(user: UserProfile, orderIdOrNumber: string): OrderRecord {
  const key = (orderIdOrNumber || '').trim();
  const row = db
    .prepare('SELECT * FROM orders WHERE id = ? OR order_number = ?')
    .get(key, key) as Record<string, unknown> | undefined;
  if (!row) {
    throw new CommerceError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  if (String(row.user_id) !== user.id) {
    throw new CommerceError('Access denied: you cannot view another user’s order.', 403, 'FORBIDDEN');
  }
  return mapOrder(row);
}

export function cancelOrder(
  user: UserProfile,
  orderIdOrNumber: string,
  reason = 'Cancelled by customer',
): OrderRecord {
  const order = trackOrder(user, orderIdOrNumber);
  if (order.status === 'cancelled') {
    throw new CommerceError('This order is already cancelled.', 409, 'ALREADY_CANCELLED');
  }
  if (!canCancelOrder(order.status)) {
    throw new CommerceError(
      `Order ${order.orderNumber} cannot be cancelled because its status is ${order.status}.`,
      409,
      'CANNOT_CANCEL',
    );
  }

  const now = new Date().toISOString();
  const cleanReason = sanitizeUntrustedText(reason.slice(0, 180)) || 'Cancelled by customer';
  const timeline: OrderTimelineEvent[] = [
    ...order.timeline,
    {
      status: 'cancelled',
      label: 'Order cancelled',
      detail: cleanReason,
      timestamp: now,
    },
  ];

  db.prepare(`
    UPDATE orders
    SET status = 'cancelled', cancellation_reason = ?, timeline_json = ?, updated_at = ?
    WHERE id = ? AND user_id = ?
  `).run(cleanReason, JSON.stringify(timeline), now, order.id, user.id);

  return trackOrder(user, order.id);
}

export function advanceOrderStatus(user: UserProfile, orderId: string, nextStatus: OrderStatus): OrderRecord {
  const order = trackOrder(user, orderId);
  if (order.status === 'cancelled') {
    throw new CommerceError('Cannot advance a cancelled order.', 409, 'ORDER_CANCELLED');
  }
  const labels: Record<OrderStatus, string> = {
    confirmed: 'Order confirmed',
    preparing: 'Preparing your food',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  const now = new Date().toISOString();
  const timeline: OrderTimelineEvent[] = [
    ...order.timeline,
    {
      status: nextStatus,
      label: labels[nextStatus],
      detail: `Synthetic status progression updated to ${labels[nextStatus]}.`,
      timestamp: now,
    },
  ];
  db.prepare('UPDATE orders SET status = ?, timeline_json = ?, updated_at = ? WHERE id = ? AND user_id = ?').run(
    nextStatus,
    JSON.stringify(timeline),
    now,
    order.id,
    user.id,
  );
  return trackOrder(user, order.id);
}

export function logMcpActivity(entry: {
  userId: string;
  toolName: string;
  source: 'mcp_http' | 'genie_ai' | 'eval_suite';
  argsSummary: string;
  status: 'ok' | 'error' | 'blocked';
  latencyMs: number;
  errorMessage?: string | null;
}): void {
  db.prepare(`
    INSERT INTO mcp_tool_logs (
      id, user_id, tool_name, source, args_summary, status, latency_ms, error_message, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `log-${crypto.randomUUID()}`,
    entry.userId,
    entry.toolName,
    entry.source,
    entry.argsSummary.slice(0, 320),
    entry.status,
    Math.max(0, Math.round(entry.latencyMs)),
    entry.errorMessage ? entry.errorMessage.slice(0, 260) : null,
    new Date().toISOString(),
  );
}

export function getMcpActivityForUser(userId: string, limit = 50): McpToolLogEntry[] {
  const rows = db
    .prepare('SELECT * FROM mcp_tool_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
    .all(userId, Math.min(200, Math.max(1, limit))) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    userId: String(row.user_id),
    toolName: String(row.tool_name),
    source: row.source as 'mcp_http' | 'genie_ai' | 'eval_suite',
    argsSummary: String(row.args_summary),
    status: row.status as 'ok' | 'error' | 'blocked',
    latencyMs: Number(row.latency_ms),
    errorMessage: row.error_message ? String(row.error_message) : null,
    createdAt: String(row.created_at),
  }));
}
