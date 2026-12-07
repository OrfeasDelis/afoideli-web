// The build and the server running it must not disagree on the stage. The preview route's switch is fixed when the site
// is built (lib/preview.ts), while the content layer reads SITE_STAGE when the server runs (lib/env.ts): a build made
// without SITE_STAGE and run with SITE_STAGE=production would serve the production stage's content beside the component
// gallery (/ds-preview), with its review-only supplier imagery. So the site refuses to run
// when the stage or the preview switch it was built with differs from the server's: instrumentation.ts stops the server
// as it starts, and the locale layout answers every page with an error, failing closed, should a server run anyway. Under
// Node tooling and tests nothing is built in, and the two are the same.
//
// The same holds for the picture store's origin (MEDIA_BASE_URL, lib/media-base.ts): the content layer writes the
// pictures' addresses from the server's value, while the image optimizer's one allowed host and the browser's check of a
// saved picture are the build's. A server whose value is not its build's would write addresses the optimizer refuses, or
// serve pictures from a public/media the server may not have, so it refuses to run as well.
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

/** What the guard compares of the server's environment: its stage, its preview switch and, when given, its picture store. */
export type RunningSwitch = Pick<Env, "SITE_STAGE" | "DS_PREVIEW"> & Partial<Pick<Env, "MEDIA_BASE_URL">>;

/** Where a build or a server takes its pictures from, in words: the store's origin, or its own public/media. */
const picturesAt = (base: string | null): string => (base === null ? "from its own public/media (MEDIA_BASE_URL unset)" : `from ${base}`);

/** What differs between the switch a site was built with and the environment it runs in, in words; null when nothing does. */
export function stageMismatch(built: Environment, running: RunningSwitch): string | null {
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
  const builtBase = built.MEDIA_BASE_URL?.trim() || null;
  const runningBase = running.MEDIA_BASE_URL ?? null;
  if (builtBase !== runningBase) {
    return (
      `the site was built to show its pictures ${picturesAt(builtBase)} and runs to show them ${picturesAt(runningBase)}: ` +
      "build it again with the server's MEDIA_BASE_URL, or run it with the build's"
    );
  }
  return null;
}

/** Throws a StageMismatchError when this server's stage, preview switch or picture store is not the one its build was made with. */
export function assertBuiltStage(built: Environment = builtSwitch(), running: RunningSwitch = getEnv()): void {
  const problem = stageMismatch(built, running);
  if (problem !== null) throw new StageMismatchError(`The site refuses to run: ${problem}.`);
}
