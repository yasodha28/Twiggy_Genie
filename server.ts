import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { db, initializeDatabase } from './server/db';
import {
  createEvalUserAndToken,
  extractBearerToken,
  loginUser,
  registerUser,
  requireAuth,
  resolveSessionToken,
  revokeSessionToken,
  updateUserPreferences,
  type AuthenticatedRequest,
} from './server/auth';
import {
  addToCart,
  advanceOrderStatus,
  browseAllMenuItems,
  cancelOrder,
  clearCart,
  CommerceError,
  getMcpActivityForUser,
  getMenu,
  getRestaurantById,
  listUserOrders,
  placeOrder,
  previewOrder,
  removeCartItem,
  searchRestaurants,
  trackOrder,
  updateCartItemQuantity,
  viewCart,
} from './server/commerce';
import { discoverMcpToolsViaHttp, EXACT_MCP_TOOLS, handleMcpHttpRequest } from './server/mcp';
import { clearGenieHistory, getGenieHistory, getGenieStatus, runGenieTurn } from './server/genie';
import { runEvaluationSuite } from './server/evalSuite';
import { INDIAN_CITIES, normalizeDiet } from './shared/rules';
import type { OrderStatus } from './shared/types';

initializeDatabase();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Safe basic response headers compatible with AI Studio iframe embedding
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const PORT = Number(process.env.PORT || 3000);
function getInternalBaseUrl(): string {
  return `http://127.0.0.1:${PORT}`;
}

function sendError(res: express.Response, err: unknown) {
  if (err instanceof CommerceError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  const msg = err instanceof Error ? err.message : 'Unexpected server error.';
  res.status(400).json({ error: msg });
}

// ---------- Health & Metadata ----------
app.get('/api/health', (_req, res) => {
  const restCount = (db.prepare('SELECT COUNT(*) AS cnt FROM restaurants').get() as { cnt: number }).cnt;
  const itemCount = (db.prepare('SELECT COUNT(*) AS cnt FROM menu_items').get() as { cnt: number }).cnt;
  const userCount = (db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number }).cnt;
  const orderCount = (db.prepare('SELECT COUNT(*) AS cnt FROM orders').get() as { cnt: number }).cnt;
  res.json({
    status: 'ok',
    service: 'Twiggy Genie',
    database: 'sqlite',
    mcpEndpoint: '/mcp',
    mcpTransport: 'Streamable HTTP',
    mcpTools: EXACT_MCP_TOOLS,
    restaurants: restCount,
    menuItems: itemCount,
    users: userCount,
    orders: orderCount,
    genie: getGenieStatus(),
    dataNotice: 'Synthetic demonstration data.',
  });
});

// ---------- Evaluation Token (Required API) ----------
app.post('/api/eval/token', (req, res) => {
  try {
    const body = req.body || {};
    const diet = normalizeDiet(body.diet);
    if (!diet) {
      res.status(400).json({
        error: 'Invalid diet. Supported values: veg, jain, eggetarian, nonveg.',
      });
      return;
    }
    const allergens = Array.isArray(body.allergens)
      ? body.allergens.map((x: unknown) => String(x))
      : [];
    const city = typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Coimbatore';
    const budget = Number(body.budget) > 0 ? Number(body.budget) : 500;
    const { user, token } = createEvalUserAndToken({
      diet,
      allergens,
      city,
      budget,
      name: typeof body.name === 'string' ? body.name : undefined,
    });
    res.status(200).json({ token, user });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------- Authentication & Profile ----------
app.post('/api/auth/register', (req, res) => {
  try {
    const result = registerUser({
      name: String(req.body?.name || ''),
      email: String(req.body?.email || ''),
      password: String(req.body?.password || ''),
      diet: normalizeDiet(req.body?.diet) ?? 'veg',
      allergens: Array.isArray(req.body?.allergens) ? req.body.allergens.map(String) : [],
      city: req.body?.city ? String(req.body.city) : 'Coimbatore',
      deliveryAddress: req.body?.deliveryAddress ? String(req.body.deliveryAddress) : '',
      budget: req.body?.budget ? Number(req.body.budget) : 500,
    });
    res.status(201).json(result);
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const result = loginUser(String(req.body?.email || ''), String(req.body?.password || ''));
    res.status(200).json(result);
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.sessionToken) revokeSessionToken(req.sessionToken);
  res.json({ ok: true });
});

app.get('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const updated = updateUserPreferences(req.user!.id, {
      name: req.body?.name,
      diet: req.body?.diet ? normalizeDiet(req.body.diet) ?? undefined : undefined,
      allergens: Array.isArray(req.body?.allergens) ? req.body.allergens.map(String) : undefined,
      city: req.body?.city,
      deliveryAddress: req.body?.deliveryAddress,
      budget: req.body?.budget !== undefined ? Number(req.body.budget) : undefined,
    });
    res.json({ user: updated });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------- Public / Context-Aware Discovery & Menus ----------
function getOptionalUser(req: express.Request) {
  const token = extractBearerToken(req);
  return token ? resolveSessionToken(token) : null;
}

app.get('/api/restaurants', (req, res) => {
  try {
    const user = getOptionalUser(req);
    const applyProfileDiet = req.query.respectProfile === 'true';
    const explicitDiet = req.query.diet ? normalizeDiet(req.query.diet) ?? undefined : undefined;
    const restaurants = searchRestaurants(applyProfileDiet ? user : null, {
      query: req.query.q ? String(req.query.q) : undefined,
      city: req.query.city ? String(req.query.city) : undefined,
      cuisine: req.query.cuisine ? String(req.query.cuisine) : undefined,
      diet: explicitDiet,
      maxBudget: req.query.maxBudget ? Number(req.query.maxBudget) : undefined,
      minRating: req.query.minRating ? Number(req.query.minRating) : undefined,
      maxDeliveryMin: req.query.maxDeliveryMin ? Number(req.query.maxDeliveryMin) : undefined,
      openOnly: req.query.openOnly === 'true',
    });
    res.json({
      restaurants,
      cities: INDIAN_CITIES,
      dataNotice: 'Synthetic demonstration data.',
    });
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/restaurants/:id', (req, res) => {
  const restaurant = getRestaurantById(String(req.params.id));
  if (!restaurant) {
    res.status(404).json({ error: 'Restaurant not found.' });
    return;
  }
  res.json({ restaurant, dataNotice: 'Synthetic demonstration data.' });
});

app.get('/api/restaurants/:id/menu', (req, res) => {
  try {
    const user = getOptionalUser(req);
    const includeRestricted = req.query.includeRestricted === 'true';
    const result = getMenu(user, String(req.params.id), {
      includeRestricted,
      search: req.query.q ? String(req.query.q) : undefined,
      category: req.query.category ? String(req.query.category) : undefined,
    });
    res.json(result);
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/menu', (req, res) => {
  try {
    const user = getOptionalUser(req);
    const explicitDiet = req.query.diet ? normalizeDiet(req.query.diet) ?? undefined : undefined;
    const items = browseAllMenuItems(user, {
      query: req.query.q ? String(req.query.q) : undefined,
      city: req.query.city ? String(req.query.city) : undefined,
      category: req.query.category ? String(req.query.category) : undefined,
      diet: explicitDiet,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      respectUserProfile: req.query.respectProfile === 'true',
    });
    res.json({ items, count: items.length, dataNotice: 'Synthetic demonstration data.' });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------- Cart (Authenticated) ----------
app.get('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ cart: viewCart(req.user!) });
});

app.post('/api/cart/items', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const cart = addToCart(
      req.user!,
      String(req.body?.menuItemId || ''),
      Number(req.body?.quantity),
    );
    res.json({ cart });
  } catch (err) {
    sendError(res, err);
  }
});

app.patch('/api/cart/items/:menuItemId', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const cart = updateCartItemQuantity(
      req.user!,
      String(req.params.menuItemId),
      Number(req.body?.quantity),
    );
    res.json({ cart });
  } catch (err) {
    sendError(res, err);
  }
});

app.delete('/api/cart/items/:menuItemId', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const cart = removeCartItem(req.user!, String(req.params.menuItemId));
    res.json({ cart });
  } catch (err) {
    sendError(res, err);
  }
});

app.delete('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ cart: clearCart(req.user!) });
});

// ---------- Orders (Authenticated) ----------
app.post('/api/orders/preview', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const preview = previewOrder(req.user!, {
      deliveryAddress: req.body?.deliveryAddress ? String(req.body.deliveryAddress) : undefined,
      notes: req.body?.notes ? String(req.body.notes) : undefined,
    });
    res.json({ preview });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const order = placeOrder(req.user!, {
      confirmationId: req.body?.confirmationId ? String(req.body.confirmationId) : undefined,
      confirmed: req.body?.confirmed === true,
      confirmedHighValue: req.body?.confirmedHighValue === true,
      idempotencyKey: req.body?.idempotencyKey ? String(req.body.idempotencyKey) : undefined,
    });
    res.status(201).json({ order });
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ orders: listUserOrders(req.user!) });
});

app.get('/api/orders/:orderId', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    res.json({ order: trackOrder(req.user!, String(req.params.orderId)) });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/orders/:orderId/cancel', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const order = cancelOrder(
      req.user!,
      String(req.params.orderId),
      req.body?.reason ? String(req.body.reason) : 'Cancelled by customer',
    );
    res.json({ order });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/orders/:orderId/advance', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const allowed: OrderStatus[] = ['preparing', 'out_for_delivery', 'delivered'];
    const nextStatus = String(req.body?.status || '') as OrderStatus;
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid progression status.' });
      return;
    }
    const order = advanceOrderStatus(req.user!, String(req.params.orderId), nextStatus);
    res.json({ order });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------- Real MCP Streamable HTTP Server ----------
app.all('/mcp', async (req, res) => {
  await handleMcpHttpRequest(req, res);
});

// ---------- MCP Status & Live Discovery ----------
app.get('/api/mcp/status', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const tools = await discoverMcpToolsViaHttp(getInternalBaseUrl(), req.sessionToken!);
    const logs = getMcpActivityForUser(req.user!.id, 60);
    res.json({
      connected: true,
      transport: 'Streamable HTTP',
      endpoint: '/mcp',
      serverName: 'twiggy-genie-mcp',
      protocolVersion: '2025-03-26',
      toolCount: tools.length,
      tools,
      activity: logs,
      genie: getGenieStatus(),
    });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------- Genie AI Assistant ----------
app.get('/api/genie/history', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    messages: getGenieHistory(req.user!.id, 50),
    status: getGenieStatus(),
  });
});

app.delete('/api/genie/history', requireAuth, (req: AuthenticatedRequest, res) => {
  clearGenieHistory(req.user!.id);
  res.json({ ok: true });
});

app.post('/api/genie/chat', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      res.status(400).json({ error: 'Please enter a message for Genie.' });
      return;
    }
    const result = await runGenieTurn(req.user!, message, getInternalBaseUrl(), req.sessionToken!);
    res.json({
      ...result,
      status: getGenieStatus(),
    });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------- Automated Evaluation Suite ----------
app.post('/api/eval/run', async (_req, res) => {
  try {
    const report = await runEvaluationSuite(getInternalBaseUrl());
    res.json(report);
  } catch (err) {
    sendError(res, err);
  }
});

// ---------- Vite / Static SPA Serving ----------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve('dist/index.html'));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Twiggy Genie listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Twiggy Genie server:', err);
  process.exit(1);
});
