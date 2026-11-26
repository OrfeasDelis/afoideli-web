// The clay behind the request areas (--site-color-surface-request in styles/tokens.css): one warm tone beyond the
// palette, by the owner's decision, used as a surface only. Its value must keep the contrast the palette gives on a light
// ground: ink text at 7:1, secondary text at WCAG AA's 4.5:1 and a control's border at 3:1. The base colours are read
// from the original design package's tokens (design-system/vendor/tokens.json).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string): string => readFileSync(path, "utf8");

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

type Entry = { name?: string; value?: string };

/** Every { name, value } entry anywhere in tokens.json (the base colours sit under color.tokens). */
function entries(node: unknown): Entry[] {
  if (Array.isArray(node)) return node.flatMap(entries);
  if (node === null || typeof node !== "object") return [];
  const own = node as Entry;
  return [...(typeof own.name === "string" ? [own] : []), ...Object.values(node).flatMap(entries)];
}

const all = entries(JSON.parse(read("design-system/vendor/tokens.json")));
const base = (name: string): string => all.find((t) => t.name === name)?.value ?? "";

describe("site request surface token", () => {
  const css = read("styles/tokens.css");
  const clay = /--site-color-surface-request:\s*(#[0-9a-fA-F]{6})\s*;/.exec(css)?.[1] ?? "";

  it("is defined as a six-digit hex", () => {
    expect(clay).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it("carries ink text at 7:1 or more", () => {
    expect(contrast(clay, base("base-ink"))).toBeGreaterThanOrEqual(7);
  });

  it("carries secondary text (stone-600) at 4.5:1 or more", () => {
    expect(contrast(clay, base("base-stone-600"))).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the control stone (stone-500) at 3:1 or more", () => {
    expect(contrast(clay, base("base-stone-500"))).toBeGreaterThanOrEqual(3);
  });
});
