// What Next.js runs once as the server starts (instrumentation.register). Round 17 (R-40): the server refuses to start when
// the stage or the preview switch it runs with is not the one its build was made with (lib/stage-guard.ts), so a build made
// for review is never served as the production site, nor the reverse; the locale layout checks again on every page.
import { assertBuiltStage } from "./lib/stage-guard";

export function register(): void {
  assertBuiltStage();
}
