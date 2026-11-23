// The site and the page records (SITE_PLAN.md 2.6) as views: navigation targets resolved to hrefs, Home's chosen
// collections as cards, its feature's lead and facts read from the subject record, and every page's alternates and seo.
// Every text is drawn with its figures joined to their units (common.ts; round 17, wave 9).
import type { PageKey } from "../constants.ts";
import { alternatesFor, pagePath } from "../routes.ts";
import type { AboutPage, ContactPage, HomePage, PageBase, PageRecords, PrivacyPage } from "../schemas/index.ts";
import type { FeatureView, HomePageView, PageView, PageViewBase, SiteView } from "../views.ts";
import { collectionCard } from "./cards.ts";
import { joinUnits } from "../../format.ts";
import { actionView, editorialView, imageView, localized, navItemView, optionalImage, optionalLocalized, specRows, texts } from "./common.ts";
import { hrefOf, record } from "./context.ts";
import type { Context } from "./context.ts";

export function siteView(ctx: Context): SiteView {
  const site = ctx.catalog.site;
  return {
    company: {
      name: localized(ctx, site.company.name),
      since: site.company.since,
      email: site.company.email,
      web: site.company.web,
      vat: site.company.vat,
      gemi: site.company.gemi,
    },
    navigation: {
      header: site.navigation.header.map((item) => navItemView(ctx, item)),
      footer: site.navigation.footer.map((group) => ({ title: localized(ctx, group.title), items: group.items.map((item) => navItemView(ctx, item)) })),
    },
    footer: { line: localized(ctx, site.footer.line), social: site.footer.social.map((link) => ({ label: joinUnits(link.label), url: link.url })) },
    assist: { title: localized(ctx, site.assist.title), body: localized(ctx, site.assist.body) },
    enquiry: { consent: localized(ctx, site.enquiry.consent) },
    seo: {
      titleTemplate: localized(ctx, site.seo.titleTemplate),
      description: localized(ctx, site.seo.description),
      image: site.seo.image ? imageView(ctx, site.seo.image) : null,
    },
  };
}

function base<K extends PageKey>(ctx: Context, page: PageBase | HomePage | AboutPage | ContactPage | PrivacyPage, key: K): PageViewBase<K> {
  return {
    key,
    title: localized(ctx, page.title),
    intro: optionalLocalized(ctx, page.intro),
    href: pagePath(key, ctx.locale),
    alternates: alternatesFor(pagePath(key, "el")),
    seo: { title: localized(ctx, page.seo.title), description: localized(ctx, page.seo.description) },
  };
}

function featureView(ctx: Context, feature: HomePage["feature"]): FeatureView {
  const { type, id } = feature.subject;
  const subject =
    type === "collection"
      ? (() => {
          const collection = record(ctx, "collection", id);
          return { name: joinUnits(collection.name), lead: localized(ctx, collection.intro), facts: specRows(ctx, collection.keyFacts) };
        })()
      : (() => {
          const product = record(ctx, "product", id);
          return { name: joinUnits(product.name), lead: product.summary === null ? "" : localized(ctx, product.summary), facts: specRows(ctx, product.keyFacts) };
        })();
  return {
    title: localized(ctx, feature.title),
    image: imageView(ctx, feature.image),
    caption: localized(ctx, feature.caption),
    subject: { ...subject, href: hrefOf(ctx, type, id) },
  };
}

function homeView(ctx: Context, home: HomePage): HomePageView {
  return {
    ...base(ctx, home, "home"),
    opener: {
      image: imageView(ctx, home.opener.image),
      caption: localized(ctx, home.opener.caption),
      link: home.opener.link ? actionView(ctx, home.opener.link) : undefined,
    },
    lead: optionalLocalized(ctx, home.lead),
    actions: { primary: actionView(ctx, home.actions.primary), secondary: actionView(ctx, home.actions.secondary) },
    tiles: {
      title: localized(ctx, home.tiles.title),
      link: home.tiles.link ? actionView(ctx, home.tiles.link) : undefined,
      items: home.tiles.items.map((tile) => ({
        label: localized(ctx, tile.label),
        caption: localized(ctx, tile.caption),
        image: imageView(ctx, tile.image),
        href: actionView(ctx, { label: tile.label, target: tile.target }).href,
      })),
    },
    collections: {
      title: localized(ctx, home.collections.title),
      items: home.collections.items.map((id) => collectionCard(ctx, record(ctx, "collection", id))),
      total: ctx.catalog.collection.size,
    },
    feature: featureView(ctx, home.feature),
    showrooms: { title: localized(ctx, home.showrooms.title) },
  };
}

/** The view of a page record; the record's key decides its shape. */
export function pageView<K extends PageKey>(ctx: Context, key: K, page: PageRecords[K]): PageView<K> {
  const view = (() => {
    switch (page.key) {
      case "home":
        return homeView(ctx, page);
      case "about":
        return {
          ...base(ctx, page, "about"),
          opener: optionalImage(ctx, page.opener),
          blocks: page.blocks.map((block) => editorialView(ctx, block)),
          facts: specRows(ctx, page.facts),
        };
      case "contact":
        return { ...base(ctx, page, "contact"), enquiry: { defaultType: page.enquiry.defaultType } };
      case "privacy":
        return {
          ...base(ctx, page, "privacy"),
          sections: page.sections.map((section) => ({ title: localized(ctx, section.title), paragraphs: texts(ctx, section.paragraphs) })),
        };
      default:
        return base(ctx, page, page.key);
    }
  })();
  if (view.key !== key) throw new Error(`resolve: the page record for "${key}" holds the key "${view.key}"`);
  return view as PageView<K>;
}
