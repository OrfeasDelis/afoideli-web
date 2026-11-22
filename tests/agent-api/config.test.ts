// lib/agent-api/config.ts: what the API runs with, read from the validated environment (lib/env.ts): off with neither key
// digest; otherwise the digests set, the site's stage, the project's content/ and public/, and the data folder, in the
// project unless AGENT_DATA_DIR names another, relative to the project or absolute.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { configFromEnv, dataDirOf, DEFAULT_DATA_FOLDER } from "@/lib/agent-api/config";
import { parseEnv } from "@/lib/env";

/** A project's folder: only named here, never read or written. */
const ROOT = resolve("/srv/afoideli/releases/r1");
const AGENT = "a".repeat(64);
const OWNER = "b".repeat(64);
const PRODUCTION = { SITE_STAGE: "production", SITE_URL: "https://www.example.test" };

describe("configFromEnv", () => {
  it("is null, the API off, when neither key digest is set, whatever else is", () => {
    expect(configFromEnv(parseEnv({ ...PRODUCTION, AGENT_DATA_DIR: "/srv/afoideli/agent-data" }), ROOT)).toBeNull();
    expect(configFromEnv(parseEnv({ AGENT_API_KEY_SHA256: " ", OWNER_API_KEY_SHA256: "" }), ROOT)).toBeNull();
  });

  it("holds the digests that are set, null for the other, the site's stage, and the project's content/ and public/", () => {
    expect(configFromEnv(parseEnv({ OWNER_API_KEY_SHA256: OWNER }), ROOT)).toEqual({
      keys: { agent: null, owner: OWNER },
      stage: "review",
      contentDir: join(ROOT, "content"),
      publicDir: join(ROOT, "public"),
      dataDir: join(ROOT, DEFAULT_DATA_FOLDER),
    });
    expect(configFromEnv(parseEnv({ ...PRODUCTION, AGENT_API_KEY_SHA256: AGENT.toUpperCase() }), ROOT)).toMatchObject({ keys: { agent: AGENT, owner: null }, stage: "production" });
    expect(configFromEnv(parseEnv({ AGENT_API_KEY_SHA256: AGENT, OWNER_API_KEY_SHA256: OWNER }), ROOT)?.keys).toEqual({ agent: AGENT, owner: OWNER });
  });
});

describe("dataDirOf", () => {
  it("puts the data folder in the project by default, git-ignored, and takes AGENT_DATA_DIR relative to the project or as it is", () => {
    expect(dataDirOf(parseEnv({}), ROOT)).toBe(join(ROOT, ".agent-data"));
    expect(readFileSync(join(import.meta.dirname, "..", "..", ".gitignore"), "utf8").split("\n")).toContain(`${DEFAULT_DATA_FOLDER}/`);
    expect(dataDirOf(parseEnv({ AGENT_DATA_DIR: "../../shared/agent-data" }), ROOT)).toBe(resolve(ROOT, "../../shared/agent-data"));
    expect(dataDirOf(parseEnv({ AGENT_DATA_DIR: "/srv/afoideli/shared/agent-data" }), ROOT)).toBe(resolve("/srv/afoideli/shared/agent-data"));
  });
});
