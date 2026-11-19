// Every /api request goes to the agent API (lib/agent-api, docs/agent-api.md); this file only hands it over. The route is
// rendered for each request on the Node.js runtime, never cached and never prerendered. Every method goes to the API,
// which answers 405 to those it does not take, and a bare 404 to everything while it is off.
import { handleAgentApi } from "@/lib/agent-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request): Promise<Response> {
  return handleAgentApi(request);
}

export const HEAD = GET;
export const POST = GET;
export const PUT = GET;
export const DELETE = GET;
export const PATCH = GET;
export const OPTIONS = GET;
