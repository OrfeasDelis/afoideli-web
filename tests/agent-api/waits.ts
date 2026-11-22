// For tests of code that waits between tries (the lock's, the store's renames): the waits pass at once, while the code's
// file system calls run for real, so that a test takes no time and depends on none.
import { vi } from "vitest";

/**
 * Runs `task` to its end with setTimeout faked: each turn lets the file system calls in flight finish (setImmediate is
 * left real), then fires the timers pending.
 */
export async function withoutWaits<T>(task: () => Promise<T>): Promise<T> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const run = task();
    let settled = false;
    run.then(
      () => (settled = true),
      () => (settled = true),
    );
    while (!settled) {
      await new Promise<void>((done) => setImmediate(done));
      await vi.runOnlyPendingTimersAsync();
    }
    return await run;
  } finally {
    vi.useRealTimers();
  }
}
