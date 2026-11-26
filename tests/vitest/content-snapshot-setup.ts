// In each test file, the JSON source of the run's own content/ serves the run's checked content set; any other folder or
// stage is read by the real reader (content-snapshot.ts). A test file that mocks the JSON source itself keeps its own
// mock.
import { vi } from "vitest";

vi.mock("../../lib/content/sources/json.ts", async (importOriginal) => {
  const { inject } = await import("vitest");
  const { withContentSnapshot } = await import("./content-snapshot.ts");
  const real = await importOriginal<typeof import("../../lib/content/sources/json.ts")>();
  return { ...real, createJsonSource: withContentSnapshot(real.createJsonSource, inject("contentSnapshot")) };
});
