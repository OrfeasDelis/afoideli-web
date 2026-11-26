// instrumentation.ts: as the server starts, it refuses to run when the stage or the preview switch it runs with is not
// its build's (lib/stage-guard.ts), and starts otherwise. Next.js calls it in each runtime it compiles it for; the check
// runs in the Node.js runtime, where the site's pages and the environment are, and the guard is imported there alone, so
// that no Node.js module reaches the edge build of the hook.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
});

afterEach(() => {
  vi.doUnmock("@/lib/stage-guard");
  vi.unstubAllEnvs();
  vi.resetModules();
});

const refusing = async (): Promise<void> => {
  vi.doMock("@/lib/stage-guard", async () => {
    const actual = await vi.importActual<typeof import("@/lib/stage-guard")>("@/lib/stage-guard");
    return { ...actual, assertBuiltStage: () => actual.assertBuiltStage({ SITE_STAGE: "production" }, { SITE_STAGE: "review", DS_PREVIEW: true }) };
  });
};

describe("register", () => {
  it("starts the server when the stage is the build's", async () => {
    const { register } = await import("../../instrumentation.ts");
    await expect(register()).resolves.toBeUndefined();
  });

  it("stops the server, naming the difference, when it is not", async () => {
    await refusing();
    const { register } = await import("../../instrumentation.ts");
    await expect(register()).rejects.toThrow(/built for the production stage and runs in the review stage/u);
  });

  it("checks nothing in the edge runtime, which serves no page of the site", async () => {
    await refusing();
    vi.stubEnv("NEXT_RUNTIME", "edge");
    const { register } = await import("../../instrumentation.ts");
    await expect(register()).resolves.toBeUndefined();
  });
});
