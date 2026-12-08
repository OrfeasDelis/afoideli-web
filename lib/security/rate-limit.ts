// In-memory limits for the site password (proxy.ts) and the agent API (lib/agent-api/limits.ts): a fixed-window counter
// for request rates, and a guard for failed authentication that locks a key (a client address) out for a growing time.
// Past a ceiling of failures across all keys the guard goes on alert for a while: then only keys that succeeded lately
// may try, and every other key is refused without its attempt being checked, so that no number of addresses buys more
// than the ceiling's guesses, while no one can shut out those already in. Every map is bounded: when it is full, the key
// touched longest ago is dropped. A limit kept in memory covers one server process; a second process or a restart starts
// from zero, so a hosted copy also needs a limit at its edge (docs/agent-api.md). The clock is injectable for tests.

export type Clock = () => number;

export interface WindowLimit {
  /** Hits allowed in one window. */
  readonly limit: number;
  readonly windowMs: number;
}

export interface WindowLimiter {
  /** Counts a hit for `key`: 0 when it is within the limit, else the milliseconds left in its window. */
  hit(key: string): number;
  /** What a hit for `key` would answer now, without counting it or keeping the key. */
  peek(key: string): number;
}

export interface LockoutPolicy {
  /** The first lock-out; each further one doubles it. */
  readonly baseMs: number;
  /** The longest lock-out. */
  readonly maxMs: number;
  /** A key with no lock-out for this long starts again from the first. */
  readonly forgetMs: number;
}

export interface FailureGuardOptions {
  /** Failures of one key in a window that lock it out. */
  readonly perKey: WindowLimit;
  /** Failures across all keys in a window that put the guard on alert, for alertMs: only keys good lately may try then. */
  readonly global: WindowLimit;
  readonly alertMs: number;
  /** How long a success keeps a key good: free to try while the guard is on alert. */
  readonly goodForMs: number;
  readonly lockout: LockoutPolicy;
  readonly maxKeys?: number;
  readonly now?: Clock;
}

export interface FailureGuard {
  /** The milliseconds until `key` may try again (its own lock-out, or the alert for a key not good lately), else 0. */
  lockedFor(key: string): number;
  /** Records a failed attempt by `key`; returns lockedFor(key) after it. */
  fail(key: string): number;
  /** A successful attempt: the key's failures in the window are forgiven (its lock-out history is not). */
  succeed(key: string): void;
  /** Whether failures across all keys reached the ceiling lately. */
  alerted(): boolean;
}

/** Keys a limiter keeps before it drops the one touched longest ago. */
export const DEFAULT_MAX_KEYS = 10_000;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/**
 * Failed authentication, for the site password and the agent API alike: 10 failures from one address in 15 minutes lock
 * it out for a minute, each further lock-out doubles (to a day at most, forgotten after a day without one); after 100
 * failures across all addresses in 15 minutes, for the next 15 minutes every address that did not authenticate in the
 * last day counts as locked out. A request that brings no credentials is not a failure for the site password: a browser
 * asks for the password that way. Every gate checks the credential before it asks this guard, so a right one always
 * passes, at once: the guard decides only how a wrong one is answered, and whether it is counted, and so limits no
 * guessing. What protects each gate is a key or password nobody can guess (npm run agent:keygen).
 */
export const FAILED_AUTHENTICATION: Omit<FailureGuardOptions, "now" | "maxKeys"> = {
  perKey: { limit: 10, windowMs: 15 * MINUTE },
  global: { limit: 100, windowMs: 15 * MINUTE },
  alertMs: 15 * MINUTE,
  goodForMs: DAY,
  lockout: { baseMs: MINUTE, maxMs: DAY, forgetMs: DAY },
};

interface Window {
  readonly start: number;
  readonly count: number;
}

interface KeyState {
  readonly failures: Window;
  readonly lockedUntil: number;
  readonly lockouts: number;
  readonly lastLockout: number;
}

function assertLimit(limit: WindowLimit): void {
  if (!Number.isInteger(limit.limit) || limit.limit < 1) throw new RangeError("rate-limit: a limit is a positive whole number");
  if (!(limit.windowMs > 0)) throw new RangeError("rate-limit: a window is a positive number of milliseconds");
}

/** Sets `key` as the most recently touched, dropping the oldest key once the map holds more than `maxKeys`. */
function touch<V>(map: Map<string, V>, key: string, value: V, maxKeys: number): void {
  map.delete(key);
  map.set(key, value);
  if (map.size > maxKeys) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
}

/** The window `now` falls in, counting one more hit: a new window when the old one has passed. */
function counted(window: Window | undefined, now: number, windowMs: number): Window {
  return window === undefined || now - window.start >= windowMs ? { start: now, count: 1 } : { start: window.start, count: window.count + 1 };
}

export function createWindowLimiter(limit: WindowLimit, options: { readonly now?: Clock; readonly maxKeys?: number } = {}): WindowLimiter {
  assertLimit(limit);
  const now = options.now ?? Date.now;
  const maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
  const windows = new Map<string, Window>();
  const wait = (window: Window, time: number): number => (window.count <= limit.limit ? 0 : window.start + limit.windowMs - time);
  return {
    hit(key) {
      const time = now();
      const window = counted(windows.get(key), time, limit.windowMs);
      touch(windows, key, window, maxKeys);
      return wait(window, time);
    },
    peek(key) {
      const time = now();
      return wait(counted(windows.get(key), time, limit.windowMs), time);
    },
  };
}

const FRESH: KeyState = { failures: { start: 0, count: 0 }, lockedUntil: 0, lockouts: 0, lastLockout: 0 };

/** The state after one more failure: a lock-out, doubled for each recent one, once the window holds the limit. */
function failed(state: KeyState, time: number, options: FailureGuardOptions): KeyState {
  const failures = counted(state.failures.count === 0 ? undefined : state.failures, time, options.perKey.windowMs);
  if (failures.count < options.perKey.limit) return { ...state, failures };
  const { baseMs, maxMs, forgetMs } = options.lockout;
  const lockouts = (time - state.lastLockout > forgetMs ? 0 : state.lockouts) + 1;
  const length = Math.min(baseMs * 2 ** (lockouts - 1), maxMs);
  return { failures: { start: time, count: 0 }, lockedUntil: time + length, lockouts, lastLockout: time };
}

export function createFailureGuard(options: FailureGuardOptions): FailureGuard {
  assertLimit(options.perKey);
  assertLimit(options.global);
  const now = options.now ?? Date.now;
  const maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
  const states = new Map<string, KeyState>();
  /** When each key last succeeded. */
  const good = new Map<string, number>();
  let global: Window | undefined;
  let alertUntil = 0;

  const alerted = (): boolean => now() < alertUntil;
  const isGood = (key: string): boolean => now() - (good.get(key) ?? Number.NEGATIVE_INFINITY) <= options.goodForMs;
  const lockedFor = (key: string): number => {
    const time = now();
    const own = (states.get(key)?.lockedUntil ?? 0) - time;
    const alert = alerted() && !isGood(key) ? alertUntil - time : 0;
    return Math.max(own, alert, 0);
  };

  return {
    lockedFor,
    alerted,
    fail(key) {
      const time = now();
      touch(states, key, failed(states.get(key) ?? FRESH, time, options), maxKeys);
      global = counted(global, time, options.global.windowMs);
      if (global.count >= options.global.limit) {
        alertUntil = time + options.alertMs;
        global = undefined;
      }
      return lockedFor(key);
    },
    succeed(key) {
      touch(good, key, now(), maxKeys);
      const state = states.get(key);
      if (state !== undefined) touch(states, key, { ...state, failures: { start: 0, count: 0 } }, maxKeys);
    },
  };
}
