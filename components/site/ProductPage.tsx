// The Product page (SITE_PLAN.md 3.3): one template, generated from a product's view. A section renders only when the
// record declares it. The gallery and the finish group share one selection, so a finish chosen shows its photograph
// and a thumbnail chosen selects its finish (3.6, item 13). Not yet rendered, because no record declares them: the
// detail split, the image pair, the statement with its wide photograph, the technical-table disclosure and the formats
// list (M-12, which needs sizes and thicknesses; DECISIONS.md). The enquiry form is the system's demonstration.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { BackLink } from "@/components/ds/BackLink";
import { EnquiryAction } from "@/components/ds/Button";
import { Downloads } from "@/components/ds/Downloads";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { AvailabilityNotice } from "@/components/ds/Feedback";
import { Icon } from "@/components/ds/Icon";
import { Media } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { PageNav, type PageNavItem } from "@/components/ds/PageNav";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SectionHead } from "@/components/ds/SectionHead";
import { SetScope } from "@/components/ds/SetScope";
import { KeyFacts } from "@/components/ds/SpecTable";
import { prototypeEnquiryFormProps } from "@/components/prototype/enquiry-consent";
import type { Locale, ProductView } from "@/lib/content";
import { FinishLinkProvider } from "./FinishLink";
import { LinkedFinishes } from "./LinkedFinishes";
import { LinkedGallery } from "./LinkedGallery";
import { productPictures } from "./product-pictures";

export interface ProductPageProps {
  readonly product: ProductView;
  readonly locale: Locale;
  /** Where the back link leads instead of the view's own, while the page above it (the collection or the brand) is not built. */
  readonly back?: { readonly href: string; readonly label: string };
}

/** The request the page's first action stands for: samples when the record offers them, else its first type. */
function primaryRequest(types: ProductView["enquiry"]["types"]): ProductView["enquiry"]["types"][number] {
  return types.includes("samples") ? "samples" : (types[0] ?? "info");
}

function TitleRow({ product }: { readonly product: ProductView }): ReactElement {
  const ds = useTranslations("ds");
  const info = useTranslations("tpl.infoPanel");
  const request = primaryRequest(product.enquiry.types);
  return (
    <div className="ad-wrap">
      <div className="ad-cols site-titlerow">
        <div className="ad-span-3">
          <p className="ad-brand-label">{product.brand.name}</p>
          {product.collection ? <p className="ad-caption">{product.collection.name}</p> : null}
        </div>
        <div className="ad-span-5">
          <h1 className="ad-display site-titlerow__name">{product.name}</h1>
        </div>
        <div className="ad-span-4 ad-stack">
          <p className="ad-body-lg">{product.summary}</p>
          <div className="ad-btnrow">
            <EnquiryAction variant="primary" size="lg" enquiryHref={product.enquiry.href}>
              {request === "samples" ? ds("requestSamples") : info("askAbout", { name: product.name })}
            </EnquiryAction>
            {product.enquiry.types.includes("showroom") ? (
              <EnquiryAction variant="secondary" enquiryHref={product.enquiry.href}>
                {ds("visit")}
              </EnquiryAction>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function FinishesColumn({ product, options }: { readonly product: ProductView; readonly options: ReturnType<typeof productPictures>["swatches"] }): ReactElement {
  const t = useTranslations("site.product");
  const card = product.media.card;
  return (
    <div className="ad-span-6 ad-stack site-col" id="finishes">
      <SectionHead className="site-sechead" eyebrow={t("finishesEyebrow")} title={t("finishesTitle")} />
      <LinkedFinishes options={options} size="lg" />
      {product.features.length > 0 ? (
        <>
          <h3 className="ad-h3">{t("features")}</h3>
          <ul className="ad-features">
            {product.features.map((feature, position) => (
              <li key={`${position} ${feature}`}>
                <Icon name="check" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="ad-actions">
        <SaveToggle
          variant="secondary"
          item={{ id: product.id, kind: "model", name: product.name, brand: product.brand.name, href: product.href, ...(card ? { image: card.src } : {}) }}
        />
      </div>
      <AvailabilityNotice />
    </div>
  );
}

function FactsColumn({ product }: { readonly product: ProductView }): ReactElement {
  const t = useTranslations("site.product");
  return (
    <div className="ad-span-5 ad-start-8 site-col" id="specs">
      <SectionHead className="site-sechead" eyebrow={t("specsEyebrow")} title={t("specsTitle")} />
      {product.keyFacts.length > 0 ? <KeyFacts rows={product.keyFacts} /> : null}
      {product.scope ? <SetScope {...product.scope} /> : null}
    </div>
  );
}

function EnquiryBand({ product, locale }: ProductPageProps): ReactElement {
  const t = useTranslations("site.product");
  const type = primaryRequest(product.enquiry.types);
  return (
    <section className="ad-section ad-section--subtle" id="enquiry">
      <div className="ad-wrap">
        <div className="ad-enquiry">
          <div className="ad-stack">
            <SectionHead className="site-sechead" eyebrow={t("enquiryEyebrow")} title={t("enquiryTitle", { name: product.name })} />
          </div>
          <EnquiryForm {...prototypeEnquiryFormProps([{ lang: locale, type, context: [product.name], title: t("enquiryForm") }])} />
        </div>
      </div>
    </section>
  );
}

export function ProductPage({ product, locale, back = product.back }: ProductPageProps): ReactElement {
  const t = useTranslations("site.product");
  const pictures = productPictures(product.gallery, product.finishes);
  const hasChoices = pictures.swatches.length > 0 || product.features.length > 0;
  const hasFacts = product.keyFacts.length > 0 || product.scope !== undefined;
  const hasFiles = product.downloads.length > 0;
  const index: PageNavItem[] = [
    ...(hasChoices ? [{ href: "#finishes" as const, label: t("finishesTitle") }] : []),
    ...(hasFacts ? [{ href: "#specs" as const, label: t("specsTitle") }] : []),
    ...(hasFiles ? [{ href: "#files" as const, label: t("filesTitle") }] : []),
  ];

  return (
    <main id="main" className="site-main">
      <div className="ad-wrap">
        <BackLink href={back.href}>{back.label}</BackLink>
      </div>
      <TitleRow product={product} />
      <FinishLinkProvider finishes={pictures.finishes}>
        <section className="ad-wrap">
          <h2 className="ad-sr">{t("gallery")}</h2>
          {pictures.images.length > 0 ? (
            <LinkedGallery images={pictures.images} className={product.imageMode === "isolated" ? "site-gallery--wide site-gallery--contain" : "site-gallery--wide"} />
          ) : (
            <Media image={null} ratio="wide" />
          )}
          {index.length > 0 ? <PageNav items={index} className="site-pagenav" /> : null}
        </section>
        {hasChoices || hasFacts ? (
          <section className="ad-wrap">
            <div className="ad-cols">
              {hasChoices ? <FinishesColumn product={product} options={pictures.swatches} /> : null}
              {hasFacts ? <FactsColumn product={product} /> : null}
            </div>
          </section>
        ) : null}
      </FinishLinkProvider>
      {hasFiles ? (
        <section className="ad-wrap" id="files">
          <div className="ad-cols">
            <div className="ad-span-4 site-col">
              <SectionHead className="site-sechead" eyebrow={t("filesEyebrow")} title={t("filesTitle")} />
              <Downloads items={product.downloads} enquiryHref={product.enquiry.href} />
            </div>
          </div>
        </section>
      ) : null}
      <EnquiryBand product={product} locale={locale} />
      {product.related.length > 0 ? (
        <section className="ad-wrap">
          <SectionHead className="site-sechead" eyebrow={t("relatedEyebrow")} title={t("relatedTitle")} />
          <div className="ad-grid ad-grid--models">
            {product.related.map((card) => (
              <ModelCard
                key={card.id}
                id={card.id}
                brand={card.brand.name}
                collection={card.collection?.name}
                name={card.name}
                href={card.href}
                type={card.type}
                image={card.image}
                imageMode={card.imageMode}
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
