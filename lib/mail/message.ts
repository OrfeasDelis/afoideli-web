// One plain-text email as the mail server receives it after DATA (RFC 5322 and MIME): its headers, then its body as
// base64 of the UTF-8 text in lines of 76. The whole message is 7-bit ASCII in lines of at most 78 characters, so it
// needs no SMTP extension, and no line of it can begin with a dot or end the data early whatever the visitor typed: the
// visitor's words travel only inside the base64 body. Every header is written here from the site's own words and from
// addresses that passed isEmailAddress (lib/mail/rules.ts), which allows no space, quote, comma, angle bracket or line
// break; an address that does not is a programming error, and nothing is written for it.
import { randomUUID } from "node:crypto";
import { isEmailAddress } from "./rules.ts";

export interface MailMessage {
  /** The sending account's address and the display name the site gives it. */
  readonly from: { readonly address: string; readonly name: string };
  readonly to: readonly string[];
  /** The visitor's address, where a reply goes. */
  readonly replyTo: string;
  /** The site's own words: never a visitor's. */
  readonly subject: string;
  readonly text: string;
  readonly date: Date;
  /** The id's left part; random when not given. */
  readonly id?: string;
}

const CRLF = "\r\n";
/** The base64 line length MIME sets (RFC 2045, 6.8). */
const BASE64_LINE = 76;
/**
 * Bytes of UTF-8 in one encoded word: 42 bytes make 56 base64 characters, a word of 68, within RFC 2047's 75, and
 * «Subject: » with one word stays within the 78 characters a line should keep to (RFC 5322, 2.1.1).
 */
const WORD_BYTES = 42;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

function address(value: string): string {
  if (!isEmailAddress(value)) throw new RangeError("mail: an address that is not a plain email address cannot be written in a header");
  return `<${value}>`;
}

/** The text in RFC 2047 encoded words of UTF-8, each within 75 characters, split between characters, never inside one. */
export function encodedWords(text: string): readonly string[] {
  const words: string[] = [];
  let chunk = "";
  for (const character of text) {
    if (Buffer.byteLength(chunk + character, "utf8") > WORD_BYTES) {
      words.push(chunk);
      chunk = "";
    }
    chunk += character;
  }
  if (chunk !== "" || words.length === 0) words.push(chunk);
  return words.map((word) => `=?UTF-8?B?${Buffer.from(word, "utf8").toString("base64")}?=`);
}

/** A header whose value is text: encoded words, one per line after the first, each folded line starting with a space. */
function textHeader(name: string, text: string): string {
  return `${name}: ${encodedWords(text).join(`${CRLF} `)}`;
}

const pad = (value: number): string => String(value).padStart(2, "0");

/** The date as RFC 5322 writes it, in UTC: «Sat, 21 Nov 2026 08:05:09 +0000». */
export function mailDate(date: Date): string {
  const day = DAYS[date.getUTCDay()] ?? "Sun";
  const month = MONTHS[date.getUTCMonth()] ?? "Jan";
  const time = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
  return `${day}, ${date.getUTCDate()} ${month} ${date.getUTCFullYear()} ${time} +0000`;
}

/** The text with its line breaks as CRLF, MIME's canonical form for text; its words are not touched. */
function canonical(text: string): string {
  return text.replace(/\r\n|\r|\n/gu, CRLF);
}

/** base64 of the bytes, in lines of 76 characters. */
function base64Lines(bytes: Buffer): string {
  const encoded = bytes.toString("base64");
  const lines: string[] = [];
  for (let start = 0; start < encoded.length; start += BASE64_LINE) lines.push(encoded.slice(start, start + BASE64_LINE));
  return lines.join(CRLF);
}

/** The message as the server receives it after DATA, without the final dot; every line ends in CRLF. */
export function renderMessage(message: MailMessage): string {
  if (message.to.length === 0) throw new RangeError("mail: a message needs a recipient");
  const domain = message.from.address.split("@")[1] ?? "localhost";
  const headers = [
    // The address on a line of its own, and each recipient on one, so that the lines keep to 78 characters.
    `${textHeader("From", message.from.name)}${CRLF} ${address(message.from.address)}`,
    `To: ${message.to.map(address).join(`,${CRLF} `)}`,
    `Reply-To: ${address(message.replyTo)}`,
    textHeader("Subject", message.subject),
    `Date: ${mailDate(message.date)}`,
    `Message-ID: <${message.id ?? randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
  ];
  return `${headers.join(CRLF)}${CRLF}${CRLF}${base64Lines(Buffer.from(canonical(message.text), "utf8"))}${CRLF}`;
}

/** The text of a message's body, decoded, as a test or a reader of the fake transport sees it. */
export function bodyOf(rendered: string): string {
  const [, body = ""] = rendered.split(`${CRLF}${CRLF}`);
  return Buffer.from(body.replace(/\r\n/gu, ""), "base64").toString("utf8");
}

/** A header's value as written, its folded lines joined, or null. */
export function headerOf(rendered: string, name: string): string | null {
  const [head = ""] = rendered.split(`${CRLF}${CRLF}`);
  const unfolded = head.replace(/\r\n /gu, " ");
  const line = unfolded.split(CRLF).find((entry) => entry.toLowerCase().startsWith(`${name.toLowerCase()}: `));
  return line === undefined ? null : line.slice(name.length + 2);
}

/** Encoded words read back as text, for tests and the fake transport. */
export function decodeWords(value: string): string {
  return value.replace(/=\?UTF-8\?B\?([A-Za-z0-9+/=]*)\?=(?:\s+(?==\?UTF-8\?B\?))?/gu, (_, encoded: string) => Buffer.from(encoded, "base64").toString("utf8"));
}
