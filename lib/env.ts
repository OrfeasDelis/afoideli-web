// The environment (SITE_PLAN.md 4.3), validated with Zod at the boundary. SITE_URL is the site's origin, required in
// production for absolute canonical, hreflang and sitemap addresses; SITE_STAGE is review by default (2.8); CONTENT_SOURCE
// names the adapter (json is the only one in this iteration); DS_PREVIEW turns the preview route on, by default in the
// review stage only, and never in production, where the route would show review-only supplier imagery.
//
// The agent API (lib/agent-api, docs/agent-api.md) and the site password (proxy.ts) are set by SHA-256 digests only, never
// by a key or a password: AGENT_API_KEY_SHA256 and OWNER_API_KEY_SHA256 (with neither, the API answers 404),
// SITE_ACCESS_PASSWORD_SHA256 (unset, the site is open) and SITE_ACCESS_SUPERVISOR_SHA256, which npm run serve sets for its
// own checks of a new server process and nobody else should. AGENT_DATA_DIR moves the API's data folder (by default
// <project>/.agent-data). An invalid digest is reported without the value it was given: the usual mistake is to paste
// the key or the password itself, which must not reach a log.
import { z } from "zod";
import { STAGES } from "./content/constants.ts";
import type { Stage } from "./content/constants.ts";
import { SHA256_HEX_PATTERN } from "./security/secrets.ts";

export interface Env {
  readonly SITE_URL: string | null;
  readonly SITE_STAGE: Stage;
  readonly CONTENT_SOURCE: "json";
  readonly DS_PREVIEW: boolean;
  readonly AGENT_API_KEY_SHA256: string | null;
  readonly OWNER_API_KEY_SHA256: string | null;
  readonly SITE_ACCESS_PASSWORD_SHA256: string | null;
  readonly SITE_ACCESS_SUPERVISOR_SHA256: string | null;
  readonly AGENT_DATA_DIR: string | null;
}

/** The variables that hold a digest; an error never repeats their value. */
const DIGESTS = ["AGENT_API_KEY_SHA256", "OWNER_API_KEY_SHA256", "SITE_ACCESS_PASSWORD_SHA256", "SITE_ACCESS_SUPERVISOR_SHA256"] as const;
const UNECHOED: ReadonlySet<string> = new Set(DIGESTS);

const digest = () =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() !== "" ? value.trim().toLowerCase() : undefined),
    z.string().regex(SHA256_HEX_PATTERN, { error: "must be a SHA-256 digest: 64 hexadecimal digits, as npm run agent:keygen prints them" }).optional(),
  );

const FLAGS: Readonly<Record<string, boolean>> = { on: true, true: true, "1": true, off: false, false: false, "0": false };

const blankToUndefined = (value: unknown): unknown => (typeof value === "string" && value.trim() === "" ? undefined : value);

function isOrigin(value: string): boolean {
  // Zod runs this refinement even after the address check failed; an unparseable value is reported once, by that check.
  if (!URL.canParse(value)) return true;
  const url = new URL(value);
  return url.pathname === "/" && url.search === "" && url.hash === "";
}

const EnvSchema = z
  .object({
    SITE_URL: z.preprocess(
      blankToUndefined,
      z
        .url({ protocol: /^https?$/, error: "must be an http or https address" })
        .refine(isOrigin, { error: "must be the site's origin, without a path, query or hash, e.g. https://www.example.gr" })
        .optional(),
    ),
    SITE_STAGE: z.preprocess(blankToUndefined, z.enum(STAGES, { error: `must be one of ${STAGES.join(", ")}` }).default("review")),
    CONTENT_SOURCE: z.preprocess(
      blankToUndefined,
      z.enum(["json"], { error: "must be json, the only content adapter in this iteration" }).default("json"),
    ),
    DS_PREVIEW: z.preprocess(
      (value) => (typeof blankToUndefined(value) === "string" ? String(value).trim().toLowerCase() : undefined),
      z.string().refine((value) => value in FLAGS, { error: "must be on or off (true/false and 1/0 are read too)" }).optional(),
    ),
    AGENT_API_KEY_SHA256: digest(),
    OWNER_API_KEY_SHA256: digest(),
    SITE_ACCESS_PASSWORD_SHA256: digest(),
    SITE_ACCESS_SUPERVISOR_SHA256: digest(),
    AGENT_DATA_DIR: z.preprocess((value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined), z.string().optional()),
  })
  .superRefine((env, ctx) => {
    if (env.AGENT_API_KEY_SHA256 !== undefined && env.AGENT_API_KEY_SHA256 === env.OWNER_API_KEY_SHA256) {
      ctx.addIssue({ code: "custom", path: ["OWNER_API_KEY_SHA256"], message: "must differ from AGENT_API_KEY_SHA256: one key cannot hold both roles" });
    }
  })
  .superRefine((env, ctx) => {
    if (env.SITE_STAGE !== "production") return;
    if (env.SITE_URL === undefined) {
      ctx.addIssue({ code: "custom", path: ["SITE_URL"], message: "is required in the production stage: canonical, hreflang and sitemap addresses are absolute" });
    }
    if (env.DS_PREVIEW !== undefined && FLAGS[env.DS_PREVIEW] === true) {
      ctx.addIssue({ code: "custom", path: ["DS_PREVIEW"], message: "must be off in the production stage: the preview route shows review-only supplier imagery" });
    }
  });

/** Thrown when the environment is invalid; the message lists every invalid variable and what it must be. */
export class EnvError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Invalid environment:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`);
    this.name = "EnvError";
    this.issues = issues;
  }
}

export function parseEnv(source: Readonly<Record<string, string | undefined>>): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    throw new EnvError(
      result.error.issues.map((issue) => {
        const name = String(issue.path[0] ?? "environment");
        const given = source[name];
        const echo = given === undefined || given.trim() === "" || UNECHOED.has(name) ? "" : ` (got "${given}")`;
        return `${name}: ${issue.message}${echo}`;
      }),
    );
  }
  const { SITE_URL, SITE_STAGE, CONTENT_SOURCE, DS_PREVIEW, AGENT_DATA_DIR } = result.data;
  return {
    SITE_URL: SITE_URL === undefined ? null : new URL(SITE_URL).origin,
    SITE_STAGE,
    CONTENT_SOURCE,
    DS_PREVIEW: DS_PREVIEW === undefined ? SITE_STAGE === "review" : FLAGS[DS_PREVIEW] === true,
    AGENT_API_KEY_SHA256: result.data.AGENT_API_KEY_SHA256 ?? null,
    OWNER_API_KEY_SHA256: result.data.OWNER_API_KEY_SHA256 ?? null,
    SITE_ACCESS_PASSWORD_SHA256: result.data.SITE_ACCESS_PASSWORD_SHA256 ?? null,
    SITE_ACCESS_SUPERVISOR_SHA256: result.data.SITE_ACCESS_SUPERVISOR_SHA256 ?? null,
    AGENT_DATA_DIR: AGENT_DATA_DIR ?? null,
  };
}

/** The environment of this process, read and validated on every call. */
export function getEnv(): Env {
  return parseEnv(process.env);
}

export type SiteAccessEnv = Pick<Env, "SITE_ACCESS_PASSWORD_SHA256" | "SITE_ACCESS_SUPERVISOR_SHA256">;

const SiteAccessSchema = z.object({ SITE_ACCESS_PASSWORD_SHA256: digest(), SITE_ACCESS_SUPERVISOR_SHA256: digest() });

/**
 * The site password's two settings alone, for proxy.ts, which runs for every request: a setting of them that is not a
 * digest fails closed (EnvError, every request answers 500), but a wrong setting the password does not use (SITE_URL in
 * the production stage, say) does not take every page down with it, as it would through parseEnv.
 */
export function parseSiteAccessEnv(source: Readonly<Record<string, string | undefined>>): SiteAccessEnv {
  const result = SiteAccessSchema.safeParse(source);
  if (!result.success) throw new EnvError(result.error.issues.map((issue) => `${String(issue.path[0] ?? "environment")}: ${issue.message}`));
  return { SITE_ACCESS_PASSWORD_SHA256: result.data.SITE_ACCESS_PASSWORD_SHA256 ?? null, SITE_ACCESS_SUPERVISOR_SHA256: result.data.SITE_ACCESS_SUPERVISOR_SHA256 ?? null };
}
