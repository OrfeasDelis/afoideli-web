// lib/agent-api/handler.ts, who may call and how often: with no key digest the API answers a bare 404 to everything; a
// missing or wrong key answers 401 the same way every time, and counts towards a growing lock-out; a query, an unknown
// method and an unknown address are refused; every response carries the API's headers and no CORS header; every change
// and every failed authentication is written to the audit log, never with a key or a body. Real Request objects, a
// temporary project, keys generated for the run.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { changesetRepo } from "@/lib/agent-api/changeset-repo";
import { handleRequest } from "@/lib/agent-api/handler";
import { MAX_BODIES_IN_FLIGHT, MAX_PROBLEMS } from "@/lib/agent-api/limits";
import { publishRepo } from "@/lib/agent-api/publish-record";
import { createFsStore } from "@/lib/agent-api/store/fs-store";
import { ADDRESS, API, createHarness, newChangesetIn, ORIGIN, type Harness } from "./harness";
import { pngFile } from "./media-files";

let harness: Harness | undefined;

afterEach(() => {
  harness?.cleanup();
  harness = undefined;
});

function auditLines(): Record<string, unknown>[] {
  if (harness === undefined) throw new Error("no harness");
  try {
    return readFileSync(join(harness.root, "data", "audit.jsonl"), "utf8")
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
  } catch {
    return [];
  }
}

describe("an API that is off", () => {
  it.each([
    ["GET", "/api/agent/v1/status"],
    ["POST", "/api/agent/v1/changesets"],
    ["DELETE", "/api/agent/v1/changesets/cs-0123456789abcdef01234567"],
    ["OPTIONS", "/api/agent/v1/status"],
    ["GET", "/api"],
    ["GET", "/api/anything"],
  ])("answers %s %s with the same bare 404, as if nothing were there", async (method, path) => {
    const response = await handleRequest(new Request(`${ORIGIN}${path}`, { method, headers: { authorization: "Bearer x" } }), null);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not Found");
    expect(response.headers.get("www-authenticate")).toBeNull();
  });
});

describe("authentication", () => {
  it("lets a valid agent key through, and says what it may do", async () => {
    harness = await createHarness();
    const reply = await harness.call("GET", `${API}/status`);
    expect(reply.status).toBe(200);
    expect(reply.body?.data).toMatchObject({ api: "agent/v1", role: "agent", stage: "review" });
    expect(reply.body?.data.can).not.toContain("publish and reject changesets");
  });

  it("tells the owner key from the agent key", async () => {
    harness = await createHarness();
    const reply = await harness.call("GET", `${API}/status`, { key: harness.ownerKey });
    expect(reply.body?.data.role).toBe("owner");
    expect(reply.body?.data.can).toContain("publish and reject changesets");
  });

  it("answers every missing or wrong key with the same 401, which names no part of what was wrong", async () => {
    harness = await createHarness();
    const replies = await Promise.all([
      harness.call("GET", `${API}/status`, { key: null }),
      harness.call("GET", `${API}/status`, { key: `${harness.agentKey.slice(0, -1)}${harness.agentKey.endsWith("A") ? "B" : "A"}` }),
      harness.call("GET", `${API}/status`, { authorization: `Basic ${Buffer.from(`x:${harness.agentKey}`).toString("base64")}` }),
      harness.call("GET", `${API}/status`, { authorization: `Bearer ${harness.agentKey} extra` }),
      harness.call("GET", `${API}/status`, { authorization: "Bearer short" }),
      harness.call("GET", `${API}/status`, { key: null, headers: { cookie: `key=${harness.agentKey}` } }),
    ]);
    for (const reply of replies) {
      expect(reply.status).toBe(401);
      expect(reply.headers.get("www-authenticate")).toBe('Bearer realm="agent-api"');
      expect(reply.body).toEqual(replies[0]?.body);
    }
  });

  it("never reads a key from the address: a query is refused, to a caller with a key", async () => {
    harness = await createHarness();
    expect((await harness.call("GET", `${API}/status?key=${harness.agentKey}`, { key: null })).status).toBe(401);
    const reply = await harness.call("GET", `${API}/status?x`);
    expect(reply.status).toBe(400);
    expect(reply.body?.error?.code).toBe("query_not_allowed");
  });

  it("tells a caller without a key nothing but 401: not its query, method or address", async () => {
    harness = await createHarness();
    for (const [method, path] of [["GET", `${API}/status?x`], ["PATCH", `${API}/status`], ["OPTIONS", `${API}/status`], ["HEAD", `${API}/status`], ["GET", `${API}/nowhere`], ["DELETE", `${API}/schema`]] as const) {
      const reply = await harness.call(method, path, { key: null });
      expect(reply.status).toBe(401);
      expect(reply.headers.get("allow")).toBeNull();
    }
  });

  it("serves one role only when only one digest is set", async () => {
    harness = await createHarness({ agent: false });
    expect((await harness.call("GET", `${API}/status`)).status).toBe(401);
    expect((await harness.call("GET", `${API}/status`, { key: harness.ownerKey })).status).toBe(200);
  });

  it("locks an address out after ten failures, for a growing time, and lets the right key through even from it", async () => {
    harness = await createHarness();
    for (let i = 0; i < 10; i += 1) expect((await harness.call("GET", `${API}/status`, { key: null })).status).toBe(401);
    const locked = await harness.call("GET", `${API}/status`, { key: null });
    expect(locked.status).toBe(429);
    expect(locked.body?.error?.code).toBe("rate_limited");
    expect(Number(locked.headers.get("retry-after"))).toBe(60);
    // A key is 32 random bytes: no lock-out keeps the agent out, so no one else can lock it out.
    expect((await harness.call("GET", `${API}/status`)).status).toBe(200);
    expect((await harness.call("GET", `${API}/status`, { key: null, address: "198.51.100.7" })).status).toBe(401);
    harness.clock.advance(60_000);
    for (let i = 0; i < 10; i += 1) await harness.call("GET", `${API}/status`, { key: null });
    expect(Number((await harness.call("GET", `${API}/status`, { key: null })).headers.get("retry-after"))).toBe(120);
  });

  it("writes no audit line for a request it refuses as locked out, so that a flood cannot fill the log", async () => {
    harness = await createHarness();
    for (let i = 0; i < 25; i += 1) await harness.call("GET", `${API}/status`, { key: null });
    expect(auditLines()).toHaveLength(10);
  });

  it("lets the right key through after a flood of wrong ones from many addresses", async () => {
    harness = await createHarness();
    for (let i = 0; i < 150; i += 1) await harness.call("GET", `${API}/status`, { key: null, address: `198.51.${Math.floor(i / 100)}.${i % 100}` });
    expect((await harness.call("GET", `${API}/status`, { address: "192.0.2.9" })).status).toBe(200);
    expect((await harness.call("GET", `${API}/status`, { key: harness.ownerKey, address: "198.51.0.1" })).status).toBe(200);
    // The 100 failures up to the alert are in the log; the 50 after it are counted but not written.
    expect(auditLines()).toHaveLength(100);
  });

  it("counts an IPv6 address by its /64 for the lock-out, and keeps the whole address in the audit log", async () => {
    harness = await createHarness();
    for (let i = 0; i < 10; i += 1) await harness.call("GET", `${API}/status`, { key: null, address: `2001:db8:5:6::${i + 1}` });
    expect((await harness.call("GET", `${API}/status`, { key: null, address: "2001:db8:5:6::abcd" })).status).toBe(429);
    expect((await harness.call("GET", `${API}/status`, { key: null, address: "2001:db8:5:7::1" })).status).toBe(401);
    expect(auditLines().map((line) => line.address)).toContain("2001:db8:5:6::1");
  });

  it("writes each failed authentication to the audit log, with no key", async () => {
    harness = await createHarness();
    await harness.call("GET", `${API}/status`, { key: "A".repeat(43) });
    const lines = auditLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ role: null, key: null, address: "203.0.113.10", method: "GET", path: `${API}/status`, outcome: "unauthorized", status: 401 });
    expect(JSON.stringify(lines)).not.toContain("A".repeat(43));
  });
});

describe("rate limits", () => {
  it("limit requests per key", async () => {
    harness = await createHarness();
    for (let i = 0; i < 600; i += 1) await harness.call("GET", `${API}/status`, { address: `198.51.100.${i % 200}` });
    const reply = await harness.call("GET", `${API}/status`, { address: "192.0.2.1" });
    expect(reply.status).toBe(429);
    expect(Number(reply.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await harness.call("GET", `${API}/status`, { key: harness.ownerKey, address: "192.0.2.1" })).status).toBe(200);
  });

  it("limit the requests that read the whole site (list, validate, submit, publish, revert) more strictly", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness);
    for (let i = 0; i < 15; i += 1) {
      expect((await harness.call("GET", `${API}/content`)).status).toBe(200);
      expect((await harness.call("POST", `${API}/changesets/${id}/validate`)).status).toBe(200);
    }
    const limited = await harness.call("POST", `${API}/changesets/${id}/validate`);
    expect(limited.status).toBe(429);
    expect(limited.body?.error?.code).toBe("rate_limited");
    expect((await harness.call("GET", `${API}/changesets/${id}`)).status).toBe(200);
    harness.clock.advance(60_000);
    expect((await harness.call("GET", `${API}/content`)).status).toBe(200);
  });

  // Were every refused request written, a key looping past its limits would grow the log without bound.
  it("write a key's refusals for too many requests to the audit log once a minute at most", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness);
    const put = () => harness?.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: {} });
    for (let i = 0; i < 120; i += 1) await put();
    for (let i = 0; i < 30; i += 1) expect((await put())?.status).toBe(429);
    const refused = () => auditLines().filter((line) => line.outcome === "rate_limited");
    expect(refused()).toHaveLength(1);
    expect(refused()[0]).toMatchObject({ method: "PUT", status: 429, role: "agent", path: `${API}/changesets/${id}/content/brands/brand-z.json` });
    harness.clock.advance(61_000);
    for (let i = 0; i < 120; i += 1) await put();
    for (let i = 0; i < 5; i += 1) expect((await put())?.status).toBe(429);
    expect(refused()).toHaveLength(2);
    expect(auditLines().filter((line) => line.outcome === "invalid_record")).toHaveLength(240);
  });

  it("limit uploads per key apart from other requests", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness);
    for (let i = 0; i < 120; i += 1) await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: {} });
    expect((await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: {} })).status).toBe(429);
    expect((await harness.call("GET", `${API}/changesets/${id}`)).status).toBe(200);
  });
});

describe("what one process takes at once", () => {
  it("answers 503 busy beyond the requests with a body it handles at once, and takes them again once they end", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness, "Busy");
    const controllers: ReadableStreamDefaultController<Uint8Array>[] = [];
    const pending = Array.from({ length: MAX_BODIES_IN_FLIGHT }, (_, index) =>
      harness?.call("PUT", `${API}/changesets/${id}/media/media/a/b/p${index}.png`, {
        type: "image/png",
        body: new ReadableStream<Uint8Array>({ start: (controller) => void controllers.push(controller) }),
      }),
    );
    await new Promise((done) => setTimeout(done, 20));
    const refused = await harness.call("PUT", `${API}/changesets/${id}/media/media/a/b/extra.png`, { body: pngFile(4, 3), type: "image/png" });
    expect([refused.status, refused.body?.error?.code, refused.headers.get("retry-after")]).toEqual([503, "busy", "5"]);
    for (const controller of controllers) controller.close();
    await Promise.all(pending);
    expect((await harness.call("PUT", `${API}/changesets/${id}/media/media/a/b/extra.png`, { body: pngFile(4, 3), type: "image/png" })).status).toBe(200);
  });

  it("answers 503 busy, with Retry-After, while another process holds the data folder's lock longer than a change waits for it", async () => {
    harness = await createHarness();
    const { config } = harness.deps.services;
    // The same folders, with a short wait for the lock (15 s on the server).
    const store = await createFsStore({ ...config, lockWaitMs: 60 });
    const services = { ...harness.deps.services, store, changesets: changesetRepo(store.data), publishes: publishRepo(store.data) };
    writeFileSync(join(config.dataDir, "lock"), JSON.stringify({ pid: process.ppid, at: Date.now(), token: "the owner's publish" }));
    const request = new Request(`${ORIGIN}${API}/changesets`, {
      method: "POST",
      headers: { authorization: `Bearer ${harness.agentKey}`, "content-type": "application/json", "x-forwarded-for": ADDRESS },
      body: JSON.stringify({ note: "Made while the owner publishes" }),
    });
    const response = await handleRequest(request, { services, limiters: harness.deps.limiters });
    expect([response.status, response.headers.get("retry-after")]).toEqual([503, "5"]);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe("busy");
    expect(await services.changesets.summaries()).toEqual([]);
  });

  it("refuses a list of 524,000 numbers, and one key holding such a list, with one problem each, quickly and in a small answer", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness, "Shapes");
    for (const json of [{ facts: new Array(524_000).fill(0) }, { formats: { _: new Array(524_000).fill(0) } }]) {
      const reply = await harness.call("PUT", `${API}/changesets/${id}/content/collections/x.json`, { json });
      expect([reply.status, reply.body?.error?.code, reply.body?.error?.problems?.length]).toEqual([422, "invalid_record", 1]);
      expect(reply.text.length).toBeLessThan(2000);
    }
  });

  it("returns at most a hundred problems, each message cut, with how many there were", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness, "Many problems");
    const json = { facts: Array.from({ length: 1500 }, () => 0) };
    const reply = await harness.call("PUT", `${API}/changesets/${id}/content/collections/x.json`, { json });
    expect(reply.body?.error?.problems?.length).toBeLessThanOrEqual(MAX_PROBLEMS);
    expect(reply.body?.error?.problemCount).toBeGreaterThan(MAX_PROBLEMS);
  });
});

describe("methods and addresses", () => {
  it("answers 405 to a method the API never takes, with the ones it does, to a caller with a key", async () => {
    harness = await createHarness();
    for (const method of ["PATCH", "OPTIONS", "HEAD", "PROPFIND"]) {
      const reply = await harness.call(method, `${API}/status`);
      expect(reply.status).toBe(405);
      expect(reply.headers.get("allow")).toBe("GET, POST, PUT, DELETE");
    }
  });

  it("answers 405 to a method an address does not take, naming those it does", async () => {
    harness = await createHarness();
    const reply = await harness.call("DELETE", `${API}/status`);
    expect(reply.status).toBe(405);
    expect(reply.headers.get("allow")).toBe("GET");
  });

  it.each([`${API}/nothing`, `${API}/status/`, `${API}/`, `${API}/changesets/a/b`, "/api/agent/v2/status"])("answers 404 to %s", async (path) => {
    harness = await createHarness();
    const reply = await harness.call("GET", path);
    expect(reply.status).toBe(404);
  });

  it("answers every /api address outside /api/agent/v1 with the bare 404, whatever the key", async () => {
    harness = await createHarness();
    const reply = await harness.call("GET", "/api/other");
    expect(reply.text).toBe("Not Found");
  });
});

describe("every response", () => {
  it("is JSON, never cached, loads and frames nothing, and carries no CORS header, even for a cross-site request", async () => {
    harness = await createHarness();
    const replies = [
      await harness.call("GET", `${API}/status`, { headers: { origin: "https://evil.example" } }),
      await harness.call("GET", `${API}/status`, { key: null, headers: { origin: "https://evil.example" } }),
      await harness.call("GET", `${API}/nothing`),
    ];
    for (const reply of replies) {
      expect(reply.headers.get("content-type")).toBe("application/json; charset=utf-8");
      expect(reply.headers.get("cache-control")).toBe("no-store");
      expect(reply.headers.get("x-content-type-options")).toBe("nosniff");
      expect(reply.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
      expect([...reply.headers.keys()].filter((name) => name.startsWith("access-control-"))).toEqual([]);
      expect(reply.headers.get("set-cookie")).toBeNull();
    }
  });

  it("names no file-system path and no stack in an error, even an unexpected one", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness);
    // A changeset.json damaged by hand: the request fails inside the API.
    const { writeFileSync } = await import("node:fs");
    writeFileSync(join(harness.root, "data", "changesets", id, "changeset.json"), "{}");
    const reply = await harness.call("GET", `${API}/changesets/${id}`);
    expect(reply.status).toBe(500);
    expect(reply.body?.error?.code).toBe("internal_error");
    expect(reply.text).not.toContain(harness.root);
    expect(reply.text).not.toMatch(/\bat\s|\.ts:|[A-Za-z]:\\/u);
  });
});

describe("the audit log", () => {
  it("has a line for every request that changes anything, with the key's name and no body", async () => {
    harness = await createHarness();
    const id = await newChangesetIn(harness, "A note that is not logged");
    await harness.call("GET", `${API}/changesets/${id}`);
    await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: { secret: "never logged" } });
    const lines = auditLines();
    expect(lines.map((line) => [line.method, line.outcome, line.status])).toEqual([
      ["POST", "ok", 201],
      ["PUT", "invalid_record", 422],
    ]);
    expect(lines[0]).toMatchObject({ role: "agent", changeset: id, publish: null, address: "203.0.113.10" });
    expect(lines[0]?.key).toMatch(/^[0-9a-f]{8}$/u);
    const text = JSON.stringify(lines);
    expect(text).not.toContain(harness.agentKey);
    expect(text).not.toContain("never logged");
    expect(text).not.toContain("A note that is not logged");
  });

  it("answers a change whose line cannot be written all the same, and says so in the server's log", async () => {
    harness = await createHarness();
    // A folder where the log should be: no line can be appended to it.
    mkdirSync(join(harness.root, "data", "audit.jsonl"));
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const reply = await harness.call("POST", `${API}/changesets`, { json: { note: "Made with no audit line" } });
      expect(reply.status).toBe(201);
      expect(logged).toHaveBeenCalledWith("agent API: the audit log could not be written", expect.objectContaining({ code: "EISDIR" }));
    } finally {
      logged.mockRestore();
    }
    expect((await harness.call("GET", `${API}/changesets`)).body?.data.changesets).toHaveLength(1);
  });
});
