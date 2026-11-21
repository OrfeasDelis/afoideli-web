// The site and the page records (SITE_PLAN.md 2.6) as views: navigation targets resolved to hrefs, Home's chosen
// collections as cards, its feature's lead and facts read from the subject record, and every page's alternates and seo.
import type { PageKey } from "../constants.ts";
import { alternatesFor, pagePath } from "../routes.ts";
import type { AboutPage, ContactPage, HomePage, PageBase, PageRecords, PrivacyPage } from "../schemas/index.ts";
import type { FeatureView, HomePageView, PageView, PageViewBase, SiteView } from "../views.ts";
import { collectionCard } from "./cards.ts";
import { actionView, editorialView, imageView, navItemView, optionalImage, optionalLocalized, specRows } from "./common.ts";
import { hrefOf, record } from "./context.ts";
import type { Context } from "./context.ts";

export function siteView(ctx: Context): SiteView {
  const site = ctx.catalog.site;
  return {
    company: {
      name: site.company.name[ctx.locale],
      since: site.company.since,
      email: site.company.email,
      web: site.company.web,
      vat: site.company.vat,
      gemi: site.company.gemi,
    },
    navigation: {
      header: site.navigation.header.map((item) => navItemView(ctx, item)),
      footer: site.navigation.footer.map((group) => ({ title: group.title[ctx.locale], items: group.items.map((item) => navItemView(ctx, item)) })),
    },
    footer: { line: site.footer.line[ctx.locale], social: site.footer.social.map((link) => ({ label: link.label, url: link.url })) },
    assist: { title: site.assist.title[ctx.locale], body: site.assist.body[ctx.locale] },
    enquiry: { consent: site.enquiry.consent[ctx.locale] },
    seo: {
      titleTemplate: site.seo.titleTemplate[ctx.locale],
      description: site.seo.description[ctx.locale],
      image: site.seo.image ? imageView(ctx, site.seo.image) : null,
    },
  };
}

function base<K extends PageKey>(ctx: Context, page: PageBase | HomePage | AboutPage | ContactPage | PrivacyPage, key: K): PageViewBase<K> {
  return {
    key,
    title: page.title[ctx.locale],
    intro: optionalLocalized(ctx, page.intro),
    href: pagePath(key, ctx.locale),
    alternates: alternatesFor(pagePath(key, "el")),
    seo: { title: page.seo.title[ctx.locale], description: page.seo.description[ctx.locale] },
  };
}

function featureView(ctx: Context, feature: HomePage["feature"]): FeatureView {
  const { type, id } = feature.subject;
  const subject =
    type === "collection"
      ? (() => {
          const collection = record(ctx, "collection", id);
          return { name: collection.name, lead: collection.intro[ctx.locale], facts: specRows(ctx, collection.keyFacts) };
        })()
      : (() => {
          const product = record(ctx, "product", id);
          return { name: product.name, lead: product.summary?.[ctx.locale] ?? "", facts: specRows(ctx, product.keyFacts) };
        })();
  return {
    title: feature.title[ctx.locale],
    image: imageView(ctx, feature.image),
    caption: feature.caption[ctx.locale],
    subject: { ...subject, href: hrefOf(ctx, type, id) },
  };
}

function homeView(ctx: Context, home: HomePage): HomePageView {
  return {
    ...base(ctx, home, "home"),
    opener: {
      image: imageView(ctx, home.opener.image),
      caption: home.opener.caption[ctx.locale],
      link: home.opener.link ? actionView(ctx, home.opener.link) : undefined,
    },
    lead: optionalLocalized(ctx, home.lead),
    actions: { primary: actionView(ctx, home.actions.primary), secondary: actionView(ctx, home.actions.secondary) },
    tiles: {
      title: home.tiles.title[ctx.locale],
      link: home.tiles.link ? actionView(ctx, home.tiles.link) : undefined,
      items: home.tiles.items.map((tile) => ({
        label: tile.label[ctx.locale],
        caption: tile.caption[ctx.locale],
        image: imageView(ctx, tile.image),
        href: actionView(ctx, { label: tile.label, target: tile.target }).href,
      })),
    },
    collections: {
      title: home.collections.title[ctx.locale],
      items: home.collections.items.map((id) => collectionCard(ctx, record(ctx, "collection", id))),
      total: ctx.catalog.collection.size,
    },
    feature: featureView(ctx, home.feature),
    showrooms: { title: home.showrooms.title[ctx.locale] },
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
          sections: page.sections.map((section) => ({ title: section.title[ctx.locale], paragraphs: section.paragraphs.map((paragraph) => paragraph[ctx.locale]) })),
        };
      default:
        return base(ctx, page, page.key);
    }
  })();
  if (view.key !== key) throw new Error(`resolve: the page record for "${key}" holds the key "${view.key}"`);
  return view as PageView<K>;
}
