// The head's actions (round 15): the page's one primary action, the request the page makes; the save toggle; and, after
// the reference's «Catalogue», the record's catalogue when it is a file to open (headCatalogue). A catalogue the source
// sends on request is asked for through the same enquiry form as the primary action, so the head does not offer it
// twice: the files list beside the showrooms carries its «Αίτημα». Each says what it does with a verb; the catalogue's
// own title completes its name for assistive technology.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button, EnquiryAction } from "@/components/ds/Button";
import { SaveToggle } from "@/components/ds/SaveButton";
import type { CollectionView, DownloadView, EnquiryType } from "@/lib/content";
import { useActionLabel } from "../HeadParts";
import { headCatalogue } from "./model";

function CatalogueAction({ file }: { readonly file: DownloadView }): ReactElement {
  const t = useTranslations("site.collection");
  return (
    <Button variant="secondary" href={file.url} download icon="download" srSuffix={`: ${file.label}, ${file.type} ${file.size}`}>
      {t("downloadCatalogue")}
    </Button>
  );
}

export interface HeadActionsProps {
  readonly view: CollectionView;
  readonly request: EnquiryType;
}

export function HeadActions({ view, request }: HeadActionsProps): ReactElement {
  const action = useActionLabel(request, view.name);
  const cover = view.media.hero ?? view.media.card;
  const catalogue = headCatalogue(view.downloads);
  return (
    <div className="fb-actions">
      <EnquiryAction variant="primary" enquiryHref={view.enquiry.href}>
        {action}
      </EnquiryAction>
      <SaveToggle
        variant="secondary"
        item={{ id: view.id, kind: "collection", name: view.name, brand: view.brand.name, href: view.href, ...(cover === null ? {} : { image: cover.src }) }}
      />
      {catalogue === undefined ? null : <CatalogueAction file={catalogue} />}
    </div>
  );
}
