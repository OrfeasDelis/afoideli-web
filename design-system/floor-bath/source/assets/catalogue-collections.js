(() => {
  const root = document.querySelector('[data-catalogue-page], [data-pilot-page]');
  if (!root) return;

  const qs = new URLSearchParams(location.search);
  const key = (qs.get('collection') || 'sensiterre').toLowerCase();
  const pageMeta = {
    sensiterre: ['SensiTerre by Florim', 'A complete SensiTerre collection view with valid porcelain, wall-product, composition and trim configurations.'],
    zpa551: ['Pan S / ZPA551 by Zucchetti', 'Explore ZPA551 finish-specific states, model information, product media and technical downloads.'],
    icatini: ['I Catini by Ceramica Cielo', 'Explore the complete I Catini family and configure component-aware washbasin model states.'],
    soho: ['Elements / SOHO by Tubes', 'A guided SOHO collection view with valid operation and layout rules plus technical resources.']
  };
  const activeMeta = pageMeta[key] || pageMeta.sensiterre;
  document.title = `${activeMeta[0]} — AFOI DELI`;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = activeMeta[1];

  function syncQuery(values) {
    const url = new URL(window.location.href);
    Object.entries(values).forEach(([name, value]) => {
      if (value === undefined || value === null || value === '') url.searchParams.delete(name);
      else url.searchParams.set(name, value);
    });
    window.history.replaceState({}, '', url);
  }

  const florimGallery = [
    ['assets/reference/florim-sensiterre.webp','SensiTerre architectural setting','AFOI DELI collection reference'],
    ['assets/products/sensiterre-02.webp','SensiTerre material view','Florim collection photography'],
    ['assets/products/sensiterre-grana.webp','SensiTerre Grana detail','Florim collection photography'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/88cc1cd8-9d5d-4912-99e7-fff5363ea2fc/image/01.jpg?format=webp&q=75&w=3840','SensiTerre environment 01','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/14f20f3c-3fab-407d-943c-f28690de4aad/image/02.jpg?format=webp&q=75&w=3840','SensiTerre environment 02','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/702d0048-28cc-4510-a755-26ab2c97acab/image/04.jpg?format=webp&q=75&w=3840','SensiTerre environment 04','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/d1fb4499-9919-4cda-b001-7419a4a1801c/image/05.jpg?format=webp&q=75&w=3840','SensiTerre environment 05','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/a1ee287e-e09d-4681-98c3-ed977f1ea4af/image/06.jpg?format=webp&q=75&w=3840','SensiTerre environment 06','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/919c3ea2-f74b-4dd7-b722-f5673f6a9770/image/08.jpg?format=webp&q=75&w=3840','SensiTerre environment 08','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/eca35bd5-fc8b-4e9f-ae63-ad118bed343d/image/09.jpg?format=webp&q=75&w=3840','SensiTerre environment 09','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/bd99631b-57d5-4651-bb47-7d2345d91ff8/image/F1_Intreccio%2520rosato%2520amaranto_sabbia%2520120x120_Listello%2520naturale%2520rosato_Naturale%2520rosato%252060x120_3.jpg?format=webp&q=75&w=3840','Intreccio composition','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/6528670c-df78-4c4c-ac44-719c98330060/image/10.jpg?format=webp&q=75&w=3840','SensiTerre environment 10','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/1c9db0fe-e61e-4849-983a-fdf192c9a06e/image/11.jpg?format=webp&q=75&w=3840','SensiTerre environment 11','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/e011e6e9-cc90-49d8-b3f4-5c55a4179e8e/image/12.jpg?format=webp&q=75&w=3840','SensiTerre environment 12','Official Florim remote asset'],
    ['https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/30400095-1f9b-41f7-a3f2-c8bd7a15febc/image/13.jpg?format=webp&q=75&w=3840','SensiTerre environment 13','Official Florim remote asset']
  ];

  const tileColors = {
    Cotone:'#d7cfc1', Sabbia:'#c8b49a', Rosato:'#bd8c82', Mattone:'#9c624d', Amaranto:'#6f3d3d', Carbone:'#3b3a38'
  };
  const tileVariants = [];
  const matteSizes = ['120×120','60×120','80×80','60×60','30×60','15×30','20×20','22×20'];
  const matteCodes = {
    Cotone:['781530','781483','781524','781499','781505','781783','781792','781804'],
    Sabbia:['781531','781484','781525','781500','781507','781853','781793','781806'],
    Rosato:['781532','781485','781526','781501','781508','781784','781794','781805'],
    Mattone:['781533','781486','781527','781502','781509','781785','781795','781807'],
    Amaranto:['781534','781487','781528','781503','781510','781786','781796','781808'],
    Carbone:['781535','781488','781529','781504','781511','781787','781797','781809']
  };
  Object.entries(matteCodes).forEach(([colour,codes]) => codes.forEach((code,i) => tileVariants.push({colour,surface:'Matte R10',size:matteSizes[i],thickness:'9 mm',rating:'R10',application:'Floor / Wall',code})));

  const grana9Sizes = ['120×120','120×120','60×120','60×120','60×60','30×60','15×30','20×20','22×20'];
  const grana9Thickness = ['9 mm','20 mm','9 mm','20 mm','9 mm','9 mm','9 mm','9 mm','9 mm'];
  const granaCodes = {
    Cotone:['781536','781542','781489','781548','781512','781518','781788','781798','781810'],
    Sabbia:['781537','781543','781490','781549','781513','781519','781855','781799','781812'],
    Rosato:['781538','781544','781491','781550','781514','781520','781854','781800','781811'],
    Mattone:['781539','781546','781492','781551','781515','781521','781789','781801','781813'],
    Amaranto:['781540',null,'781493',null,'781516','781522','781790','781802','781814'],
    Carbone:['781541',null,'781494',null,'781517','781523','781791','781803','781815']
  };
  Object.entries(granaCodes).forEach(([colour,codes]) => codes.forEach((code,i) => { if(code) tileVariants.push({colour,surface:'Grana Grip R11',size:grana9Sizes[i],thickness:grana9Thickness[i],rating:'R11',application:'Floor / Wall',code}); }));

  const grana6Codes = {
    Cotone:['782422','782416','782410'], Sabbia:['782423','782417','782411'], Rosato:['782424','782418','782412'],
    Mattone:['782425','782419','782413'], Amaranto:['782426','782420','782414'], Carbone:['782427','782421','782415']
  };
  const grana6Sizes = ['120×240','120×120','60×120'];
  Object.entries(grana6Codes).forEach(([colour,codes]) => codes.forEach((code,i) => tileVariants.push({colour,surface:'Grana Matte R10',size:grana6Sizes[i],thickness:'6 mm',rating:'R10',application:'Floor / Wall',code})));
  [['Sabbia','Rigatino R10','781497','Floor / Wall'],['Mattone','Rigatino R10','781498','Floor / Wall'],['Sabbia','Cannettato','781495','Wall'],['Mattone','Cannettato','781496','Wall']].forEach(v => tileVariants.push({colour:v[0],surface:v[1],size:'60×120',thickness:'9 mm',rating:v[1].includes('R10')?'R10':'—',application:v[3],code:v[2]}));

  const brick = {
    Cotone:['787112','787174','787180'], Sabbia:['787113','787175','787181'], Rosato:['787114','787176','787182'],
    Mattone:['787115','787177','787183'], Amaranto:['787117','787178','787184'], Carbone:['787118','787179','787185']
  };
  const compositions = [
    ['Listello','Rosato','30×30','781828'],['Listello','Mattone','30×30','781829'],['Listello','Amaranto','30×30','781830'],['Listello','Carbone','30×30','781831'],
    ['Intreccio','Cotone + Mattone','30×30','781836'],['Intreccio','Mattone + Cotone','30×30','781837'],['Intreccio','Rosato + Amaranto','30×30','781838'],['Intreccio','Amaranto + Rosato','30×30','781839'],
    ['Spina','Rosato','23×44','781824'],['Spina','Mattone','23×44','781825'],['Spina','Amaranto','23×44','781826'],['Spina','Carbone','23×44','781827'],
    ['Tappeto','Cotone + Mattone','55×32','781832'],['Tappeto','Mattone + Cotone','55×32','781833'],['Tappeto','Rosato + Amaranto','55×32','781834'],['Tappeto','Amaranto + Rosato','55×32','781835'],
    ['Cubo','Cotone + Rosato + Mattone','37×46','781840'],['Cubo','Rosato + Amaranto + Carbone','37×46','781841'],
    ['Tavella + Listello','Cotone','30×40','781816'],['Tavella + Listello','Mattone','30×40','781817'],['Tavella + Listello','Amaranto','30×40','781818'],['Tavella + Listello','Carbone','30×40','781819'],
    ['Tavella + Listello / Matte + Grana','Cotone','30×40','781820'],['Tavella + Listello / Matte + Grana','Mattone','30×40','781821'],['Tavella + Listello / Matte + Grana','Amaranto','30×40','781822'],['Tavella + Listello / Matte + Grana','Carbone','30×40','781823']
  ];
  const trimCodes = {
    Cotone:{Matte:['781868','781880','781881'],Grana:['781874','781898','781887']},
    Sabbia:{Matte:['781869','781893','781882'],Grana:['781875','781899','781888']},
    Rosato:{Matte:['781870','781894','781883'],Grana:['781876','781900','781889']},
    Mattone:{Matte:['781871','781895','781884'],Grana:['781877','781901','781890']},
    Amaranto:{Matte:['781872','781896','781885'],Grana:['781878','781902','781891']},
    Carbone:{Matte:['781873','781897','781886'],Grana:['781879','781903','781892']}
  };

  const zucFinishes = [
    ['C','Chrome','#c9cbc8'],['C3','Brushed Nickel','#aba79f'],['C51','Brushed Metal Black','#4a4c4b'],['P21','PVD Brushed Chocolate','#795b4e'],
    ['P31','PVD Brushed British Gold','#ad9464'],['P81','PVD Brushed Total Black','#292826'],['N6','Matt Black','#1f201f'],['J3','Glossy Gesso','#e4dfd3'],
    ['K7','Pearl Cipria','#d5b5ac'],['R6','Pearl Chili','#94433d'],['V7','Pearl Salvia','#98a58d'],['V8','Matt Mirto','#596453']
  ];

  const cieloCeramic = [
    ['Gloss white','#eee9df'],['Fumo','#817f79'],['Talpa','#9b8d7c'],['Talco','#d6cec0'],['Pomice','#aaa49b'],['Brina','#cbc9c2'],
    ['Cemento','#98948d'],['Basalto','#555653'],['Lavagna','#4d4d4c'],['Fango','#75685d'],['Cacao','#72584b'],['Arenaria','#af9476'],['Avena','#c7ad8a'],
    ['Muschio','#777e65'],['Agave','#798874'],['Lino','#c8bdab'],['Canapa','#ad9d84'],['Cipria','#c89f98'],['Polvere','#a98d89'],['Alga','#657a68'],
    ['Anemone','#b36b67'],['Ninfea','#a56d78'],['Corallo','#b55448'],['Smeraldo','#446c62'],['Oltremare','#465a75']
  ];
  const cieloMetal = [['Matt black','#292927'],['Bronzo spazzolato','#806850'],['Cemento','#98948d'],['Fumo','#817f79'],['Talpa','#9b8d7c'],['Oltremare','#465a75'],['Smeraldo','#446c62'],['Alga','#657a68'],['Corallo','#b55448'],['Ninfea','#a56d78'],['Anemone','#b36b67']];
  const cieloMarble = [['Bianco Carrara','#dad7d0'],['Nero Marquinia','#2e302f'],['Azul Noche','#3c4650']];
  const cieloModels = [
    {id:'tiberio',name:'Tiberio',dims:'56 × 48 × 85 h cm',type:'Framework basin',shape:'rect',components:true,attributes:['Framework','Component-configurable']},
    {id:'rett80',name:'Catino Rettangolare 80',dims:'80 × 54 × 83 h cm',type:'Framework basin',shape:'rect',components:true,attributes:['Framework','80 cm model','Component-configurable']},
    {id:'round',name:'Catino Round',dims:'Ø 50 × 83 h cm',type:'Framework basin',shape:'round',components:true,attributes:['Framework','Round basin','Component-configurable']},
    {id:'oval',name:'Catino Ovale',dims:'70 × 50 × 83 h cm',type:'Framework basin',shape:'oval',components:true,attributes:['Framework','Oval basin','Component-configurable']},
    {id:'double',name:'Catino Doppio with drawer',dims:'110 × 54 × 83 h cm',type:'Double basin system',shape:'double',components:true,attributes:['Double washbasin','Drawer version','Component-configurable']},
    {id:'rett110',name:'Catino Rettangolare with shelf',dims:'110 × 54 × 83 h cm',type:'Framework basin',shape:'rectwide',components:true,attributes:['Framework','Shelf version','Component-configurable']},
    {id:'top45',name:'Round on top bowl Catino 45',dims:'45 × 45 × 16 h cm',type:'On-top basin',shape:'topround',components:false,attributes:['Countertop bowl','45 cm model']},
    {id:'top55',name:'Oval on top bowl Catino 55',dims:'55 × 42 × 16 h cm',type:'On-top basin',shape:'topoval',components:false,attributes:['Countertop bowl','55 cm model']},
    {id:'top65',name:'Oval on top bowl Catino 65',dims:'65 × 44 × 16 h cm',type:'On-top basin',shape:'topovalwide',components:false,attributes:['Countertop bowl','65 cm model']}
  ];

  function hero({brand,title,kicker,deck,hero,credit,facts,contain=false}) {
    return `<section class="lab-hero"><div class="shell"><div class="lab-breadcrumb"><span>Collections · ${kicker}</span><a href="collections.html">Back to collections ↗</a></div><div class="lab-head"><div class="lab-brand"><p class="kicker">${brand}</p><p>Curated collection · source-linked</p></div><div><h1>${title}</h1><div class="lab-mode"><i></i> Configuration-aware</div></div><p class="lab-deck">${deck}</p></div><figure class="lab-hero-media ${contain?'contain':''}">${hero.startsWith('<')?hero:`<img src="${hero}" alt="${title}" onerror="this.onerror=null;this.src='assets/hero-bath.webp'">`}<figcaption class="lab-credit">${credit}</figcaption></figure><dl class="lab-facts">${facts.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></section>`;
  }
  const secHead = (n,title,desc) => `<div class="lab-section-head"><p class="kicker">${n}</p><h2>${title}</h2><p>${desc}</p></div>`;
  function docs(items){ return `<div class="lab-docs">${items.map(x=>`<a href="${x[2]}" target="_blank" rel="noopener noreferrer"><small>${x[0]}</small><strong>${x[1]}</strong><b>Open / download ↗</b></a>`).join('')}</div>`; }
  function gallery(items, fallback='assets/reference/florim-sensiterre.webp'){
    const id = 'gallery-'+Math.random().toString(36).slice(2,8);
    return `<div class="lab-gallery" id="${id}"><figure class="lab-gallery-stage"><img src="${items[0][0]}" alt="${items[0][1]}" onerror="this.onerror=null;this.src='${fallback}'"><figcaption><span>${items[0][1]}</span><span>${items[0][2]}</span></figcaption></figure><div class="lab-gallery-thumbs">${items.map((x,i)=>`<button type="button" class="${i===0?'active':''}" data-gallery-index="${i}" aria-label="Show ${x[1]}"><img src="${x[0]}" alt="" onerror="this.onerror=null;this.src='${fallback}'"></button>`).join('')}</div><div class="lab-gallery-controls"><span>${items.length} editorial and material views</span><div><button type="button" data-gallery-prev aria-label="Previous image">←</button><button type="button" data-gallery-next aria-label="Next image">→</button></div></div></div>`;
  }
  function wireGalleries(){
    document.querySelectorAll('.lab-gallery').forEach(g => {
      const thumbs=[...g.querySelectorAll('[data-gallery-index]')], stage=g.querySelector('.lab-gallery-stage img'), cap=g.querySelector('figcaption');
      let i=0;
      const show=n=>{ i=(n+thumbs.length)%thumbs.length; const b=thumbs[i], im=b.querySelector('img'); stage.classList.add('changing'); setTimeout(()=>{stage.src=im.src;stage.alt=b.getAttribute('aria-label').replace(/^Show /,'');cap.firstElementChild.textContent=stage.alt;cap.lastElementChild.textContent=(im.src.includes('florim-cdn')||im.src.includes('tubesradiatori')?'Official supplier media':'AFOI DELI collection reference');stage.classList.remove('changing');},120); thumbs.forEach((t,j)=>{t.classList.toggle('active',j===i);t.setAttribute('aria-pressed',String(j===i));});};
      thumbs.forEach((b,j)=>b.addEventListener('click',()=>show(j))); g.querySelector('[data-gallery-prev]').addEventListener('click',()=>show(i-1)); g.querySelector('[data-gallery-next]').addEventListener('click',()=>show(i+1));
    });
  }
  function collectionIndex(active){
    const collections=[
      ['sensiterre','Florim','SensiTerre','Tiles · finite variant system','assets/reference/florim-sensiterre.webp'],
      ['zpa551','Zucchetti','Pan S / ZPA551','Faucets · SKU + finish media graph','assets/products/ffqt-cover.webp'],
      ['icatini','Ceramica Cielo','I Catini','Sanitary/furniture · component system','assets/reference/cielo-bath.webp'],
      ['soho','Tubes','Elements / SOHO','Radiators · guided specification','assets/bath-wide.webp']
    ];
    return `<section class="lab-pilot-index"><div class="shell">${secHead('Related','Continue through the collection library.','Each collection reveals only the selectors and technical depth supported by its own product structure.')}<div class="pilot-grid">${collections.map(p=>`<a class="pilot-card" href="collection.html?collection=${p[0]}"><div class="image"><img src="${p[4]}" alt="${p[2]}" loading="lazy"></div><h3>${p[2]}</h3><p>${p[1]} · ${p[3]}</p><span class="pilot-badge">${p[0]===active?'Current collection':'View collection ↗'}</span></a>`).join('')}</div></div></section>`;
  }

  function renderSensiTerre(){
    root.innerHTML = hero({brand:'Florim',title:'SensiTerre',kicker:'Tile system',deck:'Colour, surface, format, thickness, performance, decorative modules and special pieces are presented as distinct parts of one architectural material system.',hero:'assets/reference/florim-sensiterre.webp',credit:'AFOI collection reference · supplier gallery below',facts:[['Product logic','Finite SKU matrix'],['Colour system','6 earthy colours'],['Core thicknesses','6 / 9 / 20 mm'],['Selection','Valid states only']]}) +
    `<section class="lab-section"><div class="shell">${secHead('01','Choose the material, not an impossible combination.','The controls follow the published availability matrix. Surface, thickness and size choices disappear when a combination does not exist.')}<div class="lab-config"><aside class="config-panel"><div class="config-group"><label>Colour <span data-tile-colour-label>Cotone</span></label><div class="swatch-row" data-tile-colours>${Object.entries(tileColors).map(([n,c],i)=>`<button type="button" class="swatch ${i===0?'active':''}" data-value="${n}" style="--swatch:${c}"><i></i><span>${n}</span></button>`).join('')}</div></div><div class="config-group"><label>Surface <span data-tile-surface-label>Matte R10</span></label><div class="option-row" data-tile-surfaces></div></div><div class="config-group"><label>Thickness <span data-tile-thickness-label>9 mm</span></label><div class="option-row" data-tile-thicknesses></div></div><div class="config-readout"><div><small>Material</small><b>Porcelain stoneware</b></div><div><small>Colour</small><b data-tile-r-colour></b></div><div><small>Surface</small><b data-tile-r-surface></b></div><div><small>Thickness</small><b data-tile-r-thickness></b></div><div><small>Size</small><b data-tile-r-size></b></div><div><small>Performance</small><b data-tile-r-rating></b></div><div><small>Application</small><b data-tile-r-app></b></div><div><small>Supplier SKU</small><b data-tile-r-sku></b></div></div></aside><div><div class="config-preview"><img data-tile-preview src="assets/products/sensiterre-grana.webp" alt="SensiTerre material reference"><span class="preview-note">Material reference · published product matrix</span></div><p class="config-label">Available sizes <span>Choose one to expose its SKU</span></p><div class="variant-grid" data-tile-variants></div></div></div></div></section>`+
    `<section class="lab-section alt"><div class="shell">${secHead('02','The collection contains several product universes.','Brick/Onda, mesh-mounted compositions and trims are separate product roles with their own sizes and supplier codes—not miscellaneous notes under the field tile.')}<div class="lab-tabs"><button class="lab-tab active" data-tile-tab="brick">Brick + Onda</button><button class="lab-tab" data-tile-tab="compositions">Mesh compositions</button><button class="lab-tab" data-tile-tab="trims">Special trims</button></div><div data-tile-decor></div></div></section>`+
    `<section class="lab-section"><div class="shell">${secHead('03','A gallery can stay editorial while the data gets deeper.','The gallery remains image-led. Variant logic belongs in the product system, so the visual experience does not need to feel like enterprise software.')} ${gallery(florimGallery)}</div></section>`+
    `<section class="lab-section dark"><div class="shell">${secHead('04','Technical evidence stays one click away.','The exact catalogue, official collection page and configuration hierarchy remain available without interrupting the editorial presentation.')} ${docs([['Official source','Florim collection page','https://www.florim.com/en/products/all-collections/sensiterre'],['Technical catalogue','SensiTerre 01/2026 PDF','https://florim-cdn.thron.com/api/v1/content-delivery/shares/rf8vac/contents/b2c340e6-3b08-480b-894e-ba8f8f7440e7/pdf/CATALOGO%20SENSI%20TERRE_01_2026.pdf'],['Download catalogue','SensiTerre PDF','assets/docs/florim-sensiterre-01-2026.pdf']])}<details class="technical-drawer"><summary><span>View catalogue structure</span><span>Technical hierarchy + evidence</span></summary><div class="technical-drawer-grid"><div><small>Configuration path</small><p>Core porcelain → colour → surface → thickness → size → supplier SKU.</p></div><div><small>Separate product families</small><p>Glazed wall products, mesh-mounted compositions and special pieces retain their own codes.</p></div><div><small>Evidence</small><p>Availability is finite and source-linked; unlisted colour, surface, size and thickness combinations are hidden.</p></div></div></details><div class="collection-pdf"><p class="kicker">Catalogue viewer</p><iframe src="assets/docs/florim-sensiterre-01-2026.pdf#view=FitH" title="SensiTerre technical catalogue"></iframe></div></div></section>` + collectionIndex('sensiterre');

    const requestedColour=qs.get('colour');
    let state={
      colour:Object.prototype.hasOwnProperty.call(tileColors,requestedColour)?requestedColour:'Cotone',
      surface:qs.get('surface')||'Matte R10',
      thickness:qs.get('thickness')||'9 mm',
      size:qs.get('size')||''
    };
    const surfacesEl=root.querySelector('[data-tile-surfaces]'), thicknessEl=root.querySelector('[data-tile-thicknesses]'), variantsEl=root.querySelector('[data-tile-variants]'), decorEl=root.querySelector('[data-tile-decor]');
    function surfaceChoices(){return [...new Set(tileVariants.filter(v=>v.colour===state.colour).map(v=>v.surface))];}
    function thicknessChoices(){return [...new Set(tileVariants.filter(v=>v.colour===state.colour&&v.surface===state.surface).map(v=>v.thickness))];}
    function updateTile(){
      const surfaces=surfaceChoices(); if(!surfaces.includes(state.surface)) state.surface=surfaces[0]; const th=thicknessChoices(); if(!th.includes(state.thickness)) state.thickness=th[0];
      surfacesEl.innerHTML=surfaces.map(s=>`<button type="button" class="option ${s===state.surface?'active':''}" data-surface="${s}" aria-pressed="${s===state.surface}">${s}</button>`).join('');
      thicknessEl.innerHTML=th.map(t=>`<button type="button" class="option ${t===state.thickness?'active':''}" data-thickness="${t}" aria-pressed="${t===state.thickness}">${t}</button>`).join('');
      const rows=tileVariants.filter(v=>v.colour===state.colour&&v.surface===state.surface&&v.thickness===state.thickness);
      if(!rows.some(v=>v.size===state.size)) state.size=rows[0]?.size||'';
      const selected=rows.find(v=>v.size===state.size);
      variantsEl.innerHTML=rows.length?rows.map(v=>`<button type="button" class="variant-card ${v.size===state.size?'active':''}" data-size="${v.size}" aria-pressed="${v.size===state.size}"><div class="v-size">${v.size}</div><div class="v-meta">${v.application} · ${v.rating} · ${v.thickness}</div><code class="v-code">SKU ${v.code}</code></button>`).join(''):`<p class="variant-empty">No published variant exists for this combination.</p>`;
      root.querySelector('[data-tile-colour-label]').textContent=state.colour; root.querySelector('[data-tile-surface-label]').textContent=state.surface; root.querySelector('[data-tile-thickness-label]').textContent=state.thickness;
      root.querySelector('[data-tile-r-colour]').textContent=state.colour; root.querySelector('[data-tile-r-surface]').textContent=state.surface; root.querySelector('[data-tile-r-thickness]').textContent=selected?.thickness||'—'; root.querySelector('[data-tile-r-size]').textContent=selected?.size||'—'; root.querySelector('[data-tile-r-rating]').textContent=selected?.rating||'—'; root.querySelector('[data-tile-r-app]').textContent=selected?.application||'—'; root.querySelector('[data-tile-r-sku]').textContent=selected?.code||'—';
      const im=root.querySelector('[data-tile-preview]'); im.src=state.surface.includes('Grana')?'assets/products/sensiterre-grana.webp':'assets/products/sensiterre-02.webp';
      root.querySelectorAll('[data-tile-colours] .swatch').forEach(b=>{const active=b.dataset.value===state.colour;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
      surfacesEl.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{state.surface=b.dataset.surface; updateTile();}));
      thicknessEl.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{state.thickness=b.dataset.thickness; updateTile();}));
      variantsEl.querySelectorAll('[data-size]').forEach(b=>b.addEventListener('click',()=>{state.size=b.dataset.size;updateTile();}));
      syncQuery({colour:state.colour,surface:state.surface,thickness:state.thickness,size:state.size});
    }
    root.querySelectorAll('[data-tile-colours] .swatch').forEach(b=>b.addEventListener('click',()=>{state.colour=b.dataset.value; updateTile();}));
    function drawDecor(type){
      if(type==='brick') decorEl.innerHTML=`<div class="decor-grid">${Object.entries(brick).map(([colour,codes])=>['Brick','Onda 5','Onda 7'].map((name,i)=>`<article class="decor-card"><div class="decor-visual" style="background:${tileColors[colour]};background-image:repeating-linear-gradient(${name==='Brick'?'90deg':'0deg'},rgba(255,255,255,.18) 0 2px,transparent 2px 22px)"><span>${name}</span></div><h3>${colour} · ${name}</h3><p>5.7 × 23.2 cm · 8.5 mm · Matte Silk · glazed wall product</p><code>SKU ${codes[i]}</code></article>`).join('')).join('')}</div>`;
      if(type==='compositions') decorEl.innerHTML=`<div class="decor-grid">${compositions.map((d,i)=>`<article class="decor-card"><div class="decor-visual" style="background:${i%2?'#b98d7e':'#c9bba8'};background-image:linear-gradient(45deg,transparent 42%,rgba(255,255,255,.42) 43% 57%,transparent 58%),linear-gradient(-45deg,transparent 42%,rgba(29,28,25,.12) 43% 57%,transparent 58%);background-size:44px 44px"><span>${d[0]}</span></div><h3>${d[0]}</h3><p>${d[1]} · module ${d[2]} · 9 mm · mesh mounted</p><code>SKU ${d[3]}</code></article>`).join('')}</div>`;
      if(type==='trims') decorEl.innerHTML=`<div class="decor-grid">${Object.entries(trimCodes).flatMap(([colour,sets])=>Object.entries(sets).map(([surface,codes])=>`<article class="decor-card"><div class="decor-visual" style="background:${tileColors[colour]}"><span>${surface}</span></div><h3>${colour} · ${surface}</h3><p>Battiscopa 4.6×120 · Gradino 33×120×3 · Elemento Elle 20×40×6</p><code>${codes.join(' · ')}</code></article>`)).join('')}</div>`;
    }
    root.querySelectorAll('[data-tile-tab]').forEach(b=>b.addEventListener('click',()=>{root.querySelectorAll('[data-tile-tab]').forEach(x=>x.classList.remove('active'));b.classList.add('active');drawDecor(b.dataset.tileTab);}));
    updateTile(); drawDecor('brick'); wireGalleries();
  }

  function renderZpa551(){
    const faucetHero=`<div class="faucet-sim" style="--metal:#c9cbc8"><i class="body"></i><i class="spout"></i><i class="lever"></i><i class="base"></i></div>`;
    root.innerHTML = hero({brand:'Zucchetti',title:'Pan S / ZPA551',kicker:'Water architecture',deck:'The ZPA551 model carries shared technical information, while each selectable Pan S finish resolves to its own finish name, SKU state and visual state.',hero:faucetHero,contain:true,credit:'AFOI finish-aware product study',facts:[['Model','ZPA551'],['Finish states','12 mapped'],['Flow','≤ 6 l/min'],['Selection','Finish + SKU + media']]})+
    `<section class="lab-section"><div class="shell">${secHead('01','A finish picker that knows the SKU.','Changing a finish updates the finish identity, supplier SKU and product visual while shared model specifications remain stable.')}<div class="lab-config"><aside class="config-panel"><div class="config-group"><label>Finish <span data-zuc-name>Chrome</span></label><div class="swatch-row" data-zuc-finishes>${zucFinishes.map((f,i)=>`<button type="button" class="swatch ${i===0?'active':''}" data-code="${f[0]}" data-name="${f[1]}" data-colour="${f[2]}" style="--swatch:${f[2]}"><i></i><span>${f[1]}<br>${f[0]}</span></button>`).join('')}</div></div><div class="config-readout"><div><small>Base model</small><b>ZPA551</b></div><div><small>Variant SKU</small><b data-zuc-sku>ZPA551.C</b></div><div><small>Finish</small><b data-zuc-finish>Chrome</b></div><div><small>Water use</small><b>≤ 6 l/min</b></div></div></aside><div><div class="config-preview white"><div class="faucet-sim" data-zuc-preview style="--metal:#c9cbc8"><i class="body"></i><i class="spout"></i><i class="lever"></i><i class="base"></i></div><span class="preview-note">Finish-aware product visual · selected state shown</span></div><div class="technical-table"><div><dt>Product</dt><dd>Single lever basin mixer with aerator</dd></div><div><dt>Waste</dt><dd>1 ¼&quot; pop-up waste</dd></div><div><dt>Connections</dt><dd>Flexible tails</dd></div><div><dt>Attributes</dt><dd>Water Saving · Low Lead</dd></div></div></div></div></div></section>`+
    `<section class="lab-section alt"><div class="shell">${secHead('02','Pan S is a collection graph, not a colour list.','The collection palette is reusable master data, while model-level validation decides which finishes actually exist for a given SKU.')}<div class="spec-choice"><article><p class="kicker">Model level</p><h3>ZPA551</h3><p>Technical specification belongs to the base product unless a finish state changes it.</p></article><article><p class="kicker">Variant level</p><h3>ZPA551.C3</h3><p>Finish code, finish name and finish-aware media belong to the selectable state.</p></article><article><p class="kicker">Relationship level</p><h3>Documents + parts</h3><p>CAD, manuals, technical sheets and related components stay linked rather than copied into text.</p></article></div></div></section>`+
    `<section class="lab-section"><div class="shell">${secHead('03','Shared editorial media, specific product states.','Editorial imagery can remain shared across Pan S. Product media can be attached to an exact finish SKU whenever the supplier exposes it.')}<div class="lab-gallery-stage" style="background:#f3f0ea;display:grid;place-items:center"><div class="faucet-sim" data-zuc-gallery style="--metal:#c9cbc8"><i class="body"></i><i class="spout"></i><i class="lever"></i><i class="base"></i></div><figcaption><span data-zuc-gallery-caption>ZPA551.C · Chrome</span><span>Selected finish state</span></figcaption></div></div></section>`+
    `<section class="lab-section dark"><div class="shell">${secHead('04','Technical files stay connected to the model.','Zucchetti’s product area is the source for the current technical sheet, installation manual, 2D drawing, 3D file and finish-specific product images.')} ${docs([['Technical + installation','ZPA551 download hub','https://www.zucchettidesign.it/en/products/zpa551?sku=ZPA551.'],['Official collection','Pan S','https://www.zucchettidesign.it/en/zucchetti/pan-s'],['Finish master','Zucchetti finishes','https://www.zucchettidesign.it/en/finishings']])}<details class="technical-drawer"><summary><span>Technical, CAD + component relationships</span><span>Open details</span></summary><div class="technical-drawer-grid"><div><small>Model documents</small><p>Technical sheet · installation manual · 2D drawing · 3D model · product images.</p></div><div><small>Finish state</small><p>Finish code and product SKU change together; technical information remains attached to the ZPA551 model.</p></div><div><small>Related components</small><p>The data model supports required or related concealed components. No separate concealed component is asserted here without supplier evidence.</p></div></div></details></div></section>`+collectionIndex('zpa551');
    const productLink=root.querySelector('.lab-docs a[href*="/products/zpa551"]');
    const apply = b => {const code=b.dataset.code,name=b.dataset.name,c=b.dataset.colour;root.querySelectorAll('[data-zuc-finishes] .swatch').forEach(x=>{const active=x===b;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});root.querySelector('[data-zuc-name]').textContent=name;root.querySelector('[data-zuc-sku]').textContent=`ZPA551.${code}`;root.querySelector('[data-zuc-finish]').textContent=name;root.querySelector('[data-zuc-preview]').style.setProperty('--metal',c);root.querySelector('[data-zuc-gallery]').style.setProperty('--metal',c);root.querySelector('[data-zuc-gallery-caption]').textContent=`ZPA551.${code} · ${name}`;productLink.href=`https://www.zucchettidesign.it/en/products/zpa551?sku=ZPA551.${code}`;syncQuery({finish:code});};
    root.querySelectorAll('[data-zuc-finishes] .swatch').forEach(b=>b.addEventListener('click',()=>apply(b)));
    const initialFinish=[...root.querySelectorAll('[data-zuc-finishes] .swatch')].find(b=>b.dataset.code===(qs.get('finish')||'C'))||root.querySelector('[data-zuc-finishes] .swatch');
    apply(initialFinish);
  }

  function basinSVG(model){
    const shapes={
      round:`<ellipse class="basin" cx="420" cy="125" rx="130" ry="90"/><ellipse fill="rgba(255,255,255,.28)" cx="420" cy="125" rx="75" ry="47"/>`,
      oval:`<ellipse class="basin" cx="420" cy="125" rx="185" ry="82"/><ellipse fill="rgba(255,255,255,.28)" cx="420" cy="125" rx="120" ry="43"/>`,
      double:`<rect class="basin" x="190" y="55" width="460" height="140" rx="36"/><ellipse fill="rgba(255,255,255,.25)" cx="330" cy="125" rx="82" ry="42"/><ellipse fill="rgba(255,255,255,.25)" cx="510" cy="125" rx="82" ry="42"/>`,
      rect:`<rect class="basin" x="260" y="55" width="320" height="140" rx="35"/><rect fill="rgba(255,255,255,.24)" x="320" y="92" width="200" height="68" rx="24"/>`,
      rectwide:`<rect class="basin" x="185" y="55" width="470" height="140" rx="35"/><rect fill="rgba(255,255,255,.24)" x="275" y="92" width="290" height="68" rx="24"/>`,
      topround:`<ellipse class="basin" cx="420" cy="210" rx="145" ry="92"/><ellipse fill="rgba(255,255,255,.28)" cx="420" cy="202" rx="88" ry="47"/>`,
      topoval:`<ellipse class="basin" cx="420" cy="210" rx="185" ry="88"/><ellipse fill="rgba(255,255,255,.28)" cx="420" cy="202" rx="120" ry="43"/>`,
      topovalwide:`<ellipse class="basin" cx="420" cy="210" rx="215" ry="88"/><ellipse fill="rgba(255,255,255,.28)" cx="420" cy="202" rx="140" ry="43"/>`
    };
    const furniture=model.components?`<rect class="top" x="145" y="235" width="550" height="30" rx="5"/><path class="frame" d="M180 260V398M660 260V398M180 398H660"/>`:'';
    return `<svg class="basin-diagram" viewBox="0 0 840 430" role="img" aria-label="${model.name} schematic">${shapes[model.shape]||shapes.rect}${furniture}</svg>`;
  }
  function renderICatini(){
    const inventory=[
      ['Washbasins + frameworks',['Tiberio','Catino Rettangolare 80','Catino Round','Catino Ovale','Catino Doppio with drawer','Catino Rettangolare with shelf']],
      ['On-top washbasins',['Round on top bowl Catino 45','Oval on top bowl Catino 55','Oval on top bowl Catino 65']],
      ['WC + bidet',['Catino wall-hung — rimless','Wall-hung one-hole bidet Catino']],
      ['Baths + shower',['Ofelia Solid Surface bathtub with framework','Ofelia Solid Surface bathtub','Ottavia Solid Surface bathtub with framework','Ottavia Solid Surface bathtub','Augusto shower tray']],
      ['Mirrors',['Round Box mirror','Round Box mirror 75','Oval Box mirror left','Oval Box mirror','Round Mirror','Round Mirror 75','Round Mirror 60','Oval mirror','Mirror Ø60 with leather belt']]
    ];
    const initialModel=cieloModels.find(m=>m.id===qs.get('model'))||cieloModels[2];
    root.innerHTML=hero({brand:'Ceramica Cielo',title:'I Catini',kicker:'Bath ceramics + furniture',deck:'The complete collection family comes first. Each washbasin model then opens its own state, with ceramic, countertop or shelf material and metal-frame finish kept independent where the product supports them.',hero:'assets/reference/cielo-bath.webp',credit:'AFOI collection reference · Ceramica Cielo',facts:[['Collection scope','Washbasins → mirrors'],['Washbasin models','9 model/version families'],['Components','Independent finish domains'],['Selection','Model-aware state']]})+
    `<section class="lab-section"><div class="shell">${secHead('01','Begin with the actual model family.','Choose a washbasin model to open its own shareable product state. Component controls appear only when that model carries the corresponding countertop or shelf and frame.')}<div class="model-browser"><div class="model-list" data-cielo-models>${cieloModels.map((m,i)=>`<button type="button" class="model-btn ${m.id===initialModel.id?'active':''}" data-model="${m.id}"><span>${String(i+1).padStart(2,'0')}</span><strong>${m.name}</strong><em>${m.dims}</em></button>`).join('')}</div><div><div class="model-stage" data-cielo-stage style="--basin:#eee9df;--top:#dad7d0;--frame:#292927">${basinSVG(initialModel)}<div class="model-caption"><p class="kicker" data-cielo-type>${initialModel.type}</p><h3 data-cielo-name>${initialModel.name}</h3><p data-cielo-dims>${initialModel.dims}</p></div></div><div class="finish-columns" data-cielo-component-ui><div><h4>Ceramic basin</h4><div class="finish-mini" data-cielo-basin>${cieloCeramic.map((f,i)=>`<button type="button" title="${f[0]}" class="${i===0?'active':''}" data-name="${f[0]}" data-colour="${f[1]}" style="--swatch:${f[1]}"></button>`).join('')}</div></div><div data-cielo-countertop><h4>Countertop / shelf</h4><div class="finish-mini" data-cielo-top>${cieloMarble.map((f,i)=>`<button type="button" title="${f[0]}" class="${i===0?'active':''}" data-name="${f[0]}" data-colour="${f[1]}" style="--swatch:${f[1]}"></button>`).join('')}</div></div><div data-cielo-frame-options><h4>Metal frame</h4><div class="finish-mini" data-cielo-frame>${cieloMetal.map((f,i)=>`<button type="button" title="${f[0]}" class="${i===0?'active':''}" data-name="${f[0]}" data-colour="${f[1]}" style="--swatch:${f[1]}"></button>`).join('')}</div></div></div><div class="config-readout"><div><small>Model</small><b data-cielo-r-model>${initialModel.name}</b></div><div><small>Basin</small><b data-cielo-r-basin>Gloss white</b></div><div><small>Countertop / shelf</small><b data-cielo-r-top>Bianco Carrara</b></div><div><small>Frame</small><b data-cielo-r-frame>Matt black</b></div></div></div></div></div></section>`+
    `<section class="lab-section alt"><div class="shell">${secHead('02','The collection wrapper stays broader than the washbasin UI.','I Catini contains sanitaryware, baths, shower trays and mirrors. Those remain collection children even though they would use different product templates later.')} ${inventory.map(g=>`<details class="inventory-group" ${g[0].startsWith('Wash')?'open':''}><summary><span>${g[0]}</span><span>${g[1].length} records</span></summary><ul>${g[1].map(x=>`<li>${x}</li>`).join('')}</ul></details>`).join('')}</div></section>`+
    `<section class="lab-section"><div class="shell">${secHead('03','Component finishes stay independent.','A ceramic colour should not silently recolour the metal structure or marble top. Each selector controls one component relationship.')}<div class="spec-choice"><article><p class="kicker">Ceramic domain</p><h3>25 colours</h3><p>Essential Colors, Le Terre di Cielo and Le Acque di Cielo states map to the ceramic component.</p></article><article><p class="kicker">Marble shelf</p><h3>3 finishes</h3><p>Bianco Carrara, Nero Marquinia and Azul Noche are stored as countertop material options.</p></article><article><p class="kicker">Metal structure</p><h3>11 finishes</h3><p>The frame has its own finish domain and can be configured independently.</p></article></div></div></section>`+
    `<section class="lab-section dark"><div class="shell">${secHead('04','Model-level technical sources remain reachable.','Cielo’s technical area holds current 2D, 3D and data sheets, while each model state retains its dimensions, version attributes and component relationships.')} ${docs([['Official collection','I Catini','https://www.ceramicacielo.it/en/collections/i%2Bcatini/1'],['Example product source','Catino Round','https://www.ceramicacielo.it/en/products/i%2Bcatini/washbasins%2Bwith%2Bcabinets%257C%257Cframeworks/catino%2Bround/138'],['Technical downloads','I Catini 2D / 3D / data sheets','https://www.ceramicacielo.it/en/download/download%2B2d%2B%257C%257C%2B3d%2B-%2Bdata%2Bsheets/i%2Bcatini']])}<details class="technical-drawer"><summary><span>Selected model data</span><span>Open details</span></summary><div class="technical-drawer-grid"><div><small>Model / version</small><p data-cielo-tech-model>Catino Round · Framework basin</p></div><div><small>Dimensions</small><p data-cielo-tech-dims>Ø 50 × 83 h cm</p></div><div><small>Version attributes</small><p data-cielo-attributes>Framework · component-configurable</p><small>Tap-hole configuration</small><p>Exposed only when the selected model’s technical evidence supplies an explicit option; no universal state is inferred.</p></div></div></details></div></section>`+collectionIndex('icatini');
    let model=initialModel;
    const stage=root.querySelector('[data-cielo-stage]'), countertopUI=root.querySelector('[data-cielo-countertop]'), frameUI=root.querySelector('[data-cielo-frame-options]');
    const activeFinish=type=>root.querySelector(`[data-cielo-${type}] button.active`)?.dataset.name||'—';
    function setModel(m){model=m;root.querySelectorAll('[data-cielo-models] .model-btn').forEach(b=>{const active=b.dataset.model===m.id;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});stage.querySelector('.basin-diagram').outerHTML=basinSVG(m);root.querySelector('[data-cielo-type]').textContent=m.type;root.querySelector('[data-cielo-name]').textContent=m.name;root.querySelector('[data-cielo-dims]').textContent=m.dims;root.querySelector('[data-cielo-r-model]').textContent=m.name;[countertopUI,frameUI].forEach(group=>{group.classList.toggle('unavailable',!m.components);group.querySelectorAll('button').forEach(b=>b.disabled=!m.components);});root.querySelector('[data-cielo-r-basin]').textContent=activeFinish('basin');root.querySelector('[data-cielo-r-top]').textContent=m.components?activeFinish('top'):'Not applicable';root.querySelector('[data-cielo-r-frame]').textContent=m.components?activeFinish('frame'):'Not applicable';root.querySelector('[data-cielo-tech-model]').textContent=`${m.name} · ${m.type}`;root.querySelector('[data-cielo-tech-dims]').textContent=m.dims;root.querySelector('[data-cielo-attributes]').textContent=m.attributes.join(' · ');syncQuery({model:m.id,basin:activeFinish('basin'),top:m.components?activeFinish('top'):null,frame:m.components?activeFinish('frame'):null});}
    root.querySelectorAll('[data-cielo-models] .model-btn').forEach(b=>b.addEventListener('click',()=>setModel(cieloModels.find(m=>m.id===b.dataset.model))));
    [['basin','--basin'],['top','--top'],['frame','--frame']].forEach(([type,prop])=>{const buttons=[...root.querySelectorAll(`[data-cielo-${type}] button`)];const applyFinish=(b,write=true)=>{buttons.forEach(x=>{const active=x===b;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});stage.style.setProperty(prop,b.dataset.colour);if(type==='basin'||model.components)root.querySelector(`[data-cielo-r-${type}]`).textContent=b.dataset.name;if(write)syncQuery({[type]:b.dataset.name});};buttons.forEach(b=>b.addEventListener('click',()=>applyFinish(b)));const requested=qs.get(type);applyFinish(buttons.find(b=>b.dataset.name===requested)||buttons[0],false);});
    setModel(model);
  }

  function renderSoho(){
    const radiator=`<div class="radiator-sim" data-soho-preview style="--radiator:#a98368">${'<span></span>'.repeat(8)}</div>`;
    const sohoGallery=[['https://www.tubesradiatori.com/contrib/uploads/5-75.jpg','SOHO official product image','Official Tubes remote asset'],['assets/bath-wide.webp','Bathroom application reference','AFOI DELI spatial reference'],['assets/hospitality-wide.webp','Interior application reference','AFOI DELI spatial reference']];
    const sohoDimensions={
      Hydraulic:{
        Vertical:{Single:['H 80 × L 31.2 cm','H 140 × L 31.2 cm','H 180 × L 31.2 cm'],Double:['H 80 × L 31.2 cm','H 140 × L 31.2 cm','H 180 × L 31.2 cm']},
        Horizontal:{Single:['L 100 × H 31.2 cm','L 140 × H 31.2 cm','L 180 × H 31.2 cm'],Double:['L 100 × H 29.6 cm','L 140 × H 43.2 cm','L 180 × H 50 cm']}
      },
      Electric:{Vertical:{Single:['H 140 × L 17.6 cm','H 140 × L 31.2 cm','H 140 × L 44.8 cm','H 180 × L 17.6 cm','H 180 × L 31.2 cm','H 180 × L 44.8 cm']}}
    };
    root.innerHTML=hero({brand:'Tubes',title:'Elements / SOHO',kicker:'Architectural heating',deck:'Operation, orientation, column rules, finish direction and technical performance are held in one structured record, while the public experience remains intentionally concise.',hero:radiator,contain:true,credit:'AFOI guided specification study',facts:[['Operating modes','Hydraulic / Electric'],['Layout logic','Vertical / Horizontal'],['Technical depth','Rules + performance'],['Selection','Guided specification']]})+
    `<section class="lab-section"><div class="shell">${secHead('01','Expose the choices that help specification.','Electric SOHO is constrained to the vertical single-column solution; choosing Electric immediately locks incompatible public options.')}<div class="lab-config"><aside class="config-panel"><div class="config-group"><label>Operation <span data-soho-op>Hydraulic</span></label><div class="option-row"><button type="button" class="option active" data-soho-operation="Hydraulic">Hydraulic</button><button type="button" class="option" data-soho-operation="Electric">Electric</button></div></div><div class="config-group"><label>Orientation <span data-soho-orientation>Vertical</span></label><div class="option-row"><button type="button" class="option active" data-soho-dir="Vertical">Vertical</button><button type="button" class="option" data-soho-dir="Horizontal">Horizontal</button></div></div><div class="config-group"><label>Column <span data-soho-column>Single</span></label><div class="option-row"><button type="button" class="option active" data-soho-cols="Single">Single</button><button type="button" class="option" data-soho-cols="Double">Double</button></div></div><div class="config-group"><label>Published size <span data-soho-dimension></span></label><div class="option-row" data-soho-sizes></div></div><div class="config-group"><label>Finish direction <span data-soho-finish>Warm bronze</span></label><div class="finish-mini">${[['Warm bronze','#a98368'],['Clay','#9d6954'],['Graphite','#4e5051'],['Chalk','#d8d2c7'],['Forest','#5b685e'],['Night blue','#4e5a68']].map((f,i)=>`<button type="button" class="${i===0?'active':''}" data-soho-colour="${f[1]}" data-soho-name="${f[0]}" title="${f[0]}" style="--swatch:${f[1]}"></button>`).join('')}</div></div><div class="config-readout"><div><small>Mode</small><b data-soho-r-op>Hydraulic</b></div><div><small>Orientation</small><b data-soho-r-dir>Vertical</b></div><div><small>Columns</small><b data-soho-r-col>Single</b></div><div><small>Selected dimension</small><b data-soho-r-dimension></b></div><div><small>Finish family</small><b data-soho-r-finish>Warm bronze</b></div><div><small>Status</small><b data-soho-status>Valid guided state</b></div></div></aside><div><div class="config-preview white">${radiator}<span class="preview-note">Guided public selection · detailed rules in technical drawer</span></div><p class="photo-note">The size choices are representative published standard dimensions, not the full engineering matrix. Confirm exact output, article code and Tubes finish during final specification.</p></div></div></div></section>`+
    `<section class="lab-section alt"><div class="shell">${secHead('02','Deep data can remain behind a simple page.','The technical record can still carry dimensions, outputs, connectors, BIM, accessories and product-code rules. We only surface what is useful during early browsing.')}<div class="spec-choice"><article><p class="kicker">Public</p><h3>Guided choices</h3><p>Operating mode, orientation, broad finish direction and key downloads.</p></article><article><p class="kicker">Catalogue master</p><h3>Rule engine</h3><p>Allowed sizes, connection codes, thermal tables, electric article codes and accessories.</p></article><article><p class="kicker">On enquiry</p><h3>Final specification</h3><p>AFOI staff can use the deeper structured data when preparing the actual project quotation.</p></article></div></div></section>`+
    `<section class="lab-section"><div class="shell">${secHead('03','Editorial imagery still matters.','The radiator page can remain spatial and architectural instead of becoming a wall of tables.')} ${gallery(sohoGallery,'assets/bath-wide.webp')}</div></section>`+
    `<section class="lab-section dark"><div class="shell">${secHead('04','Technical downloads live beside the story.','SOHO’s official product area and technical PDF remain close at hand while the public interface stays intentionally concise.')} ${docs([['Official product','SOHO','https://www.tubesradiatori.com/en/products/soho/'],['Technical document','SOHO PDF','https://www.tubesradiatori.com/contrib/uploads/TUBES_SOHO_EN-2.pdf'],['Collection','Elements','https://www.tubesradiatori.com/en/collections/elements/']])}<details class="technical-drawer"><summary><span>Detailed rules + performance data</span><span>Open technical drawer</span></summary><div class="technical-drawer-grid"><div><small>Hydraulic</small><p>Broader orientation and column choices are available. Exact dimensional layouts, outputs and connections remain in the technical source.</p></div><div><small>Electric</small><p>Vertical single-column layout only in this guided state; incompatible public controls are locked.</p></div><div><small>Specification record</small><p>Dimensions · thermal output · connection codes · electric article codes · accessories · BIM/CAD relationships.</p></div></div></details></div></section>`+collectionIndex('soho');
    let state={op:['Hydraulic','Electric'].includes(qs.get('operation'))?qs.get('operation'):'Hydraulic',dir:['Vertical','Horizontal'].includes(qs.get('orientation'))?qs.get('orientation'):'Vertical',col:['Single','Double'].includes(qs.get('columns'))?qs.get('columns'):'Single',dimension:qs.get('dimension')||''};
    const sizeEl=root.querySelector('[data-soho-sizes]');
    function update(){if(state.op==='Electric'){state.dir='Vertical';state.col='Single';}const sizes=sohoDimensions[state.op]?.[state.dir]?.[state.col]||[];if(!sizes.includes(state.dimension))state.dimension=sizes[0]||'';sizeEl.innerHTML=sizes.map(size=>`<button type="button" class="option ${size===state.dimension?'active':''}" data-soho-size="${size}" aria-pressed="${size===state.dimension}">${size}</button>`).join('');root.querySelector('[data-soho-dimension]').textContent=state.dimension;root.querySelector('[data-soho-r-dimension]').textContent=state.dimension;root.querySelector('[data-soho-op]').textContent=state.op;root.querySelector('[data-soho-orientation]').textContent=state.dir;root.querySelector('[data-soho-column]').textContent=state.col;root.querySelector('[data-soho-r-op]').textContent=state.op;root.querySelector('[data-soho-r-dir]').textContent=state.dir;root.querySelector('[data-soho-r-col]').textContent=state.col;root.querySelector('[data-soho-status]').textContent=state.op==='Electric'?'Electric rule enforced':'Valid guided state';root.querySelectorAll('[data-soho-operation]').forEach(b=>{const active=b.dataset.sohoOperation===state.op;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});root.querySelectorAll('[data-soho-dir]').forEach(b=>{const active=b.dataset.sohoDir===state.dir;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));b.disabled=state.op==='Electric'&&b.dataset.sohoDir==='Horizontal';});root.querySelectorAll('[data-soho-cols]').forEach(b=>{const active=b.dataset.sohoCols===state.col;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));b.disabled=state.op==='Electric'&&b.dataset.sohoCols==='Double';});sizeEl.querySelectorAll('[data-soho-size]').forEach(b=>b.addEventListener('click',()=>{state.dimension=b.dataset.sohoSize;update();}));root.querySelectorAll('[data-soho-preview]').forEach(p=>p.classList.toggle('horizontal',state.dir==='Horizontal'));syncQuery({operation:state.op,orientation:state.dir,columns:state.col,dimension:state.dimension});}
    root.querySelectorAll('[data-soho-operation]').forEach(b=>b.addEventListener('click',()=>{state.op=b.dataset.sohoOperation;update();}));root.querySelectorAll('[data-soho-dir]').forEach(b=>b.addEventListener('click',()=>{if(!b.disabled){state.dir=b.dataset.sohoDir;update();}}));root.querySelectorAll('[data-soho-cols]').forEach(b=>b.addEventListener('click',()=>{if(!b.disabled){state.col=b.dataset.sohoCols;update();}}));const finishButtons=[...root.querySelectorAll('[data-soho-colour]')];const applyFinish=b=>{finishButtons.forEach(x=>{const active=x===b;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});root.querySelectorAll('[data-soho-preview]').forEach(p=>p.style.setProperty('--radiator',b.dataset.sohoColour));root.querySelector('[data-soho-finish]').textContent=b.dataset.sohoName;root.querySelector('[data-soho-r-finish]').textContent=b.dataset.sohoName;syncQuery({finish:b.dataset.sohoName});};finishButtons.forEach(b=>b.addEventListener('click',()=>applyFinish(b)));applyFinish(finishButtons.find(b=>b.dataset.sohoName===qs.get('finish'))||finishButtons[0]);update();wireGalleries();
  }

  const renderers={sensiterre:renderSensiTerre,zpa551:renderZpa551,icatini:renderICatini,soho:renderSoho};
  (renderers[key]||renderSensiTerre)();
})();
