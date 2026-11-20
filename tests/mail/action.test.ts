// components/prototype/enquiry-action.ts, the Server Action every enquiry form posts to: it reads the client address from
// the last X-Forwarded-For entry (as npm run serve's front proxy sets it), the showrooms and the company from content, the
// mail settings from this process's environment, and keeps one set of limits per process. Next's request headers and
// the content layer are the test's; with no mail settings nothing is sent.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { issueFormToken } from "@/lib/mail/form-token";
import { ENQUIRY_LIMITS } from "@/lib/mail/limits";
import { IDLE } from "@/lib/mail/result";

const request = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => request.headers }));
vi.mock("@/lib/content", () => ({
  getSite: async () => ({ company: { name: "Αφοί Δελή Ε.Ε.", email: "info@afoideli.test" } }),
  listShowrooms: async () => ({ items: [{ id: "kolonaki", name: "Κολωνάκι" }] }),
}));

const { sendEnquiry } = await import("@/components/prototype/enquiry-action");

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
