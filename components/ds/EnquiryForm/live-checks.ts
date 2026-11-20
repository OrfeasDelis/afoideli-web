"use client";
// The site's form's checks in the browser (step 8): the rules of lib/mail/rules.ts, the same the server applies again
// to what is sent, each problem with a message that says how to fix it, in the page's language. A field's element id,
// which the error summary links to and focus moves to.
import { useLocale, useTranslations } from "next-intl";
import { FIELD_LIMITS, TEXT_FIELDS, textProblem, type EnquiryField, type FieldProblem, type Problem, type TextField } from "@/lib/mail/rules";
import type { FieldMessages } from "./form-state";
import type { CheckedControl } from "./field-check";

/** Each labelled field's label, as tpl.enquiryForm.<key> in messages; the request type and the box have messages of their own. */
const LABEL_KEYS: Readonly<Record<Exclude<EnquiryField, "type" | "consent">, string>> = {
  showroom: "showroom",
  role: "role",
  name: "name",
  email: "email",
  phone: "phone",
  area: "area",
  message: "message",
};

const isTextField = (field: EnquiryField): field is TextField => (TEXT_FIELDS as readonly string[]).includes(field);

/** What the form's fields break now: no request type chosen, a text field's rule, the box left unticked. */
export function liveProblems(form: HTMLFormElement): readonly FieldProblem[] {
  const data = new FormData(form);
  const text = (name: string): string => {
    const value = data.get(name);
    return typeof value === "string" ? value : "";
  };
  const problems: FieldProblem[] = [];
  if (text("type") === "") problems.push({ field: "type", problem: "required" });
  for (const field of TEXT_FIELDS) {
    const problem = textProblem(field, text(field));
    if (problem !== null) problems.push({ field, problem });
  }
  if (!data.has("consent")) problems.push({ field: "consent", problem: "consent" });
  return problems;
}

/** One field's problem with what its control holds now; a field the browser cannot break is fine. */
export function controlProblem(field: EnquiryField, control: CheckedControl): Problem | null {
  if (field === "consent") return control instanceof HTMLInputElement && control.checked ? null : "consent";
  return isTextField(field) ? textProblem(field, control.value) : null;
}

export type ProblemWords = (field: EnquiryField, problem: Problem) => string;

/** The message that says how to fix a field's problem, in the page's language. */
export function useProblemWords(): ProblemWords {
  const form = useTranslations("tpl.enquiryForm");
  const site = useTranslations("site.enquiry");
  const locale = useLocale();
  return (field, problem) => {
    if (field === "type") return site("errorType");
    if (field === "consent") return form("errorConsent");
    const label = form(LABEL_KEYS[field]);
    switch (problem) {
      case "consent":
        return form("errorConsent");
      case "email":
        return form("errorEmail");
      case "required":
        return form("errorRequired", { field: label.toLocaleLowerCase(locale) });
      case "long":
        return site("errorLong", { field: label, max: isTextField(field) ? FIELD_LIMITS[field] : 0 });
      case "characters":
        return site("errorCharacters", { field: label });
      case "choice":
        return site("errorChoice", { field: label });
    }
  };
}

/** Each problem's message, by field: the first problem a field has. */
export function problemMessages(problems: readonly FieldProblem[], words: ProblemWords): FieldMessages {
  return problems.reduce<FieldMessages>((messages, { field, problem }) => (messages[field] ? messages : { ...messages, [field]: words(field, problem) }), {});
}

/** The id of the control a field's error links to: the first request type, the showroom select, or the field itself. */
export function controlPart(field: EnquiryField): string {
  if (field === "showroom") return "room";
  return field;
}
