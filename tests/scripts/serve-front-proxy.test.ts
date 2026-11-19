// scripts/lib/serve/front-proxy.ts with real HTTP servers on free ports: a request goes to the server process that serves
// now, with X-Forwarded-For replaced by the connection's address, Host kept, hop-by-hop headers dropped; the answer comes
// back streamed; a request without Host is refused; no upstream means 503, a dead one 502; the front switches between two
// requests, and counts the requests in flight to each upstream.
import { createServer, request as send } from "node:http";
import type { IncomingMessage, Server } from "node:http";
import { connect } from "node:net";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createFrontProxy, type FrontProxy } from "../../scripts/lib/serve/front-proxy";

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((done) => server.close(() => done()))));
});

async function listen(server: Server): Promise<number> {
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", () => done()));
  return (server.address() as AddressInfo).port;
}

/** An upstream that answers with what it received, and holds a request open when its path is /hold. */
async function upstream(name: string, held: { release?: () => void } = {}): Promise<number> {
  return listen(
    createServer((request: IncomingMessage, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        const reply = () => {
          response.writeHead(201, { "content-type": "application/json", "x-upstream": name, connection: "x-upstream-hop", "x-upstream-hop": "1", "keep-alive": "timeout=99" });
          response.end(JSON.stringify({ name, method: request.method, url: request.url, headers: request.headers, body: Buffer.concat(chunks).toString() }));
        };
        if (request.url === "/hold") held.release = reply;
        else reply();
      });
    }),
  );
}

interface Reply {
  readonly status: number;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly body: string;
}

function call(port: number, path: string, options: { method?: string; headers?: Record<string, string>; body?: string } = {}): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const outgoing = send({ host: "127.0.0.1", port, path, method: options.method ?? "GET", headers: { host: "site.example.test", ...options.headers } }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
      incoming.on("end", () => resolve({ status: incoming.statusCode ?? 0, headers: incoming.headers, body: Buffer.concat(chunks).toString() }));
    });
    outgoing.on("error", reject);
    outgoing.end(options.body);
  });
}

function rawStatus(port: number, text: string): Promise<string> {
  return new Promise((resolve) => {
    const socket = connect(port, "127.0.0.1", () => socket.write(text));
    let data = "";
    socket.on("data", (chunk) => (data += chunk.toString("latin1")));
    socket.on("end", () => resolve(data.split("\r\n")[0] ?? ""));
    socket.on("error", () => resolve(data.split("\r\n")[0] ?? ""));
  });
}

async function front(target: { port: number | null }): Promise<{ proxy: FrontProxy; port: number }> {
  const proxy = createFrontProxy({ upstream: () => target.port, port: 8080, upstreamHost: "127.0.0.1" });
  return { proxy, port: await listen(proxy.server) };
}

describe("the front proxy", () => {
  it("hands a request to the upstream with its method, address, body and Host, and the answer back", async () => {
    const target = { port: await upstream("a") };
    const { port } = await front(target);
    const reply = await call(port, "/api/agent/v1/changesets?x=1", { method: "POST", headers: { "content-type": "application/json" }, body: '{"note":"n"}' });
    expect(reply.status).toBe(201);
    expect(reply.headers["x-upstream"]).toBe("a");
    const seen = JSON.parse(reply.body) as { method: string; url: string; body: string; headers: Record<string, string> };
    expect(seen).toMatchObject({ method: "POST", url: "/api/agent/v1/changesets?x=1", body: '{"note":"n"}' });
    expect(seen.headers).toMatchObject({ host: "site.example.test", "content-type": "application/json", "x-forwarded-proto": "http", "x-forwarded-port": "8080" });
  });

  it("replaces any X-Forwarded-For with the connection's own address", async () => {
    const target = { port: await upstream("a") };
    const { port } = await front(target);
    const reply = await call(port, "/", { headers: { "x-forwarded-for": "198.51.100.66, 1.2.3.4" } });
    expect((JSON.parse(reply.body) as { headers: Record<string, string> }).headers["x-forwarded-for"]).toBe("127.0.0.1");
  });

  it("passes on no hop-by-hop header, either way, nor the headers Connection names", async () => {
    const target = { port: await upstream("a") };
    const { port } = await front(target);
    const reply = await call(port, "/", { headers: { connection: "x-secret-hop", "x-secret-hop": "1", "proxy-authorization": "Basic x", te: "trailers" } });
    const seen = (JSON.parse(reply.body) as { headers: Record<string, string> }).headers;
    expect(seen["x-secret-hop"]).toBeUndefined();
    expect(seen["proxy-authorization"]).toBeUndefined();
    expect(seen.te).toBeUndefined();
    // The upstream's own connection headers stay with it; the front's own keep-alive may be there.
    expect(reply.headers["x-upstream-hop"]).toBeUndefined();
    expect(reply.headers["keep-alive"]).not.toBe("timeout=99");
  });

  it("refuses a request without a Host header, which only the image optimizer's own fetch sends", async () => {
    const target = { port: await upstream("a") };
    const { port } = await front(target);
    expect(await rawStatus(port, "GET /media/a/b/c.webp HTTP/1.0\r\n\r\n")).toBe("HTTP/1.1 400 Bad Request");
    expect(await rawStatus(port, "GET /media/a/b/c.webp HTTP/1.0\r\nHost: site.example.test\r\n\r\n")).toBe("HTTP/1.1 201 Created");
  });

  it("answers 503 while no server process is ready, and 502 when the one it hands to is gone", async () => {
    const target: { port: number | null } = { port: null };
    const { port } = await front(target);
    const starting = await call(port, "/");
    expect(starting.status).toBe(503);
    expect(starting.headers["retry-after"]).toBe("5");
    const gone = createServer();
    target.port = await listen(gone);
    await new Promise<void>((done) => gone.close(() => done()));
    servers.splice(servers.indexOf(gone), 1);
    expect((await call(port, "/")).status).toBe(502);
  });

  it("switches upstream between two requests, and counts what is in flight to each", async () => {
    const held: { release?: () => void } = {};
    const a = await upstream("a", held);
    const b = await upstream("b");
    const target = { port: a };
    const { proxy, port } = await front(target);
    const slow = call(port, "/hold");
    for (let i = 0; i < 50 && held.release === undefined; i += 1) await new Promise((done) => setTimeout(done, 10));
    expect(proxy.inFlight(a)).toBe(1);
    target.port = b;
    expect((await call(port, "/")).headers["x-upstream"]).toBe("b");
    expect(proxy.inFlight(b)).toBe(0);
    held.release?.();
    expect((await slow).headers["x-upstream"]).toBe("a");
    for (let i = 0; i < 50 && proxy.inFlight(a) > 0; i += 1) await new Promise((done) => setTimeout(done, 10));
    expect(proxy.inFlight(a)).toBe(0);
  });
});
