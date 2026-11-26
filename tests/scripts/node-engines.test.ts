// The Node.js versions package.json admits. Every command the owner runs on the server (npm run serve, content:check,
// digest, verify, agent:keygen, agent:publish and the rest) is `node scripts/<name>.ts` with no flag, which only a
// Node.js that strips TypeScript's types by default can run: Node 22 does so from 22.18.0 (on 22.17.0, «TypeError
// [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension ".ts"», measured). The range starts there, stays below Node 23
// (a move to Node 24 is planned for later, before Node 22's support ends in April 2027), and the lock file's copy says
// the same, since npm compares a machine's Node.js with it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Manifest {
  readonly engines: { readonly node: string };
  readonly scripts: Readonly<Record<string, string>>;
}

const manifest = JSON.parse(readFileSync("package.json", "utf8")) as Manifest;
const lock = JSON.parse(readFileSync("package-lock.json", "utf8")) as { packages: Record<string, { engines?: { node?: string } }> };

/** The first Node 22 that runs a .ts file with no flag. */
const STRIPS_TYPES_FROM = [22, 18, 0] as const;

function range(text: string): { readonly from: readonly number[]; readonly below: number } {
  const match = /^>=(\d+)\.(\d+)\.(\d+) <(\d+)$/u.exec(text);
  if (match === null) throw new Error(`engines.node is not of the form ">=a.b.c <d": ${text}`);
  return { from: [Number(match[1]), Number(match[2]), Number(match[3])], below: Number(match[4]) };
}

const atLeast = (version: readonly number[], floor: readonly number[]): boolean => {
  for (let index = 0; index < floor.length; index += 1) {
    const [part, least] = [version[index] ?? 0, floor[index] ?? 0];
    if (part !== least) return part > least;
  }
  return true;
};

describe("the Node.js versions the project admits", () => {
  it("starts at the first Node 22 that runs the owner's .ts scripts without a flag, and stays below Node 23", () => {
    const { from, below } = range(manifest.engines.node);
    expect(from[0]).toBe(22);
    expect(atLeast(from, STRIPS_TYPES_FROM)).toBe(true);
    expect(below).toBe(23);
  });

  it("is written the same in the lock file, which npm compares a machine's Node.js with", () => {
    expect(lock.packages[""]?.engines?.node).toBe(manifest.engines.node);
  });

  it("runs every owner's script as plain node scripts/<name>.ts, which is what needs that range", () => {
    const typed = Object.values(manifest.scripts).filter((command) => /\bnode\s+(?:\S+\s+)*scripts\/\S+\.ts\b/u.test(command));
    expect(typed.length).toBeGreaterThan(10);
    for (const command of typed) expect(command).not.toMatch(/--experimental-(?:strip|transform)-types/u);
  });
});
