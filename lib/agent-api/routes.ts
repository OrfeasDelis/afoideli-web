// The agent API's addresses, under /api/agent/v1 (docs/agent-api.md gives each a request and a response). A route is a
// method, a shape of segments and the action it runs: a literal segment, the changeset or publish id, or the rest of the
// address taken as one path (a content or media path, which its action checks). Owner routes may be called with the
// owner key only. The segments are those of the address as it arrived: nothing is decoded here.
export const API_PREFIX = "/api/agent/v1";

export const METHODS = ["GET", "POST", "PUT", "DELETE"] as const;
export type Method = (typeof METHODS)[number];

export type ActionName =
  | "status"
  | "schema"
  | "listContent"
  | "readContent"
  | "createChangeset"
  | "listChangesets"
  | "getChangeset"
  | "discardChangeset"
  | "putContent"
  | "deleteContent"
  | "putMedia"
  | "deleteMedia"
  | "validate"
  | "submit"
  | "publish"
  | "reject"
  | "listPublishes"
  | "revert";

type Segment = string | { readonly id: true } | { readonly rest: true };

export interface Route {
  readonly method: Method;
  readonly segments: readonly Segment[];
  readonly action: ActionName;
  readonly owner: boolean;
}

const ID = { id: true } as const;
const REST = { rest: true } as const;

const route = (method: Method, segments: readonly Segment[], action: ActionName, owner = false): Route => ({ method, segments, action, owner });

export const ROUTES: readonly Route[] = [
  route("GET", ["status"], "status"),
  route("GET", ["schema"], "schema"),
  route("GET", ["content"], "listContent"),
  route("GET", ["content", REST], "readContent"),
  route("POST", ["changesets"], "createChangeset"),
  route("GET", ["changesets"], "listChangesets"),
  route("GET", ["changesets", "before", ID], "listChangesets"),
  route("GET", ["changesets", ID], "getChangeset"),
  route("DELETE", ["changesets", ID], "discardChangeset"),
  route("PUT", ["changesets", ID, "content", REST], "putContent"),
  route("DELETE", ["changesets", ID, "content", REST], "deleteContent"),
  route("PUT", ["changesets", ID, "media", REST], "putMedia"),
  route("DELETE", ["changesets", ID, "media", REST], "deleteMedia"),
  route("POST", ["changesets", ID, "validate"], "validate"),
  route("POST", ["changesets", ID, "submit"], "submit"),
  route("POST", ["changesets", ID, "publish"], "publish", true),
  route("POST", ["changesets", ID, "reject"], "reject", true),
  route("GET", ["publishes"], "listPublishes", true),
  route("GET", ["publishes", "before", ID], "listPublishes", true),
  route("POST", ["publishes", ID, "revert"], "revert", true),
];

export interface RouteMatch {
  readonly route: Route;
  readonly id: string | null;
  readonly rest: string | null;
}

export type RouteResult =
  | { readonly kind: "match"; readonly match: RouteMatch }
  | { readonly kind: "method"; readonly allow: readonly Method[] }
  | { readonly kind: "none" };

/** The id and the rest a route's shape takes from the segments, or null when the shape does not fit them. */
function fit(segments: readonly string[], shape: readonly Segment[]): { id: string | null; rest: string | null } | null {
  let id: string | null = null;
  for (const [index, part] of shape.entries()) {
    const segment = segments[index];
    if (segment === undefined || segment === "") return null;
    if (typeof part === "string") {
      if (segment !== part) return null;
    } else if ("id" in part) {
      id = segment;
    } else {
      const rest = segments.slice(index);
      return rest.includes("") ? null : { id, rest: rest.join("/") };
    }
  }
  return segments.length === shape.length ? { id, rest: null } : null;
}

/** The route for a method and the segments after /api/agent/v1, the methods the address allows, or nothing. */
export function matchRoute(method: string, segments: readonly string[]): RouteResult {
  const fitting = ROUTES.map((candidate) => ({ candidate, fitted: fit(segments, candidate.segments) })).filter(({ fitted }) => fitted !== null);
  const found = fitting.find(({ candidate }) => candidate.method === method);
  if (found?.fitted) return { kind: "match", match: { route: found.candidate, id: found.fitted.id, rest: found.fitted.rest } };
  if (fitting.length > 0) return { kind: "method", allow: [...new Set(fitting.map(({ candidate }) => candidate.method))] };
  return { kind: "none" };
}

/** The segments after the prefix, or null when the address is not under it. */
export function apiSegments(pathname: string): readonly string[] | null {
  if (!pathname.startsWith(`${API_PREFIX}/`)) return null;
  return pathname.slice(API_PREFIX.length + 1).split("/");
}
