(function(){
if (window.AFOI_BRAND_PROFILES) return;
const brandProfiles = [
  {
    slug: 'atlas-concorde',
    file: 'brand-atlas-concorde.html',
    number: '01',
    name: 'Atlas Concorde',
    logo: 'assets/brands/logos/atlas-concorde.png',
    category: 'Ceramic & porcelain surfaces',
    origin: 'Fiorano Modenese · Italy',
    statement: 'A complete ceramic system, drawn at the scale of architecture.',
    deck: 'Porcelain surfaces move from floor and wall to outdoor space, furniture and large-format planes—giving one project a coherent material vocabulary.',
    storyTitle: 'Surface as an architectural system.',
    story: [
      'Atlas Concorde approaches ceramic as more than a finish. Its range is structured to connect interior floors, walls, exterior applications and furniture-scale elements, allowing material decisions to remain continuous as the architecture changes scale.',
      'For AFOI DELI, the value is this breadth paired with control: stone, wood, concrete, marble and three-dimensional effects can be edited by tone, touch and performance without losing the calm of the whole composition.'
    ],
    facts: [
      ['Material', 'Porcelain & ceramic'],
      ['Range', 'Floor · wall · outdoor'],
      ['Scale', 'Mosaic to large format'],
      ['Project lens', 'Continuity & performance']
    ],
    language: [
      ['Continuity', 'Related surfaces travel from room to room and from inside to outside.'],
      ['Depth', 'Relief, mineral effects and light give quiet planes a tactile register.'],
      ['Coordination', 'Formats, trims and furniture elements support a complete specification.']
    ],
    hero: 'assets/brands/images/atlas-01.webp',
    heroAlt: 'Warm living space finished with Atlas Concorde porcelain surfaces',
    heroCredit: 'Official imagery · Atlas Concorde / Log Select',
    secondary: 'assets/brands/images/atlas-02.webp',
    secondaryAlt: 'Light-filled interior with pale Atlas Concorde surfaces',
    secondaryCredit: 'Official imagery · Atlas Concorde / Nyra',
    official: 'https://www.atlasconcorde.com/en',
    route: { eyebrow: 'Product category', title: 'Ceramic Surfaces', href: 'material.html?category=ceramic-surfaces', note: 'Browse porcelain products by scale, texture, finish and application.' }
  },
  {
    slug: 'ceramica-santagostino',
    file: 'brand-ceramica-santagostino.html',
    number: '02',
    name: 'Ceramica Sant’Agostino',
    logo: 'assets/brands/logos/santagostino.svg',
    category: 'Ceramic surfaces',
    origin: 'Ferrara · Italy',
    statement: 'Ceramic research with a precise eye for colour, relief and atmosphere.',
    deck: 'More than sixty years of technical and stylistic research translate stone, wood, concrete, colour and decoration into contemporary porcelain collections.',
    storyTitle: 'Research becomes a lived surface.',
    story: [
      'Ceramica Sant’Agostino balances industrial precision with a distinctly sensorial reading of ceramics. Collections are conceived as spatial palettes: grounds, textures, decorations and small formats are developed to meet rather than compete.',
      'The result is especially useful in layered interiors. A restrained stone field can take on rhythm through relief, while warmer colours and crafted modules establish moments of identity without fragmenting the larger architectural idea.'
    ],
    facts: [
      ['Material', 'Porcelain stoneware'],
      ['Effects', 'Stone · wood · colour'],
      ['Scale', 'Small format to slab'],
      ['Design lens', 'Texture & composition']
    ],
    language: [
      ['Relief', 'Incised and dimensional surfaces make light part of the material.'],
      ['Palette', 'Neutral grounds sit beside richer chromatic and decorative accents.'],
      ['System', 'Coordinated formats allow one collection to articulate several zones.']
    ],
    hero: 'assets/brands/images/santagostino-02.webp',
    heroAlt: 'Baystone ceramic surfaces in a light architectural living space',
    heroCredit: 'Official imagery · Ceramica Sant’Agostino / Baystone',
    secondary: 'assets/reference/santagostino-baystone.jpg',
    secondaryAlt: 'Close architectural view of the Baystone wall and floor composition',
    secondaryCredit: 'Official imagery · Ceramica Sant’Agostino / Baystone',
    official: 'https://www.ceramicasantagostino.it/en',
    route: { eyebrow: 'Product category', title: 'Ceramic Surfaces', href: 'material.html?category=ceramic-surfaces', note: 'Browse ceramic products by colour, format, joint and finish.' }
  },
  {
    slug: 'fantini',
    file: 'brand-fantini.html',
    number: '03',
    name: 'Fantini',
    logo: 'assets/brands/logos/fantini.svg',
    category: 'Water architecture',
    origin: 'Lake Orta · Italy',
    statement: 'Water fittings shaped by precision—and by the landscape of Lake Orta.',
    deck: 'A family company founded in 1946, Fantini combines deep metalworking expertise with an unusually architectural culture of water, place and proportion.',
    storyTitle: 'A precise object, grounded in place.',
    story: [
      'Fantini was born on the shore of Lake Orta, where water is not an abstract theme but the company’s daily landscape. That setting informs a body of work defined by clear geometry, tactile operation and finely controlled metal finishes.',
      'The fittings are read as small pieces of architecture. Their silhouette, reach and junction with stone, ceramic or joinery are coordinated early, so the point of contact with water feels deliberate and effortless.'
    ],
    facts: [
      ['Focus', 'Faucets & shower systems'],
      ['Material', 'Metal · engineered components'],
      ['Founded', '1946'],
      ['Design lens', 'Water & precision']
    ],
    language: [
      ['Geometry', 'Controls and spouts are reduced to legible, balanced forms.'],
      ['Touch', 'Operation, temperature and flow are considered as a daily ritual.'],
      ['Landscape', 'Water and the character of Lake Orta remain part of the brand identity.']
    ],
    hero: 'assets/reference/fantini-af21.avif',
    heroAlt: 'Fantini AF 21 fittings in a minimal architectural bathroom',
    heroCredit: 'Official imagery · Fantini / AF 21',
    secondary: 'assets/bath-detail.webp',
    secondaryAlt: 'Minimal water fitting detail set against stone',
    secondaryCredit: 'AFOI DELI material study',
    official: 'https://www.fantini.it/',
    route: { eyebrow: 'Product category', title: 'Water Architecture', href: 'material.html?category=water-architecture', note: 'Browse faucets and water systems by geometry, control and finish.' }
  },
  {
    slug: 'falper',
    file: 'brand-falper.html',
    number: '04',
    name: 'Falper',
    logo: 'assets/brands/logos/falper.svg',
    category: 'Bathroom & kitchen furniture',
    origin: 'Ozzano dell’Emilia · Italy',
    statement: 'Furniture-scale thinking gives the bathroom a domestic, architectural presence.',
    deck: 'Falper brings cabinetry, basins, baths and kitchen elements together through essential forms, carefully worked materials and a refined Made in Italy sensibility.',
    storyTitle: 'The bathroom becomes a furnished room.',
    story: [
      'Falper treats the bathroom with the spatial ambition of a living interior. Storage, basins and freestanding objects are composed through proportion and negative space, replacing the idea of isolated sanitary pieces with a complete furnishing language.',
      'Curved timber, lacquer, glass, marble, concrete and Cristalplant are handled for both visual calm and tactile contrast. The result can be minimal without becoming cold—precise enough for architecture, warm enough for daily life.'
    ],
    facts: [
      ['Focus', 'Bathroom & kitchen'],
      ['Material', 'Wood · marble · glass'],
      ['Range', 'Furniture · basins · baths'],
      ['Design lens', 'Domestic minimalism']
    ],
    language: [
      ['Volume', 'Cabinetry is treated as a calm architectural mass.'],
      ['Craft', 'Curves, edges and material junctions carry the refinement.'],
      ['Warmth', 'Natural surfaces soften an otherwise rigorous composition.']
    ],
    hero: 'assets/brands/images/falper-01.webp',
    heroAlt: 'Falper bathroom furniture and mirrors in a warm interior',
    heroCredit: 'Official imagery · Falper',
    secondary: 'assets/brands/images/falper-02.webp',
    secondaryAlt: 'Falper vanity and basin in a panoramic architectural setting',
    secondaryCredit: 'Official imagery · Falper',
    official: 'https://falper.it/en/',
    route: { eyebrow: 'Product category', title: 'Bath Furniture', href: 'material.html?category=bath-furniture', note: 'Browse bathroom furniture by storage, basin, module and material.' }
  },
  {
    slug: 'florim',
    file: 'brand-florim.html',
    number: '05',
    name: 'Florim',
    logo: 'assets/brands/logos/florim.png',
    category: 'Architectural surfaces',
    origin: 'Fiorano Modenese · Italy',
    statement: 'Large-format surfaces let colour and texture travel through space.',
    deck: 'Florim organizes ceramic design across architectural, creative, contemporary and luxury expressions, with large-format porcelain at the centre of the system.',
    storyTitle: 'One surface, many architectural scales.',
    story: [
      'Florim’s large-format culture makes porcelain behave like an architectural plane. A single material can move from floor to wall, into furniture and across large commercial or residential settings with fewer joints and a stronger sense of continuity.',
      'At the same time, the collections retain a nuanced material character. Mineral grounds, earthen colour and graphic veining are edited by finish and scale, allowing a space to feel expressive without becoming visually noisy.'
    ],
    facts: [
      ['Material', 'Porcelain stoneware'],
      ['Scale', 'Standard to large format'],
      ['Applications', 'Surface · furniture · façade'],
      ['Design lens', 'Continuity & colour']
    ],
    language: [
      ['Plane', 'Large modules reduce joints and strengthen the reading of volume.'],
      ['Tone', 'Colour is built as atmosphere rather than applied decoration.'],
      ['Versatility', 'Thicknesses and finishes extend the same idea across applications.']
    ],
    hero: 'assets/reference/florim-sensiterre.webp',
    heroAlt: 'Florim SensiTerre porcelain surfaces in a warm interior',
    heroCredit: 'Official imagery · Florim / SensiTerre',
    secondary: 'assets/products/sensiterre-grana.webp',
    secondaryAlt: 'Textural close view of Florim SensiTerre Grana',
    secondaryCredit: 'Official imagery · Florim / SensiTerre',
    official: 'https://www.florim.com/en/company/brand/florim',
    route: { eyebrow: 'Featured collection', title: 'SensiTerre', href: 'collection.html?collection=sensiterre', note: 'Open the structured AFOI DELI collection with valid configurations, supplier SKUs, imagery and technical catalogue.' }
  },
  {
    slug: 'mutina',
    file: 'brand-mutina.html',
    number: '06',
    name: 'Mutina',
    logo: 'assets/brands/logos/mutina.svg',
    category: 'Designer ceramics & elements',
    origin: 'Fiorano Modenese · Italy',
    statement: 'Ceramic becomes an authored language of scale, rhythm and composition.',
    deck: 'Since 2005, Mutina has invited leading designers to rethink ceramic through texture, modularity, colour and a wider dialogue between art and architecture.',
    storyTitle: 'A material project with an author’s voice.',
    story: [
      'Mutina works less like a conventional tile catalogue and more like a design publisher. Each collaboration begins with a distinct idea—about extrusion, repetition, hand, geometry or colour—and follows it into a complete family of architectural elements.',
      'This clarity makes the collections powerful in specification. A Mutina surface can become a quiet field, a highly legible grid or a porous screen, while its underlying system keeps the composition disciplined.'
    ],
    facts: [
      ['Material', 'Ceramic · terracotta'],
      ['Range', 'Surfaces · 3D elements'],
      ['Founded', '2005'],
      ['Design lens', 'Auteur collaborations']
    ],
    language: [
      ['Authorship', 'Each collection carries a specific designer’s line of enquiry.'],
      ['Rhythm', 'Module and joint become visible parts of the composition.'],
      ['Expansion', 'Ceramic moves from covering to object, screen and spatial element.']
    ],
    hero: 'assets/products/tally-04.webp',
    heroAlt: 'Mutina Tally terracotta elements assembled as an architectural screen',
    heroCredit: 'Official imagery · Mutina / Tally',
    secondary: 'assets/reference/mutina-weaving.jpg',
    secondaryAlt: 'Mutina Weaving ceramic composition',
    secondaryCredit: 'Official imagery · Mutina / Weaving',
    official: 'https://www.mutina.it/en/about-us',
    route: { eyebrow: 'Featured product', title: 'Tally', href: 'product.html?product=tally', note: 'Open the full AFOI DELI product page for Michael Anastassiades’ terracotta screen system.' }
  },
  {
    slug: 'scavolini',
    file: 'brand-scavolini.html',
    number: '07',
    name: 'Scavolini',
    logo: 'assets/brands/logos/scavolini.svg',
    logoClass: 'brand-logo-square',
    category: 'Kitchen & living systems',
    origin: 'Pesaro · Italy',
    statement: 'Modular intelligence turns the kitchen into part of the living architecture.',
    deck: 'From an artisan workshop founded in 1961, Scavolini has grown into a complete Made in Italy system for kitchens, bathrooms and living spaces.',
    storyTitle: 'The kitchen is composed with the room.',
    story: [
      'Scavolini begins with the practical intelligence of the modular kitchen, then extends it into the architecture around it. Cabinetry, islands, wall systems and living elements are coordinated so cooking, storage and gathering share one spatial language.',
      'The broad material library makes this system adaptable. Timber, lacquer, glass, metal and porcelain can be balanced through tone and detail, allowing each plan to feel bespoke while retaining the reliability of a developed platform.'
    ],
    facts: [
      ['Focus', 'Kitchen · bath · living'],
      ['System', 'Made-to-plan modular'],
      ['Founded', '1961'],
      ['Design lens', 'Integrated living']
    ],
    language: [
      ['Planning', 'Circulation and work zones establish the structure of the composition.'],
      ['Modularity', 'A developed system adapts to the dimensions and habits of each project.'],
      ['Continuity', 'Cabinetry and living elements make the kitchen belong to the wider plan.']
    ],
    hero: 'assets/products/poetica-02.webp',
    heroAlt: 'Scavolini Poetica kitchen with framed island and warm cabinetry',
    heroCredit: 'Official imagery · Scavolini / Poetica',
    secondary: 'assets/products/poetica-01.webp',
    secondaryAlt: 'Scavolini Poetica kitchen opening into a softly coloured dining space',
    secondaryCredit: 'Official imagery · Scavolini / Poetica',
    official: 'https://www.scavolini.com/ww/company/company',
    route: { eyebrow: 'Featured product', title: 'Poetica', href: 'product.html?product=poetica', note: 'Open the full AFOI DELI kitchen product page with finishes, planning notes and catalogue.' }
  },
  {
    slug: '41zero42',
    file: 'brand-41zero42.html',
    number: '08',
    name: '41zero42',
    logo: 'assets/brands/logos/41zero42.png',
    logoClass: 'brand-logo-square',
    category: 'Ceramic research',
    origin: 'Fiorano Modenese · Italy',
    statement: 'A ceramic laboratory where storytelling, colour and imperfection meet.',
    deck: 'Named for the postcode of its place of belonging, 41zero42 mixes industrial knowledge with an exploratory, often playful approach to surface and small format.',
    storyTitle: 'Ceramics with narrative and tension.',
    story: [
      '41zero42 describes itself as a creative space, and its collections carry that freedom. Industrial and artisanal references, neutral and vibrant colour, minimal grids and more expressive gestures are deliberately brought into conversation.',
      'Biscuit captures the approach well: a compact white-body wall tile becomes a family of ridges, waves, strips and peaks. Repetition produces texture, while shifts in colour and orientation let the wall behave almost like fabric.'
    ],
    facts: [
      ['Material', 'Ceramic & porcelain'],
      ['Focus', 'Small format · surface'],
      ['Character', 'Colour & dimensional relief'],
      ['Design lens', 'Research & storytelling']
    ],
    language: [
      ['Tension', 'Industrial precision is set beside signs of hand and imperfection.'],
      ['Pattern', 'Small modules build larger fields through repeat and rotation.'],
      ['Colour', 'Muted and saturated tones are treated as spatial ingredients.']
    ],
    hero: 'assets/brands/images/41zero42-01.webp',
    heroAlt: '41zero42 Biscuit Terra tiles in a softly lit room',
    heroCredit: 'Official imagery · 41zero42 / Biscuit',
    secondary: 'assets/brands/images/41zero42-02.webp',
    secondaryAlt: 'Bordeaux relief composition from the 41zero42 Biscuit collection',
    secondaryCredit: 'Official imagery · 41zero42 / Biscuit',
    official: 'https://www.41zero42.com/about-eng/',
    route: { eyebrow: 'Product category', title: 'Small-Format Ceramics', href: 'material.html?category=small-format', note: 'Browse small-format products by grout, rhythm, edge and module.' }
  },
  {
    slug: 'antonio-lupi',
    file: 'brand-antonio-lupi.html',
    number: '09',
    name: 'Antonio Lupi',
    logo: 'assets/brands/logos/antonio-lupi.svg',
    category: 'Bathroom architecture',
    origin: 'Cerreto Guidi · Italy',
    statement: 'The bathroom is imagined as a complete architecture of water, reflection and volume.',
    deck: 'Antonio Lupi brings basins, furniture, baths, mirrors, lighting and accessories into a single experimental Made in Italy design language.',
    storyTitle: 'From individual object to total environment.',
    story: [
      'Antonio Lupi’s catalogue is broad, but the work is held together by a consistent architectural ambition. The basin may be carved into a block, the mirror may become an optical composition, and the furniture may disappear into a continuous horizontal line.',
      'That breadth allows a bathroom to be developed as one environment rather than a collection of separate purchases. Material, reflection, storage, light and water are coordinated into a room with its own spatial identity.'
    ],
    facts: [
      ['Focus', 'Complete bathroom'],
      ['Range', 'Furniture · mirrors · basins'],
      ['Material', 'Stone · glass · wood · resin'],
      ['Design lens', 'Experiment & integration']
    ],
    language: [
      ['Integration', 'Objects, furniture and light read as one continuous composition.'],
      ['Experiment', 'Material is pushed toward unexpected cuts, depths and reflections.'],
      ['Presence', 'Sculptural pieces remain functional anchors within a calm room.']
    ],
    hero: 'assets/products/lineadacqua-01.webp',
    heroAlt: 'Antonio Lupi Lineadacqua basin and cabinet integrated into the wall',
    heroCredit: 'Official imagery · Antonio Lupi / Lineadacqua',
    secondary: 'assets/products/collage-02.webp',
    secondaryAlt: 'Antonio Lupi Collage mirror creating layered reflection',
    secondaryCredit: 'Official imagery · Antonio Lupi / Collage',
    official: 'https://www.antoniolupi.it/en/home',
    route: { eyebrow: 'Featured product', title: 'Lineadacqua', href: 'product.html?product=lineadacqua', note: 'Open the full AFOI DELI product page for the integrated basin, cabinet and wall incision.' }
  }
];

brandProfiles.push({
  slug: 'ceramica-cielo', file: 'brand-ceramica-cielo.html', number: '10', name: 'Ceramica Cielo',
  logo: '', logoClass: '', category: 'Bath ceramics & furniture', origin: 'Italy',
  deck: 'Ceramic bathroom architecture in an evidenced palette of Essential, Le Terre di Cielo and Le Acque di Cielo finishes.',
  statement: 'Two Cielo collections are currently published in the AFOI DELI library: I Catini and Otis (draft, evidence-linked).',
  storyTitle: 'Colour as a ceramic discipline.',
  story: [
    'Ceramica Cielo treats the washbasin, WC, bidet and their companions as one architectural family. In the AFOI DELI library its records are structured by model and component: ceramic bodies, pedestals, shelves, rails and seats each keep their own finish domain.',
    'I Catini brings framework basins, on-top bowls, sanitaryware, baths and mirrors; Otis adds an oval-basin landscape with wall-hung and back-to-wall sanitaryware and small accessories. Every published claim traces to a supplier page, configurator state or technical sheet.'
  ],
  facts: [['Collections in library', 'I Catini · Otis'], ['Ceramic families', 'Essential · Le Terre · Le Acque'], ['Widest palette', '27 finishes'], ['Records', 'Evidence-linked · draft']],
  hero: 'assets/reference/cielo-bath.webp', heroAlt: 'Ceramica Cielo bathroom setting', heroCredit: 'Official photography · Ceramica Cielo',
  official: 'https://www.ceramicacielo.it',
  collections: [
    { label: 'I Catini — collection', href: 'Collection I Catini.dc.html' },
    { label: 'Otis — collection (draft)', href: 'Collection Otis.dc.html' },
    { label: 'Bath Ceramics category', href: 'Material Category.dc.html#bath-ceramics' },
    { label: 'Bath Complements category', href: 'Material Category.dc.html#bath-complements' }
  ]
});
window.AFOI_BRAND_PROFILES = brandProfiles;

const brandGrid = document.querySelector('[data-brand-grid]');

if (brandGrid) {
  brandGrid.innerHTML = brandProfiles.map((brand) => `
    <a class="brand-card" href="${brand.file}">
      <div class="brand-card-logo ${brand.logoClass || ''}">
        <img src="${brand.logo}" alt="${brand.name} logo" loading="lazy">
      </div>
      <div class="brand-card-copy">
        <div class="brand-card-meta"><span>${brand.number} / 09</span><span>${brand.category}</span></div>
        <h2>${brand.name}</h2>
        <p>${brand.statement}</p>
        <span class="brand-card-link">View partner profile <b>↗</b></span>
      </div>
    </a>`).join('');
}

const brandFeaturedProducts = {
  'atlas-concorde': ['grande', 'sensiterre'],
  'ceramica-santagostino': ['sensiterre', 'sensicolore'],
  'fantini': ['ffqt-21-51t', 'cabanon'],
  'falper': ['lineadacqua', 'poetica'],
  'florim': ['sensiterre', 'sensicolore'],
  'mutina': ['tally', 'sensicolore'],
  'scavolini': ['poetica', 'grande'],
  '41zero42': ['sensicolore', 'tally'],
  'antonio-lupi': ['lineadacqua', 'collage']
};

brandFeaturedProducts['ceramica-cielo'] = ['teseo-75'];
window.AFOI_BRAND_FEATURED = brandFeaturedProducts;

// Brand taxonomy helpers: product.brand (display name) -> brand term slug -> brand page route.
const BRAND_ALIASES = { antoniolupi: 'antonio-lupi', 'antonio lupi': 'antonio-lupi', santagostino: 'ceramica-santagostino', "ceramica sant'agostino": 'ceramica-santagostino', 'ceramica sant’agostino': 'ceramica-santagostino' };
window.AFOI_BRAND_SLUG = function (name) {
  const k = String(name || '').trim().toLowerCase();
  if (BRAND_ALIASES[k]) return BRAND_ALIASES[k];
  const norm = k.replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const hit = brandProfiles.find((b) => b.slug === norm || b.name.toLowerCase() === k);
  return hit ? hit.slug : norm;
};
window.AFOI_BRAND_HREF = function (name) { return encodeURI('Brand Profile.dc.html') + '#' + window.AFOI_BRAND_SLUG(name); };
// Brand terms referenced by products/collections that have no editorial profile yet (profile pending).
window.AFOI_BRAND_STUBS = {
  marazzi: { name: 'Marazzi', category: 'Ceramic & porcelain surfaces', status_workflow: 'stub' },
  'original-parquet': { name: 'Original Parquet', category: 'Wooden floors', status_workflow: 'stub' },
  quadrodesign: { name: 'QuadroDesign', category: 'Water architecture', status_workflow: 'stub' },
  effe: { name: 'Effe', category: 'Wellness systems', status_workflow: 'stub' },
  'decor-walther': { name: 'Decor Walther', category: 'Bath accessories', status_workflow: 'stub' },
  zucchetti: { name: 'Zucchetti', category: 'Water architecture', status_workflow: 'stub' },
  tubes: { name: 'Tubes', category: 'Architectural heating', status_workflow: 'stub' },
  opificio: { name: 'Opificio', category: 'Architectural surfaces', status_workflow: 'stub' },
  euval: { name: 'Euval', category: 'Natural terrazzo', status_workflow: 'stub' },
};

const brandPage = document.querySelector('[data-brand-page]');

if (brandPage) {
  const slug = brandPage.dataset.brand;
  const brand = brandProfiles.find((item) => item.slug === slug);

  if (!brand) {
    brandPage.innerHTML = '<section class="page-hero"><div class="shell"><p>Brand profile unavailable. <a class="button" href="brands.html">Return to brands</a></p></div></section>';
  } else {
    const productLibrary = Array.isArray(window.AFOI_SIGNATURE_PRODUCTS) ? window.AFOI_SIGNATURE_PRODUCTS : [];
    const featuredProducts = (brandFeaturedProducts[brand.slug] || [])
      .map((productSlug) => productLibrary.find((product) => product.slug === productSlug))
      .filter(Boolean);
    document.title = `${brand.name} — AFOI DELI`;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = `${brand.name}: an AFOI DELI architectural partner profile.`;

    brandPage.innerHTML = `
      <section class="brand-profile-hero">
        <div class="shell">
          <div class="brand-profile-breadcrumb"><a href="brands.html">Brand partners</a><span>${brand.number} / 09 · ${brand.origin}</span></div>
          <div class="brand-profile-heading">
            <div class="brand-profile-mark ${brand.logoClass || ''}"><img src="${brand.logo}" alt="${brand.name} logo"></div>
            <div><p class="kicker">${brand.category}</p><h1>${brand.name}</h1></div>
            <p>${brand.deck}</p>
          </div>
          <figure class="brand-profile-image">
            <img src="${brand.hero}" alt="${brand.heroAlt}">
            <figcaption>${brand.heroCredit}</figcaption>
          </figure>
          <dl class="brand-fact-rail">${brand.facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>
        </div>
      </section>
      <section class="brand-brief">
        <div class="shell brand-brief-grid">
          <p class="kicker">Brief presentation</p>
          <div class="brand-story"><h2>${brand.storyTitle}</h2>${brand.story.map((paragraph) => `<p>${paragraph}</p>`).join('')}</div>
          <aside><p>${brand.statement}</p><a class="button" href="${brand.official}" target="_blank" rel="noreferrer">Visit official website</a></aside>
        </div>
      </section>
      <section class="brand-featured">
        <div class="shell">
          <div class="brand-featured-heading"><div><p class="kicker">Featured collections</p><h2>A short material edit.</h2></div><p>Two relevant collections from the current AFOI DELI product library, selected to continue the conversation.</p></div>
          <div class="brand-featured-grid">${featuredProducts.map((product) => `
            <a href="product.html?product=${product.slug}">
              <figure class="image${product.galleryMode === 'contain' ? ' product-image-contain' : ''}"><img src="${product.gallery[0][0]}" alt="${product.gallery[0][1]}" loading="lazy"></figure>
              <div class="brand-featured-meta"><span>${product.brand}</span><span>${product.category}</span></div>
              <h3>${product.title}</h3>
              <dl>${product.highlights.slice(0, 2).map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>
              <b>View collection ↗</b>
            </a>`).join('')}</div>
        </div>
      </section>`;
  }
}

})();