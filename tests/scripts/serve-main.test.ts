// scripts/serve.ts's main() as the owner runs it: its arguments and environment, the project's folders, the front and
// two server processes (stand-ins for next start, tests/scripts/fixtures/fake-next-start.mjs, which answer from the
// project's public/ as the site does), and what a publish sets going: the marker moves, a new process is checked and
// switched in, a revert that takes a photograph away empties the image cache, a publish the new process cannot serve is
// rolled back with its changeset rejected, and the stop ends every process. The site password's own credentials, the
// putting back of a half-applied publish and the sweep of published uploads' copies at the start are wired too. The
// publishes go through the agent API's handler on the same folders, as the owner's key would send them.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sha256Hex } from "@/lib/security/secrets";
import { main } from "../../scripts/serve";
import { BACKEND_HOST, portIsFree } from "../../scripts/lib/serve/backend";
import { API, createHarness, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "../agent-api/harness";
import { pngFile } from "../agent-api/media-files";

const FAKE = fileURLToPath(new URL("./fixtures/fake-next-start.mjs", import.meta.url));
const HERO = "media/brand-z/brand-z-collection-1/hero.png";

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, BACKEND_HOST, () => done()));
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((done) => server.close(() => done()));
  return port;
}

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

async function waitFor(what: string, test: () => Promise<boolean>, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await test().catch(() => false)) return;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${what}`);
}

let harness: Harness;
let ports: { front: number; first: number; second: number };
let stop: AbortController;
let running: Promise<number> | null;
let lines: string[];

beforeEach(async () => {
  harness = await createHarness();
  mkdirSync(join(harness.root, ".next", "cache", "images"), { recursive: true });
  writeFileSync(join(harness.root, ".next", "BUILD_ID"), "test-build");
  writeFileSync(join(harness.root, ".next", "cache", "images", "kept.webp"), "an optimized photograph");
  ports = { front: await freePort(), first: await freePort(), second: await freePort() };
  stop = new AbortController();
  running = null;
  lines = [];
});

afterEach(async () => {
  stop.abort();
  await running;
  harness.cleanup();
});

function serve(env: Readonly<Record<string, string>> = {}): void {
  const argv = [`--port=${ports.front}`, `--backends=${ports.first},${ports.second}`, "--poll=100", "--host=localhost"];
  running = main(argv, { PATH: process.env.PATH, AGENT_DATA_DIR: join(harness.root, "data"), SITE_STAGE: "review", ...env }, {
    root: harness.root,
    backendCommand: (port) => [process.execPath, FAKE, String(port)],
    stop: stop.signal,
    out: (text) => lines.push(text),
    err: (text) => lines.push(text),
  });
}

const front = (path = "/", headers: Readonly<Record<string, string>> = {}) => fetch(`http://${BACKEND_HOST}:${ports.front}${path}`, { headers, redirect: "manual" });
const servingFrom = async (port: number): Promise<boolean> => (await front()).headers.get("x-port") === String(port);
const logged = (text: string): boolean => lines.some((line) => line.includes(text));

async function submittedUpload(collection = "brand-z-collection-1"): Promise<string> {
  const id = await newChangesetIn(harness, `Upload ${collection}`);
  const hero = `media/brand-z/${collection}/hero.png`;
  await harness.call("PUT", `${API}/changesets/${id}/media/${hero}`, { body: pngFile(64, 48), type: "image/png" });
  await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
  await harness.call("PUT", `${API}/changesets/${id}/content/collections/${collection}.json`, {
    json: placeholderCollection(collection, "brand-z", { src: `/${hero}`, width: 64, height: 48 }),
  });
  const submitted = await harness.call("POST", `${API}/changesets/${id}/submit`);
  if (submitted.status !== 200) throw new Error(`submit failed: ${submitted.text}`);
  return id;
}

async function published(id: string): Promise<string> {
  const reply = await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey });
  if (reply.status !== 200) throw new Error(`publish failed: ${reply.text}`);
  return reply.body?.data.publish.id as string;
}

describe("npm run serve", { timeout: 120_000 }, () => {
  it("serves through the front, switches to a checked new process for a publish, empties the image cache for a revert, and stops", async () => {
    serve();
    await waitFor("the first server process", () => servingFrom(ports.first));
    expect(["127.0.0.1", "::1"]).toContain((await front()).headers.get("x-seen-for"));

    const publish = await published(await submittedUpload());
    await waitFor("the switch to the second server process", () => servingFrom(ports.second));
    expect(logged(`switched to ${ports.second}`)).toBe(true);
    expect((await front(`/${HERO}`)).status).toBe(200);
    await waitFor("the first process to stop", () => portIsFree(ports.first));
    expect(existsSync(join(harness.root, ".next", "cache", "images", "kept.webp"))).toBe(true);

    expect((await harness.call("POST", `${API}/publishes/${publish}/revert`, { key: harness.ownerKey })).status).toBe(200);
    await waitFor("the switch back to the first port", () => servingFrom(ports.first));
    expect(existsSync(join(harness.root, ".next", "cache", "images"))).toBe(false);
    expect(logged("emptied the image optimizer's cache")).toBe(true);
    expect((await front(`/${HERO}`)).status).toBe(404);

    stop.abort();
    expect(await running).toBe(0);
    running = null;
    for (const port of [ports.front, ports.first, ports.second]) expect(await portIsFree(port)).toBe(true);
    expect(logged("stopping")).toBe(true);
  });

  it("rolls back a publish the new process cannot serve, rejects its changeset with the reason, and goes on serving", async () => {
    serve();
    await waitFor("the first server process", () => servingFrom(ports.first));
    const id = await submittedUpload("brand-z-broken");
    await published(id);
    await waitFor("the changeset's rejection", async () => (await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset.state === "rejected");
    const changeset = (await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset;
    expect(changeset.decision).toMatchObject({ kind: "rejected", by: { key: "supervisor" }, reason: expect.stringMatching(/did not show it: the new server process failed its check: \/collections\/brand-z-broken answered 500/u) });
    expect(existsSync(join(harness.root, "content", "collections", "brand-z-broken.json"))).toBe(false);
    expect(existsSync(join(harness.root, "public", "media", "brand-z", "brand-z-broken"))).toBe(false);
    expect(await servingFrom(ports.first)).toBe(true);
    await waitFor("the second process to stop", () => portIsFree(ports.second));
  });

  it.each([
    ["the browser's own prompt", { SITE_ACCESS_PASSWORD_SHA256: sha256Hex("not the password") }],
    ["the password page", { SITE_PASSWORD: "fake-password-of-this-test" }],
  ])("with %s on, checks a new process with credentials of its own, which the visitor never has", async (_label, password) => {
    serve(password);
    await waitFor("the first server process", async () => (await front()).headers.get("x-port") === String(ports.first));
    expect((await front()).status).toBe(401);
    await published(await submittedUpload());
    await waitFor("the switch to the second server process", async () => (await front()).headers.get("x-port") === String(ports.second));
    expect(logged("rolling back")).toBe(false);
  });

  it("puts back a publish left half applied, and drops the copies a published changeset still holds, before it serves", async () => {
    const id = await submittedUpload();
    await published(id);
    await harness.deps.services.changesets.writeFile(id, HERO, pngFile(64, 48));
    const left = { id: "pub-0123456789abcdef01234567", kind: "publish", changeset: null, reverts: null, at: "2026-11-19T15:00:00.000Z", by: { role: "owner", key: "cli" } };
    await harness.deps.services.publishes.save({ ...left, state: "applying", sequence: null, files: [], revertedBy: null, note: null } as Parameters<typeof harness.deps.services.publishes.save>[0]);
    serve();
    await waitFor("the first server process", () => servingFrom(ports.first));
    expect(logged("put back publish pub-0123456789abcdef01234567")).toBe(true);
    expect(logged("dropped the copies of the uploads of 1 published changeset")).toBe(true);
    expect(await harness.deps.services.changesets.holdsUploads(id)).toBe(false);
    expect((await harness.deps.services.publishes.get(left.id))?.state).toBe("failed");
  });

  it("says so when another process holds its port, and stops the server process it had started", async () => {
    const holder = createServer();
    await new Promise<void>((done) => holder.listen(ports.front, "localhost", () => done()));
    try {
      serve();
      expect(await running).toBe(1);
      running = null;
      expect(logged(`the site cannot listen on port ${ports.front}`)).toBe(true);
      expect(await portIsFree(ports.first)).toBe(true);
    } finally {
      await new Promise<void>((done) => holder.close(() => done()));
    }
  });

  it("refuses an argument it does not know, and a project with no production build, saying why", async () => {
    expect(await main(["--porch=3000"], {}, { root: harness.root, out: (text) => lines.push(text), err: (text) => lines.push(text) })).toBe(1);
    expect(logged("unknown argument --porch=3000")).toBe(true);
    const unbuilt = await createHarness();
    try {
      expect(await main([], {}, { root: unbuilt.root, out: (text) => lines.push(text), err: (text) => lines.push(text) })).toBe(1);
      expect(logged("there is no production build: run npm run build first")).toBe(true);
    } finally {
      unbuilt.cleanup();
    }
  });
});
