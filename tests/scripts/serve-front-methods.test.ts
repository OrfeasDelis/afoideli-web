// A TRACE request reaches no answer of the site. Next.js cannot even build the request object for it (the Fetch
// standard forbids the method), so it would answer 500 and write an error with its stack to the server's log, and a
// flood of them would fill the log. npm run serve's front proxy (scripts/lib/serve/front-proxy.ts), the one listener the
// public reaches, answers it 501 Not Implemented itself, in plain text with the front's own headers, and hands it to no
// server process, as nginx refuses TRACE by default. Node.js's own parser answers TRACK with 400 and closes a CONNECT;
// every other method is handed on, PROPFIND included (Next.js answers it 400 at the API, docs/agent-api.md).
import { createServer, request as send } from "node:http";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createFrontProxy } from "../../scripts/lib/serve/front-proxy";

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((done) => server.close(() => done()))));
});

async function listen(server: Server): Promise<number> {
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", () => done()));
  return (server.address() as AddressInfo).port;
}

/** An upstream that notes the method of every request it gets and answers 204. */
async function upstream(seen: string[]): Promise<number> {
  return listen(
    createServer((request, response) => {
      seen.push(request.method ?? "");
      response.writeHead(204);
      response.end();
    }),
  );
}

interface Reply {
  readonly status: number;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly body: string;
}

function call(port: number, method: string): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const outgoing = send({ host: "127.0.0.1", port, path: "/", method, headers: { host: "site.example.test" } }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
      incoming.on("end", () => resolve({ status: incoming.statusCode ?? 0, headers: incoming.headers, body: Buffer.concat(chunks).toString() }));
    });
    outgoing.on("error", reject);
    outgoing.end();
  });
}

async function front(seen: string[]): Promise<number> {
  const target = await upstream(seen);
  return listen(createFrontProxy({ upstream: () => target, port: 8080, upstreamHost: "127.0.0.1" }).server);
}

describe("the front proxy and the request's method", () => {
  it("answers TRACE 501 itself, in plain text that loads nothing, and hands it to no server process", async () => {
    const seen: string[] = [];
    const port = await front(seen);
    const reply = await call(port, "TRACE");
    expect(reply.status).toBe(501);
    expect(reply.body).toBe("Not Implemented: the site answers no TRACE request");
    expect(reply.headers["content-type"]).toBe("text/plain; charset=utf-8");
    expect(reply.headers["content-security-policy"]).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(reply.headers["x-content-type-options"]).toBe("nosniff");
    expect(reply.headers["cache-control"]).toBe("no-store");
    expect(seen).toEqual([]);
  });

  it.each(["GET", "HEAD", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "PROPFIND"])("hands %s on to the server process", async (method) => {
    const seen: string[] = [];
    const port = await front(seen);
    expect((await call(port, method)).status).toBe(204);
    expect(seen).toEqual([method]);
  });
});
