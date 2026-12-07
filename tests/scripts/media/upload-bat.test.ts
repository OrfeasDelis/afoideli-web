// upload-images.bat, the owner's double-click upload of the pictures to the store: the token file is one setting at its
// top, outside the repository, which AFOIDELI_BLOB_ENV may replace; the batch file never reads the token itself (the
// Node.js way in reads the file, scripts/media-upload-with-file.ts), so no line of it can show the token; it refuses a
// file inside the folder; it runs the dry run first and the upload only after the owner types a word; it ends with the
// report's summary.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const lines = readFileSync("upload-images.bat", "utf8").split("\r\n");
const code = lines.filter((line) => line.trim() !== "" && !/^rem\b/iu.test(line.trim()));

describe("upload-images.bat", () => {
  it("names the token file once, at its top, outside the repository, and lets AFOIDELI_BLOB_ENV name another", () => {
    expect(code.filter((line) => line.includes("blob.env"))).toEqual(['set "BLOB_ENV=C:\\Users\\user\\Desktop\\secrets\\blob.env.txt"']);
    expect(code.indexOf('set "BLOB_ENV=C:\\Users\\user\\Desktop\\secrets\\blob.env.txt"')).toBeLessThan(5);
    expect(code).toContain('if defined AFOIDELI_BLOB_ENV set "BLOB_ENV=%AFOIDELI_BLOB_ENV%"');
  });

  it("never reads, sets or shows the token itself: only the Node.js way in reads the file", () => {
    for (const line of code) expect(line, line).not.toMatch(/BLOB_READ_WRITE_TOKEN=%|%BLOB_READ_WRITE_TOKEN%|type "%BLOB_ENV%"|type %BLOB_ENV%|findstr/u);
    expect(code.filter((line) => line.includes("%BLOB_ENV%") && line.startsWith("node "))).toEqual([
      'node scripts\\media-upload-with-file.ts "%BLOB_ENV%" --dry-run',
      'node scripts\\media-upload-with-file.ts "%BLOB_ENV%" --apply',
    ]);
  });

  it("refuses a token file inside the folder, before anything runs", () => {
    const refusal = code.findIndex((line) => line.includes("inside this folder"));
    expect(refusal).toBeGreaterThan(0);
    expect(refusal).toBeLessThan(code.findIndex((line) => line.includes("--dry-run")));
  });

  it("runs the dry run first, then uploads only after the word UPLOAD, and ends with the report's summary", () => {
    const dry = code.findIndex((line) => line.includes("--dry-run"));
    const ask = code.findIndex((line) => line.startsWith('set /p "ANSWER='));
    const check = code.findIndex((line) => line.startsWith('if /i not "%ANSWER%"=="UPLOAD"'));
    const apply = code.findIndex((line) => line.includes("--apply"));
    const report = code.findIndex((line) => line.includes("type .media-upload\\latest.txt"));
    expect([dry, ask, check, apply, report].every((index) => index > 0)).toBe(true);
    expect(dry < ask && ask < check && check < apply && apply < report).toBe(true);
    expect(code.at(-1)).toBe("pause");
  });
});
