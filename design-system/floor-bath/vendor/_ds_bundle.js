/* @ds-bundle: {"format":4,"namespace":"AFOIDELIDesignSystem_696243","navExtension":"_ds_nav.js","components":[{"name":"CollectionCard","sourcePath":"components/catalogue/CollectionCard.jsx"},{"name":"ConfigReadout","sourcePath":"components/catalogue/ConfigReadout.jsx"},{"name":"DownloadsGrid","sourcePath":"components/catalogue/DownloadsGrid.jsx"},{"name":"EditorialGallery","sourcePath":"components/catalogue/EditorialGallery.jsx"},{"name":"EmptySearchState","sourcePath":"components/catalogue/EmptySearchState.jsx"},{"name":"FactRail","sourcePath":"components/catalogue/FactRail.jsx"},{"name":"FilterPill","sourcePath":"components/catalogue/FilterPill.jsx"},{"name":"ProductCard","sourcePath":"components/catalogue/ProductCard.jsx"},{"name":"RelatedRoute","sourcePath":"components/catalogue/RelatedRoute.jsx"},{"name":"SearchField","sourcePath":"components/catalogue/SearchField.jsx"},{"name":"SelectorGroup","sourcePath":"components/catalogue/SelectorGroup.jsx"},{"name":"SwatchGroup","sourcePath":"components/catalogue/SwatchGroup.jsx"},{"name":"TechnicalTable","sourcePath":"components/catalogue/TechnicalTable.jsx"},{"name":"VariantCard","sourcePath":"components/catalogue/VariantCard.jsx"},{"name":"EditorialLink","sourcePath":"components/global/EditorialLink.jsx"},{"name":"ImageFrame","sourcePath":"components/global/ImageFrame.jsx"},{"name":"Kicker","sourcePath":"components/global/Kicker.jsx"},{"name":"MetaRow","sourcePath":"components/global/MetaRow.jsx"},{"name":"PrototypeNotice","sourcePath":"components/global/PrototypeNotice.jsx"},{"name":"SectionHeading","sourcePath":"components/global/SectionHeading.jsx"},{"name":"Shell","sourcePath":"components/global/Shell.jsx"},{"name":"Surface","sourcePath":"components/global/Surface.jsx"}],"sourceHashes":{"components/catalogue/CollectionCard.jsx":"ece343186e96","components/catalogue/ConfigReadout.jsx":"f1d0fc718f4e","components/catalogue/DownloadsGrid.jsx":"4866822528bd","components/catalogue/EditorialGallery.jsx":"70561a70c8b8","components/catalogue/EmptySearchState.jsx":"1eac2895adf0","components/catalogue/FactRail.jsx":"265c20bce389","components/catalogue/FilterPill.jsx":"f9c09a2d2e21","components/catalogue/ProductCard.jsx":"b03eddfe6bec","components/catalogue/RelatedRoute.jsx":"573a711e7815","components/catalogue/SearchField.jsx":"016dcf06f752","components/catalogue/SelectorGroup.jsx":"5d888cc961c1","components/catalogue/SwatchGroup.jsx":"1630a213a477","components/catalogue/TechnicalTable.jsx":"95462c9994ca","components/catalogue/VariantCard.jsx":"f005ba4368ce","components/global/EditorialLink.jsx":"b67df860b6f3","components/global/Footer.jsx":"3195bf3f51a2","components/global/Header.jsx":"6b595b817d29","components/global/ImageFrame.jsx":"ecd362e1cc7c","components/global/Kicker.jsx":"e28280c21933","components/global/MetaRow.jsx":"6b559a048424","components/global/MobileMenu.jsx":"e2c22640683f","components/global/PrototypeNotice.jsx":"3c1ed1eeaff1","components/global/SectionHeading.jsx":"c706d1024c60","components/global/Shell.jsx":"2fba2ea8c827","components/global/Surface.jsx":"3216d87a6039","components/global/Wordmark.jsx":"ff06dc0156ac","ui_kits/website/CollectionsScreen.jsx":"a7dcfb0a3a89","ui_kits/website/ContactScreen.jsx":"8b8b5e0aba04","ui_kits/website/HomeScreen.jsx":"7c600be85daf","ui_kits/website/ShowroomsScreen.jsx":"2c2b94a65780"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.AFOIDELIDesignSystem_696243 = window.AFOIDELIDesignSystem_696243 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/catalogue/CollectionCard.jsx
try { (() => {
function CollectionCard({
  href = '#',
  image,
  alt = '',
  number,
  title,
  facts = [],
  contain = false,
  onClick
}) {
  return /*#__PURE__*/React.createElement("a", {
    className: "collection-card",
    href: href,
    onClick: onClick
  }, /*#__PURE__*/React.createElement("div", {
    className: 'image' + (contain ? ' product-image-contain' : '')
  }, image ? /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: alt,
    loading: "lazy"
  }) : null), /*#__PURE__*/React.createElement("div", {
    className: "collection-title"
  }, /*#__PURE__*/React.createElement("span", null, number), /*#__PURE__*/React.createElement("h2", null, title)), facts.length ? /*#__PURE__*/React.createElement("dl", null, facts.map(f => /*#__PURE__*/React.createElement(React.Fragment, {
    key: f.label
  }, /*#__PURE__*/React.createElement("dt", null, f.label), /*#__PURE__*/React.createElement("dd", null, f.value)))) : null);
}
Object.assign(__ds_scope, { CollectionCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/CollectionCard.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/ConfigReadout.jsx
try { (() => {
function ConfigReadout({
  entries = []
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "config-readout"
  }, entries.map(e => /*#__PURE__*/React.createElement("div", {
    key: e.label
  }, /*#__PURE__*/React.createElement("small", null, e.label), /*#__PURE__*/React.createElement("b", null, e.value != null && e.value !== '' ? e.value : '—'))));
}
Object.assign(__ds_scope, { ConfigReadout });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/ConfigReadout.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/DownloadsGrid.jsx
try { (() => {
function DownloadsGrid({
  docs = []
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "lab-docs"
  }, docs.map(d => /*#__PURE__*/React.createElement("a", {
    key: d.title,
    href: d.href || '#'
  }, /*#__PURE__*/React.createElement("small", null, d.kind), /*#__PURE__*/React.createElement("strong", null, d.title), /*#__PURE__*/React.createElement("b", null, d.action || 'Download ↗'))));
}
Object.assign(__ds_scope, { DownloadsGrid });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/DownloadsGrid.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/EditorialGallery.jsx
try { (() => {
function EditorialGallery({
  images = []
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "gallery"
  }, images.map((im, i) => /*#__PURE__*/React.createElement("figure", {
    key: i,
    className: "image",
    style: {
      position: 'relative',
      margin: 0
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: im.src,
    alt: im.alt || '',
    loading: "lazy"
  }), im.credit ? /*#__PURE__*/React.createElement("span", {
    className: "image-credit"
  }, im.credit) : null)));
}
Object.assign(__ds_scope, { EditorialGallery });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/EditorialGallery.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/EmptySearchState.jsx
try { (() => {
function EmptySearchState({
  query,
  onReset,
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "variant-empty"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker",
    style: {
      margin: '0 0 14px'
    }
  }, "No matches"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      maxWidth: '48ch'
    }
  }, children || 'Nothing in the current library matches “' + (query || '') + '”. Only verified collections are listed — try a brand, material or category name.'), onReset ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button",
    style: {
      background: 'transparent',
      border: 0,
      borderBottom: '1px solid currentColor',
      marginTop: 22,
      cursor: 'pointer',
      padding: '0 0 4px'
    },
    onClick: onReset
  }, "Clear search") : null);
}
Object.assign(__ds_scope, { EmptySearchState });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/EmptySearchState.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/FactRail.jsx
try { (() => {
function FactRail({
  facts = []
}) {
  return /*#__PURE__*/React.createElement("dl", {
    className: "lab-facts"
  }, facts.map(f => /*#__PURE__*/React.createElement("div", {
    key: f.label
  }, /*#__PURE__*/React.createElement("dt", null, f.label), /*#__PURE__*/React.createElement("dd", null, f.value))));
}
Object.assign(__ds_scope, { FactRail });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/FactRail.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/FilterPill.jsx
try { (() => {
function FilterPill({
  label,
  count,
  active = false,
  onClick
}) {
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: active ? 'filter active' : 'filter',
    onClick: onClick
  }, label, " ", count != null ? /*#__PURE__*/React.createElement("span", null, count) : null);
}
Object.assign(__ds_scope, { FilterPill });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/FilterPill.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/ProductCard.jsx
try { (() => {
function ProductCard({
  href = '#',
  image,
  alt = '',
  number = '01',
  brand,
  category,
  title,
  specs = [],
  chapter,
  portrait = false,
  contain = false,
  onClick
}) {
  return /*#__PURE__*/React.createElement("a", {
    className: "signature-card",
    href: href,
    onClick: onClick
  }, /*#__PURE__*/React.createElement("div", {
    className: 'image signature-card-image' + (contain ? ' product-image-contain' : ''),
    style: portrait ? {
      aspectRatio: '4/5'
    } : null
  }, image ? /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: alt,
    loading: "lazy"
  }) : null), /*#__PURE__*/React.createElement("div", {
    className: "signature-card-heading"
  }, /*#__PURE__*/React.createElement("span", null, number), /*#__PURE__*/React.createElement("div", null, brand ? /*#__PURE__*/React.createElement("p", null, brand, category ? ' · ' + category : '') : null, /*#__PURE__*/React.createElement("h2", null, title)), /*#__PURE__*/React.createElement("b", null, "\u2197")), specs.length ? /*#__PURE__*/React.createElement("dl", null, specs.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.label
  }, /*#__PURE__*/React.createElement("dt", null, s.label), /*#__PURE__*/React.createElement("dd", null, s.value)))) : null, chapter ? /*#__PURE__*/React.createElement("p", {
    className: "signature-card-chapter"
  }, chapter) : null);
}
Object.assign(__ds_scope, { ProductCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/ProductCard.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/RelatedRoute.jsx
try { (() => {
function RelatedRoute({
  kicker = 'Next',
  title,
  href = '#',
  onClick
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "next-chapter"
  }, /*#__PURE__*/React.createElement("a", {
    href: href,
    onClick: onClick
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker muted",
    style: {
      margin: 0
    }
  }, kicker), /*#__PURE__*/React.createElement("h2", null, title)), /*#__PURE__*/React.createElement("b", null, "\u2197")));
}
Object.assign(__ds_scope, { RelatedRoute });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/RelatedRoute.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/SearchField.jsx
try { (() => {
function SearchField({
  label = 'Search products & categories',
  placeholder = 'Category, brand or product',
  value,
  onChange,
  count,
  countLabel = 'categories shown'
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "library-search"
  }, /*#__PURE__*/React.createElement("span", null, label), /*#__PURE__*/React.createElement("input", {
    type: "search",
    placeholder: placeholder,
    autoComplete: "off",
    value: value,
    onChange: e => onChange && onChange(e.target.value)
  })), count != null ? /*#__PURE__*/React.createElement("p", {
    className: "library-count"
  }, /*#__PURE__*/React.createElement("span", null, count), " ", countLabel) : null);
}
Object.assign(__ds_scope, { SearchField });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/SearchField.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/SelectorGroup.jsx
try { (() => {
function SelectorGroup({
  label,
  note,
  options = [],
  value,
  onChange
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "config-group"
  }, /*#__PURE__*/React.createElement("p", {
    className: "config-label",
    style: {
      margin: 0
    }
  }, /*#__PURE__*/React.createElement("span", null, label), note ? /*#__PURE__*/React.createElement("span", null, note) : null), /*#__PURE__*/React.createElement("div", {
    className: "option-row"
  }, options.map(o => {
    const opt = typeof o === 'string' ? {
      label: o
    } : o;
    return /*#__PURE__*/React.createElement("button", {
      key: opt.label,
      type: "button",
      className: opt.label === value ? 'option active' : 'option',
      disabled: opt.disabled,
      title: opt.disabled ? 'Not available for this configuration' : undefined,
      onClick: () => onChange && onChange(opt.label)
    }, opt.label);
  })));
}
Object.assign(__ds_scope, { SelectorGroup });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/SelectorGroup.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/SwatchGroup.jsx
try { (() => {
function SwatchGroup({
  label,
  note,
  swatches = [],
  value,
  onChange
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "config-group"
  }, label ? /*#__PURE__*/React.createElement("p", {
    className: "config-label",
    style: {
      margin: 0
    }
  }, /*#__PURE__*/React.createElement("span", null, label), note ? /*#__PURE__*/React.createElement("span", null, note) : null) : null, /*#__PURE__*/React.createElement("div", {
    className: "swatch-row"
  }, swatches.map(s => /*#__PURE__*/React.createElement("button", {
    key: s.name,
    type: "button",
    className: s.name === value ? 'swatch active' : 'swatch',
    disabled: s.disabled,
    onClick: () => onChange && onChange(s.name)
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      '--swatch': s.color
    }
  }), /*#__PURE__*/React.createElement("span", null, s.name)))));
}
Object.assign(__ds_scope, { SwatchGroup });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/SwatchGroup.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/TechnicalTable.jsx
try { (() => {
function TechnicalTable({
  rows = []
}) {
  return /*#__PURE__*/React.createElement("dl", {
    className: "technical-table"
  }, rows.map(r => /*#__PURE__*/React.createElement("div", {
    key: r.label
  }, /*#__PURE__*/React.createElement("dt", null, r.label), /*#__PURE__*/React.createElement("dd", null, r.value))));
}
Object.assign(__ds_scope, { TechnicalTable });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/TechnicalTable.jsx", error: String((e && e.message) || e) }); }

// components/catalogue/VariantCard.jsx
try { (() => {
function VariantCard({
  size,
  meta,
  sku,
  active = false,
  unavailable = false,
  onClick
}) {
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: active ? 'variant-card active' : 'variant-card',
    disabled: unavailable,
    style: unavailable ? {
      opacity: .28,
      cursor: 'not-allowed'
    } : null,
    onClick: onClick
  }, /*#__PURE__*/React.createElement("span", {
    className: "v-size",
    style: {
      display: 'block'
    }
  }, size), /*#__PURE__*/React.createElement("span", {
    className: "v-meta",
    style: {
      display: 'block'
    }
  }, meta, unavailable ? ' · not available' : ''), sku ? /*#__PURE__*/React.createElement("code", {
    className: "v-code"
  }, sku) : null);
}
Object.assign(__ds_scope, { VariantCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/catalogue/VariantCard.jsx", error: String((e && e.message) || e) }); }

// components/global/EditorialLink.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function EditorialLink({
  children,
  href = '#',
  variant,
  as: Tag = 'a',
  ...rest
}) {
  const cls = 'button' + (variant === 'outline' ? ' button-outline' : '') + (variant === 'light' ? ' button-light' : '');
  return /*#__PURE__*/React.createElement(Tag, _extends({
    className: cls,
    href: Tag === 'a' ? href : undefined
  }, rest), children);
}
Object.assign(__ds_scope, { EditorialLink });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/EditorialLink.jsx", error: String((e && e.message) || e) }); }

// components/global/Footer.jsx — moved to _ds_nav.js (navigation system, Phase 2)


// components/global/ImageFrame.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ImageFrame({
  src,
  alt = '',
  credit,
  aspectRatio,
  contain = false,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("figure", _extends({
    className: ('image ' + (contain ? 'product-image-contain ' : '') + className).trim(),
    style: {
      position: 'relative',
      margin: 0,
      aspectRatio,
      ...style
    }
  }, rest), src ? /*#__PURE__*/React.createElement("img", {
    src: src,
    alt: alt,
    loading: "lazy"
  }) : null, credit ? /*#__PURE__*/React.createElement("span", {
    className: "image-credit"
  }, credit) : null);
}
Object.assign(__ds_scope, { ImageFrame });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/ImageFrame.jsx", error: String((e && e.message) || e) }); }

// components/global/Kicker.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Kicker({
  children,
  muted = false,
  as: Tag = 'p',
  ...rest
}) {
  return /*#__PURE__*/React.createElement(Tag, _extends({
    className: muted ? 'kicker muted' : 'kicker'
  }, rest), children);
}
Object.assign(__ds_scope, { Kicker });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/Kicker.jsx", error: String((e && e.message) || e) }); }

// components/global/MetaRow.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function MetaRow({
  items = [],
  dark = false,
  className = 'eyebrow',
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: className,
    style: dark ? {
      borderTopColor: 'rgba(255,255,255,.28)',
      color: '#b9b4aa'
    } : null
  }, rest), items.map((it, i) => /*#__PURE__*/React.createElement("span", {
    key: i
  }, it)));
}
Object.assign(__ds_scope, { MetaRow });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/MetaRow.jsx", error: String((e && e.message) || e) }); }

// components/global/MobileMenu.jsx — moved to _ds_nav.js (navigation system, Phase 2)


// components/global/PrototypeNotice.jsx
try { (() => {
function PrototypeNotice({
  children = 'Prototype · design system'
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "prototype"
  }, children);
}
Object.assign(__ds_scope, { PrototypeNotice });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/PrototypeNotice.jsx", error: String((e && e.message) || e) }); }

// components/global/SectionHeading.jsx
try { (() => {
function SectionHeading({
  kicker,
  title,
  deck
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "compact-heading"
  }, /*#__PURE__*/React.createElement("div", null, kicker ? /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, kicker) : null, /*#__PURE__*/React.createElement("h2", null, title)), deck ? /*#__PURE__*/React.createElement("p", null, deck) : null);
}
Object.assign(__ds_scope, { SectionHeading });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/SectionHeading.jsx", error: String((e && e.message) || e) }); }

// components/global/Shell.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Shell({
  children,
  className = '',
  as: Tag = 'div',
  ...rest
}) {
  return /*#__PURE__*/React.createElement(Tag, _extends({
    className: ('shell ' + className).trim()
  }, rest), children);
}
Object.assign(__ds_scope, { Shell });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/Shell.jsx", error: String((e && e.message) || e) }); }

// components/global/Surface.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const TONES = {
  paper: 'var(--paper)',
  editorial: 'var(--paper2)',
  dark: 'var(--ink)',
  reference: '#d8d1c5'
};
function Surface({
  tone = 'paper',
  padded = true,
  rule = false,
  className = '',
  style,
  children,
  ...rest
}) {
  const s = {
    background: TONES[tone] || tone,
    color: tone === 'dark' ? 'var(--paper)' : 'var(--ink)',
    padding: padded ? 'clamp(80px,10vw,155px) 0' : undefined,
    borderTop: rule ? '1px solid var(--line)' : undefined,
    ...style
  };
  return /*#__PURE__*/React.createElement("section", _extends({
    className: className || undefined,
    style: s
  }, rest), children);
}
Object.assign(__ds_scope, { Surface });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/global/Surface.jsx", error: String((e && e.message) || e) }); }

// components/global/Wordmark.jsx — moved to _ds_nav.js (navigation system, Phase 2)


// components/global/Header.jsx — moved to _ds_nav.js (navigation system, Phase 2)


// ui_kits/website/CollectionsScreen.jsx
try { (() => {
const {
  FilterPill,
  SearchField,
  EmptySearchState,
  CollectionCard
} = window.AFOIDELIDesignSystem_696243;
const CA = '../../assets/';
const CATEGORIES = [{
  n: '01',
  type: 'Surfaces',
  title: 'Ceramic Surfaces',
  img: 'reference/florim-sensiterre.webp',
  alt: 'Warm ceramic architectural surface',
  facts: [['World', 'Surfaces'], ['Scale', 'Modular to large'], ['Use', 'Interior / Exterior']]
}, {
  n: '02',
  type: 'Surfaces',
  title: 'Architectural Slabs',
  img: 'products/grande-075.webp',
  alt: 'Marazzi Grande marble-effect architectural slabs',
  facts: [['World', 'Surfaces'], ['Scale', 'Large format'], ['Use', 'Wall / Floor / Worktop']]
}, {
  n: '03',
  type: 'Surfaces',
  title: 'Small-Format Ceramics',
  img: 'products/sensicolore-6991.webp',
  alt: 'Florim SensiColore small-format ceramic composition',
  facts: [['World', 'Surfaces'], ['Scale', 'Mosaic / Module'], ['Use', 'Wall / Floor']]
}, {
  n: '04',
  type: 'Surfaces',
  title: 'Timber Floors',
  img: 'products/secolare-cortina.webp',
  alt: 'Original Parquet Il Secolare oak floor',
  facts: [['World', 'Surfaces'], ['Scale', 'Plank / Parquet'], ['Use', 'Interior floor']]
}, {
  n: '05',
  type: 'Bath',
  title: 'Bath Ceramics',
  img: 'products/teseo-02.webp',
  alt: 'Ceramica Cielo Teseo washbasin and furniture',
  facts: [['World', 'Bath'], ['Objects', 'Basins / Sanitaryware'], ['Lens', 'Form / Colour']]
}, {
  n: '06',
  type: 'Bath',
  title: 'Water Architecture',
  img: 'products/ffqt-amb1.webp',
  alt: 'QuadroDesign FFQT stainless steel mixer detail',
  facts: [['World', 'Bath'], ['Objects', 'Faucets / Mixers'], ['Lens', 'Finish / Control']]
}, {
  n: '07',
  type: 'Bath',
  title: 'Shower Enclosures',
  img: 'bath-wide.webp',
  alt: 'Minimal glass shower enclosure',
  facts: [['World', 'Bath'], ['Objects', 'Panels / Partitions'], ['Lens', 'Transparency / Space']]
}, {
  n: '08',
  type: 'Bath',
  title: 'Bath Furniture',
  img: 'products/lineadacqua-01.webp',
  alt: 'Antonio Lupi Lineadacqua bathroom furniture',
  facts: [['World', 'Bath'], ['Objects', 'Vanities / Storage'], ['Lens', 'Module / Material']]
}, {
  n: '09',
  type: 'Bath',
  title: 'Mirrors & Light',
  img: 'products/collage-01.webp',
  alt: 'Antonio Lupi Collage layered mirrors',
  facts: [['World', 'Bath'], ['Objects', 'Mirrors / Lighting'], ['Lens', 'Reflection / Glow']]
}, {
  n: '10',
  type: 'Bath',
  title: 'Bath Complements',
  img: 'products/onyo-natural.webp',
  alt: 'Decor Walther ONYO wooden soap dispenser',
  contain: true,
  facts: [['World', 'Bath'], ['Objects', 'Accessories / Rails'], ['Lens', 'Finish / Detail']]
}, {
  n: '11',
  type: 'Bath',
  title: 'Wellness & Water',
  img: 'products/cabanon-hero.webp',
  alt: 'Effe Cabanon outdoor sauna',
  facts: [['World', 'Bath'], ['Objects', 'Spa / Immersion'], ['Lens', 'Ritual / Sensation']]
}, {
  n: '12',
  type: 'Kitchens',
  title: 'Kitchen Systems',
  img: 'products/poetica-02.webp',
  alt: 'Scavolini Poetica architectural kitchen system',
  facts: [['World', 'Kitchens'], ['Objects', 'Cabinetry / Worktops'], ['Lens', 'Plan / Integration']]
}, {
  n: '13',
  type: 'Exterior',
  title: 'Solar Screens',
  img: 'products/tally-04.webp',
  alt: 'Mutina Tally terracotta architectural screen',
  facts: [['World', 'Exterior'], ['Objects', 'Sunbreaks / Screens'], ['Lens', 'Shade / Rhythm']]
}];
const FEATURED = [{
  meta: 'Florim · Tiles',
  n: '01',
  title: 'SensiTerre',
  img: 'reference/florim-sensiterre.webp',
  p: 'Core porcelain, glazed wall products, mesh compositions and special pieces in one finite SKU system.',
  dl: [['Colours', '06'], ['Depth', 'Surface → size → SKU']]
}, {
  meta: 'Zucchetti · Water architecture',
  n: '02',
  title: 'Pan S / ZPA551',
  object: true,
  p: 'One model with finish-specific SKU and media states, shared technical information and connected downloads.',
  dl: [['Finishes', '12'], ['Depth', 'Model → finish SKU']]
}, {
  meta: 'Ceramica Cielo · Bath ceramics',
  n: '03',
  title: 'I Catini',
  img: 'reference/cielo-bath.webp',
  p: 'The full family first, followed by model-specific basin, countertop or shelf and metal-frame states.',
  dl: [['Washbasins', '09'], ['Depth', 'Model → components']]
}, {
  meta: 'Tubes · Elements',
  n: '04',
  title: 'SOHO',
  img: 'bath-wide.webp',
  p: 'A concise guided specification for operation, orientation, column layout, finish direction and technical resources.',
  dl: [['Modes', 'Hydraulic / Electric'], ['Depth', 'Guided rules']]
}];
const FILTERS = [['All', 13], ['Surfaces', 4], ['Bath', 7], ['Kitchens', 1], ['Exterior', 1]];
function CollectionsScreen({
  go
}) {
  const [filter, setFilter] = React.useState('All');
  const [q, setQ] = React.useState('');
  const visible = CATEGORIES.filter(c => (filter === 'All' || c.type === filter) && (!q || (c.title + ' ' + c.alt).toLowerCase().includes(q.toLowerCase())));
  return /*#__PURE__*/React.createElement("main", null, /*#__PURE__*/React.createElement("section", {
    className: "page-hero library-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell page-hero-grid"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "13 product categories"), /*#__PURE__*/React.createElement("h1", null, "Products &", /*#__PURE__*/React.createElement("br", null), "Categories"), /*#__PURE__*/React.createElement("p", null, "Browse directly by product type, then compare the selected collections, brands, dimensions, finishes and materials inside each category."))), /*#__PURE__*/React.createElement("section", {
    className: "shell library-toolbar",
    "aria-label": "Collection filters"
  }, /*#__PURE__*/React.createElement("div", {
    className: "filters"
  }, FILTERS.map(([label, count]) => /*#__PURE__*/React.createElement(FilterPill, {
    key: label,
    label: label,
    count: count,
    active: filter === label,
    onClick: () => setFilter(label)
  }))), /*#__PURE__*/React.createElement(SearchField, {
    value: q,
    onChange: setQ
  }), /*#__PURE__*/React.createElement("p", {
    className: "library-count"
  }, /*#__PURE__*/React.createElement("span", null, visible.length), " categories shown")), /*#__PURE__*/React.createElement("section", {
    className: "shell catalogue-featured",
    "aria-labelledby": "featured-collections-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "catalogue-featured-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Featured collection systems"), /*#__PURE__*/React.createElement("h2", {
    id: "featured-collections-title"
  }, "Four collections, resolved in depth.")), /*#__PURE__*/React.createElement("p", null, "Enter a collection through the same editorial library, then move through only the product, model and configuration choices that its supplier data supports.")), /*#__PURE__*/React.createElement("div", {
    className: "catalogue-featured-grid"
  }, FEATURED.map(f => /*#__PURE__*/React.createElement("a", {
    key: f.n,
    className: "catalogue-featured-card",
    href: "#",
    onClick: e => e.preventDefault()
  }, f.object ? /*#__PURE__*/React.createElement("figure", {
    className: "catalogue-object"
  }, /*#__PURE__*/React.createElement("div", {
    className: "faucet-card",
    role: "img",
    "aria-label": "Zucchetti ZPA551 product study"
  }, /*#__PURE__*/React.createElement("i", null), /*#__PURE__*/React.createElement("i", null), /*#__PURE__*/React.createElement("i", null))) : /*#__PURE__*/React.createElement("figure", null, /*#__PURE__*/React.createElement("img", {
    src: CA + f.img,
    alt: f.title + ' setting',
    loading: "lazy"
  })), /*#__PURE__*/React.createElement("div", {
    className: "catalogue-featured-meta"
  }, /*#__PURE__*/React.createElement("span", null, f.meta), /*#__PURE__*/React.createElement("span", null, f.n)), /*#__PURE__*/React.createElement("h3", null, f.title), /*#__PURE__*/React.createElement("p", null, f.p), /*#__PURE__*/React.createElement("dl", null, f.dl.map(([dt, dd]) => /*#__PURE__*/React.createElement("div", {
    key: dt
  }, /*#__PURE__*/React.createElement("dt", null, dt), /*#__PURE__*/React.createElement("dd", null, dd)))))))), /*#__PURE__*/React.createElement("section", {
    className: "shell"
  }, visible.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      paddingBottom: 130
    }
  }, /*#__PURE__*/React.createElement(EmptySearchState, {
    query: q,
    onReset: () => setQ('')
  })) : /*#__PURE__*/React.createElement("div", {
    className: "collection-grid collection-grid-expanded"
  }, visible.map(c => /*#__PURE__*/React.createElement(CollectionCard, {
    key: c.n,
    number: c.n,
    title: c.title,
    image: CA + c.img,
    alt: c.alt,
    contain: c.contain,
    facts: c.facts.map(([label, value]) => ({
      label,
      value
    })),
    onClick: e => e.preventDefault()
  })))), /*#__PURE__*/React.createElement("section", {
    className: "library-cta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "A project is more specific than a category"), /*#__PURE__*/React.createElement("h2", null, "Bring us a plan, a fragment or a question."), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", null, "We can build a focused material edit, coordinate samples and align surfaces, fittings and systems across the project."), /*#__PURE__*/React.createElement("a", {
    className: "button",
    href: "#",
    onClick: e => {
      e.preventDefault();
      go('Contact');
    }
  }, "Begin a specification")))));
}
Object.assign(window, {
  CollectionsScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/website/CollectionsScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/website/ContactScreen.jsx
try { (() => {
function ContactScreen({
  go
}) {
  const [choice, setChoice] = React.useState('Project consultation');
  const [sent, setSent] = React.useState(false);
  const choices = [['01', 'Project consultation', 'Project consultation', 'A complete residence, hospitality space, bath or kitchen—from early palette to specification.'], ['02', 'Samples and product enquiry', 'Samples & product', 'A collection, finish, dimension, price direction or technical detail you want to confirm.'], ['03', 'Showroom appointment', 'Showroom appointment', 'A focused visit to Peristeri or Kolonaki for comparison, selection and advice.']];
  return /*#__PURE__*/React.createElement("main", null, /*#__PURE__*/React.createElement("section", {
    className: "contact-intro"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Start with the need"), /*#__PURE__*/React.createElement("h1", null, "What can we help you resolve?"), /*#__PURE__*/React.createElement("p", null, "Choose the closest route. We will take the conversation from there."))), /*#__PURE__*/React.createElement("section", {
    className: "contact-chooser"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell contact-choice-grid"
  }, choices.map(([n, value, title, p]) => /*#__PURE__*/React.createElement("button", {
    key: n,
    type: "button",
    className: choice === value ? 'active' : undefined,
    onClick: () => setChoice(value)
  }, /*#__PURE__*/React.createElement("span", null, n), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", null, title), /*#__PURE__*/React.createElement("p", null, p)), /*#__PURE__*/React.createElement("b", null, "Choose \u2198"))))), /*#__PURE__*/React.createElement("section", {
    className: "contact-studio"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell contact-studio-grid"
  }, /*#__PURE__*/React.createElement("aside", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Your project note"), /*#__PURE__*/React.createElement("h2", null, "A good first message is simple."), /*#__PURE__*/React.createElement("p", null, "Tell us the space, approximate stage and the product or atmosphere you are considering. Plans, references and a preferred showroom can follow in the conversation."), /*#__PURE__*/React.createElement("div", {
    className: "contact-location-list"
  }, /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: e => {
      e.preventDefault();
      go('Showrooms');
    }
  }, /*#__PURE__*/React.createElement("span", null, "Peristeri"), /*#__PURE__*/React.createElement("b", null, "Showroom 01 \u2197")), /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: e => {
      e.preventDefault();
      go('Showrooms');
    }
  }, /*#__PURE__*/React.createElement("span", null, "Kolonaki"), /*#__PURE__*/React.createElement("b", null, "Showroom 02 \u2197")))), /*#__PURE__*/React.createElement("form", {
    className: "form contact-form",
    onSubmit: e => {
      e.preventDefault();
      setSent(true);
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "field-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "name"
  }, "Name"), /*#__PURE__*/React.createElement("input", {
    id: "name",
    name: "name",
    autoComplete: "name",
    required: true
  })), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "email"
  }, "Email"), /*#__PURE__*/React.createElement("input", {
    id: "email",
    name: "email",
    type: "email",
    autoComplete: "email",
    required: true
  }))), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "type"
  }, "What do you need?"), /*#__PURE__*/React.createElement("select", {
    id: "type",
    name: "type",
    value: choice,
    onChange: e => setChoice(e.target.value)
  }, /*#__PURE__*/React.createElement("option", null, "Project consultation"), /*#__PURE__*/React.createElement("option", null, "Samples and product enquiry"), /*#__PURE__*/React.createElement("option", null, "Showroom appointment"), /*#__PURE__*/React.createElement("option", null, "Kitchen consultation"), /*#__PURE__*/React.createElement("option", null, "Other"))), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "location"
  }, "Preferred showroom"), /*#__PURE__*/React.createElement("select", {
    id: "location",
    name: "location",
    defaultValue: "No preference yet"
  }, /*#__PURE__*/React.createElement("option", null, "No preference yet"), /*#__PURE__*/React.createElement("option", null, "Peristeri"), /*#__PURE__*/React.createElement("option", null, "Kolonaki"))), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "message"
  }, "A few useful details"), /*#__PURE__*/React.createElement("textarea", {
    id: "message",
    name: "message",
    placeholder: "Space, project stage, product category, timing\u2026"
  })), /*#__PURE__*/React.createElement("div", {
    className: "contact-submit-row"
  }, /*#__PURE__*/React.createElement("button", {
    className: "submit"
  }, "Prepare enquiry"), /*#__PURE__*/React.createElement("p", {
    className: "status muted",
    "aria-live": "polite"
  }, sent ? 'Enquiry prepared · prototype form, no data is transmitted.' : 'Prototype form · no data is transmitted.'))))));
}
Object.assign(window, {
  ContactScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/website/ContactScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/website/HomeScreen.jsx
try { (() => {
const A = '../../assets/';
const CATS = [['ceramic-surfaces', 'Ceramic Surfaces', 'Tile · porcelain · interior / exterior'], ['architectural-slabs', 'Architectural Slabs', 'Large format · worktops · façades'], ['small-format', 'Small Format', 'Mosaic · colour · crafted modules'], ['timber-floors', 'Timber Floors', 'Parquet · plank · natural finishes'], ['bath-ceramics', 'Bath Ceramics', 'Basins · sanitaryware · baths'], ['water-architecture', 'Water Architecture', 'Faucets · mixers · shower systems'], ['shower-enclosures', 'Shower Enclosures', 'Glass · panels · spatial partitions'], ['bath-furniture', 'Bath Furniture', 'Vanities · storage · modular systems'], ['mirrors-light', 'Mirrors & Light', 'Reflection · integrated light · atmosphere'], ['bath-complements', 'Bath Complements', 'Accessories · rails · finishing objects'], ['wellness-water', 'Wellness & Water', 'Spa systems · immersion · ritual'], ['kitchen-systems', 'Kitchen Systems', 'Cabinetry · worktops · living systems'], ['solar-screens', 'Solar Screens', 'Sunbreaks · celosias · exterior rhythm']];
function HomeScreen({
  go
}) {
  const nav = label => e => {
    e.preventDefault();
    go(label);
  };
  return /*#__PURE__*/React.createElement("main", null, /*#__PURE__*/React.createElement("section", {
    className: "home-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell home-hero-grid"
  }, /*#__PURE__*/React.createElement("div", {
    className: "home-hero-copy"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "AFOI DELI \xB7 Athens"), /*#__PURE__*/React.createElement("h1", null, "Products for complete interiors."), /*#__PURE__*/React.createElement("p", {
    className: "home-hero-deck"
  }, "Architectural surfaces, bathrooms, kitchens and material systems\u2014selected with the technical depth to move from first sample to final detail."), /*#__PURE__*/React.createElement("div", {
    className: "home-hero-actions"
  }, /*#__PURE__*/React.createElement("a", {
    className: "button",
    href: "#",
    onClick: nav('Collections')
  }, "Browse products"), /*#__PURE__*/React.createElement("a", {
    className: "button button-outline",
    href: "#",
    onClick: nav('Collections')
  }, "Explore categories"))), /*#__PURE__*/React.createElement("a", {
    className: "image home-hero-image",
    href: "#",
    onClick: nav('Collections')
  }, /*#__PURE__*/React.createElement("img", {
    src: A + 'products/sensiterre-02.webp',
    alt: "SensiTerre architectural porcelain in a warm interior"
  }), /*#__PURE__*/React.createElement("span", {
    className: "image-credit"
  }, "Florim \xB7 SensiTerre")), /*#__PURE__*/React.createElement("nav", {
    className: "home-family-index",
    "aria-label": "Product families"
  }, [['01', 'Surfaces', '04 categories'], ['02', 'Bath', '07 categories'], ['03', 'Kitchens', '01 category'], ['04', 'Exterior', '01 category']].map(([n, b, em]) => /*#__PURE__*/React.createElement("a", {
    key: b,
    href: "#",
    onClick: nav('Collections')
  }, /*#__PURE__*/React.createElement("span", null, n), /*#__PURE__*/React.createElement("b", null, b), /*#__PURE__*/React.createElement("em", null, em)))))), /*#__PURE__*/React.createElement("section", {
    className: "home-categories rule"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell"
  }, /*#__PURE__*/React.createElement("div", {
    className: "compact-heading"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Products & categories"), /*#__PURE__*/React.createElement("h2", null, "Start with what you need.")), /*#__PURE__*/React.createElement("p", null, "Thirteen direct routes into the collection library. Compare maker, material, finish and dimensions without an extra layer of navigation.")), /*#__PURE__*/React.createElement("div", {
    className: "category-compact-grid"
  }, CATS.map(([slug, name, deck], i) => /*#__PURE__*/React.createElement("a", {
    key: slug,
    href: "#",
    onClick: nav('Collections')
  }, /*#__PURE__*/React.createElement("span", null, String(i + 1).padStart(2, '0')), /*#__PURE__*/React.createElement("h3", null, name), /*#__PURE__*/React.createElement("p", null, deck), /*#__PURE__*/React.createElement("b", null, "\u2197"))), /*#__PURE__*/React.createElement("a", {
    className: "category-all",
    href: "#",
    onClick: nav('Collections')
  }, /*#__PURE__*/React.createElement("span", null, "All"), /*#__PURE__*/React.createElement("h3", null, "Product Index"), /*#__PURE__*/React.createElement("p", null, "Every currently published collection"), /*#__PURE__*/React.createElement("b", null, "\u2197"))))), /*#__PURE__*/React.createElement("section", {
    className: "company-band"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell company-band-grid"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Our company"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", null, "An Athens material house, built around the whole interior."), /*#__PURE__*/React.createElement("p", null, "AFOI DELI works with architects, designers and private clients across surfaces, bathroom systems and kitchens. The role is both editorial and practical: build the palette, test the sample, resolve the junction and coordinate the order."), /*#__PURE__*/React.createElement("a", {
    className: "button button-light",
    href: "#",
    onClick: nav('Brands')
  }, "Meet our partners")), /*#__PURE__*/React.createElement("dl", null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, "02"), /*#__PURE__*/React.createElement("dd", null, "Athens showrooms")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, "13"), /*#__PURE__*/React.createElement("dd", null, "Product categories")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, "01"), /*#__PURE__*/React.createElement("dd", null, "Coordinated material language"))))), /*#__PURE__*/React.createElement("section", {
    className: "home-services rule"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell"
  }, /*#__PURE__*/React.createElement("div", {
    className: "compact-heading"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "What we do"), /*#__PURE__*/React.createElement("h2", null, "From search to specification.")), /*#__PURE__*/React.createElement("p", null, "Focused support for residential, hospitality and professional interiors.")), /*#__PURE__*/React.createElement("div", {
    className: "service-compact-grid"
  }, [['01', 'Material edit', 'A concise selection by use, atmosphere, budget and technical requirement.'], ['02', 'Samples & comparison', 'Colour, scale, finish and junctions reviewed together under real light.'], ['03', 'Specification support', 'Dimensions, product codes, finishes and compatible elements gathered clearly.'], ['04', 'Project coordination', 'Ordering and delivery developed with the architect, installer and wider team.']].map(([n, h, p]) => /*#__PURE__*/React.createElement("article", {
    key: n
  }, /*#__PURE__*/React.createElement("span", null, n), /*#__PURE__*/React.createElement("h3", null, h), /*#__PURE__*/React.createElement("p", null, p)))))), /*#__PURE__*/React.createElement("section", {
    className: "home-showrooms rule"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell"
  }, /*#__PURE__*/React.createElement("div", {
    className: "compact-heading"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Two Athens destinations"), /*#__PURE__*/React.createElement("h2", null, "See the material at full scale.")), /*#__PURE__*/React.createElement("p", null, "Both showrooms offer consultation, samples and a direct route into the complete product library.")), /*#__PURE__*/React.createElement("div", {
    className: "home-showroom-grid"
  }, /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: nav('Showrooms')
  }, /*#__PURE__*/React.createElement("div", {
    className: "image"
  }, /*#__PURE__*/React.createElement("img", {
    src: A + 'showroom-peristeri.webp',
    alt: "Peristeri AFOI DELI showroom",
    loading: "lazy"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, "Showroom 01"), /*#__PURE__*/React.createElement("h3", null, "Peristeri"), /*#__PURE__*/React.createElement("b", null, "Plan a visit \u2197"))), /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: nav('Showrooms')
  }, /*#__PURE__*/React.createElement("div", {
    className: "image"
  }, /*#__PURE__*/React.createElement("img", {
    src: A + 'showroom-kolonaki.webp',
    alt: "Kolonaki AFOI DELI showroom",
    loading: "lazy"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, "Showroom 02"), /*#__PURE__*/React.createElement("h3", null, "Kolonaki"), /*#__PURE__*/React.createElement("b", null, "Plan a visit \u2197")))))), /*#__PURE__*/React.createElement("section", {
    className: "home-journal rule"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell"
  }, /*#__PURE__*/React.createElement("div", {
    className: "compact-heading"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Moodboards & journal"), /*#__PURE__*/React.createElement("h2", null, "Material ideas, kept useful.")), /*#__PURE__*/React.createElement("p", null, "Colour studies, technical notes and applications worth bringing into the next project conversation.")), /*#__PURE__*/React.createElement("div", {
    className: "home-journal-grid"
  }, /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: nav('Moodboards')
  }, /*#__PURE__*/React.createElement("div", {
    className: "image"
  }, /*#__PURE__*/React.createElement("img", {
    src: A + 'moodboards/tonal-earth.png',
    alt: "Warm earth architectural material moodboard",
    loading: "lazy"
  })), /*#__PURE__*/React.createElement("span", null, "Palette 01"), /*#__PURE__*/React.createElement("h3", null, "Tonal Earth")), /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: nav('Moodboards')
  }, /*#__PURE__*/React.createElement("div", {
    className: "image"
  }, /*#__PURE__*/React.createElement("img", {
    src: A + 'moodboards/chromatic-grid.png',
    alt: "Chromatic small-format ceramic moodboard",
    loading: "lazy"
  })), /*#__PURE__*/React.createElement("span", null, "Technology"), /*#__PURE__*/React.createElement("h3", null, "Beyond the slab")), /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: nav('Moodboards')
  }, /*#__PURE__*/React.createElement("div", {
    className: "image"
  }, /*#__PURE__*/React.createElement("img", {
    src: A + 'moodboards/water-monolith.png',
    alt: "Bath and water architecture moodboard",
    loading: "lazy"
  })), /*#__PURE__*/React.createElement("span", null, "Technique"), /*#__PURE__*/React.createElement("h3", null, "Depth, light, filter"))), /*#__PURE__*/React.createElement("a", {
    className: "button home-journal-button",
    href: "#",
    onClick: nav('Moodboards')
  }, "Open moodboards & journal"))));
}
Object.assign(window, {
  HomeScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/website/HomeScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/website/ShowroomsScreen.jsx
try { (() => {
const SA = '../../assets/';
function ShowroomsScreen({
  go
}) {
  const contact = e => {
    e.preventDefault();
    go('Contact');
  };
  return /*#__PURE__*/React.createElement("main", null, /*#__PURE__*/React.createElement("section", {
    className: "page-hero showroom-page-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell page-hero-grid"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Two Athens destinations"), /*#__PURE__*/React.createElement("h1", null, "Showrooms"), /*#__PURE__*/React.createElement("p", null, "Two distinct settings with equal access to the AFOI DELI product library, material expertise and project conversation."))), /*#__PURE__*/React.createElement("section", {
    className: "shell showroom-grid showroom-grid-equal"
  }, /*#__PURE__*/React.createElement("article", null, /*#__PURE__*/React.createElement("div", {
    className: "image"
  }, /*#__PURE__*/React.createElement("img", {
    src: SA + 'showroom-peristeri.webp',
    alt: "Peristeri showroom material library"
  })), /*#__PURE__*/React.createElement("div", {
    className: "showroom-card-meta"
  }, /*#__PURE__*/React.createElement("span", null, "Showroom 01"), /*#__PURE__*/React.createElement("span", null, "Peristeri \xB7 Athens")), /*#__PURE__*/React.createElement("h2", null, "Peristeri"), /*#__PURE__*/React.createElement("p", null, "A broad, working material library for comparing large-format surfaces, ceramic collections, timber, bath systems and project combinations at scale."), /*#__PURE__*/React.createElement("a", {
    className: "button",
    href: "#",
    onClick: contact
  }, "Plan a Peristeri visit")), /*#__PURE__*/React.createElement("article", null, /*#__PURE__*/React.createElement("div", {
    className: "image"
  }, /*#__PURE__*/React.createElement("img", {
    src: SA + 'showroom-kolonaki.webp',
    alt: "Kolonaki showroom ceramic and material displays"
  })), /*#__PURE__*/React.createElement("div", {
    className: "showroom-card-meta"
  }, /*#__PURE__*/React.createElement("span", null, "Showroom 02"), /*#__PURE__*/React.createElement("span", null, "Kolonaki \xB7 Athens")), /*#__PURE__*/React.createElement("h2", null, "Kolonaki"), /*#__PURE__*/React.createElement("p", null, "A central design destination for architects, designers and private clients to build palettes, review samples and develop an edited specification."), /*#__PURE__*/React.createElement("a", {
    className: "button",
    href: "#",
    onClick: contact
  }, "Plan a Kolonaki visit"))), /*#__PURE__*/React.createElement("section", {
    className: "showroom-shared rule"
  }, /*#__PURE__*/React.createElement("div", {
    className: "shell"
  }, /*#__PURE__*/React.createElement("div", {
    className: "compact-heading"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "At either showroom"), /*#__PURE__*/React.createElement("h2", null, "The same project depth.")), /*#__PURE__*/React.createElement("p", null, "Choose the location that works for you; the conversation remains complete.")), /*#__PURE__*/React.createElement("div", {
    className: "service-compact-grid"
  }, [['01', 'Compare', 'Put scale, colour, finish and texture side by side in consistent light.'], ['02', 'Specify', 'Review dimensions, applications, technical constraints and compatible pieces.'], ['03', 'Coordinate', 'Connect surfaces, bath objects and kitchens into one material language.'], ['04', 'Take forward', 'Leave with a focused shortlist, samples and a clear next project step.']].map(([n, h, p]) => /*#__PURE__*/React.createElement("article", {
    key: n
  }, /*#__PURE__*/React.createElement("span", null, n), /*#__PURE__*/React.createElement("h3", null, h), /*#__PURE__*/React.createElement("p", null, p)))))));
}
Object.assign(window, {
  ShowroomsScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/website/ShowroomsScreen.jsx", error: String((e && e.message) || e) }); }

__ds_ns.CollectionCard = __ds_scope.CollectionCard;

__ds_ns.ConfigReadout = __ds_scope.ConfigReadout;

__ds_ns.DownloadsGrid = __ds_scope.DownloadsGrid;

__ds_ns.EditorialGallery = __ds_scope.EditorialGallery;

__ds_ns.EmptySearchState = __ds_scope.EmptySearchState;

__ds_ns.FactRail = __ds_scope.FactRail;

__ds_ns.FilterPill = __ds_scope.FilterPill;

__ds_ns.ProductCard = __ds_scope.ProductCard;

__ds_ns.RelatedRoute = __ds_scope.RelatedRoute;

__ds_ns.SearchField = __ds_scope.SearchField;

__ds_ns.SelectorGroup = __ds_scope.SelectorGroup;

__ds_ns.SwatchGroup = __ds_scope.SwatchGroup;

__ds_ns.TechnicalTable = __ds_scope.TechnicalTable;

__ds_ns.VariantCard = __ds_scope.VariantCard;

__ds_ns.EditorialLink = __ds_scope.EditorialLink;



__ds_ns.ImageFrame = __ds_scope.ImageFrame;

__ds_ns.Kicker = __ds_scope.Kicker;

__ds_ns.MetaRow = __ds_scope.MetaRow;


__ds_ns.PrototypeNotice = __ds_scope.PrototypeNotice;

__ds_ns.SectionHeading = __ds_scope.SectionHeading;

__ds_ns.Shell = __ds_scope.Shell;

__ds_ns.Surface = __ds_scope.Surface;


})();
