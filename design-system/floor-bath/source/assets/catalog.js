// AFOI DELI — prototype catalogue backend (Phase 3 decisions). Mirrors the WP schema spec:
// product_type tree (L1 › L2 › L3), collections, products, brands (assets/brands.js), routes.
// Entities are evidence-only: no invented SKUs; records without supplier data are marked status 'draft'.
(function () {
  if (window.AFOI_CATALOG) return;
  const CAT = 'Material Category.dc.html', PROD = 'Product.dc.html', COLL = 'Collection.dc.html';
  const enc = encodeURI;
  const A = 'assets/';

  // ---------- product_type tree ----------
  // [slug, name, parent, meta]  meta: tagline, intro, statement, detail, scope, hero, heroAlt, credit, img, filters, editorial, legacy
  const NODES = [
    ['surfaces', 'Surfaces', null, { order: 1, tagline: 'Ceramic · wood · terrazzo · sunbreaks', intro: 'Every surface material in one branch: ceramic and porcelain, architectural finishing systems, natural terrazzo, wooden floors and sunbreaks.', hero: A + 'landing-surfaces.jpg', heroAlt: 'Terracotta architectural blocks', credit: 'AFOI DELI prototype study', img: A + 'reference/florim-sensiterre.webp', world: 'Surfaces' }],
    ['ceramic-surfaces', 'Ceramic Surfaces', 'surfaces', { order: 1, tagline: 'Tile · porcelain · large format · interior / exterior', intro: 'A broad architectural field of porcelain and ceramic, selected through tactility, colour, scale and technical performance—from modular tile to large-format slab.', statement: 'A surface is both atmosphere and infrastructure.', detail: 'The edit moves from quiet, continuous grounds to expressive stone, clay and mineral effects. Each specification is considered across joints, transitions, slip resistance, cleaning and the way natural light changes the material through the day.', scope: ['Porcelain / Ceramic', 'Modular to large format', 'Wall / Floor / Exterior', 'Matt / Textured / Polished'], hero: A + 'reference/florim-sensiterre.webp', heroAlt: 'Warm ceramic surface in an architectural interior', credit: 'Visual reference · Florim / SensiTerre', img: A + 'reference/florim-sensiterre.webp', filters: ['look', 'format', 'thickness', 'surface', 'finish', 'application'], legacy: ['architectural-slabs'] }],
    ['small-format-decorative-tiles', 'Small Format & Decorative Tiles', 'ceramic-surfaces', { order: 1, tagline: 'Mosaic · colour · crafted modules', intro: 'Mosaics, narrow modules and crafted pieces that make rhythm, joints and composition visible.', statement: 'At a smaller scale, the joint becomes part of the design.', detail: 'This category is organized around pattern, repeat, edge and hand. Small-format ceramics can articulate a niche, wrap a curved plane or establish the identity of an entire room through a carefully controlled field of colour and grout.', scope: ['Mosaic / Module / Brick', 'Micro to compact', 'Wall / Floor / Detail', 'Glazed / Matt / Relief'], hero: A + 'reference/mutina-weaving.jpg', heroAlt: 'Geometric small-format ceramic composition', credit: 'Visual reference · Mutina / Weaving', img: A + 'products/sensicolore-6991.webp', filters: ['look', 'format', 'finish', 'application'], legacy: ['small-format'] }],
    ['architectural-surfaces', 'Architectural Surfaces', 'surfaces', { order: 2, editorial: true, tagline: 'Continuous finishes · gypsum · systems', intro: 'Architectural finishing systems—continuous surfaces and gypsum-based materials—presented as editorial collections rather than product grids.', filters: [] }],
    ['natural-terrazzo', 'Natural Terrazzo', 'surfaces', { order: 3, editorial: true, tagline: 'Aggregate · binder · seamless floors', intro: 'Natural terrazzo systems, presented as editorial collections.', filters: [] }],
    ['wooden-floors', 'Wooden Floors', 'surfaces', { order: 4, tagline: 'Parquet · plank · natural finishes', intro: 'Natural wood floors selected by species, grading, plank proportion, construction and the character of their finish.', statement: 'Warmth is designed through grain, rhythm and touch.', detail: 'From long, calm boards to graphic parquet, timber brings acoustic softness and visual continuity. We align tone and scale with adjacent ceramics, joinery and thresholds, while accounting for underfloor heating and everyday wear.', scope: ['Oak / Walnut / Engineered', 'Plank / Chevron / Parquet', 'Interior floor', 'Brushed / Oiled / Smoked'], hero: A + 'retail-wide.webp', heroAlt: 'Warm interior with natural timber flooring', credit: 'AFOI DELI prototype study', img: A + 'products/secolare-cortina.webp', filters: ['material', 'format', 'surface', 'finish'], legacy: ['timber-floors'] }],
    ['sunbreaks', 'Sunbreaks', 'surfaces', { order: 5, tagline: 'Sunbreaks · celosias · exterior rhythm', intro: 'Sunbreaks and brise-soleil that mediate heat, privacy and daylight while giving the façade a measured rhythm.', statement: 'Shade can be both environmental performance and expression.', detail: 'Fixed and operable screening elements are selected through orientation, proportion, material and maintenance. Their pattern is coordinated with openings and interior views to make climate control part of the architecture.', scope: ['Fixed / Operable screens', 'Opening to façade', 'Exterior envelope', 'Ceramic / Metal / Timber'], hero: A + 'arches-wide.webp', heroAlt: 'Architectural façade with rhythmic solar screening', credit: 'AFOI DELI prototype study', img: A + 'products/tally-04.webp', filters: ['material', 'application', 'brand'], legacy: ['solar-screens'] }],

    ['bathroom-equipment', 'Bathroom Equipment', null, { order: 2, tagline: 'Faucets · sanitary ware · furniture · accessories · mirrors · panels · radiators', intro: 'Everything that equips the bathroom, from water and ceramic to furniture, mirrors, shower panels and heating.', hero: A + 'landing-bath.jpg', heroAlt: 'Blue ceramic bathroom with timber walls', credit: 'AFOI DELI prototype study', img: A + 'reference/cielo-bath.webp', world: 'Bath' }],
    ['faucets', 'Faucets', 'bathroom-equipment', { order: 1, menu_expand: true, tagline: 'Faucets · mixers · shower systems', intro: 'Faucets, mixers and shower controls considered as precise points of contact between body, water and material.', statement: 'The smallest gesture can set the tone of the room.', detail: 'We edit tapware by geometry, ergonomics, flow and finish, then coordinate every visible and concealed component. Stainless steel, brushed metals and deep tonal finishes become a coherent hardware language across basin, bath and shower.', scope: ['Faucets / Mixers / Controls', 'Detail to system', 'Basin / Bath / Shower', 'Steel / Brushed / PVD'], hero: A + 'reference/quadro-a14.jpg', heroAlt: 'Minimal stainless steel faucet and accessories', credit: 'Visual reference · QuadroDesign / A14', img: A + 'products/ffqt-amb1.webp', filters: ['finish', 'mounting', 'brand'], legacy: ['water-architecture'] }],
    ['basin-faucets', 'Basin Faucets', 'faucets', { order: 1, intro: 'Basin mixers and taps—deck-mounted or wall-mounted—edited by geometry, flow and finish.', img: A + 'products/ffqt-cover.webp', hero: A + 'products/ffqt-amb2.webp', heroAlt: 'Stainless steel basin mixer', credit: 'Official imagery · QuadroDesign', filters: ['finish', 'mounting', 'brand'] }],
    ['shower-faucets', 'Shower Faucets', 'faucets', { order: 2, filters: ['finish', 'mounting', 'brand'] }],
    ['bathtub-faucets', 'Bathtub Faucets', 'faucets', { order: 3, filters: ['finish', 'mounting', 'brand'] }],
    ['bidet-faucets', 'Bidet Faucets', 'faucets', { order: 4, filters: ['finish', 'mounting', 'brand'] }],
    ['sanitary-ware', 'Sanitary Ware', 'bathroom-equipment', { order: 2, menu_expand: true, tagline: 'Basins · WCs · bidets · baths · shower trays', intro: 'Basins, sanitaryware and baths treated as sculptural anchors within the wider material composition.', statement: 'Utility gains presence through proportion and colour.', detail: 'The collection moves beyond white as a default. Form, glaze, colour and installation are coordinated with furniture, surfaces and fittings so individual objects read as one resolved architectural system.', scope: ['Basins / WCs / Baths', 'Object to system', 'Residential / Hospitality', 'Gloss / Matt / Colour'], hero: A + 'reference/cielo-bath.webp', heroAlt: 'Coloured ceramic bathroom with integrated furniture', credit: 'Visual reference · Ceramica Cielo', img: A + 'products/teseo-02.webp', filters: ['mounting', 'material', 'finish', 'brand'], legacy: ['bath-ceramics'] }],
    ['wc', 'WC', 'sanitary-ware', { order: 1, intro: 'Wall-hung and floor-standing WCs, rimless where the supplier data supports it.', img: A + 'otis/product-otis4.webp', hero: A + 'otis/collection-12.webp', heroAlt: 'Otis wall-hung sanitaryware', credit: 'Supplier media · internal review', filters: ['mounting', 'finish', 'brand'] }],
    ['basins', 'Basins', 'sanitary-ware', { order: 2, intro: 'Countertop, wall-hung, freestanding and framework basins from the collections in the library.', img: A + 'otis/product-otis1.webp', hero: A + 'otis/collection-01.webp', heroAlt: 'Otis oval washbasin', credit: 'Supplier media · internal review', filters: ['mounting', 'material', 'finish', 'brand'] }],
    ['bidets', 'Bidets', 'sanitary-ware', { order: 3, intro: 'Wall-hung and back-to-wall bidets matched to their WC models.', img: A + 'otis/product-otis5.webp', hero: A + 'otis/collection-16.webp', heroAlt: 'Otis bidet', credit: 'Supplier media · internal review', filters: ['mounting', 'finish', 'brand'] }],
    ['bathtubs', 'Bathtubs', 'sanitary-ware', { order: 4, intro: 'Freestanding and framework bathtubs in ceramic and solid surface.', filters: ['mounting', 'material', 'finish', 'brand'] }],
    ['shower-trays', 'Shower Trays', 'sanitary-ware', { order: 5, intro: 'Floor-set and raised shower trays.', filters: ['material', 'finish', 'brand'] }],
    ['bathroom-furniture', 'Bathroom Furniture', 'bathroom-equipment', { order: 3, tagline: 'Vanities · storage · modular systems', intro: 'Vanities, storage and modular elements that bring order, tactility and domestic character to the bathroom.', statement: 'Storage becomes part of the architecture, not an afterthought.', detail: 'Furniture is coordinated around basin type, plumbing, lighting and daily routines. Lacquer, timber, metal and stone are composed with the room’s larger material palette to create a system that feels built in.', scope: ['Vanities / Cabinets / Shelves', 'Module to wall system', 'Bathroom / Dressing', 'Timber / Lacquer / Stone'], hero: A + 'reference/cielo-bath.webp', heroAlt: 'Integrated bathroom furniture and ceramic basin', credit: 'Visual reference · Ceramica Cielo', img: A + 'products/lineadacqua-01.webp', filters: ['material', 'finish', 'mounting', 'brand'], legacy: ['bath-furniture'] }],
    ['vanity-units', 'Vanity Units', 'bathroom-furniture', { order: 1, img: A + 'products/lineadacqua-01.webp', hero: A + 'products/lineadacqua-02.webp', heroAlt: 'Lineadacqua vanity', credit: 'Official imagery · antoniolupi', filters: ['material', 'finish', 'mounting', 'brand'] }],
    ['cabinets', 'Cabinets', 'bathroom-furniture', { order: 2, filters: ['material', 'finish', 'brand'] }],
    ['storage', 'Storage', 'bathroom-furniture', { order: 3, filters: ['material', 'finish', 'brand'] }],
    ['consoles', 'Consoles', 'bathroom-furniture', { order: 4, filters: ['material', 'finish', 'brand'] }],
    ['accessories', 'Accessories', 'bathroom-equipment', { order: 4, menu_expand: true, tagline: 'Rails · shelves · dispensers · finishing objects', intro: 'Accessories and finishing objects that extend one material and hardware language to every point of use.', statement: 'Completeness lives in the final five percent.', detail: 'Rails, hooks, shelves, dispensers and free-standing objects are edited as a coordinated family. Proportion and finish matter here: small inconsistencies are often the most visible in a calm interior.', scope: ['Rails / Hooks / Objects', 'Detail', 'Bathroom / Wellness', 'Matched metal finishes'], hero: A + 'reference/quadro-a14.jpg', heroAlt: 'Coordinated stainless steel bathroom complements', credit: 'Visual reference · QuadroDesign / A14', img: A + 'products/onyo-natural.webp', filters: ['material', 'finish', 'brand'], legacy: ['bath-complements'] }],
    ['towel-holders', 'Towel Holders', 'accessories', { order: 1, img: A + 'otis/product-otis2.webp', hero: A + 'otis/collection-02.webp', heroAlt: 'Otis basin with towel rail', credit: 'Supplier media · internal review', filters: ['material', 'finish', 'brand'] }],
    ['shelves', 'Shelves', 'accessories', { order: 2, img: A + 'otis/product-otis3.webp', hero: A + 'otis/collection-04.webp', heroAlt: 'Otis shelf', credit: 'Supplier media · internal review', filters: ['material', 'finish', 'brand'] }],
    ['soap-dispensers', 'Soap Dispensers', 'accessories', { order: 3, img: A + 'products/onyo-natural.webp', hero: A + 'products/onyo-dark.webp', heroAlt: 'ONYO dispenser', credit: 'Official imagery · Decor Walther', filters: ['material', 'finish', 'brand'] }],
    ['toilet-roll-holders', 'Toilet Roll Holders', 'accessories', { order: 4, filters: ['material', 'finish', 'brand'] }],
    ['mirrors', 'Mirrors', 'bathroom-equipment', { order: 5, menu_expand: true, tagline: 'Reflection · integrated light · atmosphere', intro: 'Reflective planes and integrated illumination that shape depth, atmosphere and the everyday ritual of the room.', statement: 'Reflection is a material. Light gives it dimension.', detail: 'The edit ranges from quiet frameless planes to sculptural and illuminated pieces. We consider face lighting, ambient glow, demisting, proportions and alignment with basins and furniture.', scope: ['Mirrors / Integrated light', 'Object to wall plane', 'Bathroom / Dressing', 'Clear / Tinted / Framed'], hero: A + 'hero-bath.webp', heroAlt: 'Atmospheric bathroom mirror and integrated lighting', credit: 'AFOI DELI prototype study · inspired by Antonio Lupi', img: A + 'products/collage-01.webp', filters: ['finish', 'mounting', 'brand'], legacy: ['mirrors-light'] }],
    ['standard-mirrors', 'Standard Mirrors', 'mirrors', { order: 1, img: A + 'products/collage-01.webp', hero: A + 'products/collage-02.webp', heroAlt: 'Collage mirrors', credit: 'Official imagery · antoniolupi', filters: ['finish', 'mounting', 'brand'] }],
    ['illuminated-mirrors', 'Illuminated Mirrors', 'mirrors', { order: 2, filters: ['finish', 'mounting', 'brand'] }],
    ['magnifying-mirrors', 'Magnifying Mirrors', 'mirrors', { order: 3, filters: ['finish', 'mounting', 'brand'] }],
    ['shower-panels', 'Shower Panels', 'bathroom-equipment', { order: 6, tagline: 'Glass · panels · spatial partitions', intro: 'Glass panels and enclosure systems that define wet space while preserving light, continuity and calm.', statement: 'A boundary can disappear without becoming incidental.', detail: 'The enclosure is resolved through glass tone, hardware finish, opening logic, drainage and junctions with the surrounding surfaces. The goal is spatial clarity, supported by details that perform quietly.', scope: ['Fixed / Sliding / Hinged', 'Panel to enclosure', 'Shower / Wet room', 'Clear / Fluted / Smoked'], hero: A + 'bath-wide.webp', heroAlt: 'Minimal glass shower enclosure in a stone bathroom', credit: 'AFOI DELI prototype study', img: A + 'bath-wide.webp', filters: ['finish', 'material', 'brand'], legacy: ['shower-enclosures'] }],
    ['radiators', 'Radiators', 'bathroom-equipment', { order: 7, tagline: 'Architectural heating · towel warmers', intro: 'Radiators and towel warmers specified as architectural elements: operation, orientation, column layout and finish resolved together.', filters: ['finish', 'brand'] }],

    ['kitchen', 'Kitchen', null, { order: 3, tagline: 'Systems · faucets · sinks', intro: 'Complete kitchens composed through plan, cabinetry, work surfaces, equipment and their relationship to the living space.', hero: A + 'landing-kitchen.jpg', heroAlt: 'Warm timber kitchen with copper pendants', credit: 'AFOI DELI prototype study', img: A + 'products/poetica-02.webp', world: 'Kitchens', route: 'Kitchens.dc.html' }],
    ['kitchen-systems', 'Kitchen Systems', 'kitchen', { order: 1, tagline: 'Cabinetry · worktops · living systems', intro: 'Complete kitchens composed through plan, cabinetry, work surfaces, equipment and their relationship to the living space.', statement: 'The kitchen is a material system at the centre of the plan.', detail: 'We begin with circulation and use, then build a palette across doors, worktops, handles, lighting and adjacent floors. Modular intelligence and material continuity allow the kitchen to belong to the architecture around it.', scope: ['Cabinetry / Islands / Worktops', 'Room system', 'Kitchen / Living', 'Timber / Lacquer / Stone'], hero: A + 'reference/scavolini-poetica.jpg', heroAlt: 'Poetica kitchen with architectural cabinetry and island', credit: 'Visual reference · Scavolini / Poetica', img: A + 'products/poetica-02.webp', filters: ['material', 'finish', 'brand'] }],
    ['kitchen-faucets', 'Kitchen Faucets', 'kitchen', { order: 2, tagline: 'Mixers · pull-outs · boiling & filtered water', intro: 'Kitchen mixers selected by reach, control and finish, coordinated with the sink and worktop material.', filters: ['finish', 'mounting', 'brand'] }],
    ['kitchen-sinks', 'Kitchen Sinks', 'kitchen', { order: 3, tagline: 'Steel · ceramic · composite bowls', intro: 'Sinks edited by material, bowl configuration and mounting, in step with the worktop.', filters: ['material', 'mounting', 'brand'] }],

    ['wellness', 'Wellness', null, { order: 4, tagline: 'Hammam · spa · sauna · outdoor showers', intro: 'Immersive shower, bathing and spa systems that turn water, temperature and light into a designed ritual.', statement: 'Wellbeing is spatial, sensory and technical at once.', detail: 'From rain systems and body jets to baths, steam and chromatic light, each system is planned around pressure, drainage, access and control. Technical coordination begins early so the experience remains effortless.', hero: A + 'products/cabanon-hero.webp', heroAlt: 'Effe Cabanon outdoor sauna', credit: 'Official imagery · Effe', img: A + 'products/cabanon-hero.webp', world: 'Wellness', legacy: ['wellness-water'] }],
    ['hammam', 'Hammam', 'wellness', { order: 1, tagline: 'Steam · stone · ritual', intro: 'Steam rooms and hammam systems planned around generation, ventilation, seating and surface.', filters: ['material', 'brand'] }],
    ['spa', 'Spa', 'wellness', { order: 2, tagline: 'Hydromassage · mini pools', intro: 'Hydromassage bathtubs and mini pools for residential and hospitality wellness areas.', filters: ['material', 'brand'] }],
    ['hydromassage-bathtubs', 'Hydromassage Bathtubs', 'spa', { order: 1, filters: ['material', 'brand'] }],
    ['mini-pools', 'Mini Pools', 'spa', { order: 2, filters: ['material', 'brand'] }],
    ['sauna', 'Sauna', 'wellness', { order: 3, tagline: 'Indoor · outdoor · timber & glass', intro: 'Indoor and outdoor saunas specified by heater, timber, glazing and control.', hero: A + 'products/cabanon-interior.webp', heroAlt: 'Effe Cabanon sauna interior', credit: 'Official imagery · Effe', img: A + 'products/cabanon-interior.webp', filters: ['material', 'brand'] }],
    ['outdoor-showers', 'Outdoor Showers', 'wellness', { order: 4, tagline: 'Garden · pool · terrace', intro: 'Freestanding and wall-mounted outdoor showers in weather-resistant finishes.', filters: ['finish', 'material', 'brand'] }],
  ];
  const nodes = {}; const legacy = {};
  NODES.forEach(([slug, name, parent, m]) => { nodes[slug] = Object.assign({ slug, name, parent, children: [], filters: [] }, m); (m.legacy || []).forEach((l) => { legacy[l] = slug; }); });
  Object.values(nodes).forEach((n) => { if (n.parent) nodes[n.parent].children.push(n.slug); });
  Object.values(nodes).forEach((n) => {
    const chain = []; let c = n; while (c) { chain.unshift(c); c = c.parent ? nodes[c.parent] : null; }
    n.level = chain.length; n.path = '/' + chain.map((x) => x.slug).join('/') + '/'; n.ancestors = chain.slice(0, -1).map((x) => x.slug); n.root = chain[0].slug; n.world = nodes[n.root].world;
    n.children.sort((a, b) => nodes[a].order - nodes[b].order);
  });
  const node = (slug) => nodes[slug] || nodes[legacy[slug]] || null;
  const descendants = (slug) => { const out = [slug]; (nodes[slug] ? nodes[slug].children : []).forEach((c) => out.push(...descendants(c))); return out; };

  // ---------- collections ----------
  // signature = record in assets/products.js reused for copy, gallery and downloads
  const COLLECTIONS = [
    { slug: 'sensiterre', name: 'SensiTerre', brand: 'Florim', type: 'ceramic-surfaces', types: ['ceramic-surfaces'], layout: 'standard', configurator: true, route: 'Collection SensiTerre.dc.html', hero: A + 'reference/florim-sensiterre.webp', signature: 'sensiterre', look: ['stone', 'terracotta'], status: 'published' },
    { slug: 'otis', name: 'Otis', brand: 'Ceramica Cielo', type: 'sanitary-ware', types: ['sanitary-ware', 'accessories'], layout: 'standard', configurator: true, route: 'Collection Otis.dc.html', hero: A + 'otis/collection-01.webp', designer: 'Andrea Parisio · Giuseppe Pezzano', status: 'evidence-linked' },
    { slug: 'i-catini', name: 'I Catini', brand: 'Ceramica Cielo', type: 'sanitary-ware', types: ['sanitary-ware', 'bathroom-furniture', 'mirrors'], layout: 'standard', configurator: true, route: 'Collection I Catini.dc.html', hero: A + 'reference/cielo-bath.webp', status: 'evidence-linked' },
    { slug: 'pan-s', name: 'Pan S', brand: 'Zucchetti', type: 'faucets', types: ['faucets'], layout: 'standard', configurator: false, hero: null, intro: 'Zucchetti’s Pan S family. One model, ZPA551, is currently resolved in the library with its twelve finish-specific SKUs.', status: 'evidence-linked' },
    { slug: 'elements', name: 'Elements', brand: 'Tubes', type: 'radiators', types: ['radiators'], layout: 'standard', configurator: false, hero: A + 'hospitality-wide.webp', heroCredit: 'AFOI DELI spatial reference · placeholder', intro: 'Tubes’ Elements collection of architectural radiators. SOHO is the product currently resolved in the library.', status: 'evidence-linked' },
    { slug: 'grande', name: 'Grande', brand: 'Marazzi', type: 'ceramic-surfaces', types: ['ceramic-surfaces'], layout: 'standard', signature: 'grande', format: ['large-format'], look: ['marble', 'stone'], status: 'published' },
    { slug: 'sensicolore', name: 'SensiColore', brand: 'Florim', type: 'small-format-decorative-tiles', types: ['small-format-decorative-tiles'], layout: 'standard', signature: 'sensicolore', look: ['decorative'], status: 'published' },
    { slug: 'il-secolare', name: 'Il Secolare', brand: 'Original Parquet', type: 'wooden-floors', types: ['wooden-floors'], layout: 'standard', signature: 'il-secolare', material: ['oak'], status: 'published' },
    { slug: 'lineadacqua', name: 'Lineadacqua', brand: 'antoniolupi', type: 'vanity-units', types: ['vanity-units'], layout: 'standard', signature: 'lineadacqua', status: 'published' },
    { slug: 'collage', name: 'Collage', brand: 'antoniolupi', type: 'standard-mirrors', types: ['standard-mirrors'], layout: 'standard', signature: 'collage', status: 'published' },
    { slug: 'poetica', name: 'Poetica', brand: 'Scavolini', type: 'kitchen-systems', types: ['kitchen-systems'], layout: 'standard', signature: 'poetica', status: 'published' },
    { slug: 'tally', name: 'Tally', brand: 'Mutina', type: 'sunbreaks', types: ['sunbreaks'], layout: 'standard', signature: 'tally', material: ['terracotta'], application: ['outdoor'], status: 'published' },
    { slug: 'opificio', name: 'Opificio', brand: 'Opificio', type: 'architectural-surfaces', types: ['architectural-surfaces'], layout: 'editorial', hero: A + 'residence-wide.webp', heroCredit: 'AFOI DELI prototype study · placeholder', intro: 'Editorial collection · supplier content pending.', status: 'draft' },
    { slug: 'euval', name: 'Euval', brand: 'Euval', type: 'natural-terrazzo', types: ['natural-terrazzo'], layout: 'editorial', hero: A + 'retail-wide.webp', heroCredit: 'AFOI DELI prototype study · placeholder', intro: 'Editorial collection · supplier content pending.', status: 'draft' },
    // stub collections: link targets for products whose collection has no record yet; excluded from grids, archives and search
    { slug: 'teseo', name: 'Teseo', brand: 'Ceramica Cielo', type: 'basins', types: ['basins'], layout: 'standard', intro: 'Collection record pending — created so Teseo 75 resolves its collection.', status: 'stub' },
    { slug: 'ffqt', name: 'FFQT', brand: 'QuadroDesign', type: 'basin-faucets', types: ['basin-faucets'], layout: 'standard', intro: 'Collection record pending — created so FFQT 21 51T resolves its collection.', status: 'stub' },
    { slug: 'onyo', name: 'ONYO', brand: 'Decor Walther', type: 'soap-dispensers', types: ['soap-dispensers'], layout: 'standard', intro: 'Collection record pending — created so ONYO SSP resolves its collection.', status: 'stub' },
  ];
  const collections = {}; COLLECTIONS.forEach((c) => { collections[c.slug] = c; });

  // ---------- products (static part) ----------
  const FS = { ceramic25: { role: 'body', finish_set: 'Cielo ceramic (25)', key: 'ceramic_25' }, marble3: { role: 'top', finish_set: 'Marble tops (3)', key: 'marble_3' }, metal11: { role: 'frame', finish_set: 'Metal frame (11)', key: 'metal_11' }, ceramic27: { role: 'body', finish_set: 'Cielo ceramic (27)', key: 'ceramic_full_27' }, sanitary21: { role: 'body', finish_set: 'Cielo sanitary (21)', key: 'sanitary_21' }, rail10: { role: 'body', finish_set: 'Towel rail metal (10)', key: 'towel_rail_10' }, white: { role: 'body', finish_set: 'Glossy white only', key: null } };
  const CIELO_SETS = [FS.ceramic25, FS.marble3, FS.metal11];
  const icat = (slug, name, dims, type, mounting, sets, note) => ({ slug, name, brand: 'Ceramica Cielo', collection: 'i-catini', type, mounting, material: ['ceramic'], dims, finish_sets: sets || CIELO_SETS, img: A + 'reference/cielo-bath.webp', imgAlt: 'Ceramica Cielo I Catini bathroom setting', imgCredit: 'Official imagery · Ceramica Cielo', source: 'https://www.ceramicacielo.it/en/collections/i%2Bcatini/1', status: 'evidence-linked', note, configureRoute: 'Collection I Catini.dc.html#' + slug.replace(/^catini-/, '') });
  const PRODUCTS = [
    { slug: 'teseo-75', name: 'Teseo 75', brand: 'Ceramica Cielo', collection: 'teseo', type: 'basins', mounting: ['wall-hung'], material: ['ceramic'], signature: 'teseo-75', status: 'published' },
    { slug: 'ffqt-21-51t', name: 'FFQT 21 51T', brand: 'QuadroDesign', collection: 'ffqt', type: 'basin-faucets', mounting: ['deck-mounted'], material: ['steel'], signature: 'ffqt-21-51t', status: 'published' },
    { slug: 'cabanon', name: 'Cabanon', brand: 'Effe', type: 'sauna', mounting: ['freestanding'], material: ['wood'], signature: 'cabanon', status: 'published' },
    { slug: 'onyo-ssp', name: 'ONYO SSP', brand: 'Decor Walther', collection: 'onyo', type: 'soap-dispensers', material: ['wood'], signature: 'onyo-ssp', status: 'published' },
    { slug: 'zpa551', name: 'ZPA551', brand: 'Zucchetti', collection: 'pan-s', type: 'basin-faucets', mounting: ['deck-mounted'], material: ['brass'], route: 'Collection Pan S ZPA551.dc.html', variantsNote: '12 finish SKUs · ZPA551.{code}', status: 'evidence-linked' },
    { slug: 'soho', name: 'SOHO', brand: 'Tubes', collection: 'elements', type: 'radiators', mounting: ['wall-mounted'], material: ['steel'], route: 'Collection SOHO.dc.html', configurator: true, status: 'evidence-linked' },
    // Otis components (linked from Otis models via components[])
    { slug: 'otis-pedestal-smooth', name: 'Otis smooth pedestal', article: 'OTCOL', brand: 'Ceramica Cielo', collection: 'otis', type: 'basins', group: 'component', material: ['ceramic'], finish_sets: [FS.ceramic27], img: A + 'otis/product-otis2.webp', imgCredit: 'Supplier media · internal review', note: 'Required component of the smooth-pedestal basin system.', status: 'evidence-linked' },
    { slug: 'otis-pedestal-twin', name: 'Otis twin pedestal', article: 'OTCOLD', brand: 'Ceramica Cielo', collection: 'otis', type: 'basins', group: 'component', material: ['ceramic'], finish_sets: [FS.ceramic27], img: A + 'otis/product-otis3.webp', imgCredit: 'Supplier media · internal review', note: 'Required component of the twin-pedestal basin system.', status: 'evidence-linked' },
    { slug: 'otis-seat-cover', name: 'Otis WC seat and cover · thermosetting', article: 'CPVOTT', brand: 'Ceramica Cielo', collection: 'otis', type: 'wc', group: 'component', finish_sets: [FS.white], img: A + 'otis/product-otis4.webp', imgCredit: 'Supplier media · internal review', note: 'Compatible accessory · requiredness unresolved in supplier data.', status: 'evidence-linked' },
    { slug: 'otis-seat-cover-soft-close', name: 'Otis WC seat and cover · soft-close', article: 'CPVOTTF', brand: 'Ceramica Cielo', collection: 'otis', type: 'wc', group: 'component', finish_sets: [FS.sanitary21], img: A + 'otis/product-otis4.webp', imgCredit: 'Supplier media · internal review', note: 'Compatible accessory · requiredness unresolved in supplier data.', status: 'evidence-linked' },
    { slug: 'otis-towel-rail-left', name: 'Otis towel rail · left', article: 'OTPLSX', brand: 'Ceramica Cielo', collection: 'otis', type: 'towel-holders', material: ['brass'], finish_sets: [FS.rail10], img: A + 'otis/product-otis1.webp', imgCredit: 'Supplier media · internal review', note: 'Optional on basin models · combination rules need QA.', doc: A + 'docs/otis/OTLS_OTLSSF_OTPLSX_OTPLDX.pdf', status: 'evidence-linked' },
    { slug: 'otis-towel-rail-right', name: 'Otis towel rail · right', article: 'OTPLDX', brand: 'Ceramica Cielo', collection: 'otis', type: 'towel-holders', material: ['brass'], finish_sets: [FS.rail10], img: A + 'otis/product-otis1.webp', imgCredit: 'Supplier media · internal review', note: 'Optional on basin models · combination rules need QA.', doc: A + 'docs/otis/OTLS_OTLSSF_OTPLSX_OTPLDX.pdf', status: 'evidence-linked' },
    // I Catini — 9 evidenced washbasin models + sanitaryware, baths, shower tray
    icat('catini-tiberio', 'Tiberio', '56 × 48 × 85 h cm', 'basins', ['floor-standing'], CIELO_SETS, 'Framework basin · component-configurable'),
    icat('catini-rett80', 'Catino Rettangolare 80', '80 × 54 × 83 h cm', 'basins', ['floor-standing'], CIELO_SETS, 'Framework basin · 80 cm model'),
    icat('catini-round', 'Catino Round', 'Ø 50 × 83 h cm', 'basins', ['floor-standing'], CIELO_SETS, 'Framework basin · round'),
    icat('catini-oval', 'Catino Ovale', '70 × 50 × 83 h cm', 'basins', ['floor-standing'], CIELO_SETS, 'Framework basin · oval'),
    icat('catini-double', 'Catino Doppio with drawer', '110 × 54 × 83 h cm', 'basins', ['floor-standing'], CIELO_SETS, 'Double washbasin · drawer version'),
    icat('catini-rett110', 'Catino Rettangolare with shelf', '110 × 54 × 83 h cm', 'basins', ['floor-standing'], CIELO_SETS, 'Framework basin · shelf version'),
    icat('catini-top45', 'Round on top bowl Catino 45', '45 × 45 × 16 h cm', 'basins', ['countertop'], [FS.ceramic25], 'Countertop bowl · 45 cm'),
    icat('catini-top55', 'Oval on top bowl Catino 55', '55 × 42 × 16 h cm', 'basins', ['countertop'], [FS.ceramic25], 'Countertop bowl · 55 cm'),
    icat('catini-top65', 'Oval on top bowl Catino 65', '65 × 44 × 16 h cm', 'basins', ['countertop'], [FS.ceramic25], 'Countertop bowl · 65 cm'),
    Object.assign(icat('catini-wc-wall-hung', 'Catino wall-hung WC — rimless', 'Per current data sheet', 'wc', ['wall-hung'], [FS.ceramic25], 'Rimless · see data sheet'), { configureRoute: 'Draft Model Catino WC.dc.html' }),
    icat('catini-bidet-wall-hung', 'Wall-hung one-hole bidet Catino', 'Per current data sheet', 'bidets', ['wall-hung'], [FS.ceramic25], 'One tap hole · see data sheet'),
    Object.assign(icat('ofelia-framework', 'Ofelia Solid Surface bathtub with framework', 'Per current data sheet', 'bathtubs', ['freestanding'], [{ role: 'body', finish_set: 'Solid Surface', key: null }], 'With metal framework'), { material: ['solid-surface'] }),
    Object.assign(icat('ofelia', 'Ofelia Solid Surface bathtub', 'Per current data sheet', 'bathtubs', ['freestanding'], [{ role: 'body', finish_set: 'Solid Surface', key: null }], 'Without framework'), { material: ['solid-surface'] }),
    Object.assign(icat('ottavia-framework', 'Ottavia Solid Surface bathtub with framework', 'Per current data sheet', 'bathtubs', ['freestanding'], [{ role: 'body', finish_set: 'Solid Surface', key: null }], 'With metal framework'), { material: ['solid-surface'] }),
    Object.assign(icat('ottavia', 'Ottavia Solid Surface bathtub', 'Per current data sheet', 'bathtubs', ['freestanding'], [{ role: 'body', finish_set: 'Solid Surface', key: null }], 'Without framework'), { material: ['solid-surface'] }),
    icat('augusto', 'Augusto shower tray', 'Per current data sheet', 'shower-trays', ['floor-set'], [FS.ceramic25], 'See data sheet'),
  ];
  PRODUCTS.forEach((p) => { p.route = p.route || PROD + '#' + p.slug; p.mounting = p.mounting || []; p.material = p.material || []; p.finish_sets = p.finish_sets || []; p.finishSets = p.finish_sets.map((f) => f.role + ' · ' + f.finish_set); });

  // Otis models come from assets/otis-data.js (evidence pack); merged lazily
  const OTIS_TYPE = { Washbasin: 'basins', 'Freestanding washbasin system': 'basins', WC: 'wc', Bidet: 'bidets', Shelf: 'shelves' };
  const OTIS_MOUNT = { 'Countertop / wall-hung': ['countertop', 'wall-hung'], 'Freestanding pedestal': ['freestanding'], 'Freestanding twin pedestal': ['freestanding'], 'Wall-hung': ['wall-hung'], 'Back-to-wall floor-mounted': ['floor-standing'], 'Basin-mounted': [] };
  const OTIS_COMPONENTS = {
    'smooth-pedestal': [['otis-pedestal-smooth', 'required'], ['otis-towel-rail-left', 'optional'], ['otis-towel-rail-right', 'optional']],
    'twin-pedestal': [['otis-pedestal-twin', 'required'], ['otis-towel-rail-left', 'optional'], ['otis-towel-rail-right', 'optional']],
    'oval-basin': [['otis-towel-rail-left', 'optional'], ['otis-towel-rail-right', 'optional'], ['shelf-semicircular', 'optional'], ['shelf-round', 'optional']],
    'wc-wall-hung': [['otis-seat-cover', 'unresolved'], ['otis-seat-cover-soft-close', 'unresolved']],
    'wc-back-to-wall': [['otis-seat-cover', 'unresolved'], ['otis-seat-cover-soft-close', 'unresolved']],
  };
  let cache = null;
  const allProducts = () => {
    const O = window.AFOI_OTIS;
    if (cache && cache.withOtis === !!O) return cache.list;
    const otis = O ? O.models.map((m) => ({
      slug: 'otis-' + m.id, otisId: m.id, name: m.title, brand: 'Ceramica Cielo', collection: 'otis', type: OTIS_TYPE[m.type] || 'basins', mounting: OTIS_MOUNT[m.installation] || [],
      material: m.type === 'Shelf' ? ['ceramic', 'iroko'] : ['ceramic'], dims: m.dims, weight: m.weight, articles: m.articles, img: m.img, imgCredit: 'Supplier media · internal review',
      finish_sets: [{ role: 'body', finish_set: m.bodySet === 'sanitary_21' ? 'Cielo sanitary (21)' : 'Cielo ceramic (27)', key: m.bodySet }].concat(m.type === 'Shelf' ? [{ role: 'body', finish_set: 'Iroko', key: null }] : []), finishSets: [],
      route: 'Otis Product.dc.html#' + m.id, source: m.source, status: 'evidence-linked',
      components: (OTIS_COMPONENTS[m.id] || []).map(([s, rel]) => ({ slug: s.indexOf('otis-') === 0 ? s : 'otis-' + s, relation: rel })),
    })) : [];
    otis.forEach((p) => { p.finishSets = p.finish_sets.map((f) => f.role + ' · ' + f.finish_set); });
    cache = { withOtis: !!O, list: PRODUCTS.concat(otis) };
    return cache.list;
  };
  const product = (slug) => allProducts().find((p) => p.slug === slug) || null;
  const signature = (slug) => (window.AFOI_SIGNATURE_PRODUCTS || []).find((p) => p.slug === slug) || null;
  const isSignatureCollection = (slug) => !!COLLECTIONS.find((c) => c.signature === slug);

  // ---------- routes ----------
  const qs = (o) => Object.keys(o || {}).filter((k) => o[k] !== undefined && o[k] !== '' && o[k] !== null).map((k) => k + '=' + encodeURIComponent(o[k])).join('&');
  const slugify = (s) => String(s || '').toLowerCase().replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const route = {
    product: (slug) => { const p = product(slug); return enc(p && p.route ? p.route : PROD + '#' + slug); },
    collection: (slug) => { const c = collections[slug]; return enc(c && c.route ? c.route : COLL + '#' + slug); },
    category: (slug, params) => { const n = node(slug); if (!n) return enc('Collections.dc.html'); if (n.route && !params) return enc(n.route); const q = qs(params); return enc(CAT) + '#' + n.slug + (q ? '?' + q : ''); },
    brand: (name) => (window.AFOI_BRAND_HREF ? window.AFOI_BRAND_HREF(name) : enc('Brand Profile.dc.html') + '#' + slugify(name)),
    contact: (ctx) => enc('Contact.dc.html') + '#' + qs(ctx),
    root: () => enc('Collections.dc.html'),
    collectionArchive: () => enc('Collection Archive.dc.html'),
    productArchive: (params) => enc('Product Index.dc.html') + (params ? '#' + qs(params) : ''),
    search: (params) => enc('Search.dc.html') + (params ? '#' + qs(params) : ''),
    url: { product: (s) => '/product/' + s + '/', collection: (s) => '/collection/' + s + '/', brand: (n) => '/brand/' + slugify(n) + '/', category: (s) => { const n = node(s); return n ? n.path : '/products/'; }, productArchive: '/products/all/', collectionArchive: '/collection/', search: '/search/?q=' },
  };

  // ---------- queries ----------
  const live = (r) => r.status !== 'stub';
  const listed = () => allProducts().filter(live);
  const listedCollections = () => COLLECTIONS.filter(live);
  const productsIn = (slug) => { const n = node(slug); if (!n) return []; const set = descendants(n.slug); return listed().filter((p) => set.includes(p.type)); };
  const collectionsIn = (slug) => { const n = node(slug); if (!n) return []; const set = descendants(n.slug); return listedCollections().filter((c) => (c.types || [c.type]).some((t) => set.includes(t))); };
  const productsFor = (collectionSlug) => listed().filter((p) => p.collection === collectionSlug);
  const byBrand = (name) => { const k = slugify(name); return { products: listed().filter((p) => slugify(p.brand) === k), collections: listedCollections().filter((c) => slugify(c.brand) === k) }; };
  // 6. product_type.image fallback chain: term image → parent image → first product image → placeholder
  const PLACEHOLDER = A + 'placeholder-category.png';
  const imageFor = (slug) => {
    const n = node(slug); if (!n) return { src: PLACEHOLDER, alt: 'Image pending', source: 'placeholder', credit: 'Image pending' };
    if (n.img) return { src: n.img, alt: n.heroAlt || n.name, source: 'term', credit: n.credit || '' };
    let p = n.parent ? nodes[n.parent] : null;
    while (p) { if (p.img) return { src: p.img, alt: p.heroAlt || p.name, source: 'parent', credit: 'Image inherited from ' + p.name }; p = p.parent ? nodes[p.parent] : null; }
    const first = productsIn(n.slug).map((x) => ({ x, sig: x.signature ? signature(x.signature) : null })).find((o) => o.sig || o.x.img);
    if (first) return { src: first.sig ? first.sig.gallery[0][0] : first.x.img, alt: first.x.name, source: 'product', credit: 'Image from first product · ' + first.x.name };
    return { src: PLACEHOLDER, alt: 'Image pending', source: 'placeholder', credit: 'Image pending · product_type.image' };
  };
  // v1.2 — product_type.hero_image on any term referenced by site.hero_terms[] (L1 or L2); falls back to the term image chain
  const HERO_IMAGES = { surfaces: [A + 'landing-surfaces.jpg', 'Terracotta architectural blocks'], 'sanitary-ware': [A + 'landing-bath.jpg', 'Blue ceramic bathroom with timber walls'], faucets: [A + 'landing-kitchens.jpg', 'Metal faucet handles in mixed finishes'], kitchen: [A + 'landing-kitchen.jpg', 'Warm timber kitchen with copper pendants'], wellness: [A + 'products/cabanon-hero.webp', 'Effe Cabanon outdoor sauna'] };
  Object.keys(HERO_IMAGES).forEach((slug) => { if (nodes[slug]) { nodes[slug].hero_image = HERO_IMAGES[slug][0]; nodes[slug].hero_image_alt = HERO_IMAGES[slug][1]; } });
  const heroImageFor = (slug) => { const n = node(slug); if (n && n.hero_image) return { src: n.hero_image, alt: n.hero_image_alt || n.name, source: 'hero_image' }; const f = imageFor(slug); return { src: f.src, alt: f.alt, source: 'image → ' + f.source }; };
  // v1.2 — collection.hero_image optional for stub records: first published product gallery[0] → site placeholder
  const collectionImageFor = (slug) => {
    const c = collections[slug]; if (!c) return { src: PLACEHOLDER, alt: 'Image pending', credit: 'Image pending', source: 'placeholder' };
    const sig = c.signature ? signature(c.signature) : null;
    if (sig) return { src: sig.gallery[0][0], alt: sig.gallery[0][1], credit: sig.gallery[0][2], source: 'hero_image' };
    if (c.hero) return { src: c.hero, alt: c.name, credit: c.heroCredit || '', source: 'hero_image' };
    const first = productsFor(slug).map((p) => ({ p, s: p.signature ? signature(p.signature) : null })).find((o) => o.s || o.p.img);
    if (first) return { src: first.s ? first.s.gallery[0][0] : first.p.img, alt: first.s ? first.s.gallery[0][1] : first.p.name, credit: 'Image from first product · ' + first.p.name, source: 'product' };
    return { src: PLACEHOLDER, alt: 'Image pending', credit: 'Image pending · collection.hero_image', source: 'placeholder' };
  };
  const crumbs = (slug) => { const n = node(slug); return n ? n.ancestors.concat([n.slug]).map((s) => ({ slug: s, name: nodes[s].name, href: route.category(s), path: nodes[s].path })) : []; };
  const label = (tax, term) => String(term || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  // site options (ACF options page): ordered term relationships for the home page
  const SITE = {
    hero_terms: ['surfaces', 'sanitary-ware', 'faucets', 'kitchen', 'wellness'],
    home_categories: ['ceramic-surfaces', 'sanitary-ware', 'small-format-decorative-tiles', 'wooden-floors', 'faucets', 'shower-panels', 'bathroom-furniture', 'mirrors', 'accessories', 'radiators', 'wellness', 'kitchen-systems', 'sunbreaks'],
    // tile span rhythm is positional (3,3,2,2,2 …; a trailing group of three spans 3,3,3), not stored
    tileSpan: (i, total) => { const r = i % 5; const remaining = total - (i - r); if (remaining === 3) return 2; if (remaining === 4) return 3; if (remaining === 1) return 6; return r < 2 ? 3 : 2; },
  };
  // navigation helpers (Phase 2): menu tree from the taxonomy, L1 of any term, facet terms with listed() counts
  const menuTree = () => Object.values(nodes).filter((n) => !n.parent).sort((a, b) => a.order - b.order).map((r) => ({ slug: r.slug, name: r.name, href: route.category(r.slug), items: Object.values(nodes).filter((n) => n.parent === r.slug).sort((a, b) => a.order - b.order).map((n) => ({ slug: n.slug, name: n.name, href: route.category(n.slug), count: productsIn(n.slug).length, editorial: !!n.editorial, sub: n.menu_expand ? (n.children || []).map((s) => ({ slug: s, name: nodes[s].name, href: route.category(s) })) : [] })) }));
  const l1Of = (slug) => { const n = node(slug); return n ? (n.root || n.slug) : ''; };
  const facetTerms = (slug, tax, pool) => { const items = pool || productsIn(slug); const counts = {}; items.forEach((p) => { const v = p[tax === 'mounting' ? 'mounting' : tax]; (Array.isArray(v) ? v : (v ? [v] : [])).forEach((t) => { counts[t] = (counts[t] || 0) + 1; }); }); return Object.keys(counts).sort().map((t) => ({ slug: t, label: label(tax, t), count: counts[t] })); };
  window.AFOI_CATALOG = {
    menuTree, l1Of, facetTerms,
    site: SITE, imageFor, heroImageFor, collectionImageFor, live,
    nodes, node, roots: Object.values(nodes).filter((n) => !n.parent).sort((a, b) => a.order - b.order).map((n) => n.slug),
    l2: () => Object.values(nodes).filter((n) => n.level === 2).sort((a, b) => (nodes[a.parent].order - nodes[b.parent].order) || (a.order - b.order)),
    descendants, crumbs, collections: COLLECTIONS, listedCollections, collection: (s) => collections[s] || null, products: allProducts, listed, product, signature, isSignatureCollection,
    productsIn, collectionsIn, productsFor, byBrand, route, qs, slugify, label,
    FACET_LABELS: { look: 'Look', format: 'Format', thickness: 'Thickness', surface: 'Surface', finish: 'Finish', application: 'Application', mounting: 'Installation', material: 'Material', brand: 'Brand' },
  };
})();
