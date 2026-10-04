// The preview route's switch (SITE_PLAN.md 4.3: DS_PREVIEW is on in development and review builds). The route
// /ds-preview/[component] renders unless SITE_STAGE is production or DS_PREVIEW is "false"; then it answers Not found.
// An empty variable counts as unset; any other value stops with the variable's name, so that a mistyped switch never
// turns the route on or off unnoticed. Step 3's lib/env.ts, which validates the whole environment, replaces this file.
import * as z from "zod";

/** The environment as Node gives it: names to strings, a variable that is not set being undefined. */
export type Environment = Readonly<Record<string, string | undefined>>;

const PreviewEnvironment = z.object({
  SITE_STAGE: z.enum(["review", "production"]).optional(),
  DS_PREVIEW: z.enum(["true", "false"]).optional(),
});

function unsetIfEmpty(value: string | undefined): string | undefined {
  return value === "" ? undefined : value;
}

/** Whether the preview route renders, read from env (the process's environment by default). */
export function isPreviewEnabled(env: Environment = process.env): boolean {
  const parsed = PreviewEnvironment.safeParse({
    SITE_STAGE: unsetIfEmpty(env.SITE_STAGE),
    DS_PREVIEW: unsetIfEmpty(env.DS_PREVIEW),
  });
  if (!parsed.success) {
    throw new Error(`The preview switch cannot be read: ${z.prettifyError(parsed.error)}`);
  }
  return parsed.data.SITE_STAGE !== "production" && parsed.data.DS_PREVIEW !== "false";
}
