// lib/preview.ts: the switch of the preview route (/ds-preview, the component gallery), on in development and review
// builds. The route renders unless SITE_STAGE is production or DS_PREVIEW is off; an empty variable counts as unset,
// DS_PREVIEW is read as lib/env.ts reads it (on, off, true, false, 1 and 0, so that the value the deployment uses
// never stops the build), and any other value stops with the variable's name, so a mistyped switch never silently
// turns the route on or off. The switch is the build's, so that prerendered and on-demand pages agree whatever the
// server's environment: next.config.ts hands both variables to the build through `env`, and Next.js writes their
// values in place of each literal process.env.NAME read, so lib/preview.ts reads them in no other form.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { isPreviewEnabled, switchStage } from "@/lib/preview";

const PREVIEW_FILE = join(import.meta.dirname, "..", "..", "lib", "preview.ts");

/** Whether a node is the expression process.env. */
function isProcessEnv(node: ts.Node): node is ts.PropertyAccessExpression {
  return ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "process" && node.name.text === "env";
}

/** Each read of process.env in a source: the variable's name where it is read as process.env.NAME, else "process.env". */
function processEnvReads(text: string): string[] {
  const source = ts.createSourceFile("preview.ts", text, ts.ScriptTarget.Latest, true);
  const reads: string[] = [];
  const visit = (node: ts.Node): void => {
    if (isProcessEnv(node)) {
      const { parent } = node;
      reads.push(ts.isPropertyAccessExpression(parent) && parent.expression === node ? parent.name.text : "process.env");
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return reads;
}

describe("isPreviewEnabled", () => {
  it.each([
    ["nothing set: a review build, the default stage", {}],
    ["the review stage", { SITE_STAGE: "review" }],
    ["DS_PREVIEW true in review", { SITE_STAGE: "review", DS_PREVIEW: "true" }],
    ["DS_PREVIEW on, as lib/env.ts reads it", { DS_PREVIEW: "On" }],
    ["empty variables, read as unset", { SITE_STAGE: "", DS_PREVIEW: "" }],
  ])("is on for %s", (_label, env) => {
    expect(isPreviewEnabled(env)).toBe(true);
  });

  it.each([
    ["the production stage", { SITE_STAGE: "production" }],
    ["the production stage, even with DS_PREVIEW true", { SITE_STAGE: "production", DS_PREVIEW: "true" }],
    ["DS_PREVIEW false", { DS_PREVIEW: "false" }],
    ["DS_PREVIEW false in review", { SITE_STAGE: "review", DS_PREVIEW: "false" }],
    ["DS_PREVIEW off, the deployment's value", { DS_PREVIEW: "off" }],
    ["DS_PREVIEW 0", { DS_PREVIEW: "0" }],
  ])("is off for %s", (_label, env) => {
    expect(isPreviewEnabled(env)).toBe(false);
  });

  it.each([
    ["DS_PREVIEW", { DS_PREVIEW: "maybe" }],
    ["DS_PREVIEW", { DS_PREVIEW: "yes" }],
    ["SITE_STAGE", { SITE_STAGE: "staging" }],
  ])("refuses an unknown value of %s, naming it", (name, env) => {
    expect(() => isPreviewEnabled(env)).toThrow(name);
  });

  it("names the stage the switch was built for, review when none is named", () => {
    expect(switchStage({})).toBe("review");
    expect(switchStage({ SITE_STAGE: " " })).toBe("review");
    expect(switchStage({ SITE_STAGE: "production" })).toBe("production");
  });

  it("reads the process environment by default", () => {
    expect(isPreviewEnabled()).toBe(isPreviewEnabled({ SITE_STAGE: process.env.SITE_STAGE, DS_PREVIEW: process.env.DS_PREVIEW }));
  });

  it("reads each variable as a literal process.env.NAME, the form the build replaces with the value it was built with", () => {
    // MEDIA_BASE_URL is the build's too: lib/stage-guard.ts holds the server to the picture store the build was made with.
    expect(processEnvReads(readFileSync(PREVIEW_FILE, "utf8")).sort()).toEqual(["DS_PREVIEW", "MEDIA_BASE_URL", "SITE_STAGE"]);
    expect(processEnvReads(readFileSync(PREVIEW_FILE.replace(/preview\.ts$/u, "media-base.ts"), "utf8"))).toEqual(["MEDIA_BASE_URL"]);
    expect(processEnvReads("const a = process.env.X; const b = process.env; const c = process.env['Y'];")).toEqual([
      "X",
      "process.env",
      "process.env",
    ]);
  });
});
