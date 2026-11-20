// The head's finishes (round 15), after the reference's «Finishings»: every finish the record names, once, in columns,
// each a round swatch of the manufacturer's material image beside its name. The list replaces the range section on this
// layout. It chooses nothing, so it is a plain list, not a radio group: what each product comes in is on its cell and
// its page. A finish without an image takes the system's placeholder, never a tinted circle; when none has one, the
// names stand alone. The three option states keep a cue that is not colour: an unavailable finish is dimmed and struck
// through with «Μη διαθέσιμο», an unknown one is ringed with a dashed line and reads «Κατόπιν ερωτήματος».
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { listsNamesOnly } from "@/components/ds/Swatch/options";
import { useOptionNote } from "@/components/ds/Swatch/useOptionNote";
import type { CollectionView } from "@/lib/content";
import { familyOf, optionsWord, SWATCH_PIXELS, swatchOption } from "../model";

/** The finish's material image as a round chip, decorative (the name names it), or the system's placeholder. */
function FinishChip({ src }: { readonly src: string | null }): ReactElement {
  if (src === null) return <span className="fb-fit-finish__chip ad-media--empty" aria-hidden="true" />;
  return (
    <span className="fb-fit-finish__chip" aria-hidden="true">
      <Image src={src} alt="" width={SWATCH_PIXELS} height={SWATCH_PIXELS} loading="lazy" />
    </span>
  );
}

export function FinishList({ view }: { readonly view: CollectionView }): ReactElement | null {
  const t = useTranslations("site.collection");
  const noteOf = useOptionNote();
  if (view.colours.length === 0) return null;
  const options = view.colours.map(swatchOption);
  const named = listsNamesOnly(options);
  return (
    <div className="fb-fit-finishes">
      <h2 className="fb-fit-finishes__title">{optionsWord(view, familyOf(view.category), t)}</h2>
      <ul className={named ? "fb-fit-finishes__list fb-fit-finishes__list--names" : "fb-fit-finishes__list"}>
        {options.map((option) => {
          const note = noteOf(option);
          return (
            <li key={option.value} className={`fb-fit-finish fb-fit-finish--${option.status ?? "documented"}`}>
              {named ? null : <FinishChip src={option.swatch?.src ?? null} />}
              <span className="fb-fit-finish__text">
                <span className="fb-fit-finish__name">{option.name}</span>
                {note === undefined ? null : <span className="fb-fit-finish__note">{note}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
