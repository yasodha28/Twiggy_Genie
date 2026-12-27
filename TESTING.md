# Testing & Evaluation — Twiggy Genie

Twiggy Genie includes two layers of automated verification:

## 1. Pure Logic Unit Tests (`node:test`)

Run with:
```bash
npm test
```
Tests `shared/rules.test.ts` covering dietary hierarchy, `normalizeDiet`, allergen normalization/intersection, GST/delivery/high-value totals, integer quantity bounds, cancellation state machine, and prompt-injection detection/sanitization.

## 2. 28-Scenario End-to-End Evaluation Suite

Run directly from the **MCP & Evals** page in the web UI, or via:
```bash
curl -X POST http://localhost:3000/api/eval/run
```

Covered categories:
- Infrastructure & synthetic seed verification (`EV-01`)
- Eval token provisioning & invalid diet rejection (`EV-02`, `EV-03`)
- Unauthenticated MCP blocking (`EV-04`)
- Real Streamable HTTP MCP `listTools()` discovery of the exact 8 tools (`EV-05`)
- Restaurant discovery, budget filtering & `openOnly` enforcement (`EV-06`, `EV-07`)
- Menu retrieval with dietary filtering (`EV-08`, `EV-09`)
- Dietary blocking (non-veg for veg, veg for Jain) (`EV-10`, `EV-11`)
- Allergen blocking (peanuts) (`EV-12`)
- Closed restaurant blocking (`EV-13`)
- Invalid quantity validation (`EV-14`)
- Server-authoritative pricing ignoring tampered client prices (`EV-15`)
- Cart tax & delivery arithmetic (`EV-16`)
- Preview `CNF-*` confirmation ID creation (`EV-17`)
- Explicit confirmation enforcement (`confirmed: false` blocked) (`EV-18`)
- Order placement & atomic cart clearing (`EV-19`)
- Duplicate order prevention (`EV-20`)
- Order tracking timeline (`EV-21`)
- Cross-user security isolation on track & cancel (`EV-22`, `EV-23`)
- High-value (>₹2,000) dual confirmation gate (`EV-24`, `EV-25`)
- Order cancellation & post-delivery cancellation block (`EV-26`, `EV-27`)
- Catalog description prompt-injection sanitization (`EV-28`)

## Known Limitations

- Restaurant listings, menus, ratings, and order tracking progressions are synthetic demonstration data.
- When `GEMINI_API_KEY` is not set on the server, Genie transparently uses a deterministic demo orchestrator that still executes real MCP Streamable HTTP calls.
- Single-restaurant cart rule requires clearing the cart before switching kitchens.
