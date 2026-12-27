# Deployment — Twiggy Genie

## Production Build & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the React frontend into `dist/`:
   ```bash
   npm run build
   ```
3. Start the production Express + MCP server:
   ```bash
   NODE_ENV=production npm start
   ```
   The server automatically serves static files from `dist/`, falls back to `dist/index.html` for SPA routes, exposes `/api/*` REST endpoints, and mounts the Streamable HTTP MCP server at `/mcp`.

## Environment Variables

See `.env.example`:
- `GEMINI_API_KEY`: Server-side Gemini API key (configured via Secrets in hosting environments; never exposed to the browser).
- `APP_URL`: Public hosted URL.
- `PORT`: HTTP listener port (default `3000`).
- `DATABASE_PATH`: Path to the SQLite database file (default `./data/twiggy-genie.sqlite`; mount a persistent volume in container deployments if you wish orders to survive redeploys).
- `GENIE_MODEL`: Optional Gemini model override (default `gemini-helium`).

## Security Checklist Before Public Launch

- Ensure `GEMINI_API_KEY` is configured only in server secrets.
- Serve traffic over HTTPS so Bearer tokens remain encrypted in transit.
- Configure persistent storage for `DATABASE_PATH` if durable user/order history is required across container restarts.
- Review CORS policies before allowing third-party browser origins to invoke `/mcp`.
