// The enquiry form's checks in the browser, exactly as bundle.js's bindForms makes them (EnquiryForm README,
// Validation; 30-accessibility.md, Forms). The required fields are the unmarked ones: the name, the email address and
// the consent box. A text field must hold more than spaces; the email address must have the form name@example.com; the
// box must be ticked. Each problem's message says how to fix it (messages, tpl.enquiryForm). The Server Action's own
// check of what is sent is step 8's.

/** The required fields, in the order the form shows them and the error summary lists them. */
export const REQUIRED_FIELDS = ["name", "email", "consent"] as const;
export type RequiredField = (typeof REQUIRED_FIELDS)[number];

/** Empty («Συμπληρώστε: …»), not an email address («Συμπληρώστε email της μορφής …»), or the box left unticked. */
export type Problem = "required" | "email" | "consent";

/** What the required fields hold. */
export interface RequiredValues {
  readonly name: string;
  readonly email: string;
  readonly consent: boolean;
}

/** bundle.js's test of an email address: something, @, something, a dot, something; no spaces. */
const EMAIL_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A required field's problem with what it holds, or null when it is fine. */
export function problemOf(field: RequiredField, value: string | boolean): Problem | null {
  if (field === "consent") return value === true ? null : "consent";
  const text = typeof value === "string" ? value.trim() : "";
  if (text === "") return "required";
  return field === "email" && !EMAIL_ADDRESS.test(text) ? "email" : null;
}

/** What a field element holds: a box whether it is ticked, a text field its text. */
export function valueOf(element: HTMLInputElement | HTMLTextAreaElement): string | boolean {
  return element instanceof HTMLInputElement && element.type === "checkbox" ? element.checked : element.value;
}

/** What the form's required fields hold now. */
export function readRequired(form: HTMLFormElement): RequiredValues {
  const data = new FormData(form);
  const text = (name: string): string => {
    const value = data.get(name);
    return typeof value === "string" ? value : "";
  };
  return { name: text("name"), email: text("email"), consent: data.has("consent") };
}
