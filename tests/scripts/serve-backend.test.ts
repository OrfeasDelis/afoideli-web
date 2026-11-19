// scripts/lib/serve/backend.ts with real child processes that stand in for next start: a process is ready only when the
// port was free, its own output said it is ready and it answers; a port another process holds is refused; a process that
// never says so, or ends first, is not taken for a server. No real build is needed.
import { createServer, type Server } from "node:net";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { BACKEND_HOST, portIsFree, startBackend, type BackendHandle } from "../../scripts/lib/serve/backend";

const handles: BackendHandle[] = [];
const blockers: Server[] = [];

afterEach(async () => {
  await Promise.all(handles.splice(0).map((handle) => handle.stop()));
  await Promise.all(blockers.splice(0).map((server) => new Promise<void>((done) => server.close(() => done()))));
});

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, BACKEND_HOST, () => done()));
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((done) => server.close(() => done()));
  return port;
}

/** A stand-in for next start: listens on the port, then prints what it is told to. */
const fakeServer = (port: number, say: string) => [
  process.execPath,
  "-e",
  `require("node:http").createServer((q, s) => s.end("ok")).listen(${port}, "${BACKEND_HOST}", () => console.log(${JSON.stringify(say)}))`,
];

const probe = async (port: number): Promise<number | null> => {
  try {
    return (await fetch(`http://${BACKEND_HOST}:${port}/`)).status;
  } catch {
    return null;
  }
};

const options = (port: number, command: readonly string[], readyTimeoutMs = 10_000) => ({ root: process.cwd(), port, env: process.env, probe, log: () => undefined, readyTimeoutMs, command });

describe("startBackend", { timeout: 20_000 }, () => {
  it("is ready when its process says Next.js is ready and answers, and stops", async () => {
    const port = await freePort();
    const handle = await startBackend(options(port, fakeServer(port, "✓ Ready in 12ms")));
    handles.push(handle);
    expect(await probe(port)).toBe(200);
    await handle.stop();
    expect(await handle.exited).not.toBeUndefined();
    expect(await probe(port)).toBeNull();
  });

  it("refuses a port another process listens on, starting nothing", async () => {
    const port = await freePort();
    const blocker = createServer();
    blockers.push(blocker);
    await new Promise<void>((done) => blocker.listen(port, BACKEND_HOST, () => done()));
    expect(await portIsFree(port)).toBe(false);
    await expect(startBackend(options(port, fakeServer(port, "✓ Ready in 12ms")))).rejects.toThrow(/taken by another process/u);
  });

  it("is not taken for a server while its process has not said it is ready, even when the port answers", async () => {
    const port = await freePort();
    await expect(startBackend(options(port, fakeServer(port, "starting…"), 1500))).rejects.toThrow(/not ready in time/u);
    expect(await probe(port)).toBeNull();
  });

  it("is refused when its process ends before it is ready", async () => {
    const port = await freePort();
    await expect(startBackend(options(port, [process.execPath, "-e", "process.exit(1)"]))).rejects.toThrow(/ended before it was ready/u);
  });
});
