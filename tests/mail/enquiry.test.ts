// lib/mail/enquiry.ts, the path of an enquiry from the form's data to the mail server, with a fake transport that
// records exactly what it was given and a clock the test sets: the message for a known request from a Greek and from an
// English page; every refusal (a bad address, a line break in a name, an over-long message, the box left unticked, the
// honeypot filled, too early, an expired or forged token, too many from one address, too many for the site, data the form
// does not make); a mail server that fails; no mail settings. Nothing about the visitor reaches the log.
import { describe, expect, it } from "vitest";
import type { MailEnv } from "@/lib/env";
import { handleEnquiry, refererPath, type EnquiryDeps, type EnquirySite } from "@/lib/mail/enquiry";
import { issueFormToken } from "@/lib/mail/form-token";
import { createEnquiryLimits, ENQUIRY_LIMITS } from "@/lib/mail/limits";
import { bodyOf, decodeWords, headerOf } from "@/lib/mail/message";
import { SmtpError, type SmtpEnvelope } from "@/lib/mail/smtp";
import type { MailTransport } from "@/lib/mail/transport";

/** 00:15 on 21 November 2026 in Athens. */
const NOW = Date.UTC(2026, 10, 20, 22, 15);
const KEY = Buffer.alloc(32, 7);
const OPENED = issueFormToken(NOW - 60_000, KEY);

const MAIL: MailEnv = {
  SMTP_HOST: "mail.afoideli.test",
  SMTP_PORT: 465,
  SMTP_SECURITY: "tls",
  SMTP_USER: "site@afoideli.test",
  SMTP_PASSWORD: "[test] not a password",
  ENQUIRY_FROM: "site@afoideli.test",
  ENQUIRY_TO: ["owner@afoideli.test", "kolonaki@afoideli.test"],
};

const SITE: EnquirySite = {
  url: "https://www.afoideli.test",
  showrooms: new Map([
    ["peristeri", "Περιστέρι"],
    ["kolonaki", "Κολωνάκι"],
  ]),
  categories: new Map([
    ["mirrors", "Καθρέπτες"],
    ["terrazzo", "Πλακάκια · Όψη terrazzo"],
  ]),
  consent: { el: "[Δοκιμή] Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου.", en: "[Test] I agree that these details may be used." },
  sender: "Ιστότοπος Αφοί Δελή",
};

interface Sent {
  readonly envelope: SmtpEnvelope;
  readonly message: string;
}

/** A transport that records what it was given; `fail` makes it throw as a mail server's refusal would. */
function fakeTransport(sent: Sent[], fail: Error | null = null): (mail: MailEnv) => MailTransport {
  return () => ({
    send: async (envelope, message) => {
      if (fail !== null) throw fail;
      sent.push({ envelope, message });
    },
  });
}

interface Run {
  readonly sent: Sent[];
  readonly logged: string[];
  readonly deps: EnquiryDeps;
}

function setup(overrides: Partial<EnquiryDeps> & { readonly fail?: Error } = {}): Run {
  const sent: Sent[] = [];
  const logged: string[] = [];
  const deps: EnquiryDeps = {
    mail: MAIL,
    transport: fakeTransport(sent, overrides.fail ?? null),
    limits: createEnquiryLimits({ now: () => NOW }),
    site: async () => SITE,
    now: () => NOW,
    tokenKey: KEY,
    log: (line) => logged.push(line),
    ...overrides,
  };
  return { sent, logged, deps };
}

const PAGE_ITEM = JSON.stringify({ kind: "page", label: "Kronos Kore", href: "/collections/kronos-kore" });

/** A request as the Greek form sends it from a collection page. */
const VALID: Readonly<Record<string, string | readonly string[]>> = {
  type: "samples",
  showroom: "kolonaki",
  role: "designer",
  name: "Ελένη Παπαδοπούλου",
  email: "eleni@example.com",
  phone: "+30 210 0000000",
  area: "Γλυφάδα",
  message: "Καλησπέρα σας,\r\nθα ήθελα δείγματα για ένα μπάνιο 8 m².\r\n.Μια γραμμή που αρχίζει με τελεία.",
  consent: "on",
  lang: "el",
  page: "/collections/kronos-kore",
  token: OPENED,
  website: "",
  item: [PAGE_ITEM, JSON.stringify({ kind: "choice", label: "Kore · Pietra · Matt · 60×120 cm" }), JSON.stringify({ kind: "saved", label: "Zucchetti · ZOX5515", href: "/products/zucchetti-zox5515" })],
};

function form(fields: Readonly<Record<string, string | readonly string[]>>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const one of typeof value === "string" ? [value] : value) data.append(key, one);
  }
  return data;
}

const FACTS = { address: "203.0.113.9", referer: null, host: "www.afoideli.test" } as const;

/** The message with its random Message-ID left out, for an exact comparison. */
const withoutId = (message: string): string => message.replace(/^Message-ID: <[^>]+>\r\n/mu, "Message-ID: <id>\r\n");

describe("an enquiry the form sends", () => {
  it("becomes one email in Greek, as the mail server receives it, from a Greek page", async () => {
    const run = setup();
    const result = await handleEnquiry(form(VALID), FACTS, run.deps);

    expect(result).toEqual({ outcome: "sent", sent: { type: "samples", items: ["Kronos Kore", "Kore · Pietra · Matt · 60×120 cm", "Zucchetti · ZOX5515"] } });
    expect(run.sent).toHaveLength(1);
    const [{ envelope, message } = { envelope: null, message: "" }] = run.sent;
    expect(envelope).toEqual({ from: "site@afoideli.test", to: ["owner@afoideli.test", "kolonaki@afoideli.test"] });
    const head = withoutId(message).split("\r\n\r\n")[0];
    expect(head).toBe(
      [
        "From: =?UTF-8?B?zpnPg8+Ez4zPhM6/z4DOv8+CIM6Rz4bOv86vIM6UzrXOu86u?=\r\n <site@afoideli.test>",
        "To: <owner@afoideli.test>,\r\n <kolonaki@afoideli.test>",
        "Reply-To: <eleni@example.com>",
        "Subject: =?UTF-8?B?zpHOr8+EzrfOvM6xIM6xz4DPjCDPhM6/zr0gzrnPg8+Ez4zPhM6/z4A=?=\r\n =?UTF-8?B?zr86IM6UzrXOr86zzrzOsc+EzrE=?=",
        "Date: Fri, 20 Nov 2026 22:15:00 +0000",
        "Message-ID: <id>",
        "MIME-Version: 1.0",
        "Content-Type: text/plain; charset=utf-8",
        "Content-Transfer-Encoding: base64",
      ].join("\r\n"),
    );
    expect(decodeWords(headerOf(message, "Subject") ?? "")).toBe("Αίτημα από τον ιστότοπο: Δείγματα");
    expect(decodeWords(headerOf(message, "From") ?? "")).toBe("Ιστότοπος Αφοί Δελή <site@afoideli.test>");
    expect(bodyOf(message)).toBe(
      [
        "Νέο αίτημα από τον ιστότοπο",
        "",
        "Αίτημα: Δείγματα",
        "Σχετικά με: Kronos Kore",
        "Σελίδα: https://www.afoideli.test/collections/kronos-kore",
        "Επιλογές:",
        "- Kore · Pietra · Matt · 60×120 cm",
        "Από τη λίστα επιλογών:",
        "- Zucchetti · ZOX5515 (https://www.afoideli.test/products/zucchetti-zox5515)",
        "Showroom: Κολωνάκι",
        "Είστε: Αρχιτέκτονας ή διακοσμητής",
        "",
        "Ονοματεπώνυμο: Ελένη Παπαδοπούλου",
        "Email: eleni@example.com",
        "Τηλέφωνο: +30 210 0000000",
        "Περιοχή έργου: Γλυφάδα",
        "",
        "Μήνυμα:",
        "Καλησπέρα σας,",
        "θα ήθελα δείγματα για ένα μπάνιο 8 m².",
        ".Μια γραμμή που αρχίζει με τελεία.",
        "",
        "Γλώσσα της σελίδας: Ελληνικά",
        "Συγκατάθεση: επέλεξε το πλαίσιο «[Δοκιμή] Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου.»",
        "Ελήφθη: 21 Νοεμβρίου 2026 στις 00:15 (ώρα Ελλάδας)",
        "",
        "Η απάντηση σε αυτό το μήνυμα πηγαίνει στο eleni@example.com.",
        "",
      ].join("\r\n"),
    );
    // Every line of what the server receives is 7-bit and short; no line of the body can end the data.
    expect(message).toMatch(/^[\x20-\x7e\r\n]*$/u);
    expect(message.split("\r\n").every((line) => line.length <= 78 && !line.startsWith("."))).toBe(true);
    expect(run.logged).toEqual([]);
  });

  it("is written in Greek from an English page too, with the visitor's words as typed and the English consent sentence", async () => {
    const run = setup();
    const english = {
      ...VALID,
      lang: "en",
      type: "info",
      showroom: "any",
      role: "other",
      name: "Jane O'Neil",
      email: "jane.o-neil+tiles@example.co.uk",
      phone: "",
      area: "",
      message: "Hello,\nare these in stock?",
      page: "/en/products/zucchetti-zox5515",
      item: [JSON.stringify({ kind: "page", label: "Zucchetti ZOX5515", href: "/en/products/zucchetti-zox5515" })],
    };
    await handleEnquiry(form(english), FACTS, run.deps);

    const [{ message } = { message: "" }] = run.sent;
    expect(headerOf(message, "Reply-To")).toBe("<jane.o-neil+tiles@example.co.uk>");
    expect(decodeWords(headerOf(message, "Subject") ?? "")).toBe("Αίτημα από τον ιστότοπο: Πληροφορίες");
    expect(bodyOf(message)).toBe(
      [
        "Νέο αίτημα από τον ιστότοπο",
        "",
        "Αίτημα: Πληροφορίες",
        "Σχετικά με: Zucchetti ZOX5515",
        "Σελίδα: https://www.afoideli.test/en/products/zucchetti-zox5515",
        "Showroom: Όποιο εξυπηρετεί",
        "Είστε: Άλλο",
        "",
        "Ονοματεπώνυμο: Jane O'Neil",
        "Email: jane.o-neil+tiles@example.co.uk",
        "Τηλέφωνο: —",
        "Περιοχή έργου: —",
        "",
        "Μήνυμα:",
        "Hello,",
        "are these in stock?",
        "",
        "Γλώσσα της σελίδας: Αγγλικά",
        "Συγκατάθεση: επέλεξε το πλαίσιο «[Test] I agree that these details may be used.»",
        "Ελήφθη: 21 Νοεμβρίου 2026 στις 00:15 (ώρα Ελλάδας)",
        "",
        "Η απάντηση σε αυτό το μήνυμα πηγαίνει στο jane.o-neil+tiles@example.co.uk.",
        "",
      ].join("\r\n"),
    );
  });

  it("takes the page's address from a Referer of this site when the form came without its scripts", async () => {
    const run = setup();
    const withoutPage = Object.fromEntries(Object.entries(VALID).filter(([key]) => key !== "page"));
    await handleEnquiry(form(withoutPage), { ...FACTS, referer: "https://www.afoideli.test/collections/kronos-kore?x=1#enquiry" }, run.deps);
    expect(bodyOf(run.sent[0]?.message ?? "")).toContain("Σελίδα: https://www.afoideli.test/collections/kronos-kore\r\n");
  });

  it("reads no page from another site's Referer, nor from one that is not a path of this site", () => {
    expect(refererPath({ referer: "https://evil.test/collections/x", host: "www.afoideli.test" })).toBeNull();
    expect(refererPath({ referer: "javascript:alert(1)", host: "www.afoideli.test" })).toBeNull();
    expect(refererPath({ referer: "not an address", host: "www.afoideli.test" })).toBeNull();
    expect(refererPath({ referer: "https://www.afoideli.test//evil.test/x", host: "www.afoideli.test" })).toBeNull();
    expect(refererPath({ referer: "https://www.afoideli.test/contact", host: null })).toBeNull();
    expect(refererPath({ referer: "https://www.afoideli.test/contact", host: "www.afoideli.test" })).toBe("/contact");
  });

  it("sends to the settings' addresses only, whatever the data names", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, to: "stranger@elsewhere.test", bcc: "stranger@elsewhere.test" }), FACTS, run.deps);
    expect(result.outcome).toBe("refused");
    expect(run.sent).toEqual([]);
  });
});

describe("the category a request is about (D-07: Contact opened from Home's entry for an empty category)", () => {
  const FROM_HOME = { ...VALID, type: "info", page: "/contact", item: [], category: "mirrors" };

  it("writes the category's label from the taxonomy under the request type, never the address's text", async () => {
    const run = setup();
    expect((await handleEnquiry(form(FROM_HOME), FACTS, run.deps)).outcome).toBe("sent");
    const body = bodyOf(run.sent[0]?.message ?? "");
    expect(body).toContain("Αίτημα: Πληροφορίες\r\nΚατηγορία: Καθρέπτες\r\nΣελίδα: https://www.afoideli.test/contact\r\n");
    expect(body).not.toContain("mirrors");
  });

  it("names a sub-category the list shows as an entry of its own after its category", async () => {
    const run = setup();
    await handleEnquiry(form({ ...FROM_HOME, category: "terrazzo" }), FACTS, run.deps);
    expect(bodyOf(run.sent[0]?.message ?? "")).toContain("Κατηγορία: Πλακάκια · Όψη terrazzo\r\n");
  });

  it.each([
    ["a category the site does not name", "garden"],
    ["words in place of an id", "Καθρέπτες"],
    ["a line break after an id", "mirrors\r\nBcc: stranger@elsewhere.test"],
    ["an object's own key", "__proto__"],
  ])("refuses the request whole, sending nothing, for %s", async (_label, category) => {
    const run = setup();
    expect((await handleEnquiry(form({ ...FROM_HOME, category }), FACTS, run.deps)).outcome).toBe("refused");
    expect(run.sent).toEqual([]);
  });

  it("refuses a category given twice", async () => {
    const run = setup();
    expect((await handleEnquiry(form({ ...FROM_HOME, category: ["mirrors", "terrazzo"] }), FACTS, run.deps)).outcome).toBe("refused");
    expect(run.sent).toEqual([]);
  });
});

describe("an enquiry that is refused", () => {
  it.each([
    ["an address that is not one", { email: "eleni@example" }, [{ field: "email", problem: "email" }]],
    ["an address with a line break, as a header injection tries", { email: "eleni@example.com\r\nBcc: stranger@elsewhere.test" }, [{ field: "email", problem: "characters" }]],
    ["an address with a display name", { email: "Eleni <eleni@example.com>" }, [{ field: "email", problem: "email" }]],
    ["a name with a line break", { name: "Ελένη\r\nBcc: stranger@elsewhere.test" }, [{ field: "name", problem: "characters" }]],
    ["a name with a direction override", { name: "Ελένη \u202Eευκ" }, [{ field: "name", problem: "characters" }]],
    ["a message with a control character", { message: "γεια\u0000σας" }, [{ field: "message", problem: "characters" }]],
    ["an over-long message", { message: "α".repeat(5001) }, [{ field: "message", problem: "long" }]],
    ["an over-long name", { name: "α".repeat(121) }, [{ field: "name", problem: "long" }]],
    ["an empty name and the box left unticked", { name: "   ", consent: "" }, [{ field: "name", problem: "required" }, { field: "consent", problem: "consent" }]],
    ["no request type", { type: "" }, [{ field: "type", problem: "required" }]],
    ["a request type the form does not offer", { type: "price" }, [{ field: "type", problem: "choice" }]],
    ["a showroom the form does not offer", { showroom: "athens" }, [{ field: "showroom", problem: "choice" }]],
    ["a role the form does not offer", { role: "Ιδιώτης" }, [{ field: "role", problem: "choice" }]],
  ] as const)("says which field and why for %s, and sends nothing", async (_label, change, problems) => {
    const run = setup();
    const fields: Readonly<Record<string, string | readonly string[]>> = { ...VALID, ...change };
    const result = await handleEnquiry(form(fields), FACTS, run.deps);

    expect(result.outcome).toBe("invalid");
    expect(result.problems).toEqual(problems);
    expect(result.values?.name).toBe(fields.name);
    expect(run.sent).toEqual([]);
  });

  it("refuses the request whole, saying nothing more, when the honeypot is filled in", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, website: "https://spam.test" }), FACTS, run.deps);
    expect(result.outcome).toBe("refused");
    expect(run.sent).toEqual([]);
  });

  it("refuses a form sent sooner after it was opened than a person can fill it in", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, token: issueFormToken(NOW - 1500, KEY) }), FACTS, run.deps);
    expect(result.outcome).toBe("early");
    expect(run.sent).toEqual([]);
  });

  it.each([
    ["older than a day", issueFormToken(NOW - 25 * 60 * 60 * 1000, KEY)],
    ["signed by another server process", issueFormToken(NOW - 60_000, Buffer.alloc(32, 8))],
    ["forged with a time of its own", `${(NOW - 60_000).toString(36)}.${"A".repeat(43)}`],
    ["missing", ""],
  ])("answers a form whose token is %s with a new token, and sends nothing", async (_label, token) => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, token }), FACTS, run.deps);
    expect(result.outcome).toBe("expired");
    expect(result.token).toBe(issueFormToken(NOW, KEY));
    expect(run.sent).toEqual([]);
  });

  it("refuses more requests from one address than its limit, whether they were valid or not", async () => {
    const run = setup();
    const limit = ENQUIRY_LIMITS.address[0]?.limit ?? 0;
    for (let count = 0; count < limit; count += 1) await handleEnquiry(form({ ...VALID, email: "not an address" }), FACTS, run.deps);
    const result = await handleEnquiry(form(VALID), FACTS, run.deps);

    expect(result).toEqual({ outcome: "limited", values: expect.objectContaining({ name: VALID.name }) });
    expect(run.sent).toEqual([]);
    // Another address is not held back by the first one's requests; an IPv6 address counts by its /64.
    expect((await handleEnquiry(form(VALID), { ...FACTS, address: "2001:db8::1" }, run.deps)).outcome).toBe("sent");
    for (let count = 0; count < limit - 1; count += 1) await handleEnquiry(form(VALID), { ...FACTS, address: `2001:db8::${count + 2}` }, run.deps);
    expect((await handleEnquiry(form(VALID), { ...FACTS, address: "2001:db8::ffff" }, run.deps)).outcome).toBe("limited");
  });

  it("refuses more messages than the site's limit, from however many addresses", async () => {
    const run = setup();
    const limit = ENQUIRY_LIMITS.site[0]?.limit ?? 0;
    for (let count = 0; count < limit; count += 1) {
      expect((await handleEnquiry(form(VALID), { ...FACTS, address: `198.51.100.${count + 1}` }, run.deps)).outcome).toBe("sent");
    }
    const result = await handleEnquiry(form(VALID), { ...FACTS, address: "192.0.2.200" }, run.deps);

    expect(result.outcome).toBe("busy");
    expect(run.sent).toHaveLength(limit);
  });

  it.each([
    ["a key the form never writes", { cc: "stranger@elsewhere.test" }],
    ["a field given twice", { name: ["Ελένη", "Ελένη"] }],
    ["an item that is not JSON", { item: ["not json"] }],
    ["an item with a key the form never writes", { item: [JSON.stringify({ kind: "page", label: "Kore", to: "x" })] }],
    ["an item whose address leaves the site", { item: [JSON.stringify({ kind: "saved", label: "Kore", href: "//evil.test/x" })] }],
    ["an item with a line break", { item: [JSON.stringify({ kind: "choice", label: "Kore\r\nBcc: x@y.test" })] }],
    ["more items than the form attaches", { item: Array.from({ length: 51 }, (_, index) => JSON.stringify({ kind: "saved", label: `Item ${index}` })) }],
    ["an over-long item", { item: [JSON.stringify({ kind: "saved", label: "α".repeat(301) })] }],
    ["a page that is not a path of this site", { page: "https://evil.test/" }],
    ["a language the site does not have", { lang: "fr" }],
    ["a consent that is not the box's", { consent: "yes" }],
  ])("refuses data the form does not make, with %s, and sends nothing", async (_label, change) => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, ...change }), FACTS, run.deps);
    expect(result).toEqual({ outcome: "refused" });
    expect(run.sent).toEqual([]);
  });

  it("refuses a file where the form sends text", async () => {
    const run = setup();
    const data = form(VALID);
    data.set("message", new Blob(["a file"]), "message.txt");
    expect(await handleEnquiry(data, FACTS, run.deps)).toEqual({ outcome: "refused" });
  });

  it("ignores Next.js's own keys of a form posted before the page's scripts ran", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, $ACTION_ID_0123abcd: "", $ACTION_KEY: "k0" }), FACTS, run.deps);
    expect(result.outcome).toBe("sent");
  });
});

describe("when the message cannot be sent", () => {
  it("says it failed, keeps what was entered, and logs the stage and code with no word of the request", async () => {
    const run = setup({ fail: new SmtpError("auth", 535, "the server refused") });
    const result = await handleEnquiry(form(VALID), FACTS, run.deps);

    expect(result).toEqual({ outcome: "failed", values: expect.objectContaining({ email: "eleni@example.com", message: VALID.message }) });
    expect(run.logged).toEqual(["enquiry: not sent: the mail server failed at auth (535)"]);
    const log = run.logged.join("\n");
    for (const value of [VALID.name, VALID.email, VALID.phone, VALID.area, "δείγματα", "owner@afoideli.test"]) expect(log).not.toContain(value);
  });

  it("names an error that is not the mail server's by its kind alone", async () => {
    const run = setup({ fail: new TypeError(`no route to ${String(VALID.email)}`) });
    await handleEnquiry(form(VALID), FACTS, run.deps);
    expect(run.logged).toEqual(["enquiry: not sent: TypeError"]);
  });

  it("sends nothing and says so when the site has no mail settings, after the same checks", async () => {
    const run = setup({ mail: null });
    expect((await handleEnquiry(form(VALID), FACTS, run.deps)).outcome).toBe("unconfigured");
    expect((await handleEnquiry(form({ ...VALID, email: "x" }), FACTS, run.deps)).outcome).toBe("invalid");
    expect(run.sent).toEqual([]);
    expect(run.logged).toEqual([]);
  });
});
