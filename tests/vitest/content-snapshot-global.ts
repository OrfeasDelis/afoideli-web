// The run's one load of content/ (content-snapshot.ts): read and checked here, in Vitest's global setup, before any test
// file starts; handed to every test file; removed when the run ends.
import type { TestProject } from "vitest/node";
import { removeContentSnapshot, writeContentSnapshot } from "./content-snapshot.ts";

export default async function setup(project: TestProject): Promise<() => void> {
  const snapshot = await writeContentSnapshot(process.cwd());
  project.provide("contentSnapshot", snapshot);
  return () => removeContentSnapshot(snapshot);
}
