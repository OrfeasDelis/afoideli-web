// The sheet's title row, across the page and before the photographs (the client's decision, CLAUDE.md 7: Product opens
// with a title row, then the images): the breadcrumb, then the brand and the collection as the kicker, the product's
// name as the page's one h1 at a compact step, and the record's one-line summary beside it from 1050px. The record has
// no code apart from its name (an article's name is its code); a finish's code stands under the finish.
import Link from "next/link";
import type { ReactElement } from "react";
import { Breadcrumb } from "@/components/floor-bath/Breadcrumb";
import { hasCollectionPage, HREF } from "@/components/prototype/nav";
import { productTrail } from "@/components/prototype/trails";
import type { ProductView } from "@/lib/content";
import { sheetBack } from "./model";

/** The brand, linked where the prototype has its page, and the collection, linked to its page. */
function Kicker({ view }: { readonly view: ProductView }): ReactElement {
  // The view's own address: every brand record has its page since round 17; a demo view's brand without one reads HREF.soon.
  const brand = view.brand.href;
  const { collection } = view;
  return (
    <p className="kicker">
      {/* A brand the prototype has no page for is named, never linked to the shared «not built» page. */}
      {brand === HREF.soon ? view.brand.name : <Link href={brand}>{view.brand.name}</Link>}
      {collection === null ? null : (
        <>
          {" · "}
          {hasCollectionPage(collection.slug) ? <Link href={collection.href}>{collection.name}</Link> : collection.name}
        </>
      )}
    </p>
  );
}

export function SheetTitle({ view }: { readonly view: ProductView }): ReactElement {
  return (
    <div className="fb-product-title" data-block="title">
      <div className="shell">
        <Breadcrumb items={productTrail(sheetBack(view), view.collection)} current={view.name} />
        <div className="fb-product-title__grid">
          <div className="fb-product-title__name">
            <Kicker view={view} />
            <h1>{view.name}</h1>
          </div>
          {view.summary === "" ? null : <p className="fb-product-title__summary">{view.summary}</p>}
        </div>
      </div>
    </div>
  );
}
