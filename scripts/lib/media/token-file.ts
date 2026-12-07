// The store's token as the owner keeps it, in a text file outside the repository (upload-images.bat names it): a line
// BLOB_READ_WRITE_TOKEN=<the token>. Read as Notepad may have written it: with a byte-order mark (UTF-8, or UTF-16 when
// saved as "Unicode"), with Windows line ends, blank lines and # comments, with spaces around the name, the equals sign or
// the value, with the value in double or single quotes, or with `export ` before the name. Nothing it says repeats the
// value, nor any line of the file, which may hold it.

export type TokenFileResult = { readonly ok: true; readonly token: string } | { readonly ok: false; readonly problem: string };

const NAME = "BLOB_READ_WRITE_TOKEN";
const LINE = /^(?:export\s+)?BLOB_READ_WRITE_TOKEN\s*=(.*)$/u;
/** A store's read-write token, as scripts/media-upload.ts checks it again. */
const TOKEN = /^vercel_blob_rw_[A-Za-z0-9]+_[A-Za-z0-9_-]{8,}$/u;
/** Anything shaped as a token, anywhere in a text. */
const ANY_TOKEN = /vercel_blob_rw_[A-Za-z0-9]+_[A-Za-z0-9_-]+/gu;

/**
 * A text as it may be shown: anything shaped as a store's token replaced by words, for the messages that repeat what was
 * typed (an argument, a file's name), where a token pasted by mistake would otherwise be shown.
 */
export function maskTokens(text: string): string {
  return text.replace(ANY_TOKEN, "[a token]");
}

/** The file's text: UTF-16 where its byte-order mark says so, else UTF-8, without the mark. */
export function decodeTokenFile(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  return new TextDecoder("utf-8").decode(bytes).replace(/^﻿/u, "");
}

/** The value without one pair of matching quotes around it, and without the spaces inside them. */
function unquoted(value: string): string {
  const first = value[0];
  if (value.length >= 2 && (first === '"' || first === "'") && value.endsWith(first)) return value.slice(1, -1).trim();
  return value;
}

/** The token the file's text holds, or what is wrong with it, in words that never repeat a value. */
export function tokenFromText(text: string): TokenFileResult {
  const values: string[] = [];
  let bare = false;
  for (const raw of text.split(/\r\n|\n|\r/u)) {
    const line = raw.replace(/^﻿/u, "").trim();
    if (line === "" || line.startsWith("#")) continue;
    const match = LINE.exec(line);
    if (match === null) {
      if (line.startsWith("vercel_blob_rw_") || unquoted(line).startsWith("vercel_blob_rw_")) bare = true;
      continue;
    }
    values.push(unquoted((match[1] ?? "").trim()));
  }
  if (values.length === 0) {
    return {
      ok: false,
      problem: bare
        ? `the file holds a token without its name: write the line as ${NAME}=<the token>`
        : `the file holds no line ${NAME}=<the token>`,
    };
  }
  if (values.length > 1) return { ok: false, problem: `the file holds ${NAME} more than once: keep one line` };
  const token = values[0] ?? "";
  if (token === "") return { ok: false, problem: `the line ${NAME}= holds no token` };
  if (!TOKEN.test(token)) return { ok: false, problem: `the value of ${NAME} does not look like a store's read-write token (vercel_blob_rw_…): copy it again from the store's settings` };
  return { ok: true, token };
}
