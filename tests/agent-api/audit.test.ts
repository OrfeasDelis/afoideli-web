// lib/agent-api/audit.ts: one JSON line per entry, the path cut to its limit, read back oldest first. The log is kept
// to a size, so that a looping or stolen key cannot fill the disk: once full it is renamed, and the oldest renamed logs
// past their number are removed. No line is lost, even while the full log cannot be renamed or an old one removed: the
// line is written past the size, and a later line tries again.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

  /** Refusals as Windows gives them while another program (a backup, a virus scanner) holds the file open. */
  const held = (): Error => Object.assign(new Error("EBUSY: resource busy or locked"), { code: "EBUSY" });
  const ats = async (): Promise<string[]> => (await readAudit(data)).map((line) => line.at);
  const seconds = (count: number): string[] => Array.from({ length: count }, (_, second) => lineAt(second).at);

  it("writes the line past the log's size while the full log cannot be renamed, says so in the server's log, and renames it at a later line", async () => {
    const rotation = { maxBytes: lineBytes, maxFiles: 5 };
    await appendAudit(data, lineAt(0), rotation);
    let refusals = 2;
    const holding: FileArea = { ...data, rename: async (from, to) => (refusals-- > 0 ? Promise.reject(held()) : data.rename(from, to)) };
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      await appendAudit(holding, lineAt(1), rotation);
      await appendAudit(holding, lineAt(2), rotation);
      // Two lines past the size, none lost, and the server's log says why the log is larger than its size.
      expect(logs()).toEqual(["audit.jsonl"]);
      expect(linesIn("audit.jsonl")).toHaveLength(3);
      expect(logged).toHaveBeenCalledTimes(2);
      expect(logged).toHaveBeenCalledWith(expect.stringMatching(/^agent API: the audit log could not be kept to its size/u), expect.objectContaining({ code: "EBUSY" }));
      expect(String(logged.mock.calls[0]?.[0])).toMatch(/the line was written all the same/u);
      // The program lets go: the next line renames the log, whole, and begins a new one.
      await appendAudit(holding, lineAt(3), rotation);
      expect(logged).toHaveBeenCalledTimes(2);
    } finally {
      logged.mockRestore();
    }
    expect(logs()).toEqual([expect.stringMatching(/^audit-20261122T190003000Z-[0-9a-f]{8}\.jsonl$/u), "audit.jsonl"]);
    expect(linesIn(logs()[0] ?? "")).toHaveLength(3);
    expect(linesIn("audit.jsonl")).toEqual([auditText(lineAt(3)).trimEnd()]);
    expect(await ats()).toEqual(seconds(4));
  });

  it("keeps to its size again once the rename can be made: the log grows past it only while the rename is refused", async () => {
    const rotation = { maxBytes: lineBytes * 2, maxFiles: 100 };
    let refusing = true;
    const holding: FileArea = { ...data, rename: async (from, to) => (refusing ? Promise.reject(held()) : data.rename(from, to)) };
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      for (let second = 0; second < 6; second += 1) await appendAudit(holding, lineAt(second), rotation);
      expect(linesIn("audit.jsonl")).toHaveLength(6);
      refusing = false;
      for (let second = 6; second < 12; second += 1) await appendAudit(holding, lineAt(second), rotation);
    } finally {
      logged.mockRestore();
    }
    // The six lines of the held log in one renamed file; from then on, two lines a file, as the size gives.
    expect(logs().map((name) => linesIn(name).length)).toEqual([6, 2, 2, 2]);
    expect(await ats()).toEqual(seconds(12));
  });

  it("writes the line when the oldest renamed logs cannot be removed, and removes them at the next rename", async () => {
    const rotation = { maxBytes: lineBytes, maxFiles: 1 };
    let refusals = 1;
    const holding: FileArea = { ...data, remove: async (path) => (refusals-- > 0 ? Promise.reject(held()) : data.remove(path)) };
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      for (let second = 0; second < 3; second += 1) await appendAudit(holding, lineAt(second), rotation);
      // The rename at the third line was made; removing the oldest renamed log was refused.
      expect(logs()).toHaveLength(3);
      expect(logged).toHaveBeenCalledOnce();
      await appendAudit(holding, lineAt(3), rotation);
    } finally {
      logged.mockRestore();
    }
    expect(logs()).toHaveLength(2);
    expect((await ats()).slice(-2)).toEqual([lineAt(2).at, lineAt(3).at]);
  });

  it("reports a line it could not write to its caller, and says nothing of it as written", async () => {
    const rotation = { maxBytes: lineBytes, maxFiles: 5 };
    await appendAudit(data, lineAt(0), rotation);
    const broken: FileArea = {
      ...data,
      rename: async () => Promise.reject(held()),
      append: async () => Promise.reject(Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" })),
    };
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      await expect(appendAudit(broken, lineAt(1), rotation)).rejects.toMatchObject({ code: "ENOSPC" });
      expect(logged).not.toHaveBeenCalled();
    } finally {
      logged.mockRestore();
    }
    expect(await ats()).toEqual(seconds(1));
  });
});
