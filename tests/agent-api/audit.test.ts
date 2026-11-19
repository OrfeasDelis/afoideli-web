// lib/agent-api/audit.ts: one JSON line per entry, the path cut to its limit, read back oldest first.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { appendAudit, auditText, MAX_AUDIT_PATH, readAudit, type AuditLine } from "@/lib/agent-api/audit";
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
