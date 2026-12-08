// One publish from start to finish, through the agent API and npm run serve, on the layout planned for the owner's
// server: a release whose content/ and public/media are links into a shared folder outside every release, which also
// holds the agent's data folder. The agent uploads a photograph and a collection that names it, validates and submits;
// the owner publishes; npm run serve checks a new server process and switches to it; the collection's page shows the
// collection, and Next.js serves its photograph through the linked folder, directly and through the image optimizer;
// the owner reverts, and the page and the photograph are gone again. The release is this checkout's build seen through
// links (its code, .next, node_modules) with its own scripts/serve.ts, a copy of content/ and of the picture list
// (generated/), and the pictures hard-linked; nothing of the checkout is written but .next/cache. Requests only, in one
// engine. Ports: E2E_SERVE_PORT and the two after it (3141 to 3143 by default). Run after npm run build, in a checkout
// that holds public/media: the agent API checks a changeset against the pictures on its disk (docs/agent-api.md).
//
// The site shows a picture only when its picture list names it (lib/content/sources/media-manifest.ts), and the API adds
// nothing to the list (a later change will: docs/agent-api.md, "Pictures"), so it refuses a record naming a picture the
// list lacks. So the release's own list names the photograph before the agent uploads it, as npm run media:manifest
// names a picture an import writes; the API's upload, publish, switch and revert are what this test proves.
import { spawn, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { copyFileSync, cpSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { pathFor } from "../../lib/content/routes.ts";
import { formatMediaManifest, parseMediaManifest } from "../../lib/content/sources/media-manifest.ts";
import { imageSize } from "../../lib/content/sources/image-size.ts";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const FRONT = Number(process.env.E2E_SERVE_PORT ?? "3141");
const ORIGIN = `http://localhost:${FRONT}`;
const API = `${ORIGIN}/api/agent/v1`;
/** What the release does not take from the checkout through a link: its own content/, picture list, public/ and scripts/, no git and no settings. */
const OWN = new Set(["content", "generated", "public", "scripts", ".git", ".agent-data", "test-results"]);

interface Release {
  readonly base: string;
  readonly release: string;
  readonly shared: string;
}

/** The pictures of public/media as hard links in `to` (a copy where the disk takes no link): no picture is copied twice. */
function linkTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) linkTree(source, target);
    else if (entry.isFile()) {
      try {
        linkSync(source, target);
      } catch {
        copyFileSync(source, target);
      }
    }
  }
}

function releaseLayout(): Release {
  const base = mkdtempSync(join(tmpdir(), "agent-publish-"));
  const release = join(base, "releases", "r1");
  const shared = join(base, "shared");
  mkdirSync(join(release, "public"), { recursive: true });
  mkdirSync(join(release, "scripts"), { recursive: true });
  cpSync(join(REPO, "content"), join(shared, "content"), { recursive: true });
  cpSync(join(REPO, "generated"), join(release, "generated"), { recursive: true });
  linkTree(join(REPO, "public", "media"), join(shared, "media"));
  for (const entry of readdirSync(REPO)) {
    if (!OWN.has(entry) && !entry.startsWith(".env")) symlinkSync(join(REPO, entry), join(release, entry));
  }
  for (const entry of readdirSync(join(REPO, "public"))) {
    if (entry !== "media") symlinkSync(join(REPO, "public", entry), join(release, "public", entry));
  }
  symlinkSync(join(shared, "content"), join(release, "content"));
  symlinkSync(join(shared, "media"), join(release, "public", "media"));
  // Its own copy of the script, so that the script serves the release it lies in (scripts/serve.ts, ROOT).
  copyFileSync(join(REPO, "scripts", "serve.ts"), join(release, "scripts", "serve.ts"));
  symlinkSync(join(REPO, "scripts", "lib"), join(release, "scripts", "lib"));
  return { base, release, shared };
}

/** The stage, preview switch and picture store the build was made with, which the server must run with (lib/stage-guard.ts). */
function buildEnv(): Record<string, string> {
  const files = JSON.parse(readFileSync(join(REPO, ".next", "required-server-files.json"), "utf8")) as { config: { env: Record<string, string> } };
  return Object.fromEntries(["SITE_STAGE", "DS_PREVIEW", "MEDIA_BASE_URL"].flatMap((key) => (files.config.env[key] ? [[key, files.config.env[key]]] : [])));
}

/** The release's picture list with one more picture in it, as npm run media:manifest would list a file of these bytes. */
function listPicture(release: string, path: string, bytes: Uint8Array): void {
  const file = join(release, "generated", "media-manifest.json");
  const list = parseMediaManifest(readFileSync(file, "utf8"), file);
  const pixels = imageSize(bytes);
  const entry = { path, bytes: bytes.length, width: pixels?.width ?? null, height: pixels?.height ?? null, sha256: createHash("sha256").update(bytes).digest("hex"), rights: [] };
  writeFileSync(file, formatMediaManifest({ files: [...list.files, entry] }));
}

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

async function waitFor(what: string, test: () => Promise<boolean>, timeoutMs: number, output: () => string): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await test().catch(() => false)) return;
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${what}; npm run serve wrote:\n${output().slice(-4000)}`);
}

test("an upload published through the agent API and npm run serve on the server's layout, shown, then reverted", async ({ browserName }) => {
  test.skip(browserName !== "chromium", "Requests only: one engine is enough");
  test.setTimeout(420_000);
  expect(existsSync(join(REPO, ".next", "BUILD_ID")), "run npm run build first").toBe(true);
  const layout = releaseLayout();
  const agentKey = randomBytes(32).toString("base64url");
  const ownerKey = randomBytes(32).toString("base64url");
  const digest = (key: string): string => createHash("sha256").update(key).digest("hex");
  const environment: NodeJS.ProcessEnv = { ...process.env };
  for (const key of ["SITE_STAGE", "DS_PREVIEW", "MEDIA_BASE_URL", "SITE_ACCESS_PASSWORD_SHA256", "SITE_PASSWORD", "AGENT_DATA_DIR"]) delete environment[key];
  Object.assign(environment, buildEnv(), { AGENT_API_KEY_SHA256: digest(agentKey), OWNER_API_KEY_SHA256: digest(ownerKey), AGENT_DATA_DIR: join(layout.shared, "agent-data") });
  let output = "";
  const serve: ChildProcess = spawn(process.execPath, [join(layout.release, "scripts", "serve.ts"), `--port=${FRONT}`, `--backends=${FRONT + 1},${FRONT + 2}`, "--poll=200"], {
    cwd: layout.release,
    env: environment,
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const stream of [serve.stdout, serve.stderr]) stream?.on("data", (chunk: Buffer) => (output += chunk.toString("utf8")));
  const exited = new Promise<number | null>((done) => serve.once("exit", (code) => done(code)));
  const call = async (method: string, path: string, key: string, body?: { json?: unknown; bytes?: Uint8Array<ArrayBuffer>; type?: string }) => {
    const headers: Record<string, string> = { authorization: `Bearer ${key}` };
    if (body?.type !== undefined) headers["content-type"] = body.type;
    else if (body?.json !== undefined) headers["content-type"] = "application/json";
    const response = await fetch(`${API}${path}`, { method, headers, body: body?.bytes ?? (body?.json === undefined ? undefined : JSON.stringify(body.json)) });
    const text = await response.text();
    return { status: response.status, text, data: (JSON.parse(text) as { data?: Record<string, unknown> }).data ?? {} };
  };
  try {
    await waitFor("Home through npm run serve", async () => (await fetch(ORIGIN, { redirect: "manual" })).status === 200, 180_000, () => output);

    // The agent: a photograph, and a collection like one of the site's, under a new name, that names it.
    const collections = readdirSync(join(layout.shared, "content", "collections")).filter((name) => name.endsWith(".json")).sort();
    const model = collections
      .map((name) => JSON.parse(readFileSync(join(layout.shared, "content", "collections", name), "utf8")) as Record<string, unknown> & { brand: string; media: Record<string, Record<string, unknown>> })
      .find((record) => typeof record.media.hero?.src === "string");
    if (model === undefined) throw new Error("no collection with a hero photograph to model the upload on");
    const id = `${model.brand}-agent-publish-test`;
    const photoPath = `media/${model.brand}/${id}/hero.png`;
    const photo = new Uint8Array(await sharp({ create: { width: 1200, height: 800, channels: 3, background: { r: 150, g: 140, b: 120 } } }).png().toBuffer());
    // The picture list names the photograph, as it names every picture the site shows; the server reads the list when it
    // starts, so the new process npm run serve starts after the publish reads it with the photograph in it.
    listPicture(layout.release, `/${photoPath}`, photo);
    const name = "Agent publish test";
    const image = (slot: Record<string, unknown>) => ({ ...slot, src: `/${photoPath}`, width: 1200, height: 800 });
    const record = { ...model, id, slug: id, name, media: { ...model.media, card: image(model.media.card ?? {}), hero: image(model.media.hero ?? {}) } };
    const address = `${ORIGIN}${pathFor("collection", id, "el")}`;
    expect((await fetch(address, { redirect: "manual" })).status).toBe(404);

    const changeset = (await call("POST", "/changesets", agentKey, { json: { note: "End-to-end publish test" } })).data.changeset as { id: string };
    const upload = await call("PUT", `/changesets/${changeset.id}/media/${photoPath}`, agentKey, { bytes: photo, type: "image/png" });
    expect(upload.status, upload.text).toBe(200);
    const put = await call("PUT", `/changesets/${changeset.id}/content/collections/${id}.json`, agentKey, { json: record });
    expect(put.status, put.text).toBe(200);
    const validation = await call("POST", `/changesets/${changeset.id}/validate`, agentKey);
    expect(validation.data.ok, validation.text).toBe(true);
    expect((await call("POST", `/changesets/${changeset.id}/submit`, agentKey)).status).toBe(200);

    // The owner publishes; npm run serve shows it from a new server process.
    const published = await call("POST", `/changesets/${changeset.id}/publish`, ownerKey);
    expect(published.status, published.text).toBe(200);
    const publish = published.data.publish as { id: string };
    expect(existsSync(join(layout.shared, photoPath))).toBe(true);
    expect(existsSync(join(layout.shared, "content", "collections", `${id}.json`))).toBe(true);
    await waitFor("the published collection's page", async () => (await fetch(address, { redirect: "manual" })).status === 200, 180_000, () => output);
    const page = await (await fetch(address)).text();
    expect(page).toContain(name);
    expect(page.includes(`/${photoPath}`) || page.includes(encodeURIComponent(`/${photoPath}`))).toBe(true);
    const served = await fetch(`${ORIGIN}/${photoPath}`);
    expect(served.status).toBe(200);
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(photo);
    const optimized = await fetch(`${ORIGIN}/_next/image?url=${encodeURIComponent(`/${photoPath}`)}&w=640&q=75`);
    expect(optimized.status).toBe(200);
    expect(optimized.headers.get("content-type")).toMatch(/^image\//u);
    expect(output).toMatch(/switched to \d+/u);

    // The owner reverts; the page and the photograph go.
    const reverted = await call("POST", `/publishes/${publish.id}/revert`, ownerKey);
    expect(reverted.status, reverted.text).toBe(200);
    await waitFor("the reverted collection's page to go", async () => (await fetch(address, { redirect: "manual" })).status === 404, 180_000, () => output);
    expect((await fetch(`${ORIGIN}/${photoPath}`)).status).toBe(404);
    expect((await fetch(`${ORIGIN}/_next/image?url=${encodeURIComponent(`/${photoPath}`)}&w=640&q=75`)).status).not.toBe(200);
    expect(existsSync(join(layout.shared, photoPath))).toBe(false);
    expect(output).toContain("emptied the image optimizer's cache");

    // Nothing reached the checkout.
    expect(existsSync(join(REPO, "content", "collections", `${id}.json`))).toBe(false);
    expect(existsSync(join(REPO, "public", photoPath))).toBe(false);
  } finally {
    serve.kill("SIGTERM");
    const code = await Promise.race([exited, sleep(60_000).then(() => "still running")]);
    if (code === "still running") serve.kill("SIGKILL");
    rmSync(layout.base, { recursive: true, force: true });
    expect(code, output.slice(-2000)).toBe(0);
  }
});
