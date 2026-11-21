// Finding 6 of the security review: the Server Action's body limit is 256 kB, well above the largest request a form can
// make and well under Next.js's own 1 MB.
import { describe, expect, it } from "vitest";
import { ATTACHMENT_LIMITS, FIELD_LIMITS } from "@/lib/mail/rules";

describe("the Server Action's body limit", () => {
  it("is 256 kB, and the largest form fits it many times", async () => {
    const config = (await import("../../next.config.ts")).default as { experimental?: { serverActions?: { bodySizeLimit?: string } } };
    expect(config.experimental?.serverActions?.bodySizeLimit).toBe("256kb");
    // Every text field at its limit in 4-byte characters, and every item at the longest address, as JSON.
    const fields = Object.values(FIELD_LIMITS).reduce((sum, limit) => sum + limit * 4, 0);
    const items = ATTACHMENT_LIMITS.items * (ATTACHMENT_LIMITS.path + 40);
    expect(fields + items).toBeLessThan(256 * 1024 / 4);
  });
});
