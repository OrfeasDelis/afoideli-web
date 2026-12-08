// The health address, which proxy.ts answers before the site password, so that an uptime check needs no password:
// 200 «ok» only when this server process can serve its pages, else 503 and one line of why. By the owner's decision the
// site fails closed: content that fails its check stops every page (lib/content/sources/json.ts keeps the failed load)
// rather than show part of it, and this is where the server says so. A server in that state
// stays up and answers every page with an error, so a check of the port alone, or of robots.txt or a photograph, which
// do not read content, would find nothing wrong.
//
// The pages can be served when the environment is valid (lib/env.ts: an invalid one fails every page), the server runs
// the stage and the preview switch its build was made with (lib/stage-guard.ts: the locale layout refuses otherwise),
// and the content passes the check the pages' loader runs at that stage (lib/content/sources: the same files, read the
// same way, as npm run content:check reads them). The verdict is reached once per server process, on the first request
// for it, as the pages read their content once: a fault found or fixed afterwards on disk shows with the next process,
// as it does on the pages. A read that failed (the folder or the list could not be read at all, too many open files say)
// is no verdict on the content: it is answered, and the next request checks again, as the pages read again. Its one
// line in the log names what failed; the answer names no file, value or setting.
import { join } from "node:path";
import type { Stage } from "../content/constants.ts";
import { summarize, type Problem } from "../content/problems.ts";
import { readContentDir } from "../content/sources/files.ts";
import { checkContent } from "../content/sources/load.ts";
import { mediaManifestFiles, readMediaManifest } from "../content/sources/media-manifest.ts";
import { parseEnv, type Env } from "../env.ts";
import { builtSwitch, type Environment } from "../preview.ts";
import { stageMismatch } from "../stage-guard.ts";

/** The address an uptime check asks: plain words that no page of the site uses. */
export const HEALTH_PATH = "/healthz";

export type HealthReason = "environment" | "stage" | "content";
export type HealthVerdict = { readonly ok: true } | { readonly ok: false; readonly reason: HealthReason };

export interface HealthDeps {
  /** The environment as the pages read it; throws when it is invalid. */
  readonly env: () => Env;
  /** The stage and preview switch the build was made with. */
  readonly built: () => Environment;
  /** What the pages' loader finds wrong with the content at a stage; throws when it cannot read it at all. */
  readonly contentProblems: (stage: Stage) => Promise<readonly Problem[]>;
  readonly log: (line: string) => void;
}

export interface HealthCheck {
  verdict(): Promise<HealthVerdict>;
}

const OK: HealthVerdict = { ok: true };

const WORDS: Readonly<Record<HealthReason, string>> = {
  environment: "the server's environment is invalid",
  stage: "the server runs another stage than its build",
  content: "the content fails its check",
};

/** What to do about each reason, for the line in the log. */
const NEXT_STEP: Readonly<Record<HealthReason, string>> = {
  environment: "correct the environment file, then restart the server",
  stage: "build again with the server's SITE_STAGE, DS_PREVIEW and MEDIA_BASE_URL, or run it with the build's, then restart",
  content: "run npm run content:check -- --stage=<the server's stage>, fix or restore the file it names, then restart the server",
};

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** A verdict, why, and whether it holds for the process (false for a read that failed, which the next request tries again). */
interface Reached {
  readonly verdict: HealthVerdict;
  readonly detail: string;
  readonly kept: boolean;
}

async function reach(deps: HealthDeps): Promise<Reached> {
  let env: Env;
  try {
    env = deps.env();
  } catch (error) {
    return { verdict: { ok: false, reason: "environment" }, detail: messageOf(error), kept: true };
  }
  const mismatch = stageMismatch(deps.built(), env);
  if (mismatch !== null) return { verdict: { ok: false, reason: "stage" }, detail: mismatch, kept: true };
  try {
    const problems = await deps.contentProblems(env.SITE_STAGE);
    return problems.length === 0 ? { verdict: OK, detail: "", kept: true } : { verdict: { ok: false, reason: "content" }, detail: summarize(problems), kept: true };
  } catch (error) {
    return { verdict: { ok: false, reason: "content" }, detail: messageOf(error), kept: false };
  }
}

export function createHealthCheck(deps: HealthDeps): HealthCheck {
  let reached: Promise<HealthVerdict> | null = null;
  return {
    verdict() {
      if (reached !== null) return reached;
      const attempt = reach(deps).then(({ verdict, detail, kept }) => {
        if (!verdict.ok) deps.log(`health: the server answers no page: ${WORDS[verdict.reason]} (${detail}); ${NEXT_STEP[verdict.reason]}`);
        if (!kept && reached === attempt) reached = null;
        return verdict;
      });
      reached = attempt;
      return attempt;
    },
  };
}

/**
 * The checks of the project at `root`, as the pages make them: the process's environment, the build's switch, content/
 * and the picture list (generated/media-manifest.json), never public/.
 */
export function healthDepsAt(root: string, log: (line: string) => void = (line) => console.error(line)): HealthDeps {
  return {
    env: () => parseEnv(process.env),
    built: builtSwitch,
    contentProblems: async (stage) => {
      const [files, manifest] = await Promise.all([readContentDir(join(root, "content")), readMediaManifest(join(root, "generated", "media-manifest.json"))]);
      return checkContent(files, { stage, publicFiles: mediaManifestFiles(manifest) }).problems;
    },
    log,
  };
}

export interface HealthAnswer {
  readonly status: number;
  /** One line; empty for HEAD. */
  readonly body: string;
  /** The methods the address takes, on a 405. */
  readonly allow?: string;
}

const READS: ReadonlySet<string> = new Set(["GET", "HEAD"]);

/** The answer to a method the health address does not take, or null for GET and HEAD, which read the verdict. */
export function healthRefusal(method: string): HealthAnswer | null {
  return READS.has(method.toUpperCase()) ? null : { status: 405, body: "Method Not Allowed", allow: "GET, HEAD" };
}

/** The answer to a GET or a HEAD of the health address: 200 «ok», or 503 and why, in one line (none for HEAD). */
export function healthAnswer(method: string, verdict: HealthVerdict): HealthAnswer {
  const words = verdict.ok ? "ok" : `unavailable: ${WORDS[verdict.reason]}`;
  return { status: verdict.ok ? 200 : 503, body: method.toUpperCase() === "HEAD" ? "" : words };
}
