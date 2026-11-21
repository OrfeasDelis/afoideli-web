// What Next.js runs once as the server starts (instrumentation.register). Round 17 (R-40): the server refuses to start when
// the stage or the preview switch it runs with is not the one its build was made with (lib/stage-guard.ts), so a build made
// for review is never served as the production site, nor the reverse; the locale layout checks again on every page. Next.js
// compiles the hook for each runtime; the guard reads the environment with Node.js modules, so it is imported in the
// Node.js runtime alone, where every page of the site runs.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { assertBuiltStage } = await import("./lib/stage-guard");
  assertBuiltStage();
}
