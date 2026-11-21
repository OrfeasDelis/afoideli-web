"use client";
// Finishes the maker names as pairs or triples, chosen one part at a time (round 17; finish-axes.ts holds the rules): one
// system swatch group per part, its values by name (the parts have no material image of their own), its legend the part's
// name where the record gives one for every part («Γυαλί», «Λαβή»; q-axis-names), else «Επιλογή 1», «Επιλογή 2», each a radio group
// with a roving tabindex and its legend repeating the choice. A value the maker does not list with the other parts as
// chosen reads «Κατόπιν ερωτήματος», with the system's dashed outline, and stays choosable. One status line under the
// groups names the finish chosen and its note (the article number), or the pair the maker does not list as asked for. A
// listed pair is the page's shared selection, so its photograph, where the record ties one, shows on the stage; a
// photograph chosen in the gallery chooses its finish's parts here.
import { useTranslations } from "next-intl";
import { useState, type ReactElement } from "react";
import { SwatchGroup } from "@/components/ds/Swatch";
import { useFinishLink } from "@/components/site/FinishLink";
import { axisChoice, axisStates, type FinishAxes } from "./finish-axes";

/** A choice of parts that names no listed finish, kept with the finish the shared selection held when it was made. */
interface Pending {
  readonly parts: readonly string[];
  readonly from: string | null;
}

export function SheetAxes({ model, parts }: { readonly model: FinishAxes; readonly parts?: readonly string[] }): ReactElement {
  const t = useTranslations("site.product");
  const ds = useTranslations("ds");
  const { link, chooseFinish } = useFinishLink();
  const [pending, setPending] = useState<Pending | null>(null);
  const linked = model.finishes.find((finish) => finish.id === link.finish) ?? model.finishes[0];
  // The pending pair holds until the shared selection moves (a photograph chosen in the gallery): then its finish's parts.
  const choice = pending !== null && pending.from === link.finish ? pending.parts : (linked?.parts ?? []);
  const states = axisStates(model, choice);
  const picked = axisChoice(model, choice);
  const choose = (axis: number, value: string): void => {
    const next = choice.map((part, index) => (index === axis ? value : part));
    const found = axisChoice(model, next);
    if (found.finish === null) {
      setPending({ parts: next, from: link.finish });
      return;
    }
    setPending(null);
    chooseFinish(found.finish);
  };
  const said = picked.finish === null ? ds("onRequest") : picked.note;
  return (
    <div className="fb-product-axes">
      {model.axes.map((_, axis) => (
        <SwatchGroup
          key={axis}
          legend={parts?.length === model.axes.length ? (parts[axis] ?? t("axis", { number: String(axis + 1) })) : t("axis", { number: String(axis + 1) })}
          options={(states[axis] ?? []).map((value) => ({ value: value.value, name: value.value, swatch: null, status: value.status }))}
          value={choice[axis] ?? null}
          onValueChange={(value) => choose(axis, value)}
        />
      ))}
      <p className="ad-caption fb-product-axes__readout" role="status">
        {said === undefined ? picked.name : `${picked.name} · ${said}`}
      </p>
    </div>
  );
}
