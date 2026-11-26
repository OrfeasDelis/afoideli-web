// missingNote (components/templates/collection/model.ts): the line under a collection's actions names what the source
// does not give. A sheet's configurations (Antonio Lupi Street) and a list of codes as printed (Antonio Lupi Collage)
// are codes the page shows, and the builds a code list prints from the technical sheet are technical data it shows, so
// the line does not say the opposite of the sections under it. Test values only.
import { describe, expect, it } from "vitest";
import { missingNote } from "@/components/templates/collection/model";
import { siteTranslator } from "@/components/pages/messages";
import type { CollectionView, DownloadView } from "@/lib/content";
import { collection } from "./collection-fixtures";
import { CODES, CONFIGURATIONS } from "./record-tables-fixtures";

const t = siteTranslator("el", "site.collection");
const common = siteTranslator("el", "site.common");
const en = siteTranslator("en", "site.collection");
const enCommon = siteTranslator("en", "site.common");

const SHEET: DownloadView = { label: "Φύλλο δοκιμής", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" };
const TECHNICAL = { columns: ["Βάθος 40"], rows: [{ label: "Λύση 1", norm: "", values: ["1 οπή"] }], source: "Φύλλο δοκιμής" };

/** A collection without products, as Street is: its configurations, a technical table and its sheets. */
const CONFIGURED: CollectionView = collection({ category: "furniture", configurations: CONFIGURATIONS, technical: TECHNICAL, downloads: [SHEET] });
/** A collection without products, as Collage is: its codes with the builds its sheet prints, and the sheet. */
const CODED: CollectionView = collection({ category: "mirrors", codes: CODES, downloads: [SHEET] });

describe("missingNote, for a collection whose codes are in a table or a list", () => {
  it("counts a sheet's configurations as codes the page shows", () => {
    expect(missingNote(CONFIGURED, t, common)).toBe("Φινιρίσματα και μεγέθη δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
    expect(missingNote(CONFIGURED, en, enCommon)).toBe("Finishes and sizes are not given in the source for this collection and are not shown.");
  });

  it("counts a list of codes as codes, and the builds it prints as technical data the page shows", () => {
    expect(missingNote(CODED, t, common)).toBe("Φινιρίσματα και μεγέθη δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
    expect(missingNote(CODED, en, enCommon)).toBe("Finishes and sizes are not given in the source for this collection and are not shown.");
  });

  it("still names technical data for a list of codes that prints no build", () => {
    const bare = { ...CODED, codes: { ...CODES, builds: [] } };
    expect(missingNote(bare, t, common)).toBe("Φινιρίσματα, μεγέθη και τεχνικά στοιχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
  });

  it("does not count a table without rows or a list without codes", () => {
    const empty = collection({ configurations: { ...CONFIGURATIONS, rows: [] }, codes: { ...CODES, codes: [], builds: [] } });
    expect(missingNote(empty, t, common)).toBe("Φινιρίσματα, μεγέθη, κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
  });
});
