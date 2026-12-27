import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db, hashPassword, verifyPassword } from './db';
import type { DietType, UserProfile } from '../shared/types';
import { normalizeAllergen, normalizeDiet } from '../shared/rules';

const SESSION_TTL_HOURS = 48;

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
  sessionToken?: string;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function mapUserRow(row: Record<string, unknown>): UserProfile {
  let allergens: string[] = [];
  try {
    const parsed = JSON.parse(String(row.allergens_json || '[]'));
    if (Array.isArray(parsed)) allergens = parsed.map((x) => normalizeAllergen(String(x)));
  } catch {
    allergens = [];
  }
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    diet: normalizeDiet(row.diet) ?? 'veg',
    allergens,
    city: String(row.city || 'Coimbatore'),
    deliveryAddress: String(row.delivery_address || ''),
    budget: Number(row.budget || 500),
    createdAt: String(row.created_at),
    isEvalUser: Boolean(row.is_eval_user),
  };
}

export function getUserById(userId: string): UserProfile | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown> | undefined;
  return row ? mapUserRow(row) : null;
}

export function createSession(userId: string): string {
  const rawToken = `tg_${crypto.randomBytes(32).toString('base64url')}`;
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(tokenHash, userId, expiresAt.toISOString(), now.toISOString());
  return rawToken;
}

export function resolveSessionToken(token: string | null | undefined): UserProfile | null {
  if (!token || typeof token !== 'string' || token.trim().length < 10) return null;
  const tokenHash = hashToken(token.trim());
  const row = db
    .prepare(`
      SELECT u.*, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as Record<string, unknown> | undefined;

  if (!row) return null;
  const expiresAt = new Date(String(row.expires_at)).getTime();
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return mapUserRow(row);
}

export function revokeSessionToken(token: string): void {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.toLowerCase().startsWith('bearer ')) {
    const val = header.slice(7).trim();
    return val || null;
  }
  return null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in and include a Bearer token.' });
    return;
  }
  const user = resolveSessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session token is invalid or expired.' });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

export function registerUser(input: {
  name: string;
  email: string;
  password: string;
  diet?: DietType;
  allergens?: string[];
  city?: string;
  deliveryAddress?: string;
  budget?: number;
}): { user: UserProfile; token: string } {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!name || name.length < 2) throw new Error('Please enter your full name.');
  if (!email || !email.includes('@')) throw new Error('Please enter a valid email address.');
  if (!input.password || input.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) throw new Error('An account with this email already exists.');

  const diet = normalizeDiet(input.diet) ?? 'veg';
  const allergens = Array.isArray(input.allergens)
    ? [...new Set(input.allergens.map((a) => normalizeAllergen(String(a))).filter(Boolean))]
    : [];
  const city = (input.city || 'Coimbatore').trim() || 'Coimbatore';
  const deliveryAddress =
    (input.deliveryAddress || '').trim() || `12 Main Avenue, ${city}`;
  const budget = Math.max(100, Math.min(25000, Math.round(Number(input.budget) || 500)));

  const id = `user-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, diet, allergens_json, city, delivery_address, budget, is_eval_user, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    id,
    name,
    email,
    hashPassword(input.password),
    diet,
    JSON.stringify(allergens),
    city,
    deliveryAddress,
    budget,
    now,
  );

  const user = getUserById(id)!;
  const token = createSession(id);
  return { user, token };
}

export function loginUser(email: string, password: string): { user: UserProfile; token: string } {
  const normalized = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(normalized) as Record<string, unknown> | undefined;
  if (!row || !verifyPassword(password, String(row.password_hash))) {
    throw new Error('Invalid email or password.');
  }
  const user = mapUserRow(row);
  const token = createSession(user.id);
  return { user, token };
}

export function updateUserPreferences(
  userId: string,
  updates: {
    name?: string;
    diet?: DietType;
    allergens?: string[];
    city?: string;
    deliveryAddress?: string;
    budget?: number;
  },
): UserProfile {
  const current = getUserById(userId);
  if (!current) throw new Error('User not found.');

  const name = typeof updates.name === 'string' && updates.name.trim().length >= 2
    ? updates.name.trim()
    : current.name;
  const diet = updates.diet ? normalizeDiet(updates.diet) ?? current.diet : current.diet;
  const allergens = Array.isArray(updates.allergens)
    ? [...new Set(updates.allergens.map((a) => normalizeAllergen(String(a))).filter(Boolean))]
    : current.allergens;
  const city = typeof updates.city === 'string' && updates.city.trim()
    ? updates.city.trim()
    : current.city;
  const deliveryAddress = typeof updates.deliveryAddress === 'string' && updates.deliveryAddress.trim()
    ? updates.deliveryAddress.trim()
    : current.deliveryAddress;
  const budget = typeof updates.budget === 'number' && Number.isFinite(updates.budget)
    ? Math.max(100, Math.min(25000, Math.round(updates.budget)))
    : current.budget;

  db.prepare(`
    UPDATE users
    SET name = ?, diet = ?, allergens_json = ?, city = ?, delivery_address = ?, budget = ?
    WHERE id = ?
  `).run(name, diet, JSON.stringify(allergens), city, deliveryAddress, budget, userId);

  return getUserById(userId)!;
}

export function createEvalUserAndToken(input: {
  diet: DietType;
  allergens: string[];
  city: string;
  budget: number;
  name?: string;
}): { user: UserProfile; token: string } {
  const id = `eval-${crypto.randomUUID()}`;
  const email = `${id}@eval.twiggygenie.local`;
  const randomSecret = crypto.randomBytes(24).toString('base64url');
  const city = (input.city || 'Coimbatore').trim() || 'Coimbatore';
  const allergens = [...new Set(input.allergens.map((a) => normalizeAllergen(String(a))).filter(Boolean))];
  const budget = Math.max(100, Math.min(25000, Math.round(Number(input.budget) || 500)));

  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, diet, allergens_json, city, delivery_address, budget, is_eval_user, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    id,
    input.name || `Eval Profile (${input.diet})`,
    email,
    hashPassword(randomSecret),
    input.diet,
    JSON.stringify(allergens),
    city,
    `Evaluation Test Address, ${city}`,
    budget,
    new Date().toISOString(),
  );

  const user = getUserById(id)!;
  const token = createSession(id);
  return { user, token };
}
