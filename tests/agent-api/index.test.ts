// lib/agent-api/index.ts, what app/api/[[...path]]/route.ts calls for every /api request: one API per server process,
// made at its first request from the environment and the project's folder, then kept. With no key digest set, every /api
// request answers a bare 404; a setting that cannot work answers 500, naming nothing, while the server's log says why.
// Each test is a fresh process: the module is loaded anew, the environment is the test's, and the project is a temporary
// folder holding the review fixture, which the process takes for its working folder when the API is made. Whenever the
// site may not be indexed (the build's stage is review, or either site password is on), every /api answer carries
// X-Robots-Tag: noindex, nofollow, as every answer of the proxy does (lib/indexing.ts).
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENV_NAMES } from "@/lib/env";
import { randomSecret, sha256Hex } from "@/lib/security/secrets";
import { contentFiles, writeContent } from "../content/fixtures";

const API = "http://localhost:3000/api/agent/v1";

let project = "";

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "agent-entry-"));
  writeContent(project, contentFiles("review"));
  mkdirSync(join(project, "public"), { recursive: true });
  for (const name of ENV_NAMES) vi.stubEnv(name, "");
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  rmSync(project, { recursive: true, force: true });
});

/** The API of a process just started in the project: the first request makes it. */
async function startedApi(): Promise<(request: Request) => Promise<Response>> {
  const { handleAgentApi } = await import("@/lib/agent-api/index");
  return async (request) => {
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(project);
    try {
      return await handleAgentApi(request);
    } finally {
      cwd.mockRestore();
    }
  };
}

const status = (key: string): Request => new Request(`${API}/status`, { headers: { authorization: `Bearer ${key}` } });

describe("handleAgentApi", () => {
  it("answers every /api request with the bare 404 when no key digest is set, and makes no data folder", async () => {
    vi.stubEnv("AGENT_DATA_DIR", join(project, "agent-data"));
    const handle = await startedApi();
    for (const request of [status(randomSecret()), new Request(`${API}/changesets`, { method: "POST" }), new Request("http://localhost:3000/api")]) {
      const response = await handle(request);
      expect([response.status, await response.text()]).toEqual([404, "Not Found"]);
    }
    expect(existsSync(join(project, "agent-data"))).toBe(false);
  });

  it("makes the API at the first request from the environment, over the project's folders, and keeps it for the process", async () => {
    const agentKey = randomSecret();
    const ownerKey = randomSecret();
    vi.stubEnv("AGENT_API_KEY_SHA256", sha256Hex(agentKey));
    vi.stubEnv("OWNER_API_KEY_SHA256", sha256Hex(ownerKey));
    const handle = await startedApi();
    const agent = await handle(status(agentKey));
    expect(agent.status).toBe(200);
    expect(((await agent.json()) as { data: unknown }).data).toMatchObject({ role: "agent", key: sha256Hex(agentKey).slice(0, 8), stage: "review" });
    expect(((await (await handle(status(ownerKey))).json()) as { data: { role: string } }).data.role).toBe("owner");
    expect(existsSync(join(project, ".agent-data"))).toBe(true);
    expect(existsSync(join(project, "public", "media"))).toBe(true);
    // A setting changed afterwards is read when the process starts again, not before.
    vi.stubEnv("AGENT_API_KEY_SHA256", "");
    expect((await handle(status(agentKey))).status).toBe(200);
  });

  it("answers 500 to every /api request, naming nothing, when a key digest is not one; the log names the setting, never its value", async () => {
    // The usual mistake: the key itself pasted where its digest belongs.
    const key = randomSecret();
    vi.stubEnv("AGENT_API_KEY_SHA256", key);
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const handle = await startedApi();
    for (const request of [status(key), new Request(`${API}/changesets`, { method: "POST" })]) {
      const response = await handle(request);
      const text = await response.text();
      expect(response.status).toBe(500);
      expect((JSON.parse(text) as { error: unknown }).error).toMatchObject({ code: "internal_error", message: expect.stringContaining("configuration is invalid") });
      expect(text).not.toContain(key);
      expect(text).not.toContain(project);
    }
    expect(logged).toHaveBeenCalledWith("agent API: the API could not start", expect.objectContaining({ message: expect.stringContaining("AGENT_API_KEY_SHA256") }));
    expect(JSON.stringify(logged.mock.calls.map(([, error]) => String(error)))).not.toContain(key);
  });

  it("answers 500 to every /api request when the data folder lies inside content/, and the log says why", async () => {
    const key = randomSecret();
    vi.stubEnv("AGENT_API_KEY_SHA256", sha256Hex(key));
    vi.stubEnv("AGENT_DATA_DIR", "content/agent-data");
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const handle = await startedApi();
    const response = await handle(status(key));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("content/");
    expect(logged).toHaveBeenCalledWith("agent API: the API could not start", expect.objectContaining({ message: expect.stringMatching(/must lie outside content\//u) }));
  });
});

describe("the API's answers and search engines", () => {
  const TAG = "noindex, nofollow";

  it("carry X-Robots-Tag in the review stage, whatever they say: the bare 404, a success and the 500 of a broken setting", async () => {
    const off = await startedApi();
    expect((await off(status(randomSecret()))).headers.get("x-robots-tag")).toBe(TAG);
    vi.resetModules();
    const key = randomSecret();
    vi.stubEnv("AGENT_API_KEY_SHA256", sha256Hex(key));
    const on = await startedApi();
    const answer = await on(status(key));
    expect(answer.status).toBe(200);
    expect(answer.headers.get("x-robots-tag")).toBe(TAG);
    vi.resetModules();
    vi.stubEnv("AGENT_API_KEY_SHA256", key);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken = await (await startedApi())(status(key));
    expect(broken.status).toBe(500);
    expect(broken.headers.get("x-robots-tag")).toBe(TAG);
  });

  it("carry none at the production stage with no password, as before, and carry it again with either password on", async () => {
    vi.stubEnv("SITE_STAGE", "production");
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect((await (await startedApi())(status(randomSecret()))).headers.get("x-robots-tag")).toBeNull();
    vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
    expect((await (await startedApi())(status(randomSecret()))).headers.get("x-robots-tag")).toBe(TAG);
    vi.stubEnv("SITE_PASSWORD", "");
    vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", sha256Hex("a fake password of the browser's own prompt"));
    expect((await (await startedApi())(status(randomSecret()))).headers.get("x-robots-tag")).toBe(TAG);
  });
});
