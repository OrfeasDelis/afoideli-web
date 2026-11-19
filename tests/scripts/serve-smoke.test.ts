// scripts/lib/serve/smoke.ts: the addresses a new server process is asked for, from the publishes it will show, and what
// each must answer: a page anything below 500, a file a publish added 200 (through the optimizer too), one it took away 404.
import { describe, expect, it } from "vitest";
import type { PublishRecord } from "@/lib/agent-api/publish-record";
import { FIXED_PAGES, runSmoke, smokeTargets } from "../../scripts/lib/serve/smoke";
import { parseArgs } from "../../scripts/serve";

const DIGEST = "a".repeat(64);

const record = (files: PublishRecord["files"]): PublishRecord => ({
  id: "pub-0123456789abcdef01234567",
  kind: "publish",
  changeset: "cs-0123456789abcdef01234567",
  reverts: null,
  at: "2026-11-19T15:00:00.000Z",
  by: { role: "owner", key: "cli" },
  state: "applied",
  sequence: 1,
  files,
  revertedBy: null,
  note: null,
});

describe("smokeTargets", () => {
  it("asks for the fixed pages, each record's page by its slug, and the files added and taken away", () => {
    const targets = smokeTargets(
      [
        record([
          { area: "media", path: "media/zz/zz-c/hero.png", change: "added", before: null, after: DIGEST },
          { area: "media", path: "media/zz/zz-c/sheet.pdf", change: "added", before: null, after: DIGEST },
          { area: "content", path: "brands/zz.json", change: "added", before: null, after: DIGEST },
          { area: "content", path: "collections/zz-c.json", change: "replaced", before: DIGEST, after: DIGEST },
          { area: "content", path: "pages/contact.json", change: "replaced", before: DIGEST, after: DIGEST },
          { area: "content", path: "moodboard/story-1.json", change: "deleted", before: DIGEST, after: null },
          { area: "content", path: "site/navigation.json", change: "replaced", before: DIGEST, after: DIGEST },
        ]),
        record([{ area: "media", path: "media/old/old/photo.webp", change: "deleted", before: DIGEST, after: null }]),
      ],
      (file) => (file.path === "collections/zz-c.json" ? "zz-collection" : null),
    );
    expect(targets).toEqual([
      ...FIXED_PAGES.filter((path) => path !== "/contact").map((path) => ({ path, expect: "answers" })),
      { path: "/contact", expect: "answers" },
      { path: "/media/zz/zz-c/hero.png", expect: "present" },
      { path: "/_next/image?url=%2Fmedia%2Fzz%2Fzz-c%2Fhero.png&w=640&q=75", expect: "present" },
      { path: "/media/zz/zz-c/sheet.pdf", expect: "present" },
      { path: "/brands/zz", expect: "answers" },
      { path: "/collections/zz-collection", expect: "answers" },
      { path: "/moodboard", expect: "answers" },
      { path: "/media/old/old/photo.webp", expect: "absent" },
      { path: "/_next/image?url=%2Fmedia%2Fold%2Fold%2Fphoto.webp&w=640&q=75", expect: "absent" },
    ]);
  });
});

describe("runSmoke", () => {
  const answering = (statuses: Readonly<Record<string, number>>) => async (url: string) => ({ status: statuses[new URL(url).pathname] ?? 200 });

  it("passes when every address answers as it must", async () => {
    const result = await runSmoke("http://127.0.0.1:3002", [{ path: "/", expect: "answers" }, { path: "/gone.png", expect: "absent" }], null, answering({ "/gone.png": 404 }));
    expect(result).toEqual({ ok: true, failures: [] });
  });

  it("fails on a 500, on a file added but not served, on a file taken away but still served, and on no answer", async () => {
    const fetcher = async (url: string) => {
      if (url.endsWith("/down")) throw new Error("ECONNREFUSED");
      return answering({ "/boom": 500, "/added.png": 404, "/gone.png": 200, "/hidden": 404 })(url);
    };
    const result = await runSmoke(
      "http://127.0.0.1:3002",
      [
        { path: "/boom", expect: "answers" },
        { path: "/added.png", expect: "present" },
        { path: "/gone.png", expect: "absent" },
        { path: "/down", expect: "answers" },
        { path: "/hidden", expect: "answers" },
      ],
      null,
      fetcher,
    );
    expect(result.ok).toBe(false);
    expect(result.failures).toEqual([
      "/boom answered 500",
      "/added.png answered 404, not the file the publish added",
      "/gone.png answered 200, though the file was taken away",
      "/down did not answer",
    ]);
  });

  it("sends npm run serve's own credentials with every request when it has them", async () => {
    const seen: (string | null)[] = [];
    await runSmoke("http://127.0.0.1:3002", [{ path: "/", expect: "answers" }], "Basic c2VydmU6eA==", async (_url, init) => {
      seen.push(new Headers(init.headers).get("authorization"));
      return { status: 200 };
    });
    expect(seen).toEqual(["Basic c2VydmU6eA=="]);
  });
});

describe("npm run serve's arguments", () => {
  it("defaults to port 3000 and server processes on the next two", () => {
    expect(parseArgs([], {})).toEqual({ port: 3000, host: undefined, backends: [3001, 3002], pollMs: 1000, tunnel: false });
    expect(parseArgs(["--port=3200", "--host=127.0.0.1", "--poll=500"], {})).toEqual({ port: 3200, host: "127.0.0.1", backends: [3201, 3202], pollMs: 500, tunnel: false });
    expect(parseArgs(["--tunnel", "--port=3200"], {})).toMatchObject({ port: 3200, tunnel: true });
    expect(parseArgs([], { PORT: "8080" }).port).toBe(8080);
  });

  it.each([["--port=0"], ["--port=70000"], ["--backends=3001"], ["--backends=3000,3001"], ["--backends=3001,3001"], ["--poll=10"], ["--verbose"]])("refuses %s", (arg) => {
    expect(() => parseArgs([arg], {})).toThrow();
  });
});
