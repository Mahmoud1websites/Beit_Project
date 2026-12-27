import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { env } from '../config/env.js';
import { searchPublicBuildings } from '../services/publicBuildingService.js';

const searchInputSchema = {
  city: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .describe(
      'City name in English, for example Saida; Sidon and Arabic names are accepted'
    ),
  minRent: z
    .number()
    .min(0)
    .optional()
    .describe('Minimum monthly rent in USD'),
  maxRent: z
    .number()
    .min(0)
    .optional()
    .describe('Maximum monthly rent in USD'),
  bedrooms: z
    .number()
    .int()
    .min(0)
    .max(10)
    .optional()
    .describe('Minimum number of bedrooms'),
  vacantOnly: z
    .boolean()
    .default(true)
    .describe('Return only buildings with vacant units'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(10)
    .default(5)
    .describe('Maximum number of buildings to return'),
};

function cleanPublicText(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function formatRent(value: number | null): string {
  return value === null ? 'N/A' : String(value);
}

export function registerSearchBuildingsTool(server: McpServer): void {
  server.registerTool(
    'search_buildings',
    {
      title: 'Search rental buildings',
      description:
        'Use this when the user wants to find an apartment, building or rental in a city in Lebanon (for example Saida/Sidon, Beirut, Tripoli, Tyre). Returns matching buildings with the number of vacant units and the rent range, plus a link to the Beit website with the same filters applied. Do not use it for questions unrelated to renting, or for cities outside Lebanon.',
      inputSchema: searchInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ city, minRent, maxRent, bedrooms, vacantOnly, limit }) => {
      try {
        const filters = {
          city,
          vacantOnly,
          limit,
          page: 1,
        };
        if (minRent !== undefined) Object.assign(filters, { minRent });
        if (maxRent !== undefined) Object.assign(filters, { maxRent });
        if (bedrooms !== undefined) Object.assign(filters, { bedrooms });

        const result = await searchPublicBuildings(filters);
        const params = new URLSearchParams();
        params.set('city', city);
        if (minRent !== undefined) params.set('minRent', String(minRent));
        if (maxRent !== undefined) params.set('maxRent', String(maxRent));
        if (bedrooms !== undefined) params.set('bedrooms', String(bedrooms));
        if (!vacantOnly) params.set('vacantOnly', 'false');
        params.set('utm_source', 'chatgpt');
        const openUrl = `${env.PUBLIC_WEB_URL}/discover?${params.toString()}`;

        const lines =
          result.buildings.length === 0
            ? ['No matching buildings found.']
            : [
                `Found ${result.total} matching building${result.total === 1 ? '' : 's'}.`,
                ...result.buildings.map((building) => {
                  const name = cleanPublicText(building.name);
                  const address = cleanPublicText(building.address);
                  const cityName = cleanPublicText(building.city);
                  return `${name} - ${address}, ${cityName} - ${building.vacantUnits} vacant units - rent from ${formatRent(building.minRent)} to ${formatRent(building.maxRent)} USD`;
                }),
              ];
        lines.push(`Open all results on Beit: ${openUrl}`);

        return {
          content: [{ type: 'text' as const, text: lines.join('\n') }],
          structuredContent: {
            city,
            total: result.total,
            buildings: result.buildings.map((building) => ({
              ...building,
              name: cleanPublicText(building.name),
              address: cleanPublicText(building.address),
              city: cleanPublicText(building.city),
            })),
            openUrl,
          },
        };
      } catch (error) {
        const errorName =
          error instanceof Error ? error.name : 'UnknownDatabaseError';
        console.error(`MCP search_buildings failed: ${errorName}`);
        return {
          isError: true,
          content: [
            {
              type: 'text' as const,
              text: 'Building search is temporarily unavailable.',
            },
          ],
        };
      }
    }
  );
}
