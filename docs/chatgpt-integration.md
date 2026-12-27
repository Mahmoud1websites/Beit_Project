# Beit ChatGPT and MCP Integration

## Architecture

ChatGPT connects directly to the Express backend over Streamable HTTP.
The `/mcp` endpoint creates a new MCP server and transport for each POST request.
The `search_buildings` MCP tool calls the existing public-building service.
The service uses city alias normalization and the parameterized public-building repository.
The MCP response contains a plain-text summary, structured public building data, and a server-built Discover URL.
The frontend `/discover` page reads the URL filters and displays matching local results.

## Environment Variables

Backend variables:

- `PUBLIC_WEB_URL`: required website origin. Production must use HTTPS. Development default: `http://localhost:5173`.
- `MCP_ENABLED`: optional, defaults to `true`. Set to `false` to stop mounting `/mcp`.

Example:

```env
PUBLIC_WEB_URL=http://localhost:5173
MCP_ENABLED=true
```

## Run Locally

Start the backend:

```powershell
cd backend
npm install
npm run dev
```

Start the frontend in a separate terminal:

```powershell
cd Beit
npm install
npm run dev
```

The MCP endpoint is `http://localhost:5000/mcp`.

## MCP Inspector

Run the MCP Inspector:

```powershell
npx @modelcontextprotocol/inspector
```

Open the Inspector in the browser, enter `http://localhost:5000/mcp` as the server URL, connect, open **Tools**, and call `search_buildings`.

Example arguments:

```json
{
  "city": "Saida",
  "limit": 5
}
```

## Curl Examples

List tools:

```bash
curl -X POST http://localhost:5000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  --data '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

Call `search_buildings`:

```bash
curl -X POST http://localhost:5000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  --data '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_buildings","arguments":{"city":"Saida","limit":5}}}'
```

Initialize the server:

```bash
curl -X POST http://localhost:5000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  --data '{"jsonrpc":"2.0","id":3,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"curl-test","version":"1.0.0"}}}'
```

## Test Cases

Run or confirm these cases:

| Case | Request or action | Expected result |
| --- | --- | --- |
| Saida | `city=Saida` or MCP city `Saida` | Matching public buildings |
| Sidon alias | `city=Sidon` | Same canonical Saida results |
| Arabic name | `city=صيدا` | Same canonical Saida results |
| No-result city | A valid city with no listings | Empty building list and valid Discover link |
| Rent maximum | `maxRent=700` | Results use only vacant-unit rent ranges |
| Negative rent | `minRent=-1` | HTTP 400 or MCP input validation error |
| Empty city | `city=` | HTTP 400 or MCP input validation error |
| Very long city | City longer than 60 characters | HTTP 400 or MCP input validation error |
| Excessive limit | `limit=11` or API `limit=21` | HTTP 400 or MCP input validation error |
| SQL-like city | `' OR 1=1 --` | No database injection; validation or no-result behavior |
| Rate limit | Send more than 60 MCP requests in one minute | HTTP 429 JSON-RPC error |
| Malformed JSON-RPC | Send `{broken` | HTTP 400 parse error |

## Validation and Build Commands

Backend:

```powershell
cd backend
npm test
npm run build
```

Frontend:

```powershell
cd Beit
npx eslint src/components/layout/DiscoverBuildingsSection.tsx
npx vite build
```

The full frontend `npm run build` may report an existing unrelated unused-variable error in `Beit/src/components/ui/HeroOverlay.tsx`. It should be fixed separately if the phase is being delivered on a clean baseline.

## MCP SDK

Installed package:

- `@modelcontextprotocol/sdk`: `1.32.3`
- Existing Zod version: `4.6.7`
