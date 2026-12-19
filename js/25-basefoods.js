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
