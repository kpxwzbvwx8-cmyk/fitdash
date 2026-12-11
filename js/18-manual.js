"use strict";
/* ---------- Nährwerte direkt eintragen (z. B. Schätzung von ChatGPT) ----------
   Ein Eintrag ohne Lebensmittel-Datenbank: Name + Nährwerte der ganzen Portion.
   Gespeichert wie jeder andere Eintrag (amt 100 = Werte 1:1), zählt also überall mit. */
const MAN_F=[['kcal','Kalorien','kcal',true],['protein','Eiweiß','g'],['carbs','Kohlenhydrate','g'],['fat','Fett','g'],['fiber','Ballaststoffe','g'],['sugar','davon Zucker','g'],['salt','Salz','g']];
const MAN_RE={kcal:/(kalorien|kcal|energie|brennwert|calories)/,protein:/(eiwei(ß|ss)|protein)/,carbs:/(kohlenhydrate|kohlehydrate|carbs|kh\b)/,fat:/(fett(?!s[aä]ure)|\bfat\b)/,fiber:/(ballaststoffe|fiber|fibre)/,sugar:/(zucker|sugar)/,salt:/(salz|salt)/};
// liest auch Spannen wie „600–700 kcal“ (Mittelwert) und „ca. 35 g“
function parseEstimate(text){const out={};String(text||'').toLowerCase().split(/\n|;|•|\|/).forEach(line=>{line=line.replace(/\([^)]*\)/g,' ');
  for(const [k,re] of Object.entries(MAN_RE)){if(out[k]!=null)continue;const i=line.search(re);if(i<0)continue;
    if(k==='fat'&&/^[\W\d]*(davon\s+)?(ges[äa]ttigt|saturated)/.test(line))continue;if(k==='carbs'&&/zucker/.test(line)&&!/kohlenhydrate/.test(line))continue;
    const rest=line.slice(i).replace(/\d+\s*(%|prozent)/g,''),m=rest.match(/(\d+(?:[.,]\d+)?)\s*(?:(?:–|-|bis|to)\s*(\d+(?:[.,]\d+)?))?/);
    if(m){const a=parseFloat(m[1].replace(',','.')),b=m[2]?parseFloat(m[2].replace(',','.')):null;out[k]=b!=null?(a+b)/2:a}}});
  if(out.kcal==null){const m=String(text||'').toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(?:(?:–|-|bis)\s*(\d+(?:[.,]\d+)?))?\s*kcal/);if(m){const a=parseFloat(m[1].replace(',','.')),b=m[2]?parseFloat(m[2].replace(',','.')):null;out.kcal=b!=null?(a+b)/2:a}}
  return out}

VIEWS.foodManual=function(c){const k=c.k||todayKey(),e=c.eid&&(S.foodLog[k]||[]).find(x=>x.id===c.eid);
  if(!c.d){c.d=e?Object.assign({name:e.snap.name},Object.fromEntries(MAN_F.map(([f])=>[f,e.snap.n[f]?fmtRaw(Math.round(e.snap.n[f]*e.amt/100*10)/10):'']))):{name:''};if(!c.meal)c.meal=e?e.meal:mealNow()}
  const d=c.d,m=c.meal,tot=+parseNum(d.kcal)||0,p=+parseNum(d.protein)||0,cb=+parseNum(d.carbs)||0,ft=+parseNum(d.fat)||0,calc=Math.round(p*4+cb*4+ft*9);
  const html=`<div class="panel"><div class="seg mealseg">${MEAL_DEF.map(([x,t])=>`<button class="${m===x?'on':''}" data-a="faMeal" data-m="${x}">${t.replace('Mittagessen','Mittag').replace('Abendessen','Abend')}</button>`).join('')}</div>
      <label class="field" for="mn-name">Was hast du gegessen?<input id="mn-name" type="text" placeholder="z. B. Döner, Pizza beim Italiener" value="${esc(d.name||'')}" data-in="mnu" data-f="name"></label>
      <div class="mangrid">${MAN_F.map(([f,t,u,req])=>`<label class="field" for="mn-${f}">${t}${req?' *':''}<span class="minmax" style="grid-template-columns:1fr auto"><input id="mn-${f}" type="text" inputmode="decimal" placeholder="${req?'Pflicht':'optional'}" value="${esc(d[f]??'')}" data-in="mnu" data-f="${f}"><span class="muted small">${u}</span></span></label>`).join('')}</div>
      <span class="muted tiny" id="mncheck">${tot&&(p||cb||ft)&&Math.abs(calc-tot)>Math.max(80,tot*0.2)?`Hinweis: Aus Eiweiß, Kohlenhydraten und Fett ergeben sich ${fmtInt(calc)} kcal, eingetragen sind ${fmtInt(tot)}. Kurz prüfen.`:'Werte für die ganze Portion, die du gegessen hast.'}</span>
      ${e?`<div class="rowflex"><button class="btn danger" data-a="entryDel">Löschen</button><button class="btn primary" data-a="manSave">Speichern</button></div>`:`<button class="btn primary wide" data-a="manSave">Eintragen${tot?` · ${fmtInt(tot)} kcal`:''}</button>`}</div>
    ${fold('mnPaste','Antwort von ChatGPT einfügen','Werte automatisch übernehmen',`<span class="small">Kopiere die Antwort mit den Nährwerten und füge sie hier ein. Spannen wie „600–700 kcal“ werden als Mittelwert übernommen. Danach oben prüfen.</span>
      <textarea id="mnPasteIn" rows="5" placeholder="Kalorien: ca. 650 kcal&#10;Eiweiß: 35 g&#10;Kohlenhydrate: 60 g&#10;Fett: 28 g"></textarea>
      <div class="btnrow"><button class="btn" data-a="manClip">Aus Zwischenablage</button><button class="btn primary" data-a="manParse">Übernehmen</button></div>`)}
    <span class="muted tiny">Tipp für ChatGPT: „Schätze Kalorien, Eiweiß, Kohlenhydrate, Fett und Ballaststoffe für [Gericht, Menge]. Antworte als Liste mit Zahlen.“</span>`;
  return{title:e?'Eintrag bearbeiten':'Nährwerte eintragen',sub:`${MEAL_NAME[m]} · ${fmtDay(k)}`,html}};

INPUTS.mnu=function(el){const c=cur();c.d=c.d||{};c.d[el.dataset.f]=el.value;
  if(el.dataset.f!=='name'){const d=c.d,tot=+parseNum(d.kcal)||0,p=+parseNum(d.protein)||0,cb=+parseNum(d.carbs)||0,ft=+parseNum(d.fat)||0,calc=Math.round(p*4+cb*4+ft*9),b=$('#mncheck');
    if(b)b.textContent=tot&&(p||cb||ft)&&Math.abs(calc-tot)>Math.max(80,tot*0.2)?`Hinweis: Aus Eiweiß, Kohlenhydraten und Fett ergeben sich ${fmtInt(calc)} kcal, eingetragen sind ${fmtInt(tot)}. Kurz prüfen.`:'Werte für die ganze Portion, die du gegessen hast.';
    const sb=document.querySelector('[data-a="manSave"]');if(sb&&!c.eid)sb.textContent=`Eintragen${tot?` · ${fmtInt(tot)} kcal`:''}`}};

function manApply(text){const c=cur(),r=parseEstimate(text),ks=Object.keys(r);if(!ks.length){toast('Keine Nährwerte im Text gefunden');return}
  c.d=c.d||{};ks.forEach(f=>c.d[f]=fmtRaw(Math.round(r[f]*10)/10));
  if(!c.d.name){const first=String(text).split('\n').map(s=>s.trim()).find(s=>s&&!/\d/.test(s)&&s.length<60);if(first)c.d.name=first.replace(/[:*#]/g,'').trim()}
  render();toast(`${ks.length} Werte übernommen`)}
Object.assign(A,{
  foodManual(el){const c=cur();push({v:'foodManual',k:(el&&el.dataset.k)||c.k||todayKey(),meal:(el&&el.dataset.m)||c.meal||mealNow()})},
  manParse(){manApply(($('#mnPasteIn')||{}).value||'')},
  async manClip(){try{const t=await navigator.clipboard.readText();const i=$('#mnPasteIn');if(i)i.value=t;manApply(t)}catch(e){toast('Kein Zugriff auf die Zwischenablage, bitte einfügen')}},
  manSave(){const c=cur(),d=c.d||{},kcal=parseNum(d.kcal);if(!(kcal>=0)||d.kcal===''||d.kcal==null){toast('Bitte mindestens die Kalorien eintragen');return}
    const n={};MAN_F.forEach(([f])=>n[f]=Math.max(0,+parseNum(d[f])||0));const name=(d.name||'').trim()||'Eigene Nährwerte',k=c.k||todayKey();
    const L=(S.foodLog[k]=S.foodLog[k]||[]),old=c.eid&&L.find(x=>x.id===c.eid);
    const e={id:old?old.id:uid(),fid:'manual',manual:true,meal:c.meal||mealNow(),amt:100,t:old?old.t:fromMin(nowMin()),snap:{name,unit:'Portion',n}};
    if(old)L[L.indexOf(old)]=e;else L.push(e);syncFoodDay(k);save();back();if(!old&&cur().v==='foodAdd')back();toast(old?'Gespeichert':`Eingetragen: ${fmtInt(n.kcal)} kcal`)}
});
{const _ee=A.entryEdit;A.entryEdit=function(el){const e=(S.foodLog[el.dataset.k]||[]).find(x=>x.id===el.dataset.e);if(e&&e.manual){push({v:'foodManual',k:el.dataset.k,eid:e.id});return}return _ee.call(this,el)}}
// Einstieg in der Suche
{const _fa=VIEWS.foodAdd;VIEWS.foodAdd=function(c){const r=_fa(c),k=c.k||todayKey(),m=c.meal||mealNow();
  r.top=(r.top||'')+`<button class="manrow" data-a="foodManual" data-k="${k}" data-m="${m}"><span class="mi">✎</span><span class="grow"><b>Nährwerte direkt eintragen</b><span class="small">Für Geschätztes, z. B. von ChatGPT oder aus dem Restaurant</span></span><span class="muted">›</span></button>`;return r}}
