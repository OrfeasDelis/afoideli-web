// lib/agent-api/changeset-repo.ts on a temporary data folder: changesets are saved, read, listed and removed by their
// generated id only, and a changeset.json changed into something else is reported as damaged.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { changesetRepo, type ChangesetRepo } from "@/lib/agent-api/changeset-repo";
import { newChangeset, withOperation, type Actor } from "@/lib/agent-api/changeset-model";
import { AgentApiError } from "@/lib/agent-api/errors";
import { createFsStore } from "@/lib/agent-api/store/fs-store";
import type { FileArea } from "@/lib/agent-api/store/types";

const AGENT: Actor = { role: "agent", key: "0123abcd" };
const ID_A = "cs-0123456789abcdef01234567";
const ID_B = "cs-fedcba9876543210fedcba98";

let root = "";
let repo: ChangesetRepo;
let data: FileArea;
/** The paths the repository read, in order. */
let reads: string[] = [];

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "agent-repo-"));
  for (const dir of ["content", "public", "data"]) mkdirSync(join(root, dir));
  const store = await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "data") });
  reads = [];
  data = { ...store.data, read: async (path) => {
    reads.push(path);
    return store.data.read(path);
  } };
  repo = changesetRepo(data);
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("changesetRepo", () => {
  it("saves a changeset and reads it back; an unknown id is null", async () => {
    const changeset = newChangeset(ID_A, "first", AGENT, "2026-11-19T15:00:00.000Z");
    await repo.save(changeset);
    expect(await repo.get(ID_A)).toEqual(changeset);
    expect(await repo.get(ID_B)).toBeNull();
  });

  it("lists the changesets' summaries oldest first", async () => {
    await repo.save(newChangeset(ID_B, "second", AGENT, "2026-11-19T16:00:00.000Z"));
    await repo.save(newChangeset(ID_A, "first", AGENT, "2026-11-19T15:00:00.000Z"));
    expect(await repo.summaries()).toEqual([
      { id: ID_A, note: "first", state: "draft", createdAt: "2026-11-19T15:00:00.000Z", updatedAt: "2026-11-19T15:00:00.000Z", operations: 0, validation: null, decision: null },
      { id: ID_B, note: "second", state: "draft", createdAt: "2026-11-19T16:00:00.000Z", updatedAt: "2026-11-19T16:00:00.000Z", operations: 0, validation: null, decision: null },
    ]);
  });

  // A key may ask for the list up to 600 times a minute, and changesets accumulate: reading every folder whole (its
  // uploads included) and parsing every record on each request would take seconds at a few thousand changesets.
  it("reads each changeset's record once, then only those that changed, came or went", async () => {
    await repo.save(newChangeset(ID_A, "first", AGENT, "2026-11-19T15:00:00.000Z"));
    await repo.save(newChangeset(ID_B, "second", AGENT, "2026-11-19T16:00:00.000Z"));
    await repo.writeFile(ID_A, "media/a/b/c.png", Buffer.from("png"));
    await repo.summaries();
    expect(reads.toSorted()).toEqual([`changesets/${ID_A}/changeset.json`, `changesets/${ID_B}/changeset.json`]);
    reads = [];
    expect((await repo.summaries()).map((one) => one.id)).toEqual([ID_A, ID_B]);
    expect(reads).toEqual([]);
    const changed = withOperation(newChangeset(ID_B, "second", AGENT, "2026-11-19T16:00:00.000Z"), {
      kind: "delete-content",
      path: "brands/x.json",
      base: "a".repeat(64),
      at: "2026-11-19T17:00:00.000Z",
    });
    await repo.save(changed);
    expect((await repo.summaries()).find((one) => one.id === ID_B)?.operations).toBe(1);
    expect(reads).toEqual([`changesets/${ID_B}/changeset.json`]);
    reads = [];
    await repo.remove(ID_A);
    expect((await repo.summaries()).map((one) => one.id)).toEqual([ID_B]);
    expect(reads).toEqual([]);
  });

  it("drops a changeset's copies of its uploads, keeping the copies of its records", async () => {
    await repo.save(newChangeset(ID_A, "first", AGENT, "2026-11-19T15:00:00.000Z"));
    await repo.writeFile(ID_A, "collections/x.json", Buffer.from("{}\n"));
    await repo.writeFile(ID_A, "media/a/b/c.png", Buffer.from("png"));
    await repo.writeFile(ID_A, "media/a/d/e.pdf", Buffer.from("pdf"));
    await repo.dropUploads(ID_A);
    expect(await repo.readFile(ID_A, "media/a/b/c.png")).toBeNull();
    expect(await repo.readFile(ID_A, "media/a/d/e.pdf")).toBeNull();
    expect(await repo.readFile(ID_A, "collections/x.json")).not.toBeNull();
    expect(await repo.holdsUploads(ID_A)).toBe(false);
    await repo.dropUploads(ID_A);
  });

  it("keeps a changeset's files beside it and removes them with it", async () => {
    await repo.save(newChangeset(ID_A, "first", AGENT, "2026-11-19T15:00:00.000Z"));
    await repo.writeFile(ID_A, "collections/x.json", Buffer.from("{}\n"));
    await repo.writeFile(ID_A, "media/a/b/c.png", Buffer.from("png"));
    expect(Buffer.from((await repo.readFile(ID_A, "media/a/b/c.png")) ?? []).toString()).toBe("png");
    await repo.removeFile(ID_A, "media/a/b/c.png");
    expect(await repo.readFile(ID_A, "media/a/b/c.png")).toBeNull();
    await repo.remove(ID_A);
    expect(await repo.get(ID_A)).toBeNull();
    expect(await repo.readFile(ID_A, "collections/x.json")).toBeNull();
  });

  it.each(["cs-1", "../cs-0123456789abcdef01234567", "cs-0123456789ABCDEF01234567", "changesets", ""])("refuses %j as an id", async (id) => {
    await expect(repo.get(id)).rejects.toThrow(AgentApiError);
    await expect(repo.remove(id)).rejects.toThrow(AgentApiError);
  });

  it("reports a changeset.json that is not one as damaged", async () => {
    mkdirSync(join(root, "data/changesets", ID_A), { recursive: true });
    writeFileSync(join(root, "data/changesets", ID_A, "changeset.json"), JSON.stringify({ id: ID_A, state: "approved" }));
    await expect(repo.get(ID_A)).rejects.toThrow(/damaged/u);
  });

  it("reports a changeset.json whose id is another changeset's as damaged", async () => {
    await repo.save(newChangeset(ID_B, "second", AGENT, "2026-11-19T16:00:00.000Z"));
    mkdirSync(join(root, "data/changesets", ID_A), { recursive: true });
    writeFileSync(join(root, "data/changesets", ID_A, "changeset.json"), JSON.stringify(newChangeset(ID_B, "copied", AGENT, "2026-11-19T16:00:00.000Z")));
    await expect(repo.get(ID_A)).rejects.toThrow(/damaged/u);
  });
});
