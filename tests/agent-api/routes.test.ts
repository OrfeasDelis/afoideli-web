// lib/agent-api/routes.ts: each address and method of the API names one action; the rest of an address is one path, never
// decoded; an empty segment matches nothing; an address that exists answers 405 to another method, with those it takes.
import { describe, expect, it } from "vitest";
import { apiSegments, matchRoute, ROUTES } from "@/lib/agent-api/routes";

const ID = "cs-0123456789abcdef01234567";

function action(method: string, path: string): string | null {
  const segments = apiSegments(`/api/agent/v1/${path}`);
  if (segments === null) return null;
  const result = matchRoute(method, segments);
  return result.kind === "match" ? result.match.route.action : result.kind;
}

describe("matchRoute", () => {
  it.each([
    ["GET", "status", "status"],
    ["GET", "schema", "schema"],
    ["GET", "content", "listContent"],
    ["GET", "content/brands/kronos.json", "readContent"],
    ["POST", "changesets", "createChangeset"],
    ["GET", "changesets", "listChangesets"],
    ["GET", `changesets/${ID}`, "getChangeset"],
    ["DELETE", `changesets/${ID}`, "discardChangeset"],
    ["PUT", `changesets/${ID}/content/collections/kronos-kore.json`, "putContent"],
    ["DELETE", `changesets/${ID}/content/collections/kronos-kore.json`, "deleteContent"],
    ["PUT", `changesets/${ID}/media/media/kronos/kore/a.webp`, "putMedia"],
    ["DELETE", `changesets/${ID}/media/media/kronos/kore/a.webp`, "deleteMedia"],
    ["POST", `changesets/${ID}/validate`, "validate"],
    ["POST", `changesets/${ID}/submit`, "submit"],
    ["POST", `changesets/${ID}/publish`, "publish"],
    ["POST", `changesets/${ID}/reject`, "reject"],
    ["GET", "publishes", "listPublishes"],
    ["GET", "publishes/before/pub-0123456789abcdef01234567", "listPublishes"],
    ["GET", `changesets/before/${ID}`, "listChangesets"],
    ["POST", "publishes/pub-0123456789abcdef01234567/revert", "revert"],
  ])("routes %s %s to %s", (method, path, expected) => {
    expect(action(method, path)).toBe(expected);
  });

  it("marks publish, reject, the list of publishes and revert as the owner's", () => {
    expect(ROUTES.filter((route) => route.owner).map((route) => route.action)).toEqual(["publish", "reject", "listPublishes", "listPublishes", "revert"]);
  });

  it("gives the rest of an address as written, one path", () => {
    const result = matchRoute("GET", ["content", "brands%2F..", "x.json"]);
    expect(result.kind === "match" && result.match.rest).toBe("brands%2F../x.json");
  });

  it("matches nothing with an empty segment", () => {
    expect(action("GET", "content/brands//x.json")).toBe("none");
    expect(action("GET", "status/")).toBe("none");
    expect(action("PUT", `changesets/${ID}/content/`)).toBe("none");
  });

  it("answers an address with another method as method, and an unknown one as none", () => {
    expect(matchRoute("DELETE", ["status"])).toEqual({ kind: "method", allow: ["GET"] });
    expect(matchRoute("PUT", ["changesets"])).toEqual({ kind: "method", allow: ["POST", "GET"] });
    expect(action("GET", "nothing")).toBe("none");
  });
});

describe("apiSegments", () => {
  it("takes the segments after /api/agent/v1/ only", () => {
    expect(apiSegments("/api/agent/v1/changesets/x")).toEqual(["changesets", "x"]);
    expect(apiSegments("/api/agent/v1")).toBeNull();
    expect(apiSegments("/api/agent/v10/status")).toBeNull();
    expect(apiSegments("/api/other")).toBeNull();
  });
});
