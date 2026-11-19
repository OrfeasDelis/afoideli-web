// lib/agent-api/marker.ts: the publish marker npm run serve watches; a damaged marker reads as none.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MARKER_FILE, nextSequence, readMarker, writeMarker } from "@/lib/agent-api/marker";
import { createFsStore } from "@/lib/agent-api/store/fs-store";
import type { FileArea } from "@/lib/agent-api/store/types";

let root = "";
let data: FileArea;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "agent-marker-"));
  for (const dir of ["content", "public"]) mkdirSync(join(root, dir));
  data = (await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "data") })).data;
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the publish marker", () => {
  it("is none before the first publish, and the next sequence is 1", async () => {
    expect(await readMarker(data)).toBeNull();
    expect(await nextSequence(data)).toBe(1);
  });

  it("reads back what was written, and counts on from it", async () => {
    const marker = { sequence: 4, publish: "pub-0123456789abcdef01234567", at: "2026-11-19T15:00:00.000Z" };
    await writeMarker(data, marker);
    expect(await readMarker(data)).toEqual(marker);
    expect(await nextSequence(data)).toBe(5);
  });

  it("reads a damaged marker as none", async () => {
    writeFileSync(join(root, "data", MARKER_FILE), '{"sequence":"many"}');
    expect(await readMarker(data)).toBeNull();
  });
});
