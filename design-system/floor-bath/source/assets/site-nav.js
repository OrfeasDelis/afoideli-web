// AFOI DELI — shared navigation data for every page: one route table, one link table, showrooms and social (prototype mirrors of the showroom CPT and site.social[]), shared search picks.
(function () {
  if (window.AFOI_NAV_VALS) return;
  const HOME = '1. Home Page.dc.html';
  const ROUTES = { Home: HOME, Products: 'Collections.dc.html', 'All products': 'Product Index.dc.html', Collections: 'Collection Archive.dc.html', Search: 'Search.dc.html', Brands: 'Brands.dc.html', Journal: 'Moodboards.dc.html', Showrooms: 'Showrooms.dc.html', Contact: 'Contact.dc.html' };
  window.AFOI_ROUTES = ROUTES;
  const enc = (s) => encodeURI(s);
  window.AFOI_NAV_LINKS = ['Products', 'Collections', 'Brands', 'Journal', 'Showrooms', 'Contact'].map((label) => ({ label, href: enc(ROUTES[label]) }));
  window.AFOI_SHOWROOMS = [
    { n: '01', name: 'Peristeri', href: enc('Showrooms.dc.html') + '#peristeri', meta: 'Athens · by appointment' },
    { n: '02', name: 'Kolonaki', href: enc('Showrooms.dc.html') + '#kolonaki', meta: 'Athens · by appointment' },
  ];
  window.AFOI_SOCIAL = [{ label: 'Instagram', href: 'https://www.instagram.com' }, { label: 'Facebook', href: 'https://www.facebook.com' }, { label: 'LinkedIn', href: 'https://www.linkedin.com' }];
  // shared search picks: products · collections · brands (stubs excluded by listed())
  window.AFOI_SEARCH = {
    picks: (q) => {
      const C = window.AFOI_CATALOG; if (!C) return []; const s = String(q || '').trim().toLowerCase(); if (!s) return [];
      const hit = (t) => String(t || '').toLowerCase().includes(s);
      const out = [];
      C.listed().filter((p) => hit(p.name) || hit(p.brand) || hit(p.article)).slice(0, 5).forEach((p) => out.push({ type: 'Product', label: p.name, meta: p.brand, href: C.route.product(p.slug) }));
      C.listedCollections().filter((c) => hit(c.name) || hit(c.brand)).slice(0, 3).forEach((c) => out.push({ type: 'Collection', label: c.name, meta: c.brand, href: C.route.collection(c.slug) }));
      (window.AFOI_BRAND_PROFILES || []).filter((b) => hit(b.name)).slice(0, 2).forEach((b) => out.push({ type: 'Brand', label: b.name, meta: b.category, href: C.route.brand(b.name) }));
      return out.slice(0, 8);
    },
  };
  // per-page values: menu state + current L1/L2/L3 marks (from a category slug or a product/collection type)
  window.AFOI_NAV_VALS = function (c, currentSlug) {
    const C = window.AFOI_CATALOG; let current = null;
    if (C && currentSlug && C.node(currentSlug)) { const cr = C.crumbs(currentSlug).map((x) => x.slug); current = { l1: cr[0], l2: cr[1], l3: cr[2] }; }
    return {
      menuOpen: !!(c.state && c.state.menuOpen),
      onMenuToggle: () => c.setState((s) => ({ menuOpen: !s.menuOpen })),
      onMenuClose: () => c.setState({ menuOpen: false }),
      navCurrent: current,
      activeL1: current ? current.l1 : '',
    };
  };
})();
