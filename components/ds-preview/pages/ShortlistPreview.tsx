// The Shortlist preview (design-system/vendor/components/Shortlist/preview.html): the save toggle's three states, the
// confirmation, the empty list and its note, beside the saved-list drawer open in its preview form with three saved
// items. As the preview's A.store.add does, the three are saved once the page has loaded: an exact selection, a model
// and a programme, each with its image at the address its vendored file is served at. The three toggles work as the
// package's do: «Not saved» and «Focus» save Pierre Vive and Kore, under the preview's own ids, into the drawer beside
// them; «Saved» is Highline's, pressed once the page has saved it, and lets go when Highline is removed. Everything the
// page saves links to "#", as the previews link, so the saved list keeps it for the page's lifetime only. The drawer's
// «Αίτημα για τις επιλογές» leads to "#" too, since the page has no enquiry form, so the note under the toggles says
// that here it does nothing, where the preview's promises a prefilled enquiry.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { SavedItem } from "@/components/ui/behaviour";
import { SaveToggle } from "@/components/ui/SaveButton";
import { Shortlist } from "@/components/ui/Shortlist";
import { InlineToast } from "@/components/ui/Toast";
import { demoImage } from "../demo/assets";
import { brandName, localize, required, type Lang } from "../demo/data";
import { millimetres } from "../demo/props/format-matrix";
import { shortlistProps } from "../demo/props/shortlist";
import { highline, highlineGallery, kitchen, pierreViveMaterial } from "../demo/records";
import { registeredText } from "../demo/words";
import { Column, DemoRow, DemoTitle, Frame, gap, PreviewMain, StateCell } from "../parts";
import { PreviewSaved } from "../PreviewScripts";
import type { PreviewPageProps } from "../types";

/** A save toggle's ground in the preview: the card corner it sits in. */
const TOGGLE_GROUND = { position: "relative", width: "120px", height: "72px", background: "var(--color-surface-sunken)" } as const;

/** The served address of a demo image, for a saved item's thumbnail. */
function served(src: string): string | undefined {
  return demoImage(src, "")?.src;
}

/** The preview's three saved items, in the page's language: an exact selection, a model and a programme. */
function savedItems(lang: Lang, composition: string): readonly [SavedItem, SavedItem, SavedItem] {
  const kronos = brandName("kronos");
  const [firstFinish] = required(highline.finishes, "highline finishes");
  const finish = `${registeredText("template:infoPanel:finishLegend", lang)}: ${localize(firstFinish?.name, lang)}`;
  return [
    {
      id: "pierre-vive-loire-noble",
      kind: "selection",
      name: "Pierre Vive Loire Noble",
      brand: kronos,
      image: served(pierreViveMaterial("loire", "noble").swatch),
      sel: `Loire · Noble · 120×280 cm · ${millimetres(6, lang)}`,
      href: "#",
    },
    { id: highline.id, kind: "model", name: highline.name, brand: kronos, image: served(highlineGallery[0].src), sel: finish, href: "#" },
    { id: kitchen.id, kind: "programme", name: kitchen.name, brand: kronos, image: served(kitchen.media.hero.src), sel: composition, href: "#" },
  ];
}

/**
 * What the «Not saved» and «Focus» toggles save: the collection under the id the preview gives tpl.saveButton («demo1»,
 * «demo3»), with no image, as it gives none. The site's saved item names its kind and page, which the preview's leaves out.
 */
function toggleItem(id: string, name: string): SavedItem {
  return { id, kind: "collection", name, brand: brandName("kronos"), href: "#" };
}

/** The save toggle's three states, each working: «Saved» is the model the page saves as it loads. */
function Toggles({ saved }: { readonly saved: SavedItem }): ReactElement {
  return (
    <DemoRow>
      <StateCell label="Not saved">
        <div style={TOGGLE_GROUND}>
          <SaveToggle item={toggleItem("demo1", "Pierre Vive")} />
        </div>
      </StateCell>
      <StateCell label="Saved">
        <div style={TOGGLE_GROUND}>
          <SaveToggle item={saved} />
        </div>
      </StateCell>
      <StateCell label="Focus">
        <div style={TOGGLE_GROUND}>
          <SaveToggle item={toggleItem("demo3", "Kore")} state="is-focus" />
        </div>
      </StateCell>
    </DemoRow>
  );
}

export function ShortlistPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  const tpl = useTranslations("tpl");
  const items = savedItems(lang, tpl("composition.selection", { count: kitchen.composition.length }));
  return (
    <PreviewMain name="shortlist" locale={lang}>
      <div className="ad-cols">
        <Column span={5}>
          <DemoTitle>Save toggle on cards (44px, always visible, aria-pressed)</DemoTitle>
          <Toggles saved={items[1]} />
          <DemoTitle above={32}>Confirmation (live region)</DemoTitle>
          <InlineToast text={`${ds("addedToast")}: ${highline.name}`} />
          <DemoTitle above={32}>Empty</DemoTitle>
          <div style={{ maxWidth: "380px" }}>
            <p className="ad-shortlist__empty" style={{ padding: 0 }}>
              {ds("listEmpty")}
            </p>
          </div>
          <p className="ad-body-sm ad-measure" style={{ marginTop: gap(32) }}>
            Each entry keeps identity and selections (colour, surface, size). The drawer ends in one primary action,{" "}
            «{ds("sendList")}»: this page has no enquiry form, so here it does nothing. No quantities, prices or checkout.
          </p>
        </Column>
        <Column span={6} start={7}>
          <DemoTitle>Drawer with three saved items (open)</DemoTitle>
          <Frame height={640}>
            <Shortlist {...shortlistProps([{ lang, inline: true, open: true, id: "list-open" }], "#")} />
          </Frame>
        </Column>
      </div>
      <PreviewSaved items={items} />
    </PreviewMain>
  );
}
