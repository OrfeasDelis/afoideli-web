// A temporary project for the agent API's handler tests: content/ holding the data layer's review fixture
// (tests/content/fixtures.ts), public/ holding one photograph, an empty data folder, and two keys generated for this run
// (never a real key; the API sees only their digests). call() sends a real Request through handleRequest, from a
// client address the test may choose; the clock is the test's to move. With `layout: "linked"` the project is a release
// laid out as on the owner's server (docs/agent-api.md): content/ and public/media are links into a shared folder
// beside the release, which also holds the data folder; `root` is then the release.
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createLimiters, handleRequest, type ApiDeps } from "@/lib/agent-api/handler";
import { createServices } from "@/lib/agent-api/index";
import { randomSecret, sha256Hex } from "@/lib/security/secrets";
import { contentFiles, writeContent, type Files } from "../content/fixtures";
import { pngFile } from "./media-files";

export const ORIGIN = "http://localhost:3000";
export const API = "/api/agent/v1";
export const ADDRESS = "203.0.113.10";
/** The photograph public/ holds: /media/brand-a/existing/photo.png, 40 by 30 pixels. */
export const EXISTING_PHOTO = "media/brand-a/existing/photo.png";

/** A value parsed from JSON, typed as JSON.parse types it: the tests assert its shape. */
export type Parsed = ReturnType<typeof JSON.parse>;

export interface Reply {
  readonly status: number;
  readonly headers: Headers;
  readonly text: string;
  /** The parsed envelope, or null when the body is not JSON. */
  readonly body: { success: boolean; data?: Parsed; error?: { code: string; message: string; problems?: Parsed[]; problemCount?: number } } | null;
}

export interface CallOptions {
  /** The key to send; null sends no Authorization header. The agent key by default. */
  readonly key?: string | null;
  readonly authorization?: string;
  readonly json?: unknown;
  readonly body?: Uint8Array | string | ReadableStream<Uint8Array>;
  readonly type?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly address?: string;
}

export interface Clock {
  readonly now: () => number;
  advance(ms: number): void;
}

export interface Harness {
  /** The project (the release, in the linked layout): content/ and public/ are read and written through it. */
  readonly root: string;
  /** Ends the worker of the whole-site checks, when they run in one. */
  closeChecks(): Promise<void>;
  /** The shared folder of the linked layout, which holds content/, media/ and the data folder; null otherwise. */
  readonly shared: string | null;
  readonly deps: ApiDeps;
  readonly agentKey: string;
  readonly ownerKey: string;
  readonly clock: Clock;
  call(method: string, path: string, options?: CallOptions): Promise<Reply>;
  cleanup(): void;
}

export interface HarnessOptions {
  readonly files?: Files;
  readonly publicFiles?: Readonly<Record<string, Uint8Array>>;
  readonly agent?: boolean;
  readonly owner?: boolean;
  /** "linked": content/ and public/media are links into a shared folder, as on the owner's server. */
  readonly layout?: "plain" | "linked";
  /** "worker": the whole-site checks run in a worker thread, as in the server process; in place by default. */
  readonly checks?: "inline" | "worker";
}

function createClock(start = Date.parse("2026-11-19T15:00:00.000Z")): Clock {
  let time = start;
  return { now: () => time, advance: (ms) => (time += ms) };
}

function bodyOf(options: CallOptions): { body?: BodyInit; type?: string } {
  if (options.json !== undefined) return { body: JSON.stringify(options.json), type: options.type ?? "application/json" };
  if (options.body !== undefined) return { body: options.body as BodyInit, type: options.type };
  return { type: options.type };
}

/** The linked layout: a release whose content/ and public/media are links into the shared folder beside it. */
function linkedLayout(base: string): { root: string; shared: string } {
  const root = join(base, "releases", "r1");
  const shared = join(base, "shared");
  mkdirSync(join(root, "public"), { recursive: true });
  for (const folder of ["content", "media"]) mkdirSync(join(shared, folder), { recursive: true });
  symlinkSync(join(shared, "content"), join(root, "content"), "junction");
  symlinkSync(join(shared, "media"), join(root, "public", "media"), "junction");
  return { root, shared };
}

export async function createHarness(options: HarnessOptions = {}): Promise<Harness> {
  const base = mkdtempSync(join(tmpdir(), "agent-api-"));
  const { root, shared } = options.layout === "linked" ? linkedLayout(base) : { root: base, shared: null };
  writeContent(root, options.files ?? contentFiles("review"));
  const publicFiles = { [EXISTING_PHOTO]: pngFile(40, 30), ...options.publicFiles };
  for (const [path, bytes] of Object.entries(publicFiles)) {
    mkdirSync(dirname(join(root, "public", path)), { recursive: true });
    writeFileSync(join(root, "public", path), bytes);
  }
  const agentKey = randomSecret();
  const ownerKey = randomSecret();
  const clock = createClock();
  const config = {
    keys: { agent: options.agent === false ? null : sha256Hex(agentKey), owner: options.owner === false ? null : sha256Hex(ownerKey) },
    stage: "review" as const,
    contentDir: join(root, "content"),
    publicDir: join(root, "public"),
    dataDir: join(shared ?? root, "data"),
  };
  const services = await createServices(config, () => new Date(clock.now()), options.checks === "worker" ? { workerRoot: process.cwd() } : {});
  const deps: ApiDeps = { services, limiters: createLimiters(clock.now) };
  const call = async (method: string, path: string, callOptions: CallOptions = {}): Promise<Reply> => {
    const { body, type } = bodyOf(callOptions);
    const key = callOptions.key === undefined ? agentKey : callOptions.key;
    const headers = new Headers({ "x-forwarded-for": callOptions.address ?? ADDRESS, ...callOptions.headers });
    if (type !== undefined) headers.set("content-type", type);
    if (callOptions.authorization !== undefined) headers.set("authorization", callOptions.authorization);
    else if (key !== null) headers.set("authorization", `Bearer ${key}`);
    const init: RequestInit & { duplex?: "half" } = { method, headers, ...(body === undefined ? {} : { body, duplex: "half" }) };
    const response = await handleRequest(new Request(`${ORIGIN}${path}`, init), deps);
    const text = await response.text();
    let parsed: Reply["body"] = null;
    try {
      parsed = JSON.parse(text) as Reply["body"];
    } catch {
      parsed = null;
    }
    return { status: response.status, headers: response.headers, text, body: parsed };
  };
  return { root, shared, deps, agentKey, ownerKey, clock, call, closeChecks: () => services.checks.close(), cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

/**
 * A brand record of [PLACEHOLDER] copy for a new brand, in review: content/ holds no record with status placeholder
 * (the API refuses one: lib/content/integrity/placeholder-records.ts), so a record whose copy is not yet written is a
 * review record with [PLACEHOLDER] copy.
 */
export function placeholderBrand(id: string): Record<string, unknown> {
  return {
    id,
    slug: id,
    status: "review",
    sources: [],
    name: `[PLACEHOLDER] Test brand ${id}`,
    summary: { el: "[PLACEHOLDER] Σύνοψη του brand", en: "[PLACEHOLDER] Brand summary" },
  };
}

/** A collection record of [PLACEHOLDER] copy of a brand, in review, whose card and hero name one photograph. */
export function placeholderCollection(id: string, brand: string, photo: { src: string | null; width: number | null; height: number | null }): Record<string, unknown> {
  const image = { ...photo, alt: { el: "[PLACEHOLDER] Εναλλακτικό κείμενο", en: "[PLACEHOLDER] Alt text" }, rights: "none" };
  return {
    id,
    slug: id,
    status: "review",
    sources: [],
    name: `[PLACEHOLDER] Test collection ${id}`,
    brand,
    summary: { el: "[PLACEHOLDER] Γραμμή της κάρτας", en: "[PLACEHOLDER] Card line" },
    intro: { el: "[PLACEHOLDER] Εισαγωγή", en: "[PLACEHOLDER] Introduction" },
    facts: [],
    keyFacts: [],
    colours: [],
    surfaces: [],
    formats: {},
    formatLegend: [],
    material: {},
    applications: [],
    thickness: [],
    formatGroups: [],
    media: { card: image, hero: image },
    downloads: [],
    enquiry: { types: ["info"] },
  };
}

/** Makes a changeset and gives its id. */
export async function newChangesetIn(harness: Harness, note = "Test changeset"): Promise<string> {
  const reply = await harness.call("POST", `${API}/changesets`, { json: { note } });
  if (reply.status !== 201) throw new Error(`could not make a changeset: ${reply.text}`);
  return reply.body?.data.changeset.id as string;
}

/** A record of the review fixture as an agent would put it: in review, since content/ holds no placeholder record. */
export function inReview<T>(record: T): T {
  return { ...(record as object), status: "review" } as T;
}
