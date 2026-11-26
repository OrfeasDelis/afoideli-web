// tpl.mobileNav's argument as MobileNav's props (step 1.9). The template takes the language, the drawer's id and whether
// the drawer and its products accordion start open, and its preview form; it reads the eleven categories, the sections,
// the language names and the showrooms' first phones from AfoiDeli.demo and its dictionary, and links everything to
// "#". MobileNav takes the sections, the optional accordion, the language addresses and each showroom's name and phone
// link as a view gives them (SITE_PLAN.md 1.2): here they are the system's own, the phone links built as the system
// builds them (components/site/contact-links.ts).
import * as z from "zod";
import type { MobileNavProducts, MobileNavProps, MobileNavShowroom } from "@/components/ui/MobileNav";
import type { LinkView } from "@/components/ui/types";
import { phoneLink } from "@/components/site/contact-links";
import { demo, localize, required } from "../data";
import { interfaceWord } from "../words";
import { Lang } from "../schemas";

const MobileNavArgs = z.tuple([
  z.strictObject({
    lang: Lang,
    id: z.string(),
    open: z.boolean().optional(),
    inline: z.boolean().optional(),
    productsOpen: z.boolean().optional(),
  }),
]);

/** The sections after «Προϊόντα», as dictionary keys, in tpl.mobileNav's order. */
const SECTIONS = ["company", "brands", "moodboard", "contact"] as const;

/** A link of the system's mobile navigation: each one points to "#". */
const link = (label: string): LinkView => ({ href: "#", label });

/** The accordion as tpl.mobileNav writes it: «Προϊόντα», the eleven categories, then «Όλα τα προϊόντα». */
export function mobileNavProducts(lang: Lang): MobileNavProducts {
  return {
    label: interfaceWord(lang, "products"),
    links: demo.categories.map((category) => link(category[lang] || category.el)),
    all: link(interfaceWord(lang, "allProducts")),
  };
}

/** The system's sections after the accordion, as links. */
export function mobileNavLinks(lang: Lang): readonly LinkView[] {
  return SECTIONS.map((key) => link(interfaceWord(lang, key)));
}

/** Each showroom's name and first phone, as tpl.mobileNav lists them. */
export function mobileNavShowrooms(lang: Lang): readonly MobileNavShowroom[] {
  return demo.showrooms.map((showroom) => ({
    name: localize(showroom.name, lang),
    phone: phoneLink(required(showroom.phones[0], `a phone of the showroom ${showroom.id}`)),
  }));
}

/** MobileNav's props for one call of tpl.mobileNav(options). */
export function mobileNavProps(args: readonly unknown[]): MobileNavProps {
  const [{ lang, id, open, inline, productsOpen }] = MobileNavArgs.parse(args);
  return {
    id,
    open,
    inline,
    productsOpen,
    products: mobileNavProducts(lang),
    links: mobileNavLinks(lang),
    languages: { el: "#", en: "#" },
    showrooms: mobileNavShowrooms(lang),
  };
}
