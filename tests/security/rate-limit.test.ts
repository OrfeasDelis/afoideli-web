// lib/security/rate-limit.ts: in-memory limits on a clock the test moves. A window limiter for request rates, and a guard
// for failed authentication that locks a key out for a growing time and, past a ceiling across all keys, everyone.
import { describe, expect, it } from "vitest";
import { createFailureGuard, createWindowLimiter, type FailureGuardOptions } from "@/lib/security/rate-limit";

function clock(start = 1_000_000): { now: () => number; advance: (ms: number) => void } {
  let time = start;
  return { now: () => time, advance: (ms) => (time += ms) };
}

describe("createWindowLimiter", () => {
  it("allows the limit in a window, then gives the time left in it", () => {
    const time = clock();
    const limiter = createWindowLimiter({ limit: 3, windowMs: 1000 }, { now: time.now });
    expect([limiter.hit("a"), limiter.hit("a"), limiter.hit("a")]).toEqual([0, 0, 0]);
    time.advance(400);
    expect(limiter.hit("a")).toBe(600);
  });

  it("starts again once the window has passed", () => {
    const time = clock();
    const limiter = createWindowLimiter({ limit: 1, windowMs: 1000 }, { now: time.now });
    expect(limiter.hit("a")).toBe(0);
    expect(limiter.hit("a")).toBe(1000);
    time.advance(1000);
    expect(limiter.hit("a")).toBe(0);
  });

  it("counts each key on its own", () => {
    const limiter = createWindowLimiter({ limit: 1, windowMs: 1000 }, { now: clock().now });
    expect(limiter.hit("a")).toBe(0);
    expect(limiter.hit("b")).toBe(0);
    expect(limiter.hit("a")).toBeGreaterThan(0);
  });

  it("keeps a bounded number of keys, dropping the one touched longest ago", () => {
    const limiter = createWindowLimiter({ limit: 1, windowMs: 1000 }, { now: clock().now, maxKeys: 2 });
    limiter.hit("a");
    limiter.hit("b");
    limiter.hit("c");
    expect(limiter.hit("a")).toBe(0);
    expect(limiter.hit("c")).toBeGreaterThan(0);
  });

  it("refuses a limit that is not a positive whole number", () => {
    expect(() => createWindowLimiter({ limit: 0, windowMs: 1000 })).toThrow(/limit/u);
    expect(() => createWindowLimiter({ limit: 1, windowMs: 0 })).toThrow(/window/u);
  });
});

const OPTIONS: Omit<FailureGuardOptions, "now"> = {
  perKey: { limit: 3, windowMs: 60_000 },
  global: { limit: 10, windowMs: 60_000 },
  globalLockMs: 30_000,
  lockout: { baseMs: 1000, maxMs: 5000, forgetMs: 100_000 },
};

function guarded(options: Partial<Omit<FailureGuardOptions, "now">> = {}) {
  const time = clock();
  return { time, guard: createFailureGuard({ ...OPTIONS, ...options, now: time.now }) };
}

describe("createFailureGuard", () => {
  it("locks a key out once it reaches its limit of failures in the window", () => {
    const { guard } = guarded();
    expect([guard.fail("a"), guard.fail("a")]).toEqual([0, 0]);
    expect(guard.lockedFor("a")).toBe(0);
    expect(guard.fail("a")).toBe(1000);
    expect(guard.lockedFor("a")).toBe(1000);
    expect(guard.lockedFor("b")).toBe(0);
  });

  it("lets the key try again when its lock-out has passed", () => {
    const { guard, time } = guarded();
    for (let i = 0; i < 3; i += 1) guard.fail("a");
    time.advance(999);
    expect(guard.lockedFor("a")).toBe(1);
    time.advance(1);
    expect(guard.lockedFor("a")).toBe(0);
  });

  it("doubles each lock-out up to the longest, and forgets them after a quiet time", () => {
    const { guard, time } = guarded({ global: { limit: 1000, windowMs: 60_000 } });
    const lockOut = (): number => {
      for (let i = 0; i < 2; i += 1) guard.fail("a");
      const locked = guard.fail("a");
      time.advance(locked);
      return locked;
    };
    expect([lockOut(), lockOut(), lockOut(), lockOut(), lockOut()]).toEqual([1000, 2000, 4000, 5000, 5000]);
    time.advance(100_001);
    expect(lockOut()).toBe(1000);
  });

  it("counts failures within the window only", () => {
    const { guard, time } = guarded();
    guard.fail("a");
    guard.fail("a");
    time.advance(60_000);
    expect(guard.fail("a")).toBe(0);
  });

  it("forgives a key's failures when it succeeds", () => {
    const { guard } = guarded();
    guard.fail("a");
    guard.fail("a");
    guard.succeed("a");
    expect(guard.fail("a")).toBe(0);
    expect(guard.fail("a")).toBe(0);
  });

  it("locks every key out once failures across all keys reach the ceiling, whatever address they name", () => {
    const { guard, time } = guarded();
    for (let i = 0; i < 10; i += 1) guard.fail(`address-${i}`);
    expect(guard.lockedFor("someone-else")).toBe(30_000);
    time.advance(30_000);
    expect(guard.lockedFor("someone-else")).toBe(0);
  });

  it("gives the longer of a key's own lock-out and the global one", () => {
    const { guard } = guarded({ globalLockMs: 500 });
    for (let i = 0; i < 3; i += 1) guard.fail("a");
    for (let i = 0; i < 7; i += 1) guard.fail(`other-${i}`);
    expect(guard.lockedFor("a")).toBe(1000);
    expect(guard.lockedFor("b")).toBe(500);
  });

  it("keeps a bounded number of keys", () => {
    const { guard } = guarded({ maxKeys: 2 });
    guard.fail("a");
    guard.fail("a");
    guard.fail("b");
    guard.fail("c");
    expect(guard.fail("a")).toBe(0);
  });
});
