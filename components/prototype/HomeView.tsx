// Home: the seed's home statement (a labelled placeholder: the client has supplied no copy) and the eleven categories,
// each linking to its page; those the prototype does not have lead to the shared page and say so.
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ds/Button";
import { SectionHead } from "@/components/ds/SectionHead";
import { categoryLinks } from "./nav";

export function HomeView({ statement }: { readonly statement: string }): ReactElement {
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingBlock: "var(--space-12) var(--space-section-sm)" }}>
        <div className="ad-stack">
          <h1 className="ad-display">{statement}</h1>
        </div>
        <div style={{ marginTop: "var(--space-section-sm)" }}>
          <SectionHead className="site-sechead" eyebrow="Προϊόντα" title="Κατηγορίες" />
          <ul className="ad-stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {categoryLinks().map((category) => (
              <li
                key={category.id}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "var(--space-2) var(--space-6)",
                  paddingBottom: "var(--space-4)",
                  borderBottom: "var(--border-hairline) solid var(--color-border-subtle)",
                }}
              >
                <ArrowLink href={category.href}>{category.label}</ArrowLink>
                {!category.inPrototype && <span className="ad-caption">Not in the prototype yet</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
