// The head's finishes (round 15), after the reference's «Finishings»: every finish the record names, once, in columns,
// each a round swatch of the manufacturer's material image beside its name. The list replaces the range section on this
// layout. It chooses nothing, so it is a plain list, not a radio group: what each product comes in is on its cell and
// its page. A finish without an image takes the system's placeholder, never a tinted circle; when none has one, the
// names stand alone. The three option states keep a cue that is not colour: an unavailable finish is dimmed and struck
// through with «Μη διαθέσιμο», an unknown one is ringed with a dashed line and reads «Κατόπιν ερωτήματος». Round 17: a
// list of more than twelve (sanitary ware's ceramic colours, 18 to 27) shows its first twelve, and the rest wait behind the
// system's «Εμφάνιση όλων (n)» (FinishRest), so the head stays short; a list of twelve or fewer is drawn as before. A note
// every finish shares and that is no code names the list (Itaca's «Φινιρίσματα κεραμικού νιπτήρα»): it is the title, once.
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { SwatchOption } from "@/components/ui/Swatch";
import { listsNamesOnly } from "@/components/ui/Swatch/options";
import { useOptionNote } from "@/components/ui/Swatch/useOptionNote";
import type { CollectionView } from "@/lib/content";
import { familyOf, optionsWord, SWATCH_PIXELS, swatchOption } from "../model";
import { FinishRest } from "./FinishRest";
import { FINISHES_SHOWN, finishesShown, sharedNote } from "./model";

/** The finish's material image as a round chip, decorative (the name names it), or the system's placeholder. */
function FinishChip({ src }: { readonly src: string | null }): ReactElement {
  if (src === null) return <span className="fb-fit-finish__chip ad-media--empty" aria-hidden="true" />;
  return (
    <span className="fb-fit-finish__chip" aria-hidden="true">
      <Image src={src} alt="" width={SWATCH_PIXELS} height={SWATCH_PIXELS} loading="lazy" />
    </span>
  );
}

function FinishItem({ option, named }: { readonly option: SwatchOption; readonly named: boolean }): ReactElement {
  const note = useOptionNote()(option);
  return (
    <li className={`fb-fit-finish fb-fit-finish--${option.status ?? "documented"}`}>
      {named ? null : <FinishChip src={option.swatch?.src ?? null} />}
      <span className="fb-fit-finish__text">
        <span className="fb-fit-finish__name">{option.name}</span>
        {note === undefined ? null : <span className="fb-fit-finish__note">{note}</span>}
      </span>
    </li>
  );
}

/** An option without its note, when the note is the list's title (sharedNote): its state's own words still show. */
function withoutNote({ value, name, swatch, status }: SwatchOption): SwatchOption {
  return { value, name, swatch, ...(status === undefined ? {} : { status }) };
}

export function FinishList({ view }: { readonly view: CollectionView }): ReactElement | null {
  const t = useTranslations("site.collection");
  if (view.colours.length === 0) return null;
  const shared = sharedNote(view.colours);
  const options = view.colours.map((colour) => (shared === undefined ? swatchOption(colour) : withoutNote(swatchOption(colour))));
  const named = listsNamesOnly(options);
  const listClass = named ? "fb-fit-finishes__list fb-fit-finishes__list--names" : "fb-fit-finishes__list";
  const { shown, rest } = finishesShown(options, FINISHES_SHOWN);
  return (
    <div className="fb-fit-finishes">
      <h2 className="fb-fit-finishes__title">{shared ?? optionsWord(view, familyOf(view.category), t)}</h2>
      <ul className={listClass}>
        {shown.map((option) => (
          <FinishItem key={option.value} option={option} named={named} />
        ))}
      </ul>
      {rest.length === 0 ? null : (
        <FinishRest count={options.length} className={listClass}>
          {rest.map((option) => (
            <FinishItem key={option.value} option={option} named={named} />
          ))}
        </FinishRest>
      )}
    </div>
  );
}
