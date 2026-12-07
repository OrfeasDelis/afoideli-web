// upload-images.bat, the owner's double-click upload of the pictures to the store: the token file is one setting at its
// top, outside the repository, which AFOIDELI_BLOB_ENV may replace; the batch file never reads the token itself (the
// Node.js way in reads the file, scripts/media-upload-with-file.ts), so no line of it can show the token; it refuses a
// file inside the folder; it runs the dry run first and stops on any answer of it but 0 and 2; it uploads only after the
// owner types a word, and goes past a Hobby account's month only after the owner types that the account is on Pro; it
// ends with the report's summary and a closing line for each answer the upload can give, which never tells the owner to
// run it again when the store itself refused the upload. These are checks of its text:
// cmd's own reading of it is not run here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STORE_REFUSES } from "../../../scripts/media-upload.ts";

const lines = readFileSync("upload-images.bat", "utf8").split("\r\n");
const code = lines.filter((line) => line.trim() !== "" && !/^rem\b/iu.test(line.trim()));

describe("upload-images.bat", () => {
  it("names the token file once, at its top, outside the repository, and lets AFOIDELI_BLOB_ENV name another", () => {
    expect(code.filter((line) => line.includes("blob.env"))).toEqual(['set "BLOB_ENV=C:\\Users\\user\\Desktop\\secrets\\blob.env.txt"']);
    expect(code.indexOf('set "BLOB_ENV=C:\\Users\\user\\Desktop\\secrets\\blob.env.txt"')).toBeLessThan(5);
    expect(code).toContain('if defined AFOIDELI_BLOB_ENV set "BLOB_ENV=%AFOIDELI_BLOB_ENV%"');
  });

  it("never reads, sets or shows the token itself: only the Node.js way in reads the file", () => {
    for (const line of code) expect(line, line).not.toMatch(/BLOB_READ_WRITE_TOKEN=%|%BLOB_READ_WRITE_TOKEN%|type "%BLOB_ENV%"|type %BLOB_ENV%|findstr[^&]*BLOB_ENV/u);
    expect(code.filter((line) => line.includes("%BLOB_ENV%") && line.startsWith("node "))).toEqual([
      'node scripts\\media-upload-with-file.ts "%BLOB_ENV%" --dry-run',
      'node scripts\\media-upload-with-file.ts "%BLOB_ENV%" --apply %PLAN_ARG%',
    ]);
    // Inside a block in parentheses, the path is quoted, so that a ")" in it cannot end the block.
    for (const line of code.filter((each) => each.includes("(echo") && each.includes("%BLOB_ENV%"))) expect(line, line).toContain('"%BLOB_ENV%" &');
  });

  it("refuses a token file inside the folder, before anything runs", () => {
    const refusal = code.findIndex((line) => line.includes("inside this folder"));
    expect(refusal).toBeGreaterThan(0);
    expect(refusal).toBeLessThan(code.findIndex((line) => line.includes("--dry-run")));
  });

  it("runs the dry run first, then uploads only after the word UPLOAD and the plan's question, and ends with the report's summary", () => {
    const dry = code.findIndex((line) => line.includes("--dry-run"));
    const ask = code.findIndex((line) => line.startsWith('set /p "ANSWER='));
    const check = code.findIndex((line) => line.startsWith('if /i not "%ANSWER%"=="UPLOAD"'));
    const plan = code.findIndex((line) => line.startsWith('set /p "PLAN='));
    const apply = code.findIndex((line) => line.includes("--apply"));
    const report = code.findIndex((line) => line.includes("type .media-upload\\latest.txt"));
    expect([dry, ask, check, plan, apply, report].every((index) => index > 0)).toBe(true);
    expect(dry < ask && ask < check && check < plan && plan < apply && apply < report).toBe(true);
    expect(code.at(-1)).toBe("pause");
  });

  it("stops after the dry run on any answer but 0 (all is well) and 2 (pictures that differ, never replaced)", () => {
    const stop = code.findIndex((line) => line.startsWith('if not "%CHECKED%"=="0" if not "%CHECKED%"=="2" ('));
    expect(stop).toBeGreaterThan(code.findIndex((line) => line.includes("--dry-run")));
    expect(stop).toBeLessThan(code.findIndex((line) => line.startsWith('set /p "ANSWER=')));
    expect(code[stop]).toContain("exit /b 1");
  });

  it("passes --plan=pro only when the owner types PRO, and --plan=hobby otherwise", () => {
    expect(code).toContain('set "PLAN_ARG=--plan=hobby"');
    expect(code).toContain('if /i "%PLAN%"=="PRO" set "PLAN_ARG=--plan=pro"');
    expect(code.filter((line) => line.includes("--plan=pro"))).toEqual(['if /i "%PLAN%"=="PRO" set "PLAN_ARG=--plan=pro"']);
    expect(code.findIndex((line) => line === 'set "PLAN_ARG=--plan=hobby"')).toBeLessThan(code.findIndex((line) => line.includes("--plan=pro")));
  });

  it("closes with a line for each answer of the upload, and claims no read back it did not make", () => {
    const done = code.filter((line) => line.startsWith('if "%UPLOADED%"=="0" ('));
    expect(done).toHaveLength(1);
    expect(done[0]).toContain("how many were only compared by size");
    expect(code.filter((line) => line.startsWith('if "%UPLOADED%"=="2" ('))[0]).toContain("will not replace them");
    expect(code.filter((line) => line.startsWith('if not "%UPLOADED%"=="0" if not "%UPLOADED%"=="2" if "%STOREWIDE%"=="0" ('))).toHaveLength(1);
  });

  it("tells the owner not to run it again as it is when the store itself refused the upload, which the report says", () => {
    const report = code.indexOf(code.find((line) => line.includes("type .media-upload\\latest.txt")) ?? "");
    const reset = code.indexOf('set "STOREWIDE=0"');
    const found = code.indexOf(`findstr /c:"${STORE_REFUSES}" .media-upload\\latest.txt >nul 2>nul && set "STOREWIDE=1"`);
    expect(report).toBeGreaterThan(0);
    expect(reset).toBeGreaterThan(report);
    expect(found).toBe(reset + 1);
    const closing = code.filter((line) => line.includes("%UPLOADED%") && line.includes("(echo"));
    const refused = closing.filter((line) => line.includes('"%STOREWIDE%"=="1"'));
    expect(refused).toHaveLength(1);
    expect(refused[0]).toContain("would only fail again");
    for (const line of closing.filter((each) => each.includes("run this again"))) expect(line, line).toContain('if "%STOREWIDE%"=="0"');
  });
});
