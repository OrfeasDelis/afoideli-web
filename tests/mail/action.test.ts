// components/pages/enquiry-action.ts, the Server Action every enquiry form posts to: it reads the client address from
// the last X-Forwarded-For entry (as npm run serve's front proxy sets it), the showrooms, the company and the consent
// sentence from content, the mail settings from this process's environment, and keeps one set of limits per process.
// Next's request headers and the content layer are the test's; with no mail settings nothing is sent; with settings that
// point at the fake mail server, the real SMTP client sends, and the email quotes the consent sentence the visitor read.
// A form written by one server process and sent to another (on Vercel, another instance) is taken when the two share
// NEXT_SERVER_ACTIONS_ENCRYPTION_KEY, from which the forms' token key is derived (lib/mail/form-token.ts), and answered
// as an old form otherwise; another process is played by a fresh process key.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { issueFormToken } from "@/lib/mail/form-token";
import { ENQUIRY_LIMITS } from "@/lib/mail/limits";
import { bodyOf } from "@/lib/mail/message";
import { IDLE } from "@/lib/mail/result";
import { startFakeSmtp } from "../fixtures/fake-smtp.ts";

const request = vi.hoisted(() => ({ headers: new Headers() }));
const content = vi.hoisted(() => ({ privacy: null as null | { href: string; sections: unknown[] } }));
vi.mock("next/headers", () => ({ headers: async () => request.headers }));
vi.mock("@/lib/content", () => ({
  getSite: async (locale: "el" | "en") => ({
    company: { name: "Αφοί Δελή Ε.Ε.", email: "info@afoideli.test" },
    enquiry: { consent: locale === "el" ? "[Δοκιμή] Συμφωνώ ({privacy})." : "[Test copy] I agree ({privacy})." },
  }),
  getPage: async (locale: "el" | "en") => (content.privacy === null ? null : { ...content.privacy, href: locale === "el" ? "/privacy" : "/en/privacy" }),
  listShowrooms: async () => ({ items: [{ id: "kolonaki", name: "Κολωνάκι" }] }),
}));

const { sendEnquiry } = await import("@/components/pages/enquiry-action");

function form(overrides: Readonly<Record<string, string>> = {}): FormData {
  const data = new FormData();
  const fields = {
    type: "info",
    showroom: "kolonaki",
    role: "other",
    name: "Ελένη",
    email: "eleni@example.com",
    phone: "",
    area: "",
    message: "",
    consent: "on",
    lang: "el",
    token: issueFormToken(Date.now() - 60_000),
    website: "",
    ...overrides,
  };
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  return data;
}

beforeEach(() => {
  for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_SECURITY", "SMTP_USER", "SMTP_PASSWORD", "ENQUIRY_FROM", "ENQUIRY_TO"]) vi.stubEnv(name, "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("sendEnquiry", () => {
  it("runs the whole check against content and says nothing was sent where the server has no mail settings", async () => {
    request.headers = new Headers({ "x-forwarded-for": "203.0.113.1" });
    expect(await sendEnquiry(IDLE, form())).toEqual({ outcome: "unconfigured", values: expect.objectContaining({ name: "Ελένη" }) });
    expect((await sendEnquiry(IDLE, form({ showroom: "athens" }))).problems).toEqual([{ field: "showroom", problem: "choice" }]);
  });

  it("counts requests by the last X-Forwarded-For entry, in one set of limits for the process", async () => {
    const limit = ENQUIRY_LIMITS.address[0]?.limit ?? 0;
    request.headers = new Headers({ "x-forwarded-for": "198.51.100.1, 203.0.113.77" });
    for (let count = 0; count < limit; count += 1) expect((await sendEnquiry(IDLE, form())).outcome).toBe("unconfigured");
    expect((await sendEnquiry(IDLE, form())).outcome).toBe("limited");
    request.headers = new Headers({ "x-forwarded-for": "203.0.113.77, 198.51.100.1" });
    expect((await sendEnquiry(IDLE, form())).outcome).toBe("unconfigured");
  });
});

describe("sendEnquiry with mail settings", () => {
  it("sends through the SMTP client, quoting the consent sentence as the visitor read it, link words and all", async () => {
    const mail = await startFakeSmtp();
    try {
      for (const [name, value] of Object.entries({ SMTP_HOST: "127.0.0.1", SMTP_PORT: String(mail.port), SMTP_SECURITY: "none", ENQUIRY_FROM: "site@afoideli.test", ENQUIRY_TO: "owner@afoideli.test" })) {
        vi.stubEnv(name, value);
      }
      request.headers = new Headers({ "x-forwarded-for": "192.0.2.50" });
      content.privacy = null;
      expect((await sendEnquiry(IDLE, form())).outcome).toBe("sent");
      expect(bodyOf(mail.received[0]?.data ?? "")).toContain("Συγκατάθεση: επέλεξε το πλαίσιο «[Δοκιμή] Συμφωνώ.»");

      content.privacy = { href: "/privacy", sections: [{}] };
      request.headers = new Headers({ "x-forwarded-for": "192.0.2.51" });
      expect((await sendEnquiry(IDLE, form({ lang: "en" }))).outcome).toBe("sent");
      expect(bodyOf(mail.received[1]?.data ?? "")).toContain("Συγκατάθεση: επέλεξε το πλαίσιο «[Test copy] I agree (Privacy policy).»");
      expect(mail.received.map((received) => received.to)).toEqual([["owner@afoideli.test"], ["owner@afoideli.test"]]);
    } finally {
      content.privacy = null;
      await mail.close();
    }
  });

  it("names the page from the form's own page field, never from the Referer", async () => {
    const mail = await startFakeSmtp();
    try {
      for (const [name, value] of Object.entries({ SMTP_HOST: "127.0.0.1", SMTP_PORT: String(mail.port), SMTP_SECURITY: "none", ENQUIRY_FROM: "site@afoideli.test", ENQUIRY_TO: "owner@afoideli.test" })) {
        vi.stubEnv(name, value);
      }
      request.headers = new Headers({ "x-forwarded-for": "192.0.2.60", host: "www.afoideli.test", referer: "http://www.afoideli.test/contact" });
      expect((await sendEnquiry(IDLE, form())).outcome).toBe("sent");
      expect(bodyOf(mail.received[0]?.data ?? "")).not.toContain("Σελίδα:");
      request.headers = new Headers({ "x-forwarded-for": "192.0.2.61" });
      expect((await sendEnquiry(IDLE, form({ page: "/en/contact", lang: "en" }))).outcome).toBe("sent");
      expect(bodyOf(mail.received[1]?.data ?? "")).toMatch(/\r\nΣελίδα: \S*\/en\/contact\r\n/u);
    } finally {
      await mail.close();
    }
  });

  it.each([
    ["a string", "a string"],
    ["a number", 7],
    ["an object", { name: "Ελένη" }],
    ["null", null],
    ["a map", new Map([["name", "Ελένη"]])],
  ])("refuses an argument that is not form data, %s, without throwing", async (_label, argument) => {
    request.headers = new Headers({ "x-forwarded-for": "203.0.113.77" });
    await expect(sendEnquiry(IDLE, argument as unknown as FormData)).resolves.toEqual({ outcome: "refused" });
  });
});

describe("a form written by one server process and sent to another", () => {
  const ACTIONS_KEY = "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY";
  /** Two actions keys of this test's own, of the right form and no real one. */
  const ONE = Buffer.alloc(32, 0x41).toString("base64");
  const OTHER = Buffer.alloc(32, 0x42).toString("base64");

  /** The outcome of a form written with one actions key and sent, after a minute, to a fresh process with another. */
  async function sentElsewhere(written: string, sent: string, address: string): Promise<string> {
    vi.stubEnv(ACTIONS_KEY, written);
    const data = form();
    delete (globalThis as Record<symbol, unknown>)[Symbol.for("afoideli.enquiry.form-key")];
    vi.stubEnv(ACTIONS_KEY, sent);
    request.headers = new Headers({ "x-forwarded-for": address });
    return (await sendEnquiry(IDLE, data)).outcome;
  }

  it("is taken when both share the Server Actions key", async () => {
    expect(await sentElsewhere(ONE, ONE, "198.18.70.1")).toBe("unconfigured");
  });

  it("is answered as an old form without it, each process signing with its own key, as before", async () => {
    expect(await sentElsewhere("", "", "198.18.71.1")).toBe("expired");
  });

  it("is answered as an old form when the two keys differ", async () => {
    expect(await sentElsewhere(ONE, OTHER, "198.18.72.1")).toBe("expired");
  });
});
