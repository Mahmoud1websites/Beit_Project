import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createRequire } from 'node:module';
import { registerSearchBuildingsTool } from './searchBuildingsTool.js';

const require = createRequire(import.meta.url);
const packageJson = require('../../package.json') as { version: string };

export function createMcpServer(): McpServer {
  const instructions =
    'Beit lists rental buildings in Lebanon. Use search_buildings when the user wants an apartment, building or rental in a city. After searching, always give the user the openUrl link so they can see the full results on the website.';

  const server = new McpServer(
    { name: 'beit-buildings', version: packageJson.version },
    { instructions }
  );
  registerSearchBuildingsTool(server);
  return server;
}
