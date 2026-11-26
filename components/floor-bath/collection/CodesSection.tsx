// Model codes as a maker prints them (round 17, wave 5; CodeListView, Antonio Lupi Collage), for a collection the maker
// prints without products: the builds its sheet prints, each with its facts; then each code as printed, in the record's
// order, a code with a photograph on file as a card with its first photograph, one without as a line of its name, never an
// empty frame; under each, the captions of the photographs that show it, each once. When a code's photographs arrive, it
// becomes a card with no change to the section. Round 17, wave 5 (mirrors, a draft awaiting the owner): a code without a
// photograph is its name in one list of names under their own heading, in columns, with no caption: a caption names what a
// photograph shows, and the page shows none of that code yet (Antonio Lupi Collage's 21 codes, their photographs held back).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Notice } from "@/components/ui/Feedback";
import { Media } from "@/components/ui/Media";
import { countLabel } from "@/components/site/count-label";
import { unitOf } from "@/components/site/i18n";
import { minWidth, PAGE_MAX, PHONE_UP, sizes, WIDE_UP } from "@/components/site/widths";
import type { CodeListView } from "@/lib/content";
import { CollectionSection } from "./CollectionSection";
import { RecordSource } from "./shared/RecordSource";

/** A code card's photograph slot: the collection grid's cell, two across, three from 761px, four from 1051px. */
const CODE_CARD_SIZES = sizes([[minWidth(PAGE_MAX), "366px"], [minWidth(WIDE_UP), "24vw"], [minWidth(PHONE_UP), "32vw"]], "calc(50vw - 19px)");

type Code = CodeListView["codes"][number];

/** The captions of the photographs that show a code, as printed, each once, after «Στη φωτογραφία». */
function Captions({ code }: { readonly code: Code }): ReactElement | null {
  const ds = useTranslations("ds");
  const captions = [...new Set(code.captions)];
  if (captions.length === 0) return null;
  return (
    <>
      {captions.map((caption, index) => (
        <p key={index} className="fb-line__type">{`${ds("shownIn")}: ${caption}`}</p>
      ))}
    </>
  );
}

export function CodesSection({ list }: { readonly list: CodeListView }): ReactElement {
  const t = useTranslations("site.collection");
  const units = useTranslations("site.units");
  const pictured = list.codes.filter((code) => code.images.length > 0);
  const unpictured = list.codes.filter((code) => code.images.length === 0);
  return (
    <CollectionSection id="codes" kicker={countLabel(list.codes.length, unitOf(units, "codes"))} title={t("codes")} className="fb-record-codes">
      {list.note === null ? null : <Notice>{list.note}</Notice>}
      {list.builds.length === 0 ? null : (
        <div className="fb-code-builds">
          {list.builds.map((build) => (
            <div key={build.name} className="fb-code-build">
              <h3>{build.name}</h3>
              <ul>
                {build.facts.map((fact, index) => (
                  <li key={index}>{fact}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {pictured.length === 0 ? null : (
        <ul className="fb-collection-grid fb-code-cards">
          {pictured.map((code) => (
            <li key={code.code} className="fb-code-card">
              <Media image={code.images[0] ?? null} ratio="3x2" sizes={CODE_CARD_SIZES} />
              <h3 className="fb-line__name">{code.code}</h3>
              <Captions code={code} />
            </li>
          ))}
        </ul>
      )}
      {unpictured.length === 0 ? null : (
        <>
          <h3 className="fb-code-names-title">{t("codesAsPrinted")}</h3>
          <ul className="fb-code-names">
            {unpictured.map((code) => (
              <li key={code.code}>{code.code}</li>
            ))}
          </ul>
        </>
      )}
      <RecordSource source={list.source} />
    </CollectionSection>
  );
}
