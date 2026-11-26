// The enquiry form's checks and state, as pure functions (components/ui/EnquiryForm: validation.ts and form-state.ts).
// The checks are those of the original design package's bindForms (bundle.js): a text field holds more than spaces; an
// email address is something, @, something, a dot, something, with no spaces; the consent box is ticked. The state
// keeps a fixed field's last message, keeps each attached product once, ignores a showroom the form does not offer and
// rewrites a field's aria-describedby as the original's setErr does. The whole form is compared with the original's in
// tests/behaviour/enquiry-form*.
import { describe, expect, it } from "vitest";
import {
  describedBy,
  initialEnquiryFormState,
  reduceEnquiryForm,
  type EnquiryFormState,
} from "@/components/ui/EnquiryForm/form-state";
import { problemOf } from "@/components/ui/EnquiryForm/validation";

const SHOWROOMS = [
  { id: "peristeri", name: "Περιστέρι" },
  { id: "kolonaki", name: "Κολωνάκι" },
] as const;

function fresh(): EnquiryFormState {
  return initialEnquiryFormState({ showrooms: SHOWROOMS, context: [{ id: "kore", label: "Kore" }] });
}

describe("problemOf", () => {
  it.each(["name@example.com", "  name@example.com  ", "n.a.m.e@sub.example.gr", "name+tag@example.co"])(
    "accepts the email address %j",
    (value) => {
      expect(problemOf("email", value)).toBeNull();
    },
  );

  it.each(["name@example", "name@", "@example.com", "name@exa mple.com", "name@@example.com", "name.example.com"])(
    "asks for an address of the form name@example.com in place of %j",
    (value) => {
      expect(problemOf("email", value)).toBe("email");
    },
  );

  it("asks for a value when a text field is empty or holds spaces only", () => {
    expect(problemOf("name", "")).toBe("required");
    expect(problemOf("name", " \t ")).toBe("required");
    expect(problemOf("email", "   ")).toBe("required");
    expect(problemOf("name", "Maria")).toBeNull();
  });

  it("asks for the consent box until it is ticked", () => {
    expect(problemOf("consent", false)).toBe("consent");
    expect(problemOf("consent", true)).toBeNull();
  });
});

describe("the form's state", () => {
  it("starts with information, «Όποιο εξυπηρετεί», nothing checked and nothing shown", () => {
    const state = fresh();
    expect(state).toMatchObject({ type: "info", showroom: "any", summaryShown: false, busy: false, sent: null, sentShown: false });
    expect(Object.values(state.fields)).toEqual([
      { message: "", invalid: false, checked: false },
      { message: "", invalid: false, checked: false },
      { message: "", invalid: false, checked: false },
    ]);
  });

  it("keeps a fixed field's last message, hidden, as setErr leaves it", () => {
    const failed = reduceEnquiryForm(fresh(), { kind: "check", field: "name", message: "[Test copy] fix this" });
    const fixed = reduceEnquiryForm(failed, { kind: "check", field: "name", message: null });
    expect(fixed.fields.name).toEqual({ message: "[Test copy] fix this", invalid: false, checked: true });
  });

  it("attaches each product once and ignores a showroom it does not offer", () => {
    const action = {
      kind: "prefill",
      prefill: { context: [{ id: "kore", label: "Kore" }, { id: "giant", label: "Giant" }], showroom: "[test] athens" },
      showrooms: SHOWROOMS,
    } as const;
    const state = reduceEnquiryForm(fresh(), action);
    expect(state.context.map((item) => item.id)).toEqual(["kore", "giant"]);
    expect(state.showroom).toBe("any");
  });

  it("says the short hint is due only once the visitor has removed the last product", () => {
    const state = reduceEnquiryForm(fresh(), { kind: "remove", id: "kore" });
    expect(state.emptied).toBe(true);
    expect(initialEnquiryFormState({ showrooms: SHOWROOMS }).emptied).toBe(false);
  });

  it("remembers what would have been sent when the demonstration's wait ends", () => {
    const busy = reduceEnquiryForm(reduceEnquiryForm(fresh(), { kind: "type", type: "samples" }), { kind: "submit-started" });
    expect(busy.busy).toBe(true);
    const done = reduceEnquiryForm(busy, { kind: "submit-finished" });
    expect(done).toMatchObject({ busy: false, sentShown: true, sent: { type: "samples", context: ["Kore"] } });
  });
});

describe("describedBy", () => {
  it("writes the template's ids until the field is checked, then its error while it is invalid", () => {
    const unchecked = { message: "", invalid: false, checked: false };
    expect(describedBy(["e-hint"], "e-error", unchecked)).toBe("e-hint");
    expect(describedBy(["c-error"], "c-error", unchecked)).toBe("c-error");
    expect(describedBy([], "n-error", undefined)).toBeUndefined();
    expect(describedBy(["e-hint"], "e-error", { message: "m", invalid: true, checked: true })).toBe("e-hint e-error");
    expect(describedBy(["c-error"], "c-error", { message: "m", invalid: false, checked: true })).toBeUndefined();
  });
});
