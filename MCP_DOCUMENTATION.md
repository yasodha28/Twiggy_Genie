# MCP Documentation — Twiggy Genie

Twiggy Genie implements a genuine **Model Context Protocol (MCP)** server using the official `@modelcontextprotocol/sdk` (`McpServer` + `StreamableHTTPServerTransport`).

- **Endpoint**: `POST /mcp`
- **Transport**: Streamable HTTP (stateless JSON-RPC per request)
- **Authentication**: `Authorization: Bearer <token>` (verified against hashed sessions in SQLite; anonymous requests receive `401`)
- **Optional Source Header**: `x-twiggy-source: mcp_http | genie_ai | eval_suite`

## Exact 8 Exposed Tools

| # | Tool Name | Purpose | Key Input Fields |
| --- | --- | --- | --- |
| 1 | `search_restaurants` | Discover kitchens filtered by city, cuisine, budget, rating, ETA, open status, and user diet | `query?`, `city?`, `cuisine?`, `maxBudget?`, `minRating?`, `maxDeliveryMin?`, `openOnly?` |
| 2 | `get_menu` | Retrieve restaurant menu filtered by authenticated user's diet & declared allergens | `restaurantId`, `search?`, `category?` |
| 3 | `add_to_cart` | Add item with live server pricing, diet/allergen checks, and closed-restaurant guards | `menuItemId`, `quantity` (1–20 int) |
| 4 | `view_cart` | Return itemized cart, subtotal, 5% GST, delivery fee (free >= ₹499), and grand total | *(none)* |
| 5 | `preview_order` | Snapshot cart, verify rules, and issue unique 15-min `CNF-*` confirmation ID | `deliveryAddress?`, `notes?` |
| 6 | `place_order` | Place order atomically; enforces `confirmed: true`, duplicate guard, and >₹2,000 dual confirmation | `confirmationId`, `confirmed`, `confirmedHighValue?`, `idempotencyKey?` |
| 7 | `track_order` | Fetch live order status, items, ETA, and timeline (owner only) | `orderId` |
| 8 | `cancel_order` | Cancel eligible (`confirmed` / `preparing`) order belonging to caller | `orderId`, `reason?` |

## Authentication Flow for External MCP Clients

1. Call `POST /api/eval/token` (or `/api/auth/login`) to obtain a Bearer token.
2. Point any MCP Streamable HTTP client at `http://localhost:3000/mcp` with header `Authorization: Bearer <token>`.
3. Call `tools/list` to discover the exact 8 typed tools.
4. Invoke `tools/call` — the server binds tool execution solely to the authenticated user from the Bearer token and never trusts `userId` passed inside tool arguments.

```ts
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const client = new Client({ name: 'external-assistant', version: '1.0.0' });
await client.connect(
  new StreamableHTTPClientTransport(new URL('http://localhost:3000/mcp'), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  }),
);
const { tools } = await client.listTools();
```
