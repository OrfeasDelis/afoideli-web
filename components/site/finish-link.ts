// The rules that link a product's finishes to its photographs (SITE_PLAN.md 3.6, item 13). A finish names its
// photograph by its position in the product's gallery. Choosing a finish shows that photograph, or says that there is
// none and leaves the stage as it is; choosing a photograph selects the finish that shows it, keeping the current
// finish when it shows that photograph too. Pure and free of React, so each rule is proved without a page.

/** What the link needs of a finish: the view's own fields, nothing else. */
export interface FinishChoice {
  readonly id: string;
  /** The finish's name in the page's language, for the notice. */
  readonly name: string;
  /** An unavailable finish cannot be chosen, and never stands for a photograph. */
  readonly status?: "documented" | "unavailable" | "unknown";
  /** The position of the finish's photograph in the product's gallery; left out when it shows none. */
  readonly image?: number;
}

/** What the status line says after a choice: the finish whose photograph is shown, or the finish that has none. */
export interface FinishNotice {
  readonly kind: "shown" | "none";
  readonly finish: string;
}

/** The one selection the gallery and the swatch group share. */
export interface FinishLink {
  /** The chosen finish's id, or null when none can be chosen. */
  readonly finish: string | null;
  /** The position of the photograph on the stage. */
  readonly image: number;
  readonly notice: FinishNotice | null;
}

const isChoosable = (finish: FinishChoice): boolean => finish.status !== "unavailable";

/** The position of a finish's photograph, or null for a finish with none, an unknown finish or no choice. */
export function photographOf(finishes: readonly FinishChoice[], id: string | null): number | null {
  return finishes.find((finish) => finish.id === id)?.image ?? null;
}

/** The first finish that can be chosen, as the swatch group chooses first. */
export function firstChoosable(finishes: readonly FinishChoice[]): string | null {
  return finishes.find(isChoosable)?.id ?? null;
}

/** The finish that shows a photograph: the current one when it does, else the first that does, else null. */
export function finishShowing(finishes: readonly FinishChoice[], position: number, current: string | null): string | null {
  const showing = finishes.filter((finish) => isChoosable(finish) && finish.image === position);
  return showing.some((finish) => finish.id === current) ? current : (showing[0]?.id ?? null);
}

/**
 * The first finish and its photograph; a first finish with none leaves the stage on the gallery's first image. Round 17,
 * wave 5: where a finish's photograph is a sample of the material (`product`, bathroom furniture), the stage opens on the
 * gallery's first image, the product's own, and no finish is chosen yet, so that the choice never names a finish the
 * photograph does not show (RAFFAELLO's first photograph is a grey stone top; its first finish a white marble).
 */
export function initialLink(finishes: readonly FinishChoice[], opens: "finish" | "product" = "finish"): FinishLink {
  if (opens === "product") return { finish: null, image: 0, notice: null };
  const finish = firstChoosable(finishes);
  return { finish, image: photographOf(finishes, finish) ?? 0, notice: null };
}

/** A finish chosen on the swatch group. A finish that is unavailable, or that the product does not have, changes nothing. */
export function chooseFinish(finishes: readonly FinishChoice[], link: FinishLink, id: string): FinishLink {
  const chosen = finishes.find((finish) => finish.id === id);
  if (chosen === undefined || !isChoosable(chosen)) return link;
  const position = chosen.image;
  return position === undefined
    ? { finish: id, image: link.image, notice: { kind: "none", finish: chosen.name } }
    : { finish: id, image: position, notice: { kind: "shown", finish: chosen.name } };
}

/** A photograph chosen in the gallery: the finish that shows it is selected; a photograph no finish shows leaves the finish. */
export function chooseImage(finishes: readonly FinishChoice[], link: FinishLink, position: number): FinishLink {
  const id = finishShowing(finishes, position, link.finish);
  if (id === null) return { finish: link.finish, image: position, notice: null };
  const name = finishes.find((finish) => finish.id === id)?.name ?? id;
  return { finish: id, image: position, notice: { kind: "shown", finish: name } };
}
