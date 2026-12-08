// What npm run serve asks a new server process before it lets the public reach it (scripts/lib/serve/supervisor.ts): Home
// and a fixed sample of pages, and every address the new publishes touched: each record's page, each photograph or
// document they added (directly, and through the image optimizer for a photograph), and each one they took away. A page
// passes with any answer below 500 (a record hidden by the stage answers 404, which is not a fault); a file added must be
// served (200), a file taken away must not be (404). With either site password on, the checks carry npm run serve's own
// one-time credentials (SITE_ACCESS_SUPERVISOR_SHA256), which both passwords' gates take.
import { ROUTED_TYPES } from "../../../lib/content/constants.ts";
import type { RoutedType } from "../../../lib/content/constants.ts";
import { pagePath, pathFor } from "../../../lib/content/routes.ts";
import { classifyFile } from "../../../lib/content/schemas/index.ts";
import type { PublishedFile, PublishRecord } from "../../../lib/agent-api/publish-record.ts";

export type Expectation = "answers" | "present" | "absent";

export interface SmokeTarget {
  readonly path: string;
  readonly expect: Expectation;
}

export interface SmokeResult {
  readonly ok: boolean;
  readonly failures: readonly string[];
}

/** Pages every check asks for, whatever was published. */
export const FIXED_PAGES: readonly string[] = ["/", "/collections", "/brands", "/showrooms", "/contact"];

/** The width the optimizer is asked for: one of IMAGE_DEVICE_SIZES (lib/security/images.ts). */
const OPTIMIZER_WIDTH = 640;
const IMAGE_PATH = /\.(?:jpe?g|png|webp|avif)$/u;

function isRouted(type: string): type is RoutedType {
  return (ROUTED_TYPES as readonly string[]).includes(type);
}

/** The addresses a file of a publish touched; `slugOf` gives a record's slug (its own field, else its id). */
function targetsOf(file: PublishedFile, slugOf: (file: PublishedFile) => string | null): SmokeTarget[] {
  if (file.area === "media") {
    const address = `/${file.path}`;
    const expect: Expectation = file.after === null ? "absent" : "present";
    // The optimizer answers 404 for a photograph that is gone, once its cache no longer holds it (the supervisor empties
    // the cache first), so asking it checks that the cache let go of it too.
    const optimized = IMAGE_PATH.test(file.path) ? [{ path: `/_next/image?url=${encodeURIComponent(address)}&w=${OPTIMIZER_WIDTH}&q=75`, expect }] : [];
    return [{ path: address, expect }, ...optimized];
  }
  const kind = classifyFile(file.path);
  if (kind?.kind === "page") return [{ path: pagePath(kind.key, "el"), expect: "answers" }];
  if (kind?.kind === "entity" && isRouted(kind.type)) {
    const slug = slugOf(file) ?? kind.id;
    try {
      return [{ path: pathFor(kind.type, slug, "el"), expect: "answers" }];
    } catch {
      return [];
    }
  }
  if (kind?.kind === "entity" && kind.type === "story") return [{ path: pagePath("moodboard", "el"), expect: "answers" }];
  return [];
}

/** The addresses to check: the fixed pages, then those the publishes touched, each once. */
export function smokeTargets(records: readonly PublishRecord[], slugOf: (file: PublishedFile) => string | null): readonly SmokeTarget[] {
  const all = [...FIXED_PAGES.map((path): SmokeTarget => ({ path, expect: "answers" })), ...records.flatMap((record) => record.files.flatMap((file) => targetsOf(file, slugOf)))];
  const seen = new Map<string, SmokeTarget>();
  for (const target of all) seen.set(target.path, target);
  return [...seen.values()];
}

function failureOf(target: SmokeTarget, status: number | null): string | null {
  if (status === null) return `${target.path} did not answer`;
  if (status >= 500) return `${target.path} answered ${status}`;
  if (target.expect === "present" && status !== 200) return `${target.path} answered ${status}, not the file the publish added`;
  if (target.expect === "absent" && status !== 404) return `${target.path} answered ${status}, though the file was taken away`;
  return null;
}

export type Fetcher = (url: string, init: RequestInit) => Promise<{ readonly status: number }>;

/** Asks the server process on `origin` for every target, one after another. */
export async function runSmoke(origin: string, targets: readonly SmokeTarget[], authorization: string | null, fetcher: Fetcher = fetch): Promise<SmokeResult> {
  const failures: string[] = [];
  for (const target of targets) {
    let status: number | null = null;
    try {
      const response = await fetcher(`${origin}${target.path}`, {
        headers: authorization === null ? {} : { authorization },
        redirect: "manual",
        signal: AbortSignal.timeout(30_000),
      });
      status = response.status;
    } catch {
      status = null;
    }
    const failure = failureOf(target, status);
    if (failure !== null) failures.push(failure);
  }
  return { ok: failures.length === 0, failures };
}
