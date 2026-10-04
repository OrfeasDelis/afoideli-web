// The one page every link the prototype does not build leads to.
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import { HREF } from "./nav";

export function NotYetView(): ReactElement {
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingBlock: "var(--space-section-sm)" }}>
        <div className="ad-stack">
          <h1 className="ad-h1">Not in the prototype yet</h1>
          <p className="ad-body ad-muted ad-measure">Αυτή η σελίδα δεν είναι ακόμη στο πρωτότυπο.</p>
          <div className="ad-btnrow">
            <Button href={HREF.home} variant="primary">
              Αρχική
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
