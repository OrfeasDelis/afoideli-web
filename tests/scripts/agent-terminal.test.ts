// scripts/lib/agent/terminal.ts: text from a changeset reaches the owner's terminal only with its control characters
// shown as escapes, so that it cannot move the cursor, rewrite a line, change the terminal or read other than it is.
import { describe, expect, it } from "vitest";
import { terminalSafe, terminalValue } from "../../scripts/lib/agent/terminal";

describe("terminalValue", () => {
  it("escapes a value's own line breaks too, so that it cannot forge a line of the output", () => {
    expect(terminalValue("ok\nValidation against the site as it is now: no problems.")).toBe("ok\\u{a}Validation against the site as it is now: no problems.");
    expect(terminalValue("a\r\n\u{1b}[2J")).toBe("a\\u{d}\\u{a}\\u{1b}[2J");
  });
});

describe("terminalSafe", () => {
  it("keeps ordinary text, Greek included, and the line breaks the command writes", () => {
    expect(terminalSafe("Κουζίνα Poetica, 60 × 120 cm\nnext line")).toBe("Κουζίνα Poetica, 60 × 120 cm\nnext line");
  });

  it.each([
    ["an escape sequence", "\u001b[2J\u001b[1;1H", "\\u{1b}[2J\\u{1b}[1;1H"],
    ["a carriage return that would overwrite the line", "ok\rforged", "ok\\u{d}forged"],
    ["a C1 control sequence introducer", "a\u009b31mb", "a\\u{9b}31mb"],
    ["a bell and a delete", "\u0007\u007f", "\\u{7}\\u{7f}"],
    ["a right-to-left override", "a\u{202e}b", "a\\u{202e}b"],
    ["an isolate", "\u{2066}x\u{2069}", "\\u{2066}x\\u{2069}"],
    ["a tab", "a\tb", "a\\u{9}b"],
    ["a line separator", "a\u{2028}b", "a\\u{2028}b"],
    ["a zero-width space and a byte order mark", "\u{200b}x\u{feff}", "\\u{200b}x\\u{feff}"],
  ])("shows %s as escapes", (_label, text, shown) => {
    expect(terminalSafe(text)).toBe(shown);
  });
});
