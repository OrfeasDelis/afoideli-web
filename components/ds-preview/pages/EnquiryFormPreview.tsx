// The EnquiryForm preview (design-system/vendor/components/EnquiryForm/preview.html): the live form opened from the
// saved list, with the preview's own panel of attached selections beside it, then the error state and the demo
// submission. The package's preview submits those two forms by script as it loads; here they wait for the visitor,
// since the form changes state only through a visitor's actions (or prefillEnquiry), and a scripted submit would move
// focus as the page opens. A caption under each says what to do to see the state.
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryForm } from "@/components/ui/EnquiryForm";
import { Notice } from "@/components/ui/Feedback";
import { demoImage } from "../demo/assets";
import { enquiryFormProps } from "../demo/props/enquiry-form";
import { highlineGallery, pierreViveMaterial } from "../demo/records";
import { Column, DemoTitle, gap, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

/** The size the stylesheet draws an attached selection's thumbnail at (.ad-context__item img). */
const CONTEXT_THUMBNAIL = 56;

/** The preview's two attached selections: the image, the name and the selection line (its own copy). */
const ATTACHED = [
  { src: pierreViveMaterial("loire", "noble").swatch, name: "Pierre Vive Loire Noble", selection: "Kronos · 120×280 cm · 6 mm" },
  { src: highlineGallery[0].src, name: "Dave Cabinet Highline", selection: "Kronos · Pierre Vive Morvan Noble" },
] as const;

/** The preview's panel of what the saved list attaches (.ad-context), beside the form. */
function AttachedSelections(): ReactElement {
  return (
    <div className="ad-context">
      <p className="ad-label">Επιλογές που επισυνάπτονται</p>
      {ATTACHED.map(({ src, name, selection }) => {
        const image = demoImage(src, "");
        return (
          <div key={name} className="ad-context__item">
            {image && <Image src={image.src} alt="" width={CONTEXT_THUMBNAIL} height={CONTEXT_THUMBNAIL} />}
            <div>
              <p className="ad-context__name">{name}</p>
              <p className="ad-context__sel">{selection}</p>
            </div>
            <span />
          </div>
        );
      })}
      <div style={{ marginTop: gap(16) }}>
        <Notice>Οι επιλογές της λίστας σας επισυνάπτονται στο αίτημα, με χρώμα, επιφάνεια και μέγεθος.</Notice>
      </div>
    </div>
  );
}

export function EnquiryFormPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  const title = t("defaultTitle");
  return (
    <PreviewMain name="enquiry-form" locale={lang}>
      <DemoTitle>Live · opened from «Αίτημα για τις επιλογές» (context prefilled; submit empty to see validation)</DemoTitle>
      <div className="ad-enquiry">
        <AttachedSelections />
        <EnquiryForm
          {...enquiryFormProps([
            {
              lang,
              type: "samples",
              context: ["Pierre Vive Loire Noble 120×280", "Dave Cabinet Highline"],
              showroom: "kolonaki",
              title: "Αίτημα για δείγματα και πληροφορίες",
            },
          ])}
        />
      </div>
      <div className="ad-cols" style={{ marginTop: gap(80) }}>
        <Column span={6}>
          <DemoTitle>Error state · summary first, links to each field, messages say how to fix</DemoTitle>
          <p className="ad-caption">Submit with the email «orfeas@» to see it: the system&apos;s preview submits this form as it loads.</p>
          <EnquiryForm {...enquiryFormProps([{ lang, type: "info", title }])} />
        </Column>
        <Column span={6}>
          <DemoTitle>Demo submission · says plainly that nothing was sent</DemoTitle>
          <p className="ad-caption">
            Fill in a name and an email, tick the box and submit to see it: the system&apos;s preview submits this form as it loads.
          </p>
          <EnquiryForm {...enquiryFormProps([{ lang, type: "showroom", showroom: "peristeri", context: ["Kover Kitchen Outdoor"], title }])} />
        </Column>
      </div>
    </PreviewMain>
  );
}
