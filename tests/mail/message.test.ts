// lib/mail/message.ts: the email as the mail server receives it. Headers hold only the site's words and plain addresses;
// text is RFC 2047 encoded words split between characters; the body is base64 of the UTF-8 text in lines of 76; the
// message is 7-bit; an address that is not a plain email address is never written.
import { describe, expect, it } from "vitest";
import { bodyOf, decodeWords, encodedWords, headerOf, mailDate, renderMessage, type MailMessage } from "@/lib/mail/message";

const BASE: MailMessage = {
  from: { address: "site@afoideli.test", name: "Ιστότοπος" },
  to: ["owner@afoideli.test"],
  replyTo: "visitor@example.com",
  subject: "Αίτημα",
  text: "γραμμή\nδεύτερη\r\nτρίτη\rτέταρτη",
  date: new Date(Date.UTC(2026, 0, 2, 3, 4, 5)),
  id: "fixed",
};

describe("renderMessage", () => {
  it("writes the headers in order and the body as base64 of the text with CRLF line breaks", () => {
    const message = renderMessage(BASE);
    expect(message.split("\r\n\r\n")[0]).toBe(
      [
        "From: =?UTF-8?B?zpnPg8+Ez4zPhM6/z4DOv8+C?=\r\n <site@afoideli.test>",
        "To: <owner@afoideli.test>",
        "Reply-To: <visitor@example.com>",
        "Subject: =?UTF-8?B?zpHOr8+EzrfOvM6x?=",
        "Date: Fri, 2 Jan 2026 03:04:05 +0000",
        "Message-ID: <fixed@afoideli.test>",
        "MIME-Version: 1.0",
        "Content-Type: text/plain; charset=utf-8",
        "Content-Transfer-Encoding: base64",
      ].join("\r\n"),
    );
    expect(bodyOf(message)).toBe("γραμμή\r\nδεύτερη\r\nτρίτη\r\nτέταρτη");
    expect(message.endsWith("\r\n")).toBe(true);
  });

  it("keeps the whole message 7-bit, in lines of 78 characters at most, whatever the text holds", () => {
    const text = `${"Ελληνικά και emoji 🛁 ".repeat(400)}\n.\n..\nκαι μια γραμμή με τελεία`;
    const message = renderMessage({ ...BASE, text, subject: "Αίτημα από τον ιστότοπο: Μελέτη έργου με πολύ μεγάλο θέμα 🛁" });
    expect(message).toMatch(/^[\x20-\x7e\r\n]*$/u);
    for (const line of message.split("\r\n")) expect(line.length).toBeLessThanOrEqual(78);
    expect(bodyOf(message)).toBe(text.replace(/\n/gu, "\r\n"));
    expect(decodeWords(headerOf(message, "Subject") ?? "")).toBe("Αίτημα από τον ιστότοπο: Μελέτη έργου με πολύ μεγάλο θέμα 🛁");
  });

  it("splits encoded words between characters, never inside one, each within 75 characters", () => {
    const words = encodedWords("🛁".repeat(30));
    for (const word of words) {
      expect(word.length).toBeLessThanOrEqual(75);
      const decoded = Buffer.from(word.slice(10, -2), "base64").toString("utf8");
      expect(decoded).toMatch(/^(?:🛁)+$/u);
    }
  });

  it.each([
    ["a line break", "visitor@example.com\r\nBcc: stranger@elsewhere.test"],
    ["a display name", "Visitor <visitor@example.com>"],
    ["two addresses", "visitor@example.com, stranger@elsewhere.test"],
    ["a quoted local part", '"a b"@example.com'],
  ])("never writes a Reply-To address with %s", (_label, replyTo) => {
    expect(() => renderMessage({ ...BASE, replyTo })).toThrow(RangeError);
  });

  it("never writes a message without a recipient, nor a recipient that is not a plain address", () => {
    expect(() => renderMessage({ ...BASE, to: [] })).toThrow(RangeError);
    expect(() => renderMessage({ ...BASE, to: ["owner@afoideli.test>\r\nBcc: <x@y.test"] })).toThrow(RangeError);
  });

  it("writes each recipient on a line of its own and a random id when none is given", () => {
    const message = renderMessage({ ...BASE, to: ["a@afoideli.test", "b@afoideli.test"], id: undefined });
    expect(headerOf(message, "To")).toBe("<a@afoideli.test>, <b@afoideli.test>");
    expect(headerOf(message, "Message-ID")).toMatch(/^<[0-9a-f-]{36}@afoideli\.test>$/u);
  });
});

describe("mailDate", () => {
  it("writes the date as RFC 5322 does, in UTC", () => {
    expect(mailDate(new Date(Date.UTC(2026, 10, 21, 23, 59, 9)))).toBe("Sat, 21 Nov 2026 23:59:09 +0000");
  });
});
