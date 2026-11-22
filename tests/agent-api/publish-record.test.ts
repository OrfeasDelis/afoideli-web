// lib/agent-api/publish-record.ts: where the data folder keeps each publish and revert, backups/<publish id>/, read
// through a strict schema. An id of another form never becomes a path; a damaged record is reported, never read as a
// publish; the list gives the publishes in the order they were made, the same millisecond included.
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publishRepo, type PublishRecord, type PublishRepo } from "@/lib/agent-api/publish-record";
import { createFsStore } from "@/lib/agent-api/store/fs-store";

const AT = "2026-11-23T10:00:00.000Z";

function recordOf(id: string, sequence: number | null, at = AT): PublishRecord {
  return {
    id,
    kind: "publish",
    changeset: "cs-0123456789abcdef01234567",
    reverts: null,
    at,
    by: { role: "owner", key: "cli" },
    state: sequence === null ? "failed" : "applied",
    sequence,
    files: [{ area: "content", path: "brands/brand-z.json", change: "added", before: null, after: "a".repeat(64) }],
    revertedBy: null,
    note: null,
  };
}

let root = "";
let publishes: PublishRepo;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "agent-publishes-"));
  for (const dir of ["content", "public"]) mkdirSync(join(root, dir));
  publishes = publishRepo((await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "data") })).data);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the publish records", () => {
  it("keep a record and its backups under its id, and read them back", async () => {
    const record = recordOf("pub-0123456789abcdef01234567", 1);
    await publishes.save(record);
    await publishes.writeBackup(record.id, "content", "brands/brand-z.json", Buffer.from("before"));
    expect(await publishes.get(record.id)).toEqual(record);
    expect(Buffer.from((await publishes.readBackup(record.id, "content", "brands/brand-z.json")) ?? []).toString()).toBe("before");
  });

  it.each(["../backups", "pub-0123", "cs-0123456789abcdef01234567", "pub-0123456789ABCDEF01234567"])("turn no id of another form into a path: %s", async (id) => {
    expect(await publishes.get(id)).toBeNull();
    await expect(publishes.save(recordOf(id, 1))).rejects.toThrow(/not a publish id/u);
    await expect(publishes.writeBackup(id, "content", "brands/brand-z.json", Buffer.from("x"))).rejects.toThrow(/not a publish id/u);
    await expect(publishes.readBackup(id, "content", "brands/brand-z.json")).rejects.toThrow(/not a publish id/u);
    expect(readdirSync(join(root, "data"))).toEqual([]);
  });

  it.each([
    ["is not JSON", "{ not json"],
    ["names another publish", JSON.stringify(recordOf("pub-ffffffffffffffffffffffff", 1))],
    ["names a file outside the rules", JSON.stringify({ ...recordOf("pub-0123456789abcdef01234567", 1), files: [{ area: "content", path: "../outside.json", change: "added", before: null, after: null }] })],
    ["holds a field no record has", JSON.stringify({ ...recordOf("pub-0123456789abcdef01234567", 1), extra: true })],
  ])("report a record that %s as damaged, read alone or listed", async (_label, text) => {
    const id = "pub-0123456789abcdef01234567";
    mkdirSync(join(root, "data", "backups", id), { recursive: true });
    writeFileSync(join(root, "data", "backups", id, "publish.json"), text);
    await expect(publishes.get(id)).rejects.toThrow(/is damaged/u);
    await expect(publishes.summaries()).rejects.toThrow(/is damaged/u);
  });

  it("list publishes made in the same millisecond in the order they were made, by their number, and those without one by id", async () => {
    const records = [
      recordOf("pub-0000000000000000000000c3", 2),
      recordOf("pub-0000000000000000000000b2", 1),
      recordOf("pub-0000000000000000000000f1", null),
      recordOf("pub-0000000000000000000000a4", null),
      recordOf("pub-0000000000000000000000e5", 1, "2026-11-23T09:59:59.999Z"),
    ];
    for (const record of records) await publishes.save(record);
    expect((await publishes.summaries()).map((summary) => summary.id)).toEqual([
      "pub-0000000000000000000000e5",
      "pub-0000000000000000000000a4",
      "pub-0000000000000000000000f1",
      "pub-0000000000000000000000b2",
      "pub-0000000000000000000000c3",
    ]);
  });
});
