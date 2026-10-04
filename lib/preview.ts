// The preview route's switch (SITE_PLAN.md 4.3: DS_PREVIEW is on in development and review builds). The route
// /ds-preview/[component] renders unless SITE_STAGE is production or DS_PREVIEW is "false"; then it answers Not found.
// An empty variable counts as unset; any other value stops with the variable's name, so that a mistyped switch never
// turns the route on or off unnoticed. Step 3's lib/env.ts, which validates the whole environment, replaces this file.
//
// The switch is the build's (DECISIONS.md 1.10). next.config.ts hands both variables to the build through `env`, and
// Next.js writes the build's values in place of each literal process.env.NAME read below, in the pages it prerenders
// and in those it renders on demand alike: a build made with the route off answers Not found at every address of it,
// and one made with the route on serves it, whatever environment the server runs in. Read them in no other form
// (tests/lib/preview.test.ts): a read of process.env as a whole would see the server's environment.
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

/** The switch's two variables as the build wrote them; under test, the process's environment. */
function builtSwitch(): Environment {
  return { SITE_STAGE: process.env.SITE_STAGE, DS_PREVIEW: process.env.DS_PREVIEW };
}

/** Whether the preview route renders, read from env (the switch the site was built with by default). */
export function isPreviewEnabled(env: Environment = builtSwitch()): boolean {
  const parsed = PreviewEnvironment.safeParse({
    SITE_STAGE: unsetIfEmpty(env.SITE_STAGE),
    DS_PREVIEW: unsetIfEmpty(env.DS_PREVIEW),
  });
  if (!parsed.success) {
    throw new Error(`The preview switch cannot be read: ${z.prettifyError(parsed.error)}`);
  }
  return parsed.data.SITE_STAGE !== "production" && parsed.data.DS_PREVIEW !== "false";
}
