# Architecture — Twiggy Genie

Twiggy Genie runs as a unified full-stack Node.js application serving the React SPA, REST API, genuine MCP Streamable HTTP server, and SQLite database on port 3000.

## System Diagram

```mermaid
flowchart TB
  User[Browser / External AI Assistant]
  UI[React + Vite SPA<br/>14 Pages]
  Express[Express Server :3000]
  Auth[Bearer Auth Middleware<br/>scrypt + SHA-256 Sessions]
  REST[/api/* REST Routes]
  MCP[/mcp Streamable HTTP<br/>Official MCP SDK Server]
  Genie[Genie AI Orchestrator<br/>@google/genai Interactions API]
  MCPClient[Official MCP Client<br/>StreamableHTTPClientTransport]
  Commerce[Server-Authoritative Commerce Engine<br/>shared/rules.ts + server/commerce.ts]
  SQLite[(SQLite Database<br/>node:sqlite WAL Mode)]
  Gemini[(Gemini API<br/>gemini-helium)]

  User --> UI
  User -->|External MCP Client| MCP
  UI --> Express
  Express --> REST
  Express --> MCP
  REST --> Auth
  MCP --> Auth
  REST --> Genie
  Genie --> Gemini
  Genie --> MCPClient
  MCPClient -->|POST /mcp| MCP
  REST --> Commerce
  MCP --> Commerce
  Commerce --> SQLite
```

## Security & Trust Boundaries

1. **Authentication & Sessions**: Passwords are hashed using `crypto.scryptSync` with per-user 16-byte random salts and verified with `crypto.timingSafeEqual`. Session tokens are cryptographically random (`crypto.randomBytes(32)`) and stored only as SHA-256 hashes in SQLite. Browser sessions keep the Bearer token solely in React memory.
2. **User Context Isolation**: Every MCP tool and REST mutation derives the acting user exclusively from the verified `Authorization: Bearer <token>` header. Any `userId` passed inside tool arguments is ignored and stripped by Zod validation.
3. **Server-Authoritative Pricing & Confirmation**: Client-supplied prices are never accepted. `place_order` always re-queries live SQLite dish prices, requires a valid unexpired `CNF-*` confirmation ID belonging to the caller, enforces `confirmed: true`, enforces `confirmedHighValue: true` above ₹2,000, and executes atomically inside a SQLite transaction.
4. **Prompt Injection Defense**: Restaurant descriptions, menu text, and notes pass through `sanitizeUntrustedText()` before entering API/MCP responses or AI prompts, and Genie wraps tool outputs with explicit untrusted-data boundaries.
5. **Key Handling**: `GEMINI_API_KEY` stays strictly server-side in `process.env` and is never shipped to the browser bundle.

## AI Integration & Fallback Honesty

- When `GEMINI_API_KEY` is configured on the server, `server/genie.ts` calls `ai.interactions.create` with `model: "gemini-helium"` and dynamically maps tool schemas discovered from `listTools()` on `/mcp`.
- If `GEMINI_API_KEY` is unset or an upstream request fails, Genie transparently reports **Deterministic Demo Mode** while still invoking the exact same real MCP Streamable HTTP tools on `/mcp`.
