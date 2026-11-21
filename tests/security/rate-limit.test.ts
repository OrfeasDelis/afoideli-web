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

  it("says what a hit would answer without counting one, and keeps no key for a look", () => {
    const time = clock();
    const limiter = createWindowLimiter({ limit: 2, windowMs: 1000 }, { now: time.now, maxKeys: 2 });
    expect([limiter.peek("a"), limiter.peek("a"), limiter.peek("a")]).toEqual([0, 0, 0]);
    expect([limiter.hit("a"), limiter.hit("a")]).toEqual([0, 0]);
    time.advance(300);
    expect([limiter.peek("a"), limiter.peek("a")]).toEqual([700, 700]);
    // Looks at other keys drop no key that was counted.
    limiter.peek("b");
    limiter.peek("c");
    expect(limiter.hit("a")).toBe(700);
    time.advance(700);
    expect(limiter.peek("a")).toBe(0);
  });
});

const OPTIONS: Omit<FailureGuardOptions, "now"> = {
  perKey: { limit: 3, windowMs: 60_000 },
  global: { limit: 10, windowMs: 60_000 },
  alertMs: 30_000,
  goodForMs: 100_000,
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

  it("goes on alert once failures across all keys reach the ceiling: a key with no recent success is then refused", () => {
    const { guard } = guarded();
    for (let i = 0; i < 10; i += 1) guard.fail(`address-${i}`);
    expect(guard.alerted()).toBe(true);
    expect(guard.lockedFor("new-address")).toBe(30_000);
  });

  it("keeps letting a key that succeeded lately try, whatever others did: no one can shut out those already in", () => {
    const { guard, time } = guarded();
    guard.succeed("known");
    time.advance(60_000);
    for (let i = 0; i < 50; i += 1) guard.fail(`address-${i}`);
    expect(guard.lockedFor("known")).toBe(0);
    expect(guard.fail("known")).toBe(0);
  });

  it("forgets a success after its time, and then treats the key as any other on alert", () => {
    const { guard, time } = guarded({ goodForMs: 10_000 });
    guard.succeed("known");
    time.advance(10_001);
    for (let i = 0; i < 10; i += 1) guard.fail(`address-${i}`);
    expect(guard.lockedFor("known")).toBe(30_000);
  });

  it("ends the alert after its time", () => {
    const { guard, time } = guarded();
    for (let i = 0; i < 10; i += 1) guard.fail(`address-${i}`);
    time.advance(30_000);
    expect(guard.alerted()).toBe(false);
    expect(guard.lockedFor("new-address")).toBe(0);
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
