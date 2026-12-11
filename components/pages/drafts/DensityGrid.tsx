"use client";
// DRAFT: the grid's density, set by «+» (larger pictures, fewer across) and «−» (smaller, more across), as
// quadrodesign.it's listings do. Two steps; the button that cannot go further is dimmed and disabled.
import { useState, type ReactElement, type ReactNode } from "react";

export interface DensityGridProps {
  readonly children: ReactNode;
  readonly labels: { readonly larger: string; readonly smaller: string };
  /** The control row's left part (family, view and brand links), drawn on the same line as the buttons. */
  readonly controls: ReactNode;
}

export function DensityGrid({ children, labels, controls }: DensityGridProps): ReactElement {
  const [large, setLarge] = useState(false);
  return (
    <>
      <div className="draft-grid__bar">
        <div className="draft-grid__controls">{controls}</div>
        <div className="draft-grid__zoom" role="group" aria-label={`${labels.larger} / ${labels.smaller}`}>
          <button type="button" className="draft-grid__btn draft-grid__btn--plus" aria-label={labels.larger} aria-pressed={large} disabled={large} onClick={() => setLarge(true)} />
          <button type="button" className="draft-grid__btn draft-grid__btn--minus" aria-label={labels.smaller} aria-pressed={!large} disabled={!large} onClick={() => setLarge(false)} />
        </div>
      </div>
      <ul className="draft-grid__list" data-density={large ? "large" : "dense"}>
        {children}
      </ul>
    </>
  );
}
