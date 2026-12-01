/**
 * Swiggy Builders Club MCP Integration Layer
 *
 * Official References:
 * - https://mcp.swiggy.com/builders/
 * - https://mcp.swiggy.com/builders/developers/
 * - https://github.com/Swiggy/swiggy-mcp-server-manifest
 *
 * Protocol: Streamable HTTP (JSON-RPC 2.0) at https://mcp.swiggy.com/food
 * Auth: OAuth 2.1 with PKCE (user-delegated session token tied to phone + OTP)
 *
 * Documented Food MCP Tools (from Swiggy Builders Club):
 * - search_restaurants
 * - search_menu
 * - get_restaurant_menu
 * - get_food_cart / update_food_cart / flush_food_cart
 * - fetch_food_coupons / apply_food_coupon
 * - get_addresses / create_address / delete_address
 *
 * IMPORTANT:
 * - Does not bypass OAuth, rate limits, or platform restrictions.
 * - Never places real orders without explicit user confirmation.
 * - Clearly reports MCP_NOT_CONNECTED / DEMO_DATA when no approved OAuth token is present,
 *   and falls back seamlessly to the local BudgetBite SQLite restaurant database.
 */

import { prisma } from '../utils/prisma';

export interface McpStatus {
  connected: boolean;
  mode: 'LIVE_SWIGGY_MCP' | 'DEMO_LOCAL_DB';
  endpoint: string;
  authStandard: string;
  statusLabel: string;
  availableTools: string[];
  note: string;
}

const SWIGGY_FOOD_MCP_URL = process.env.SWIGGY_MCP_URL || 'https://mcp.swiggy.com/food';
const SWIGGY_MCP_ACCESS_TOKEN = process.env.SWIGGY_MCP_ACCESS_TOKEN || '';

export const DOCUMENTED_SWIGGY_FOOD_TOOLS = [
  'search_restaurants',
  'search_menu',
  'get_restaurant_menu',
  'get_food_cart',
  'update_food_cart',
  'flush_food_cart',
  'fetch_food_coupons',
  'apply_food_coupon',
  'get_addresses',
  'create_address',
  'delete_address',
];

export function getSwiggyMcpStatus(): McpStatus {
  const hasToken = Boolean(SWIGGY_MCP_ACCESS_TOKEN && SWIGGY_MCP_ACCESS_TOKEN.trim().length > 0);
  if (hasToken) {
    return {
      connected: true,
      mode: 'LIVE_SWIGGY_MCP',
      endpoint: SWIGGY_FOOD_MCP_URL,
      authStandard: 'OAuth 2.1 + PKCE (Streamable HTTP JSON-RPC 2.0)',
      statusLabel: 'Connected to Swiggy MCP',
      availableTools: DOCUMENTED_SWIGGY_FOOD_TOOLS,
      note: 'Using approved OAuth 2.1 session token for Swiggy Food MCP.',
    };
  }

  return {
    connected: false,
    mode: 'DEMO_LOCAL_DB',
    endpoint: SWIGGY_FOOD_MCP_URL,
    authStandard: 'OAuth 2.1 + PKCE (Streamable HTTP JSON-RPC 2.0)',
    statusLabel: 'MCP Not Connected — Using Demo Data',
    availableTools: DOCUMENTED_SWIGGY_FOOD_TOOLS,
    note: 'No OAuth 2.1 PKCE token configured in backend environment. Running on local fictional demo restaurants & menus.',
  };
}

/**
 * Executes a JSON-RPC 2.0 tool call against Swiggy Food MCP when connected,
 * or throws a structured fallback signal so callers use the local DB.
 */
async function callSwiggyMcpTool(toolName: string, args: Record<string, unknown>) {
  if (!SWIGGY_MCP_ACCESS_TOKEN) {
    throw new Error('MCP_NOT_CONNECTED');
  }

  const response = await fetch(SWIGGY_FOOD_MCP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${SWIGGY_MCP_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: args,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Swiggy MCP HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Modular adapter:
 * BudgetBite request -> Budget validation -> MCP restaurant search (if connected) or local DB fallback.
 */
export async function searchRestaurantsViaAdapter(params: {
  query?: string;
  cuisine?: string;
  vegOnly?: boolean;
}) {
  const status = getSwiggyMcpStatus();
  if (status.connected) {
    try {
      const mcpResult = await callSwiggyMcpTool('search_restaurants', {
        query: params.query || '',
      });
      return {
        source: 'LIVE_SWIGGY_MCP' as const,
        status,
        data: mcpResult,
      };
    } catch {
      // Gracefully fall back to local DB if live MCP session expires or fails
    }
  }

  const restaurants = await prisma.restaurant.findMany({
    where: {
      ...(params.vegOnly ? { isVegOnly: true } : {}),
      ...(params.cuisine && params.cuisine !== 'All'
        ? { cuisine: { contains: params.cuisine } }
        : {}),
      ...(params.query
        ? {
            OR: [
              { name: { contains: params.query } },
              { cuisine: { contains: params.query } },
              { description: { contains: params.query } },
            ],
          }
        : {}),
    },
    include: {
      foodItems: true,
    },
    orderBy: [{ isFeatured: 'desc' }, { rating: 'desc' }],
  });

  return {
    source: 'DEMO_LOCAL_DB' as const,
    status,
    restaurants,
  };
}
