// lib/agent-api/changeset-repo.ts on a temporary data folder: changesets are saved, read, listed and removed by their
// generated id only, and a changeset.json changed into something else is reported as damaged.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { changesetRepo, type ChangesetRepo } from "@/lib/agent-api/changeset-repo";
import { newChangeset, type Actor } from "@/lib/agent-api/changeset-model";
import { AgentApiError } from "@/lib/agent-api/errors";
import { createFsStore } from "@/lib/agent-api/store/fs-store";

const AGENT: Actor = { role: "agent", key: "0123abcd" };
const ID_A = "cs-0123456789abcdef01234567";
const ID_B = "cs-fedcba9876543210fedcba98";

let root = "";
let repo: ChangesetRepo;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "agent-repo-"));
  for (const dir of ["content", "public", "data"]) mkdirSync(join(root, dir));
  const store = await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "data") });
  repo = changesetRepo(store.data);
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

  it("lists changesets oldest first", async () => {
    await repo.save(newChangeset(ID_B, "second", AGENT, "2026-11-19T16:00:00.000Z"));
    await repo.save(newChangeset(ID_A, "first", AGENT, "2026-11-19T15:00:00.000Z"));
    expect((await repo.list()).map((changeset) => changeset.id)).toEqual([ID_A, ID_B]);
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
