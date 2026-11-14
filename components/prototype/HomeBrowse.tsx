"use client";
// Home's «Προϊόντα» browser (round 12): a two-way choice, «Ανά είδος» (the twelve categories) or «Ανά χώρο» (the four
// spaces), over one sideways row (the Rail) of entry tiles. Both rows are in the page; the one not chosen carries `hidden`,
// so no reload and no second request. The choice is the system's segmented radio group (SwatchGroup with names only,
// arrow keys and a roving tabindex), which takes the dimension-line look inside .site-frame. The tile's line is the
// category's brands (none when the client names none) and, for a space, the count of its categories.
import { useState, type ReactElement } from "react";
import { SwatchGroup } from "@/components/ds/Swatch";
import type { ImageView } from "@/components/ds/types";
import { EntryTile } from "@/components/site/EntryTile";
import { Rail } from "@/components/site/Rail";

/** What a tile of either row is: a link, a name, an optional line and a photograph. */
export interface BrowseTile {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly line: string;
  readonly image: ImageView;
}

export interface HomeBrowseProps {
  readonly categories: readonly BrowseTile[];
  readonly spaces: readonly BrowseTile[];
}

const BY_TYPE = "type";
const BY_SPACE = "space";
const OPTIONS = [
  { value: BY_TYPE, name: "Ανά είδος", swatch: null },
  { value: BY_SPACE, name: "Ανά χώρο", swatch: null },
] as const;

/** One entry tile each, as the Rail's children (an array, so that each tile gets its own list item). */
function tilesOf(tiles: readonly BrowseTile[]): ReactElement[] {
  return tiles.map((tile, index) => <EntryTile key={tile.id} href={tile.href} name={tile.label} line={tile.line} image={tile.image} eager={index < 2} />);
}

export function HomeBrowse({ categories, spaces }: HomeBrowseProps): ReactElement {
  const [view, setView] = useState<string>(BY_TYPE);
  return (
    <div className="site-browse">
      <div className="site-browse__choice">
        <SwatchGroup legend="Προβολή" options={OPTIONS} value={view} onValueChange={setView} />
      </div>
      <div hidden={view !== BY_TYPE}>
        <Rail label="Κατηγορίες προϊόντων" size="tile">
          {tilesOf(categories)}
        </Rail>
      </div>
      <div hidden={view !== BY_SPACE}>
        <Rail label="Χώροι" size="tile">
          {tilesOf(spaces)}
        </Rail>
      </div>
    </div>
  );
}
