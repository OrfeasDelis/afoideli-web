// lib/agent-api/audit.ts: one JSON line per entry, the path cut to its limit, read back oldest first; the log renamed
// once it is full and the oldest renamed logs removed past their number (CD-17), with no line lost.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { appendAudit, AUDIT_ROTATION, auditText, MAX_AUDIT_PATH, readAudit, type AuditLine } from "@/lib/agent-api/audit";
import { MAX_AUDIT_BYTES, MAX_AUDIT_FILES } from "@/lib/agent-api/limits";
import { createFsStore } from "@/lib/agent-api/store/fs-store";
import type { FileArea } from "@/lib/agent-api/store/types";

const LINE: AuditLine = {
  at: "2026-11-19T15:00:00.000Z",
  role: "agent",
  key: "0123abcd",
  address: "203.0.113.10",
  method: "PUT",
  path: "/api/agent/v1/changesets/cs-0123456789abcdef01234567/content/brands/x.json",
  changeset: "cs-0123456789abcdef01234567",
  publish: null,
  outcome: "ok",
  status: 200,
};

let root = "";
let data: FileArea;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "agent-audit-"));
  for (const dir of ["content", "public"]) mkdirSync(join(root, dir));
  data = (await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "data") })).data;
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the audit log", () => {
  it("writes one JSON line per entry and reads them back oldest first", async () => {
    await appendAudit(data, LINE);
    await appendAudit(data, { ...LINE, outcome: "invalid_record", status: 422 });
    expect(await readAudit(data)).toEqual([LINE, { ...LINE, outcome: "invalid_record", status: 422 }]);
  });

  it("cuts a long path to its limit, and keeps the line one line", () => {
    const text = auditText({ ...LINE, path: `/api/${"x".repeat(2000)}\n{"forged":true}` });
    expect(text.endsWith("\n")).toBe(true);
    expect(text.split("\n")).toHaveLength(2);
    expect((JSON.parse(text) as AuditLine).path).toHaveLength(MAX_AUDIT_PATH);
  });

  it("reads nothing when there is no log", async () => {
    expect(await readAudit(data)).toEqual([]);
  });
});

describe("the audit log's rotation", () => {
  const lineAt = (second: number): AuditLine => ({ ...LINE, at: new Date(Date.UTC(2026, 10, 22, 19, 0, second)).toISOString() });
  const lineBytes = Buffer.byteLength(auditText(lineAt(0)));
  const logs = (): string[] => readdirSync(join(root, "data")).filter((name) => name.startsWith("audit")).sort();
  const linesIn = (name: string): string[] => readFileSync(join(root, "data", name), "utf8").split("\n").filter((text) => text !== "");

  it("keeps the log to 16 MB a file and 32 renamed files, about 528 MB in all", () => {
    expect([MAX_AUDIT_BYTES, MAX_AUDIT_FILES]).toEqual([16 * 1024 * 1024, 32]);
    expect(AUDIT_ROTATION).toEqual({ maxBytes: MAX_AUDIT_BYTES, maxFiles: MAX_AUDIT_FILES });
  });

  it("renames the log when the next line would take it past its size, under the time of that line, and starts a new one", async () => {
    const rotation = { maxBytes: lineBytes * 3, maxFiles: 5 };
    for (let second = 0; second < 4; second += 1) await appendAudit(data, lineAt(second), rotation);
    expect(logs()).toEqual([expect.stringMatching(/^audit-20261122T190003000Z-[0-9a-f]{8}\.jsonl$/u), "audit.jsonl"]);
    expect(linesIn(logs()[0] ?? "").map((text) => (JSON.parse(text) as AuditLine).at)).toEqual([0, 1, 2].map((second) => lineAt(second).at));
    expect(linesIn("audit.jsonl")).toEqual([auditText(lineAt(3)).trimEnd()]);
    expect((await readAudit(data)).map((line) => line.at)).toEqual([0, 1, 2, 3].map((second) => lineAt(second).at));
  });

  it("keeps the newest renamed logs only, removing the oldest past their number", async () => {
    const rotation = { maxBytes: lineBytes, maxFiles: 2 };
    for (let second = 0; second < 6; second += 1) await appendAudit(data, lineAt(second), rotation);
    const kept = logs();
    expect(kept).toHaveLength(3);
    expect(kept.slice(0, 2).map((name) => (JSON.parse(linesIn(name)[0] ?? "{}") as AuditLine).at)).toEqual([lineAt(3).at, lineAt(4).at]);
    expect((JSON.parse(linesIn("audit.jsonl")[0] ?? "{}") as AuditLine).at).toBe(lineAt(5).at);
  });

  it("loses no line when writers rotate at the same moment", async () => {
    const rotation = { maxBytes: lineBytes * 2, maxFiles: 100 };
    await Promise.all(Array.from({ length: 40 }, (_, second) => appendAudit(data, lineAt(second), rotation)));
    const all = logs().flatMap(linesIn).map((text) => (JSON.parse(text) as AuditLine).at);
    expect(all.toSorted()).toEqual(Array.from({ length: 40 }, (_, second) => lineAt(second).at).toSorted());
  });

  it("writes on in a new log when another writer renamed the full one a moment before its own rename", async () => {
    const rotation = { maxBytes: lineBytes, maxFiles: 5 };
    await appendAudit(data, lineAt(0), rotation);
    // The other process (the owner's command line, say) renames the full log between this writer's look at its size and
    // its own rename, which then finds no log to rename.
    const other = "audit-20261122T190000500Z-0000beef.jsonl";
    const racing: FileArea = {
      ...data,
      rename: async (from, to) => {
        await data.rename(from, other);
        return data.rename(from, to);
      },
    };
    await appendAudit(racing, lineAt(1), rotation);
    expect(logs()).toEqual([other, "audit.jsonl"]);
    expect((await readAudit(data)).map((line) => line.at)).toEqual([lineAt(0).at, lineAt(1).at]);
  });

  it("reports a full log it cannot rename for any other reason to its caller, rather than hide it", async () => {
    const rotation = { maxBytes: lineBytes, maxFiles: 5 };
    await appendAudit(data, lineAt(0), rotation);
    const refusing: FileArea = { ...data, rename: async () => Promise.reject(new Error("the disk refused the rename")) };
    await expect(appendAudit(refusing, lineAt(1), rotation)).rejects.toThrow("the disk refused the rename");
    expect(logs()).toEqual(["audit.jsonl"]);
  });
});
