// Assist (components/ui/Assist) against the original's tpl.assist, in both languages. On the site the heading and the
// sentence are content (the site record's assist) and the phone is a showroom's (its record's phones): the comparison
// first passes the template's own text and phone as those props, then other content in their place (the seed's
// placeholders, a long Greek heading and sentence, another showroom's phone), each compared with the template's markup
// holding the same text. A block given no phone compares with the template's block without its phone button. The
// visit action's label is the component's own (ds.visit). No colour or font literal appears here: npm run verify scans
// this file too.
import { describe, it } from "vitest";
import { Assist, type AssistProps } from "@/components/ui/Assist";
import {
  editMarkup,
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  renderReact,
  renderTemplate,
  reword,
  TEMPLATE_FIXTURES,
  templateWording,
  type Lang,
} from "../component-parity.ts";
import { assistProps, demoPhone } from "../props/assist.ts";

interface ContentCase {
  readonly label: string;
  readonly props: AssistProps;
}

const CONTENT: readonly ContentCase[] = [
  {
    label: "the seed's placeholders and Kolonaki's phone",
    props: {
      title: "[PLACEHOLDER] Assist block heading",
      body: "[PLACEHOLDER] Assist block text, one sentence",
      visitHref: "#",
      phone: demoPhone("kolonaki", 0),
    },
  },
  {
    label: "a long Greek heading and sentence, and Peristeri's second phone",
    props: {
      title: "Δεν βρίσκετε το πλακάκι, το είδος υγιεινής ή το έπιπλο μπάνιου που ψάχνετε για το έργο σας;",
      body:
        "Περάστε από το showroom του Περιστερίου ή του Κολωνακίου για να δείτε δείγματα από κοντά, " +
        "με τις διαστάσεις και τα σχέδια του χώρου σας.",
      visitHref: "#",
      phone: demoPhone("peristeri", 1),
    },
  },
];

/** The template's block in lang, with its text and phone replaced by the props' (whole text nodes and attributes). */
function templateWith(lang: Lang, props: AssistProps): string {
  const [call] = TEMPLATE_FIXTURES.assist(lang);
  const system = assistProps(call.args);
  const replacements: readonly (readonly [string, string])[] = [
    [system.title, props.title],
    [system.body, props.body],
    ...(system.phone && props.phone
      ? [[system.phone.label, props.phone.label] as const, [system.phone.href, props.phone.href] as const]
      : []),
  ];
  return reword(renderTemplate("assist", ...call.args), { map: new Map(replacements), ambiguous: new Set() });
}

/** The template's block without its phone button; throws when it has none. */
function withoutPhone(html: string): string {
  return editMarkup(html, (fragment) => {
    const phone = fragment.querySelector(".ad-btnrow > .ad-btn--ghost");
    if (!phone) throw new Error("tpl.assist wrote no phone button");
    phone.remove();
  });
}

describe.each(LANGS)("Assist in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.assist(lang))("has tpl.assist's markup with the template's own text as content: $label", ({ args }) => {
    expectTemplateParity("assist", args, <Assist {...assistProps(args)} />, lang);
  });

  it.each(CONTENT)("has the template's markup for $label", ({ props }) => {
    expectComponentParity(templateWith(lang, props), renderReact(<Assist {...props} />, { locale: lang }), templateWording(lang));
  });

  it("leaves out the phone button when no showroom gives a phone", () => {
    const [call] = TEMPLATE_FIXTURES.assist(lang);
    const { title, body, visitHref } = assistProps(call.args);
    const system = withoutPhone(renderTemplate("assist", ...call.args));
    const element = <Assist title={title} body={body} visitHref={visitHref} />;
    expectComponentParity(system, renderReact(element, { locale: lang }), templateWording(lang));
  });
});
