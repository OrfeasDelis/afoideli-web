// tpl.enquiryForm's arguments as EnquiryForm's props (step 1.9). The template takes its options: the language, the
// request type, the attached products as labels (context), the chosen showroom, a title and a first message. The port
// takes them as view data: each attached product with the id that keeps it once (here its label, which is unique in
// every demo call), the showrooms to choose from in the page's language (the demo's two, as the template reads them),
// and the consent line, which is content: the client has supplied no wording (SITE_PLAN.md 3.6 item 3), so the demo
// passes the system's own, as the register records it, with its privacy link to "#".
import * as z from "zod";
import type { ConsentPart, EnquiryFormProps } from "@/components/ds/EnquiryForm";
import { demo, localize, type Lang } from "../data";
import { Lang as LangOption } from "../schemas";
import { interfaceWord, registeredText } from "../words";

const EnquiryFormOptions = z.strictObject({
  lang: LangOption,
  type: z.enum(["info", "samples", "project", "showroom"]).optional(),
  context: z.array(z.string()).optional(),
  showroom: z.string().optional(),
  title: z.string().optional(),
  message: z.string().optional(),
});

export const EnquiryFormArgs = z.tuple([EnquiryFormOptions]);

/** The register's key of the consent line, which awaits the client's wording. */
const CONSENT_KEY = "template:enquiryForm:consent";
/** How the register marks the privacy link inside the consent line. */
const PRIVACY_LINK = "<link>{privacy}</link>";

/** The system's consent line as the port takes it: the words around the privacy link, which leads to "#". */
export function systemConsent(lang: Lang): readonly [ConsentPart, ...ConsentPart[]] {
  const pieces = registeredText(CONSENT_KEY, lang).split(PRIVACY_LINK);
  if (pieces.length !== 2) throw new Error(`${CONSENT_KEY} holds ${pieces.length - 1} privacy links in ${lang}, not one`);
  const [before, after] = pieces;
  return [before, { href: "#", label: interfaceWord(lang, "privacy") }, after];
}

/** EnquiryForm's props for one call of tpl.enquiryForm(options). */
export function enquiryFormProps(args: readonly unknown[]): EnquiryFormProps {
  const [{ lang, type, context, showroom, title, message }] = EnquiryFormArgs.parse(args);
  return {
    title,
    type,
    context: context?.map((label) => ({ id: label, label })),
    showroom,
    showrooms: demo.showrooms.map((room) => ({ id: room.id, name: localize(room.name, lang) })),
    message,
    consent: systemConsent(lang),
  };
}
