// tpl.footer's argument as Footer's props (step 1.7). The template takes the language only and reads everything else
// from AfoiDeli.demo and its dictionary: the footer line, six product categories, the company links, two social links,
// both showrooms, the company and its web address, every link to "#". The component takes all of it as a view gives
// it (SITE_PLAN.md 1.2, 2.6): the line and the columns from content, the social, privacy and cookies links only where
// the site has them, the showrooms with their short day names (Showroom.hours[].daysShort), the year, and the page's
// address in each language. Here every value is the system's own, from its demo data, dictionary and the register.
import * as z from "zod";
import type { FooterProps, FooterShowroom } from "@/components/ds/Footer";
import type { LinkView } from "@/components/ds/types";
import { phoneLink } from "@/components/site/contact-links";
import { categoryLabel, demo, resolveShowroom, type DemoShowroom } from "../data";
import { interfaceWord, registeredText } from "../words";
import { LangOption, type Lang } from "../schemas";

const FooterArgs = z.tuple([LangOption]);

/** The product categories the system's footer lists, in its order (bundle.js, tpl.footer). */
const CATEGORIES = ["tiles", "sanitary", "taps", "furniture", "parquet", "kitchens"] as const;
/** The company column's links, as dictionary keys, in the system's order. */
const COMPANY_LINKS = ["company", "brands", "moodboard", "contact"] as const;
/** How tpl.footer shortens day names in code; the site stores the short form with each showroom instead. */
const SHORT_DAYS: readonly (readonly [string, string])[] = [
  ["Δευτέρα – Παρασκευή", "Δευ–Παρ"],
  ["Monday – Friday", "Mon–Fri"],
  ["Σάββατο", "Σάβ"],
  ["Saturday", "Sat"],
];

/** A link of the system's footer: each one points to "#". */
const link = (label: string): LinkView => ({ href: "#", label });

function shortDays(days: string): string {
  return SHORT_DAYS.reduce((result, [long, short]) => result.replace(long, short), days);
}

function footerShowroom(showroom: DemoShowroom, lang: Lang): FooterShowroom {
  const view = resolveShowroom(showroom, lang);
  return {
    name: view.name,
    address: view.address,
    phones: view.phones.map(phoneLink),
    hours: view.hours.map((line) => ({ days: shortDays(line.days), time: line.time })),
  };
}

/** Footer's props for one call of tpl.footer({ lang }): the demo's content in the system's words. */
export function footerProps(args: readonly unknown[]): FooterProps {
  const [{ lang }] = FooterArgs.parse(args);
  const word = (key: string): string => interfaceWord(lang, key);
  return {
    line: registeredText("template:footer:line", lang, { since: String(demo.company.since) }),
    columns: [
      { title: word("products"), links: [...CATEGORIES.map((id) => link(categoryLabel(id, lang))), link(word("allProducts"))] },
      { title: word("company"), links: COMPANY_LINKS.map((key) => link(word(key))) },
    ],
    social: [link(registeredText("template:footer:facebook", lang)), link(registeredText("template:footer:instagram", lang))],
    showrooms: demo.showrooms.map((showroom) => footerShowroom(showroom, lang)),
    year: new Date().getFullYear(),
    company: demo.company[lang],
    privacyHref: "#",
    cookiesHref: "#",
    languages: { el: "#", en: "#" },
    web: link(demo.company.web),
  };
}
