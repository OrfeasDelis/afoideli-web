// lib/mail/enquiry.ts, the path of an enquiry from the form's data to the mail server, with a fake transport that
// records exactly what it was given and a clock the test sets: the message for a known request from a Greek and from an
// English page; every refusal (a bad address, a line break in a name, an over-long message, the box left unticked, the
// honeypot filled, too early, an expired or forged token, too many from one address, too many for the site, data the form
// does not make); a mail server that fails; no mail settings. Nothing about the visitor reaches the log.
import { describe, expect, it } from "vitest";
import type { MailEnv } from "@/lib/env";
import { handleEnquiry, type EnquiryDeps, type EnquirySite, type SitePage } from "@/lib/mail/enquiry";
import { createSpentTokens, issueFormToken } from "@/lib/mail/form-token";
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

/**
 * The site's pages as content would name them (components/prototype/enquiry-pages.ts does it for the site): the address
 * the site builds, what the page is in either language (its Greek address), and the record's words.
 */
const PAGES: ReadonlyMap<string, SitePage> = new Map([
  ["/collections/kronos-kore", { href: "/collections/kronos-kore", key: "/collections/kronos-kore", label: "Kronos Kore" }],
  ["/en/collections/kronos-kore", { href: "/en/collections/kronos-kore", key: "/collections/kronos-kore", label: "Kronos Kore" }],
  ["/products/zucchetti-zox5515", { href: "/products/zucchetti-zox5515", key: "/products/zucchetti-zox5515", label: "Zucchetti ZOX5515" }],
  ["/en/products/zucchetti-zox5515", { href: "/en/products/zucchetti-zox5515", key: "/products/zucchetti-zox5515", label: "Zucchetti ZOX5515" }],
  ["/collections/kronos-kore?f=pietra", { href: "/collections/kronos-kore?f=pietra&s=60x120", key: "/collections/kronos-kore?f=pietra&s=60x120", label: "Kore · Pietra · Matt · 60×120 cm" }],
  ["/en/collections/kronos-kore?f=pietra", { href: "/en/collections/kronos-kore?f=pietra&s=60x120", key: "/collections/kronos-kore?f=pietra&s=60x120", label: "Kore · Pietra · Matt · 60×120 cm" }],
  ["/contact", { href: "/contact", key: "/contact", label: null }],
  ["/en/contact", { href: "/en/contact", key: "/contact", label: null }],
]);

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
  resolve: async (path) => PAGES.get(path) ?? null,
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
    spent: createSpentTokens(),
    site: async () => SITE,
    now: () => NOW,
    tokenKey: KEY,
    log: (line) => logged.push(line),
    ...overrides,
  };
  return { sent, logged, deps };
}

const PAGE_ITEM = JSON.stringify({ kind: "page" });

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
  item: [PAGE_ITEM, JSON.stringify({ kind: "choice", href: "/collections/kronos-kore?f=pietra" }), JSON.stringify({ kind: "saved", href: "/products/zucchetti-zox5515" })],
};

function form(fields: Readonly<Record<string, string | readonly string[]>>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const one of typeof value === "string" ? [value] : value) data.append(key, one);
  }
  return data;
}

const FACTS = { address: "203.0.113.9" } as const;

/** The message with its random Message-ID left out, for an exact comparison. */
const withoutId = (message: string): string => message.replace(/^Message-ID: <[^>]+>\r\n/mu, "Message-ID: <id>\r\n");

describe("an enquiry the form sends", () => {
  it("becomes one email in Greek, as the mail server receives it, from a Greek page", async () => {
    const run = setup();
    const result = await handleEnquiry(form(VALID), FACTS, run.deps);

    expect(result).toEqual({ outcome: "sent", sent: { type: "samples", items: ["Kronos Kore", "Kore · Pietra · Matt · 60×120 cm", "Zucchetti ZOX5515"] }, token: issueFormToken(NOW, KEY) });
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
        "- Kore · Pietra · Matt · 60×120 cm (https://www.afoideli.test/collections/kronos-kore?f=pietra&s=60x120)",
        "Από τη λίστα επιλογών:",
        "- Zucchetti ZOX5515 (https://www.afoideli.test/products/zucchetti-zox5515)",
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
      item: [JSON.stringify({ kind: "page" })],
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

  it("knows the page only from the form's own page field (follow-up 1): without one, no page line, and the page's own record names nothing", async () => {
    const run = setup();
    const withoutPage = Object.fromEntries(Object.entries(VALID).filter(([key]) => key !== "page"));
    expect((await handleEnquiry(form(withoutPage), FACTS, run.deps)).outcome).toBe("unknownItem");
    const plain = await handleEnquiry(form({ ...withoutPage, item: [], token: issueFormToken(NOW - 61_000, KEY) }), { address: "203.0.113.10" }, run.deps);
    expect(plain.outcome).toBe("sent");
    expect(bodyOf(run.sent[0]?.message ?? "")).not.toContain("Σελίδα:");
  });

  it("writes the address the site builds for the page the field names, and the record's words, never the field's own text", async () => {
    const built = { href: "/en/brands/effe-built-by-the-site", key: "/brands/effe", label: "Effe" };
    const run = setup({ site: async () => ({ ...SITE, resolve: async (path) => (path === "/en/brands/effe" ? built : null) }) });
    const result = await handleEnquiry(form({ ...VALID, page: "/en/brands/effe", item: [PAGE_ITEM] }), FACTS, run.deps);
    expect(result.outcome).toBe("sent");
    expect(bodyOf(run.sent[0]?.message ?? "")).toContain("Σχετικά με: Effe\r\nΣελίδα: https://www.afoideli.test/en/brands/effe-built-by-the-site\r\n");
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

describe("attached items and the page, named from the site's content only (finding 2 of the security review)", () => {
  const PHISH = "Η πληρωμή της παραγγελίας 2611 απέτυχε, ενημερώστε τα στοιχεία στο https://afoideli-pay.example/login";

  it.each([
    ["a saved item that brings its own words", { item: [JSON.stringify({ kind: "saved", label: PHISH, href: "/products/zucchetti-zox5515" })] }],
    ["a choice that brings its own words", { item: [JSON.stringify({ kind: "choice", label: PHISH })] }],
    ["a page item that brings an address", { item: [JSON.stringify({ kind: "page", href: "/collections/kronos-kore" })] }],
    ["a saved item whose address leaves the site's grammar", { item: [JSON.stringify({ kind: "saved", href: "/)(https://afoideli-pay.example/login" })] }],
    ["a choice whose query holds a link", { item: [JSON.stringify({ kind: "choice", href: "/collections/kronos-kore?u=https://afoideli-pay.example" })] }],
    ["two page items", { item: [PAGE_ITEM, PAGE_ITEM] }],
    ["a page outside the site's grammar", { page: "/)(https://afoideli-pay.example/login" }],
    ["a page the site does not serve", { page: "/collections/no-such-collection" }],
  ])("refuses the request whole, sending nothing, for %s", async (_label, change) => {
    const run = setup();
    expect((await handleEnquiry(form({ ...VALID, ...change }), FACTS, run.deps)).outcome).toBe("refused");
    expect(run.sent).toEqual([]);
  });

  it("refuses a saved item that names no record, saying so, and keeps what was entered", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, item: [PAGE_ITEM, JSON.stringify({ kind: "saved", href: "/collections/no-such-collection" })] }), FACTS, run.deps);
    expect(result.outcome).toBe("unknownItem");
    expect(result.values?.name).toBe(VALID.name);
    expect(run.sent).toEqual([]);
  });

  it("refuses the page's own record on a page that has none", async () => {
    const run = setup();
    expect((await handleEnquiry(form({ ...VALID, page: "/contact", item: [PAGE_ITEM] }), FACTS, run.deps)).outcome).toBe("unknownItem");
    expect(run.sent).toEqual([]);
  });

  it("confirms the items by the words content gives them, never the page's", async () => {
    const run = setup();
    const result = await handleEnquiry(form(VALID), FACTS, run.deps);
    expect(result.sent?.items).toEqual(["Kronos Kore", "Kore · Pietra · Matt · 60×120 cm", "Zucchetti ZOX5515"]);
  });
});

describe("each attached item, listed once (follow-up 2 of the security re-check)", () => {
  const KORE = JSON.stringify({ kind: "saved", href: "/collections/kronos-kore" });
  const FROM_CONTACT = { ...VALID, page: "/contact" };

  it("writes fifty copies of one item as one line, and the confirmation names it once", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...FROM_CONTACT, item: Array.from({ length: 50 }, () => KORE) }), FACTS, run.deps);
    expect(result.outcome).toBe("sent");
    expect(result.sent?.items).toEqual(["Kronos Kore"]);
    expect(bodyOf(run.sent[0]?.message ?? "")).toContain("Από τη λίστα επιλογών:\r\n- Kronos Kore (https://www.afoideli.test/collections/kronos-kore)\r\nShowroom:");
  });

  it("names a record once whichever language's page names it, by its Greek address, which the owner opens (BR-26)", async () => {
    const run = setup();
    const both = [KORE, JSON.stringify({ kind: "saved", href: "/en/collections/kronos-kore" }), JSON.stringify({ kind: "saved", href: "/en/products/zucchetti-zox5515" }), JSON.stringify({ kind: "saved", href: "/products/zucchetti-zox5515" })];
    expect((await handleEnquiry(form({ ...FROM_CONTACT, item: both }), FACTS, run.deps)).sent?.items).toEqual(["Kronos Kore", "Zucchetti ZOX5515"]);
    expect(bodyOf(run.sent[0]?.message ?? "")).toContain(
      "Από τη λίστα επιλογών:\r\n- Kronos Kore (https://www.afoideli.test/collections/kronos-kore)\r\n- Zucchetti ZOX5515 (https://www.afoideli.test/products/zucchetti-zox5515)\r\nShowroom:",
    );
  });

  it("writes every attached item from an English page at its Greek address, and the page the visitor wrote from as it was (BR-26)", async () => {
    const run = setup();
    const english = {
      ...VALID,
      lang: "en",
      page: "/en/collections/kronos-kore",
      item: [PAGE_ITEM, JSON.stringify({ kind: "choice", href: "/en/collections/kronos-kore?f=pietra" }), JSON.stringify({ kind: "saved", href: "/en/products/zucchetti-zox5515" })],
    };
    expect((await handleEnquiry(form(english), FACTS, run.deps)).outcome).toBe("sent");
    const body = bodyOf(run.sent[0]?.message ?? "");
    expect(body).toContain("Σελίδα: https://www.afoideli.test/en/collections/kronos-kore\r\n");
    expect(body).toContain("Επιλογές:\r\n- Kore · Pietra · Matt · 60×120 cm (https://www.afoideli.test/collections/kronos-kore?f=pietra&s=60x120)\r\n");
    expect(body).toContain("Από τη λίστα επιλογών:\r\n- Zucchetti ZOX5515 (https://www.afoideli.test/products/zucchetti-zox5515)\r\n");
    expect(body).toContain("Γλώσσα της σελίδας: Αγγλικά\r\n");
  });

  it("writes no saved copy of the page's own record, which the email names already", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, item: [PAGE_ITEM, KORE, JSON.stringify({ kind: "saved", href: "/products/zucchetti-zox5515" })] }), FACTS, run.deps);
    expect(result.sent?.items).toEqual(["Kronos Kore", "Zucchetti ZOX5515"]);
    const body = bodyOf(run.sent[0]?.message ?? "");
    expect(body).toContain("Σχετικά με: Kronos Kore\r\n");
    expect(body).toContain("Από τη λίστα επιλογών:\r\n- Zucchetti ZOX5515 (https://www.afoideli.test/products/zucchetti-zox5515)\r\nShowroom:");
  });

  it("still counts every copy against what one request takes, and refuses a request with an item that names no record among copies", async () => {
    const run = setup();
    expect(await handleEnquiry(form({ ...FROM_CONTACT, item: Array.from({ length: 51 }, () => KORE) }), FACTS, run.deps)).toEqual({ outcome: "refused" });
    const unknown = [...Array.from({ length: 49 }, () => KORE), JSON.stringify({ kind: "saved", href: "/collections/no-such-collection" })];
    expect((await handleEnquiry(form({ ...FROM_CONTACT, item: unknown }), FACTS, run.deps)).outcome).toBe("unknownItem");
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

  // Round 17, wave 8 (BR-16; the owner's answer of 22 November: "fields first, then the time"): a form sent too soon that
  // also leaves fields wrong is told what to fix, as one sent later is, where it was told only to wait; the time is checked
  // once the fields hold. Sent without scripts, the answer then stands in the summary at the top of the form.
  it("answers a form sent too soon with what its fields lack first, and with the time only once they hold", async () => {
    const run = setup();
    const early = issueFormToken(NOW - 1500, KEY);
    const empty = await handleEnquiry(form({ ...VALID, name: "", email: "", consent: "", token: early }), FACTS, run.deps);
    expect(empty.outcome).toBe("invalid");
    expect(empty.problems?.map((problem) => problem.field)).toEqual(["name", "email", "consent"]);
    expect(empty.token).toBeUndefined();
    const filled = await handleEnquiry(form({ ...VALID, token: early }), FACTS, run.deps);
    expect(filled.outcome).toBe("early");
    expect(run.sent).toEqual([]);
  });

  it("answers a form whose token is old with what its fields lack, and a new token to send it again with", async () => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, name: "", token: issueFormToken(NOW - 25 * 60 * 60 * 1000, KEY) }), FACTS, run.deps);
    expect(result.outcome).toBe("invalid");
    expect(result.problems).toEqual([{ field: "name", problem: "required" }]);
    expect(result.token).toBe(issueFormToken(NOW, KEY));
    expect(run.sent).toEqual([]);
  });

  it.each([
    ["older than a day", issueFormToken(NOW - 25 * 60 * 60 * 1000, KEY)],
    ["signed by another server process", issueFormToken(NOW - 60_000, Buffer.alloc(32, 8))],
    ["forged with a time of its own", `${(NOW - 60_000).toString(36)}.${"A".repeat(43)}`],
  ])("answers a form whose token is %s with a new token, and sends nothing", async (_label, token) => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, token }), FACTS, run.deps);
    expect(result.outcome).toBe("expired");
    expect(result.token).toBe(issueFormToken(NOW, KEY));
    expect(run.sent).toEqual([]);
  });

  it.each([
    ["missing", ""],
    ["not a token at all", "x"],
  ])("refuses a form whose token is %s, with no new token (finding 3: no minting from nothing)", async (_label, token) => {
    const run = setup();
    const result = await handleEnquiry(form({ ...VALID, token }), FACTS, run.deps);
    expect(result.outcome).toBe("refused");
    expect(result.token).toBeUndefined();
    expect(run.sent).toEqual([]);
  });

  it("sends one message per token (finding 3): the same token again is answered as an old form, with a new token", async () => {
    const run = setup();
    const first = await handleEnquiry(form(VALID), FACTS, run.deps);
    const again = await handleEnquiry(form(VALID), { ...FACTS, address: "198.51.200.9" }, run.deps);
    expect(first.outcome).toBe("sent");
    expect(first.token).toBe(issueFormToken(NOW, KEY));
    expect(again.outcome).toBe("expired");
    expect(run.sent).toHaveLength(1);
    // The token the answer gave sends, once.
    const next = await handleEnquiry(form({ ...VALID, token: issueFormToken(NOW - 4_000, KEY) }), { ...FACTS, address: "198.51.201.9" }, run.deps);
    expect(next.outcome).toBe("sent");
  });

  it("refuses a network's messages past its limit, however many addresses it takes there (finding 3)", async () => {
    const run = setup();
    const limit = ENQUIRY_LIMITS.network[0]?.limit ?? 0;
    const outcomes: string[] = [];
    for (let count = 0; count <= limit; count += 1) {
      const token = issueFormToken(NOW - 60_000 - count, KEY);
      outcomes.push((await handleEnquiry(form({ ...VALID, token }), { ...FACTS, address: `203.0.113.${count + 1}` }, run.deps)).outcome);
    }
    expect(outcomes.filter((outcome) => outcome === "sent")).toHaveLength(limit);
    expect(outcomes.at(-1)).toBe("limited");
    // Another /24 is not held back; IPv6 counts by its /48.
    expect((await handleEnquiry(form({ ...VALID, token: issueFormToken(NOW - 70_000, KEY) }), { ...FACTS, address: "203.0.114.1" }, run.deps)).outcome).toBe("sent");
    const v6: string[] = [];
    for (let count = 0; count <= limit; count += 1) {
      const token = issueFormToken(NOW - 80_000 - count, KEY);
      v6.push((await handleEnquiry(form({ ...VALID, token }), { ...FACTS, address: `2001:db8:aa:${(count + 1).toString(16)}::1` }, run.deps)).outcome);
    }
    expect(v6.at(-1)).toBe("limited");
  });

  it("counts in a network only the messages handed to the mail server: refused requests from one address leave its neighbours free (follow-up 4)", async () => {
    const run = setup();
    for (let count = 0; count < 30; count += 1) await handleEnquiry(form({ ...VALID, consent: "" }), { address: "203.0.113.50" }, run.deps);
    for (let count = 0; count < 10; count += 1) await handleEnquiry(form({ ...VALID, lang: "xx" }), { address: "203.0.113.60" }, run.deps);
    expect((await handleEnquiry(form(VALID), { address: "203.0.113.51" }, run.deps)).outcome).toBe("sent");
  });

  it("sends no more than the network's limit of parallel messages, each with a token of its own (follow-up 4)", async () => {
    const run = setup();
    const limit = ENQUIRY_LIMITS.network[0]?.limit ?? 0;
    const results = await Promise.all(
      Array.from({ length: limit + 5 }, (_, count) => handleEnquiry(form({ ...VALID, token: issueFormToken(NOW - 60_000 - count, KEY) }), { address: `198.51.100.${count + 1}` }, run.deps)),
    );
    expect(results.filter((result) => result.outcome === "sent")).toHaveLength(limit);
    expect(results.filter((result) => result.outcome === "limited")).toHaveLength(5);
    expect(run.sent).toHaveLength(limit);
  });

  it("sends one message for one token sent in parallel from many networks (finding 3, after follow-up 4)", async () => {
    const run = setup();
    const results = await Promise.all(Array.from({ length: 20 }, (_, count) => handleEnquiry(form(VALID), { address: `198.51.${count + 1}.9` }, run.deps)));
    expect(results.filter((result) => result.outcome === "sent")).toHaveLength(1);
    expect(results.filter((result) => result.outcome === "expired")).toHaveLength(19);
    expect(run.sent).toHaveLength(1);
  });

  it("spends no token on a message the site or the network has no room for: the same form sends once there is room (follow-up 4)", async () => {
    let time = NOW;
    const run = setup({ now: () => time, limits: createEnquiryLimits({ now: () => time }) });
    const later = (): void => {
      time += 60 * 60 * 1000;
    };
    for (let count = 0; count < (ENQUIRY_LIMITS.site[0]?.limit ?? 0); count += 1) {
      await handleEnquiry(form({ ...VALID, token: issueFormToken(NOW - 60_000 - count, KEY) }), { address: `198.51.${count + 1}.1` }, run.deps);
    }
    const waiting = issueFormToken(NOW - 90_000, KEY);
    expect((await handleEnquiry(form({ ...VALID, token: waiting }), { address: "192.0.2.200" }, run.deps)).outcome).toBe("busy");
    later();
    expect((await handleEnquiry(form({ ...VALID, token: waiting }), { address: "192.0.2.200" }, run.deps)).outcome).toBe("sent");
    // The network's limit, at the door: the next hour, the same token sends.
    for (let count = 0; count < (ENQUIRY_LIMITS.network[0]?.limit ?? 0); count += 1) {
      await handleEnquiry(form({ ...VALID, token: issueFormToken(NOW - 100_000 - count, KEY) }), { address: `203.0.113.${count + 1}` }, run.deps);
    }
    const held = issueFormToken(NOW - 120_000, KEY);
    expect((await handleEnquiry(form({ ...VALID, token: held }), { address: "203.0.113.200" }, run.deps)).outcome).toBe("limited");
    later();
    expect((await handleEnquiry(form({ ...VALID, token: held }), { address: "203.0.113.200" }, run.deps)).outcome).toBe("sent");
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
    // Each request from a network of its own, with a page's token of its own.
    for (let count = 0; count < limit; count += 1) {
      const token = issueFormToken(NOW - 60_000 - count, KEY);
      expect((await handleEnquiry(form({ ...VALID, token }), { ...FACTS, address: `198.51.${count + 1}.1` }, run.deps)).outcome).toBe("sent");
    }
    const result = await handleEnquiry(form({ ...VALID, token: issueFormToken(NOW - 90_000, KEY) }), { ...FACTS, address: "192.0.2.200" }, run.deps);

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
  it("says the request may have been sent when the server took the message and never answered (note 10 of the review)", async () => {
    const run = setup({ fail: new SmtpError("message", null, "the server did not answer in time") });
    const result = await handleEnquiry(form(VALID), FACTS, run.deps);
    expect(result.outcome).toBe("uncertain");
    expect(run.logged).toEqual(["enquiry: may have been sent: the mail server took the message and did not answer"]);
    // A refusal of the message, with its code, is a plain failure.
    const refused = setup({ fail: new SmtpError("message", 554, "the server refused") });
    expect((await handleEnquiry(form(VALID), FACTS, refused.deps)).outcome).toBe("failed");
  });

  it("says it failed, keeps what was entered, and logs the stage and code with no word of the request", async () => {
    const run = setup({ fail: new SmtpError("auth", 535, "the server refused") });
    const result = await handleEnquiry(form(VALID), FACTS, run.deps);

    // The token is spent; the answer gives the next one, so that the visitor can try again.
    expect(result).toEqual({ outcome: "failed", values: expect.objectContaining({ email: "eleni@example.com", message: VALID.message }), token: issueFormToken(NOW, KEY) });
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
