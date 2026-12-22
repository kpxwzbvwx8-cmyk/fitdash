"use strict";
/* ==========================================================================
   Grundlebensmittel: klassische Gemüsesorten (roh, Durchschnittswerte pro 100 g),
   einmalig in die eigene Datenbank übernommen. Kohlenhydrate ohne Ballaststoffe, wie auf EU-Etiketten.
   ========================================================================== */
// [id, Name, kcal, Eiweiß, Fett, KH, Zucker, Ballaststoffe, [Einheit, g]]
const BASE_VEG=[
 ['paprika-rot','Paprika, rot',31,1.0,0.3,3.9,4.2,2.1,['Stück',150]],
 ['paprika-gelb','Paprika, gelb',27,1.0,0.2,5.4,4.5,0.9,['Stück',150]],
 ['paprika-gruen','Paprika, grün',20,0.9,0.2,2.9,2.4,1.7,['Stück',150]],
 ['gurke','Gurke',15,0.7,0.1,3.1,1.7,0.5,['Stück',400]],
 ['karotte','Karotte (Möhre)',41,0.9,0.2,6.8,4.7,2.8,['Stück',80]],
 ['tomate','Tomate',18,0.9,0.2,2.7,2.6,1.2,['Stück',120]],
 ['cherrytomate','Cherrytomaten',18,0.9,0.2,2.7,2.6,1.2,['Stück',15]],
 ['zucchini','Zucchini',17,1.2,0.3,2.1,2.5,1.0,['Stück',250]],
 ['brokkoli','Brokkoli',34,2.8,0.4,4.4,1.7,2.6,['Portion',200]],
 ['blumenkohl','Blumenkohl',25,1.9,0.3,3.0,1.9,2.0,['Portion',200]],
 ['spinat','Spinat (Blattspinat)',23,2.9,0.4,1.4,0.4,2.2,['Portion',150]],
 ['eisberg','Eisbergsalat',14,0.9,0.1,1.8,2.0,1.2,['Kopf',500]],
 ['blattsalat','Blattsalat (Kopfsalat)',15,1.4,0.2,1.6,0.8,1.3,['Portion',50]],
 ['rucola','Rucola',25,2.6,0.7,2.1,2.1,1.6,['Portion',30]],
 ['zwiebel','Zwiebel',40,1.1,0.1,7.6,4.2,1.7,['Stück',100]],
 ['fruehlingszwiebel','Frühlingszwiebel',32,1.8,0.2,4.7,2.3,2.6,['Stück',15]],
 ['knoblauch','Knoblauch',149,6.4,0.5,30.9,1.0,2.1,['Zehe',4]],
 ['champignons','Champignons',22,3.1,0.3,2.3,2.0,1.0,['Portion',100]],
 ['aubergine','Aubergine',25,1.0,0.2,2.9,3.5,3.0,['Stück',300]],
 ['radieschen','Radieschen',16,0.7,0.1,1.8,1.9,1.6,['Stück',10]],
 ['lauch','Lauch (Porree)',25,2.2,0.3,3.3,2.0,2.3,['Stange',200]],
 ['staudensellerie','Staudensellerie',16,0.7,0.2,1.4,1.3,1.6,['Stange',40]],
 ['weisskohl','Weißkohl',25,1.3,0.1,3.3,3.2,2.5,['Portion',150]],
 ['rotkohl','Rotkohl',31,1.4,0.2,5.3,3.8,2.1,['Portion',150]],
 ['kohlrabi','Kohlrabi',27,1.7,0.1,2.6,2.6,3.6,['Stück',250]],
 ['rosenkohl','Rosenkohl',43,3.4,0.3,5.2,2.2,3.8,['Portion',150]],
 ['bohnen-gruen','Grüne Bohnen',31,1.8,0.2,4.3,3.3,2.7,['Portion',150]],
 ['erbsen','Erbsen (TK)',81,5.4,0.4,9.4,5.7,5.1,['Portion',100]],
 ['mais','Mais (Dose, abgetropft)',80,2.9,1.2,12.0,4.5,2.0,['Dose',285]],
 ['kartoffel','Kartoffel',77,2.0,0.1,15.3,0.8,2.2,['Stück',100]],
 ['suesskartoffel','Süßkartoffel',86,1.6,0.1,17.1,4.2,3.0,['Stück',250]],
 ['avocado','Avocado',160,2.0,14.7,1.8,0.7,6.7,['Stück',150]],
 ['kuerbis','Kürbis (Hokkaido)',26,1.0,0.1,5.5,2.8,0.5,['Portion',200]],
 ['rote-bete','Rote Bete (gekocht)',44,1.7,0.2,8.0,8.0,2.0,['Stück',100]]
];
(function seedBase(){const V=1;if(S.demo||(S.baseSeeded||0)>=V)return;S.foods=S.foods||{};let n=0;
  BASE_VEG.forEach(([id,name,kcal,protein,fat,carbs,sugar,fiber,[pn,pa]])=>{const fid='base_'+id;if(S.foods[fid])return;
    S.foods[fid]={id:fid,name,brand:'',barcode:'',unit:'g',base:true,cat:'Gemüse',n:{kcal,protein,fat,carbs,sugar,fiber,salt:0},portions:[{name:pn,amt:pa}],uses:0};n++});
  S.baseSeeded=V;save()})();
/* ---------- Getränke & Alkohol (pro 100 ml, Durchschnittswerte; kcal inkl. Alkohol 7 kcal/g) ---------- */
// [id, Name, kcal, Eiweiß, Fett, KH, Zucker, [[Einheit, ml], ...]]
const BASE_DRINKS=[
 // Winter / Weihnachtsmarkt
 ['gluehwein-rot','Glühwein, rot',92,0,0,10,9.5,[['Tasse',200]]],
 ['gluehwein-weiss','Glühwein, weiß',90,0,0,10,9.5,[['Tasse',200]]],
 ['gluehwein-rum','Glühwein mit Schuss (Rum)',105,0,0,9.1,8.6,[['Tasse',220]]],
 ['gluehwein-amaretto','Glühwein mit Schuss (Amaretto)',112,0,0,11.8,11.4,[['Tasse',220]]],
 ['kinderpunsch','Kinderpunsch',50,0.1,0,12,11.5,[['Tasse',200]]],
 ['eierpunsch','Eierpunsch',130,1.5,3,15,14,[['Tasse',200]]],
 ['feuerzangenbowle','Feuerzangenbowle',120,0,0,14,13.5,[['Tasse',200]]],
 // Bier
 ['bier-pils','Bier, Pils',42,0.5,0,3.1,0.2,[['Flasche 0,33 l',330],['Flasche 0,5 l',500],['Glas 0,3 l',300],['Glas 0,4 l',400]]],
 ['bier-helles','Bier, Helles / Export',45,0.5,0,3.5,0.2,[['Flasche 0,5 l',500],['Maß 1 l',1000]]],
 ['bier-weizen','Weizenbier',47,0.5,0,3.6,0.2,[['Flasche 0,5 l',500]]],
 ['bier-radler','Radler',36,0.3,0,5.6,5.2,[['Flasche 0,5 l',500],['Flasche 0,33 l',330]]],
 ['bier-alkfrei','Bier, alkoholfrei',25,0.4,0,5.5,3.0,[['Flasche 0,5 l',500],['Flasche 0,33 l',330]]],
 ['bier-weizen-alkfrei','Weizen, alkoholfrei',25,0.4,0,5.4,3.3,[['Flasche 0,5 l',500]]],
 // Wein & Sekt
 ['wein-rot','Rotwein, trocken',70,0.1,0,0.6,0.5,[['Glas 0,2 l',200],['Flasche 0,75 l',750]]],
 ['wein-weiss','Weißwein, trocken',70,0.1,0,0.8,0.6,[['Glas 0,2 l',200],['Flasche 0,75 l',750]]],
 ['wein-halbtrocken','Wein, halbtrocken',78,0.1,0,3,2.8,[['Glas 0,2 l',200]]],
 ['weinschorle','Weinschorle',37,0,0,0.4,0.3,[['Glas 0,25 l',250],['Glas 0,5 l',500]]],
 ['sekt','Sekt / Prosecco',77,0.1,0,3,2.8,[['Glas 0,1 l',100],['Flasche 0,75 l',750]]],
 // Kurze (Shot = 2 cl)
 ['shot-wodka','Wodka',231,0,0,0,0,[['Shot 2 cl',20],['Doppelt 4 cl',40]]],
 ['shot-rum','Rum',231,0,0,0,0,[['Shot 2 cl',20],['Doppelt 4 cl',40]]],
 ['shot-gin','Gin',231,0,0,0,0,[['Shot 2 cl',20],['Doppelt 4 cl',40]]],
 ['shot-whisky','Whisky',231,0,0,0,0,[['Shot 2 cl',20],['Doppelt 4 cl',40]]],
 ['shot-tequila','Tequila',220,0,0,0,0,[['Shot 2 cl',20]]],
 ['shot-jaeger','Jägermeister',250,0,0,14,14,[['Shot 2 cl',20]]],
 ['shot-pfeffi','Pfeffi (Pfefferminzlikör)',265,0,0,32,32,[['Shot 2 cl',20]]],
 ['shot-berlinerluft','Berliner Luft',245,0,0,26,26,[['Shot 2 cl',20]]],
 ['shot-feigling','Kleiner Feigling',220,0,0,21,21,[['Fläschchen 2 cl',20]]],
 ['shot-sambuca','Sambuca',340,0,0,37,37,[['Shot 2 cl',20]]],
 ['shot-ouzo','Ouzo',240,0,0,2,2,[['Shot 2 cl',20]]],
 ['shot-mexikaner','Mexikaner',110,0.6,0,5,4,[['Shot 2 cl',20],['Shot 4 cl',40]]],
 ['shot-saurer','Saurer (Apfel/Waldmeister)',240,0,0,25,25,[['Shot 2 cl',20]]],
 ['shot-amaretto','Amaretto',310,0,0,30,30,[['Shot 2 cl',20],['Doppelt 4 cl',40]]],
 ['shot-baileys','Baileys',327,3,13,25,20,[['Shot 2 cl',20],['Glas 4 cl',40]]],
 // Longdrinks & Cocktails (Club/Bar, ca. 4 cl Alkohol auf 0,25 l)
 ['ld-wodka-e','Wodka-E (Energy)',76,0,0,9.2,9.2,[['Longdrink',250]]],
 ['ld-wodka-o','Wodka-O (Orangensaft)',76,0.3,0,8.5,8.2,[['Longdrink',250]]],
 ['ld-wodka-lemon','Wodka Lemon',69,0,0,7.4,7.4,[['Longdrink',250]]],
 ['ld-rum-cola','Rum-Cola / Cuba Libre',73,0,0,8.8,8.8,[['Longdrink',250]]],
 ['ld-whisky-cola','Whisky-Cola (Jacky-Cola)',73,0,0,8.8,8.8,[['Longdrink',250]]],
 ['ld-gin-tonic','Gin Tonic',68,0,0,7.1,7.1,[['Longdrink',250]]],
 ['ld-jaeger-e','Jäger-Bomb / Jägermeister-E',84,0,0,11,11,[['Glas',250]]],
 ['ck-aperol','Aperol Spritz',80,0,0,8,7.8,[['Glas',250]]],
 ['ck-hugo','Hugo',68,0,0,7,6.8,[['Glas',250]]],
 ['ck-mojito','Mojito',73,0,0,8,7.8,[['Glas',300]]],
 ['ck-caipirinha','Caipirinha',120,0,0,13,13,[['Glas',200]]],
 ['ck-sex-beach','Sex on the Beach',92,0.2,0,12,11.5,[['Glas',250]]],
 ['ck-long-island','Long Island Iced Tea',93,0,0,8,8,[['Glas',300]]],
 ['ck-pina-colada','Piña Colada',135,0.5,4,15,14,[['Glas',300]]],
 ['ck-swimming-pool','Swimming Pool',110,0.4,3,11,10,[['Glas',300]]],
 // Mischer (ohne Alkohol)
 ['mx-cola','Cola',42,0,0,10.6,10.6,[['Glas 0,3 l',300],['Flasche 0,5 l',500]]],
 ['mx-cola-zero','Cola Zero / Light',0.3,0,0,0,0,[['Glas 0,3 l',300],['Flasche 0,5 l',500]]],
 ['mx-energy','Energy Drink',45,0,0,11,11,[['Dose 0,25 l',250],['Dose 0,5 l',500]]],
 ['mx-energy-zero','Energy Drink zuckerfrei',3,0,0,0,0,[['Dose 0,25 l',250],['Dose 0,5 l',500]]],
 ['mx-o-saft','Orangensaft',45,0.7,0.2,9,8.4,[['Glas 0,2 l',200]]],
 ['mx-tonic','Tonic Water',35,0,0,8.5,8.5,[['Glas 0,2 l',200]]]
];
(function seedDrinks(){const V=2;if(S.demo||(S.baseSeeded||0)>=V)return;S.foods=S.foods||{};
  BASE_DRINKS.forEach(([id,name,kcal,protein,fat,carbs,sugar,ports])=>{const fid='base_'+id;if(S.foods[fid])return;
    S.foods[fid]={id:fid,name,brand:'',barcode:'',unit:'ml',drink:true,base:true,cat:/^(mx|bier-alk|bier-weizen-alk)|kinderpunsch/.test(id)?'Getränk':'Alkohol',n:{kcal,protein,fat,carbs,sugar,fiber:0,salt:0},portions:ports.map(([name,amt])=>({name,amt})),uses:0}});
  S.baseSeeded=V;save()})();

// Einzelne Markenprodukte, die Jan gekauft hat (Werte aus öffentlichen Datenbanken, Herkunft in src)
const BASE_EXTRA=[
 {id:'lidl-bauernbaguette',name:'Bauernbaguette',brand:'Lidl · Unser Brot',cat:'Brot',n:{kcal:245,protein:8.7,fat:0.9,carbs:49,sugar:0,fiber:0,salt:0},
  portions:[{name:'Stück',amt:250},{name:'½ Stück',amt:125}],src:'fddb.info (Bauernbaguette Lidl), Zucker/Ballaststoffe/Salz nicht angegeben'}
];
(function seedExtra(){const V=3;if(S.demo||(S.baseSeeded||0)>=V)return;S.foods=S.foods||{};
  BASE_EXTRA.forEach(f=>{const fid='base_'+f.id;if(S.foods[fid])return;S.foods[fid]=Object.assign({barcode:'',unit:'g',base:true,uses:0},f,{id:fid})});
  S.baseSeeded=V;save()})();

/* SB-Bäcker / Backstationen der großen Ketten. Die Ketten veröffentlichen für frische Backstation-Ware meist keine
   Nährwerte; die Werte stammen aus fatsecret/fddb (nach Kette erfasst) und gelten als Richtwerte. Stückgewichte sind
   typische Werte – wer genau sein will, wiegt einmal. Allgemeine Einträge („SB-Bäcker · …“) für Ketten ohne eigene Daten
   nutzen die Werte des vergleichbaren Produkts. Felder: id, Name, Marke, kcal, Eiweiß, Fett, KH, Zucker, Ballaststoffe, Stück-g, Quelle */
const BAKERY=[
 // Lidl · Backstation („Unser Brot“)
 ['lidl-weltmeister','Weltmeisterbrötchen','Lidl · Backstation',300,10.8,7.6,42,0,5.4,80,'supermarktcheck/yazio (Lidl)'],
 ['lidl-kuerbiskern','Kürbiskernbrötchen','Lidl · Backstation',299,11,9,40,0,5,80,'supermarktcheck (kcal), Makros geschätzt'],
 ['lidl-doppel','Doppelbrötchen','Lidl · Backstation',259,9,1,52,0,0,70,'fatsecret (Lidl)'],
 ['lidl-broetchen','Weizenbrötchen','Lidl · Backstation',259,9,1,52,0,0,55,'fatsecret (Lidl Doppelbrötchen)'],
 ['lidl-crustini','Crustini','Lidl · Backstation',262,9,1,52.5,0,0,60,'supermarktcheck (kcal), Makros wie Weizenbrötchen'],
 ['lidl-ciabatta-br','Ciabatta-Brötchen','Lidl · Backstation',261,8.1,0.9,53.3,0,0,70,'fatsecret (Lidl)'],
 ['lidl-ciabatta','Ciabatta','Lidl · Backstation',245,8.3,1.1,49.4,0,0,300,'fatsecret (Lidl)'],
 ['lidl-brioche-br','Brioche-Brötchen','Lidl · Backstation',280,6.3,6.4,49,0,0,60,'fatsecret (Lidl)'],
 ['lidl-sesamring','Sesamring (Simit)','Lidl · Backstation',356,8.6,13.4,49.8,0,0,100,'fatsecret (Lidl)'],
 ['lidl-laugenbrezel','Laugenbrezel','Lidl · Backstation',286,9.4,4.4,50,0,0,85,'fatsecret (Lidl)'],
 ['lidl-laugenbr','Laugenbrötchen','Lidl · Backstation',272,10.2,3.8,47,0,0,85,'fatsecret (Lidl)'],
 ['lidl-laugenstange','Laugenstange','Lidl · Backstation',268,9.1,3.5,48,0,0,90,'fatsecret (Lidl)'],
 ['lidl-kaeselaugen','Käselaugenstange','Lidl · Backstation',269,11,4.3,46,0,0,100,'fatsecret (Lidl)'],
 ['lidl-laugenknoten','Laugenknoten','Lidl · Backstation',278,8.7,3.7,50,0,0,80,'fatsecret (Lidl)'],
 ['lidl-laugenbaguette','Laugenbaguette','Lidl · Backstation',269,8.6,3.4,49.4,0,0,150,'fatsecret (Lidl)'],
 ['lidl-mehrkornbaguette','Mehrkornbaguette','Lidl · Backstation',307,7.5,14,36,0,0,125,'fatsecret (Lidl)'],
 ['lidl-croissant','Buttercroissant','Lidl · Backstation',418,8.7,23,43,0,0,60,'fatsecret/fddb (Lidl)'],
 ['lidl-laugencroissant','Laugencroissant','Lidl · Backstation',425,6.5,25,42.3,0,0,70,'fatsecret (Lidl)'],
 ['lidl-nnc','Nuss-Nougat-Croissant','Lidl · Backstation',434,8,24.1,45.1,0,0,85,'fatsecret (Lidl)'],
 ['lidl-skc','Schinken-Käse-Croissant','Lidl · Backstation',361,10.3,21.8,29.9,0,0,95,'fitatu (Lidl)'],
 ['lidl-berliner','Berliner','Lidl · Backstation',330,7,12.7,45.7,0,0,75,'fatsecret (Lidl)'],
 ['lidl-schokodonut','Schoko-Donut','Lidl · Backstation',420,7,23,43,0,0,60,'fddb (Backstation-Donut)'],
 ['lidl-cronut','Schoko-Cronut','Lidl · Backstation',523,4.3,37,43,0,0,80,'fatsecret (Lidl)'],
 ['lidl-apfeltasche','Apfeltasche','Lidl · Backstation',260,3.8,11,35,0,0,100,'fatsecret (Lidl)'],
 ['lidl-mohnschnecke','Mohnschnecke','Lidl · Backstation',306,5.9,8.1,50.9,0,0,90,'fatsecret (Lidl)'],
 ['lidl-nussschnecke','Nussschnecke','Lidl · Backstation',349,7.3,17.4,39.3,0,0,90,'fatsecret (Lidl)'],
 ['lidl-kaeseschnecke','Käseschnecke','Lidl · Backstation',256,8.5,14,23,0,0,100,'fatsecret (Lidl)'],
 ['lidl-franzbroetchen','Franzbrötchen','Lidl · Backstation',422,5.1,24.4,45.4,0,0,80,'fatsecret (Lidl)'],
 ['lidl-cookiedough','Cookie-Dough-Schnecke','Lidl · Backstation',300,5.3,8,50.8,0,0,100,'fatsecret (Lidl)'],
 ['lidl-nata','Pastéis de Nata','Lidl · Backstation',296,4.9,14.5,35.7,0,0,70,'fatsecret (Lidl)'],
 // Aldi · Backstation (Meine Backwelt)
 ['aldi-laugenbrezel','Laugenbrezel','Aldi · Backstation',245,8.1,1,51,0,0,80,'fddb (Aldi)'],
 ['aldi-kaeselaugen','Käse-Laugenstange','Aldi · Backstation',322,14,12.6,39,0,0,90,'fatsecret (Aldi)'],
 ['aldi-apfeltasche','Apfeltasche','Aldi · Backstation',348,3.6,17.2,43.8,0,0,100,'fatsecret (Aldi)'],
 ['aldi-puddingbrezel','Puddingbrezel','Aldi · Backstation',219,3.4,11,25,0,0,100,'fatsecret (Aldi)'],
 ['aldi-painchoc','Mini Pain au Chocolat','Aldi · Backstation',417,6.7,21.3,49.6,0,0,45,'fddb (Aldi Süd)'],
 // Rewe · Backstation
 ['rewe-apfelschnecke','Apfelschnecke','Rewe · Backstation',285,5.7,8.2,46,0,0,100,'fatsecret (Rewe)'],
 ['rewe-minidonut','Mini-Donuts','Rewe · Backstation',412,8.6,24.3,39.1,0,0,25,'fatsecret (Rewe)'],
 // Allgemein für Netto, Penny, Edeka, Kaufland, Rewe, Aldi u. a. (Richtwerte vergleichbarer Produkte)
 ['sb-broetchen','Weizenbrötchen','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',259,9,1,52,0,3,55,'Richtwert (wie Lidl)'],
 ['sb-mehrkorn','Mehrkornbrötchen','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',300,10.8,7.6,42,0,5.4,80,'Richtwert (wie Weltmeisterbrötchen)'],
 ['sb-kuerbiskern','Kürbiskernbrötchen','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',299,11,9,40,0,5,80,'Richtwert'],
 ['sb-kaesebr','Käsebrötchen','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',305,13,8,44,0,0,80,'supermarktcheck (kcal), Makros geschätzt'],
 ['sb-laugenbrezel','Laugenbrezel','SB-Bäcker · Netto Penny Edeka Kaufland Rewe',275,9,3,51,0,0,85,'Richtwert (Mittel Lidl/Aldi)'],
 ['sb-laugenbr','Laugenbrötchen','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',272,10.2,3.8,47,0,0,85,'Richtwert (wie Lidl)'],
 ['sb-laugenstange','Laugenstange','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',272,9.4,3.6,48.5,0,0,90,'Richtwert (Lidl/Coppenrath)'],
 ['sb-kaeselaugen','Käse-Laugenstange','SB-Bäcker · Netto Penny Edeka Kaufland Rewe',295,12.5,8.5,42.5,0,0,95,'Richtwert (Mittel Lidl/Aldi)'],
 ['sb-croissant','Buttercroissant','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',418,8.7,23,43,0,0,60,'Richtwert (wie Lidl)'],
 ['sb-schokocroissant','Schokocroissant','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',417,6.7,21.3,49.6,0,0,70,'Richtwert (Aldi Pain au Chocolat)'],
 ['sb-laugencroissant','Laugencroissant','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',425,6.5,25,42.3,0,0,70,'Richtwert (wie Lidl)'],
 ['sb-berliner','Berliner','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',330,7,12.7,45.7,0,0,75,'Richtwert (wie Lidl)'],
 ['sb-donut','Schoko-Donut','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',420,7,23,43,0,0,60,'Richtwert (fddb)'],
 ['sb-apfeltasche','Apfeltasche','SB-Bäcker · Netto Penny Edeka Kaufland Rewe',300,3.7,14,39.5,0,0,100,'Richtwert (Mittel Lidl/Aldi)'],
 ['sb-mohnschnecke','Mohnschnecke','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',306,5.9,8.1,50.9,0,0,90,'Richtwert (wie Lidl)'],
 ['sb-franzbroetchen','Franzbrötchen','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',422,5.1,24.4,45.4,0,0,80,'Richtwert (wie Lidl)'],
 ['sb-puddingbrezel','Puddingbrezel','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Lidl',219,3.4,11,25,0,0,100,'Richtwert (wie Aldi)'],
 ['sb-ciabatta','Ciabatta','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',245,8.3,1.1,49.4,0,0,300,'Richtwert (wie Lidl)'],
 ['sb-baguette','Baguette','SB-Bäcker · Netto Penny Edeka Kaufland Rewe Aldi',250,8,1,51,0,2.5,250,'Richtwert (Lidl/Rewe Baguette)']
];
(function seedBakery(){const V=4;if(S.demo||(S.baseSeeded||0)>=V)return;S.foods=S.foods||{};
  BAKERY.forEach(([id,name,brand,kcal,protein,fat,carbs,sugar,fiber,g,src])=>{const fid='base_'+id;if(S.foods[fid])return;
    S.foods[fid]={id:fid,name,brand,barcode:'',unit:'g',base:true,cat:'Backwaren',n:{kcal,protein,fat,carbs,sugar,fiber,salt:0},portions:[{name:'Stück',amt:g},{name:'½ Stück',amt:Math.round(g/2)}],src,uses:0}});
  S.baseSeeded=V;save()})();

/* Eier & Eizubereitungen. Grundwerte Hühnerei (essbarer Anteil, USDA FoodData Central): 143 kcal, 12,6 g Eiweiß,
   9,5 g Fett, 0,7 g KH je 100 g. Kochen in der Schale ändert die Nährwerte nicht → roh und gekocht sind ein Eintrag.
   Gebratenes ist pro Ei gerechnet: Ei + Bratfett. Absichtlich eher großzügig angesetzt (5 g Öl je Ei, als Öl mit
   884 kcal/100 g gerechnet, auch wenn ein Teil in der Pfanne bleibt), damit im Zweifel eher mehr als zu wenig gezählt wird.
   Eigrößen (ohne Schale): S 45 g, M 52 g, L 60 g, XL 68 g. */
const EGG={kcal:143,protein:12.6,fat:9.5,carbs:0.7,sugar:0.4,fiber:0,salt:0.36};
const EGG_ADD={oil:{kcal:884,fat:100},milk:{kcal:64,protein:3.3,fat:3.5,carbs:4.8,sugar:4.8,salt:0.1},salt:{salt:100}};
function eggDish(per){/* per = {egg:g, oil:g, milk:g, salt:g} je Ei → Nährwerte je 100 g Rohzutaten + Gewicht je Ei */
  const g=Object.values(per).reduce((a,b)=>a+b,0),n={};['kcal','protein','fat','carbs','sugar','fiber','salt'].forEach(k=>{
    const v=per.egg*(EGG[k]||0)+Object.keys(EGG_ADD).reduce((a,x)=>a+(per[x]||0)*(EGG_ADD[x][k]||0),0);n[k]=Math.round(v/g*10)/10});return {n,g}}
function eggPortions(per,many){const out=[],sz=[['M',52],['L',60],['S',45],['XL',68]];
  sz.forEach(([s,e])=>{const g=Math.round(Object.entries(per).reduce((a,[k,v])=>a+(k==='egg'?e:v*e/52),0));out.push({name:`Ei (${s})`,amt:g})});
  if(many){const m=out[0].amt;out.splice(1,0,{name:'2 Eier (M)',amt:m*2},{name:'3 Eier (M)',amt:m*3})}return out}
const EGGS=(()=>{const L=[],add=(id,name,per,src,many=true)=>{const d=eggDish(per);L.push({id,name,brand:'Grundnahrungsmittel',cat:'Eier',n:d.n,portions:eggPortions(per,many),src})};
  add('ei','Ei, gekocht / roh (Hühnerei)',{egg:52},'USDA FDC, ganzes Ei ohne Schale; hart, weich oder pochiert gleich');
  add('spiegelei','Spiegelei (in Öl/Butter gebraten)',{egg:52,oil:5,salt:0.3},'Ei + 5 g Bratfett + Prise Salz je Ei (großzügig gerechnet)');
  add('spiegelei-fettarm','Spiegelei, fettarm (beschichtete Pfanne)',{egg:52,oil:1.5,salt:0.3},'Ei + ca. 1,5 g Fett je Ei (Pfanne nur ausgerieben/Sprühöl)');
  add('ruehrei','Rührei (in Öl/Butter, ohne Milch)',{egg:52,oil:5,salt:0.3},'Ei + 5 g Bratfett + Prise Salz je Ei (großzügig gerechnet)');
  add('ruehrei-milch','Rührei mit Milch (in Öl/Butter)',{egg:52,milk:15,oil:5,salt:0.3},'Ei + 15 ml Milch 3,5 % + 5 g Bratfett + Salz je Ei');
  add('omelett','Omelett natur (in Öl/Butter)',{egg:52,oil:5,salt:0.3},'wie Rührei: Ei + 5 g Bratfett + Salz je Ei');
  L.push({id:'eiklar',name:'Eiklar / Eiweiß (roh)',brand:'Grundnahrungsmittel',cat:'Eier',n:{kcal:52,protein:10.9,fat:0.2,carbs:0.7,sugar:0.7,fiber:0,salt:0.42},
    portions:[{name:'Eiklar (M)',amt:33},{name:'Eiklar (L)',amt:38}],src:'USDA FDC, Eiklar roh'});
  L.push({id:'eigelb',name:'Eigelb (roh)',brand:'Grundnahrungsmittel',cat:'Eier',n:{kcal:322,protein:15.9,fat:26.5,carbs:3.6,sugar:0.6,fiber:0,salt:0.12},
    portions:[{name:'Eigelb (M)',amt:17},{name:'Eigelb (L)',amt:19}],src:'USDA FDC, Eigelb roh'});
  return L})();
/* eigene Ei-Einträge des Nutzers erkennen (nur einfache Eier/Zubereitungen, nicht Eiersalat, Eiweißpulver, Eiernudeln …) */
function eggTarget(name){const s=norm(name).replace(/[„“"]/g,'').replace(/\s+/g,' ');
  if(/^rühr ?eie?r?( \(.*\))?$|^rühreier?( mit milch)?$/.test(s))return /milch/.test(s)?'ruehrei-milch':'ruehrei';
  if(/^rührei mit milch$/.test(s))return 'ruehrei-milch';
  if(/^spiegel ?eie?r?( \(.*\))?$/.test(s))return 'spiegelei';
  if(/^omelett?e?( natur)?$/.test(s))return 'omelett';
  if(/^(\d+ ?x? ?)?(bio[- ]?|frische?s? )?(hühner)?(ei|eier)([ ,]+(\(.*\)|gr(öße|\.)? ?(s|m|l|xl)|s|m|l|xl|roh|gekocht|hartgekocht|weichgekocht|wachsweich|hart|weich|pochiert|gekochtes))*$/.test(s))return 'ei';
  if(/^(hart|weich|wachsweich)?(gekocht|gekochte|gekochtes) ?(hühner)?eie?r?$|^(hart|weich|wachsweich) gekochtes? eie?r?$/.test(s))return 'ei';
  return null}
(function seedEggs(){const V=5;if(S.demo||(S.baseSeeded||0)>=V)return;S.foods=S.foods||{};const remap={};
  EGGS.forEach(f=>{const fid='base_'+f.id;S.foods[fid]=Object.assign({barcode:'',unit:'g',base:true,uses:0},S.foods[fid]&&{uses:S.foods[fid].uses||0,lastUsed:S.foods[fid].lastUsed},f,{id:fid})});
  Object.values(S.foods).forEach(f=>{if(f.base||f.recipe||f.drink)return;const t=eggTarget(f.name);if(!t)return;const B=S.foods['base_'+t];
    B.uses=(B.uses||0)+(f.uses||0);if(f.lastUsed&&(!B.lastUsed||f.lastUsed>B.lastUsed))B.lastUsed=f.lastUsed;remap[f.id]=B.id;delete S.foods[f.id]});
  if(Object.keys(remap).length){Object.values(S.foodLog||{}).forEach(L=>L.forEach(e=>{if(remap[e.fid])e.fid=remap[e.fid]}));
    Object.values(S.foods).forEach(f=>{if(f.recipe)f.recipe.items.forEach(x=>{if(remap[x.fid])x.fid=remap[x.fid]})})}
  S.eggReplaced=Object.keys(remap).length;S.baseSeeded=V;save()})();
