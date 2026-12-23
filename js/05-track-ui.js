"use strict";
/* Suche: exakter Name bzw. Namensanfang zuerst („Ei“ findet das Ei vor Weißkohl) */
function foodRank(f,q){const n=norm(f.name);return n===q?3:new RegExp('^'+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(\\b|[ ,(/])').test(n)?2:n.startsWith(q)?1:0}
/* ---------- Tracken: Ansichten ---------- */
Object.assign(VIEWS,{
track(c){
  const k=c.k||todayKey(),tk=todayKey(),T=foodTotals(k),d=S.days[k]||{},tg=effNutrition(),wg=waterGoal(k);
  const ext=!T.kcal&&d.kcal>0&&d.nutrSrc!=='app';if(ext)['kcal','protein','fat','carbs','fiber'].forEach(x=>T[x]=d[x]||0);
  const burned=burnedFor(d,k,T.kcal),hasBurn=(d.active||0)>0||(d.resting||0)>0,est=!hasBurn&&burned>0,bal=burned-T.kcal;
  const kref=tg.kcal?(tg.kcal.max??tg.kcal.min):null,left=tg.kcal&&tg.kcal.max!=null?tg.kcal.max-T.kcal:null,R=50,C=2*Math.PI*R,pr=kref?Math.min(1,T.kcal/kref):0;
  const LL=S.foodLog[k]||[],mk=MEAL_DEF.map(([m,t])=>[m,t,LL.filter(e=>e.meal===m&&e.fid!=='water').reduce((a,e)=>a+entryNut(e).kcal,0)]),other=Math.max(0,T.kcal-mk.reduce((a,x)=>a+x[2],0));
  const den=Math.max(kref||0,T.kcal,1);let off=0;
  const arcs=[...mk,...(other>0?[['ext','Sync',other]]:[])].filter(x=>x[2]>0).map(([m,,v])=>{const L=C*v/den,g=Math.min(L,Math.max(0,L-2));const a=`<circle class="seg sg-${m}" cx="60" cy="60" r="${R}" stroke-dasharray="${g} ${C}" stroke-dashoffset="${-off}"/>`;off+=L;return a}).join('');
  const ring=`<div class="kring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="trk" cx="60" cy="60" r="${R}"/>${arcs}</svg>
    <div class="c"><b class="num ${left!=null&&left<0?'neg':''}">${fmtInt(T.kcal)}</b><span class="tiny muted">${kref?'von '+fmtInt(kref):'kcal'}</span></div></div>`;
  const legend=mk.some(x=>x[2]>0)?`<div class="mleg">${mk.filter(x=>x[2]>0).map(([m,t,v])=>`<span><i class="mdot md-${m}"></i>${t.replace('Mittagessen','Mittag').replace('Abendessen','Abend')} ${fmtInt(v)}</span>`).join('')}</div>`:'';
  const stat=(l,v,cls='')=>`<div><span class="tiny muted">${l}</span><b class="num ${cls}">${v}</b></div>`;
  const top=`${weekStrip(k)}
    <div class="panel tsum"><div class="tsrow">${ring}<div class="kstats">
        ${stat('Verbrannt'+(est?' (geschätzt)':''),burned?fmtInt(burned)+' kcal':'–')}
        ${stat(bal>=0?'Defizit':'Überschuss',T.kcal&&burned?fmtInt(Math.abs(bal))+' kcal':'–',T.kcal&&burned?(bal>=0?'pos':'neg'):'')}
        ${stat(left!=null?(left>=0?'Noch frei bis Ziel':'Über dem Ziel'):'Kalorienziel',left!=null?fmtInt(Math.abs(left))+' kcal':'offen',left!=null&&left<0?'neg':'')}</div></div>
      ${legend}<div class="mgrid">${macroBar('Eiweiß',T.protein,tg.protein,'g','k-nutrition')}${macroBar('Kohlenhydrate',T.carbs,tg.carbs,'g','k-nutrition')}${macroBar('Fett',T.fat,tg.fat,'g','k-nutrition')}${macroBar('Ballaststoffe',T.fiber,tg.fiber,'g','k-nutrition')}</div>
      ${ext?'<span class="muted tiny">Werte aus dem Sync (FatSecret). Sobald du hier etwas einträgst, zählt dein Tagebuch.</span>':''}
      ${est?`<span class="muted tiny">Verbrannt = Grundumsatz. Mit Sync kommen aktive und Ruhe-kcal aus Apple Health dazu.</span>`:''}</div>
    <button class="btn primary wide big trackbtn" data-a="foodAdd" data-m="${k===tk?mealNow():'snack'}" data-k="${k}">＋ Eintragen</button>`;
  const L=S.foodLog[k]||[];
  const entRow=e=>{const n=entryNut(e);return `<button class="ment" data-a="entryEdit" data-e="${e.id}" data-k="${k}"><span class="grow"><span class="mn">${esc(e.snap.name)}</span><span class="tiny muted">${e.manual?'eigene Nährwerte':e.pu?`${fmt1(e.pu.cnt)} × ${esc(e.pu.name)} (${fmtInt(e.amt)} ${e.snap.unit})`:`${fmt1(e.amt)} ${e.snap.unit}`}${n.kcal?` · E ${fmt1(n.protein)} · KH ${fmt1(n.carbs)} · F ${fmt1(n.fat)}`:''}</span></span><span class="num small">${fmtInt(n.kcal)}</span></button>`};
  const meals=MEAL_DEF.filter(([m])=>m!=='drinks').map(([m,t])=>{const es=L.filter(e=>e.meal===m),sum=es.reduce((a,e)=>a+entryNut(e).kcal,0);
    const op=MOPEN.has(k+m),prot=es.reduce((a,e)=>a+entryNut(e).protein,0);return `<div class="mealcard${op?' open':''}"><div class="mch"><button class="mtog" data-a="mealTog" data-id="${k+m}" aria-expanded="${op}"><span class="mdot md-${m}"></span><b>${t}</b><span class="msum muted small num">${es.length?`${fmtInt(sum)} kcal · ${fmtInt(prot)} g E`:'leer'}</span><span class="chev">›</span></button><button class="addbtn" data-a="foodAdd" data-m="${m}" data-k="${k}" aria-label="${t}: hinzufügen">+</button></div>${op?(es.length?`<div class="ments">${es.map(entRow).join('')}</div>${mealExtras(k,m)?`<div class="mbody">${mealExtras(k,m)}</div>`:''}`:`<div class="mbody mempty"><span class="muted small">${ext?'Der Sync liefert nur die Tagessumme, keine Mahlzeiten. Eigene Einträge landen hier.':'Noch nichts eingetragen.'}</span>${mealExtras(k,m)}<button class="btn wide" data-a="foodAdd" data-m="${m}" data-k="${k}">＋ ${t} eintragen</button></div>`):''}</div>`}).join('');
  const drinks=L.filter(e=>e.meal==='drinks'&&e.fid!=='water'),hasW=L.some(e=>e.fid==='water');
  const dop=MOPEN.has(k+'drinks');
  const drinkCard=`<div class="mealcard${dop?' open':''}"><div class="mch"><button class="mtog" data-a="mealTog" data-id="${k}drinks" aria-expanded="${dop}"><span class="mdot md-drinks"></span><b>Getränke</b><span class="msum muted small num">Wasser ${fmt1(T.water/1000)} / ${fmt1(wg/1000)} l</span><span class="chev">›</span></button><button class="addbtn" data-a="drinkAdd" data-k="${k}" aria-label="Getränk hinzufügen">+</button></div>
    ${bar(T.water/wg,T.water>=wg?'good':'k-water')}
    ${dop?`<div class="wbox"><div class="wbtns">${[150,250,330,500,750].map(v=>`<button data-a="water" data-v="${v}" data-k="${k}">+${v}</button>`).join('')}<button data-a="waterAsk" data-k="${k}" aria-label="Eigene Menge">…</button>${hasW?`<button data-a="waterUndo" data-k="${k}" aria-label="Letztes Wasser entfernen">↶</button>`:''}</div>
      ${c.ask?`<div class="minmax" style="grid-template-columns:1fr auto"><input id="waterIn" type="text" inputmode="numeric" placeholder="Menge in ml" aria-label="Wasser in ml"><button class="btn sm primary" data-a="waterAdd" data-k="${k}">Hinzufügen</button></div>`:''}
      <button class="link tiny" data-a="push" data-v="waterGoal">Trinkziel ${fmt1(wg/1000)} l ändern ›</button></div>
    ${drinks.length?`<div class="ments">${drinks.map(entRow).join('')}</div>`:''}`:(drinks.length?`<span class="muted tiny">${drinks.length} weitere${drinks.length===1?'s Getränk':' Getränke'} · ${fmtInt(drinks.reduce((a,e)=>a+entryNut(e).kcal,0))} kcal</span>`:'')}</div>`;
  const rows=deficitRows(weekStart(parseYmd(k))),eat=rows.filter(r=>r.eaten!=null);
  const html=`<div class="meals">${meals}${drinkCard}</div>
`;
  return{title:k===tk?'Heute':fmtDay(k),sub:k===tk?fmtDayLong(k):'',top,html}},
foodAdd(c){const q=norm(c.q||''),fs=Object.values(S.foods),k=c.k||todayKey(),m=c.meal||mealNow();
  const match=f=>!q||norm(f.name+' '+(f.brand||'')+' '+(f.barcode||'')).includes(q);
  const recent=fs.filter(f=>f.lastUsed&&match(f)&&(m==='drinks'?f.drink:true)).sort((a,b)=>b.lastUsed-a.lastUsed).slice(0,8);
  const mine=fs.filter(f=>match(f)&&!recent.includes(f)&&(q||(!f.recipe&&!(f.base&&!f.uses)))).sort((a,b)=>{if(q){const pa=foodRank(a,q),pb=foodRank(b,q);if(pa!==pb)return pb-pa}return (b.uses||0)-(a.uses||0)||a.name.localeCompare(b.name)}).slice(0,40);
  const top=`<div class="seg mealseg">${MEAL_DEF.map(([x,t])=>`<button class="${m===x?'on':''}" data-a="faMeal" data-m="${x}">${t.replace('Mittagessen','Mittag').replace('Abendessen','Abend')}</button>`).join('')}</div>
    <div class="scanbtns"><button class="btn primary" data-a="scan" data-m="${m}" data-k="${k}">${'<svg class="i" viewBox="0 0 24 24"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>'} Barcode scannen</button>
      <label class="btn" for="bcPhoto" style="cursor:pointer">Foto vom Barcode</label><input id="bcPhoto" type="file" accept="image/*" capture="environment" hidden></div>
    <div class="falinks"><button data-a="codeAsk">⌨︎ Barcode tippen</button><button data-a="foodNew">＋ Neues Lebensmittel</button></div>
    ${c.codeAsk?`<div class="minmax" style="grid-template-columns:1fr auto"><input id="codeIn" type="text" inputmode="numeric" placeholder="z. B. 4008400401621" aria-label="Barcode"><button class="btn sm primary" data-a="codeGo">Suchen</button></div>`:''}
    <label class="field" for="foodQ">Suchen<input id="foodQ" type="search" value="${esc(c.q||'')}" placeholder="z. B. Skyr, Haferflocken, Cola" data-in="foodQ" autocomplete="off"></label>`;
  const html=`<div id="foodres">${foodResults(c,recent,mine,m,k)}</div>`;
  return{title:'Hinzufügen',sub:`${MEAL_NAME[m]} · ${fmtDay(k)}`,top,html}},
foodAmount(c){const f=foodById(c.fid);if(!f)return{title:'Lebensmittel',html:'<div class="panel muted">Nicht gefunden.</div>'};
  const e=c.eid&&(S.foodLog[c.k]||[]).find(x=>x.id===c.eid),u=unitOf(f),src=e?{name:e.snap.name,n:e.snap.n,unit:e.snap.unit}:f;
  const P=f.portions||[];
  if(c.pi==null){const nm=e?e.pu&&e.pu.name:f.lastPu,ix=nm?P.findIndex(x=>x.name===nm):-1;c.pi=ix;if(ix>=0)c.cnt=e?e.pu.cnt:1}
  if(c.amt==null)c.amt=c.pi>=0?P[c.pi].amt*(+c.cnt||1):e?e.amt:(f.last||(u==='ml'?250:100));
  if(!c.meal)c.meal=e?e.meal:(f.drink?'drinks':mealNow());
  const a=amtNum(c.amt)||0,n=Object.fromEntries(NUT_KEYS.map(([x])=>[x,(+src.n[x]||0)*a/100]));
  const pp=c.pi>=0?P[c.pi]:null;
  // Schnellwahl nur aus echten Angaben: Packung/Portion vom Produkt bzw. eigene Einheiten, dazu die zuletzt gegessene Menge
  // Portionen wählt man oben über die Einheit, darunter nur noch „Zuletzt“ in Gramm
  const chips=pp?[]:(f.last&&!P.some(x=>Math.abs(x.amt-f.last)<0.5)&&Math.abs(f.last-a)>0.5?[[f.last,`Zuletzt ${fmtInt(f.last)} ${u}`]]:[]);
  const cv=pp?(+String(c.cnt).replace(',','.')||0):a;
  const html=`${c.found?'<div class="banner small" style="background:var(--good-soft)">In Open Food Facts gefunden und in deinen Lebensmitteln gespeichert.</div>':''}
    <div class="panel"><div class="rowflex"><span><b style="font-size:17px">${esc(src.name)}</b>${f.brand&&!e?`<br><span class="muted small">${esc(f.brand)}</span>`:''}</span>${f.id!=='water'?`<button class="link small" data-a="foodEditOpen" data-f="${esc(f.id)}">Bearbeiten</button>`:''}</div>
      <div class="field"><span>Einheit</span><div class="chips unitsel"><button class="${pp?'':'on'}" data-a="amtUnit" data-i="-1">${u==='ml'?'Milliliter':'Gramm'}</button>${P.map((x,i)=>`<button class="${c.pi===i?'on':''}" data-a="amtUnit" data-i="${i}">${esc(x.name)} <span class="muted tiny">${fmtInt(x.amt)} ${u}</span></button>`).join('')}<button data-a="amtUnitNew" class="ghost">+ ${P.length?'Einheit':'Portion / Einheit'}</button></div></div>
      ${c.newUnit?`<div class="panel" style="background:var(--surface-2);gap:8px"><b class="small">Neue Einheit für dieses Lebensmittel</b><div class="chips">${['Stück','Becher','Packung','Wrap','Scheibe','Riegel','Flasche','Dose','Glas','Portion'].map(x=>`<button class="${c.newUnit.name===x?'on':''}" data-a="nuName" data-v="${x}">${x}</button>`).join('')}</div>
        <div class="minmax" style="grid-template-columns:1fr 1fr auto"><input id="nuN" type="text" placeholder="Name" value="${esc(c.newUnit.name||'')}" data-in="nu" data-f="name"><input id="nuA" type="text" inputmode="decimal" placeholder="${u} pro Einheit" value="${esc(c.newUnit.amt||'')}" data-in="nu" data-f="amt"><button class="btn sm primary" data-a="nuSave">OK</button></div>
        <span class="muted tiny">Z. B. 1 Wrap = 62 g oder 1 Becher = 500 g (steht meist auf der Packung).</span></div>`:''}
      <label class="field" for="amtIn">${pp?`Anzahl ${esc(plural(pp.name))} <span class="muted small">(je ${fmtInt(pp.amt)} ${u})</span>`:`Menge in ${u}`}<input id="amtIn" type="text" inputmode="decimal" value="${fmtRaw(cv)}" data-in="amt"></label>
      ${chips.length?`<div class="chips">${chips.map(([v,t,pi,cnt])=>pi!=null?`<button data-a="amtPick" data-i="${pi}" data-c="${cnt}">${esc(t)}</button>`:`<button class="${Math.abs(v-cv)<0.01?'on':''}" data-a="amtSet" data-v="${v}">${esc(t)}</button>`).join('')}</div>`:''}
      ${pp?`<span class="muted small">= ${fmtInt(a)} ${u}</span>`:''}
      <div class="field"><span>Mahlzeit</span><div class="seg mealseg">${MEAL_DEF.map(([x,t])=>`<button class="${c.meal===x?'on':''}" data-a="amtMeal" data-m="${x}">${t.replace('Mittagessen','Mittag').replace('Abendessen','Abend')}</button>`).join('')}</div></div></div>
    <div class="panel" id="amtnut">${amtNutHtml(n,a,u)}</div>
    ${fold('amtPer100',`Nährwerte pro 100 ${u}`,`${fmtInt(src.n.kcal||0)} kcal · ${fmt1(src.n.protein||0)} g Eiweiß`,`<table class="tbl small"><tbody>${NUT_KEYS.map(([x,t,uu])=>`<tr><td>${t}</td><td>${fmt1(src.n[x]||0)} ${uu}</td></tr>`).join('')}</tbody></table>`)}
    ${e?`<div class="rowflex"><button class="btn danger" data-a="entryDel">Löschen</button><button class="btn primary" data-a="amtSave">Speichern</button></div>`:`<button class="btn primary wide" data-a="amtSave">Hinzufügen · ${fmtInt(n.kcal)} kcal</button>`}`;
  return{title:e?'Eintrag ändern':'Menge',sub:`${MEAL_NAME[c.meal]} · ${fmtDay(c.k)}`,html}},
foodEdit(c){const d=c.draft,isNew=!d.id;
  const html=`${c.msg?`<div class="banner small">${esc(c.msg)}</div>`:''}
    ${c.msg&&isNew?`<div class="panel"><b>Am schnellsten: Foto der Nährwerttabelle</b><label class="btn primary big" for="ocrPhoto" style="cursor:pointer;text-align:center">📷 Nährwerttabelle fotografieren</label><span class="muted tiny">Die Werte landen unten in den Feldern. Danach nur noch den Namen eintragen und speichern.</span>${c.ocr?`<span class="small">${esc(c.ocr)}</span>`:''}</div>`:''}
    <div class="panel"><label class="field">Name<input type="text" value="${esc(d.name)}" data-in="fd" data-f="name" placeholder="z. B. Skyr Natur"></label>
      <div class="grid2"><label class="field">Marke (optional)<input type="text" value="${esc(d.brand)}" data-in="fd" data-f="brand"></label><label class="field">Barcode<input type="text" inputmode="numeric" value="${esc(d.barcode)}" data-in="fd" data-f="barcode"></label></div>
      <div class="field"><span>Angaben pro</span><div class="seg">${[['g','100 g (Essen)'],['ml','100 ml (Getränk)']].map(([u,t])=>`<button class="${d.unit===u?'on':''}" data-a="fdUnit" data-u="${u}">${t}</button>`).join('')}</div></div></div>
    <h2>Nährwerte pro 100 ${d.unit}</h2><div class="panel">
      <div class="ocrbox"><label class="btn ${isNew?'primary big':''}" for="ocrPhoto" style="cursor:pointer">📷 Nährwerttabelle fotografieren</label><input id="ocrPhoto" type="file" accept="image/*" capture="environment" hidden>
        <span class="muted tiny">${c.ocr||'Die Werte werden aus dem Foto gelesen und unten eingetragen. Bitte danach prüfen, Texterkennung macht Fehler.'}</span></div>
      <div class="grid2">${NUT_KEYS.map(([x,t,u])=>`<label class="field${c.ocrHit&&c.ocrHit.includes(x)?' hit':''}">${t} (${u})<input type="text" inputmode="decimal" value="${esc(d.n[x])}" data-in="fdn" data-f="${x}"></label>`).join('')}</div>
      <div id="ncheck">${nutCheck(d.n)}</div><span class="muted tiny">Steht nur kJ auf der Packung: kJ ÷ 4,184 = kcal.</span></div>
    <h2>Portionen (optional)</h2><div class="panel">${d.portions.map((p,i)=>`<div class="minmax" style="grid-template-columns:1fr 90px 28px"><input type="text" value="${esc(p.name)}" placeholder="z. B. 1 Becher" data-in="fdp" data-i="${i}" data-f="name"><input type="text" inputmode="decimal" value="${esc(p.amt)}" placeholder="${d.unit}" data-in="fdp" data-i="${i}" data-f="amt"><button class="xbtn" data-a="fdPortRm" data-i="${i}" aria-label="Portion entfernen">×</button></div>`).join('')}
      <button class="btn sm" data-a="fdPortAdd" style="align-self:flex-start">+ Portion</button><span class="muted tiny">Dann tippst du beim Eintragen nur noch „1 Becher“ statt Gramm.</span></div>
    <div class="rowflex"><button class="btn" data-a="back">Abbrechen</button><button class="btn primary" data-a="fdSave">${isNew?'Speichern':'Änderungen speichern'}</button></div>
    ${!isNew?(c.confirmDel?`<div class="panel"><span>Lebensmittel löschen? Einträge im Tagebuch bleiben erhalten.</span><div class="rowflex"><button class="btn" data-a="fdDelNo">Abbrechen</button><button class="btn danger" data-a="fdDelYes">Löschen</button></div></div>`:'<button class="btn danger" data-a="fdDel">Löschen</button>'):''}`;
  return{title:isNew?'Neues Lebensmittel':'Lebensmittel',html}},
foods(c){const q=norm(c.q||''),fs=Object.values(S.foods).filter(f=>!q||norm(f.name+' '+(f.brand||'')+' '+(f.barcode||'')).includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
  const html=`<label class="field" for="foodsQ">Suchen<input id="foodsQ" type="search" value="${esc(c.q||'')}" data-in="foodsQ"></label>
    <button class="btn" data-a="foodNew">+ Neues Lebensmittel</button>
    <div class="list">${fs.map(f=>`<button class="rowbtn" data-a="foodEditOpen" data-f="${esc(f.id)}"><span class="grow"><b>${esc(f.name)}</b>${f.brand?` <span class="muted small">${esc(f.brand)}</span>`:''}<br><span class="muted tiny">${fmtInt(f.n.kcal)} kcal / 100 ${unitOf(f)}${f.barcode?' · '+esc(f.barcode):''}${f.uses?` · ${f.uses}× gegessen`:''}</span></span><span class="muted">›</span></button>`).join('')||'<div class="muted">Noch keine Lebensmittel. Scanne einen Barcode oder leg eins an.</div>'}</div>`;
  return{title:'Meine Lebensmittel',sub:`${Object.keys(S.foods).length} gespeichert`,html}},
waterGoal(){const k=todayKey(),auto=(()=>{const s=S.settings.waterGoal;S.settings.waterGoal=null;const v=waterGoal(k);S.settings.waterGoal=s;return v})();
  const wp=waterParts(k);const html=`<div class="panel"><span class="small">Automatisch: ${fmt1(auto/1000)} l heute.</span><table class="tbl small"><tbody><tr><td>Grundbedarf</td><td>${fmt1(wp.base/1000)} l</td></tr>${wp.tr?'<tr><td>Trainingstag</td><td>+0,5 l</td></tr>':''}${wp.cr?`<tr><td>Kreatin (${fmt1(wp.cg)} g heute)</td><td>+${fmt1(wp.cr/1000)} l</td></tr>`:''}</tbody></table><span class="muted tiny">Grundbedarf: EFSA-Richtwert für Wasser gesamt (Männer 2,5 l, Frauen 2,0 l, davon ca. 20 % aus dem Essen), mindestens 30 ml pro kg Körpergewicht. Kreatin: Es trocknet nicht aus, ein fester Mehrbedarf ist nicht belegt. Üblich ist ein zusätzliches Glas (ca. 250 ml) pro 3–5 g, an Tagen mit Kreatin im Plan.</span>
    <label class="field" for="wgIn">Eigenes Tagesziel in ml (leer = automatisch)<input id="wgIn" type="text" inputmode="numeric" value="${S.settings.waterGoal||''}" data-in="wg" placeholder="${auto}"></label>
    <div class="chips">${[2000,2500,3000,3500].map(v=>`<button class="${S.settings.waterGoal===v?'on':''}" data-a="wgSet" data-v="${v}">${fmt1(v/1000)} l</button>`).join('')}<button class="${!S.settings.waterGoal?'on':''}" data-a="wgSet" data-v="">Automatisch</button></div></div>`;
  return{title:'Trinkziel',html}}
});
function foodResults(c,recent,mine,m,k){
  return `${recent.length?`<h2>Zuletzt</h2><div class="list">${recent.map(f=>foodRow(f,m,k)).join('')}</div>`:''}
    ${m==='drinks'?`<div class="list"><button class="rowbtn" data-a="foodPick" data-f="water" data-m="drinks" data-k="${k}"><span class="grow"><b>Wasser</b><br><span class="muted tiny">0 kcal · zählt zum Trinkziel</span></span><span class="muted">+</span></button></div>`:''}
    ${mine.length?`<h2>Meine Lebensmittel</h2><div class="list">${mine.map(f=>foodRow(f,m,k)).join('')}</div>`:(!recent.length&&!c.q?'<div class="panel muted small">Noch keine eigenen Lebensmittel. Scanne einen Barcode oder suche online. Alles, was du einmal einträgst, landet hier.</div>':'')}
    ${c.q?`<button class="btn wide" data-a="offGo">„${esc(c.q)}“ in Open Food Facts suchen</button>`:''}
    ${c.offBusy?'<div class="panel muted small">Suche läuft …</div>':''}
    ${c.off?(c.off.length?`<h2>Open Food Facts</h2><div class="list">${c.off.map((f,i)=>`<button class="rowbtn" data-a="offPick" data-i="${i}"><span class="grow"><b>${esc(f.name)}</b>${f.brand?` <span class="muted small">${esc(f.brand)}</span>`:''}<br><span class="muted tiny">${fmtInt(f.n.kcal)} kcal · ${fmt1(f.n.protein)} g Eiweiß pro 100 ${f.unit}</span></span><span class="muted">+</span></button>`).join('')}</div>`:'<div class="panel muted small">Online nichts gefunden. Leg es selbst an.</div>'):''}`}
function amtNutHtml(n,a,u){return `<div class="kpis"><div class="kpi"><b>${fmtInt(n.kcal)}</b><span>kcal</span></div><div class="kpi"><b>${fmt1(n.protein)} g</b><span>Eiweiß</span></div><div class="kpi"><b>${fmt1(n.carbs)} g</b><span>Kohlenhydrate</span></div></div>
  <div class="kpis"><div class="kpi"><b>${fmt1(n.fat)} g</b><span>Fett</span></div><div class="kpi"><b>${fmt1(n.sugar)} g</b><span>Zucker</span></div><div class="kpi"><b>${fmt1(n.fiber)} g</b><span>Ballaststoffe</span></div></div>`}
function fdToFood(d){const f={id:d.id||'own'+uid(),name:d.name.trim(),brand:(d.brand||'').trim(),barcode:normCode(d.barcode),unit:d.unit,drink:d.unit==='ml',src:d.src||'own',
  n:Object.fromEntries(NUT_KEYS.map(([x])=>[x,parseNum(d.n[x])||0])),portions:d.portions.map(p=>({name:String(p.name||'').trim(),amt:parseNum(p.amt)||0})).filter(p=>p.name&&p.amt>0)};
  const old=S.foods[f.id];if(old){f.uses=old.uses;f.last=old.last;f.lastUsed=old.lastUsed}return f}

/* ---------- Tracken: Aktionen ---------- */
Object.assign(A,{
  trDay(el){cur().k=el.dataset.k;cur().ask=false;render()},
  trWeek(el){const c=cur(),k=ymd(addDays(parseYmd(c.k||todayKey()),Number(el.dataset.d)));c.k=k>todayKey()?todayKey():k;render()},
  water(el){addEntry(el.dataset.k,WATER,Number(el.dataset.v),'drinks');render();toast(`+${el.dataset.v} ml Wasser`)},
  waterAsk(){cur().ask=!cur().ask;render();setTimeout(()=>{const i=$('#waterIn');if(i)i.focus()},50)},
  waterAdd(el){const v=parseNum($('#waterIn').value);if(!v||v<=0){toast('Bitte Menge in ml eingeben');return}addEntry(el.dataset.k,WATER,v,'drinks');cur().ask=false;render();toast(`+${fmtInt(v)} ml Wasser`)},
  waterUndo(el){const L=S.foodLog[el.dataset.k]||[];for(let i=L.length-1;i>=0;i--)if(L[i].fid==='water'){L.splice(i,1);break}save();render();toast('Letztes Wasser entfernt')},
  foodAdd(el){push({v:'foodAdd',meal:el.dataset.m,k:el.dataset.k||todayKey(),q:''})},
  faMeal(el){cur().meal=el.dataset.m;render()},
  foodPick(el){push({v:'foodAmount',fid:el.dataset.f,meal:el.dataset.m,k:el.dataset.k})},
  scan(el){scanStart({meal:el.dataset.m,k:el.dataset.k})},
  scanStop(){scanClose();SCAN=null},
  codeAsk(){cur().codeAsk=!cur().codeAsk;render();setTimeout(()=>{const i=$('#codeIn');if(i)i.focus()},50)},
  codeGo(){const c=cur();handleCode($('#codeIn').value,{meal:c.meal,k:c.k})},
  foodNew(){const c=cur();push({v:'foodEdit',draft:newFoodDraft(),then:c.v==='foodAdd'?{meal:c.meal,k:c.k}:null})},
  async offGo(){const c=cur();c.offBusy=true;c.off=null;refreshFoodRes();try{c.off=await offSearch(c.q)}catch(e){toast('Keine Verbindung zu Open Food Facts');c.off=null}c.offBusy=false;if(cur()===c)refreshFoodRes()},
  offPick(el){const c=cur(),f=c.off[Number(el.dataset.i)];S.foods[f.id]=Object.assign(S.foods[f.id]||{},f);save();push({v:'foodAmount',fid:f.id,meal:c.meal,k:c.k,found:true})},
  amtPick(el){const c=cur(),f=foodById(c.fid),i=Number(el.dataset.i),n=Number(el.dataset.c);c.pi=i;c.cnt=n;c.amt=f.portions[i].amt*n;render()},
  amtSet(el){const c=cur(),f=foodById(c.fid),pp=c.pi>=0?f.portions[c.pi]:null,v=Number(el.dataset.v);if(pp){c.cnt=v;c.amt=v*pp.amt}else c.amt=v;render()},
  amtUnit(el){const c=cur(),f=foodById(c.fid),i=Number(el.dataset.i);c.pi=i;if(i>=0){c.cnt=1;c.amt=f.portions[i].amt}else{c.amt=Math.round(amtNum(c.amt)||100)}render()},
  amtUnitNew(){const c=cur();c.newUnit=c.newUnit?null:{name:'',amt:''};render()},
  nuName(el){cur().newUnit.name=el.dataset.v;render()},
  nuSave(){const c=cur(),f=foodById(c.fid),nm=String(c.newUnit.name||'').trim(),a=parseNum(c.newUnit.amt);if(!nm||!a||a<=0){toast('Name und Menge angeben');return}
    if(f.id==='water'||!S.foods[f.id]){toast('Hier geht keine eigene Einheit');return}
    const F=S.foods[f.id];F.portions=(F.portions||[]).filter(x=>x.name!==nm);F.portions.push({name:nm,amt:Math.round(a*10)/10});save();c.newUnit=null;c.pi=F.portions.length-1;c.cnt=1;c.amt=a;render();toast(`Einheit „${nm}“ gespeichert`)},
  amtMeal(el){cur().meal=el.dataset.m;render()},
  amtSave(){const c=cur(),a=amtNum(c.amt);if(!a||a<=0){toast('Bitte eine Menge eingeben');return}
    const fo=foodById(c.fid),pp=c.pi>=0&&fo.portions?fo.portions[c.pi]:null,pu=pp?{name:pp.name,cnt:parseNum(c.cnt)||1,amt:pp.amt}:null;
    if(c.eid){const e=(S.foodLog[c.k]||[]).find(x=>x.id===c.eid);if(e){e.amt=Math.round(a*10)/10;e.meal=c.meal;e.pu=pu||undefined}syncFoodDay(c.k);save()}
    else addEntry(c.k,fo,a,c.meal,pu);
    const st=stacks[tab];while(st.length>1&&['foodAmount','foodAdd','foodEdit'].includes(st[st.length-1].v))st.pop();
    const root=st[st.length-1];if(root.v==='track')root.k=c.k;render();toast(c.eid?'Gespeichert':`${MEAL_NAME[c.meal]}: eingetragen`)},
  entryEdit(el){const e=(S.foodLog[el.dataset.k]||[]).find(x=>x.id===el.dataset.e);if(!e)return;push({v:'foodAmount',fid:e.fid,eid:e.id,k:el.dataset.k})},
  entryDel(){const c=cur();S.foodLog[c.k]=(S.foodLog[c.k]||[]).filter(x=>x.id!==c.eid);if(!S.foodLog[c.k].length)delete S.foodLog[c.k];syncFoodDay(c.k);save();back();toast('Gelöscht')},
  foodEditOpen(el){const f=S.foods[el.dataset.f];if(!f)return;push({v:'foodEdit',draft:{...JSON.parse(JSON.stringify(f)),n:Object.fromEntries(NUT_KEYS.map(([x])=>[x,fmtRaw(f.n[x])])),portions:(f.portions||[]).map(p=>({name:p.name,amt:fmtRaw(p.amt)}))}})},
  fdUnit(el){cur().draft.unit=el.dataset.u;render()},
  fdPortAdd(){cur().draft.portions.push({name:'',amt:''});render()},
  fdPortRm(el){cur().draft.portions.splice(Number(el.dataset.i),1);render()},
  fdSave(){const c=cur(),d=c.draft;if(!d.name.trim()){toast('Bitte einen Namen eingeben');return}if(parseNum(d.n.kcal)==null||d.n.kcal===''){toast('Bitte mindestens die Kalorien eintragen');return}
    const f=fdToFood(d);if(f.barcode){const dup=Object.values(S.foods).find(x=>x.id!==f.id&&normCode(x.barcode)===f.barcode);if(dup)delete S.foods[dup.id]}
    S.foods[f.id]=f;save();const then=c.then;back();if(then)push({v:'foodAmount',fid:f.id,meal:then.meal||mealNow(),k:then.k||todayKey()});else render();toast('Lebensmittel gespeichert')},
  fdDel(){cur().confirmDel=true;render()},fdDelNo(){cur().confirmDel=false;render()},
  fdDelYes(){const id=cur().draft.id;delete S.foods[id];save();const st=stacks[tab];while(st.length>1&&['foodEdit','foodAmount'].includes(st[st.length-1].v))st.pop();render();toast('Gelöscht')},
  wgSet(el){S.settings.waterGoal=el.dataset.v?Number(el.dataset.v):null;save();render()}
});
function refreshFoodRes(){const c=cur(),box=$('#foodres');if(!box||c.v!=='foodAdd')return;const r=VIEWS.foodAdd(c);const tmp=document.createElement('div');tmp.innerHTML=r.html;box.innerHTML=tmp.firstElementChild.innerHTML}
Object.assign(INPUTS,{
  foodQ(el){const c=cur();c.q=el.value;c.off=null;refreshFoodRes()},
  foodsQ(el){cur().q=el.value;const pos=el.selectionStart;render();const i=$('#foodsQ');if(i){i.focus();try{i.setSelectionRange(pos,pos)}catch(e){}}},
  nu(el){cur().newUnit[el.dataset.f]=el.value},
  amt(el){const c=cur(),f0=foodById(c.fid),pp=c.pi>=0&&f0.portions?f0.portions[c.pi]:null;if(pp){c.cnt=el.value;c.amt=(parseNum(el.value)||0)*pp.amt}else c.amt=parseNum(el.value)??0;const f=foodById(c.fid),e=c.eid&&(S.foodLog[c.k]||[]).find(x=>x.id===c.eid),src=e?e.snap:f,a=amtNum(c.amt)||0;
    const n=Object.fromEntries(NUT_KEYS.map(([x])=>[x,(+src.n[x]||0)*a/100]));const box=$('#amtnut');if(box)box.innerHTML=amtNutHtml(n,a,unitOf(f));
    const cv=pp?(parseNum(el.value)||0):a;document.querySelectorAll('[data-a="amtSet"]').forEach(b=>b.classList.toggle('on',Math.abs(Number(b.dataset.v)-cv)<0.01));const sb=document.querySelector('[data-a="amtSave"]');if(sb&&!c.eid)sb.textContent=`Hinzufügen · ${fmtInt(n.kcal)} kcal`},
  fd(el){cur().draft[el.dataset.f]=el.value},
  fdn(el){cur().draft.n[el.dataset.f]=el.value;el.closest('.field').classList.remove('hit');const b=$('#ncheck');if(b)b.innerHTML=nutCheck(cur().draft.n)},
  fdp(el){cur().draft.portions[Number(el.dataset.i)][el.dataset.f]=el.value},
  foldStats(el){S.settings.foldStats=el.checked;Object.keys(FOLDS).forEach(k=>delete FOLDS[k]);save()},
  wg(el){const v=parseNum(el.value);S.settings.waterGoal=v&&v>=500?Math.round(v):null;save()}
});

document.addEventListener('change',async e=>{
  if(e.target.id==='bcPhoto'&&e.target.files[0]){const f=e.target.files[0];e.target.value='';const c=cur(),ctx=SCAN?SCAN.ctx:{meal:c.meal,k:c.k};if(SCAN){scanClose();SCAN=null}
    toast('Barcode wird gelesen …');try{const code=await decodePhoto(f);if(code)handleCode(code,ctx);else toast('Kein Barcode erkannt')}catch(err){toast('Kein Barcode erkannt. Näher ran, scharf und mit gutem Licht fotografieren.')}}
  if(e.target.id==='ocrPhoto'&&e.target.files[0]){const f=e.target.files[0];e.target.value='';const c=cur();c.ocr='Texterkennung läuft … beim ersten Mal ca. 10–30 Sekunden.';c.ocrHit=[];render();
    try{const r=await ocrLabel(f),hit=Object.keys(r.vals);hit.forEach(x=>c.draft.n[x]=fmtRaw(r.vals[x]));c.ocrHit=hit;
      const fx=Object.entries(r.fix||{}),NN=Object.fromEntries(NUT_KEYS.map(([a,b])=>[a,b]));c.ocr=hit.length?`${hit.length} Werte erkannt und gelb markiert.${fx.length?' Automatisch korrigiert: '+fx.map(([k,w])=>`${NN[k]} (${w})`).join(', ')+'.':''} Bitte kurz mit der Packung vergleichen.`:'Keine Werte erkannt. Foto gerade, scharf und nur die Tabelle aufnehmen, oder Werte eintippen.'}
    catch(err){c.ocr='Texterkennung nicht möglich: '+(err.message||err)}if(cur()===c)render()}
});

