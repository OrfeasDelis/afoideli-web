// lib/security/optimizer-grants.ts: the image optimizer fetches the photograph it shrinks through the server's own router
// with a request of no headers at all, which can carry no password or cookie. Either site password lets such a request
// through for a photograph only once per optimizer request of a visitor who had the password (or the session) for that
// same photograph, within a few seconds; never for a path the optimizer does not serve.
import { describe, expect, it } from "vitest";
import { createOptimizerGrants, GRANT_MS } from "@/lib/security/optimizer-grants";

const PHOTO = "/media/kronos/kore/kore-p4-1.webp";

function clock(start = 1_000_000): { now: () => number; advance: (ms: number) => void } {
  let time = start;
  return { now: () => time, advance: (ms) => (time += ms) };
}

describe("the optimizer's grants", () => {
  it("let a photograph's fetch through once per grant, and nothing without one", () => {
    const grants = createOptimizerGrants({ now: clock().now });
    expect(grants.take(PHOTO)).toBe(false);
    grants.grant(PHOTO);
    grants.grant(PHOTO);
    expect(grants.take("/media/kronos/kore/other.webp")).toBe(false);
    expect(grants.take(PHOTO)).toBe(true);
    expect(grants.take(PHOTO)).toBe(true);
    expect(grants.take(PHOTO)).toBe(false);
  });

  it("last five seconds by default", () => {
    const time = clock();
    const grants = createOptimizerGrants({ now: time.now });
    expect(GRANT_MS).toBe(5000);
    grants.grant(PHOTO);
    time.advance(4999);
    expect(grants.take(PHOTO)).toBe(true);
    grants.grant(PHOTO);
    time.advance(5000);
    expect(grants.take(PHOTO)).toBe(false);
  });

  it("count again from one once the earlier grants have lapsed", () => {
    const time = clock();
    const grants = createOptimizerGrants({ now: time.now, grantMs: 100 });
    grants.grant(PHOTO);
    grants.grant(PHOTO);
    time.advance(100);
    grants.grant(PHOTO);
    expect(grants.take(PHOTO)).toBe(true);
    expect(grants.take(PHOTO)).toBe(false);
  });

  it("grant nothing for a path the optimizer does not serve, or for no path", () => {
    const grants = createOptimizerGrants({ now: clock().now });
    for (const path of [null, "/collections/kronos-kore", "/media/../.env", "/media/a%2e%2e/b.webp"]) grants.grant(path);
    for (const path of ["/collections/kronos-kore", "/media/../.env", "/media/a%2e%2e/b.webp"]) expect(grants.take(path)).toBe(false);
  });

  it("keep at most a thousand photographs waiting, dropping the oldest", () => {
    const grants = createOptimizerGrants({ now: clock().now });
    for (let i = 0; i <= 1000; i += 1) grants.grant(`/media/a/b/${i}.webp`);
    expect(grants.take("/media/a/b/0.webp")).toBe(false);
    expect(grants.take("/media/a/b/1.webp")).toBe(true);
    expect(grants.take("/media/a/b/1000.webp")).toBe(true);
  });
});
