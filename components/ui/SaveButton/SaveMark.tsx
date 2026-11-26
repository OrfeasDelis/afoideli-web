"use client";
// Which mark the card's save toggle draws. The original toggle swaps an outline icon for a filled one; on the site, by
// the owner's decision, it draws one plus that turns into a cross once the item is saved (.site-savebtn), so the cue is
// shape as well as colour. The site's frame (components/pages/PageFrame.tsx) provides "plus"; without the provider the
// toggle keeps the original markup, so the component gallery and the parity tests see the original.
import { createContext, useContext, type ReactElement, type ReactNode } from "react";

export type SaveMark = "system" | "plus";

const SaveMarkContext = createContext<SaveMark>("system");

export function SaveMarkProvider({ mark, children }: { readonly mark: SaveMark; readonly children: ReactNode }): ReactElement {
  return <SaveMarkContext.Provider value={mark}>{children}</SaveMarkContext.Provider>;
}

/** The mark the card's toggle draws here. */
export function useSaveMark(): SaveMark {
  return useContext(SaveMarkContext);
}
