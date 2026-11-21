// The build and the server running it must not disagree on the stage (round 17, R-40; DECISIONS.md 1.10). The preview
// route's switch is fixed when the site is built (lib/preview.ts), while the content layer reads SITE_STAGE when the
// server runs (lib/env.ts): a build made without SITE_STAGE and run with SITE_STAGE=production would serve the production
// stage's content beside the design system's preview, with its review-only supplier imagery. So the site refuses to run
// when the stage or the preview switch it was built with differs from the server's: instrumentation.ts stops the server
// as it starts, and the locale layout answers every page with an error, failing closed, should a server run anyway. Under
// Node tooling and tests nothing is built in, and the two are the same.
import { getEnv } from "./env.ts";
import type { Env } from "./env.ts";
import { builtSwitch, isPreviewEnabled, switchStage, type Environment } from "./preview.ts";

/** Thrown when the server's stage or preview switch is not the build's. */
export class StageMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StageMismatchError";
  }
}

const onOff = (value: boolean): string => (value ? "on" : "off");

/** What differs between the switch a site was built with and the environment it runs in, in words; null when nothing does. */
export function stageMismatch(built: Environment, running: Pick<Env, "SITE_STAGE" | "DS_PREVIEW">): string | null {
  const stage = switchStage(built);
  if (stage !== running.SITE_STAGE) {
    return (
      `the site was built for the ${stage} stage and runs in the ${running.SITE_STAGE} stage: ` +
      `build it again with SITE_STAGE=${running.SITE_STAGE}, or run it with SITE_STAGE=${stage}`
    );
  }
  const preview = isPreviewEnabled(built);
  if (preview !== running.DS_PREVIEW) {
    return (
      `the site was built with the preview route ${onOff(preview)} and runs with it ${onOff(running.DS_PREVIEW)}: ` +
      `build it again with DS_PREVIEW=${onOff(running.DS_PREVIEW)}, or run it with DS_PREVIEW=${onOff(preview)}`
    );
  }
  return null;
}

/** Throws a StageMismatchError when this server's stage or preview switch is not the one its build was made with. */
export function assertBuiltStage(built: Environment = builtSwitch(), running: Pick<Env, "SITE_STAGE" | "DS_PREVIEW"> = getEnv()): void {
  const problem = stageMismatch(built, running);
  if (problem !== null) throw new StageMismatchError(`The site refuses to run: ${problem}.`);
}
