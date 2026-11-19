// npm run serve's front: the one listener the public reaches, which hands every request to the server process that is
// serving now (a `next start` on the loopback address) and switches to a new one between two requests, so that a publish is shown
// with no moment in which nothing answers (scripts/lib/serve/supervisor.ts). It also does three things the site relies on:
//   - X-Forwarded-For is replaced by the connection's own address, so that the site password's and the API's
//     per-address limits count real addresses (lib/security/client-address.ts reads its last entry);
//   - a request without a Host header is refused (Node.js already refuses one over HTTP/1.1; this is for HTTP/1.0), so
//     that no outside request can pass for the image optimizer's own fetch (lib/security/site-gate.ts);
//   - hop-by-hop headers are not passed on, an upgrade (WebSocket) is refused: the site has none.
// Requests and responses are streamed, never buffered; the requests in flight to each server process are counted, so
// that an old one is stopped only when it has answered them.
import { Agent, createServer, request as forward } from "node:http";
import type { IncomingHttpHeaders, IncomingMessage, OutgoingHttpHeaders, Server, ServerResponse } from "node:http";

export interface FrontProxy {
  readonly server: Server;
  /** Requests handed to the server process on `port` and not yet answered. */
  inFlight(port: number): number;
}

export interface FrontProxyOptions {
  /** The port of the server process to hand requests to now, or null while none is ready. */
  readonly upstream: () => number | null;
  /** The port the front listens on, passed on as X-Forwarded-Port. */
  readonly port: number;
  /** The host the server processes listen on: "localhost" (scripts/lib/serve/backend.ts). */
  readonly upstreamHost?: string;
}

/** Headers of one connection, never passed from one hop to the next (RFC 9110, 7.6.1), and Expect, which this answers. */
const HOP_BY_HOP = new Set(["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade", "expect"]);
const UPSTREAM_HOST = "localhost";

function plain(response: ServerResponse, status: number, text: string, extra: OutgoingHttpHeaders = {}): void {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  response.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    ...extra,
  });
  response.end(text);
}

/** The headers without those of one hop, and without the headers the Connection header names. */
function withoutHopByHop(headers: IncomingHttpHeaders): OutgoingHttpHeaders {
  const named = new Set(
    String(headers.connection ?? "")
      .split(",")
      .map((name) => name.trim().toLowerCase())
      .filter((name) => name !== ""),
  );
  return Object.fromEntries(Object.entries(headers).filter(([name]) => !HOP_BY_HOP.has(name) && !named.has(name)));
}

/** The connection's address in one form: an IPv4 address written in IPv6 form as the IPv4 address. */
function addressOf(request: IncomingMessage): string {
  const address = request.socket.remoteAddress ?? "";
  return address.startsWith("::ffff:") && address.includes(".") ? address.slice("::ffff:".length) : address;
}

export function forwardedHeaders(request: IncomingMessage, frontPort: number): OutgoingHttpHeaders {
  return {
    ...withoutHopByHop(request.headers),
    "x-forwarded-for": addressOf(request),
    "x-forwarded-host": request.headers.host ?? "",
    "x-forwarded-proto": "http",
    "x-forwarded-port": String(frontPort),
  };
}

export function createFrontProxy(options: FrontProxyOptions): FrontProxy {
  const counts = new Map<number, number>();
  const agents = new Map<number, Agent>();
  const agentFor = (port: number): Agent => {
    const agent = agents.get(port) ?? new Agent({ keepAlive: true });
    agents.set(port, agent);
    return agent;
  };
  const count = (port: number, by: number): void => {
    counts.set(port, Math.max(0, (counts.get(port) ?? 0) + by));
  };

  const server = createServer((request, response) => {
    if (request.headers.host === undefined || request.headers.host.trim() === "") {
      plain(response, 400, "Bad Request: a Host header is required");
      return;
    }
    const port = options.upstream();
    if (port === null) {
      plain(response, 503, "The site is starting: try again in a moment", { "Retry-After": "5" });
      return;
    }
    count(port, 1);
    let settled = false;
    const done = (): void => {
      if (settled) return;
      settled = true;
      count(port, -1);
    };
    const upstream = forward(
      {
        host: options.upstreamHost ?? UPSTREAM_HOST,
        port,
        method: request.method,
        path: request.url,
        headers: forwardedHeaders(request, options.port),
        agent: agentFor(port),
      },
      (answer) => {
        response.writeHead(answer.statusCode ?? 502, answer.statusMessage, withoutHopByHop(answer.headers));
        answer.pipe(response);
        answer.once("error", () => response.destroy());
      },
    );
    upstream.once("error", () => {
      plain(response, 502, "Bad Gateway: the site's server did not answer");
      done();
    });
    // The response closing before it finished is the client gone away: the upstream request goes too. (An incoming
    // request's own "close" fires as soon as its body has been read, so it says nothing of the client.)
    response.once("close", () => {
      done();
      if (!response.writableFinished) upstream.destroy();
    });
    request.pipe(upstream);
  });
  // The site has no WebSocket (only next dev's HMR uses one): an upgrade is refused.
  server.on("upgrade", (_request, socket) => socket.destroy());
  server.on("close", () => {
    for (const agent of agents.values()) agent.destroy();
  });
  return { server, inFlight: (port) => counts.get(port) ?? 0 };
}
