// Every animation a stylesheet names is defined, and every animation defined is used. A sheet that names an animation
// whose @keyframes are missing still parses and still reports that name as its computed style, so nothing fails: the
// element simply does not move. This check reads every sheet under styles/ and compares the names the `animation` and
// `animation-name` declarations use with the @keyframes the sheets define.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const STYLES = join(import.meta.dirname, "..", "..", "styles");

/** The words of an `animation` value that are not a name: its keywords, and anything that starts a number or a time. */
const KEYWORDS = new Set([
  "none", "infinite", "linear", "ease", "ease-in", "ease-out", "ease-in-out", "step-start", "step-end", "normal", "reverse",
  "alternate", "alternate-reverse", "forwards", "backwards", "both", "running", "paused", "initial", "inherit", "unset", "revert",
]);

function sheets(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sheets(path) : name.endsWith(".css") ? [path] : [];
  });
}

/** A value without its functions, however deeply they nest: calc(var(--n, 16) * 4.5s) leaves nothing behind. */
function withoutFunctions(value: string): string {
  let rest = value;
  for (let next = rest.replace(/[\w-]*\([^()]*\)/g, " "); next !== rest; next = rest.replace(/[\w-]*\([^()]*\)/g, " ")) rest = next;
  return rest;
}

/** The animation names a sheet's text uses and the ones it defines. */
export function animationNames(css: string): { used: Set<string>; defined: Set<string> } {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const defined = new Set([...text.matchAll(/@keyframes\s+([\w-]+)/g)].map((match) => match[1] ?? ""));
  const used = new Set<string>();
  for (const [, value = ""] of text.matchAll(/(?:^|[;{\s])animation(?:-name)?\s*:\s*([^;}]+)/g)) {
    for (const word of withoutFunctions(value).split(/[\s,]+/)) {
      if (word !== "" && !KEYWORDS.has(word) && /^[a-zA-Z_]/.test(word)) used.add(word);
    }
  }
  return { used, defined };
}

describe("the stylesheets' animations", () => {
  it("are read from a declaration's value: names only, whatever functions and keywords stand beside them", () => {
    const sample = [
      "@keyframes rise { from { opacity: 0 } to { opacity: 1 } }",
      "/* animation: ghost 1s; */",
      ".a { animation: rise 0.8s ease 0.36s both; }",
      ".b { animation: slide calc(var(--count, 16) * 4.5s) linear infinite; animation-play-state: paused; }",
      ".c { animation-name: spin, rise; animation-duration: var(--duration-base); }",
      ".d { animation: none; }",
    ].join("\n");
    const { used, defined } = animationNames(sample);
    expect([...used].sort()).toEqual(["rise", "slide", "spin"]);
    expect([...defined]).toEqual(["rise"]);
  });

  it("each have their @keyframes, and no @keyframes stand unused", () => {
    const css = sheets(STYLES).map((path) => readFileSync(path, "utf8")).join("\n");
    const { used, defined } = animationNames(css);
    expect(used.size).toBeGreaterThan(0);
    expect([...used].filter((name) => !defined.has(name)).sort(), "animations named without @keyframes").toEqual([]);
    expect([...defined].filter((name) => !used.has(name)).sort(), "@keyframes no declaration names").toEqual([]);
  });
});
