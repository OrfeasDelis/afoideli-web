// The Product page (SITE_PLAN.md 3.3), drawn as the Floor + Bath design's Product page: one template, generated from a
// product's view. The head (breadcrumb, kicker line, name, summary, fact rail, actions) sits beside the gallery; then the
// section nav and the .lab-section blocks, each rendered only when the record declares it. The gallery and the finish group
// share one selection, so a finish chosen shows its photograph and a thumbnail chosen selects its finish (3.6, item 13). Not
// yet rendered, because no record declares them: the detail split, the image pair, the statement with its wide photograph,
// the technical-table disclosure and the formats list (M-12, which needs sizes and thicknesses; DECISIONS.md). The enquiry
// form is the system's demonstration.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ds/Button";
import { Downloads } from "@/components/ds/Downloads";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { AvailabilityNotice } from "@/components/ds/Feedback";
import { Icon } from "@/components/ds/Icon";
import { Media } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SectionHead } from "@/components/ds/SectionHead";
import { SetScope } from "@/components/ds/SetScope";
import { KeyFacts } from "@/components/ds/SpecTable";
import { FactRail, LabSection, ProductHead, SectionNav, type Fact, type SectionLink } from "@/components/floor-bath/detail";
import { prototypeEnquiryFormProps } from "@/components/prototype/enquiry-consent";
import { LayoutDraftLine } from "@/components/prototype/LayoutDraftLine";
import { brandHref, hasCollectionPage } from "@/components/prototype/nav";
import { productTrail } from "@/components/prototype/trails";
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

/** The kicker line: the manufacturer, and the collection as a link when the prototype has its page, else as text. */
function Kicker({ product }: { readonly product: ProductView }): ReactElement {
  const { brand, collection } = product;
  return (
    <>
      <Link href={brandHref(brand.slug)}>{brand.name}</Link>
      {collection === null ? null : (
        <>
          {" · "}
          {hasCollectionPage(collection.slug) ? <Link href={collection.href}>{collection.name}</Link> : collection.name}
        </>
      )}
    </>
  );
}

function Actions({ product }: { readonly product: ProductView }): ReactElement {
  const ds = useTranslations("ds");
  const info = useTranslations("tpl.infoPanel");
  const request = primaryRequest(product.enquiry.types);
  const card = product.media.card;
  return (
    <>
      <EnquiryAction variant="primary" size="lg" enquiryHref={product.enquiry.href}>
        {request === "samples" ? ds("requestSamples") : info("askAbout", { name: product.name })}
      </EnquiryAction>
      {product.enquiry.types.includes("showroom") ? (
        <EnquiryAction variant="secondary" enquiryHref={product.enquiry.href}>
          {ds("visit")}
        </EnquiryAction>
      ) : null}
      <SaveToggle
        variant="secondary"
        item={{ id: product.id, kind: "model", name: product.name, brand: product.brand.name, href: product.href, ...(card ? { image: card.src } : {}) }}
      />
    </>
  );
}

function FinishesBody({ product, options }: { readonly product: ProductView; readonly options: ReturnType<typeof productPictures>["swatches"] }): ReactElement {
  const t = useTranslations("site.product");
  return (
    <div className="fb-columns">
      {options.length > 0 ? <LinkedFinishes options={options} size="lg" /> : null}
      <div className="fb-config-aside">
        {product.features.length > 0 ? (
          <div>
            <h3 className="fb-columns__title">{t("features")}</h3>
            <ul className="ad-features">
              {product.features.map((feature, position) => (
                <li key={`${position} ${feature}`}>
                  <Icon name="check" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <AvailabilityNotice />
      </div>
    </div>
  );
}

function SpecsBody({ product }: { readonly product: ProductView }): ReactElement {
  return (
    <div className="fb-columns">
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
  const hasRelated = product.related.length > 0;
  const sections: SectionLink[] = [
    ...(hasChoices ? [{ id: "finishes", label: t("finishesTitle") }] : []),
    ...(hasFacts ? [{ id: "specs", label: t("specsTitle") }] : []),
    ...(hasFiles ? [{ id: "files", label: t("filesTitle") }] : []),
    ...(hasRelated ? [{ id: "related", label: t("relatedTitle") }] : []),
  ];
  /** The sections alternate between the page ground and the paler one, whichever of them the record has. */
  const altOf = (id: string): boolean => sections.findIndex((section) => section.id === id) % 2 === 1;
  const facts: Fact[] = [
    { label: t("factType"), value: product.type },
    ...(product.finishes.length > 0 ? [{ label: t("factFinishes"), value: String(product.finishes.length) }] : []),
    ...(hasFiles ? [{ label: t("factFiles"), value: String(product.downloads.length) }] : []),
  ];

  return (
    <main id="main" className="site-main">
      <LayoutDraftLine slug={product.slug} href={product.href} on="current" />
      <FinishLinkProvider finishes={pictures.finishes}>
        <ProductHead
          trail={productTrail(back, product.collection)}
          current={product.name}
          kicker={<Kicker product={product} />}
          title={product.name}
          lead={product.summary}
          facts={<FactRail facts={facts} />}
          actions={<Actions product={product} />}
          media={
            pictures.images.length > 0 ? (
              <>
                <h2 className="ad-sr">{t("gallery")}</h2>
                <LinkedGallery images={pictures.images} className={product.imageMode === "isolated" ? "site-gallery--contain" : undefined} />
              </>
            ) : (
              <Media image={null} ratio="3x2" />
            )
          }
        />
        <SectionNav sections={sections} />
        {hasChoices ? (
          <LabSection id="finishes" alt={altOf("finishes")} kicker={t("finishesEyebrow")} title={t("finishesTitle")}>
            <FinishesBody product={product} options={pictures.swatches} />
          </LabSection>
        ) : null}
      </FinishLinkProvider>
      {hasFacts ? (
        <LabSection id="specs" alt={altOf("specs")} kicker={t("specsEyebrow")} title={t("specsTitle")}>
          <SpecsBody product={product} />
        </LabSection>
      ) : null}
      {hasFiles ? (
        <LabSection id="files" alt={altOf("files")} kicker={t("filesEyebrow")} title={t("filesTitle")}>
          <Downloads items={product.downloads} enquiryHref={product.enquiry.href} />
        </LabSection>
      ) : null}
      {hasRelated ? (
        <LabSection id="related" alt={altOf("related")} kicker={t("relatedEyebrow")} title={t("relatedTitle")}>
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
        </LabSection>
      ) : null}
      <EnquiryBand product={product} locale={locale} />
    </main>
  );
}
