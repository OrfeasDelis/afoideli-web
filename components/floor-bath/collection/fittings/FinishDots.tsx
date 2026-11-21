// A product cell's finishes (round 15), after the reference's row of swatches over each product: the finishes the
// product's own record documents, up to four as round chips of the manufacturer's material images, then «+N» for the
// rest. The list is named «Φινιρίσματα»; each chip carries its finish's name and «+N» its words («και 7 ακόμη») for
// assistive technology, so the list says what the eye sees. A finish without an image keeps the system's placeholder,
// never a tinted circle. It chooses nothing: the cell's one link is the product's code, and the product's page lists
// every finish with its code. Round 17: a product none of whose finishes has an image states their count in words.
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { countLabel } from "@/components/prototype/count-label";
import { unitOf } from "@/components/site/i18n";
import type { CardFinishView } from "@/lib/content";
import { SWATCH_PIXELS } from "../model";
import { finishDots } from "./model";

export function FinishDots({ finishes }: { readonly finishes: readonly CardFinishView[] }): ReactElement | null {
  const t = useTranslations("site.collection");
  const units = useTranslations("site.units");
  if (finishes.length === 0) return null;
  // Round 17: when no finish has an image (Decor Walther's), a row of empty placeholders would say nothing; the cell
  // names how many finishes the product comes in, and its page lists them.
  if (finishes.every((finish) => finish.swatch === null)) return <p className="fb-fit-dots fb-fit-dots--count">{countLabel(finishes.length, unitOf(units, "finishes"))}</p>;
  const { shown, rest } = finishDots(finishes);
  return (
    <ul className="fb-fit-dots" aria-label={t("options.finishes")}>
      {shown.map((finish, index) => (
        <li key={`${index} ${finish.name}`} className={finish.swatch === null ? "fb-fit-dot ad-media--empty" : "fb-fit-dot"}>
          {finish.swatch === null ? null : <Image src={finish.swatch} alt="" width={SWATCH_PIXELS} height={SWATCH_PIXELS} loading="lazy" />}
          <span className="ad-sr">{finish.name}</span>
        </li>
      ))}
      {rest > 0 ? (
        <li className="fb-fit-dots__more">
          <span aria-hidden="true">{`+${rest}`}</span>
          <span className="ad-sr">{t("finishesMore", { count: rest })}</span>
        </li>
      ) : null}
    </ul>
  );
}
