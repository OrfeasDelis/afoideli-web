// The SHA-256 of a file's bytes: an operation records the digest of the published file it was made against, and a
// publish refuses an operation whose file has a different digest by then (lib/agent-api/overlay.ts).
import { createHash } from "node:crypto";
import type { FileArea } from "./store/types.ts";

export function digestOf(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** The digest of a file in the area, or null when there is none. */
export async function digestIn(area: FileArea, path: string): Promise<string | null> {
  const bytes = await area.read(path);
  return bytes === null ? null : digestOf(bytes);
}

/** The digest of each of the files, or null for those the area does not hold. */
export async function digestsIn(area: FileArea, paths: readonly string[]): Promise<ReadonlyMap<string, string | null>> {
  const unique = [...new Set(paths)];
  const digests = await Promise.all(unique.map((path) => digestIn(area, path)));
  return new Map(unique.map((path, index) => [path, digests[index] ?? null]));
}
