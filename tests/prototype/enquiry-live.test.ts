// components/prototype/enquiry-live.ts: what makes a page's form the site's own (the Server Action, a token dated now,
// whether this server has mail settings, the page's language) and what the frame gives every form (each showroom's
// phones and the company's email address, the consent line from content with or without the Privacy page's link).
import { afterEach, describe, expect, it, vi } from "vitest";
import { enquirySite, liveEnquiry } from "@/components/prototype/enquiry-live";
import type { ShowroomView, SiteView } from "@/lib/content";
import { checkFormToken, MAX_FORM_AGE_MS } from "@/lib/mail/form-token";
import { MIN_FILL_MS } from "@/lib/mail/rules";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const SITE = { company: { email: "info@afoideli.test" }, enquiry: { consent: "[Δοκιμή] Συμφωνώ ({privacy})." } } as unknown as SiteView;
const ROOMS = [{ id: "kolonaki", name: "Κολωνάκι", phones: ["210 3627691", "210 3627736"] }] as unknown as readonly ShowroomView[];

describe("liveEnquiry", () => {
  it("dates a token now, says whether the server has mail settings, and carries the page's language", () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 10, 21, 9, 0) });
    vi.stubEnv("SMTP_HOST", "");
    const live = liveEnquiry("en");
    expect(live.lang).toBe("en");
    expect(live.sending).toBe(false);
    expect(typeof live.action).toBe("function");
    expect(checkFormToken(live.token, Date.now() + MIN_FILL_MS)).toBe("ok");
    expect(checkFormToken(live.token, Date.now() + MAX_FORM_AGE_MS + 1)).toBe("expired");
    for (const [name, value] of Object.entries({ SMTP_HOST: "smtp.example.test", SMTP_USER: "u", SMTP_PASSWORD: "p", ENQUIRY_FROM: "site@afoideli.test", ENQUIRY_TO: "owner@afoideli.test" })) {
      vi.stubEnv(name, value);
    }
    expect(liveEnquiry("el").sending).toBe(true);
  });
});

describe("enquirySite", () => {
  it("gives each showroom's phones as tel: links, the company's email as a mailto: link, and the consent line", () => {
    expect(enquirySite(SITE, ROOMS, null)).toEqual({
      contacts: {
        showrooms: [{ showroom: "Κολωνάκι", phones: [{ href: "tel:+302103627691", label: "210 3627691" }, { href: "tel:+302103627736", label: "210 3627736" }] }],
        email: { href: "mailto:info@afoideli.test", label: "info@afoideli.test" },
      },
      consent: ["[Δοκιμή] Συμφωνώ."],
    });
    expect(enquirySite(SITE, ROOMS, { href: "/privacy", label: "Πολιτική απορρήτου" }).consent).toEqual(["[Δοκιμή] Συμφωνώ (", { href: "/privacy", label: "Πολιτική απορρήτου" }, ")."]);
  });
});
