// The pieces of a collection page's head that every layout states the same way (round 15, moved out of CollectionHead):
// the brand and the place in the catalogue as a kicker, the one action's words for the request the page makes, the
// record's fact sentences and its facts as a label-and-value list.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { isSoon } from "@/components/prototype/nav";
import type { EnquiryType, RefView } from "@/lib/content";
import type { HeadFact } from "./model";

export interface BrandKickerProps {
  readonly brand: RefView;
  /** The category or sub-category the kicker names after the brand. */
  readonly place?: string;
}

export function BrandKicker({ brand, place }: BrandKickerProps): ReactElement {
  // The view's own address, in the page's language: every brand record has its page since round 17; a demo view's brand
  // without one reads the shared «not built» page, in either language.
  const href = brand.href;
  return (
    <p className="kicker">
      {/* A brand the prototype has no page for is named, never linked to the shared «not built» page. */}
      {isSoon(href) ? brand.name : <Link href={href}>{brand.name}</Link>}
      {place === undefined ? null : <span>{` · ${place}`}</span>}
    </p>
  );
}

/** The one action's words: the system's, for the request the page makes. */
export function useActionLabel(request: EnquiryType, name: string): string {
  const ds = useTranslations("ds");
  const panel = useTranslations("tpl.infoPanel");
  if (request === "samples") return ds("requestSamples");
  if (request === "showroom") return ds("book");
  if (request === "project") return ds("discussProject");
  return panel("askAbout", { name });
}

/** The record's fact sentences, as it writes them; nothing for none. */
export function NoteList({ notes }: { readonly notes: readonly string[] }): ReactElement | null {
  if (notes.length === 0) return null;
  return (
    <ul className="fb-collection-notes">
      {notes.map((line, position) => (
        <li key={`${position} ${line}`}>{line}</li>
      ))}
    </ul>
  );
}

/** The facts the record states, label over value; nothing for none. */
export function FactList({ facts }: { readonly facts: readonly HeadFact[] }): ReactElement | null {
  if (facts.length === 0) return null;
  return (
    <dl className="fb-collection-facts">
      {facts.map((fact) => (
        <div key={fact.label} className={fact.wide ? "fb-collection-facts__wide" : undefined}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
