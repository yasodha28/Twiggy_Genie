# Twiggy Genie

**Order Food from Any AI Assistant Using MCP.**

## Competition Project Description (Under 600 Characters)

Twiggy Genie is an AI-powered food-ordering platform built on a genuine Model Context Protocol (MCP) Streamable HTTP server exposing eight typed, authenticated commerce tools.
Users and AI assistants discover 24 synthetic Indian kitchens, enforce dietary and allergen rules server-side, calculate GST-inclusive carts, preview orders with unique confirmation IDs, and track or cancel deliveries safely.
Powered by React, Express, SQLite, `@modelcontextprotocol/sdk`, and Gemini, Twiggy Genie includes a 28-scenario automated evaluation suite for verifiable safety.

---

## Synthetic Data Disclosure

All restaurants, dishes, prices, ratings, prep times, delivery estimates, and order status progressions are **synthetic demonstration data** automatically seeded into SQLite on startup. Twiggy Genie is not affiliated with any live food delivery marketplace and does not claim to use an official competition dataset.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template (optional; set `GEMINI_API_KEY` for live Gemini AI calls):
   ```bash
   cp .env.example .env
   ```
3. Run unit tests:
   ```bash
   npm test
   ```
4. Start the full-stack server (Express API + MCP `/mcp` + Vite React app on port 3000):
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

### Demo Accounts

| Name | Email | Password | Profile |
| --- | --- | --- | --- |
| Priya Sundaram | `demo@twiggygenie.local` | `TwiggyDemo#2026` | Vegetarian · Coimbatore · ₹500 |
| Aarav Mehta | `jain.demo@twiggygenie.local` | `TwiggyJain#2026` | Jain · Peanut allergy · Coimbatore |

You can also register a new account or mint isolated evaluation tokens via `POST /api/eval/token`.

## Key Features

- **14 Complete Pages**: Landing, Auth, Dashboard, Restaurant Discovery, Restaurant Details, Food Menu Browser, Cart, Order Preview, Confirmation, Tracking, Order History, Profile & Preferences, Genie AI Assistant, and MCP Status & Evaluation Suite.
- **Genuine MCP Server (`/mcp`)**: Built with `@modelcontextprotocol/sdk` and `StreamableHTTPServerTransport`, exposing exactly `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, and `cancel_order`.
- **Genie AI Assistant**: Server-side `@google/genai` Interactions API (`gemini-helium`) connected via a real MCP `StreamableHTTPClientTransport` client. Automatically discloses when running in deterministic demo mode if `GEMINI_API_KEY` is unavailable while still executing real MCP tool calls.
- **Server-Enforced Safety**: Strict dietary compatibility (`jain` ⊂ `veg` ⊂ `eggetarian` ⊂ `nonveg`), allergen blocking, closed-restaurant blocking, single-restaurant cart guard, server-authoritative pricing, duplicate order prevention, explicit confirmation IDs (`CNF-*`), dual confirmation above ₹2,000, cross-user isolation, and prompt-injection sanitization.

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [MCP_DOCUMENTATION.md](./MCP_DOCUMENTATION.md)
- [TESTING.md](./TESTING.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
