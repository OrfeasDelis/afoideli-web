// scripts/lib/serve/supervisor.ts with fake server processes: a moved marker is checked, a new process started on the
// other port, smoke-checked and switched in, the old one drained and stopped; a failed check, start or smoke check rolls
// the publishes back and keeps the old process serving; the image cache is emptied when a photograph went; a process
// that ends by itself is replaced.
import { describe, expect, it } from "vitest";
import type { BackendHandle } from "../../scripts/lib/serve/backend";
import { createSupervisor, type SupervisorDeps } from "../../scripts/lib/serve/supervisor";

interface FakeBackend extends BackendHandle {
  readonly stopped: () => boolean;
  crash(code: number): void;
}

function fakeBackend(port: number): FakeBackend {
  let stopped = false;
  let end: (code: number | null) => void = () => undefined;
  const exited = new Promise<number | null>((resolve) => (end = resolve));
  return {
    port,
    exited,
    stopped: () => stopped,
    stop: async () => {
      stopped = true;
      end(0);
    },
    crash: (code) => end(code),
  };
}

function setup(overrides: Partial<SupervisorDeps> = {}) {
  const events: string[] = [];
  const started: FakeBackend[] = [];
  let sequence = 0;
  let routed: number | null = null;
  const deps: SupervisorDeps = {
    startBackend: async (port) => {
      const backend = fakeBackend(port);
      started.push(backend);
      events.push(`start ${port}`);
      return backend;
    },
    readSequence: async () => sequence,
    checkContent: async () => [],
    smokeTargets: async () => [{ path: "/", expect: "answers" }],
    smoke: async (port) => {
      events.push(`smoke ${port}`);
      return { ok: true, failures: [] };
    },
    rollBack: async (after, reason) => {
      events.push(`roll back after ${after}: ${reason}`);
      return { removedMedia: false };
    },
    mediaRemovedAfter: async () => false,
    clearImageCache: async () => {
      events.push("clear image cache");
    },
    route: (port) => {
      routed = port;
      events.push(`route ${String(port)}`);
    },
    drained: async (port) => {
      events.push(`drained ${port}`);
    },
    recover: async () => {
      events.push("recover");
    },
    log: () => undefined,
    now: () => 0,
    ...overrides,
  };
  const supervisor = createSupervisor(deps, { ports: [3001, 3002] });
  return {
    supervisor,
    events,
    started,
    publish: () => (sequence += 1),
    routed: () => routed,
  };
}

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

describe("the supervisor", () => {
  it("starts serving from the first port the marker it finds", async () => {
    const { supervisor, events } = setup();
    await supervisor.start();
    expect(events).toEqual(["start 3001", "route 3001"]);
    expect(supervisor.active()).toBe(3001);
    expect(supervisor.sequence()).toBe(0);
  });

  it("does nothing while the marker does not move", async () => {
    const { supervisor, events } = setup();
    await supervisor.start();
    await supervisor.tick();
    expect(events).toEqual(["start 3001", "route 3001"]);
  });

  it("switches to a checked new process on the other port when the marker moves, then drains and stops the old one", async () => {
    const { supervisor, events, started, publish, routed } = setup();
    await supervisor.start();
    publish();
    await supervisor.tick();
    expect(events).toEqual(["start 3001", "route 3001", "start 3002", "smoke 3002", "route 3002", "drained 3001"]);
    expect(routed()).toBe(3002);
    expect(started[0]?.stopped()).toBe(true);
    expect(supervisor.sequence()).toBe(1);
    publish();
    await supervisor.tick();
    expect(supervisor.active()).toBe(3001);
  });

  it("empties the image cache before the new process starts when a publish took a photograph away", async () => {
    const { supervisor, events, publish } = setup({ mediaRemovedAfter: async () => true });
    await supervisor.start();
    publish();
    await supervisor.tick();
    expect(events).toEqual(["start 3001", "route 3001", "clear image cache", "start 3002", "smoke 3002", "route 3002", "drained 3001"]);
  });

  it("rolls back and keeps the old process when the content check fails", async () => {
    const { supervisor, events, publish } = setup({ checkContent: async () => [{ file: "brands/x.json", path: "", rule: "schema", message: "bad" }] });
    await supervisor.start();
    publish();
    await supervisor.tick();
    expect(events).toEqual(["start 3001", "route 3001", "roll back after 0: npm run serve did not show it: the content check found 1 problem"]);
    expect(supervisor.active()).toBe(3001);
    expect(supervisor.sequence()).toBe(1);
    await supervisor.tick();
    expect(events).toHaveLength(3);
  });

  it("rolls back and keeps the old process when the new one does not start", async () => {
    let calls = 0;
    const { supervisor, events, publish } = setup({
      startBackend: async (port) => {
        calls += 1;
        if (calls > 1) throw new Error(`the server process on ${port} ended before it was ready`);
        return fakeBackend(port);
      },
    });
    await supervisor.start();
    publish();
    await supervisor.tick();
    expect(events.at(-1)).toMatch(/^roll back after 0: .*did not start: the server process on 3002 ended/u);
    expect(supervisor.active()).toBe(3001);
  });

  it("rolls back, stops the new process and keeps the old when the smoke check finds a fault, emptying the cache if photographs went", async () => {
    const { supervisor, events, started, publish } = setup({
      smoke: async () => ({ ok: false, failures: ["/collections/x answered 500"] }),
      rollBack: async (after, reason) => {
        events.push(`roll back after ${after}: ${reason}`);
        return { removedMedia: true };
      },
    });
    await supervisor.start();
    publish();
    await supervisor.tick();
    expect(events.slice(2)).toEqual(["start 3002", "roll back after 0: npm run serve did not show it: the new server process failed its check: /collections/x answered 500", "clear image cache"]);
    expect(started[1]?.stopped()).toBe(true);
    expect(supervisor.active()).toBe(3001);
  });

  it("handles one marker change at a time", async () => {
    const { supervisor, events, publish } = setup();
    await supervisor.start();
    publish();
    await Promise.all([supervisor.tick(), supervisor.tick(), supervisor.tick()]);
    expect(events.filter((event) => event.startsWith("start"))).toEqual(["start 3001", "start 3002"]);
  });

  it("replaces a server process that ends by itself, putting back first a publish it may have left half applied", async () => {
    const { supervisor, events, started } = setup();
    await supervisor.start();
    started[0]?.crash(1);
    for (let i = 0; i < 20 && supervisor.active() !== 3002; i += 1) await sleep(5);
    expect(events).toEqual(["start 3001", "route 3001", "route null", "recover", "start 3002", "route 3002"]);
  });

  it("stops the process it serves from, and starts nothing after", async () => {
    const { supervisor, started, publish } = setup();
    await supervisor.start();
    await supervisor.stop();
    expect(started[0]?.stopped()).toBe(true);
    publish();
    await supervisor.tick();
    expect(started).toHaveLength(1);
  });

  it("lets the requests in flight finish before it stops the process, so that no publish is cut short", async () => {
    const { supervisor, started, events } = setup({
      drained: async (port) => {
        events.push(`drained ${port}, stopped: ${String(started[0]?.stopped())}`);
      },
    });
    await supervisor.start();
    await supervisor.stop();
    expect(events.slice(-2)).toEqual(["route null", "drained 3001, stopped: false"]);
    expect(started[0]?.stopped()).toBe(true);
  });
});

// CD-03: a step that throws between the start of a new server process and the switch (reading the publish records to
// list the addresses to check, or the check itself) left that process running: the next tick found its port taken,
// "did not start", and rolled back every publish after the last good marker, a good one included, with two processes up.
describe("the supervisor when a step throws", () => {
  /** Server processes that hold their port while they run, as next start does: a second start on a held port fails. */
  function holdingPorts() {
    const running = new Set<number>();
    const startBackend = async (port: number): Promise<BackendHandle> => {
      if (running.has(port)) throw new Error(`port ${port} is taken by another process`);
      running.add(port);
      const backend = fakeBackend(port);
      return { ...backend, stop: async () => {
        running.delete(port);
        await backend.stop();
      } };
    };
    return { running, startBackend };
  }

  it("starts no process when listing the addresses to check fails, and switches on a later tick without a rollback", async () => {
    let clock = 0;
    let failing = true;
    const ports = holdingPorts();
    const { supervisor, events, publish } = setup({
      startBackend: async (port) => {
        events.push(`start ${port}`);
        return ports.startBackend(port);
      },
      smokeTargets: async () => {
        if (failing) throw new Error("publish-record: pub-… /publish.json is damaged");
        return [{ path: "/", expect: "answers" }];
      },
      now: () => clock,
    });
    await supervisor.start();
    publish();
    await supervisor.tick();
    expect([...ports.running]).toEqual([3001]);
    expect(supervisor.active()).toBe(3001);
    expect(supervisor.sequence()).toBe(0);
    failing = false;
    clock += 60_000;
    await supervisor.tick();
    expect(events.filter((event) => event.startsWith("roll back"))).toEqual([]);
    expect(supervisor.active()).toBe(3002);
    expect(supervisor.sequence()).toBe(1);
    expect([...ports.running]).toEqual([3002]);
    publish();
    clock += 1000;
    await supervisor.tick();
    expect(supervisor.active()).toBe(3001);
    expect(events.filter((event) => event.startsWith("roll back"))).toEqual([]);
  });

  it("stops the new process when its check throws, rolls back nothing, and switches on a later tick", async () => {
    let clock = 0;
    let throwing = true;
    const ports = holdingPorts();
    const { supervisor, events, publish } = setup({
      startBackend: ports.startBackend,
      smoke: async (port) => {
        if (throwing) throw new Error("the check could not run");
        events.push(`smoke ${port}`);
        return { ok: true, failures: [] };
      },
      now: () => clock,
    });
    await supervisor.start();
    publish();
    await supervisor.tick();
    expect([...ports.running]).toEqual([3001]);
    expect(supervisor.active()).toBe(3001);
    throwing = false;
    clock += 60_000;
    await supervisor.tick();
    expect(supervisor.active()).toBe(3002);
    expect([...ports.running]).toEqual([3002]);
    expect(events.filter((event) => event.startsWith("roll back"))).toEqual([]);
  });

  it("waits longer before each new try while the step keeps failing, and starts over once one passes", async () => {
    let clock = 0;
    let failures = 3;
    const tries: number[] = [];
    const lines: string[] = [];
    const { supervisor, publish } = setup({
      smokeTargets: async () => {
        tries.push(clock);
        if (failures > 0) {
          failures -= 1;
          throw new Error("damaged");
        }
        return [];
      },
      log: (line) => lines.push(line),
      now: () => clock,
    });
    await supervisor.start();
    publish();
    for (clock = 0; clock <= 40_000; clock += 1000) await supervisor.tick();
    expect(tries).toEqual([0, 5000, 15_000, 35_000]);
    expect(supervisor.sequence()).toBe(1);
    expect(lines.filter((line) => line.includes("damaged"))[0]).toMatch(/trying again in 5 s/u);
    publish();
    failures = 1;
    tries.length = 0;
    for (clock = 41_000; clock <= 47_000; clock += 1000) await supervisor.tick();
    expect(tries).toEqual([41_000, 46_000]);
  });
});
