# API Documentation — Twiggy Genie

Base URL: `http://localhost:3000`

Protected routes require `Authorization: Bearer <token>`.

## Health & Evaluation

### `GET /api/health`
Returns server status, database counts, MCP endpoint metadata, and Genie mode (`gemini_live` or `deterministic_demo`).

### `POST /api/eval/token`
Mints an authenticated Bearer token associated with an isolated evaluation user profile.

Request:
```json
{
  "diet": "veg",
  "allergens": [],
  "city": "Coimbatore",
  "budget": 500
}
```
Supported `diet` values: `veg`, `jain`, `eggetarian`, `nonveg`.

Response (`200 OK`):
```json
{
  "token": "tg_...",
  "user": { "id": "eval-...", "diet": "veg", "allergens": [], "city": "Coimbatore", "budget": 500 }
}
```

### `POST /api/eval/run`
Executes all 28 automated end-to-end evaluation scenarios and returns real pass/fail metrics and timings.

## Authentication & Profile

- `POST /api/auth/register` — Create a new user account with dietary/allergen profile (`name`, `email`, `password`, `diet`, `allergens`, `city`, `deliveryAddress`, `budget`).
- `POST /api/auth/login` — Authenticate with `email` and `password`.
- `POST /api/auth/logout` — Revoke current Bearer session token (auth required).
- `GET /api/profile` — Fetch authenticated user's profile (auth required).
- `PATCH /api/profile` — Update dietary preference, allergens, city, address, or budget (auth required).

## Discovery & Menus

- `GET /api/restaurants` — Query params: `q`, `city`, `cuisine`, `diet`, `maxBudget`, `minRating`, `maxDeliveryMin`, `openOnly`, `respectProfile`.
- `GET /api/restaurants/:id` — Fetch single restaurant details.
- `GET /api/restaurants/:id/menu` — Fetch restaurant menu filtered automatically for authenticated user's diet & allergens unless `includeRestricted=true`.
- `GET /api/menu` — Browse all 240+ dishes across kitchens (`q`, `city`, `category`, `diet`, `maxPrice`, `respectProfile`).

## Cart (Auth Required)

- `GET /api/cart` — View cart with server-calculated subtotal, 5% GST, delivery fee, and grand total.
- `POST /api/cart/items` — Add `{ menuItemId, quantity }`. Enforces diet, allergen, closed restaurant, and single-restaurant cart rules.
- `PATCH /api/cart/items/:menuItemId` — Update `{ quantity }` (`0` removes item).
- `DELETE /api/cart/items/:menuItemId` — Remove item from cart.
- `DELETE /api/cart` — Clear cart.

## Orders (Auth Required)

- `POST /api/orders/preview` — Generate an order preview snapshot and unique `CNF-XXXXXXXX` confirmation ID (expires in 15 min).
- `POST /api/orders` — Place order with `{ confirmationId, confirmed: true, confirmedHighValue?: boolean, idempotencyKey?: string }`. Orders above ₹2,000 require `confirmedHighValue: true`.
- `GET /api/orders` — List authenticated user's orders.
- `GET /api/orders/:orderId` — Track order by ID or `TG-xxxxxx` order number (owner only).
- `POST /api/orders/:orderId/cancel` — Cancel eligible (`confirmed` or `preparing`) order with optional `{ reason }`.
- `POST /api/orders/:orderId/advance` — Advance demo order status (`preparing`, `out_for_delivery`, `delivered`).

## Genie & MCP

- `GET /api/mcp/status` — Runs real MCP `listTools()` discovery over `/mcp` and returns tool schemas plus personal invocation logs.
- `GET /api/genie/history` — Load user's Genie conversation history.
- `DELETE /api/genie/history` — Clear conversation history.
- `POST /api/genie/chat` — Send `{ message }` to Genie AI; executes real MCP tools over Streamable HTTP.
