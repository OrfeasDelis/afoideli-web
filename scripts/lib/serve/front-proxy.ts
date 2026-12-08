// npm run serve's front: the one listener the public reaches, which hands every request to the server process that is
// serving now (a `next start` on the loopback address) and switches to a new one between two requests, so that a
// publish is shown with no moment in which nothing answers (scripts/lib/serve/supervisor.ts). It also does six things
// the site relies on:
//   - X-Forwarded-For is replaced by the connection's own address, so that the site password's and the API's
//     per-address limits count real addresses (lib/security/client-address.ts reads its last entry);
//   - X-Forwarded-Proto is http, the front's own scheme, but behind a tunnel or a reverse proxy on this machine (--tunnel)
//     the scheme its last entry names, so that the password page's session cookie is Secure where the visitor came over
//     HTTPS (lib/security/session-cookie.ts);
//   - a request without a Host header is refused (Node.js already refuses one over HTTP/1.1; this is for HTTP/1.0), so
//     that no outside request can pass for the image optimizer's own fetch (lib/security/site-gate.ts);
//   - every request goes on framed as one: a body on a method that takes none, or a transfer coding other than chunked,
//     is refused, a chunked body goes on chunked, and a Connection header cannot take Host or Content-Length away, so
//     that no body can reach the server process as a second request of the sender's making;
//   - hop-by-hop headers are not passed on, an upgrade (WebSocket) is refused: the site has none;
//   - a TRACE request is answered 501 here: Next.js cannot read one, and would write an error with its stack to the log.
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
  /**
   * The site is reached through a tunnel running on this machine (npm run serve -- --tunnel): for a request from this
   * machine, the visitor's address is the last X-Forwarded-For entry, which the tunnel adds. Off, every visitor of a tunnel
   * would share this machine's address, and one visitor's wrong passwords would lock all of them out.
   */
  readonly tunnel?: boolean;
}

/** Headers of one connection, never passed from one hop to the next (RFC 9110, 7.6.1), and Expect, which this answers. */
const HOP_BY_HOP = new Set(["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade", "expect"]);
/**
 * Headers a Connection header cannot take away: the length that frames a body, and Host. Without them a body would go
 * on unframed and the server process would read it as a second request, one without Host and with an X-Forwarded-For of
 * the sender's choosing.
 */
const PROTECTED = new Set(["content-length", "host"]);
/** Methods that carry no body on this site; a request of one with a body is refused rather than passed on. */
const BODILESS = new Set(["GET", "HEAD", "DELETE", "OPTIONS", "TRACE"]);
const UPSTREAM_HOST = "localhost";
/**
 * Methods no address of the site answers and Next.js cannot even build a request for (the Fetch standard forbids them):
 * Next.js would answer each TRACE 500 and write an error with its stack to the server's log. Node.js answers TRACK 400
 * itself.
 */
const UNSUPPORTED = new Set(["TRACE"]);
const LOOPBACK = new Set(["127.0.0.1", "::1"]);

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

/** The headers without those of one hop, and without the headers the Connection header names but the protected ones. */
function withoutHopByHop(headers: IncomingHttpHeaders): OutgoingHttpHeaders {
  const named = new Set(
    String(headers.connection ?? "")
      .split(",")
      .map((name) => name.trim().toLowerCase())
      .filter((name) => name !== "" && !PROTECTED.has(name)),
  );
  return Object.fromEntries(Object.entries(headers).filter(([name]) => !HOP_BY_HOP.has(name) && !named.has(name)));
}

/**
 * Why a request's body cannot be passed on as one framed body, or null: a transfer coding other than chunked alone, or a
 * body on a method that takes none.
 */
export function bodyRefusal(request: IncomingMessage): string | null {
  const coding = request.headers["transfer-encoding"];
  if (coding !== undefined && coding.trim().toLowerCase() !== "chunked") return "Bad Request: only the chunked transfer coding is accepted";
  const length = request.headers["content-length"];
  const hasBody = coding !== undefined || (length !== undefined && length.trim() !== "0");
  return hasBody && BODILESS.has((request.method ?? "").toUpperCase()) ? "Bad Request: this request takes no body" : null;
}

/**
 * The connection's address in one form: without a zone id (it names an interface, not a visitor), and an IPv4 address
 * written in IPv6 form as the IPv4 address.
 */
function socketAddress(request: IncomingMessage): string {
  const address = (request.socket.remoteAddress ?? "").split("%")[0] ?? "";
  return address.startsWith("::ffff:") && address.includes(".") ? address.slice("::ffff:".length) : address;
}

/** The visitor's address: the connection's, or behind a tunnel on this machine the last X-Forwarded-For entry. */
function addressOf(request: IncomingMessage, tunnel: boolean): string {
  const own = socketAddress(request);
  if (!tunnel || !LOOPBACK.has(own)) return own;
  const last = String(request.headers["x-forwarded-for"] ?? "").split(",").at(-1)?.trim() ?? "";
  return last === "" ? own : last;
}

/**
 * The scheme the visitor used: the front's own, http, but behind a tunnel or a reverse proxy on this machine the one the
 * last X-Forwarded-Proto entry names, which that proxy sets (nginx: proxy_set_header X-Forwarded-Proto $scheme;).
 */
function protoOf(request: IncomingMessage, tunnel: boolean): string {
  if (!tunnel || !LOOPBACK.has(socketAddress(request))) return "http";
  const last = String(request.headers["x-forwarded-proto"] ?? "").split(",").at(-1)?.trim().toLowerCase() ?? "";
  return last === "https" ? "https" : "http";
}

export function forwardedHeaders(request: IncomingMessage, frontPort: number, tunnel = false): OutgoingHttpHeaders {
  const chunked = request.headers["transfer-encoding"] !== undefined;
  const kept = Object.entries(withoutHopByHop(request.headers)).filter(([name]) => !(chunked && name === "content-length"));
  return {
    ...Object.fromEntries(kept),
    // A chunked body goes on chunked, framed again by this hop, and never with a length beside it; a body with a length
    // goes on with that length.
    ...(chunked ? { "transfer-encoding": "chunked" } : {}),
    "x-forwarded-for": addressOf(request, tunnel),
    "x-forwarded-host": request.headers.host ?? "",
    "x-forwarded-proto": protoOf(request, tunnel),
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
    if (UNSUPPORTED.has((request.method ?? "").toUpperCase())) {
      plain(response, 501, "Not Implemented: the site answers no TRACE request");
      return;
    }
    const refusal = bodyRefusal(request);
    if (refusal !== null) {
      plain(response, 400, refusal, { Connection: "close" });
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
        headers: forwardedHeaders(request, options.port, options.tunnel ?? false),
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
