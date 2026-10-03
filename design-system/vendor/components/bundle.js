/* AFOI DELI Floor + Bath — components/bundle.js (vanilla, no dependencies).
   window.AfoiDeli = { tpl: data -> HTML templates, init(root): behaviours, store: enquiry shortlist, i18n, icon(), demo }.
   Templates mirror what a WordPress template part or a Next.js component would render; data shapes are documented in
   components/index.d.ts and data/catalogue-demo.json. AfoiDeli.demo is review content: strip it in production. */
(function () {
  "use strict";
  var NS = (window.AfoiDeli = window.AfoiDeli || {});
  NS.version = "0.1.0";
  var ICONS = {"search":"<circle cx=\"8.5\" cy=\"8.5\" r=\"5.75\"/><path d=\"M12.8 12.8 17.5 17.5\"/>","menu":"<path d=\"M2.5 5.5h15M2.5 10h15M2.5 14.5h15\"/>","close":"<path d=\"M4.5 4.5l11 11M15.5 4.5l-11 11\"/>","chevron-down":"<path d=\"M5 7.75 10 12.75 15 7.75\"/>","chevron-up":"<path d=\"M5 12.25 10 7.25 15 12.25\"/>","chevron-right":"<path d=\"M7.75 5 12.75 10 7.75 15\"/>","chevron-left":"<path d=\"M12.25 5 7.25 10 12.25 15\"/>","arrow-right":"<path d=\"M3 10h13.5M11.5 5l5 5-5 5\"/>","arrow-left":"<path d=\"M17 10H3.5M8.5 5l-5 5 5 5\"/>","plus":"<path d=\"M10 3.5v13M3.5 10h13\"/>","minus":"<path d=\"M3.5 10h13\"/>","check":"<path d=\"M3.75 10.25 8 14.5l8.25-8.75\"/>","save":"<path d=\"M5.25 2.75h9.5v14.5L10 13.5l-4.75 3.75z\"/>","save-filled":"<path d=\"M5.25 2.75h9.5v14.5L10 13.5l-4.75 3.75z\" fill=\"currentColor\"/>","download":"<path d=\"M10 3v10M5.75 8.75 10 13l4.25-4.25M3.5 16.75h13\"/>","external":"<path d=\"M11.5 3.5h5v5M16.5 3.5 9 11M14.5 11.5v5h-11v-11h5\"/>","phone":"<path d=\"M6.5 3h-3v2.5c0 6.08 4.92 11 11 11H17v-3l-3.5-1.25-1.75 1.75a8 8 0 0 1-4.75-4.75L8.75 7.5z\"/>","mail":"<path d=\"M2.75 4.75h14.5v10.5H2.75z\"/><path d=\"M2.75 5.25 10 10.75l7.25-5.5\"/>","pin":"<path d=\"M10 17.75s-5.25-5-5.25-9.25a5.25 5.25 0 0 1 10.5 0c0 4.25-5.25 9.25-5.25 9.25z\"/><circle cx=\"10\" cy=\"8.5\" r=\"1.75\"/>","clock":"<circle cx=\"10\" cy=\"10\" r=\"7.25\"/><path d=\"M10 5.75V10l3 2\"/>","calendar":"<path d=\"M3 4.75h14v12.5H3zM3 8.25h14M6.75 2.5v4M13.25 2.5v4\"/>","filter":"<path d=\"M3 5.5h8M14.5 5.5H17M3 14.5h2.5M9 14.5h8\"/><path d=\"M11.25 3.5v4h3.25v-4zM5.5 12.5v4h3.25v-4z\"/>","info":"<circle cx=\"10\" cy=\"10\" r=\"7.25\"/><path d=\"M10 9v5M10 6.25v.5\"/>","alert":"<path d=\"M10 2.75 18 16.75H2z\"/><path d=\"M10 8v4M10 14.25v.5\"/>","image":"<path d=\"M2.75 3.75h14.5v12.5H2.75z\"/><path d=\"M2.75 13.25l4-4 3.5 3.5 2.25-2.25 4.75 4.75\"/><circle cx=\"13\" cy=\"7.25\" r=\"1.25\"/>","grid":"<path d=\"M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z\"/>","globe":"<circle cx=\"10\" cy=\"10\" r=\"7.25\"/><path d=\"M2.75 10h14.5M10 2.75c2 2 3 4.5 3 7.25s-1 5.25-3 7.25c-2-2-3-4.5-3-7.25s1-5.25 3-7.25z\"/>"};
  NS.demo = {"note":"Demo content for design-system proofs. Facts from supplied catalogues and afoideli.gr; supplier imagery for review only (publication rights to confirm).","logo":{"grInk":"/_blob/6abc51c0e925b93bc4beede62c5788cd","enInk":"/_blob/3e90d2a3b0348b58412b0b31e1710583","grPaper":"/_blob/187c8e96ee05463dc40a3299f52e0713","enPaper":"/_blob/50b9be99406bdbd334acb2b342e18252"},"brands":{"kronos":{"id":"kronos","name":"Kronos","legal":"Kronos 2 Ceramiche S.p.A., Fiorano Modenese (IT)"},"florim":{"id":"florim","name":"Florim","legal":"Florim Ceramiche S.p.A. SB, Fiorano Modenese (IT)"}},"categories":[{"id":"tiles","el":"Πλακάκια","en":"Tiles","subs":[{"id":"concrete","el":"Όψη τσιμέντου*","en":"Concrete look"},{"id":"wood","el":"Όψη ξύλου*","en":"Wood look"},{"id":"stone","el":"Όψη πέτρας*","en":"Stone look"},{"id":"marble","el":"Όψη μαρμάρου*","en":"Marble look"},{"id":"metal","el":"Όψη μετάλλου*","en":"Metal look"},{"id":"terracotta","el":"Όψη terracotta*","en":"Terracotta look"},{"id":"terrazzo","el":"Όψη terrazzo*","en":"Terrazzo look"},{"id":"wallpaper","el":"Όψη ταπετσαρίας*","en":"Wallpaper look"},{"id":"artistic","el":"Καλλιτεχνικές επιφάνειες*","en":"Artistic surfaces"},{"id":"bricklane","el":"Bricklane","en":"Bricklane"},{"id":"decorative","el":"Διακοσμητικά*","en":"Decorative"},{"id":"patterned","el":"Μοτίβα*","en":"Patterned"}]},{"id":"sanitary","el":"Είδη υγιεινής","en":"Sanitary ware","subs":[{"id":"wc","el":"Λεκάνες – Μπιντέ","en":"Toilets and bidets"},{"id":"washbasins","el":"Νιπτήρες","en":"Washbasins"},{"id":"baths","el":"Μπανιέρες","en":"Bathtubs"}]},{"id":"taps","el":"Μπαταρίες","en":"Taps","subs":[{"id":"antonio-lupi","el":"Antonio Lupi","en":"Antonio Lupi"},{"id":"fantini","el":"Fantini","en":"Fantini"},{"id":"fima","el":"Fima","en":"Fima"},{"id":"quadro","el":"Quadro","en":"Quadro"},{"id":"treemme","el":"Treemme","en":"Treemme"},{"id":"zucchetti","el":"Zucchetti","en":"Zucchetti"},{"id":"nicolazzi","el":"Nicolazzi","en":"Nicolazzi"},{"id":"kitchen-taps","el":"Κουζίνα","en":"Kitchen"},{"id":"showers","el":"Ντους*","en":"Showers"},{"id":"outdoor-showers","el":"Εξωτερικές ντουζιέρες","en":"Outdoor showers"}]},{"id":"furniture","el":"Έπιπλα μπάνιου","en":"Bathroom furniture","subs":[]},{"id":"mirrors","el":"Καθρέπτες","en":"Mirrors","subs":[]},{"id":"enclosures","el":"Καμπίνες","en":"Shower enclosures","subs":[]},{"id":"wellness","el":"Wellness","en":"Wellness","subs":[]},{"id":"radiators","el":"Καλοριφέρ","en":"Radiators","subs":[]},{"id":"shading","el":"Σκίαστρα","en":"Celosias","subs":[]},{"id":"kitchens","el":"Κουζίνες","en":"Kitchens","subs":[]},{"id":"parquet","el":"Παρκέ","en":"Parquet","subs":[]}],"collections":[{"id":"pierre-vive","kind":"collection","name":"Pierre Vive","brand":"kronos","category":"tiles","sub":"stone","summary":{"el":"Όψη φυσικής πέτρας σε τρεις επιφάνειες.","en":"A natural-stone look in three surfaces."},"intro":{"el":"Φόρος τιμής στη φυσική πέτρα. Δύο γραφικές εκδοχές, η λιτή Noble και η παλαιωμένη Ancienne, και η ανάγλυφη Trace, σε τέσσερα θερμά χρώματα για εσωτερικούς και εξωτερικούς χώρους.","en":"A homage to natural stone: minimalist Noble, weathered Ancienne and the structured Trace, in four warm colours for indoor and outdoor spaces."},"facts":{"el":["4 χρώματα","3 επιφάνειες","6 / 9 / 20 mm"],"en":["4 colours","3 surfaces","6 / 9 / 20 mm"]},"colours":[{"id":"loire","name":"Loire","swatch":"/_blob/b7ca8552a74c04afdfaa149f936b4428"},{"id":"orval","name":"Orval","swatch":"/_blob/3299325d02e5fe6ad966a1703710e5ef"},{"id":"morvan","name":"Morvan","swatch":"/_blob/bee582c7f0305fede97c76fcf3d84bf6"},{"id":"brionne","name":"Brionne","swatch":"/_blob/70fc009d2b8145fb00728eb112e3d8e9"}],"surfaces":[{"id":"noble","name":"Noble","desc":{"el":"Λιτή, σύγχρονη όψη","en":"Minimalist, contemporary"},"thickness":[6,9,20],"image":"noble"},{"id":"ancienne","name":"Ancienne","desc":{"el":"Παλαιωμένη, φθαρμένη όψη","en":"Antique, weathered"},"thickness":[9,20],"image":"ancienne"},{"id":"ancienne-vintage","name":"Ancienne Vintage","desc":{"el":"Ancienne με παλαιωμένη ακμή, και σε σύνθετες διατάξεις Modulo","en":"Ancienne with a vintage edge, also in Modulo layouts"},"thickness":[9,20],"image":"ancienne"},{"id":"trace","name":"Trace","desc":{"el":"Ανάγλυφη, δομημένη επιφάνεια","en":"Structured, tactile surface"},"thickness":[9],"image":"trace"}],"material":{"loire":{"noble":{"src":"/_blob/eb9fba7cb7c6a233b3f771021c223234","swatch":"/_blob/b7ca8552a74c04afdfaa149f936b4428"},"ancienne":{"src":"/_blob/6bf0aea2e4ceb5b7fa4f6bd03a965768","swatch":"/_blob/fbbff3ef6f18fe203fd3cd5c0982cbb2"},"trace":{"src":"/_blob/c7b5b8d346b3d76fe237869d7da47de1","swatch":"/_blob/5cb03661727fc350cb680cc44df40b97"}},"orval":{"noble":{"src":"/_blob/b6e8dfd9447f4f2b18d192d177ecfb92","swatch":"/_blob/3299325d02e5fe6ad966a1703710e5ef"},"ancienne":{"src":"/_blob/01690e2df5b1d77fe345fc2ca5e3a76f","swatch":"/_blob/ea40a7b8bdbf49168d747f4595f8573b"},"trace":{"src":"/_blob/77945c3feaf2afc03727b7512437f94d","swatch":"/_blob/a7fcb54ed7a16c3325f6fe1abada3273"}},"morvan":{"noble":{"src":"/_blob/a52e02f90622b40568a349632f95ef18","swatch":"/_blob/bee582c7f0305fede97c76fcf3d84bf6"},"ancienne":{"src":"/_blob/b6677db27e49376c2dbd9092e18f9b67","swatch":"/_blob/ad15db239923325c0ea88bfcdc124306"},"trace":{"src":"/_blob/e5ab8bdfee1eeed2d3451516c50eb36c","swatch":"/_blob/c2684249cf05c032b83b5d9cf5d06807"}},"brionne":{"noble":{"src":"/_blob/d92a16429cc0e2735a07ab794bb92631","swatch":"/_blob/70fc009d2b8145fb00728eb112e3d8e9"},"ancienne":{"src":"/_blob/5d59545566856ed2e4dc784ebf14539c","swatch":"/_blob/ef50d2700f3ec66d10b52802689c97ad"},"trace":{"src":"/_blob/29eccefcb0c4a7a9c0ecd66d3d076f65","swatch":"/_blob/cd5602579f11400ede43bde7916c21d8"}}},"formats":{"noble":[{"format":"120×280","thickness":6,"codes":{"loire":"PV001","orval":"PV002","morvan":"PV003","brionne":"PV004"},"grip":false},{"format":"120×120","thickness":9,"codes":{"loire":"PV006","orval":"PV007","morvan":"PV008","brionne":"PV009"},"grip":false},{"format":"120×120","thickness":9,"codes":{"loire":"PV206","orval":"PV207","morvan":"PV208","brionne":"PV209"},"grip":true},{"format":"60×120","thickness":9,"codes":{"loire":"PV011","orval":"PV012","morvan":"PV013","brionne":"PV014"},"grip":false},{"format":"60×120","thickness":9,"codes":{"loire":"PV176","orval":"PV177","morvan":"PV178","brionne":"PV179"},"grip":true},{"format":"60×60","thickness":9,"codes":{"loire":"PV211","orval":"PV212","morvan":"PV213","brionne":"PV214"},"grip":false},{"format":"60×120","thickness":20,"codes":{"loire":"PV121","orval":"PV122","morvan":"PV123","brionne":"PV124"},"grip":false,"label":"2.0"}],"ancienne":[{"format":"60×120","thickness":9,"codes":{"loire":"PV021","orval":"PV022","morvan":"PV023","brionne":"PV024"},"grip":false},{"format":"60×120","thickness":9,"codes":{"loire":"PV026","orval":"PV027","morvan":"PV028","brionne":"PV029"},"grip":true},{"format":"80×80","thickness":9,"codes":{"loire":"PV031","orval":"PV032","morvan":"PV033","brionne":"PV034"},"grip":false},{"format":"80×80","thickness":9,"codes":{"loire":"PV036","orval":"PV037","morvan":"PV038","brionne":"PV039"},"grip":true},{"format":"40×80","thickness":9,"codes":{"loire":"PV041","orval":"PV042","morvan":"PV043","brionne":"PV044"},"grip":false},{"format":"40×80","thickness":9,"codes":{"loire":"PV046","orval":"PV047","morvan":"PV048","brionne":"PV049"},"grip":true},{"format":"60×60","thickness":9,"codes":{"loire":"PV051","orval":"PV052","morvan":"PV053","brionne":"PV054"},"grip":false},{"format":"60×60","thickness":9,"codes":{"loire":"PV056","orval":"PV057","morvan":"PV058","brionne":"PV059"},"grip":true},{"format":"60×120","thickness":20,"codes":{"loire":"PV101","orval":"PV102","morvan":"PV103","brionne":"PV104"},"grip":false,"label":"2.0"},{"format":"60×60","thickness":20,"codes":{"loire":"PV106","orval":"PV107","morvan":"PV108","brionne":"PV109"},"grip":false,"label":"2.0"}],"ancienne-vintage":[{"format":"80×80","thickness":9,"codes":{"loire":"PV061","orval":"PV062","morvan":"PV063","brionne":"PV064"},"grip":false},{"format":"80×80","thickness":9,"codes":{"loire":"PV066","orval":"PV067","morvan":"PV068","brionne":"PV069"},"grip":true},{"format":"40×80","thickness":9,"codes":{"loire":"PV081","orval":"PV082","morvan":"PV083","brionne":"PV084"},"grip":false},{"format":"40×80","thickness":9,"codes":{"loire":"PV086","orval":"PV087","morvan":"PV088","brionne":"PV089"},"grip":true},{"format":"40×40","thickness":9,"codes":{"loire":"PV166","orval":"PV167","morvan":"PV168","brionne":"PV169"},"grip":false},{"format":"40×40","thickness":9,"codes":{"loire":"PV171","orval":"PV172","morvan":"PV173","brionne":"PV174"},"grip":true},{"format":"60×60","thickness":9,"codes":{"loire":"PV091","orval":"PV092","morvan":"PV093","brionne":"PV094"},"grip":false},{"format":"60×60","thickness":9,"codes":{"loire":"PV096","orval":"PV097","morvan":"PV098","brionne":"PV099"},"grip":true},{"format":"20×20","thickness":9,"codes":{"loire":"PV156","orval":"PV157","morvan":"PV158","brionne":"PV159"},"grip":false},{"format":"20×20","thickness":9,"codes":{"loire":"PV161","orval":"PV162","morvan":"PV163","brionne":"PV164"},"grip":true},{"format":"60×120","thickness":20,"codes":{"loire":"PV201","orval":"PV202","morvan":"PV203","brionne":"PV204"},"grip":false,"label":"2.0"},{"format":"60×60","thickness":20,"codes":{"loire":"PV111","orval":"PV112","morvan":"PV113","brionne":"PV114"},"grip":false,"label":"2.0"},{"format":"Modulo 80 (50×80 + 30×80)","thickness":9,"codes":{"loire":"PV071","orval":"PV072","morvan":"PV073","brionne":"PV074"},"grip":false},{"format":"Modulo 80 (50×80 + 30×80)","thickness":9,"codes":{"loire":"PV076","orval":"PV077","morvan":"PV078","brionne":"PV079"},"grip":true},{"format":"Modulo 120 (60×90 + 60×30)","thickness":9,"codes":{"loire":"PV191","orval":"PV192","morvan":"PV193","brionne":"PV194"},"grip":false},{"format":"Modulo 120 (60×90 + 60×30)","thickness":9,"codes":{"loire":"PV196","orval":"PV197","morvan":"PV198","brionne":"PV199"},"grip":true},{"format":"Modulo 120 (60×90 + 60×30)","thickness":20,"codes":{"loire":"PV116","orval":"PV117","morvan":"PV118","brionne":"PV119"},"grip":false,"label":"2.0"}],"trace":[{"format":"60×120","thickness":9,"codes":{"loire":"PV016","orval":"PV017","morvan":"PV018","brionne":"PV019"},"grip":false}]},"applications":["floor","wall","outdoor"],"thickness":[6,9,20],"formatGroups":["slab","tile","small"],"look":"stone","decors":[{"id":"pv-vestige","kind":"model","name":"Vestige","collection":"pierre-vive","brand":"kronos","type":{"el":"Διακοσμητικό πλακίδιο","en":"Decorative tile"},"format":"60×120","thickness":9,"codes":"PV136–PV139","image":"/_blob/3759bb8909a99f415dbd0d40933dbd95","media":"context"},{"id":"pv-collage","kind":"model","name":"Collage A/B","collection":"pierre-vive","brand":"kronos","type":{"el":"Διακοσμητικό, δύο εναλλασσόμενα σχέδια","en":"Decorative, two alternating designs"},"format":"60×120","thickness":9,"codes":"PV131–PV134","image":"/_blob/1556f7793ec3478f71d7a7abcfc9ef89","media":"context"},{"id":"pv-trace-mix","kind":"model","name":"Trace Mix","collection":"pierre-vive","brand":"kronos","type":{"el":"Ψηφιδωτό σε φύλλο","en":"Mosaic sheet"},"format":"40×30","thickness":9,"codes":"PV146–PV149","image":"/_blob/b7f1d70ebef17fa1cb48ffa79397ce30","media":"context"},{"id":"pv-papillon","kind":"model","name":"Papillon","collection":"pierre-vive","brand":"kronos","type":{"el":"Ψηφιδωτό σε φύλλο","en":"Mosaic sheet"},"format":"30×30","thickness":9,"codes":"PV151–PV154","image":"/_blob/8c5e9fd8ca1e874dfb9fdf606fa8ba80","media":"context"},{"id":"pv-mosaico-35x15","kind":"model","name":"Mosaico 3,5×15","collection":"pierre-vive","brand":"kronos","type":{"el":"Ψηφιδωτό Ancienne, ψηφίδες 3,5×15","en":"Ancienne mosaic, 3.5×15 tesserae"},"format":"30×30","thickness":9,"codes":"PV141–PV144","image":"/_blob/45bdf669f77a5c24cb6e0ff8e6900324","media":"context"},{"id":"pv-mosaico-3x3","kind":"model","name":"Mosaico 3×3","collection":"pierre-vive","brand":"kronos","type":{"el":"Ψηφιδωτό Ancienne, ψηφίδες 3×3","en":"Ancienne mosaic, 3×3 tesserae"},"format":"30×30","thickness":9,"codes":"PV186–PV189","image":"/_blob/f62312642b893dea55c02f2666f833d2","media":"context","flag":true}],"trims":[{"name":"Battiscopa Noble","el":"Σοβατεπί Noble","en":"Noble skirting","format":"4,6×60","thickness":9,"codes":"PV181–PV184"},{"name":"Battiscopa Ancienne","el":"Σοβατεπί Ancienne","en":"Ancienne skirting","format":"4,6×60","thickness":9,"codes":"PV126–PV129"},{"name":"Close","el":"Close","en":"Close","format":"6×60","thickness":9,"codes":"PV226–PV229"}],"technical":{"columns":["6 mm","9 mm","9 mm Grip","20 mm (2.0)"],"rows":[{"label":{"el":"Πρότυπο","en":"Standard"},"norm":"UNI EN 14411","values":["Ομάδα BIa","Ομάδα BIa","Ομάδα BIa","Ομάδα BIa"],"span":true},{"label":{"el":"Απορρόφηση νερού","en":"Water absorption"},"norm":"ISO 10545-3","values":["0,08 %","0,08 %","0,08 %","0,08 %"],"span":true},{"label":{"el":"Αντιολισθηρότητα","en":"Slip resistance"},"norm":"DIN EN 16165 Annex B","values":["R10","R10","R11","R11"]},{"label":{"el":"Αντιολισθηρότητα (ξυπόλητοι)","en":"Slip resistance (barefoot)"},"norm":"DIN EN 16165 Annex A","values":["—","B","C","C"]},{"label":{"el":"DCOF (υγρό)","en":"DCOF (wet)"},"norm":"ANSI A326.3","values":["≥ 0,42","≥ 0,42","≥ 0,42","≥ 0,42"],"span":true},{"label":{"el":"Φορτίο θραύσης","en":"Breaking strength"},"norm":"ISO 10545-4","values":["1350 N","2200 N","2200 N","12000 N"]},{"label":{"el":"Αντοχή σε κάμψη","en":"Bending strength"},"norm":"ISO 10545-4","values":["52 N/mm²","50 N/mm²","50 N/mm²","52 N/mm²"]},{"label":{"el":"Αντοχή σε βαθιά τριβή","en":"Deep abrasion"},"norm":"ISO 10545-6","values":["139 mm³","140 mm³","140 mm³","140 mm³"]},{"label":{"el":"Αντοχή σε λεκέδες","en":"Stain resistance"},"norm":"ISO 10545-14","values":["Κλάση 5","Κλάση 5","Κλάση 5","Κλάση 5"],"span":true},{"label":{"el":"Χημική αντοχή","en":"Chemical resistance"},"norm":"ISO 10545-13","values":["UA ULA","UA ULA UHA","UA ULA UHA","UA ULA UHA"]},{"label":{"el":"Αντοχή σε παγετό","en":"Frost resistance"},"norm":"ISO 10545-12","values":["Επιτυχής","Επιτυχής","Επιτυχής","Επιτυχής"],"span":true}],"source":"Κατάλογος Pierre Vive, σ.134–135"},"media":{"hero":{"src":"/_blob/ff5c5683319ba9c82d5ee6a9c9fe0736","alt":{"el":"Σαλόνι με τζάκι και δάπεδο Pierre Vive Orval Noble που συνεχίζει στη βεράντα","en":"Living room with fireplace; Pierre Vive Orval Noble floor continuing to the terrace"},"shown":[["wall","Pierre Vive Orval Noble","120×280"],["floorIn","Pierre Vive Orval Noble","120×120"],["floorOut","Pierre Vive Orval Noble 2.0","60×120"]]},"editorial":{"src":"/_blob/f7ee6c1391cd8a21ceda90f4640f29e4","alt":{"el":"Κοινόχρηστος χώρος aparthotel με τοίχους Loire Noble και δάπεδο Loire Ancienne","en":"Aparthotel common area with Loire Noble walls and a Loire Ancienne floor"},"shown":[["wall","Pierre Vive Loire Noble","120×280"],["floor","Pierre Vive Loire Ancienne","60×60 · 40×80 · 80×80"]]},"editorial2":{"src":"/_blob/dcbd476825415c95972279d691dce34c","alt":{"el":"Τραπεζαρία aparthotel: δάπεδο Loire Ancienne σε τρία μεγέθη","en":"Aparthotel dining room: Loire Ancienne floor in three sizes"}},"bath":{"src":"/_blob/3da855bf9e7b77dc36a5fd5d03966f38","alt":{"el":"Σκούρο μπάνιο σε Brionne Noble: τοίχοι, δάπεδο και νιπτήρας","en":"Dark bathroom in Brionne Noble: walls, floor and washbasin"},"shown":[["wall","Pierre Vive Brionne Noble","120×280"],["floor","Pierre Vive Brionne Noble","120×120"],["washbasin","Pierre Vive Brionne Noble",""]]},"morvan":{"src":"/_blob/71a48f30b30396abe9c9bceb6eb22976","alt":{"el":"Καθιστικό με τοίχο Morvan Noble και δάπεδο Morvan Ancienne","en":"Sitting room with Morvan Noble wall and Morvan Ancienne floor"},"shown":[["wall","Pierre Vive Morvan Noble","120×280"],["floor","Pierre Vive Morvan Ancienne","60×60 · 40×80 · 80×80"],["bench","Pierre Vive Morvan Trace","60×120"]]}},"editorial":{"eyebrow":{"el":"Pierre Vive σε aparthotel","en":"Pierre Vive in an aparthotel"},"title":{"el":"Loire Noble στους τοίχους, Ancienne στο δάπεδο","en":"Loire Noble on the walls, Ancienne on the floor"},"body":{"el":"Ένα φωτεινό aparthotel με λιτό χαρακτήρα: τοίχοι σε Loire Noble μεγάλου μεγέθους και δάπεδο σε Loire Ancienne, τοποθετημένο σε τρία μεγέθη. Καθαρές γραμμές, ουδέτερα χρώματα και αυθεντικά υλικά για χώρους που ηρεμούν.","en":"A light-filled aparthotel with a simple character: large Loire Noble walls and a Loire Ancienne floor laid in three sizes. Clean contours, neutral colours and authentic materials make calm, welcoming spaces."}},"downloads":[{"label":{"el":"Pierre Vive — κατάλογος","en":"Pierre Vive — catalogue"},"type":"PDF","size":"23,2 MB","lang":"IT · EN · FR · DE","source":"Kronos","status":"request","url":""},{"label":{"el":"Kore & More — The Art of Making","en":"Kore & More — The Art of Making"},"type":"PDF","size":"9,4 MB","lang":"IT · EN","source":"Kronos","status":"available","url":"/_blob/9d85f0cbc0efc3983a88e507b27b29d2"},{"label":{"el":"Οδηγίες τοποθέτησης Collage και Trace","en":"Collage and Trace installation advice"},"type":"PDF","size":"—","lang":"IT · EN · FR · DE","source":"Kronos","status":"request","url":""}],"sources":[{"label":"Kronos — Pierre Vive, κατάλογος","file":"pierre-vive 2.pdf"}],"flags":["Κατάλογος σ.126: ο κωδικός PV042 τυπώνεται «LOIRE» στη στήλη ORVAL (40×80 Ancienne). Επιβεβαίωση με Kronos.","Κατάλογος σ.126: ο κωδικός PV057 τυπώνεται «LOIRE GRIP» στη στήλη ORVAL (60×60 Ancienne Grip). Επιβεβαίωση.","Mosaico 3×3: 9 mm στους πίνακες κωδικών και συσκευασίας, «3 mm» στη λεζάντα σ.120. Εμφανίζεται 9 mm, σημαίνεται για επιβεβαίωση."]},{"id":"sensiterre","kind":"collection","name":"SensiTerre","brand":"florim","category":"tiles","sub":"terracotta","summary":{"el":"Εμπνευσμένη από χειροποίητα αγγεία terracotta.","en":"Inspired by hand-made terracotta vases."},"facts":{"el":["6 χρώματα","4 επιφάνειες","6 / 9 / 20 mm"],"en":["6 colours","4 surfaces","6 / 9 / 20 mm"]},"colours":[{"id":"cotone","name":"Cotone","swatch":"/_blob/c71954c09101ed082d5bf004e7300dbe"},{"id":"sabbia","name":"Sabbia","swatch":"/_blob/74ff3ac687ba1453d65b76c629f54e5f"},{"id":"rosato","name":"Rosato","swatch":"/_blob/c11f622de750fc546660674e7361a11e"},{"id":"mattone","name":"Mattone","swatch":"/_blob/34471f92966a6fa7ea2a72e6717b8f68"},{"id":"amaranto","name":"Amaranto","swatch":"/_blob/1dcba1158488f030c45522565e3ae8d9"},{"id":"carbone","name":"Carbone","swatch":"/_blob/767bfeeb23cc478323c342337c81c558"}],"surfaces":[{"id":"naturale","name":"Naturale"},{"id":"grana","name":"Grana"},{"id":"rigatino","name":"Rigatino"},{"id":"cannettato","name":"Cannettato"}],"applications":["floor","wall","outdoor"],"thickness":[6,8.5,9,20],"formatGroups":["slab","tile","small","brick"],"look":"terracotta","media":{"card":{"src":"/_blob/e81b7cc88d5b8333fa9a523fbad66e69","alt":{"el":"Καθιστικό με ξύλινη οροφή και δάπεδο SensiTerre σε ζεστό χρώμα γης","en":"Living room with timber ceiling and a SensiTerre floor in a warm earth colour"}},"exterior":{"src":"/_blob/af4bd241a679b1c3a6fa4a189de28235","alt":{"el":"Μεσογειακή κατοικία με τοίχους σε απόχρωση terracotta","en":"Mediterranean house in terracotta tones"}},"configurations":{"src":"/_blob/05ad0a6bb6e2887be0d4d0c75b8b63ed","alt":{"el":"Συνθέσεις SensiTerre: τετράγωνα, εξάγωνα και λωρίδες σε έξι χρώματα","en":"SensiTerre configurations: squares, hexagons and strips in six colours"}}},"formatsText":"120×240 · 120×120 · 60×120 · 80×80 · 60×60 · 30×60 · 15×30 · 20×20 · εξάγωνο 22×20 cm","sources":[{"label":"Florim — SensiTerre, ενημέρωση 06/2026","file":"Aggiornamento_06_2026_CATALOGO SENSI TERRE 2.pdf"}]},{"id":"kore","kind":"collection","name":"Kore","brand":"kronos","category":"tiles","sub":"bricklane","summary":{"el":"Ολόσωμο πορσελανάτο σε brick 5×30, για μέσα και έξω.","en":"Full-body porcelain stoneware brick, 5×30, indoors and out."},"facts":{"el":["6 χρώματα","2 επιφάνειες","8 mm"],"en":["6 colours","2 surfaces","8 mm"]},"colours":[{"id":"kaolin","name":"Kaolin","swatch":"/_blob/0fea623bbc7de3deec3de94ed8ce32ba"},{"id":"shell","name":"Shell","swatch":"/_blob/dc9b0890e548c7e3d002f72a18ee4921"},{"id":"desert","name":"Desert","swatch":"/_blob/6525614e6df72787fdb068da0ff3d2cb"},{"id":"canyon","name":"Canyon","swatch":"/_blob/cc9b74cef6039c57a266d3d1fd55ec6b"},{"id":"umber","name":"Umber","swatch":"/_blob/32a404c7f5679588ccf039a942671309"},{"id":"forest","name":"Forest","swatch":"/_blob/3bfee351039916b3f9f91808eec0241d"}],"surfaces":[{"id":"natural","name":"Natural"},{"id":"groove","name":"Groove"}],"codes":"KO001–KO006 (Natural) · KO007–KO012 (Groove)","decoratives":"Kurinuki, Rake · 2,5×30 και 5×15 cm · 9 χρώματα, γυαλιστερό σμάλτο","applications":["floor","wall","outdoor","pool"],"thickness":[8],"formatGroups":["brick"],"look":null,"media":{"card":{"src":"/_blob/9373fbd3f981f141cb2bef843c2b1007","alt":{"el":"Έξι πλακίδια Kore 5×30 στοιβαγμένα: Kaolin, Shell, Desert, Canyon, Umber, Forest","en":"Six Kore 5×30 bricks stacked: Kaolin, Shell, Desert, Canyon, Umber, Forest"}},"living":{"src":"/_blob/b7b4ac9b13ac55ec98d645039b7fd7b6","alt":{"el":"Καθιστικό με δάπεδο Kore Umber και Umber Groove","en":"Sitting room with a Kore Umber and Umber Groove floor"},"shown":[["floor","Kore Umber · Umber Groove","5×30"]]},"pool":{"src":"/_blob/bbe738977d852927f9d44fc977a20c34","alt":{"el":"Πισίνα με τοίχο και χείλος σε Kore Forest","en":"Pool with Kore Forest wall and pool edge"},"shown":[["wall","Kore Forest · Forest Groove","5×30"],["poolEdge","Kore Forest · Forest Groove","5×30"],["floor","Pierre Vive Morvan Noble","60×120"]]}},"sources":[{"label":"Kronos — Kore & More, The Art of Making (2026)","file":"KoreMore.pdf"}]},{"id":"giant","kind":"collection","name":"Giant","brand":"kronos","category":"tiles","sub":null,"summary":{"el":"Πλάκες 160×320 cm για πάγκους, τραπέζια και έπιπλα κατά παραγγελία.","en":"160×320 cm slabs for worktops, tables and bespoke furniture."},"facts":{"el":["8 υφές","160×320 cm","12 mm"],"en":["8 textures","160×320 cm","12 mm"]},"colours":[{"id":"nativa-aurum-vena","name":"Nativa Aurum Vena","swatch":"/_blob/40b443f9bdae4ec09aa4caa37f673b4c"},{"id":"nativa-aurum-falda","name":"Nativa Aurum Falda","swatch":"/_blob/08459528c7650cc587c248d5abfbcb76"},{"id":"nativa-lapillo-vena","name":"Nativa Lapillo Vena","swatch":"/_blob/1da0775bfab1768976661bc7ed6d5f7a"},{"id":"piasentina-stone-flamed","name":"Piasentina Stone Flamed","swatch":"/_blob/e70a6029b6cbb7e5cd36b87479f253d0"},{"id":"pierre-vive-loire-noble","name":"Pierre Vive Loire Noble","swatch":"/_blob/0d7a9b22c43b6700d27ec6e0136bb497"},{"id":"essence-ambre","name":"Essence Ambre","swatch":"/_blob/eaaf7f8983728cec880aa58908fcbe43"},{"id":"materia-seta","name":"Materia Seta","swatch":"/_blob/428e0b646d41a1cf02c4ba2c02c9656b"},{"id":"rocks-porfido","name":"Rocks Porfido","swatch":"/_blob/d9776a051f1976f4d503cdc961b4dcb8"}],"applications":["worktop"],"thickness":[12],"formatGroups":["slab"],"look":null,"media":{"card":{"src":"/_blob/637f361261bc7e074ccf55daf8af5350","alt":{"el":"Κοντινό σε επιφάνεια πλάκας Giant","en":"Close-up of a Giant slab surface"}}},"sources":[{"label":"Kronos — Kore & More, The Art of Making (2026)","file":"KoreMore.pdf"}]},{"id":"crush","kind":"collection","name":"Crush","brand":"kronos","category":"tiles","sub":null,"summary":{"el":"Χειροποίητη επεξεργασία ακμών με χαρακτήρα παλλαδιανού δαπέδου.","en":"Hand-worked edges with the character of Palladiana."},"facts":{"el":["Χειροποίητες ακμές","Δάπεδα"],"en":["Hand-worked edges","Floors"]},"colours":[],"applications":["floor"],"thickness":[],"formatGroups":[],"look":null,"media":{"card":{"src":"/_blob/9eb1fb0d8a1d6d998389c5f70c8c3866","alt":{"el":"Σαλόνι με θέα στη θάλασσα και δάπεδο Crush σε Nativa Aurum","en":"Sea-view living room with a Crush floor in Nativa Aurum"},"shown":[["floor","Crush · Nativa Aurum",""]]},"detail":{"src":"/_blob/480e6d348aa20470d98e40fc5d292a26","alt":{"el":"Κοντινό στις ακανόνιστες ακμές του Crush","en":"Close-up of Crush's irregular edges"}}},"sources":[{"label":"Kronos — Kore & More, The Art of Making (2026)","file":"KoreMore.pdf"}]}],"models":[{"id":"highline","kind":"model","name":"Dave Cabinet Highline","programme":"Kover Bathroom","brand":"kronos","category":"furniture","type":{"el":"Νιπτήρας με έπιπλο σε ενιαίο όγκο","en":"Washbasin and vanity unit as one volume"},"summary":{"el":"Νιπτήρας και έπιπλο σε έναν μονολιθικό όγκο, ντυμένο εξ ολοκλήρου με πορσελανάτο.","en":"Washbasin and vanity unit merged into one monolithic volume, fully clad in porcelain stoneware."},"features":[{"el":"Άνοιγμα με ενσωματωμένη λαβή στο άνω προφίλ: χωρίς εμφανή χερούλια ή εγκοπές.","en":"Top-opening system: an integrated grip along the top edge, no visible handles or grooves."}],"keyFacts":[{"label":{"el":"Τύπος","en":"Type"},"value":{"el":"Νιπτήρας με έπιπλο","en":"Washbasin with vanity unit"}},{"label":{"el":"Επένδυση","en":"Cladding"},"value":{"el":"Πορσελανάτο Kronos","en":"Kronos porcelain stoneware"}},{"label":{"el":"Άνοιγμα","en":"Opening"},"value":{"el":"Λαβή στο άνω προφίλ","en":"Grip along the top edge"}},{"label":{"el":"Πρόγραμμα","en":"Programme"},"value":{"el":"Kover Bathroom","en":"Kover Bathroom"}}],"finishes":[{"id":"morvan-noble","name":"Pierre Vive Morvan Noble","swatch":"/_blob/bee582c7f0305fede97c76fcf3d84bf6","status":"documented","note":{"el":"Όπως στη φωτογραφία","en":"As photographed"}},{"id":"other","name":{"el":"Άλλη επιφάνεια Kronos","en":"Another Kronos surface"},"swatch":null,"status":"unknown","note":{"el":"Κατόπιν ερωτήματος","en":"On request"}}],"gallery":[{"src":"/_blob/6e9139be2550bf0a332ffb3c9003e702","alt":{"el":"Highline σε Morvan Noble: μακρύς νιπτήρας με έπιπλο, καθρέπτης και κόγχες","en":"Highline in Morvan Noble: long washbasin and vanity, mirror and niches"},"shown":[["wall","Pierre Vive Morvan Noble","120×280"],["floor","Pierre Vive Morvan Noble","60×120"],["niche","Pierre Vive Morvan Noble 2.0",""],["washbasin","Pierre Vive Morvan Noble",""]]},{"src":"/_blob/52309d5e9484a07e11cbbe6e31160427","alt":{"el":"Η πόρτα του Highline ανοίγει από τη λαβή στο άνω προφίλ","en":"A Highline door opening from the grip on the top edge"}},{"src":"/_blob/16cb2208b10b1a498f6cc2213f13218d","alt":{"el":"Λεπτομέρεια της λεκάνης του νιπτήρα με μπαταρία τοίχου","en":"Detail of the basin with a wall-mounted tap"}},{"src":"/_blob/fe1ef251b929c543203746c58cbdedd0","alt":{"el":"Μετωπική όψη με ανοιχτά ράφια","en":"Front view with open shelving"}},{"src":"/_blob/523d5fa88784a91b0a645b019dc51330","alt":{"el":"Διάδρομος μπάνιου με Highline σε Morvan Noble","en":"Bathroom corridor with Highline in Morvan Noble"}}],"scope":{"included":[{"el":"Νιπτήρας και έπιπλο σε ενιαίο όγκο","en":"Washbasin and vanity unit as one volume"},{"el":"Επένδυση από πορσελανάτο","en":"Porcelain stoneware cladding"},{"el":"Σύστημα ανοίγματος με λαβή στο άνω προφίλ","en":"Top-edge grip opening system"}],"shown":[{"el":"Μπαταρία τοίχου","en":"Wall-mounted tap"},{"el":"Καθρέπτης","en":"Mirror"},{"el":"Κόγχες τοίχου (Pierre Vive Morvan Noble 2.0)","en":"Wall niches (Pierre Vive Morvan Noble 2.0)"}],"separate":[]},"downloads":[{"label":{"el":"Kore & More — The Art of Making","en":"Kore & More — The Art of Making"},"type":"PDF","size":"9,4 MB","lang":"IT · EN","source":"Kronos","status":"available","url":"/_blob/9d85f0cbc0efc3983a88e507b27b29d2"},{"label":{"el":"Τεχνικό φύλλο και διαστάσεις","en":"Technical sheet and dimensions"},"type":"PDF","size":"—","lang":"—","source":"Kronos","status":"request","url":""}],"unknown":["Διαστάσεις και διαθέσιμα μήκη","Συμβατές επιφάνειες πέρα από Morvan Noble","Χρόνος παράδοσης","Κωδικοί"],"sources":[{"label":"Kronos — Kore & More, The Art of Making (2026)","file":"KoreMore.pdf"}]},{"id":"backwall","kind":"model","name":"Dave Cabinet Backwall","programme":"Kover Bathroom","brand":"kronos","category":"furniture","type":{"el":"Νιπτήρας με ενσωματωμένη πλάτη","en":"Washbasin with built-in splashback"},"summary":{"el":"Η πλάτη συνεχίζει από τη λεκάνη στον τοίχο, σε ενιαία επιφάνεια.","en":"The splashback rises from the basin onto the wall as one continuous surface."},"finishNote":{"el":"Στη φωτογραφία: Pierre Vive Brionne Noble","en":"Shown in Pierre Vive Brionne Noble"},"image":"/_blob/a4633c7abd333864369c18a0bd6ac45d","media":"context","alt":{"el":"Backwall σε Brionne Noble με μπαταρίες τοίχου και φωτιστικό","en":"Backwall in Brionne Noble with wall taps and a lamp"},"sources":[{"label":"Kronos — Kore & More, The Art of Making (2026)","file":"KoreMore.pdf"}]},{"id":"flow","kind":"model","name":"Flow","programme":null,"brand":"kronos","category":"sanitary","type":{"el":"Νιπτήρες και ντουζιέρες","en":"Washbasins and shower trays"},"summary":{"el":"Καμπύλοι όγκοι με τα γραφικά και το χρώμα των συλλογών Kronos.","en":"Curved volumes carrying the graphics and colour of the Kronos collections."},"finishNote":{"el":"Στα γραφικά των συλλογών Kronos","en":"In the graphics of Kronos collections"},"image":"/_blob/542062939c1bbeafabd62ba5de7d4969","media":"context","alt":{"el":"Στρογγυλοί νιπτήρες Flow με νερά πέτρας","en":"Round Flow basins with stone veining"},"sources":[{"label":"Kronos — Kore & More, The Art of Making (2026)","file":"KoreMore.pdf"}]}],"kitchen":{"id":"kover-kitchen-outdoor","kind":"programme","name":"Kover Kitchen Outdoor","brand":"kronos","category":"kitchens","summary":{"el":"Αρθρωτό σύστημα κουζίνας εξωτερικού χώρου: μονάδες με σκελετό αλουμινίου, εξ ολοκλήρου επενδυμένες με πορσελανάτο.","en":"A modular outdoor kitchen: aluminium-framed units fully clad in porcelain stoneware."},"integrates":{"el":["Ψησταριά","Νεροχύτης","Πλάκες ψησίματος","Εστίες","Αποθηκευτικές μονάδες"],"en":["Barbecue","Sink","Griddles","Cooktops","Storage units"]},"composition":[{"id":"corner-a","label":{"el":"Γωνιακή μονάδα","en":"Corner module"},"width":1227,"fit":null},{"id":"central","label":{"el":"Κεντρική μονάδα","en":"Central module"},"width":1200,"fit":{"el":"με ψησταριά","en":"with barbecue"}},{"id":"corner-b","label":{"el":"Γωνιακή μονάδα","en":"Corner module"},"width":1227,"fit":{"el":"με νεροχύτη","en":"with sink"}}],"dims":{"height":880,"depth":600,"moduleNominal":"120 cm"},"facts":[{"label":{"el":"Μονάδες","en":"Units"},"value":{"el":"Ονομαστικό πλάτος 120 cm (γωνιακή 1227 mm, κεντρική 1200 mm)","en":"Nominal width 120 cm (corner 1227 mm, central 1200 mm)"}},{"label":{"el":"Ύψος · βάθος","en":"Height · depth"},"value":{"el":"880 mm · 600 mm","en":"880 mm · 600 mm"}},{"label":{"el":"Σκελετός","en":"Structure"},"value":{"el":"Αλουμίνιο","en":"Aluminium"}},{"label":{"el":"Επένδυση","en":"Cladding"},"value":{"el":"Πορσελανάτο Kronos","en":"Kronos porcelain stoneware"}}],"shown":[["kitchenModule","Pierre Vive Morvan Noble",""],["kitchenWall","Pierre Vive Morvan Noble","120×280"],["floor","Pierre Vive Morvan Noble 2.0","60×120"]],"media":{"hero":{"src":"/_blob/96300f19ff380606c4c84622d3c5388b","alt":{"el":"Κουζίνα εξωτερικού χώρου Kover μπροστά σε φράχτη από θάμνους, με ψησταριά και νεροχύτη","en":"Kover outdoor kitchen against a hedge, with barbecue and sink"}},"detail":{"src":"/_blob/047805b3f42cdac160109e0225e12153","alt":{"el":"Λεπτομέρεια: ψησταριά και ανοιχτή αποθηκευτική μονάδα","en":"Detail: barbecue and an open storage unit"}},"drawing":{"src":"/_blob/41a67d3022bf59355eaacc05fc4ca1f0","alt":{"el":"Σχέδιο κατασκευαστή: γωνιακή μονάδα 1227 mm, κεντρική μονάδα 1200 mm με ψησταριά, γωνιακή μονάδα 1227 mm με νεροχύτη· ύψος 880 mm, βάθος 600 mm","en":"Manufacturer drawing: corner module 1227 mm, central module 1200 mm with barbecue, corner module 1227 mm with sink; height 880 mm, depth 600 mm"}}},"sources":[{"label":"Kronos — Kore & More, The Art of Making (2026)","file":"KoreMore.pdf"}]},"showrooms":[{"id":"peristeri","name":{"el":"Περιστέρι","en":"Peristeri"},"address":{"el":["Θηβών 196 & Αγ. Βασιλείου","121 34 Περιστέρι"],"en":["196 Thivon Ave & Ag. Vasiliou","Peristeri, Athens 121 34"]},"phones":["210 5772304","210 5766509"],"email":"info@afoideli.gr","hours":[{"el":"Δευτέρα – Παρασκευή","en":"Monday – Friday","t":"09:00 – 18:00"},{"el":"Σάββατο","en":"Saturday","t":"09:00 – 15:00"}],"maps":"https://maps.google.com/?q=Thivon+196+Peristeri+12134"},{"id":"kolonaki","name":{"el":"Κολωνάκι","en":"Kolonaki"},"address":{"el":["Κριεζώτου 7","106 71 Αθήνα"],"en":["7 Kriezotou St","Athens 106 71"]},"phones":["210 3627691","210 3627736"],"email":"info@afoideli.gr","hours":[{"el":"Δευτέρα – Παρασκευή","en":"Monday – Friday","t":"10:00 – 18:00"},{"el":"Σάββατο","en":"Saturday","t":"Κλειστά","tEn":"Closed"}],"maps":"https://maps.google.com/?q=Kriezotou+7+Athens+10671"}],"company":{"el":"Αφοί Δελή Ε.Ε.","en":"Afoi Deli Co.","since":1986,"email":"info@afoideli.gr","web":"www.afoideli.gr"}};

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function attr(o) { return esc(JSON.stringify(o)); }
  function L(v, lang) { if (v == null) return ""; if (typeof v === "string") return v; return v[lang] != null ? v[lang] : v.el != null ? v.el : v.en; }
  function icon(name, cls) {
    return '<svg class="ad-icon' + (cls ? " " + cls : "") + '" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
  }
  function uid(p) { NS._uid = (NS._uid || 0) + 1; return (p || "ad") + "-" + NS._uid; }
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ς/g, "σ").toLowerCase(); }
  function mm(n, lang) { return String(n).replace(".", lang === "en" ? "." : ",") + " mm"; }
  function brandName(id) { var b = NS.demo && NS.demo.brands[id]; return b ? b.name : id; }
  NS.esc = esc; NS.icon = icon; NS.norm = norm; NS.L = L;
  var CFG = (NS.config = NS.config || { preventScroll: false });
  function focusEl(el) { if (!el) return; try { el.focus(CFG.preventScroll ? { preventScroll: true } : undefined); } catch (e) { el.focus(); } }

  /* ---------------- strings ---------------- */
  var T = {
    el: {
      lang: "el", home: "Αρχική", company: "Εταιρεία", products: "Προϊόντα", brands: "Brands", moodboard: "Moodboard", contact: "Επικοινωνία",
      search: "Αναζήτηση", searchLabel: "Αναζήτηση προϊόντων, συλλογών και brands", searchPh: "π.χ. Pierre Vive, νιπτήρας, Kronos",
      menu: "Μενού", close: "Κλείσιμο", mainNav: "Κύρια πλοήγηση", shortlist: "Λίστα επιλογών", allProducts: "Όλα τα προϊόντα", allBrands: "Όλα τα brands",
      save: "Προσθήκη στη λίστα επιλογών", saved: "Στη λίστα επιλογών", removeFrom: "Αφαίρεση από τη λίστα επιλογών",
      filters: "Φίλτρα", clearAll: "Καθαρισμός φίλτρων", sort: "Ταξινόμηση", sortRec: "Προτεινόμενα", sortAZ: "Αλφαβητικά (Α–Ω)",
      show: "Εμφάνιση", apply: "Εφαρμογή", reset: "Επαναφορά", removeFilter: "Αφαίρεση φίλτρου",
      collections: "συλλογές", collection1: "συλλογή", models: "μοντέλα",
      emptyTitle: "Καμία συλλογή δεν ταιριάζει με αυτά τα φίλτρα.", emptyBody: "Αφαιρέστε ένα φίλτρο ή ρωτήστε μας: οι σύμβουλοί μας μπορούν να προτείνουν εναλλακτικές από όλη τη γκάμα.",
      colours: "Χρώματα", colour: "Χρώμα", surface: "Επιφάνεια", format: "Μέγεθος", thickness: "Πάχος", code: "Κωδικός",
      requestSamples: "Ζητήστε δείγματα", askAbout: "Ζητήστε πληροφορίες", visit: "Ραντεβού σε showroom", discussProject: "Συζητήστε το έργο σας",
      download: "Λήψη", request: "Αίτημα", onRequest: "Κατόπιν ερωτήματος", shownIn: "Στη φωτογραφία",
      back: "Πίσω", prev: "Προηγούμενη εικόνα", next: "Επόμενη εικόνα", of: "από", imagePending: "Εικόνα σε αναμονή",
      included: "Περιλαμβάνει", shownNot: "Στη φωτογραφία, εκτός περιγραφής μοντέλου", separate: "Πωλείται χωριστά ή απαιτείται",
      availability: "Η διαθεσιμότητα και ο χρόνος παράδοσης επιβεβαιώνονται με το αίτημά σας.",
      addedToast: "Προστέθηκε στη λίστα επιλογών", removedToast: "Αφαιρέθηκε από τη λίστα επιλογών", viewList: "Προβολή λίστας",
      listEmpty: "Η λίστα σας είναι άδεια. Προσθέστε συλλογές ή μοντέλα με το εικονίδιο σελιδοδείκτη και στείλτε τα μαζί σε ένα αίτημα.",
      sendList: "Αίτημα για τις επιλογές", grip: "Grip", outdoor2: "2.0 (20 mm, εξωτ.)",
      roles: { wall: "Τοίχος", floor: "Δάπεδο", floorIn: "Δάπεδο εσωτ.", floorOut: "Δάπεδο εξωτ.", washbasin: "Νιπτήρας", niche: "Κόγχη", bench: "Πάγκος", poolEdge: "Χείλος πισίνας", kitchenModule: "Μονάδες", kitchenWall: "Τοίχος", table: "Τραπέζι", unit: "Έπιπλο" },
      apps: { floor: "Δάπεδα", wall: "Τοίχοι", outdoor: "Εξωτερικοί χώροι", pool: "Πισίνες", worktop: "Πάγκοι και έπιπλα" },
      looks: { stone: "Όψη πέτρας", terracotta: "Όψη terracotta" },
      groups: { slab: "Πλάκες μεγάλου μεγέθους", tile: "Πλακάκια", small: "Μικρά μεγέθη και ψηφιδωτά", brick: "Brick και λωρίδες" },
      facets: { brand: "Brand", look: "Όψη", app: "Χρήση", thk: "Πάχος", group: "Μορφή" },
      privacy: "Πολιτική απορρήτου", cookies: "Cookies", rights: "Με την επιφύλαξη παντός δικαιώματος.",
      showrooms: "Showrooms", directions: "Οδηγίες", hours: "Ωράριο", book: "Κλείστε ραντεβού", social: "Ακολουθήστε μας",
      assistTitle: "Δεν βρίσκετε αυτό που ψάχνετε;", assistBody: "Στα showrooms Περιστερίου και Κολωνακίου σας δείχνουμε δείγματα και εναλλακτικές από περισσότερους από 70 Ευρωπαίους κατασκευαστές.",
    },
    en: {
      lang: "en", home: "Home", company: "Company", products: "Products", brands: "Brands", moodboard: "Moodboard", contact: "Contact",
      search: "Search", searchLabel: "Search products, collections and brands", searchPh: "e.g. Pierre Vive, washbasin, Kronos",
      menu: "Menu", close: "Close", mainNav: "Main navigation", shortlist: "Shortlist", allProducts: "All products", allBrands: "All brands",
      save: "Add to shortlist", saved: "In your shortlist", removeFrom: "Remove from shortlist",
      filters: "Filters", clearAll: "Clear filters", sort: "Sort", sortRec: "Recommended", sortAZ: "A–Z",
      show: "Show", apply: "Apply", reset: "Reset", removeFilter: "Remove filter",
      collections: "collections", collection1: "collection", models: "models",
      emptyTitle: "No collections match these filters.", emptyBody: "Remove a filter or ask us: our advisers can suggest alternatives from the whole range.",
      colours: "Colours", colour: "Colour", surface: "Surface", format: "Size", thickness: "Thickness", code: "Code",
      requestSamples: "Request samples", askAbout: "Ask about this", visit: "Book a showroom visit", discussProject: "Discuss your project",
      download: "Download", request: "Request", onRequest: "On request", shownIn: "In this image",
      back: "Back", prev: "Previous image", next: "Next image", of: "of", imagePending: "Image pending",
      included: "Included", shownNot: "Shown, not part of this model", separate: "Sold separately or required",
      availability: "Availability and lead time are confirmed with your enquiry.",
      addedToast: "Added to your shortlist", removedToast: "Removed from your shortlist", viewList: "View shortlist",
      listEmpty: "Your shortlist is empty. Save collections or models with the bookmark icon and send them together in one enquiry.",
      sendList: "Enquire about these", grip: "Grip", outdoor2: "2.0 (20 mm, outdoor)",
      roles: { wall: "Wall", floor: "Floor", floorIn: "Indoor floor", floorOut: "Outdoor floor", washbasin: "Washbasin", niche: "Niche", bench: "Bench", poolEdge: "Pool edge", kitchenModule: "Units", kitchenWall: "Wall", table: "Table", unit: "Unit" },
      apps: { floor: "Floors", wall: "Walls", outdoor: "Outdoors", pool: "Pools", worktop: "Worktops and furniture" },
      looks: { stone: "Stone look", terracotta: "Terracotta look" },
      groups: { slab: "Large slabs", tile: "Tiles", small: "Small sizes and mosaics", brick: "Bricks and strips" },
      facets: { brand: "Brand", look: "Look", app: "Use", thk: "Thickness", group: "Format" },
      privacy: "Privacy policy", cookies: "Cookies", rights: "All rights reserved.",
      showrooms: "Showrooms", directions: "Directions", hours: "Opening hours", book: "Book a visit", social: "Follow us",
      assistTitle: "Can't find what you are looking for?", assistBody: "In our Peristeri and Kolonaki showrooms we show samples and alternatives from more than 70 European manufacturers.",
    },
  };
  NS.i18n = T;
  function t(lang) { return T[lang] || T.el; }
  function catLabel(id, lang) {
    var cs = (NS.demo && NS.demo.categories) || [];
    for (var i = 0; i < cs.length; i++) { if (cs[i].id === id) return cs[i][lang] || cs[i].el; }
    return id;
  }
  function clean(label) { return String(label).replace(/\*$/, ""); }

  /* ---------------- shortlist store (enquiry list, not a cart) ---------------- */
  var store = {
    items: [],
    has: function (id) { return this.items.some(function (x) { return x.id === id; }); },
    add: function (item) { if (!this.has(item.id)) { this.items.push(item); this.emit("add", item); } },
    remove: function (id) { var it = null; this.items = this.items.filter(function (x) { if (x.id === id) it = x; return x.id !== id; }); if (it) this.emit("remove", it); },
    toggle: function (item) { if (this.has(item.id)) this.remove(item.id); else this.add(item); return this.has(item.id); },
    emit: function (type, item) {
      document.querySelectorAll("[data-ad-count]").forEach(function (b) { b.textContent = String(store.items.length); b.setAttribute("data-count", String(store.items.length)); });
      document.querySelectorAll("[data-ad-save]").forEach(function (btn) { syncSave(btn); });
      document.querySelectorAll("[data-ad-shortlist-list]").forEach(function (el) { renderShortlist(el); });
      document.dispatchEvent(new CustomEvent("ad:shortlist", { detail: { type: type, item: item, items: store.items.slice() } }));
    },
  };
  NS.store = store;

  /* ================================================================ TEMPLATES ================================================================ */
  var tpl = {};
  NS.tpl = tpl;

  tpl.eyebrow = function (text) { return '<p class="ad-eyebrow">' + esc(text) + "</p>"; };

  tpl.saveButton = function (item, lang) {
    var s = t(lang);
    return '<button type="button" class="ad-savebtn" data-ad-save="' + attr(item) + '" aria-pressed="false" aria-label="' + esc(s.save + ": " + item.name) + '" data-label-on="' + esc(s.removeFrom + ": " + item.name) + '" data-label-off="' + esc(s.save + ": " + item.name) + '">' + icon("save", "ad-i-off") + icon("save-filled", "ad-i-on") + "</button>";
  };

  tpl.media = function (src, alt, opts) {
    opts = opts || {};
    var cls = "ad-media " + (opts.ratio || "ad-media--4x5") + (opts.contain ? " ad-media--contain" : "");
    if (!src) return '<div class="' + cls + ' ad-media--empty" role="img" aria-label="' + esc(opts.emptyLabel || T.el.imagePending) + '"><span class="ad-media__msg">' + icon("image", "ad-icon--sm") + esc(opts.emptyLabel || T.el.imagePending) + "</span></div>";
    return '<div class="' + cls + '"><img src="' + esc(src) + '" alt="' + esc(alt || "") + '"' + (opts.eager ? "" : ' loading="lazy"') + (opts.pos ? ' style="object-position:' + esc(opts.pos) + '"' : "") + "></div>";
  };

  tpl.swatchStrip = function (colours, max, lang) {
    if (!colours || !colours.length) return "";
    max = max || 6;
    var shown = colours.slice(0, max), rest = colours.length - shown.length;
    return '<ul class="ad-swatchstrip" aria-label="' + esc(t(lang).colours + ": " + colours.map(function (c) { return c.name; }).join(", ")) + '">' +
      shown.map(function (c) { return '<li title="' + esc(c.name) + '">' + (c.swatch ? '<img src="' + esc(c.swatch) + '" alt="" loading="lazy">' : "") + "</li>"; }).join("") +
      (rest > 0 ? '<li class="ad-swatchstrip__more" aria-hidden="true">+' + rest + "</li>" : "") + "</ul>";
  };

  tpl.collectionCard = function (c, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", href = opts.href || "#", m = (c.media && (c.media.card || c.media.hero)) || {};
    var facts = (c.facts && (c.facts[lang] || c.facts.el)) || [];
    var item = { id: c.id, kind: "collection", name: c.name, brand: brandName(c.brand), image: opts.noImage ? "" : m.src || "" };
    return '<article class="ad-card ad-card--collection' + (opts.state ? " " + opts.state : "") + '" data-ad-item data-id="' + esc(c.id) + '"' + (opts.facets ? ' data-facets="' + attr(opts.facets) + '"' : "") + ' data-sort-name="' + esc(norm(c.name)) + '" data-sort-rec="' + (opts.rank || 0) + '">' +
      '<div class="ad-card__media">' + tpl.media(opts.noImage ? "" : m.src, L(m.alt, lang), { ratio: "ad-media--4x5", eager: opts.eager, emptyLabel: t(lang).imagePending, pos: opts.pos }) + tpl.saveButton(item, lang) + "</div>" +
      '<div class="ad-card__body"><p class="ad-card__brand">' + esc(brandName(c.brand)) + "</p>" +
      '<h3 class="ad-card__name"><a href="' + esc(href) + '">' + esc(opts.nameOverride || c.name) + "</a></h3>" +
      (c.summary ? '<p class="ad-card__desc">' + esc(L(c.summary, lang)) + "</p>" : "") +
      (facts.length ? '<ul class="ad-facts">' + facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
      (opts.swatches === false ? "" : tpl.swatchStrip(c.colours, opts.maxSwatches || 6, lang)) +
      "</div></article>";
  };

  tpl.modelCard = function (m, opts) {
    opts = opts || {};
    var lang = opts.lang || "el";
    var item = { id: m.id, kind: "model", name: m.name, brand: brandName(m.brand), image: m.image || "", sel: opts.sel || "" };
    var sub = [m.programme, m.collection ? (NS.demo.collections.filter(function (c) { return c.id === m.collection; })[0] || {}).name : null].filter(Boolean).join(" · ");
    var line2 = opts.facts || [];
    return '<article class="ad-card ad-card--model' + (opts.state ? " " + opts.state : "") + '" data-ad-item data-id="' + esc(m.id) + '">' +
      '<div class="ad-card__media">' + tpl.media(m.image, L(m.alt, lang) || m.name, { ratio: "ad-media--1x1", contain: m.media === "isolated", emptyLabel: t(lang).imagePending }) + tpl.saveButton(item, lang) + "</div>" +
      '<div class="ad-card__body"><p class="ad-card__brand">' + esc(brandName(m.brand) + (sub ? " · " + sub : "")) + "</p>" +
      '<h3 class="ad-card__name"><a href="' + esc(opts.href || "#") + '">' + esc(m.name) + "</a></h3>" +
      '<p class="ad-card__type">' + esc(L(m.type, lang)) + "</p>" +
      (line2.length ? '<ul class="ad-facts">' + line2.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
      (opts.status ? '<p class="ad-status">' + icon("info", "ad-icon--sm") + "<span>" + esc(opts.status) + "</span></p>" : "") +
      "</div></article>";
  };

  tpl.swatch = function (s, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", cls = "ad-swatch" + (opts.size ? " ad-swatch--" + opts.size : "") + (s.status === "unavailable" ? " ad-swatch--unavailable" : "") + (s.status === "unknown" ? " ad-swatch--unknown" : "") + (opts.state ? " " + opts.state : "");
    var name = L(s.name, lang), note = s.note ? L(s.note, lang) : s.status === "unavailable" ? (lang === "en" ? "Not available" : "Μη διαθέσιμο") : "";
    var chip = s.swatch ? '<img src="' + esc(s.swatch) + '" alt="">' : s.status === "unknown" ? icon("plus", "ad-icon--sm") : "";
    return '<button type="button" role="radio" class="' + cls + '" aria-checked="' + (opts.checked ? "true" : "false") + '" tabindex="' + (opts.checked ? "0" : "-1") + '" data-value="' + esc(s.id) + '" data-label="' + esc(name) + '"' + (s.status === "unavailable" ? ' aria-disabled="true"' : "") + ">" +
      '<span class="ad-swatch__chip">' + chip + "</span>" +
      '<span class="ad-swatch__name">' + esc(name) + (note ? '<span class="ad-swatch__note">' + esc(note) + "</span>" : "") + "</span></button>";
  };

  tpl.swatchGroup = function (list, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", checked = opts.checked != null ? opts.checked : list[0] && list[0].id;
    var cur = list.filter(function (s) { return s.id === checked; })[0];
    var id = uid("sw");
    var visible = opts.max ? list.slice(0, opts.max) : list, hidden = opts.max ? list.slice(opts.max) : [];
    return '<fieldset class="ad-optiongroup"><legend id="' + id + '">' + esc(opts.legend || t(lang).colour) + ' <output data-ad-output>' + esc(cur ? L(cur.name, lang) : "") + "</output></legend>" +
      '<div class="ad-swatches" role="radiogroup" aria-labelledby="' + id + '" data-ad-swatches="' + esc(opts.name || "colour") + '">' +
      visible.map(function (s) { return tpl.swatch(s, { lang: lang, size: opts.size, checked: s.id === checked }); }).join("") +
      (hidden.length ? '<div class="ad-swatches__rest" hidden data-ad-rest>' + hidden.map(function (s) { return tpl.swatch(s, { lang: lang, size: opts.size, checked: s.id === checked }); }).join("") + '</div><button type="button" class="ad-btn ad-btn--ghost ad-swatches__more" data-ad-showrest aria-expanded="false">' + (lang === "en" ? "Show all " : "Εμφάνιση όλων ") + "(" + list.length + ")</button>" : "") +
      "</div></fieldset>";
  };

  tpl.pageNav = function (items, lang) {
    return '<nav class="ad-pagenav" aria-label="' + (lang === "en" ? "On this page" : "Σε αυτή τη σελίδα") + '" style="margin-top:24px"><span class="ad-pagenav__label">' + (lang === "en" ? "On this page" : "Σε αυτή τη σελίδα") + "</span>" +
      items.map(function (it) { return '<a href="' + esc(it[0]) + '">' + icon("chevron-down", "ad-icon--sm") + "<span>" + esc(it[1]) + "</span></a>"; }).join("") + "</nav>";
  };

  tpl.tabs = function (items, current, opts) {
    opts = opts || {};
    return '<nav class="ad-tabs" aria-label="' + esc(opts.label || "Υποκατηγορίες") + '"><ul class="ad-tabs__list">' +
      items.map(function (it) { return '<li><a class="ad-tab" href="#"' + (it.id === current ? ' aria-current="page"' : "") + ">" + esc(clean(it.label)) + "</a></li>"; }).join("") + "</ul></nav>";
  };

  /* -------- header, mega menu, mobile navigation, search -------- */
  tpl.megaMenu = function (lang, id) {
    var s = t(lang), cs = NS.demo.categories;
    function col(ids) {
      return ids.map(function (cid) {
        var c = cs.filter(function (x) { return x.id === cid; })[0];
        return '<div class="ad-mega__group"><a class="ad-mega__title" href="#">' + esc(c[lang] || c.el) + "</a>" +
          (c.subs.length ? '<ul class="ad-mega__list">' + c.subs.map(function (sb) { return '<li><a href="#">' + esc(clean(sb[lang] || sb.el)) + "</a></li>"; }).join("") + "</ul>" : "") + "</div>";
      }).join("");
    }
    return '<div class="ad-mega" id="' + esc(id) + '" hidden data-ad-popover><div class="ad-wrap"><div class="ad-mega__grid">' +
      "<div>" + col(["tiles"]) + "</div><div>" + col(["sanitary", "furniture", "mirrors", "enclosures"]) + "</div><div>" + col(["taps"]) + "</div><div>" + col(["parquet", "kitchens", "wellness", "radiators", "shading"]) + "</div>" +
      '</div><div class="ad-mega__foot"><a class="ad-arrowlink" href="#"><span>' + esc(s.allProducts) + "</span>" + icon("arrow-right") + '</a><a class="ad-arrowlink" href="#"><span>' + esc(s.allBrands) + "</span>" + icon("arrow-right") + "</a></div></div></div>";
  };

  tpl.header = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), D = NS.demo, menuId = uid("mega"), drawerId = opts.drawerId || uid("nav");
    var logo = lang === "en" ? D.logo.enInk : D.logo.grInk;
    var items = [["company", s.company, false], ["products", s.products, true], ["brands", s.brands, false], ["moodboard", s.moodboard, false], ["contact", s.contact, false]];
    return '<header class="ad-header">' +
      '<a class="ad-skip" href="#main">' + (lang === "en" ? "Skip to content" : "Μετάβαση στο περιεχόμενο") + "</a>" +
      '<div class="ad-wrap ad-header__bar">' +
      '<a class="ad-header__logo" href="#" aria-label="' + (lang === "en" ? "afoi Deli floor+bath, home" : "αφοι Δελη floor+bath, αρχική") + '"><img src="' + esc(logo) + '" alt="" width="168" height="41"></a>' +
      '<nav class="ad-header__nav" aria-label="' + esc(s.mainNav) + '"><ul>' +
      items.map(function (it) {
        if (it[2]) return '<li><button type="button" class="ad-navlink" aria-expanded="' + (opts.expanded ? "true" : "false") + '" aria-controls="' + menuId + '" data-ad-toggle' + (opts.active === "products" ? ' aria-current="page"' : "") + ">" + esc(it[1]) + icon("chevron-down") + "</button></li>";
        return '<li><a class="ad-navlink" href="#"' + (opts.active === it[0] ? ' aria-current="page"' : "") + ">" + esc(it[1]) + "</a></li>";
      }).join("") + "</ul></nav>" +
      '<div class="ad-header__tools">' +
      '<button type="button" class="ad-iconbtn" aria-label="' + esc(s.search) + '" data-ad-open-drawer="' + esc(opts.searchId || "") + '"' + (opts.searchId ? "" : " disabled") + ">" + icon("search") + "</button>" +
      '<div class="ad-lang"><a href="#" lang="el" hreflang="el"' + (lang === "el" ? ' aria-current="true"' : "") + ' aria-label="Ελληνικά">EL</a><a href="#" lang="en" hreflang="en"' + (lang === "en" ? ' aria-current="true"' : "") + ' aria-label="English">EN</a></div>' +
      '<button type="button" class="ad-iconbtn" aria-label="' + esc(s.shortlist) + '" data-ad-open-drawer="' + esc(opts.listId || "") + '">' + icon("save") + '<span class="ad-count" data-ad-count data-count="' + (opts.count || 0) + '">' + (opts.count || 0) + "</span></button>" +
      '<button type="button" class="ad-iconbtn ad-header__menu" aria-label="' + esc(s.menu) + '" aria-expanded="false" data-ad-open-drawer="' + esc(drawerId) + '">' + icon("menu") + "</button>" +
      "</div></div>" + tpl.megaMenu(lang, menuId) + "</header>";
  };

  tpl.mobileNav = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), D = NS.demo, id = opts.id || uid("nav"), subId = uid("sub");
    var cats = D.categories.map(function (c) { return '<a href="#">' + esc(c[lang] || c.el) + "</a>"; }).join("");
    return '<div class="ad-drawer' + (opts.inline ? " ad-drawer--inline" : "") + '" id="' + esc(id) + '"' + (opts.open ? "" : " hidden") + ' data-ad-drawer role="dialog" aria-modal="true" aria-label="' + esc(s.menu) + '">' +
      '<button type="button" class="ad-drawer__scrim" data-ad-close-drawer aria-label="' + esc(s.close) + '" tabindex="-1"></button>' +
      '<div class="ad-drawer__panel"><div class="ad-drawer__head"><img src="' + esc(lang === "en" ? D.logo.enInk : D.logo.grInk) + '" alt="" style="width:120px;height:auto">' +
      '<button type="button" class="ad-iconbtn" data-ad-close-drawer aria-label="' + esc(s.close) + '">' + icon("close") + "</button></div>" +
      '<div class="ad-drawer__body"><ul class="ad-navlist">' +
      '<li><button type="button" class="ad-navlist__item" aria-expanded="' + (opts.productsOpen ? "true" : "false") + '" aria-controls="' + subId + '" data-ad-toggle>' + esc(s.products) + icon("chevron-down") + '</button><div class="ad-navlist__sub" id="' + subId + '"' + (opts.productsOpen ? "" : " hidden") + ">" + cats + '<a href="#"><strong>' + esc(s.allProducts) + "</strong></a></div></li>" +
      '<li><a class="ad-navlist__item" href="#">' + esc(s.company) + "</a></li>" +
      '<li><a class="ad-navlist__item" href="#">' + esc(s.brands) + "</a></li>" +
      '<li><a class="ad-navlist__item" href="#">' + esc(s.moodboard) + "</a></li>" +
      '<li><a class="ad-navlist__item" href="#">' + esc(s.contact) + "</a></li></ul>" +
      '<div class="ad-lang" style="display:inline-flex;margin:16px 0 8px"><a href="#" lang="el" hreflang="el" aria-label="Ελληνικά"' + (lang === "el" ? ' aria-current="true"' : "") + '>EL</a><a href="#" lang="en" hreflang="en" aria-label="English"' + (lang === "en" ? ' aria-current="true"' : "") + ">EN</a></div>" +
      '<div class="ad-contactlist" style="margin-top:8px">' + D.showrooms.map(function (r) { return '<a href="tel:+30' + r.phones[0].replace(/\s/g, "") + '">' + icon("phone", "ad-icon--sm") + "<span>" + esc(L(r.name, lang)) + " · " + esc(r.phones[0]) + "</span></a>"; }).join("") + "</div>" +
      "</div></div></div>";
  };

  tpl.searchPanel = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), id = uid("search");
    return '<div class="ad-search" data-ad-search data-lang="' + lang + '">' +
      '<label class="ad-sr" for="' + id + '">' + esc(s.searchLabel) + "</label>" +
      '<div class="ad-search__field">' + icon("search") +
      '<input class="ad-search__input" id="' + id + '" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="' + id + '-list" autocomplete="off" placeholder="' + esc(s.searchPh) + '" value="' + esc(opts.query || "") + '" data-ad-search-input' + (opts.autofocus ? " data-ad-autofocus" : "") + ">" +
      '<button type="button" class="ad-iconbtn ad-search__clear" aria-label="' + (lang === "en" ? "Clear search" : "Καθαρισμός αναζήτησης") + '" data-ad-search-clear>' + icon("close") + "</button></div>" +
      '<div class="ad-search__results" id="' + id + '-list" role="listbox" aria-label="' + esc(s.search) + '" data-ad-search-results></div>' +
      '<p class="ad-sr" role="status" aria-live="polite" data-ad-search-status></p></div>';
  };

  tpl.searchDrawer = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), id = opts.id || uid("searchdlg");
    return '<div class="ad-drawer' + (opts.inline ? " ad-drawer--inline" : "") + '" id="' + esc(id) + '"' + (opts.open ? "" : " hidden") + ' data-ad-drawer role="dialog" aria-modal="true" aria-label="' + esc(s.search) + '">' +
      '<button type="button" class="ad-drawer__scrim" data-ad-close-drawer aria-label="' + esc(s.close) + '" tabindex="-1"></button>' +
      '<div class="ad-drawer__panel" style="width:min(100%,560px)"><div class="ad-drawer__head"><span class="ad-h3">' + esc(s.search) + '</span><button type="button" class="ad-iconbtn" data-ad-close-drawer aria-label="' + esc(s.close) + '">' + icon("close") + "</button></div>" +
      '<div class="ad-drawer__body" style="padding-top:16px">' + tpl.searchPanel({ lang: lang, query: opts.query, autofocus: true }) + "</div></div></div>";
  };

  NS.searchIndex = function (lang) {
    var D = NS.demo, out = [];
    D.collections.forEach(function (c) { out.push({ group: lang === "en" ? "Collections" : "Συλλογές", name: c.name, meta: brandName(c.brand) + " · " + catLabel(c.category, lang), image: (c.media.card || c.media.hero || {}).src, extra: norm(L(c.summary, lang)) + " " + (c.look ? norm(t(lang).looks[c.look] || "") : "") }); });
    D.collections.forEach(function (c) { (c.decors || []).forEach(function (m) { out.push({ group: lang === "en" ? "Models and decors" : "Μοντέλα και διακοσμητικά", name: c.name + " " + m.name, meta: brandName(m.brand) + " · " + L(m.type, lang), image: m.image, extra: "" }); }); });
    D.models.forEach(function (m) { out.push({ group: lang === "en" ? "Models and decors" : "Μοντέλα και διακοσμητικά", name: m.name, meta: brandName(m.brand) + " · " + L(m.type, lang), image: m.image || (m.gallery && m.gallery[0].src), extra: norm(L(m.type, lang)) + " νιπτηρασ νιπτηρεσ washbasin" }); });
    out.push({ group: lang === "en" ? "Kitchens" : "Κουζίνες", name: D.kitchen.name, meta: "Kronos · " + catLabel("kitchens", lang), image: D.kitchen.media.hero.src, extra: "κουζινα outdoor εξωτερικη" });
    D.categories.forEach(function (c) {
      out.push({ group: lang === "en" ? "Categories" : "Κατηγορίες", name: c[lang] || c.el, meta: lang === "en" ? "Category" : "Κατηγορία", image: "", extra: "" });
      c.subs.forEach(function (sb) { out.push({ group: lang === "en" ? "Categories" : "Κατηγορίες", name: clean(sb[lang] || sb.el), meta: c[lang] || c.el, image: "", extra: norm(sb.en) }); });
    });
    Object.keys(D.brands).forEach(function (k) { out.push({ group: "Brands", name: D.brands[k].name, meta: "Brand", image: "", extra: "" }); });
    return out;
  };

  /* -------- filters -------- */
  tpl.filterBar = function (cfg) {
    var lang = cfg.lang || "el", s = t(lang);
    var facets = cfg.facets.map(function (f) {
      var pid = uid("pop");
      return '<div class="ad-filter"><button type="button" class="ad-filterbtn" aria-expanded="false" aria-controls="' + pid + '" data-ad-toggle data-ad-facetbtn="' + esc(f.id) + '">' + esc(f.label) + '<span class="ad-filterbtn__n" aria-hidden="true"></span>' + icon("chevron-down") + "</button>" +
        '<div class="ad-popover" id="' + pid + '" hidden data-ad-popover role="group" aria-label="' + esc(f.label) + '">' +
        f.options.map(function (o) { return '<label class="ad-check"><input type="checkbox" data-facet="' + esc(f.id) + '" value="' + esc(o.id) + '"><span class="ad-check__text">' + esc(o.label) + '</span><span class="ad-check__n" data-ad-optcount="' + esc(f.id + ":" + o.id) + '"></span></label>'; }).join("") +
        '<div class="ad-popover__foot"><button type="button" class="ad-clear" data-ad-clear-facet="' + esc(f.id) + '">' + esc(s.reset) + '</button><button type="button" class="ad-btn ad-btn--primary" data-ad-close-popover>' + esc(s.show) + ' <span data-ad-resultnum></span></button></div></div></div>';
    }).join("");
    var sheetId = uid("sheet");
    return '<div class="ad-filterbar">' +
      '<button type="button" class="ad-filterbtn ad-filterbar__sheetbtn" data-ad-open-drawer="' + sheetId + '">' + icon("filter") + esc(s.filters) + '<span class="ad-filterbtn__n" data-ad-totalactive aria-hidden="true"></span></button>' +
      '<div class="ad-filterbar__facets">' + facets + "</div>" +
      '<div class="ad-select ad-filterbar__sort"><label class="ad-sr" for="' + sheetId + '-sort">' + esc(s.sort) + '</label><select id="' + sheetId + '-sort" data-ad-sort><option value="rec">' + esc(s.sort) + ": " + esc(s.sortRec) + '</option><option value="az">' + esc(s.sort) + ": " + esc(s.sortAZ) + "</option></select>" + icon("chevron-down") + "</div></div>" +
      '<div class="ad-listhead" style="margin-top:16px"><p class="ad-resultcount" role="status" aria-live="polite" data-ad-resultcount></p><div class="ad-chiprow" data-ad-chips></div><button type="button" class="ad-clear" data-ad-clear hidden>' + esc(s.clearAll) + "</button></div>" +
      tpl.filterSheet(cfg, sheetId);
  };

  tpl.filterSheet = function (cfg, id) {
    var lang = cfg.lang || "el", s = t(lang);
    return '<div class="ad-drawer ad-drawer--bottom' + (cfg.inlineSheet ? " ad-drawer--inline" : "") + '" id="' + esc(id) + '" ' + (cfg.sheetOpen ? "" : "hidden ") + 'data-ad-drawer role="dialog" aria-modal="true" aria-label="' + esc(s.filters) + '">' +
      '<button type="button" class="ad-drawer__scrim" data-ad-close-drawer aria-label="' + esc(s.close) + '" tabindex="-1"></button>' +
      '<div class="ad-drawer__panel"><div class="ad-drawer__head"><span class="ad-h3">' + esc(s.filters) + '</span><button type="button" class="ad-iconbtn" data-ad-close-drawer aria-label="' + esc(s.close) + '">' + icon("close") + "</button></div>" +
      '<div class="ad-drawer__body"><div class="ad-accordion">' +
      cfg.facets.map(function (f, i) {
        var pid = uid("acc");
        return '<div><button type="button" class="ad-accordion__btn" aria-expanded="' + (i === 0 ? "true" : "false") + '" aria-controls="' + pid + '" data-ad-toggle>' + esc(f.label) + '<span class="ad-accordion__val" data-ad-facetsummary="' + esc(f.id) + '"></span>' + icon("chevron-down") + '</button><div class="ad-accordion__panel" id="' + pid + '"' + (i === 0 ? "" : " hidden") + ">" +
          f.options.map(function (o) { return '<label class="ad-check"><input type="checkbox" data-facet="' + esc(f.id) + '" value="' + esc(o.id) + '"><span class="ad-check__text">' + esc(o.label) + '</span><span class="ad-check__n" data-ad-optcount="' + esc(f.id + ":" + o.id) + '"></span></label>'; }).join("") + "</div></div>";
      }).join("") + "</div></div>" +
      '<div class="ad-drawer__foot ad-btnrow" style="flex-wrap:nowrap"><button type="button" class="ad-btn ad-btn--secondary" data-ad-clear>' + esc(s.clearAll) + '</button><button type="button" class="ad-btn ad-btn--primary ad-btn--block" data-ad-close-drawer>' + esc(s.show) + ' <span data-ad-resultnum></span></button></div></div></div>';
  };

  NS.facetsFor = function (c) {
    return { brand: [c.brand], look: c.look ? [c.look] : [], app: c.applications || [], thk: (c.thickness || []).map(String), group: c.formatGroups || [] };
  };
  NS.facetConfig = function (lang) {
    var s = t(lang);
    return [
      { id: "brand", label: s.facets.brand, options: [{ id: "kronos", label: "Kronos" }, { id: "florim", label: "Florim" }] },
      { id: "look", label: s.facets.look, options: [{ id: "stone", label: s.looks.stone }, { id: "terracotta", label: s.looks.terracotta }] },
      { id: "app", label: s.facets.app, options: ["floor", "wall", "outdoor", "pool", "worktop"].map(function (k) { return { id: k, label: s.apps[k] }; }) },
      { id: "group", label: s.facets.group, options: ["slab", "tile", "small", "brick"].map(function (k) { return { id: k, label: s.groups[k] }; }) },
      { id: "thk", label: s.facets.thk, options: ["6", "8", "8.5", "9", "12", "20"].map(function (k) { return { id: k, label: mm(k, lang) }; }) },
    ];
  };

  /* -------- range explorer, format matrix, specs, downloads -------- */
  tpl.formatRows = function (c, colour, surface, lang) {
    var s = t(lang), rows = (c.formats && c.formats[surface]) || [];
    return rows.map(function (r) {
      var badges = (r.grip ? '<span class="ad-badge">' + esc(s.grip) + "</span> " : "") + (r.label ? '<span class="ad-badge">' + esc(r.label) + "</span>" : "");
      return '<div class="ad-formatlist__row"><span>' + esc(r.format) + " cm · " + esc(mm(r.thickness, lang)) + " " + badges + '</span><span class="ad-formatlist__code">' + esc(r.codes[colour] || "") + "</span><span></span></div>";
    }).join("");
  };

  tpl.explorer = function (c, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), colour = opts.colour || c.colours[0].id, surface = opts.surface || "noble";
    var surf = c.surfaces.filter(function (x) { return x.id === surface; })[0];
    var img = c.material[colour][surf.image];
    var cName = c.colours.filter(function (x) { return x.id === colour; })[0].name;
    var save = { id: c.id + "-" + colour + "-" + surface, kind: "selection", name: c.name + " " + cName + " " + surf.name, brand: brandName(c.brand), image: img.swatch, sel: cName + " · " + surf.name };
    return '<div class="ad-explorer" data-ad-explorer="' + esc(c.id) + '" data-lang="' + lang + '" data-colour="' + esc(colour) + '" data-surface="' + esc(surface) + '">' +
      '<div class="ad-explorer__media"><img src="' + esc(img.src) + '" alt="' + esc(c.name + " " + cName + " " + surf.name + (lang === "en" ? ", material close-up" : ", κοντινό υλικού")) + '" data-ad-explorer-img><span class="ad-explorer__tag" data-ad-explorer-tag>' + esc(cName + " · " + surf.name) + "</span></div>" +
      '<div class="ad-explorer__panel">' +
      tpl.swatchGroup(c.colours.map(function (x) { return { id: x.id, name: x.name, swatch: c.material[x.id][surf.image].swatch }; }), { lang: lang, legend: s.colour, size: "lg", checked: colour, name: "colour" }) +
      '<fieldset class="ad-optiongroup"><legend>' + esc(s.surface) + ' <output data-ad-surface-desc>' + esc(L(surf.desc, lang)) + "</output></legend>" +
      '<div class="ad-segmented" role="radiogroup" aria-label="' + esc(s.surface) + '" data-ad-segmented="surface">' +
      c.surfaces.map(function (x) { return '<button type="button" role="radio" aria-checked="' + (x.id === surface ? "true" : "false") + '" tabindex="' + (x.id === surface ? "0" : "-1") + '" data-value="' + esc(x.id) + '" data-label="' + esc(x.name) + '">' + esc(x.name) + "</button>"; }).join("") + "</div></fieldset>" +
      '<div><p class="ad-label" style="margin-bottom:8px">' + (lang === "en" ? "Available sizes" : "Διαθέσιμα μεγέθη") + ' <span class="ad-muted" data-ad-explorer-for>(' + esc(cName + " · " + surf.name) + ")</span></p>" +
      '<div class="ad-formatlist" data-ad-formats>' + tpl.formatRows(c, colour, surface, lang) + "</div>" +
      '<p class="ad-caption" style="margin-top:8px">' + (lang === "en" ? "Grip: textured anti-slip version. 2.0: 20 mm for outdoor use. Codes: supplier catalogue." : "Grip: αντιολισθηρή εκδοχή. 2.0: 20 mm για εξωτερικούς χώρους. Κωδικοί: κατάλογος κατασκευαστή.") + "</p></div>" +
      '<div class="ad-actions"><button type="button" class="ad-btn ad-btn--primary ad-btn--lg ad-btn--block" data-ad-enquire="samples">' + esc(s.requestSamples) + '</button><button type="button" class="ad-btn ad-btn--secondary ad-btn--block" data-ad-save="' + attr(save) + '" aria-pressed="false" data-label-on="' + esc(s.saved) + '" data-label-off="' + esc(s.save) + '" data-ad-save-text>' + icon("save") + "<span>" + esc(s.save) + "</span></button></div>" +
      "</div></div>";
  };

  tpl.formatMatrix = function (c, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), surfaces = c.surfaces, sizes = [];
    surfaces.forEach(function (x) { (c.formats[x.id] || []).forEach(function (r) { if (sizes.indexOf(r.format) < 0) sizes.push(r.format); }); });
    function cell(sid, size) {
      var rows = (c.formats[sid] || []).filter(function (r) { return r.format === size; });
      if (!rows.length) return '<td class="is-none"><span aria-hidden="true">—</span><span class="ad-sr">' + (lang === "en" ? "not offered" : "δεν διατίθεται") + "</span></td>";
      var thk = []; rows.forEach(function (r) { var k = mm(r.thickness, lang) + (r.grip ? " " + s.grip : "") + (r.label ? " (" + r.label + ")" : ""); if (thk.indexOf(k) < 0) thk.push(k); });
      return "<td>" + thk.map(function (k) { return '<span class="ad-badge">' + esc(k) + "</span>"; }).join(" ") + "</td>";
    }
    return '<div class="ad-tablewrap" tabindex="0" role="region" aria-label="' + esc(opts.caption || (lang === "en" ? "Sizes by surface" : "Μεγέθη ανά επιφάνεια")) + '"><table class="ad-table ad-table--matrix"><caption class="ad-sr">' + esc(opts.caption || (lang === "en" ? "Sizes and thicknesses by surface" : "Μεγέθη και πάχη ανά επιφάνεια")) + "</caption>" +
      '<thead><tr><th scope="col">' + esc(s.format) + " (cm)</th>" + surfaces.map(function (x) { return '<th scope="col">' + esc(x.name) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      sizes.map(function (size) { return '<tr><th scope="row">' + esc(size) + "</th>" + surfaces.map(function (x) { return cell(x.id, size); }).join("") + "</tr>"; }).join("") +
      "</tbody></table></div>" +
      '<p class="ad-legend"><span><span class="ad-badge">9 mm</span> ' + (lang === "en" ? "thickness offered" : "διαθέσιμο πάχος") + "</span><span><span class=\"ad-badge\">" + esc(s.grip) + "</span> " + (lang === "en" ? "anti-slip version" : "αντιολισθηρή εκδοχή") + "</span><span>— " + (lang === "en" ? "not offered" : "δεν διατίθεται") + "</span><span>" + (lang === "en" ? "Every size is offered in all four colours (supplier code tables)." : "Κάθε μέγεθος διατίθεται και στα τέσσερα χρώματα (πίνακες κωδικών κατασκευαστή).") + "</span></p>";
  };

  tpl.techTable = function (tech, opts) {
    opts = opts || {};
    var lang = opts.lang || "el";
    return '<div class="ad-tablewrap" tabindex="0" role="region" aria-label="' + (lang === "en" ? "Technical data" : "Τεχνικά χαρακτηριστικά") + '"><table class="ad-table ad-table--tech"><thead><tr><th scope="col">' + (lang === "en" ? "Property" : "Ιδιότητα") + "</th>" +
      tech.columns.map(function (c) { return '<th scope="col">' + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      tech.rows.map(function (r) {
        var cells = r.span ? '<td colspan="' + tech.columns.length + '">' + esc(r.values[0]) + "</td>" : r.values.map(function (v) { return "<td>" + esc(v) + "</td>"; }).join("");
        return '<tr><th scope="row">' + esc(L(r.label, lang)) + '<span class="ad-table__norm">' + esc(r.norm) + "</span></th>" + cells + "</tr>";
      }).join("") + "</tbody></table></div>" + (tech.source ? '<p class="ad-caption" style="margin-top:8px">' + (lang === "en" ? "Source: " : "Πηγή: ") + esc(tech.source) + "</p>" : "");
  };

  tpl.specs = function (rows, opts) {
    opts = opts || {};
    var lang = opts.lang || "el";
    return '<dl class="ad-specs' + (opts.compact ? " ad-specs--compact" : "") + '">' + rows.map(function (r) { return '<div class="ad-specs__row"><dt>' + esc(L(r.label, lang)) + "</dt><dd>" + esc(L(r.value, lang)) + "</dd></div>"; }).join("") + "</dl>";
  };

  tpl.downloads = function (list, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang);
    return '<ul class="ad-downloads">' + list.map(function (d) {
      var name = L(d.label, lang);
      var action = d.status === "available"
        ? '<a class="ad-btn ad-btn--secondary ad-download__action" href="' + esc(d.url) + '" download>' + icon("download") + "<span>" + esc(s.download) + '</span><span class="ad-sr">: ' + esc(name) + ", " + esc(d.type + " " + d.size) + "</span></a>"
        : '<button type="button" class="ad-btn ad-btn--ghost ad-download__action" data-ad-enquire="document" data-doc="' + esc(name) + '">' + esc(s.request) + '<span class="ad-sr">: ' + esc(name) + "</span></button>";
      return '<li class="ad-download"><span class="ad-download__type" aria-hidden="true">' + esc(d.type) + '</span><div><p class="ad-download__name">' + esc(name) + '</p><p class="ad-download__meta">' + esc([d.type, d.size !== "—" ? d.size : null, d.lang !== "—" ? d.lang : null, d.source].filter(Boolean).join(" · ")) + (d.status !== "available" ? " · " + esc(lang === "en" ? "sent on request" : "αποστέλλεται κατόπιν αιτήματος") : "") + "</p></div>" + action + "</li>";
    }).join("") + "</ul>";
  };

  tpl.shown = function (list, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang);
    if (!list || !list.length) return "";
    return '<div class="ad-shown"><p class="ad-shown__title">' + esc(s.shownIn) + "</p><ul>" + list.map(function (r) {
      return '<li><span class="ad-shown__role">' + esc(s.roles[r[0]] || r[0]) + '</span><span><a href="#">' + esc(r[1]) + "</a>" + (r[2] ? ' <span class="ad-tech">' + esc(r[2]) + "</span>" : "") + "</span></li>";
    }).join("") + "</ul></div>";
  };

  /* -------- gallery, info panel, set scope -------- */
  tpl.gallery = function (images, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), first = images[0];
    return '<div class="ad-gallery" data-ad-gallery="' + attr(images.map(function (g) { return { src: g.src, alt: L(g.alt, lang), shown: g.shown || null }; })) + '" data-lang="' + lang + '" tabindex="-1" aria-roledescription="' + (lang === "en" ? "gallery" : "συλλογή εικόνων") + '">' +
      '<div class="ad-gallery__stage"><img src="' + esc(first.src) + '" alt="' + esc(L(first.alt, lang)) + '" data-ad-gallery-img>' +
      '<span class="ad-gallery__counter" aria-hidden="true" data-ad-gallery-count>1 / ' + images.length + "</span>" +
      '<div class="ad-gallery__nav"><button type="button" class="ad-iconbtn" aria-label="' + esc(s.prev) + '" data-ad-gallery-prev>' + icon("chevron-left") + '</button><button type="button" class="ad-iconbtn" aria-label="' + esc(s.next) + '" data-ad-gallery-next>' + icon("chevron-right") + "</button></div></div>" +
      '<div class="ad-gallery__thumbs" role="list">' + images.map(function (g, i) { return '<div role="listitem"><button type="button" class="ad-gallery__thumb" data-ad-thumb="' + i + '" aria-current="' + (i === 0 ? "true" : "false") + '" aria-label="' + esc((lang === "en" ? "Image " : "Εικόνα ") + (i + 1) + " " + s.of + " " + images.length + ": " + L(g.alt, lang)) + '"><img src="' + esc(g.src) + '" alt="" loading="lazy"></button></div>'; }).join("") + "</div>" +
      '<div class="ad-figcaption" data-ad-gallery-caption>' + tpl.shown(first.shown, { lang: lang }) + "</div>" +
      '<p class="ad-sr" aria-live="polite" data-ad-gallery-live></p></div>';
  };

  tpl.scope = function (scope, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang);
    function list(arr, ic, cls) { return '<ul class="ad-scope__list' + (cls ? " " + cls : "") + '">' + arr.map(function (x) { return "<li>" + icon(ic) + "<span>" + esc(L(x, lang)) + "</span></li>"; }).join("") + "</ul>"; }
    return '<div class="ad-scope">' +
      (scope.included && scope.included.length ? '<div><p class="ad-scope__title">' + esc(s.included) + "</p>" + list(scope.included, "check") + "</div>" : "") +
      (scope.separate && scope.separate.length ? '<div><p class="ad-scope__title">' + esc(s.separate) + "</p>" + list(scope.separate, "plus") + "</div>" : "") +
      (scope.shown && scope.shown.length ? '<div><p class="ad-scope__title">' + esc(s.shownNot) + "</p>" + list(scope.shown, "minus", "ad-scope__list--shown") + "</div>" : "") +
      "</div>";
  };

  tpl.infoPanel = function (m, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang);
    var save = { id: m.id, kind: "model", name: m.name, brand: brandName(m.brand), image: m.gallery ? m.gallery[0].src : m.image, sel: L(m.finishes[0].name, lang) };
    return '<div class="ad-info">' +
      '<div class="ad-info__head"><p class="ad-brand-label">' + esc(brandName(m.brand)) + "</p><h1 class=\"ad-h1\">" + esc(m.name) + '</h1><p class="ad-info__programme">' + esc((m.programme ? m.programme + " · " : "") + L(m.type, lang)) + '</p><p class="ad-body-lg" style="margin-top:8px">' + esc(L(m.summary, lang)) + "</p></div>" +
      '<ul class="ad-features">' + m.features.map(function (f) { return "<li>" + icon("check") + "<span>" + esc(L(f, lang)) + "</span></li>"; }).join("") + "</ul>" +
      tpl.swatchGroup(m.finishes, { lang: lang, legend: lang === "en" ? "Cladding" : "Επένδυση", checked: m.finishes[0].id, name: "finish" }) +
      '<div class="ad-actions"><button type="button" class="ad-btn ad-btn--primary ad-btn--lg ad-btn--block" data-ad-enquire="info">' + esc((lang === "en" ? "Ask about " : "Ζητήστε πληροφορίες για ") + m.name.replace("Dave Cabinet ", "")) + '</button>' +
      '<button type="button" class="ad-btn ad-btn--secondary ad-btn--block" data-ad-save="' + attr(save) + '" aria-pressed="false" data-label-on="' + esc(s.saved) + '" data-label-off="' + esc(s.save) + '" data-ad-save-text>' + icon("save") + "<span>" + esc(s.save) + "</span></button>" +
      '<a class="ad-arrowlink" href="#" data-ad-enquire="showroom"><span>' + esc(s.visit) + "</span>" + icon("arrow-right") + "</a></div>" +
      '<div class="ad-notice">' + icon("info") + "<p>" + esc(s.availability) + "</p></div>" +
      "</div>";
  };

  /* -------- editorial and composition -------- */
  tpl.editorial = function (o) {
    var lang = o.lang || "el";
    return '<section class="ad-editorial' + (o.reverse ? " ad-editorial--reverse" : "") + '"><figure class="ad-editorial__media">' + tpl.media(o.image.src, L(o.image.alt, lang), { ratio: o.ratio || "ad-media--3x2", pos: o.pos }) + "</figure>" +
      '<div class="ad-editorial__text">' + tpl.eyebrow(L(o.eyebrow, lang)) + '<h2 class="ad-h2">' + esc(L(o.title, lang)) + '</h2><p class="ad-body">' + esc(L(o.body, lang)) + "</p>" + tpl.shown(o.shown || o.image.shown, { lang: lang }) +
      (o.link ? '<a class="ad-arrowlink" href="#"><span>' + esc(L(o.link, lang)) + "</span>" + icon("arrow-right") + "</a>" : "") + "</div></section>";
  };

  tpl.modulesSvg = function (k, lang) {
    var mods = k.composition, total = mods.reduce(function (a, m) { return a + m.width; }, 0);
    var W = 760, x0 = 64, usable = 660, sc = usable / total, H = k.dims.height * sc, top = 104, y = top;
    var parts = [], x = x0;
    mods.forEach(function (m) {
      var w = m.width * sc;
      parts.push('<rect class="m-box" x="' + x.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + H.toFixed(1) + '"/>');
      parts.push('<line class="m-dim" x1="' + (x + w / 2).toFixed(1) + '" y1="' + (y + 8) + '" x2="' + (x + w / 2).toFixed(1) + '" y2="' + (y + H - 8).toFixed(1) + '" stroke-dasharray="2 4"/>');
      if (m.id === "central") parts.push('<rect class="m-fit" x="' + (x + w * 0.16).toFixed(1) + '" y="' + (y - 22) + '" width="' + (w * 0.68).toFixed(1) + '" height="22"/>');
      if (m.id === "corner-b") parts.push('<path class="m-dim" d="M' + (x + w * 0.62).toFixed(1) + " " + y + "v-24h14\" style=\"stroke:var(--color-border-strong);stroke-width:1.5\"/>");
      parts.push('<text x="' + (x + w / 2).toFixed(1) + '" y="' + (top - 62) + '" text-anchor="middle">' + esc(L(m.label, lang)) + "</text>");
      if (m.fit) parts.push('<text class="m-small" x="' + (x + w / 2).toFixed(1) + '" y="' + (top - 44) + '" text-anchor="middle">' + esc(L(m.fit, lang)) + "</text>");
      var dy = y + H + 22;
      parts.push('<path class="m-dim" d="M' + (x + 2).toFixed(1) + " " + dy + "H" + (x + w - 2).toFixed(1) + "M" + (x + 2).toFixed(1) + " " + (dy - 5) + "v10M" + (x + w - 2).toFixed(1) + " " + (dy - 5) + 'v10"/>');
      parts.push('<text x="' + (x + w / 2).toFixed(1) + '" y="' + (dy + 18) + '" text-anchor="middle">' + m.width + " mm</text>");
      x += w;
    });
    parts.push('<path class="m-dim" d="M' + (x0 - 16) + " " + y + "V" + (y + H).toFixed(1) + "M" + (x0 - 21) + " " + y + "h10M" + (x0 - 21) + " " + (y + H).toFixed(1) + 'h10"/>');
    parts.push('<text x="' + (x0 - 24) + '" y="' + (y + H / 2 + 4).toFixed(1) + '" text-anchor="end">' + k.dims.height + "</text>");
    parts.push('<text class="m-small" x="' + (x0 - 24) + '" y="' + (y + H / 2 + 20).toFixed(1) + '" text-anchor="end">mm</text>');
    var h = Math.ceil(y + H + 52);
    return '<svg class="ad-modules" viewBox="0 0 ' + W + " " + h + '" role="img" aria-label="' + esc((lang === "en" ? "Composition shown: " : "Σύνθεση: ") + mods.map(function (m) { return L(m.label, lang) + (m.fit ? " " + L(m.fit, lang) : "") + " " + m.width + " mm"; }).join(", ") + "; " + (lang === "en" ? "height " : "ύψος ") + k.dims.height + " mm") + '">' + parts.join("") + "</svg>";
  };

  tpl.composition = function (k, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang);
    var save = { id: k.id, kind: "programme", name: k.name, brand: brandName(k.brand), image: k.media.hero.src, sel: lang === "en" ? "Composition: 3 units" : "Σύνθεση 3 μονάδων" };
    var total = k.composition.reduce(function (a, m) { return a + m.width; }, 0);
    return '<section class="ad-composition" aria-labelledby="' + esc(k.id) + '-t">' +
      '<figure>' + tpl.media(k.media.hero.src, L(k.media.hero.alt, lang), { ratio: "ad-media--wide", pos: "50% 62%" }) + '<figcaption class="ad-figcaption">' + tpl.shown(k.shown, { lang: lang }) + "</figcaption></figure>" +
      '<div class="ad-composition__grid"><div class="ad-stack" style="--ad-stack:16px">' + tpl.eyebrow(lang === "en" ? "Kitchen programme · composition" : "Πρόγραμμα κουζίνας · σύνθεση") +
      '<p class="ad-brand-label">' + esc(brandName(k.brand)) + '</p><h2 class="ad-h2" id="' + esc(k.id) + '-t">' + esc(k.name) + '</h2><p class="ad-body-lg">' + esc(L(k.summary, lang)) + "</p>" +
      tpl.specs(k.facts, { lang: lang, compact: true }) +
      '<div><p class="ad-label" style="margin-bottom:8px">' + (lang === "en" ? "Can integrate" : "Ενσωματώνει") + '</p><ul class="ad-pills">' + (k.integrates[lang] || k.integrates.el).map(function (x) { return '<li class="ad-chip ad-chip--static">' + esc(x) + "</li>"; }).join("") + "</ul></div>" +
      '<div class="ad-actions" style="margin-top:24px"><button type="button" class="ad-btn ad-btn--primary ad-btn--lg" data-ad-enquire="project">' + esc(s.discussProject) + '</button><button type="button" class="ad-btn ad-btn--secondary" data-ad-save="' + attr(save) + '" aria-pressed="false" data-label-on="' + esc(s.saved) + '" data-label-off="' + esc(s.save) + '" data-ad-save-text>' + icon("save") + "<span>" + esc(s.save) + "</span></button></div></div>" +
      '<div class="ad-stack" style="--ad-stack:16px"><p class="ad-label">' + (lang === "en" ? "Composition in the photograph" : "Η σύνθεση της φωτογραφίας") + "</p>" + '<div class="ad-modules-wrap" tabindex="0" role="region" aria-label="' + (lang === "en" ? "Front view of the composition" : "Πρόσοψη της σύνθεσης") + '">' + tpl.modulesSvg(k, lang) + "</div>" +
      '<p class="ad-caption">' + (lang === "en" ? "Schematic front view after the manufacturer's drawing. Sum of unit widths " + total + " mm (calculated). Depth 600 mm." : "Σχηματική πρόσοψη από το σχέδιο του κατασκευαστή. Άθροισμα πλατών " + total + " mm (υπολογισμός). Βάθος 600 mm.") + "</p>" +
      '<figure style="margin-top:16px">' + '<img src="' + esc(k.media.drawing.src) + '" alt="' + esc(L(k.media.drawing.alt, lang)) + '" loading="lazy" style="width:100%;height:auto;border:1px solid var(--color-border-subtle)"><figcaption class="ad-caption" style="margin-top:6px">' + (lang === "en" ? "Manufacturer drawing (Kronos)." : "Σχέδιο κατασκευαστή (Kronos).") + "</figcaption></figure></div></div></section>";
  };

  /* -------- enquiry, showrooms, footer, assist -------- */
  tpl.enquiryForm = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), id = uid("enq"), D = NS.demo;
    var types = lang === "en"
      ? [["info", "Information", "About products and availability"], ["samples", "Samples", "Tile and material samples"], ["project", "Project", "Selections for a whole project"], ["showroom", "Showroom visit", "A time with an adviser"]]
      : [["info", "Πληροφορίες", "Για προϊόντα και διαθεσιμότητα"], ["samples", "Δείγματα", "Δείγματα πλακιδίων και υλικών"], ["project", "Μελέτη έργου", "Επιλογές για ολόκληρο έργο"], ["showroom", "Ραντεβού showroom", "Συνάντηση με σύμβουλο"]];
    var roles = lang === "en" ? ["Homeowner", "Architect or interior designer", "Engineer or contractor", "Hotel or developer", "Other"] : ["Ιδιώτης", "Αρχιτέκτονας ή διακοσμητής", "Μηχανικός ή κατασκευαστής", "Ξενοδοχείο ή developer", "Άλλο"];
    function field(name, label, type, req, hint, extra) {
      var fid = id + "-" + name;
      return '<div class="ad-field"><label class="ad-field__label" for="' + fid + '">' + esc(label) + (req ? "" : ' <span class="ad-field__opt">(' + (lang === "en" ? "optional" : "προαιρετικό") + ")</span>") + "</label>" +
        (hint ? '<p class="ad-field__hint" id="' + fid + '-hint">' + esc(hint) + "</p>" : "") +
        (type === "textarea" ? '<textarea class="ad-textarea" id="' + fid + '" name="' + name + '"' + (req ? " data-ad-required" : "") + (hint ? ' aria-describedby="' + fid + '-hint"' : "") + ">" + esc(extra || "") + "</textarea>"
          : '<input class="ad-input" id="' + fid + '" name="' + name + '" type="' + type + '"' + (req ? " data-ad-required" : "") + (type === "email" ? ' autocomplete="email"' : type === "tel" ? ' autocomplete="tel"' : name === "name" ? ' autocomplete="name"' : "") + (hint ? ' aria-describedby="' + fid + '-hint"' : "") + ">") +
        '<p class="ad-field__error" id="' + fid + '-error" hidden>' + icon("alert") + "<span></span></p></div>";
    }
    var ctx = opts.context || [];
    return '<form class="ad-form" novalidate data-ad-enquiry data-lang="' + lang + '" aria-labelledby="' + id + '-title">' +
      '<div class="ad-notice ad-notice--error" tabindex="-1" hidden data-ad-errorsummary>' + icon("alert") + '<div><p class="ad-notice__title">' + (lang === "en" ? "Please check the following:" : "Ελέγξτε τα παρακάτω:") + "</p><ul data-ad-errorlist></ul></div></div>" +
      '<h2 class="ad-h2" id="' + id + '-title" tabindex="-1" data-ad-form-title>' + esc(opts.title || (lang === "en" ? "Enquiry" : "Αίτημα")) + "</h2>" +
      '<fieldset class="ad-fieldset"><legend>' + (lang === "en" ? "What do you need?" : "Τι χρειάζεστε;") + '</legend><div class="ad-choices">' +
      types.map(function (ty, i) { return '<label class="ad-choice"><input type="radio" name="type" value="' + ty[0] + '"' + ((opts.type || "info") === ty[0] ? " checked" : "") + '><span class="ad-choice__title">' + esc(ty[1]) + '</span><span class="ad-choice__desc">' + esc(ty[2]) + "</span></label>"; }).join("") + "</div></fieldset>" +
      '<div class="ad-field"><p class="ad-field__label">' + (lang === "en" ? "About" : "Σχετικά με") + '</p><ul class="ad-chiprow" data-ad-context>' +
      (ctx.length ? ctx.map(function (c) { return '<li><button type="button" class="ad-chip ad-chip--context" data-ad-remove-context aria-label="' + esc((lang === "en" ? "Remove " : "Αφαίρεση ") + c) + '">' + esc(c) + icon("close") + "</button></li>"; }).join("") : '<li class="ad-field__hint">' + (lang === "en" ? "No products attached. Describe what you need below." : "Δεν έχουν επισυναφθεί προϊόντα. Περιγράψτε τι χρειάζεστε παρακάτω.") + "</li>") + "</ul></div>" +
      '<div class="ad-form__row ad-form__row--2"><div class="ad-field"><label class="ad-field__label" for="' + id + '-room">Showroom</label><div class="ad-select ad-select--block"><select id="' + id + '-room" name="showroom">' +
      D.showrooms.map(function (r) { return '<option value="' + r.id + '"' + (opts.showroom === r.id ? " selected" : "") + ">" + esc(L(r.name, lang)) + "</option>"; }).join("") + '<option value="any"' + (opts.showroom ? "" : " selected") + ">" + (lang === "en" ? "Either" : "Όποιο εξυπηρετεί") + "</option></select>" + icon("chevron-down") + "</div></div>" +
      '<div class="ad-field"><label class="ad-field__label" for="' + id + '-role">' + (lang === "en" ? "You are" : "Είστε") + '</label><div class="ad-select ad-select--block"><select id="' + id + '-role" name="role">' + roles.map(function (r) { return "<option>" + esc(r) + "</option>"; }).join("") + "</select>" + icon("chevron-down") + "</div></div></div>" +
      '<div class="ad-form__row ad-form__row--2">' + field("name", lang === "en" ? "Full name" : "Ονοματεπώνυμο", "text", true) + field("email", "Email", "email", true, lang === "en" ? "We reply to this address." : "Θα σας απαντήσουμε σε αυτή τη διεύθυνση.") + "</div>" +
      '<div class="ad-form__row ad-form__row--2">' + field("phone", lang === "en" ? "Phone" : "Τηλέφωνο", "tel", false) + field("area", lang === "en" ? "Project area" : "Περιοχή έργου", "text", false) + "</div>" +
      field("message", lang === "en" ? "Message" : "Μήνυμα", "textarea", false, null, opts.message || "") +
      '<div class="ad-field"><label class="ad-consent"><input type="checkbox" name="consent" data-ad-required id="' + id + '-consent" aria-describedby="' + id + '-consent-error"><span>' + (lang === "en" ? "I agree that AFOI DELI may use these details to answer my enquiry (" : "Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου για την απάντηση στο αίτημα (") + '<a class="ad-link" href="#">' + esc(s.privacy) + "</a>).</span></label>" +
      '<p class="ad-field__error" id="' + id + '-consent-error" hidden>' + icon("alert") + "<span></span></p></div>" +
      '<div class="ad-btnrow"><button type="submit" class="ad-btn ad-btn--primary ad-btn--lg"><span class="ad-spinner" aria-hidden="true"></span><span data-ad-submit-label>' + (lang === "en" ? "Send enquiry" : "Αποστολή αιτήματος") + "</span></button>" +
      '<span class="ad-caption">' + (lang === "en" ? "Demo form: nothing is sent." : "Δοκιμαστική φόρμα: δεν αποστέλλεται τίποτα.") + "</span></div>" +
      '<div class="ad-notice ad-notice--success" role="status" hidden data-ad-demo-result>' + icon("check") + '<div><p class="ad-notice__title">' + (lang === "en" ? "Demo only: your enquiry was NOT sent." : "Δοκιμαστική λειτουργία: το αίτημα ΔΕΝ στάλθηκε.") + '</p><p data-ad-demo-summary></p></div></div>' +
      "</form>";
  };

  tpl.showroomCard = function (r, opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang);
    return '<article class="ad-showroom"><h3 class="ad-showroom__name">' + esc(L(r.name, lang)) + "</h3>" +
      "<address>" + (r.address[lang] || r.address.el).map(esc).join("<br>") + "</address>" +
      '<dl class="ad-hours" aria-label="' + esc(s.hours) + '">' + r.hours.map(function (h) { return "<dt>" + esc(h[lang] || h.el) + "</dt><dd>" + esc(lang === "en" && h.tEn ? h.tEn : h.t) + "</dd>"; }).join("") + "</dl>" +
      '<div class="ad-contactlist">' + r.phones.map(function (p) { return '<a href="tel:+30' + p.replace(/\s/g, "") + '">' + icon("phone", "ad-icon--sm") + "<span>" + esc(p) + "</span></a>"; }).join("") +
      '<a href="mailto:' + esc(r.email) + '">' + icon("mail", "ad-icon--sm") + "<span>" + esc(r.email) + '</span></a><a href="' + esc(r.maps) + '" target="_blank" rel="noopener">' + icon("pin", "ad-icon--sm") + "<span>" + esc(s.directions) + '</span><span class="ad-sr"> (' + (lang === "en" ? "opens in a new tab" : "ανοίγει σε νέα καρτέλα") + ")</span></a></div>" +
      '<div><button type="button" class="ad-btn ad-btn--secondary" data-ad-enquire="showroom" data-showroom="' + esc(r.id) + '">' + icon("calendar") + "<span>" + esc(s.book) + "</span></button></div></article>";
  };

  tpl.footer = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), D = NS.demo;
    var top = ["tiles", "sanitary", "taps", "furniture", "parquet", "kitchens"];
    return '<footer class="ad-footer ad-inverse"><div class="ad-wrap"><div class="ad-footer__grid">' +
      '<div class="ad-footer__brand"><img src="' + esc(lang === "en" ? D.logo.enPaper : D.logo.grPaper) + '" alt="' + (lang === "en" ? "afoi Deli floor+bath" : "αφοι Δελη floor+bath") + '" width="168" height="41"><p class="ad-footer__room" style="margin-top:20px">' + (lang === "en" ? "Floors, baths and kitchens since " : "Δάπεδα, μπάνια και κουζίνες από το ") + D.company.since + ".</p></div>" +
      '<nav class="ad-footer__col" aria-label="' + esc(s.products) + '"><p class="ad-footer__title">' + esc(s.products) + '</p><ul class="ad-footer__list">' + top.map(function (c) { return '<li><a href="#">' + esc(catLabel(c, lang)) + "</a></li>"; }).join("") + '<li><a href="#">' + esc(s.allProducts) + "</a></li></ul></nav>" +
      '<nav class="ad-footer__col" aria-label="' + esc(s.company) + '"><p class="ad-footer__title">' + esc(s.company) + '</p><ul class="ad-footer__list"><li><a href="#">' + esc(s.company) + '</a></li><li><a href="#">' + esc(s.brands) + '</a></li><li><a href="#">' + esc(s.moodboard) + '</a></li><li><a href="#">' + esc(s.contact) + '</a></li><li><a href="#">Facebook</a></li><li><a href="#">Instagram</a></li></ul></nav>' +
      '<div class="ad-footer__col ad-footer__col--wide"><p class="ad-footer__title">' + esc(s.showrooms) + '</p><div class="ad-footer__rooms">' + D.showrooms.map(function (r) {
        return '<div class="ad-footer__room"><strong>' + esc(L(r.name, lang)) + "</strong>" + (r.address[lang] || r.address.el).map(esc).join("<br>") + "<br>" + r.phones.map(function (p) { return '<a href="tel:+30' + p.replace(/\s/g, "") + '">' + esc(p) + "</a>"; }).join(" · ") + "<br>" + r.hours.map(function (h) { return esc((h[lang] || h.el).replace("Δευτέρα – Παρασκευή", "Δευ–Παρ").replace("Monday – Friday", "Mon–Fri").replace("Σάββατο", "Σάβ").replace("Saturday", "Sat") + " " + (lang === "en" && h.tEn ? h.tEn : h.t)); }).join(" · ") + "</div>";
      }).join("") + "</div></div></div>" +
      '<div class="ad-footer__bottom"><span>© <span data-ad-year>' + new Date().getFullYear() + "</span> " + esc(D.company[lang] || D.company.el) + " · " + '<a href="#">' + esc(s.privacy) + '</a> · <a href="#">' + esc(s.cookies) + '</a></span><span class="ad-lang"><a href="#" lang="el" hreflang="el" aria-label="Ελληνικά"' + (lang === "el" ? ' aria-current="true"' : "") + '>EL</a><a href="#" lang="en" hreflang="en" aria-label="English"' + (lang === "en" ? ' aria-current="true"' : "") + '>EN</a></span><a class="ad-footer__url" href="#">' + esc(D.company.web) + "</a></div>" +
      "</div></footer>";
  };

  tpl.assist = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang);
    return '<aside class="ad-assist"><div class="ad-stack" style="--ad-stack:8px"><h2 class="ad-h3">' + esc(s.assistTitle) + '</h2><p class="ad-body-sm ad-measure">' + esc(s.assistBody) + '</p></div><div class="ad-btnrow"><a class="ad-btn ad-btn--secondary" href="#">' + icon("calendar") + "<span>" + esc(s.visit) + '</span></a><a class="ad-btn ad-btn--ghost" href="tel:+302105772304">' + icon("phone") + "<span>210 5772304</span></a></div></aside>";
  };

  tpl.backlink = function (label, extra) {
    return '<div class="ad-contextbar"><a class="ad-backlink" href="#">' + icon("arrow-left", "ad-icon--sm") + "<span>" + esc(label) + "</span></a>" + (extra ? '<span class="ad-caption">' + esc(extra) + "</span>" : "") + "</div>";
  };

  tpl.shortlistDrawer = function (opts) {
    opts = opts || {};
    var lang = opts.lang || "el", s = t(lang), id = opts.id || uid("list");
    return '<div class="ad-drawer' + (opts.inline ? " ad-drawer--inline" : "") + '" id="' + esc(id) + '"' + (opts.open ? "" : " hidden") + ' data-ad-drawer role="dialog" aria-modal="true" aria-label="' + esc(s.shortlist) + '">' +
      '<button type="button" class="ad-drawer__scrim" data-ad-close-drawer aria-label="' + esc(s.close) + '" tabindex="-1"></button>' +
      '<div class="ad-drawer__panel"><div class="ad-drawer__head"><span class="ad-h3">' + esc(s.shortlist) + ' (<span data-ad-count data-count="0">0</span>)</span><button type="button" class="ad-iconbtn" data-ad-close-drawer aria-label="' + esc(s.close) + '">' + icon("close") + "</button></div>" +
      '<div class="ad-drawer__body"><div data-ad-shortlist-list data-lang="' + lang + '"></div></div>' +
      '<div class="ad-drawer__foot"><button type="button" class="ad-btn ad-btn--primary ad-btn--block" data-ad-enquire="list">' + esc(s.sendList) + '</button><p class="ad-caption" style="margin-top:8px">' + (lang === "en" ? "A shortlist is not an order: no prices, no checkout." : "Η λίστα δεν είναι παραγγελία: χωρίς τιμές και πληρωμή.") + "</p></div></div></div>";
  };

  tpl.toast = function () { return '<div class="ad-toast" role="status" aria-live="polite" hidden data-ad-toast></div>'; };

  /* ================================================================ PAGE RECIPES ================================================================
     Reference compositions used by the proof layouts. In WordPress these map to templates (archive-product, single-collection,
     single-model); in Next.js to route components. They take ids and options only: content comes from AfoiDeli.demo. */
  var pages = (NS.pages = {});
  function chrome(o, body) {
    var lang = o.lang || "el", ids = { nav: uid("nav"), search: uid("srch"), list: uid("list") };
    return tpl.header({ lang: lang, active: o.active || "products", drawerId: ids.nav, searchId: ids.search, listId: ids.list }) +
      '<main id="main">' + body + "</main>" + (o.noFooter ? "" : tpl.footer({ lang: lang })) +
      tpl.mobileNav({ lang: lang, id: ids.nav, inline: o.inline }) + tpl.searchDrawer({ lang: lang, id: ids.search, inline: o.inline }) + tpl.shortlistDrawer({ lang: lang, id: ids.list, inline: o.inline }) + tpl.toast();
  }
  function sectionHead(eyebrow, title, extra) {
    return '<div class="ad-stack" style="--ad-stack:12px;margin-bottom:32px">' + tpl.eyebrow(eyebrow) + '<h2 class="ad-h2">' + esc(title) + "</h2>" + (extra || "") + "</div>";
  }

  pages.category = function (o) {
    o = o || {};
    var lang = o.lang || "el", s = t(lang), D = NS.demo, tiles = D.categories[0];
    var tabs = [{ id: "all", label: lang === "en" ? "All" : "Όλα" }].concat(tiles.subs.map(function (x) { return { id: x.id, label: x[lang] || x.el }; }));
    var body = '<div class="ad-wrap" style="padding-top:32px">' +
      '<div class="ad-stack" style="--ad-stack:8px;margin-bottom:24px"><h1 class="ad-h1">' + esc(catLabel("tiles", lang)) + '</h1><p class="ad-body ad-muted ad-measure">' + (lang === "en" ? "Tiles for bathrooms, kitchens and outdoor spaces, in every look, colour and size." : "Πλακάκια για μπάνιο, κουζίνα και εξωτερικούς χώρους, σε κάθε όψη, χρώμα και μέγεθος.") + "</p></div>" +
      tpl.tabs(tabs, "all", { label: lang === "en" ? "Tile types" : "Είδη πλακιδίων" }) +
      '<div data-ad-filters data-lang="' + lang + '" style="margin-top:24px">' + tpl.filterBar({ lang: lang, facets: NS.facetConfig(lang), inlineSheet: o.inline }) +
      '<div class="ad-grid ad-grid--collections" style="margin-top:24px" data-ad-items>' + D.collections.map(function (c, i) { return tpl.collectionCard(c, { lang: lang, facets: NS.facetsFor(c), rank: i, eager: i < 3 }); }).join("") + "</div>" +
      '<div class="ad-empty" data-ad-empty hidden style="margin-top:24px"><h3 class="ad-h3">' + esc(s.emptyTitle) + '</h3><p class="ad-body-sm ad-measure">' + esc(s.emptyBody) + '</p><div class="ad-btnrow"><button type="button" class="ad-btn ad-btn--secondary" data-ad-clear>' + esc(s.clearAll) + "</button></div></div>" +
      '<div class="ad-listfoot"><p class="ad-resultcount" data-ad-resultcount></p></div></div></div>' +
      '<div class="ad-wrap ad-section--tight" style="padding-top:48px">' + tpl.assist({ lang: lang }) + "</div>";
    return chrome(o, body);
  };

  pages.collection = function (o) {
    o = o || {};
    var lang = o.lang || "el", s = t(lang), D = NS.demo, c = D.collections[0];
    var save = { id: c.id, kind: "collection", name: c.name, brand: brandName(c.brand), image: c.media.hero.src };
    var facts = lang === "en" ? ["4 colours", "Noble, Ancienne, Trace", "6 / 9 / 20 mm", "Floors, walls, outdoors"] : ["4 χρώματα", "Noble, Ancienne, Trace", "6 / 9 / 20 mm", "Δάπεδα, τοίχοι, εξωτερικοί χώροι"];
    var intro = '<div class="ad-wrap" style="padding-top:8px">' + tpl.backlink(catLabel("tiles", lang), clean(lang === "en" ? "Stone look" : "Όψη πέτρας")) +
      '<div class="ad-cols" style="margin-top:8px;align-items:end"><div class="ad-span-5 ad-stack">' +
      '<p class="ad-brand-label">' + esc(brandName(c.brand)) + '</p><h1 class="ad-h1" style="margin-top:6px">' + esc(c.name) + '</h1><p class="ad-body-lg" style="margin-top:16px">' + esc(L(c.intro, lang)) + "</p>" +
      '<ul class="ad-facts" style="margin-top:16px">' + facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
      '<div class="ad-btnrow" style="margin-top:24px"><button type="button" class="ad-btn ad-btn--primary" data-ad-enquire="samples">' + esc(s.requestSamples) + '</button><button type="button" class="ad-btn ad-btn--secondary" data-ad-save="' + attr(save) + '" aria-pressed="false" data-label-on="' + esc(s.saved) + '" data-label-off="' + esc(s.save) + '" data-ad-save-text>' + icon("save") + "<span>" + esc(s.save) + "</span></button></div>" +
      tpl.pageNav([["#range", lang === "en" ? "Colours" : "Χρώματα"], ["#sizes", lang === "en" ? "Sizes" : "Μεγέθη"], ["#decors", lang === "en" ? "Decors" : "Διακοσμητικά"], ["#technical", lang === "en" ? "Technical" : "Τεχνικά"], ["#files", lang === "en" ? "Files" : "Αρχεία"]], lang) + "</div>" +
      '<figure class="ad-span-6 ad-start-7">' + tpl.media(c.media.hero.src, L(c.media.hero.alt, lang), { ratio: "ad-media--3x2", eager: true, pos: "50% 62%" }) + "</figure></div></div>";
    var range = '<section class="ad-wrap ad-section" id="range" style="padding-top:64px">' + sectionHead(lang === "en" ? "Range" : "Γκάμα", lang === "en" ? "Colours and surfaces" : "Χρώματα και επιφάνειες") + tpl.explorer(c, { lang: lang, colour: "loire", surface: "noble" }) + "</section>";
    var matrix = '<section class="ad-wrap" id="sizes" style="padding-bottom:96px">' + sectionHead(lang === "en" ? "Sizes" : "Μεγέθη", lang === "en" ? "Sizes by surface and thickness" : "Μεγέθη ανά επιφάνεια και πάχος") + tpl.formatMatrix(c, { lang: lang }) + "</section>";
    var decors = '<section class="ad-wrap" id="decors" style="padding-bottom:96px">' + sectionHead(lang === "en" ? "Decors" : "Διακοσμητικά", lang === "en" ? "Decors and mosaics" : "Διακοσμητικά και ψηφιδωτά", '<p class="ad-body ad-muted ad-measure">' + (lang === "en" ? "Each decor comes in the four colours of the range." : "Κάθε διακοσμητικό διατίθεται στα τέσσερα χρώματα της σειράς.") + "</p>") +
      '<div class="ad-grid ad-grid--models">' + c.decors.map(function (d) { return tpl.modelCard(d, { lang: lang, facts: [d.format + " cm", d.thickness + " mm", lang === "en" ? "4 colours" : "4 χρώματα"] }); }).join("") + "</div></section>";
    var editorial = '<section class="ad-wrap" style="padding-bottom:96px">' + tpl.editorial({ lang: lang, image: c.media.editorial, eyebrow: c.editorial.eyebrow, title: c.editorial.title, body: c.editorial.body, ratio: "ad-media--3x2", pos: "50% 55%" }) + "</section>";
    var tech = '<section class="ad-section ad-section--subtle" id="technical"><div class="ad-wrap">' + sectionHead(lang === "en" ? "Technical" : "Τεχνικά", lang === "en" ? "Technical data" : "Τεχνικά χαρακτηριστικά") + tpl.techTable(c.technical, { lang: lang }) +
      '<div class="ad-cols" id="files" style="margin-top:64px"><div class="ad-span-7"><h3 class="ad-h3" style="margin-bottom:16px">' + (lang === "en" ? "Files" : "Αρχεία") + "</h3>" + tpl.downloads(c.downloads, { lang: lang }) + "</div>" +
      '<div class="ad-span-4 ad-start-9 ad-stack"><h3 class="ad-h3">' + (lang === "en" ? "See it in person" : "Δείτε το από κοντά") + '</h3><p class="ad-body-sm">' + (lang === "en" ? "Request samples or book a time with an adviser in Peristeri or Kolonaki." : "Ζητήστε δείγματα ή κλείστε ραντεβού με σύμβουλο στο Περιστέρι ή στο Κολωνάκι.") + '</p><div class="ad-actions"><button type="button" class="ad-btn ad-btn--primary ad-btn--block" data-ad-enquire="samples">' + esc(s.requestSamples) + '</button><button type="button" class="ad-btn ad-btn--secondary ad-btn--block" data-ad-enquire="showroom">' + icon("calendar") + "<span>" + esc(s.visit) + "</span></button></div></div></div></div></section>";
    var enquiry = '<section class="ad-wrap ad-section" id="enquiry"><div class="ad-enquiry"><div class="ad-stack">' + tpl.eyebrow(lang === "en" ? "Samples and information" : "Δείγματα και πληροφορίες") + '<h2 class="ad-h2">' + (lang === "en" ? "Ask about Pierre Vive" : "Ρωτήστε για το Pierre Vive") + '</h2><p class="ad-body ad-measure">' + (lang === "en" ? "The colour and surface you choose in the range are added below." : "Το χρώμα και η επιφάνεια που επιλέγετε στη γκάμα προστίθενται παρακάτω.") + "</p></div>" +
      tpl.enquiryForm({ lang: lang, type: "samples", context: ["Pierre Vive"], title: lang === "en" ? "Your request" : "Το αίτημά σας" }) + "</div></section>";
    return chrome(o, intro + range + matrix + decors + editorial + tech + enquiry);
  };

  pages.model = function (o) {
    o = o || {};
    var lang = o.lang || "el", s = t(lang), D = NS.demo, m = D.models[0];
    var body = '<div class="ad-wrap" style="padding-top:8px">' + tpl.backlink(catLabel("furniture", lang)) +
      '<div class="ad-product" style="margin-top:8px"><div class="ad-product__media">' + tpl.gallery(m.gallery, { lang: lang }) + '</div><div class="ad-product__info">' + tpl.infoPanel(m, { lang: lang }) + "</div></div></div>" +
      '<section class="ad-wrap ad-section"><div class="ad-cols"><div class="ad-span-6">' + sectionHead(lang === "en" ? "Scope" : "Περιεχόμενο", lang === "en" ? "What Highline includes" : "Τι περιλαμβάνει το Highline") + tpl.scope(m.scope, { lang: lang }) + "</div>" +
      '<div class="ad-span-5 ad-start-8">' + sectionHead(lang === "en" ? "Details" : "Στοιχεία", lang === "en" ? "Key facts" : "Βασικά στοιχεία") + tpl.specs(m.keyFacts, { lang: lang }) + '<h3 class="ad-h3" style="margin:40px 0 16px">' + (lang === "en" ? "Files" : "Αρχεία") + "</h3>" + tpl.downloads(m.downloads, { lang: lang }) + "</div></div></section>" +
      '<section class="ad-section ad-section--subtle" id="enquiry"><div class="ad-wrap"><div class="ad-enquiry"><div class="ad-stack">' + tpl.eyebrow(lang === "en" ? "Enquiry" : "Αίτημα") + '<h2 class="ad-h2">' + (lang === "en" ? "Ask about Highline" : "Ρωτήστε για το Highline") + '</h2><p class="ad-body ad-measure">' + (lang === "en" ? "Tell us the space and the size you have in mind. Dimensions, surfaces and availability are confirmed in our reply." : "Πείτε μας τον χώρο και το μέγεθος που σκέφτεστε. Διαστάσεις, επιφάνειες και διαθεσιμότητα επιβεβαιώνονται στην απάντησή μας.") + "</p></div>" +
      tpl.enquiryForm({ lang: lang, type: "info", context: ["Dave Cabinet Highline · Pierre Vive Morvan Noble"], title: lang === "en" ? "Your enquiry" : "Το αίτημά σας" }) + "</div></div></section>" +
      '<section class="ad-wrap ad-section">' + sectionHead(lang === "en" ? "Same programme" : "Από το ίδιο πρόγραμμα", lang === "en" ? "Related models and materials" : "Σχετικά μοντέλα και υλικά") +
      '<div class="ad-grid ad-grid--models">' + tpl.modelCard(D.models[1], { lang: lang, facts: [L(D.models[1].finishNote, lang)] }) + tpl.modelCard(D.models[2], { lang: lang, facts: [L(D.models[2].finishNote, lang)] }) + tpl.modelCard({ id: "pv-morvan-noble", kind: "model", name: "Pierre Vive Morvan Noble", brand: "kronos", collection: null, programme: null, type: { el: "Η επιφάνεια του Highline στη φωτογραφία", en: "The surface Highline wears in the photograph" }, image: D.collections[0].material.morvan.noble.src, media: "material", alt: { el: "Κοντινό στο Pierre Vive Morvan Noble", en: "Close-up of Pierre Vive Morvan Noble" } }, { lang: lang, facts: ["6 / 9 / 20 mm", lang === "en" ? "Tiles" : "Πλακάκια"] }) + "</div></section>";
    return chrome(o, body);
  };

  pages.kitchen = function (o) {
    o = o || {};
    var lang = o.lang || "el", D = NS.demo;
    var body = '<div class="ad-wrap" style="padding-top:8px">' + tpl.backlink(catLabel("kitchens", lang)) + '<div style="margin-top:16px">' + tpl.composition(D.kitchen, { lang: lang }) + "</div></div>" +
      '<section class="ad-section ad-section--subtle" style="margin-top:96px"><div class="ad-wrap"><div class="ad-enquiry"><div class="ad-stack">' + tpl.eyebrow(lang === "en" ? "Project enquiry" : "Αίτημα έργου") + '<h2 class="ad-h2">' + (lang === "en" ? "Plan an outdoor kitchen with us" : "Σχεδιάστε μαζί μας την κουζίνα εξωτερικού χώρου") + '</h2><p class="ad-body ad-measure">' + (lang === "en" ? "Tell us about the space, the units you have in mind and the surface you like." : "Περιγράψτε τον χώρο, τις μονάδες που σκέφτεστε και την επιφάνεια που σας αρέσει.") + "</p></div>" +
      tpl.enquiryForm({ lang: lang, type: "project", context: ["Kover Kitchen Outdoor", "Pierre Vive Morvan Noble"], title: lang === "en" ? "Project details" : "Στοιχεία έργου" }) + "</div></div></section>";
    return chrome(o, body);
  };

  /* ================================================================ BEHAVIOURS ================================================================ */
  function syncSave(btn) {
    var item; try { item = JSON.parse(btn.getAttribute("data-ad-save")); } catch (e) { return; }
    var on = store.has(item.id);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    var lbl = btn.getAttribute(on ? "data-label-on" : "data-label-off");
    if (btn.hasAttribute("data-ad-save-text")) { var sp = btn.querySelector("span"); if (sp && lbl) sp.textContent = lbl; }
    else if (lbl) btn.setAttribute("aria-label", lbl);
  }

  function renderShortlist(el) {
    var lang = el.getAttribute("data-lang") || "el", s = t(lang);
    if (!store.items.length) { el.innerHTML = '<p class="ad-shortlist__empty">' + esc(s.listEmpty) + "</p>"; return; }
    el.innerHTML = "<ul>" + store.items.map(function (it) {
      return '<li class="ad-shortlist__item">' + (it.image ? '<img src="' + esc(it.image) + '" alt="">' : '<span class="ad-shortlist__thumb"></span>') +
        '<div><p class="ad-brand-label">' + esc(it.brand) + '</p><p class="ad-label">' + esc(it.name) + "</p>" + (it.sel ? '<p class="ad-caption">' + esc(it.sel) + "</p>" : "") + "</div>" +
        '<button type="button" class="ad-iconbtn" data-ad-remove="' + esc(it.id) + '" aria-label="' + esc(s.removeFrom + ": " + it.name) + '">' + icon("close") + "</button></li>";
    }).join("") + "</ul>";
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.querySelector("[data-ad-toast]");
    if (!el) return;
    el.innerHTML = icon("check") + "<span>" + esc(msg) + "</span>";
    el.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  /* focus helpers */
  var FOCUSABLE = 'a[href]:not([tabindex="-1"]),button:not([disabled]):not([tabindex="-1"]),input:not([disabled]):not([tabindex="-1"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function visible(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }

  function openDrawer(d, opener) {
    d.hidden = false; d._opener = opener || document.activeElement;
    if (opener && opener.hasAttribute("aria-expanded")) opener.setAttribute("aria-expanded", "true");
    var af = d.querySelector("[data-ad-autofocus]"), f = [].filter.call(d.querySelectorAll(FOCUSABLE), visible);
    if (af && visible(af)) focusEl(af); else if (f[0]) focusEl(f[0]);
  }
  function closeDrawer(d) {
    d.hidden = true;
    var o = d._opener; if (o) { if (o.hasAttribute("aria-expanded")) o.setAttribute("aria-expanded", "false"); try { o.focus(); } catch (e) {} }
  }
  function addContext(form, label, lang) {
    var list = form.querySelector("[data-ad-context]"); if (!list) return;
    var have = [].some.call(list.querySelectorAll(".ad-chip"), function (c) { return c.textContent === label; }); if (have) return;
    var hint = list.querySelector(".ad-field__hint"); if (hint) hint.parentNode.removeChild(hint);
    var li = document.createElement("li");
    li.innerHTML = '<button type="button" class="ad-chip ad-chip--context" data-ad-remove-context aria-label="' + esc((lang === "en" ? "Remove " : "Αφαίρεση ") + label) + '">' + esc(label) + icon("close") + "</button>";
    list.appendChild(li);
  }
  function closePopovers(except, root) {
    (root || document).querySelectorAll("[data-ad-popover]").forEach(function (p) {
      if (p === except || p.hidden) return;
      p.hidden = true;
      var b = document.querySelector('[aria-controls="' + p.id + '"]'); if (b) b.setAttribute("aria-expanded", "false");
    });
  }

  function bindGlobal() {
    if (NS._global) return; NS._global = true;
    document.addEventListener("click", function (e) {
      var tgt = e.target;
      var tog = tgt.closest("[data-ad-toggle]");
      if (tog) {
        var p = document.getElementById(tog.getAttribute("aria-controls"));
        if (p) {
          var open = tog.getAttribute("aria-expanded") !== "true";
          if (p.hasAttribute("data-ad-popover")) closePopovers(p);
          tog.setAttribute("aria-expanded", open ? "true" : "false"); p.hidden = !open;
        }
        return;
      }
      if (tgt.closest("[data-ad-close-popover]")) { closePopovers(); return; }
      if (!tgt.closest("[data-ad-popover]")) closePopovers();
      var od = tgt.closest("[data-ad-open-drawer]");
      if (od) { var d = document.getElementById(od.getAttribute("data-ad-open-drawer")); if (d) { e.preventDefault(); openDrawer(d, od); } return; }
      var cd = tgt.closest("[data-ad-close-drawer]");
      if (cd) { var dd = cd.closest("[data-ad-drawer]"); if (dd) closeDrawer(dd); return; }
      var sv = tgt.closest("[data-ad-save]");
      if (sv) {
        var item; try { item = JSON.parse(sv.getAttribute("data-ad-save")); } catch (er) { return; }
        var root = sv.closest("[data-ad-explorer]");
        if (root && root._save) item = root._save;
        var on = store.toggle(item);
        var lang = (sv.closest("[data-lang]") || document.documentElement).getAttribute("data-lang") || document.documentElement.lang || "el";
        toast((on ? t(lang).addedToast : t(lang).removedToast) + ": " + item.name);
        return;
      }
      var enq = tgt.closest("[data-ad-enquire]");
      if (enq) {
        e.preventDefault();
        var ty = enq.getAttribute("data-ad-enquire"), lg = (enq.closest("[data-lang]") || document.documentElement).getAttribute("data-lang") || "el";
        var dwr = enq.closest("[data-ad-drawer]"); if (dwr && !dwr.classList.contains("ad-drawer--inline")) closeDrawer(dwr);
        var form = document.querySelector("form[data-ad-enquiry]");
        if (form) {
          var map = { list: "info", document: "info" }, r = form.querySelector('input[name="type"][value="' + (map[ty] || ty) + '"]'); if (r) r.checked = true;
          var room = enq.getAttribute("data-showroom"); if (room) { var sel = form.querySelector('select[name="showroom"]'); if (sel) sel.value = room; }
          var exr = enq.closest("[data-ad-explorer]"), label = enq.getAttribute("data-context") || (exr && exr._save ? exr._save.name : "");
          if (label) addContext(form, label, lg);
          form.scrollIntoView({ behavior: "smooth", block: "start" });
          focusEl(form.querySelector("[data-ad-form-title]"));
        } else toast(lg === "en" ? "Demo: this opens the enquiry form with the product attached." : "Δοκιμαστικό: εδώ ανοίγει η φόρμα αιτήματος με το προϊόν ήδη συμπληρωμένο.");
        return;
      }
      var rm = tgt.closest("[data-ad-remove]");
      if (rm) { store.remove(rm.getAttribute("data-ad-remove")); return; }
      var sr = tgt.closest("[data-ad-showrest]");
      if (sr) { var rest = sr.parentNode.querySelector("[data-ad-rest]"); if (rest) { rest.hidden = !rest.hidden; rest.style.display = rest.hidden ? "" : "contents"; sr.setAttribute("aria-expanded", rest.hidden ? "false" : "true"); } return; }
      var demoLink = tgt.closest('a[href="#"]');
      if (demoLink) {
        e.preventDefault();
        if (demoLink.classList.contains("ad-tab")) { demoLink.closest(".ad-tabs__list").querySelectorAll(".ad-tab").forEach(function (a) { a.removeAttribute("aria-current"); }); demoLink.setAttribute("aria-current", "page"); }
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var open = [].filter.call(document.querySelectorAll("[data-ad-drawer]"), function (d) { return !d.hidden && !d.classList.contains("ad-drawer--inline"); });
        if (open.length) { closeDrawer(open[open.length - 1]); return; }
        var pops = [].filter.call(document.querySelectorAll("[data-ad-popover]"), function (p) { return !p.hidden; });
        if (pops.length) { var b = document.querySelector('[aria-controls="' + pops[0].id + '"]'); closePopovers(); if (b) b.focus(); }
      }
      if (e.key === "Tab") {
        var dr = [].filter.call(document.querySelectorAll("[data-ad-drawer]"), function (d) { return !d.hidden && !d.classList.contains("ad-drawer--inline"); }).pop();
        if (!dr) return;
        var f = [].filter.call(dr.querySelectorAll(FOCUSABLE), visible); if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* radio groups: swatches and segmented controls (roving tabindex) */
  function bindRadios(root) {
    root.querySelectorAll('[data-ad-swatches],[data-ad-segmented]').forEach(function (g) {
      if (g._bound) return; g._bound = true;
      function radios() { return [].filter.call(g.querySelectorAll('[role="radio"]'), function (r) { return r.getAttribute("aria-disabled") !== "true" && visible(r); }); }
      function select(r, focus) {
        g.querySelectorAll('[role="radio"]').forEach(function (x) { x.setAttribute("aria-checked", "false"); x.tabIndex = -1; });
        r.setAttribute("aria-checked", "true"); r.tabIndex = 0; if (focus) r.focus();
        var fs = g.closest("fieldset"); var out = fs && fs.querySelector("[data-ad-output]"); if (out) out.textContent = r.getAttribute("data-label");
        g.dispatchEvent(new CustomEvent("ad:change", { bubbles: true, detail: { name: g.getAttribute("data-ad-swatches") || g.getAttribute("data-ad-segmented"), value: r.getAttribute("data-value"), label: r.getAttribute("data-label") } }));
      }
      g.addEventListener("click", function (e) { var r = e.target.closest('[role="radio"]'); if (!r || r.getAttribute("aria-disabled") === "true") return; select(r, false); });
      g.addEventListener("keydown", function (e) {
        var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (!(e.key in keys)) return; e.preventDefault();
        var rs = radios(), i = rs.indexOf(document.activeElement); if (i < 0) i = 0;
        select(rs[(i + keys[e.key] + rs.length) % rs.length], true);
      });
    });
  }

  function bindExplorer(root) {
    root.querySelectorAll("[data-ad-explorer]").forEach(function (ex) {
      if (ex._bound) return; ex._bound = true;
      var c = NS.demo.collections.filter(function (x) { return x.id === ex.getAttribute("data-ad-explorer"); })[0], lang = ex.getAttribute("data-lang") || "el";
      if (!c) return;
      function update() {
        var col = ex.getAttribute("data-colour"), sur = ex.getAttribute("data-surface");
        var surf = c.surfaces.filter(function (x) { return x.id === sur; })[0], img = c.material[col][surf.image], cName = c.colours.filter(function (x) { return x.id === col; })[0].name;
        var im = ex.querySelector("[data-ad-explorer-img]"); im.src = img.src; im.alt = c.name + " " + cName + " " + surf.name + (lang === "en" ? ", material close-up" : ", κοντινό υλικού");
        ex.querySelector("[data-ad-explorer-tag]").textContent = cName + " · " + surf.name;
        ex.querySelector("[data-ad-explorer-for]").textContent = "(" + cName + " · " + surf.name + ")";
        ex.querySelector("[data-ad-formats]").innerHTML = tpl.formatRows(c, col, sur, lang);
        var d = ex.querySelector("[data-ad-surface-desc]"); if (d) d.textContent = L(surf.desc, lang);
        ex.querySelectorAll('[data-ad-swatches="colour"] [role="radio"]').forEach(function (r) { var i = r.querySelector("img"); if (i) i.src = c.material[r.getAttribute("data-value")][surf.image].swatch; });
        ex._save = { id: c.id + "-" + col + "-" + sur, kind: "selection", name: c.name + " " + cName + " " + surf.name, brand: brandName(c.brand), image: img.swatch, sel: cName + " · " + surf.name };
        var sb = ex.querySelector("[data-ad-save]"); if (sb) { sb.setAttribute("data-ad-save", JSON.stringify(ex._save)); syncSave(sb); }
      }
      ex.addEventListener("ad:change", function (e) {
        if (e.detail.name === "colour") ex.setAttribute("data-colour", e.detail.value);
        if (e.detail.name === "surface") ex.setAttribute("data-surface", e.detail.value);
        update();
      });
      update();
    });
  }

  function bindGallery(root) {
    root.querySelectorAll("[data-ad-gallery]").forEach(function (g) {
      if (g._bound) return; g._bound = true;
      var imgs = JSON.parse(g.getAttribute("data-ad-gallery")), i = 0, lang = g.getAttribute("data-lang") || "el";
      function show(n, announce) {
        i = (n + imgs.length) % imgs.length;
        var im = g.querySelector("[data-ad-gallery-img]"); im.src = imgs[i].src; im.alt = imgs[i].alt;
        g.querySelector("[data-ad-gallery-count]").textContent = i + 1 + " / " + imgs.length;
        g.querySelectorAll("[data-ad-thumb]").forEach(function (b, k) { b.setAttribute("aria-current", k === i ? "true" : "false"); });
        g.querySelector("[data-ad-gallery-caption]").innerHTML = tpl.shown(imgs[i].shown, { lang: lang });
        if (announce) g.querySelector("[data-ad-gallery-live]").textContent = (lang === "en" ? "Image " : "Εικόνα ") + (i + 1) + " " + t(lang).of + " " + imgs.length + ": " + imgs[i].alt;
      }
      g.addEventListener("click", function (e) {
        var th = e.target.closest("[data-ad-thumb]"); if (th) { show(+th.getAttribute("data-ad-thumb"), true); return; }
        if (e.target.closest("[data-ad-gallery-prev]")) show(i - 1, true);
        if (e.target.closest("[data-ad-gallery-next]")) show(i + 1, true);
      });
      g.addEventListener("keydown", function (e) {
        if (e.target.matches("input,textarea,select")) return;
        if (e.key === "ArrowRight") { e.preventDefault(); show(i + 1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); show(i - 1, true); }
      });
    });
  }

  function bindFilters(root) {
    root.querySelectorAll("[data-ad-filters]").forEach(function (box) {
      if (box._bound) return; box._bound = true;
      var lang = box.getAttribute("data-lang") || "el", s = t(lang);
      var items = [].slice.call(box.querySelectorAll("[data-ad-items] > [data-ad-item]"));
      var data = items.map(function (el) { return JSON.parse(el.getAttribute("data-facets") || "{}"); });
      var labels = {}; box.querySelectorAll("input[data-facet]").forEach(function (inp) { labels[inp.getAttribute("data-facet") + ":" + inp.value] = inp.parentNode.querySelector(".ad-check__text").textContent; });
      function selected() { var sel = {}; box.querySelectorAll("input[data-facet]:checked").forEach(function (inp) { var f = inp.getAttribute("data-facet"); (sel[f] = sel[f] || {})[inp.value] = true; }); return sel; }
      function matches(d, sel, skip) { return Object.keys(sel).every(function (f) { if (f === skip) return true; var vals = d[f] || []; return vals.some(function (v) { return sel[f][v]; }); }); }
      function apply() {
        var sel = selected(), n = 0;
        items.forEach(function (el, k) { var ok = matches(data[k], sel); el.hidden = !ok; if (ok) n++; });
        var unit = n === 1 ? s.collection1 : s.collections;
        box.querySelectorAll("[data-ad-resultcount]").forEach(function (rc) { rc.innerHTML = "<strong>" + n + "</strong> " + esc(unit); });
        box.querySelectorAll("[data-ad-resultnum]").forEach(function (x) { x.textContent = "(" + n + ")"; });
        box.querySelectorAll("[data-ad-optcount]").forEach(function (oc) {
          var parts = oc.getAttribute("data-ad-optcount").split(":"), f = parts[0], v = parts.slice(1).join(":");
          var c = data.filter(function (d) { return matches(d, sel, f) && (d[f] || []).indexOf(v) >= 0; }).length;
          oc.textContent = c; var inp = oc.parentNode.querySelector("input"); inp.disabled = c === 0 && !inp.checked;
        });
        var total = 0;
        box.querySelectorAll("[data-ad-facetbtn]").forEach(function (b) { var f = b.getAttribute("data-ad-facetbtn"), k = sel[f] ? Object.keys(sel[f]).length : 0; b.querySelector(".ad-filterbtn__n").textContent = k ? String(k) : ""; });
        box.querySelectorAll("[data-ad-facetsummary]").forEach(function (x) { var f = x.getAttribute("data-ad-facetsummary"); x.textContent = sel[f] ? Object.keys(sel[f]).map(function (v) { return labels[f + ":" + v]; }).join(", ") : ""; });
        var chips = []; Object.keys(sel).forEach(function (f) { Object.keys(sel[f]).forEach(function (v) { total++; chips.push('<button type="button" class="ad-chip" data-ad-unset="' + esc(f + ":" + v) + '" aria-label="' + esc(s.removeFilter + ": " + labels[f + ":" + v]) + '">' + esc(labels[f + ":" + v]) + icon("close") + "</button>"); }); });
        box.querySelectorAll("[data-ad-chips]").forEach(function (cr) { cr.innerHTML = chips.join(""); });
        box.querySelectorAll("[data-ad-totalactive]").forEach(function (x) { x.textContent = total ? String(total) : ""; });
        box.querySelectorAll("[data-ad-clear]").forEach(function (x) { if (!x.closest(".ad-drawer__foot")) x.hidden = total === 0; });
        box.querySelectorAll("[data-ad-empty]").forEach(function (x) { x.hidden = n !== 0; });
      }
      box.addEventListener("change", function (e) {
        var inp = e.target.closest("input[data-facet]");
        if (inp) { box.querySelectorAll('input[data-facet="' + inp.getAttribute("data-facet") + '"][value="' + inp.value + '"]').forEach(function (o) { o.checked = inp.checked; }); apply(); }
        var so = e.target.closest("[data-ad-sort]");
        if (so) { var list = box.querySelector("[data-ad-items]"); items.slice().sort(function (a, b) { return so.value === "az" ? a.getAttribute("data-sort-name").localeCompare(b.getAttribute("data-sort-name")) : (+a.getAttribute("data-sort-rec")) - (+b.getAttribute("data-sort-rec")); }).forEach(function (el) { list.appendChild(el); }); }
      });
      box.addEventListener("click", function (e) {
        var un = e.target.closest("[data-ad-unset]");
        if (un) { var p = un.getAttribute("data-ad-unset").split(":"); box.querySelectorAll('input[data-facet="' + p[0] + '"][value="' + p.slice(1).join(":") + '"]').forEach(function (o) { o.checked = false; }); apply(); var rc = box.querySelector("[data-ad-resultcount]"); if (rc) rc.focus && rc.setAttribute("tabindex", "-1"); return; }
        if (e.target.closest("[data-ad-clear]")) { box.querySelectorAll("input[data-facet]").forEach(function (o) { o.checked = false; }); apply(); return; }
        var cf = e.target.closest("[data-ad-clear-facet]");
        if (cf) { box.querySelectorAll('input[data-facet="' + cf.getAttribute("data-ad-clear-facet") + '"]').forEach(function (o) { o.checked = false; }); apply(); }
      });
      NS._applyFilters = apply;
      box._apply = apply;
      apply();
    });
  }

  function bindSearch(root) {
    root.querySelectorAll("[data-ad-search]").forEach(function (box) {
      if (box._bound) return; box._bound = true;
      var lang = box.getAttribute("data-lang") || "el", s = t(lang), input = box.querySelector("[data-ad-search-input]"), res = box.querySelector("[data-ad-search-results]"), status = box.querySelector("[data-ad-search-status]");
      var index = NS.searchIndex(lang), active = -1, opts = [];
      function hl(name, q) { var n = norm(name), i = n.indexOf(q); if (i < 0 || !q) return esc(name); return esc(name.slice(0, i)) + "<mark>" + esc(name.slice(i, i + q.length)) + "</mark>" + esc(name.slice(i + q.length)); }
      function run() {
        var q = norm(input.value.trim()); active = -1;
        if (!q) { res.innerHTML = '<p class="ad-search__status">' + (lang === "en" ? "Try a collection, a brand or a product type: Pierre Vive, Kronos, washbasin." : "Δοκιμάστε συλλογή, brand ή είδος: Pierre Vive, Kronos, νιπτήρας.") + "</p>"; input.setAttribute("aria-expanded", "false"); status.textContent = ""; opts = []; return; }
        var toks = q.split(/\s+/);
        var found = index.filter(function (it) { var hay = norm(it.name + " " + it.meta) + " " + (it.extra || ""); return toks.every(function (tk) { return hay.indexOf(tk) >= 0; }); }).slice(0, 12);
        if (!found.length) {
          res.innerHTML = '<p class="ad-search__status"><strong>' + (lang === "en" ? "No results for " : "Κανένα αποτέλεσμα για ") + "«" + esc(input.value.trim()) + "».</strong><br>" + (lang === "en" ? "Check the spelling or search by brand or category. Or " : "Ελέγξτε την ορθογραφία ή αναζητήστε brand ή κατηγορία. Ή ") + '<a class="ad-link" href="#">' + (lang === "en" ? "ask an adviser" : "ρωτήστε έναν σύμβουλο") + "</a>.</p>";
          input.setAttribute("aria-expanded", "false"); status.textContent = lang === "en" ? "No results" : "Κανένα αποτέλεσμα"; opts = []; return;
        }
        var groups = {}; found.forEach(function (it) { (groups[it.group] = groups[it.group] || []).push(it); });
        var k = 0, idBase = input.id + "-opt-";
        res.innerHTML = Object.keys(groups).map(function (g) {
          return '<div class="ad-search__group" role="group" aria-label="' + esc(g) + '"><p class="ad-search__group-title" aria-hidden="true">' + esc(g) + "</p>" + groups[g].map(function (it) {
            var id = idBase + k++;
            return '<a class="ad-search__option" role="option" id="' + id + '" aria-selected="false" href="#">' + (it.image ? '<img class="ad-search__thumb" src="' + esc(it.image) + '" alt="">' : '<span class="ad-search__thumb ad-search__thumb--empty">' + icon("grid", "ad-icon--sm") + "</span>") + '<span><span class="ad-search__name">' + hl(it.name, toks[0]) + '</span><br><span class="ad-search__meta">' + esc(it.meta) + "</span></span>" + icon("arrow-right", "ad-icon--sm") + "</a>";
          }).join("") + "</div>";
        }).join("");
        opts = [].slice.call(res.querySelectorAll('[role="option"]'));
        input.setAttribute("aria-expanded", "true");
        status.textContent = found.length + (lang === "en" ? " results" : " αποτελέσματα");
      }
      function move(d) {
        if (!opts.length) return;
        if (active >= 0) opts[active].setAttribute("aria-selected", "false");
        active = (active + d + opts.length) % opts.length;
        opts[active].setAttribute("aria-selected", "true"); input.setAttribute("aria-activedescendant", opts[active].id);
        opts[active].scrollIntoView({ block: "nearest" });
      }
      input.addEventListener("input", run);
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        else if (e.key === "Enter" && active >= 0) { e.preventDefault(); opts[active].click(); }
        else if (e.key === "Escape" && input.value) { e.stopPropagation(); input.value = ""; run(); }
      });
      box.querySelector("[data-ad-search-clear]").addEventListener("click", function () { input.value = ""; run(); input.focus(); });
      run();
    });
  }

  function bindForms(root) {
    root.querySelectorAll("form[data-ad-enquiry]").forEach(function (f) {
      if (f._bound) return; f._bound = true;
      var lang = f.getAttribute("data-lang") || "el";
      var msgs = lang === "en" ? { req: "Enter your %s.", email: "Enter an email address like name@example.com.", consent: "Tick the box so we can reply to you." } : { req: "Συμπληρώστε: %s.", email: "Συμπληρώστε email της μορφής name@example.com.", consent: "Επιλέξτε το πλαίσιο ώστε να μπορούμε να σας απαντήσουμε." };
      function setErr(inp, msg) {
        var err = document.getElementById(inp.id + "-error"); var desc = (inp.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== inp.id + "-error"; });
        if (msg) { inp.setAttribute("aria-invalid", "true"); if (err) { err.hidden = false; err.querySelector("span").textContent = msg; } desc.push(inp.id + "-error"); }
        else { inp.removeAttribute("aria-invalid"); if (err) err.hidden = true; }
        if (desc.length) inp.setAttribute("aria-describedby", desc.join(" ")); else inp.removeAttribute("aria-describedby");
      }
      function validate(inp) {
        var lbl = (f.querySelector('label[for="' + inp.id + '"]') || {}).textContent || "";
        lbl = lbl.replace(/\(.*\)/, "").trim().toLowerCase();
        if (inp.type === "checkbox") return inp.checked ? "" : msgs.consent;
        if (!inp.value.trim()) return msgs.req.replace("%s", lbl);
        if (inp.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value.trim())) return msgs.email;
        return "";
      }
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var errs = [];
        f.querySelectorAll("[data-ad-required]").forEach(function (inp) { var m = validate(inp); setErr(inp, m); if (m) errs.push([inp, m]); });
        var sum = f.querySelector("[data-ad-errorsummary]"), res = f.querySelector("[data-ad-demo-result]");
        res.hidden = true;
        if (errs.length) {
          f.querySelector("[data-ad-errorlist]").innerHTML = errs.map(function (x) { return '<li><a class="ad-link" href="#' + x[0].id + '">' + esc(x[1]) + "</a></li>"; }).join("");
          sum.hidden = false; focusEl(sum); return;
        }
        sum.hidden = true;
        var btn = f.querySelector('[type="submit"]'); btn.setAttribute("aria-busy", "true"); btn.disabled = true;
        var lbl = f.querySelector("[data-ad-submit-label]"), orig = lbl.textContent; lbl.textContent = lang === "en" ? "Sending…" : "Αποστολή…";
        setTimeout(function () {
          btn.removeAttribute("aria-busy"); btn.disabled = false; lbl.textContent = orig;
          var type = (f.querySelector('input[name="type"]:checked') || {}).value, ctx = [].map.call(f.querySelectorAll("[data-ad-context] .ad-chip"), function (c) { return c.textContent; });
          f.querySelector("[data-ad-demo-summary]").textContent = (lang === "en" ? "In live use this would send a " : "Σε κανονική λειτουργία θα στελνόταν αίτημα «") + (f.querySelector('input[name="type"]:checked + .ad-choice__title') || {}).textContent + (lang === "en" ? " request" : "»") + (ctx.length ? (lang === "en" ? " about " : " για ") + ctx.join(", ") : "") + (lang === "en" ? "." : ".");
          res.hidden = false; res.setAttribute("tabindex", "-1"); focusEl(res);
        }, 700);
      });
      function recheck(e) { var inp = e.target; if (inp.hasAttribute && inp.hasAttribute("data-ad-required") && inp.getAttribute("aria-invalid") === "true" && !validate(inp)) setErr(inp, ""); }
      f.addEventListener("input", recheck); f.addEventListener("change", recheck);
      f.addEventListener("focusout", function (e) { var inp = e.target; if (inp.hasAttribute && inp.hasAttribute("data-ad-required") && inp.getAttribute("aria-invalid") === "true") setErr(inp, validate(inp)); });
      f.addEventListener("click", function (e) {
        var rc = e.target.closest("[data-ad-remove-context]"); if (rc) { var li = rc.closest("li"); var list = li.parentNode; li.remove(); if (!list.children.length) list.innerHTML = '<li class="ad-field__hint">' + (lang === "en" ? "No products attached." : "Δεν έχουν επισυναφθεί προϊόντα.") + "</li>"; }
        var a = e.target.closest('[data-ad-errorlist] a'); if (a) { e.preventDefault(); var tg = document.getElementById(a.getAttribute("href").slice(1)); if (tg) tg.focus(); }
      });
    });
  }

  NS.init = function (root) {
    root = root || document;
    bindGlobal(); bindRadios(root); bindExplorer(root); bindGallery(root); bindFilters(root); bindSearch(root); bindForms(root);
    root.querySelectorAll("[data-ad-save]").forEach(syncSave);
    root.querySelectorAll(".ad-tabs__list").forEach(function (l) { var c = l.querySelector("[aria-current]"); if (c && l.scrollWidth > l.clientWidth) l.scrollLeft = Math.max(0, c.offsetLeft - l.offsetLeft - 16); });
    root.querySelectorAll("[data-ad-shortlist-list]").forEach(renderShortlist);
    document.querySelectorAll("[data-ad-count]").forEach(function (b) { b.textContent = String(store.items.length); b.setAttribute("data-count", String(store.items.length)); });
    return root;
  };
  NS.mount = function (el, html) { el.innerHTML = html; return NS.init(el); };
})();
