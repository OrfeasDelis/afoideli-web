// The review copy answers this computer only. `next start` listens on every network address unless -H names one (next
// start --help: «-H, --hostname … (default: 0.0.0.0)»), so with no .env.local, which leaves the site open, anyone on
// the same office or café network could open the owner's review copy and its preview route. package.json's start and
// proto therefore pass -H localhost: "localhost", not 127.0.0.1, for the reason scripts/lib/serve/backend.ts gives
// (with 127.0.0.1 Next.js and next-intl disagree on the request's origin, and Home answers a redirect). review-site.bat
// starts the site through npm run start, so it inherits the setting, and every caller of npm run start reaches it at
// localhost. Windows' cmd misreads a batch file without CRLF line endings (.gitattributes), so both keep them.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const scripts = (JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> }).scripts;

/** Each `next start` command of a shell line, with the arguments that follow it up to the next `&&`, `;` or `|`. */
function nextStarts(command: string): readonly string[] {
  return [...command.matchAll(/next start\b([^&;|]*)/gu)].map((match) => (match[1] ?? "").trim());
}

/** The host a next start's arguments name with -H or --hostname, or null when they name none (Next.js then takes 0.0.0.0). */
function hostOf(args: string): string | null {
  const match = /(?:^|\s)(?:-H|--hostname)(?:\s+|=)(\S+)/u.exec(args);
  return match?.[1] ?? null;
}

describe("the commands that serve the review copy on the owner's computer", () => {
  it.each(["start", "proto"])("npm run %s starts next start on localhost only", (name) => {
    const starts = nextStarts(scripts[name] ?? "");
    expect(starts.length).toBe(1);
    expect(hostOf(starts[0] ?? "")).toBe("localhost");
  });

  it("names localhost in every next start of package.json, never every address or 127.0.0.1", () => {
    const all = Object.values(scripts).flatMap(nextStarts);
    expect(all.length).toBeGreaterThan(0);
    for (const args of all) expect(hostOf(args)).toBe("localhost");
  });

  it("starts the site from review-site.bat through npm run start, and runs no next start of its own", () => {
    const lines = readFileSync("review-site.bat", "utf8").split("\r\n");
    expect(lines.filter((line) => /^call npm run start\b/u.test(line.trim()))).toEqual(["call npm run start"]);
    expect(lines.filter((line) => !/^rem\b/iu.test(line.trim())).some((line) => /\bnext start\b/u.test(line))).toBe(false);
  });

  it("opens the review copy, and runs the end-to-end tests, at localhost", () => {
    expect(readFileSync("review-site.bat", "utf8")).toContain("start http://localhost:3000");
    const playwright = readFileSync("playwright.config.ts", "utf8");
    expect(playwright).toContain("command: `npm run start -- -p ${PORT}`");
    expect(playwright).toContain("const BASE_URL = `http://localhost:${PORT}`;");
  });

  it.each(["review-site.bat", "push-to-github.bat", "upload-images.bat"])("keeps CRLF at the end of every line of %s, and no bare LF", (file) => {
    const text = readFileSync(file, "utf8");
    expect(text.endsWith("\r\n")).toBe(true);
    expect(text.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/u);
  });
});
