// lib/media-base.ts: MEDIA_BASE_URL, the one setting every picture address is written from. Unset, every address is the
// records' own path, served from public/media, as before; set, an address under /media/ is the picture store's origin
// followed by the same path, and the image optimizer may fetch from that host alone, over https, under /media/ alone.
// Only an https origin written as one is taken; no message repeats the value, since a wrong one may hold a password.
import { afterEach, describe, expect, it, vi } from "vitest";
import { builtMediaBase, MEDIA_FOLDER, mediaAddress, mediaBaseProblem, mediaRemotePatterns, parseMediaBase } from "@/lib/media-base";

const STORE = "https://abc123.public.blob.vercel-storage.com";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("MEDIA_BASE_URL's value", () => {
  it("is taken when it is an https origin written as one", () => {
    expect(mediaBaseProblem(STORE)).toBeNull();
    expect(mediaBaseProblem("https://pictures.example.gr:8443")).toBeNull();
    expect(parseMediaBase(STORE)).toBe(STORE);
    expect(parseMediaBase(`  ${STORE}  `)).toBe(STORE);
  });

  it.each([undefined, "", "   "])("is unset when it is %j: the site serves public/media", (value) => {
    expect(parseMediaBase(value)).toBeNull();
  });

  it.each([
    ["not an address", "abc123.public.blob.vercel-storage.com", "it is not an address"],
    ["over http", "http://abc123.public.blob.vercel-storage.com", "it must begin https://"],
    ["another scheme", "ftp://abc123.example", "it must begin https://"],
    ["with a user and a password", "https://owner:secret@abc123.public.blob.vercel-storage.com", "it must hold no user or password"],
    ["with a user alone", "https://owner@abc123.example", "it must hold no user or password"],
    ["with a query", `${STORE}?token=1`, "it must hold no query and no hash"],
    ["with an empty query", `${STORE}?`, "it must hold no query and no hash"],
    ["with a hash", `${STORE}#media`, "it must hold no query and no hash"],
    ["with a path", `${STORE}/media`, "it must hold no path"],
    ["with a trailing slash", `${STORE}/`, "written exactly so, in lower case, with no trailing slash and no default port"],
    ["in capitals", "https://ABC123.public.blob.vercel-storage.com", "written exactly so"],
    ["with the default port", `${STORE}:443`, "written exactly so"],
    ["with an address for a host", "https://[::1]", "it must name its host by name"],
  ])("is refused %s, in words that never repeat it", (_label, value, words) => {
    const problem = mediaBaseProblem(value);
    expect(problem).toContain(words);
    expect(problem).toContain("must be the picture store's origin, written https://<host>");
    expect(problem).not.toContain(value);
    expect(() => parseMediaBase(value)).toThrow(`MEDIA_BASE_URL ${problem ?? ""}`);
  });

  it("never repeats a password it was given", () => {
    expect(() => parseMediaBase("https://owner:hunter2@abc123.example")).toThrow(/^MEDIA_BASE_URL must be/u);
    expect(() => parseMediaBase("https://owner:hunter2@abc123.example")).not.toThrow(/hunter2/u);
  });
});

describe("the build's value", () => {
  it("is the process's own under Node, where nothing is built in", () => {
    vi.stubEnv("MEDIA_BASE_URL", STORE);
    expect(builtMediaBase()).toBe(STORE);
    vi.stubEnv("MEDIA_BASE_URL", "");
    expect(builtMediaBase()).toBeNull();
    vi.stubEnv("MEDIA_BASE_URL", "http://insecure.example");
    expect(() => builtMediaBase()).toThrow(/^MEDIA_BASE_URL must be/u);
  });
});

describe("a picture's address", () => {
  it("is the records' own path without the setting, exactly", () => {
    expect(mediaAddress(null, "/media/kronos/kronos-kore/kore-p4-1.webp")).toBe("/media/kronos/kronos-kore/kore-p4-1.webp");
  });

  it("is the store's origin before the same path with it, for a file under /media/ alone", () => {
    expect(MEDIA_FOLDER).toBe("/media/");
    expect(mediaAddress(STORE, "/media/kronos/kronos-kore/kore-p4-1.webp")).toBe(`${STORE}/media/kronos/kronos-kore/kore-p4-1.webp`);
    expect(mediaAddress(STORE, "/brands/kronos.svg")).toBe("/brands/kronos.svg");
    expect(mediaAddress(STORE, "/floor-bath/landing-bath.jpg")).toBe("/floor-bath/landing-bath.jpg");
    expect(mediaAddress(STORE, "/mediaX/a.webp")).toBe("/mediaX/a.webp");
  });
});

describe("the optimizer's remote patterns", () => {
  it("are none without the setting", () => {
    expect(mediaRemotePatterns(null)).toEqual([]);
  });

  it("are the store's one host, over https, under /media/ alone, with no query", () => {
    expect(mediaRemotePatterns(STORE)).toEqual([{ protocol: "https", hostname: "abc123.public.blob.vercel-storage.com", port: "", pathname: "/media/**", search: "" }]);
    expect(mediaRemotePatterns("https://pictures.example.gr:8443")).toEqual([{ protocol: "https", hostname: "pictures.example.gr", port: "8443", pathname: "/media/**", search: "" }]);
  });
});
