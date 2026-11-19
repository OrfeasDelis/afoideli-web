// The publish marker (docs/agent-api.md): publish-marker.json in the data folder, rewritten by every publish and revert
// with the next sequence number. npm run serve (scripts/serve.ts) watches it and, when the number changes, checks the
// content and swaps in a new server process that reads the new content; the API itself never starts a process.
import { z } from "zod";
import { isPublishId } from "./paths.ts";
import { readRecord, serializeRecord } from "./records.ts";
import type { FileArea } from "./store/types.ts";

export const MARKER_FILE = "publish-marker.json";

export interface PublishMarker {
  readonly sequence: number;
  readonly publish: string;
  readonly at: string;
}

const MarkerSchema = z.strictObject({ sequence: z.number().int().positive(), publish: z.string().refine(isPublishId), at: z.iso.datetime({ offset: false }) });

/** The marker, or null when nothing was ever published; a damaged marker reads as none. */
export async function readMarker(data: FileArea): Promise<PublishMarker | null> {
  const bytes = await data.read(MARKER_FILE);
  if (bytes === null) return null;
  const result = MarkerSchema.safeParse(readRecord(bytes));
  return result.success ? result.data : null;
}

export async function writeMarker(data: FileArea, marker: PublishMarker): Promise<void> {
  await data.write(MARKER_FILE, serializeRecord(marker));
}

/** The number the next publish takes. */
export async function nextSequence(data: FileArea): Promise<number> {
  return ((await readMarker(data))?.sequence ?? 0) + 1;
}
