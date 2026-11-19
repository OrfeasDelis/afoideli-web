// The head's actions (round 15): the page's one primary action, the request the page makes; the save toggle; and, after
// the reference's «Catalogue», the record's catalogue when its downloads name one (catalogueOf). A hosted catalogue is
// downloaded; one the source sends on request is asked for through the page's enquiry form, as the files list's «Αίτημα»
// does. Each says what it does with a verb; the catalogue's own title completes its name for assistive technology.
import type { ReactElement } from "react";
import { Button, EnquiryAction } from "@/components/ds/Button";
import { SaveToggle } from "@/components/ds/SaveButton";
import type { CollectionView, DownloadView, EnquiryType } from "@/lib/content";
import { useActionLabel } from "../HeadParts";
import { catalogueOf } from "./model";

interface CatalogueActionProps {
  readonly file: DownloadView;
  /** The enquiry form's address, for a catalogue sent on request. */
  readonly enquiryHref: string;
}

function CatalogueAction({ file, enquiryHref }: CatalogueActionProps): ReactElement {
  if (file.status === "available" && file.url !== "") {
    return (
      <Button variant="secondary" href={file.url} download icon="download" srSuffix={`: ${file.label}, ${file.type} ${file.size}`}>
        Κατεβάστε τον κατάλογο
      </Button>
    );
  }
  return (
    <EnquiryAction variant="secondary" enquiryHref={enquiryHref} srSuffix={`: ${file.label}`}>
      Ζητήστε τον κατάλογο
    </EnquiryAction>
  );
}

export interface HeadActionsProps {
  readonly view: CollectionView;
  readonly request: EnquiryType;
}

export function HeadActions({ view, request }: HeadActionsProps): ReactElement {
  const action = useActionLabel(request, view.name);
  const cover = view.media.hero ?? view.media.card;
  const catalogue = catalogueOf(view.downloads);
  return (
    <div className="fb-actions">
      <EnquiryAction variant="primary" enquiryHref={view.enquiry.href}>
        {action}
      </EnquiryAction>
      <SaveToggle
        variant="secondary"
        item={{ id: view.id, kind: "collection", name: view.name, brand: view.brand.name, href: view.href, ...(cover === null ? {} : { image: cover.src }) }}
      />
      {catalogue === undefined ? null : <CatalogueAction file={catalogue} enquiryHref={view.enquiry.href} />}
    </div>
  );
}
