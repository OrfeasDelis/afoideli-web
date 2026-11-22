// The run's one load of content/ (content-snapshot.ts): read and checked here, in Vitest's global setup, before any test
// file starts; handed to every test file; removed when the run ends. In watch mode the setup runs once for the session,
// so content/ is read again before each re-run, and an edited record is served as edited.
import type { TestProject } from "vitest/node";
import { removeContentSnapshot, writeContentSnapshot } from "./content-snapshot.ts";
import type { ContentSnapshot } from "./content-snapshot.ts";

/** What the setup uses of Vitest's project. */
export type SnapshotProject = Pick<TestProject, "provide" | "onTestsRerun">;

/** Writes the snapshot of `root`/content, hands it to the test files, writes it again before each re-run; returns the teardown. */
export async function setupContentSnapshot(project: SnapshotProject, root: string): Promise<() => void> {
  let snapshot: ContentSnapshot | null = await writeContentSnapshot(root);
  project.provide("contentSnapshot", snapshot);
  project.onTestsRerun(async () => {
    const next = await writeContentSnapshot(root);
    removeContentSnapshot(snapshot);
    snapshot = next;
    project.provide("contentSnapshot", snapshot);
  });
  return () => removeContentSnapshot(snapshot);
}

export default function setup(project: TestProject): Promise<() => void> {
  return setupContentSnapshot(project, process.cwd());
}
