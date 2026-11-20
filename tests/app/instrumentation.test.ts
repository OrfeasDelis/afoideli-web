// instrumentation.ts (round 17, R-40): as the server starts, it refuses to run when the stage or the preview switch it runs
// with is not its build's, and starts otherwise.
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.doUnmock("@/lib/stage-guard");
  vi.resetModules();
});

describe("register", () => {
  it("starts the server when the stage is the build's", async () => {
    const { register } = await import("../../instrumentation.ts");
    expect(() => register()).not.toThrow();
  });

  it("stops the server, naming the difference, when it is not", async () => {
    vi.doMock("@/lib/stage-guard", async () => {
      const actual = await vi.importActual<typeof import("@/lib/stage-guard")>("@/lib/stage-guard");
      return { ...actual, assertBuiltStage: () => actual.assertBuiltStage({ SITE_STAGE: "production" }, { SITE_STAGE: "review", DS_PREVIEW: true }) };
    });
    const { register } = await import("../../instrumentation.ts");
    expect(() => register()).toThrow(/built for the production stage and runs in the review stage/u);
  });
});
