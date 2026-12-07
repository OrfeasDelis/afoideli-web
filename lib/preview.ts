// The preview route's switch (DS_PREVIEW is on in development and review builds). The route /ds-preview/[component]
// renders unless SITE_STAGE is production or DS_PREVIEW is off; then it answers Not found.
// An empty variable counts as unset; DS_PREVIEW is read as lib/env.ts reads it (on or off, true/false and 1/0 too, in any
// case), so that a value the environment accepts never stops the build; any other value stops with the variable's name, so
// that a mistyped switch never turns the route on or off unnoticed.
//
// The switch is the build's. next.config.ts hands both variables to the build through `env`, and Next.js writes the
// build's values in place of each literal process.env.NAME read below, in the pages it prerenders and in those it
// renders on demand alike: a build made with the route off answers Not found at every address of it, and one made with
// the route on serves it, whatever environment the server runs in. Read them in no other form
// (tests/lib/preview.test.ts): a read of process.env as a whole would see the server's environment. lib/stage-guard.ts
// compares these built values with the environment the server runs in, and the site refuses to run when they differ.
import * as z from "zod";
import type { Stage } from "./content/constants.ts";

/** The environment as Node gives it: names to strings, a variable that is not set being undefined. */
export type Environment = Readonly<Record<string, string | undefined>>;

/** DS_PREVIEW's values, as lib/env.ts reads them. */
const FLAGS: Readonly<Record<string, boolean>> = { on: true, true: true, "1": true, off: false, false: false, "0": false };

const PreviewEnvironment = z.object({
  SITE_STAGE: z.enum(["review", "production"]).optional(),
  DS_PREVIEW: z
    .string()
    .transform((value) => value.trim().toLowerCase())
    .refine((value) => Object.hasOwn(FLAGS, value), { error: "must be on or off (true/false and 1/0 are read too)" })
    .optional(),
});

function unsetIfEmpty(value: string | undefined): string | undefined {
  return value === undefined || value.trim() === "" ? undefined : value;
}

/**
 * The switch's two variables as the build wrote them, and the picture store's origin the build was made with
 * (MEDIA_BASE_URL, lib/media-base.ts), which lib/stage-guard.ts holds the server to as well; under test and in scripts,
 * the process's environment.
 */
export function builtSwitch(): Environment {
  return { SITE_STAGE: process.env.SITE_STAGE, DS_PREVIEW: process.env.DS_PREVIEW, MEDIA_BASE_URL: process.env.MEDIA_BASE_URL };
}

/** The switch read: the stage, and DS_PREVIEW as on, off or unset. */
function readSwitch(env: Environment): { readonly stage: Stage; readonly preview: boolean | undefined } {
  const parsed = PreviewEnvironment.safeParse({ SITE_STAGE: unsetIfEmpty(env.SITE_STAGE), DS_PREVIEW: unsetIfEmpty(env.DS_PREVIEW) });
  if (!parsed.success) {
    throw new Error(`The preview switch cannot be read: ${z.prettifyError(parsed.error)}`);
  }
  const preview = parsed.data.DS_PREVIEW;
  return { stage: parsed.data.SITE_STAGE ?? "review", preview: preview === undefined ? undefined : FLAGS[preview] === true };
}

/** The stage the switch names (review when it names none). */
export function switchStage(env: Environment = builtSwitch()): Stage {
  return readSwitch(env).stage;
}

/** Whether the preview route renders, read from env (the switch the site was built with by default). */
export function isPreviewEnabled(env: Environment = builtSwitch()): boolean {
  const { stage, preview } = readSwitch(env);
  return stage !== "production" && preview !== false;
}
