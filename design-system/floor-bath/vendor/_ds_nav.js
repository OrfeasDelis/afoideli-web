/* AFOI DELI design system — navigation system extension (Phase 2). Loads after _ds_bundle.js and registers into the same namespace.
   New: MenuPanel, Breadcrumb, PageToolbar, Tabs, Stepper, SectionNav, RelatedRail, Gallery (EditorialGallery + controls).
   Replaced: Wordmark (mark image|text), Header (Search + · Menu +), Footer (compact sitemap). Retired: MobileMenu (removed from the namespace). */
(function () {
  const boot = () => { if (typeof React === 'undefined' || !window.AFOIDELIDesignSystem_696243) return false; const NS = window.AFOIDELIDesignSystem_696243; if (NS.MenuPanel) return true;
  const h = React.createElement, { useState, useEffect, useRef, useMemo } = React;
  const C = () => window.AFOI_CATALOG, R = () => window.AFOI_ROUTES || {};
  const pad = (n) => String(n).padStart(2, '0');
  const enc = (s) => encodeURI(s);
  const Plus = () => h('i', { className: 'xplus', 'aria-hidden': 'true' }, '+');
  const useMedia = (q) => { const [m, set] = useState(() => window.matchMedia(q).matches); useEffect(() => { const mq = window.matchMedia(q); const fn = () => set(mq.matches); mq.addEventListener('change', fn); return () => mq.removeEventListener('change', fn); }, [q]); return m; };
  const scrollToEl = (el, extra) => { if (!el) return; const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; const head = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 74; window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - head - (extra || 16), behavior: reduce ? 'auto' : 'smooth' }); };

  // ---- Wordmark
  function Wordmark({ href, mark = 'text', light = false, onClick }) {
    const home = href || R().Home || '#';
    return h('a', { className: 'logo' + (light ? ' logo--light' : ''), href: enc(home), onClick, 'aria-label': 'AFOI DELI · Floor + Bath · home' },
      mark === 'image' ? h('img', { src: light ? 'assets/logo-white.png' : 'assets/logo-black.png', alt: 'AFOI DELI · Floor + Bath' }) : ['AFOI DELI', h('small', { key: 's' }, 'Floor + Bath')]);
  }

  // ---- shared search picks field
  function SearchPicks({ value, onChange, onSubmit, onEscape, autoFocus, light, id, placeholder, inputRef }) {
    const picks = useMemo(() => (window.AFOI_SEARCH && value.trim().length > 1 ? window.AFOI_SEARCH.picks(value) : []), [value]);
    return h('div', { className: 'header-search-field' + (light ? ' is-light' : '') },
      h('label', { htmlFor: id, className: 'sr-only' }, 'Search products, collections and brands'),
      h('input', { id, ref: inputRef, type: 'search', autoComplete: 'off', autoFocus, placeholder: placeholder || 'Product, collection or brand', value, 'aria-expanded': picks.length > 0, 'aria-controls': id + '-picks', onChange: (e) => onChange(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit(value); } if (e.key === 'Escape') { e.preventDefault(); onEscape(); } } }),
      picks.length ? h('div', { className: 'header-picks', id: id + '-picks', role: 'listbox' }, picks.map((p) => h('a', { key: p.type + p.href, href: p.href, role: 'option' }, h('span', null, p.label), h('small', null, p.type + (p.meta ? ' · ' + p.meta : ''))))) : null);
  }

  // ---- Header
  function Header({ variant = 'sticky', mark = 'image', light, active, search = true, menuOpen = false, onMenuToggle, panelId = 'menu-panel', homeHref }) {
    const over = variant === 'over-image'; const isLight = light != null ? light : over;
    const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const btn = useRef(null); const input = useRef(null);
    const close = () => { setOpen(false); setQ(''); setTimeout(() => btn.current && btn.current.focus(), 0); };
    const submit = (v) => { const rt = C() ? C().route.search({ q: v.trim() }) : enc(R().Search || 'Search.dc.html') + '#q=' + encodeURIComponent(v.trim()); window.location.href = rt; };
    useEffect(() => { if (open && input.current) input.current.focus(); }, [open]);
    return h('header', { className: 'header' + (over ? ' header--over' : '') + (isLight ? ' header--light' : ''), 'data-active': active || '' },
      h('div', { className: 'shell header-in' },
        h(Wordmark, { href: homeHref, mark, light: isLight }),
        h('div', { className: 'header-cluster' },
          open ? h(SearchPicks, { id: 'header-search', value: q, onChange: setQ, onSubmit: submit, onEscape: close, light: isLight, inputRef: input }) : null,
          search ? h('button', { ref: btn, type: 'button', className: 'hbtn', 'aria-expanded': open, 'aria-controls': 'header-search', onClick: () => (open ? close() : setOpen(true)) }, open ? 'Close ' : 'Search ', h(Plus)) : null,
          h('button', { type: 'button', className: 'hbtn', id: 'menu-toggle', 'aria-expanded': !!menuOpen, 'aria-controls': panelId, onClick: onMenuToggle }, menuOpen ? 'Close ' : 'Menu ', h(Plus)))));
  }

  // ---- MenuPanel
  function MenuPanel({ open = false, onClose, returnFocusTo = 'menu-toggle', current, id = 'menu-panel' }) {
    const cat = C(); const mobile = useMedia('(max-width: 1050px)'); const ref = useRef(null); const wasOpen = useRef(false); const [cols, setCols] = useState({}); const [q, setQ] = useState(''); const [shown, setShown] = useState(false);
    useEffect(() => {
      if (!open) { document.body.classList.remove('panel-open'); setShown(false); if (wasOpen.current) { wasOpen.current = false; const b = document.getElementById(returnFocusTo); if (b) setTimeout(() => b.focus(), 0); } return; }
      wasOpen.current = true;
      document.body.classList.add('panel-open'); const t = setTimeout(() => setShown(true), 10);
      const first = ref.current && ref.current.querySelector('a,button,input'); if (first) setTimeout(() => first.focus(), 60);
      const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose && onClose(); } if (e.key === 'Tab' && ref.current) { const f = [...ref.current.querySelectorAll('a[href],button:not([disabled]),input,summary')].filter((el) => el.offsetParent !== null); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } };
      document.addEventListener('keydown', key); return () => { clearTimeout(t); document.removeEventListener('keydown', key); document.body.classList.remove('panel-open'); };
    }, [open]);
    if (!open || !cat) return null;
    const cur = current || {}; const tree = cat.menuTree ? cat.menuTree() : [];
    const links = window.AFOI_NAV_LINKS || [], rooms = window.AFOI_SHOWROOMS || [], social = window.AFOI_SOCIAL || [];
    const l2Count = tree.reduce((t, c) => t + c.items.length, 0);
    const submit = (v) => { window.location.href = cat.route.search({ q: v.trim() }); };
    return h(React.Fragment, null,
      h('div', { className: 'panel-scrim', onClick: onClose }),
      h('div', { ref, id, className: 'menu-panel' + (shown ? ' open' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Products menu' },
        h('div', { className: 'menu-panel-in' },
          h('div', { className: 'menu-search' }, h(SearchPicks, { id: 'panel-search', value: q, onChange: setQ, onSubmit: submit, onEscape: () => setQ(''), placeholder: 'Search the library' })),
          h('div', { className: 'menu-top' }, h('a', { className: 'editorial-link', href: cat.route.productArchive() }, 'All products ↗'), h('span', { className: 'kicker' }, pad(l2Count) + ' categories'), h('button', { type: 'button', className: 'hbtn', onClick: onClose }, 'Close ', h(Plus))),
          h('div', { className: 'menu-cols' },
            tree.map((col) => {
              const isOpen = mobile ? !!cols[col.slug] : true;
              return h('details', { key: col.slug, className: 'menu-col' + (cur.l1 === col.slug ? ' is-current' : ''), open: isOpen },
                h('summary', { onClick: (e) => { e.preventDefault(); if (mobile) setCols((s) => ({ ...s, [col.slug]: !s[col.slug] })); else { const a = e.target.closest && e.target.closest('a'); if (a) window.location.href = a.href; } }, 'aria-expanded': isOpen },
                  h('a', { href: col.href, 'aria-current': cur.l1 === col.slug ? 'true' : undefined }, col.name), h(Plus)),
                mobile ? h('div', { className: 'menu-row' }, h('a', { href: col.href }, h('span', null, 'Open ' + col.name + ' ↗'))) : null,
                col.items.map((it) => h('div', { key: it.slug, className: 'menu-row' + (cur.l2 === it.slug ? ' is-current' : '') },
                  h('a', { href: it.href, 'aria-current': cur.l2 === it.slug ? 'page' : undefined }, h('span', null, it.name), h('small', null, it.editorial ? 'Editorial' : pad(it.count))),
                  it.sub.length ? h('div', { className: 'menu-l3' }, it.sub.map((s) => h('a', { key: s.slug, href: s.href, className: cur.l3 === s.slug ? 'is-current' : undefined }, s.name))) : null)));
            }),
            h('div', { className: 'menu-lib' },
              h('p', { className: 'kicker' }, 'Library'),
              links.map((l) => h('a', { key: l.label, href: l.href }, l.label)),
              h('div', { className: 'sub' }, h('p', { className: 'kicker' }, 'Showrooms'), rooms.map((r) => h('a', { key: r.n, href: r.href }, r.n + ' · ' + r.name + ' · Plan a visit ↗'))),
              h('div', { className: 'sub' }, h('a', { href: enc(R().Contact || 'Contact.dc.html') }, 'Start a project ↗'), social.map((s) => h('a', { key: s.label, href: s.href, target: '_blank', rel: 'noopener' }, s.label + ' ↗'))))))));
  }

  // ---- Breadcrumb
  function Breadcrumb({ items = [], current, className }) {
    const [more, setMore] = useState(false); if (!items.length && !current) return null;
    return h('nav', { className: 'crumb' + (more ? ' expanded' : '') + (className ? ' ' + className : ''), 'aria-label': 'Breadcrumb' },
      h('ol', null, items.length > 1 ? h('li', { className: 'crumb-more' }, h('button', { type: 'button', className: 'hbtn', 'aria-label': 'Show full path', onClick: () => setMore(true) }, '…')) : null,
        items.map((it, i) => h('li', { key: i, className: i === items.length - 1 ? 'crumb-parent' : undefined }, h('a', { href: it.href }, it.label))),
        current ? h('li', { 'aria-current': 'page' }, h('span', null, current)) : null));
  }

  // ---- Tabs (one segmented control; FilterPill geometry)
  function Tabs({ items = [], value, onChange, size = 'pill', label = 'View' }) {
    const refs = useRef([]);
    const key = (e, i) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault(); const n = e.key === 'ArrowRight' ? (i + 1) % items.length : e.key === 'ArrowLeft' ? (i - 1 + items.length) % items.length : e.key === 'Home' ? 0 : items.length - 1; const it = items[n]; if (refs.current[n]) refs.current[n].focus(); if (it.href) window.location.href = it.href; else onChange && onChange(it.id); };
    return h('div', { className: 'tabs tabs--' + size, role: 'tablist', 'aria-label': label }, items.map((it, i) => { const sel = it.id === value; const props = { key: it.id, ref: (el) => (refs.current[i] = el), role: 'tab', 'aria-selected': sel, tabIndex: sel ? 0 : -1, className: 'filter' + (sel ? ' active' : ''), onKeyDown: (e) => key(e, i) };
      const inner = [it.label, it.count != null ? h('span', { key: 'c' }, ' ' + it.count) : null, it.deck ? h('small', { key: 'd' }, it.deck) : null];
      return it.href ? h('a', { ...props, href: it.href }, ...inner) : h('button', { ...props, type: 'button', onClick: () => onChange && onChange(it.id) }, ...inner); }));
  }

  // ---- PageToolbar
  function PageToolbar({ primary, secondary, facets = [], onFacet, query, onQuery, applied = [], onClearAll, count, countLabel = 'products', sort, sticky = true, sheetLabel = 'Filters' }) {
    const mobile = useMedia('(max-width: 1050px)'); const [sheet, setSheet] = useState(false);
    const live = facets.filter((f) => f.terms && f.terms.length);
    const controls = h('div', { className: 'toolbar-controls' },
      live.map((f) => h('details', { key: f.tax, className: 'facet' }, h('summary', { className: 'filter' + (f.value ? ' active' : '') }, f.label + (f.value ? ' · ' + (f.terms.find((t) => t.slug === f.value) || {}).label : ''), ' ', h(Plus)),
        h('div', { className: 'facet-list', role: 'group', 'aria-label': f.label }, f.terms.map((t) => h('button', { key: t.slug, type: 'button', className: 'facet-term' + (f.value === t.slug ? ' active' : ''), 'aria-pressed': f.value === t.slug, onClick: () => onFacet && onFacet(f.tax, f.value === t.slug ? '' : t.slug) }, h('span', null, t.label), h('small', null, pad(t.count))))))),
      onQuery ? h('label', { className: 'library-search toolbar-query' }, h('span', null, 'Search'), h('input', { type: 'search', autoComplete: 'off', placeholder: 'Name, brand or code', value: query || '', onChange: (e) => onQuery(e.target.value) })) : null,
      sort ? h('label', { className: 'toolbar-sort' }, h('span', { className: 'kicker' }, 'Sort'), h('select', { value: sort.value, onChange: (e) => sort.onChange(e.target.value) }, h('option', { value: 'name' }, 'Name'), h('option', { value: 'brand' }, 'Brand'))) : null);
    const chips = applied.length ? h('div', { className: 'toolbar-applied' }, applied.map((a) => h('button', { key: a.label, type: 'button', className: 'chip', onClick: a.onRemove, 'aria-label': 'Remove filter ' + a.label }, a.label, ' ', h('i', { className: 'xplus is-x', 'aria-hidden': 'true' }, '+'))), h('button', { type: 'button', className: 'editorial-link', onClick: onClearAll }, 'Clear all')) : null;
    const countEl = count != null ? h('p', { className: 'library-count' }, h('span', null, pad(count)), ' ' + countLabel) : null;
    return h('div', { className: 'page-toolbar' + (sticky ? ' sticky' : '') },
      primary ? h(Tabs, { ...primary }) : null, secondary ? h(Tabs, { ...secondary }) : null,
      mobile ? h('div', { className: 'toolbar-compact' }, countEl, h('button', { type: 'button', className: 'hbtn', 'aria-expanded': sheet, 'aria-controls': 'toolbar-sheet', onClick: () => setSheet(!sheet) }, sheetLabel + (applied.length ? ' (' + applied.length + ') ' : ' '), h(Plus))) : h('div', { className: 'toolbar-row' }, controls, countEl),
      chips,
      mobile && sheet ? h('div', { className: 'toolbar-sheet', id: 'toolbar-sheet', role: 'dialog', 'aria-label': sheetLabel }, h('div', { className: 'toolbar-sheet-top' }, h('span', { className: 'kicker' }, sheetLabel), h('button', { type: 'button', className: 'hbtn', onClick: () => setSheet(false) }, 'Done ', h(Plus))), controls, chips) : null);
  }

  // ---- Stepper (progressive choices + persistent summary)
  function Stepper({ steps = [], summary = [], enquiryHref, enquiryLabel = 'Enquire about this configuration', secondary, note }) {
    const visible = []; for (const s of steps) { visible.push(s); if (!s.value && !s.optional) break; }
    const [expanded, setExpanded] = useState(false); const line = summary.filter((e) => e.value).map((e) => e.value).join(' · ');
    return h('div', { className: 'stepper' },
      h('div', { className: 'stepper-steps' }, visible.map((s, i) => h('section', { key: s.id, className: 'stepper-step', 'aria-labelledby': 'step-' + s.id },
        h('p', { className: 'kicker', id: 'step-' + s.id }, 'Step ' + pad(i + 1) + ' · ' + s.label + (s.value ? '' : ' · choose')),
        s.kind === 'swatches' ? h(NS.SwatchGroup, { swatches: s.options.map((o) => ({ name: o.label, color: o.hex, disabled: o.state === 'unavailable' })), value: s.value, onChange: (v) => s.onChange(v) })
          : h(NS.SelectorGroup, { options: s.options.map((o) => ({ label: o.label, disabled: o.state === 'unavailable' })), value: s.value, onChange: (v) => s.onChange(v) }),
        s.note ? h('p', { className: 'stepper-note' }, s.note) : null,
        s.options.some((o) => o.state === 'confirm' && o.label === s.value) ? h('p', { className: 'stepper-flag' }, 'Requires supplier confirmation') : null))),
      h('aside', { className: 'stepper-summary' + (expanded ? ' expanded' : '') },
        h('button', { type: 'button', className: 'stepper-bar', 'aria-expanded': expanded, onClick: () => setExpanded(!expanded) }, h('span', { className: 'stepper-bar-text' }, line || 'Your configuration'), h(Plus)),
        h('p', { className: 'kicker' }, 'Your configuration'), h(NS.ConfigReadout, { entries: summary }), note ? h('p', { className: 'stepper-note' }, note) : null,
        h('div', { className: 'stepper-actions' }, enquiryHref ? h('a', { className: 'button', href: enquiryHref }, enquiryLabel) : null, secondary ? h('a', { className: 'editorial-link', href: secondary.href, target: secondary.external ? '_blank' : undefined, rel: secondary.external ? 'noopener' : undefined }, secondary.label) : null)));
  }

  // ---- SectionNav (sticky jump links + scroll-spy)
  function SectionNav({ sections = [], label = 'Sections' }) {
    const [cur, setCur] = useState(sections[0] && sections[0].id);
    useEffect(() => { const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean); if (!els.length || !('IntersectionObserver' in window)) return; const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) setCur(e.target.id); }); }, { rootMargin: '-40% 0px -55% 0px' }); els.forEach((el) => io.observe(el)); return () => io.disconnect(); }, [sections.map((s) => s.id).join()]);
    return h('nav', { className: 'section-nav', 'aria-label': label }, sections.map((s) => h('a', { key: s.id, href: '#' + s.id, 'aria-current': cur === s.id ? 'true' : undefined, onClick: (e) => { const el = document.getElementById(s.id); if (el) { e.preventDefault(); scrollToEl(el, 56); history.replaceState(null, '', '#' + s.id); } } }, s.label)));
  }

  // ---- RelatedRail (≤4 cards; grid on desktop, scroll on mobile)
  function RelatedRail({ kicker = 'Related', title, items = [], action }) {
    if (!items.length) return null;
    return h('section', { className: 'related-rail' },
      h('div', { className: 'related-head' }, h('div', null, h('p', { className: 'kicker' }, kicker), title ? h('h2', null, title) : null), action ? h('a', { className: 'editorial-link', href: action.href }, action.label) : null),
      h('div', { className: 'related-grid' }, items.slice(0, 4).map((it, i) => h('a', { key: i, className: 'related-card', href: it.href },
        h('div', { className: 'image' + (it.contain ? ' product-image-contain' : '') }, it.image ? h('img', { src: it.image, alt: it.alt || '', loading: 'lazy' }) : null),
        h('p', { className: 'kicker' }, [it.brand, it.type].filter(Boolean).join(' · ')), h('h3', null, it.title), it.fact ? h('p', { className: 'related-fact' }, it.fact) : null, h('b', null, it.action || 'View ↗')))));
  }

  // ---- Gallery (EditorialGallery + one control set)
  function Gallery({ images = [], contain = false, kicker }) {
    const [i, setI] = useState(0); const n = images.length; const touch = useRef(0); if (!n) return null;
    const go = (d) => setI((x) => (x + d + n) % n); const im = images[i];
    return h('div', { className: 'gallery-ctl', onKeyDown: (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }, tabIndex: 0, 'aria-roledescription': 'carousel', 'aria-label': kicker || 'Gallery' },
      h('figure', { className: 'gallery-stage' + (contain ? ' product-image-contain' : ''), onTouchStart: (e) => (touch.current = e.touches[0].clientX), onTouchEnd: (e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); } },
        h('img', { src: im.src, alt: im.alt || '' }), im.credit ? h('figcaption', { className: 'image-credit' }, im.credit) : null),
      h('div', { className: 'gallery-bar' },
        h('div', { className: 'gallery-nav' }, h('button', { type: 'button', 'aria-label': 'Previous image', onClick: () => go(-1) }, '←'), h('span', { className: 'gallery-count' }, pad(i + 1) + ' / ' + pad(n)), h('button', { type: 'button', 'aria-label': 'Next image', onClick: () => go(1) }, '→')),
        n > 1 ? h('div', { className: 'gallery-thumbs', role: 'tablist', 'aria-label': 'Images' }, images.map((t, k) => h('button', { key: k, type: 'button', role: 'tab', 'aria-selected': k === i, 'aria-label': 'Image ' + (k + 1), className: k === i ? 'active' : undefined, onClick: () => setI(k) }, h('img', { src: t.thumb || t.src, alt: '' })))) : null));
  }

  // ---- Footer (compact sitemap)
  function Footer({ headline = 'Begin with the material. Build the atmosphere.', columns, note, bottom = ['© 2026 AFOI DELI', 'Athens · Greece', 'Products & materials'] }) {
    const cat = C(); const links = window.AFOI_NAV_LINKS || [], rooms = window.AFOI_SHOWROOMS || [], social = window.AFOI_SOCIAL || [];
    const cols = columns || [
      { title: 'Products', links: cat ? cat.roots.map((r) => ({ label: cat.node(r).name, href: cat.route.category(r) })).concat([{ label: 'All products', href: cat.route.productArchive() }]) : [] },
      { title: 'Library', links: links.filter((l) => ['Collections', 'Brands', 'Journal'].includes(l.label)) },
      { title: 'Visit', links: rooms.map((r) => ({ label: r.n + ' · ' + r.name, href: r.href, meta: r.meta })).concat([{ label: 'Plan a visit ↗', href: enc(R().Contact || 'Contact.dc.html') }]) },
      { title: 'Contact', links: [{ label: 'Start a project ↗', href: enc(R().Contact || 'Contact.dc.html') }].concat(social.map((s) => ({ label: s.label + ' ↗', href: s.href, external: true }))) },
    ];
    return h('footer', { className: 'footer' }, h('div', { className: 'shell' },
      h('div', { className: 'footer-top footer-sitemap' }, h('h2', null, headline),
        h('nav', { className: 'footer-cols', 'aria-label': 'Site map' }, cols.map((c) => h('div', { key: c.title, className: 'footer-col' }, h('p', { className: 'kicker' }, c.title), c.links.map((l) => h('a', { key: l.label, href: l.href, target: l.external ? '_blank' : undefined, rel: l.external ? 'noopener' : undefined }, l.label, l.meta ? h('small', null, l.meta) : null)))))),
      note ? h('p', { className: 'photo-note' }, note) : null,
      h('div', { className: 'footer-bottom' }, bottom.map((b, i) => h('span', { key: i }, b)))));
  }

  Object.assign(NS, { Wordmark, Header, MenuPanel, Breadcrumb, Tabs, PageToolbar, Stepper, SectionNav, RelatedRail, Gallery, Footer });
  delete NS.MobileMenu; return true; };
  if (!boot()) { const t = setInterval(() => { if (boot()) clearInterval(t); }, 25); }
})();
