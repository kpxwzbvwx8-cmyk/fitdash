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
