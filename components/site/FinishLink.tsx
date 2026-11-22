"use client";
// The one selection a product's gallery and finish group share (SITE_PLAN.md 3.6, item 13). It owns the chosen finish
// and the photograph on the stage, and gives them to the two components that sit apart on the product sheet: SheetStage
// and SheetOptions (components/floor-bath/product). The rules are finish-link.ts's; this holds the state and hands out the
// two ways to change it.
import { createContext, useContext, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { chooseFinish, chooseImage, initialLink, type FinishChoice, type FinishLink } from "./finish-link";

interface FinishLinkValue {
  readonly link: FinishLink;
  /** A finish chosen on the swatch group. */
  readonly chooseFinish: (id: string) => void;
  /** A photograph chosen in the gallery, by its position. */
  readonly chooseImage: (position: number) => void;
}

const FinishLinkContext = createContext<FinishLinkValue | null>(null);

export interface FinishLinkProviderProps {
  /** The product's finishes, as its view gives them. */
  readonly finishes: readonly FinishChoice[];
  /** Round 17, wave 5: the stage opens on the first finish's photograph, or on the product's own first one (initialLink). */
  readonly opens?: "finish" | "product";
  readonly children: ReactNode;
}

export function FinishLinkProvider({ finishes, opens = "finish", children }: FinishLinkProviderProps): ReactElement {
  const [link, setLink] = useState(() => initialLink(finishes, opens));
  const value = useMemo<FinishLinkValue>(
    () => ({
      link,
      chooseFinish: (id) => setLink((current) => chooseFinish(finishes, current, id)),
      chooseImage: (position) => setLink((current) => chooseImage(finishes, current, position)),
    }),
    [link, finishes],
  );
  return <FinishLinkContext.Provider value={value}>{children}</FinishLinkContext.Provider>;
}

/** The shared selection; the components that read it sit inside a FinishLinkProvider. */
export function useFinishLink(): FinishLinkValue {
  const value = useContext(FinishLinkContext);
  if (value === null) throw new Error("A linked gallery or finish group sits inside a FinishLinkProvider");
  return value;
}
