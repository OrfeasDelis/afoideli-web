// The environment (SITE_PLAN.md 4.3), validated with Zod at the boundary. SITE_URL is the site's origin, required in
// production for absolute canonical, hreflang and sitemap addresses; SITE_STAGE is review by default (2.8); CONTENT_SOURCE
// names the adapter (json is the only one in this iteration); DS_PREVIEW turns the preview route on, by default in the
// review stage only, and never in production, where the route would show review-only supplier imagery.
import { z } from "zod";
import { STAGES } from "./content/constants.ts";
import type { Stage } from "./content/constants.ts";

export interface Env {
  readonly SITE_URL: string | null;
  readonly SITE_STAGE: Stage;
  readonly CONTENT_SOURCE: "json";
  readonly DS_PREVIEW: boolean;
}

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
        return `${name}: ${issue.message}${given === undefined || given.trim() === "" ? "" : ` (got "${given}")`}`;
      }),
    );
  }
  const { SITE_URL, SITE_STAGE, CONTENT_SOURCE, DS_PREVIEW } = result.data;
  return {
    SITE_URL: SITE_URL === undefined ? null : new URL(SITE_URL).origin,
    SITE_STAGE,
    CONTENT_SOURCE,
    DS_PREVIEW: DS_PREVIEW === undefined ? SITE_STAGE === "review" : FLAGS[DS_PREVIEW] === true,
  };
}

/** The environment of this process, read and validated on every call. */
export function getEnv(): Env {
  return parseEnv(process.env);
}
