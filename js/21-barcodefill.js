"use strict";
/* ---------- Barcode beim Anlegen/Bearbeiten eines Lebensmittels ----------
   Barcode fotografieren oder live scannen → Feld wird gefüllt. Kennt Open Food Facts
   das Produkt, werden leere Felder (Name, Marke, Nährwerte, Portionen) gleich mit ausgefüllt.
   Gespeichert mit Barcode erkennt FitDash das Produkt bei jedem künftigen Scan sofort. */
async function fillDraftFromCode(raw){const c=cur();if(!c||c.v!=='foodEdit'||!c.draft)return;const code=normCode(raw);if(code.length<6){toast('Kein gültiger Barcode');return}
  const d=c.draft;d.barcode=code;
  const dup=Object.values(S.foods).find(f=>normCode(f.barcode)===code&&f.id!==d.id);
  if(dup){render();toast(`Achtung: Dieser Barcode gehört schon zu „${dup.name}“`);return}
  render();toast('Barcode erkannt, suche Produktdaten …');
  let f=null;try{f=await offLookup(code)}catch(e){}
  if(cur()!==c)return;
  if(f){const empty=v=>v==null||String(v).trim()==='';
    if(empty(d.name))d.name=f.name;if(empty(d.brand))d.brand=f.brand||'';
    const noNut=NUT_KEYS.every(([k])=>empty(d.n[k]));if(noNut){d.unit=f.unit;NUT_KEYS.forEach(([k])=>d.n[k]=fmtRaw(f.n[k]));c.ocrHit=NUT_KEYS.map(([k])=>k)}
    if(!d.portions.length&&f.portions.length)d.portions=f.portions.map(p=>({name:p.name,amt:String(p.amt)}));
    c.ocr=noNut?'Nährwerte von Open Food Facts übernommen und gelb markiert. Kurz mit der Packung vergleichen.':'Barcode übernommen. Deine eingetragenen Nährwerte bleiben.';
    render();toast(noNut?'Produkt gefunden, Felder ausgefüllt':'Barcode übernommen')}
  else{c.ocr='Barcode übernommen. Das Produkt ist in keiner Datenbank: Nährwerttabelle fotografieren oder eintippen.';render();toast('Barcode übernommen')}}

// Live-Scan aus dem Formular: Ergebnis füllt das Formular statt ein neues Produkt zu öffnen
{const _hc=handleCode;handleCode=function(raw,ctx){if(ctx&&ctx.fill)return fillDraftFromCode(raw);return _hc(raw,ctx)}}
A.fdScan=function(){scanStart({fill:true})};
document.addEventListener('change',async e=>{if(e.target.id!=='fdBcPhoto'||!e.target.files[0])return;const f=e.target.files[0];e.target.value='';
  toast('Barcode wird gelesen …');try{const code=await decodePhoto(f);if(code)fillDraftFromCode(code);else toast('Kein Barcode erkannt')}catch(err){toast('Kein Barcode erkannt. Näher ran, scharf und mit gutem Licht fotografieren.')}});

{const _fe=VIEWS.foodEdit;VIEWS.foodEdit=function(c){const r=_fe(c),d=c.draft;
  const box=`<div class="bcfill"><span class="small"><b>Barcode</b>${d.barcode?` · <span class="num">${esc(d.barcode)}</span> <span class="pos">✓ nach dem Speichern scanbar</span>`:' · damit du das Produkt künftig scannen kannst'}</span>
    <div class="btnrow"><label class="btn sm" for="fdBcPhoto" style="cursor:pointer">📷 Barcode fotografieren</label><button class="btn sm" data-a="fdScan">Live scannen</button></div>
    <input id="fdBcPhoto" type="file" accept="image/*" capture="environment" hidden>
    <span class="muted tiny">Ist das Produkt in Open Food Facts, werden Name, Nährwerte und Portionen gleich mit ausgefüllt.</span></div>`;
  r.html=r.html.replace('<div class="panel"><label class="field">Name','<div class="panel">'+box+'<label class="field">Name');return r}}
