// A tile selection saved from a collection's range band (TileColours, RangeExplorer: selectionItem), read back exactly from
// the collection's own range data for an enquiry (round 17, wave 4), as exactItaca and exactOcto read a configurator's.
// The address names the colour and the surface by their ids (SELECTION_KEYS), and nothing else. A key missing, extra or
// given twice, an id the record does not hold, a collection whose page has no band, or a pair the band strikes through (a
// colour the record marks unavailable, or one the surface's code table does not name: slabOptions, the band's own rule)
// names nothing, and the request answers unknownItem. A colour the record leaves unknown is named, as a question. The
// words are the record's: the colour's and the surface's names, and, where the surface's one size row gives the colour a
// code, its size, thickness and code (selectionDetail, which the saved item's words use too). Pure; loaded by the action.
import { selectionDetail, SELECTION_KEYS } from "@/components/ds/RangeExplorer/selection";
import { explorerProps, familyOf, showsExplorer } from "@/components/floor-bath/collection/model";
import { slabOptions } from "@/components/floor-bath/collection/tile/model";
import type { CollectionView, OptionView, SurfaceView } from "@/lib/content";
import type { Query } from "./configurator/query";

export interface TileChoice {
  readonly colour: OptionView;
  readonly surface: SurfaceView;
  /** Size, thickness, badges and code, where the choice names one (selectionDetail). */
  readonly detail: readonly string[];
  /** The record leaves the colour unknown: the enquiry asks. */
  readonly question: boolean;
}

/** The keys a selection's address may hold. */
export const TILE_KEYS: readonly string[] = [SELECTION_KEYS.colour, SELECTION_KEYS.surface];

/** The colour and surface a query names exactly on the collection's band, or null when it names none the band offers. */
export function exactTileSelection(view: CollectionView, query: Query): TileChoice | null {
  if (!showsExplorer(view, familyOf(view.category))) return null;
  const keys = Object.keys(query);
  if (keys.length !== TILE_KEYS.length || !TILE_KEYS.every((key) => Object.hasOwn(query, key))) return null;
  const colour = view.colours.find((entry) => entry.id === query[SELECTION_KEYS.colour]);
  const surface = view.surfaces.find((entry) => entry.id === query[SELECTION_KEYS.surface]);
  if (colour === undefined || surface === undefined) return null;
  const slab = slabOptions(view, surface.id).find((option) => option.value === colour.id);
  if (slab === undefined || slab.status === "unavailable") return null;
  return { colour, surface, detail: selectionDetail(explorerProps(view).formats[surface.id], colour.id), question: slab.status === "unknown" };
}
