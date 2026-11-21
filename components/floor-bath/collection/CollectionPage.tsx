// The collection page (round 13, task B; round 15): the route's one entry for every /collections/<slug>. The record's
// family, read from its category (model.ts, FAMILIES), names the layout its page takes; every layout takes the same
// props and is generated from the content layer's CollectionView alone. The standard template serves every family that
// has no layout of its own; tiles take the tile layout, taps the fittings layout. Round 17: sanitary ware and accessories
// take the fittings layout, radiators and wellness the tile layout, kitchens the kitchen layout. A new layout is a member of
// CollectionLayout, a family naming it, and one entry here; nothing branches on a slug or a brand.
import type { ReactElement } from "react";
import { FittingsLayout } from "./fittings/FittingsLayout";
import { KitchenLayout } from "./kitchen/KitchenLayout";
import { familyOf, type CollectionLayout } from "./model";
import type { CollectionPageProps } from "./props";
import { StandardLayout } from "./StandardLayout";
import { TileLayout } from "./tile/TileLayout";

export type { CollectionPageProps, ConfiguratorSlot } from "./props";

/** Each layout's page, by name. */
const LAYOUTS: Readonly<Record<CollectionLayout, (props: CollectionPageProps) => ReactElement>> = {
  standard: StandardLayout,
  tile: TileLayout,
  fittings: FittingsLayout,
  kitchen: KitchenLayout,
};

export function CollectionPage(props: CollectionPageProps): ReactElement {
  const Layout = LAYOUTS[familyOf(props.collection.category).layout];
  return <Layout {...props} />;
}
