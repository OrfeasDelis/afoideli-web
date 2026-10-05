"use client";
// Which mark the card's save toggle draws (DECISIONS.md, prototype round 8). The system's toggle swaps an outline icon
// for a filled one; the prototype's frame asks for one plus that turns into a cross once the item is saved
// (.site-savebtn in styles/site.css). Without the provider the toggle keeps the system's markup, so the design-system
// previews and the parity tests are unchanged.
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
