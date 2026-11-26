"use client";
// The colour charts a maker prints as pictures (round 17, wave 6: Zebis Smile; the owner's answer of 22 November, «Show them
// as a captioned row of pictures»), in the form of the photograph row (shared/PhotoRow.tsx) with its frames contained: each
// chart whole in the system's 4:5 frame with its inset, never cut, its printed heading under it as the caption, and its own
// white ground kept, since a chart's whites are colours (collection-fittings.css). Below 1051px the row scrolls sideways in a
// labelled region the keyboard can scroll, with the photograph row's two step buttons, always drawn so that nothing moves
// when the row is measured; from 1051px the charts stand across the page's column and the buttons are left out. No grid
// choice: from 1051px the row is its own grid. It follows the page index and comes before the products, beside the head's
// list of the codes the charts print. Round 17, wave 8 (the owner's answer of 22 November: "A chart opens at full size when
// clicked"): each chart's picture is a plain link to the chart's own file, which the browser opens at the file's size, in
// the same tab; its name says what it opens, its caption stays outside it. The systems have no lightbox, so none is made.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { countLabel } from "@/components/site/count-label";
import { unitOf } from "@/components/site/i18n";
import { minWidth, PAGE_MAX, PHONE_UP, sizes, WIDE_UP } from "@/components/site/widths";
import type { ChartView } from "@/lib/content";
import { CollectionSection } from "../CollectionSection";
import { CollectionFigure } from "../shared/CollectionFigure";
import { StepButtons, useScrollRow } from "../shared/row-scroll";

/** A chart's slot: a quarter of the page's column from 1051px, nearly half to 760px, most of a phone's width. */
const CHART_SIZES = sizes([[minWidth(PAGE_MAX), "366px"], [minWidth(WIDE_UP), "24vw"], [minWidth(PHONE_UP), "46vw"]], "80vw");

export function ChartRow({ charts }: { readonly charts: readonly ChartView[] }): ReactElement {
  const t = useTranslations("site.collection");
  const words = useTranslations("site.collection.chartRow");
  const units = useTranslations("site.units");
  const { row, edges, onScroll, step } = useScrollRow();
  return (
    <CollectionSection id="charts" kicker={countLabel(charts.length, unitOf(units, "charts"))} title={t("charts")} className="fb-tile-photos fb-tile-photos--charts" bleed>
      <div className="shell fb-tile-photos__tools">
        <StepButtons edges={edges} onStep={step} previous={words("previous")} next={words("next")} />
      </div>
      <div ref={row} className="fb-tile-photos__viewport" role="region" aria-label={words("label")} tabIndex={0} onScroll={onScroll}>
        <ul className="fb-tile-photos__list">
          {charts.map((chart) => (
            <li key={chart.id} className="fb-tile-photos__item">
              <CollectionFigure
                image={chart.image}
                ratio="4x5"
                sizes={CHART_SIZES}
                contain
                link={{ href: chart.image.src, label: words("open", { chart: chart.image.caption ?? chart.image.alt }) }}
              />
            </li>
          ))}
        </ul>
      </div>
    </CollectionSection>
  );
}
