// lib/agent-api/changeset-model.ts: a changeset's states and what moves it between them. Every transition returns a new
// changeset; the old one is unchanged. A change to a draft clears its validation; only a validated draft is submitted;
// only a submitted changeset is published or rejected, once.
import { describe, expect, it } from "vitest";
import {
  ChangesetSchema,
  newChangeset,
  parseChangeset,
  published,
  rejected,
  submitted,
  withOperation,
  withoutOperation,
  withValidation,
  type Actor,
  type Changeset,
  type Operation,
} from "@/lib/agent-api/changeset-model";
import { AgentApiError } from "@/lib/agent-api/errors";
import { MAX_CHANGESET_BYTES, MAX_CHANGESET_CONTENT_BYTES, MAX_OPERATIONS, MAX_PROBLEM_MESSAGE, MAX_PROBLEMS } from "@/lib/agent-api/limits";

const AGENT: Actor = { role: "agent", key: "0123abcd" };
const OWNER: Actor = { role: "owner", key: "cli" };
const AT = "2026-11-19T15:00:00.000Z";
const LATER = "2026-11-19T15:05:00.000Z";
const ID = "cs-0123456789abcdef01234567";
const DIGEST = "a".repeat(64);
const PROBLEM = { file: "brands/x.json", path: "name", rule: "schema", message: "required" } as const;

const put = (path: string, bytes = 10): Operation => ({ kind: "put-content", path, sha256: DIGEST, bytes, base: null, at: LATER });
const media = (path: string, bytes: number): Operation => ({ kind: "put-media", path, sha256: DIGEST, bytes, format: "png", width: 4, height: 3, base: null, at: LATER });

function code(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof AgentApiError) return error.code;
    throw error;
  }
  throw new Error("expected an AgentApiError");
}

const draft = (): Changeset => newChangeset(ID, "Upload a test collection", AGENT, AT);
const validDraft = (): Changeset => withValidation(withOperation(draft(), put("brands/x.json")), [], LATER);

describe("a draft", () => {
  it("starts empty, with its note and who made it", () => {
    expect(draft()).toEqual({
      id: ID,
      note: "Upload a test collection",
      state: "draft",
      createdAt: AT,
      updatedAt: AT,
      createdBy: AGENT,
      operations: [],
      validation: null,
      submittedAt: null,
      decision: null,
    });
  });

  it("takes an operation per path, the newer in place of the older, and leaves the old changeset as it was", () => {
    const before = draft();
    const once = withOperation(before, put("brands/x.json", 10));
    const twice = withOperation(once, put("brands/x.json", 20));
    expect(before.operations).toEqual([]);
    expect(twice.operations).toEqual([put("brands/x.json", 20)]);
    expect(twice.updatedAt).toBe(LATER);
  });

  it("holds records of at most MAX_CHANGESET_CONTENT_BYTES in all, so that a validation parses a bounded amount", () => {
    const one = withOperation(draft(), put("brands/a.json", MAX_CHANGESET_CONTENT_BYTES - 10));
    expect(code(() => withOperation(one, put("brands/b.json", 11)))).toBe("limit_exceeded");
    expect(withOperation(one, put("brands/b.json", 10)).operations).toHaveLength(2);
    expect(withOperation(one, media("media/a/b/big.png", 10 * MAX_CHANGESET_CONTENT_BYTES)).operations).toHaveLength(2);
  });

  it("keeps at most MAX_PROBLEMS problems of a validation, each message cut, with how many there were", () => {
    const many = Array.from({ length: 150 }, (_, i) => ({ ...PROBLEM, path: `facts[${i}]`, message: "m".repeat(2000) }));
    const validation = withValidation(draft(), many, LATER).validation;
    expect(validation?.problems).toHaveLength(MAX_PROBLEMS);
    expect(validation?.problemCount).toBe(150);
    expect(validation?.problems[0]?.message).toHaveLength(MAX_PROBLEM_MESSAGE);
  });

  it("forgets its last validation whenever it changes", () => {
    const validated = withValidation(withOperation(draft(), put("brands/x.json")), [], LATER);
    expect(validated.validation).toEqual({ at: LATER, ok: true, problems: [], problemCount: 0 });
    expect(withOperation(validated, put("brands/y.json")).validation).toBeNull();
    expect(withoutOperation(validated, "brands/x.json", LATER).validation).toBeNull();
  });

  it("drops an operation by its path, and answers not found for a path it holds none on", () => {
    expect(withoutOperation(withOperation(draft(), put("brands/x.json")), "brands/x.json", LATER).operations).toEqual([]);
    expect(code(() => withoutOperation(draft(), "brands/x.json", LATER))).toBe("not_found");
  });

  it("holds at most the operation limit", () => {
    const full = Array.from({ length: MAX_OPERATIONS }, (_, i) => put(`brands/b-${i}.json`, 1)).reduce(withOperation, draft());
    expect(full.operations).toHaveLength(MAX_OPERATIONS);
    expect(code(() => withOperation(full, put("brands/one-more.json", 1)))).toBe("limit_exceeded");
    expect(withOperation(full, put("brands/b-0.json", 2)).operations).toHaveLength(MAX_OPERATIONS);
  });

  it("holds files of at most the byte limit in all", () => {
    const half = Math.floor(MAX_CHANGESET_BYTES / 2);
    const one = withOperation(draft(), media("media/a/b/one.png", half));
    expect(withOperation(one, media("media/a/b/two.png", MAX_CHANGESET_BYTES - half)).operations).toHaveLength(2);
    expect(code(() => withOperation(one, media("media/a/b/two.png", MAX_CHANGESET_BYTES - half + 1)))).toBe("limit_exceeded");
  });
});

describe("submitting", () => {
  it("needs a passing validation of the current operations", () => {
    expect(code(() => submitted(withOperation(draft(), put("brands/x.json")), LATER))).toBe("invalid_changeset");
    const failing = withValidation(withOperation(draft(), put("brands/x.json")), [PROBLEM], LATER);
    let problems: unknown = null;
    try {
      submitted(failing, LATER);
    } catch (error) {
      problems = (error as AgentApiError).problems;
    }
    expect(problems).toEqual([PROBLEM]);
  });

  it("needs at least one operation", () => {
    expect(code(() => submitted(withValidation(draft(), [], LATER), LATER))).toBe("invalid_changeset");
  });

  it("makes the changeset read-only for every further change", () => {
    const done = submitted(validDraft(), LATER);
    expect(done.state).toBe("submitted");
    expect(done.submittedAt).toBe(LATER);
    expect(code(() => withOperation(done, put("brands/y.json")))).toBe("not_draft");
    expect(code(() => withoutOperation(done, "brands/x.json", LATER))).toBe("not_draft");
    expect(code(() => submitted(done, LATER))).toBe("not_draft");
  });
});

describe("the owner's decision", () => {
  it("publishes a submitted changeset once; a second publish is refused", () => {
    const done = published(submitted(validDraft(), LATER), "pub-0123456789abcdef01234567", OWNER, LATER);
    expect(done.state).toBe("published");
    expect(done.decision).toEqual({ kind: "published", at: LATER, by: OWNER, reason: null, publish: "pub-0123456789abcdef01234567" });
    expect(code(() => published(done, "pub-0123456789abcdef01234568", OWNER, LATER))).toBe("not_submitted");
    expect(code(() => rejected(done, "too late", OWNER, LATER))).toBe("not_submitted");
  });

  it("rejects a submitted changeset with a reason the agent can read", () => {
    const done = rejected(submitted(validDraft(), LATER), "The photographs are not cleared for publication.", OWNER, LATER);
    expect(done.state).toBe("rejected");
    expect(done.decision?.reason).toBe("The photographs are not cleared for publication.");
    expect(code(() => published(done, "pub-0123456789abcdef01234567", OWNER, LATER))).toBe("not_submitted");
  });

  it("publishes and rejects nothing that was not submitted", () => {
    expect(code(() => published(validDraft(), "pub-0123456789abcdef01234567", OWNER, LATER))).toBe("not_submitted");
    expect(code(() => rejected(validDraft(), "no", OWNER, LATER))).toBe("not_submitted");
  });
});

describe("the file on disk", () => {
  it("reads back what was written", () => {
    const done = submitted(withValidation(withOperation(withOperation(draft(), put("brands/x.json")), media("media/a/b/c.png", 99)), [], LATER), LATER);
    expect(parseChangeset(JSON.parse(JSON.stringify(done)))).toEqual(done);
  });

  it.each([
    ["an unknown state", { state: "approved" }],
    ["an id of another form", { id: "../cs-0123456789abcdef01234567" }],
    ["an operation on a path outside the rules", { operations: [{ ...put("brands/x.json"), path: "../../proxy.ts" }] }],
    ["a media operation outside media/", { operations: [{ ...media("media/a/b/c.png", 1), path: "brands/a/b/c.svg" }] }],
    ["an unknown key", { trusted: true }],
    ["a key of no role", { createdBy: { role: "admin", key: "0123abcd" } }],
  ])("refuses a changeset file with %s", (_label, change) => {
    expect(parseChangeset({ ...draft(), ...change })).toBeNull();
    expect(ChangesetSchema.safeParse({ ...draft(), ...change }).success).toBe(false);
  });
});
