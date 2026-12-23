"use strict";
/* ==========================================================================
   Mahlzeit-Werkzeuge
   1) „Häufig bei …“: Kurzauswahl der meistgetrackten Lebensmittel je Mahlzeit (oben im Hinzufügen-Fenster,
      unter der Suche), mit Ein-Tipp-Eintrag der üblichen Menge.
   2) Rezept aus einer Mahlzeit: öffnet den Rezept-Editor vorausgefüllt (Name, Portionen, Gewicht prüfen).
   3) Rezept-Editor: Nährwerte pro 100 g und pro Portion gut sichtbar, Portion wahlweise als Anzahl oder in Gramm,
      alles rechnet beim Tippen live mit.
   4) Rezept eintragen: Zutatenmengen nur für diesen Eintrag anpassen (z. B. 50 g Reis mehr), Nährwerte rechnen mit.
   ========================================================================== */

/* ---------- 1) Häufig je Mahlzeit ---------- */
const FREQ_DAYS=90;
function mealFreq(m,limit=8){const from=ymd(addDays(new Date(),-FREQ_DAYS)),cnt={},last={};
  Object.keys(S.foodLog||{}).filter(k=>k>=from).sort().forEach(k=>(S.foodLog[k]||[]).forEach(e=>{
    if(e.meal!==m||!e.fid||e.fid==='water'||e.manual||!S.foods[e.fid])return;cnt[e.fid]=(cnt[e.fid]||0)+1;
    const key=e.pu?e.pu.name+'|'+e.pu.cnt:'g|'+e.amt,A=last[e.fid]=last[e.fid]||{};A[key]=A[key]||{n:0,amt:e.amt,pu:e.pu};A[key].n++;A[key].t=k}));
  // übliche Menge = am häufigsten gegessene Menge (bei Gleichstand die jüngere)
  Object.keys(last).forEach(id=>{last[id]=Object.values(last[id]).sort((a,b)=>b.n-a.n||(b.t>a.t?1:-1))[0]});
  return Object.keys(cnt).filter(id=>cnt[id]>=2).sort((a,b)=>cnt[b]-cnt[a]||(S.foods[b].lastUsed||0)-(S.foods[a].lastUsed||0)).slice(0,limit)
    .map(id=>({f:S.foods[id],n:cnt[id],last:last[id]}))}
function freqRow(x,m,k){const f=x.f,u=unitOf(f),L=x.last,amtTxt=L.pu?`${fmt1(L.pu.cnt)} × ${L.pu.name}`:`${fmt1(L.amt)} ${u}`,kc=(+f.n.kcal||0)*L.amt/100;
  return `<div class="freqrow"><button class="rowbtn" data-a="foodPick" data-f="${esc(f.id)}" data-m="${m}" data-k="${k}"><span class="grow"><b>${f.recipe?'🍲 ':''}${esc(f.name)}</b>${f.brand?` <span class="muted small">${esc(f.brand)}</span>`:''}<br><span class="muted tiny">${x.n}× hier · meist ${esc(amtTxt)} · ${fmtInt(kc)} kcal</span></span></button><button class="qadd" data-a="freqAdd" data-f="${esc(f.id)}" data-m="${m}" data-k="${k}" aria-label="${esc(f.name)}: ${esc(amtTxt)} direkt eintragen">＋</button></div>`}
{const _fr=foodResults;foodResults=function(c,recent,mine,m,k){if(m==='drinks')return _fr(c,recent,mine,m,k);
  const q=norm(c.q||''),fr=mealFreq(m,q?20:8).filter(x=>!q||norm(x.f.name+' '+(x.f.brand||'')).includes(q)).slice(0,8),ids=new Set(fr.map(x=>x.f.id));
  if(!fr.length)return _fr(c,recent,mine,m,k);
  const R=recent.filter(f=>!ids.has(f.id)),M=mine.filter(f=>!ids.has(f.id));let rest=_fr(c,R,M,m,k);
  if(!R.length&&!M.length)rest=rest.replace(/<div class="panel muted small">Noch keine eigenen Lebensmittel[\s\S]*?<\/div>/,'');
  return `<h2>Häufig bei ${esc(MEAL_NAME[m])}</h2><div class="list">${fr.map(x=>freqRow(x,m,k)).join('')}</div>`+rest}}

/* ---------- 3) Rezept-Editor ---------- */
function rcCalc(d){const C=recipeCalc(d),pg=+d.portionG>0?+d.portionG:0;if(pg){C.portion=pg;C.svEff=C.w/pg}else C.svEff=C.sv;return C}
{const _rc=recipeCalc;recipeCalc=function(r){const C=_rc(r);if(+r.portionG>0)C.portion=+r.portionG;return C}}
{const _sr=saveRecipe;saveRecipe=function(d){const f=_sr(d),C=recipeCalc(d);f.recipe.portionG=+d.portionG>0?+d.portionG:null;
  f.portions=[{name:'Portion',amt:Math.round(C.portion)},...(Math.abs(C.w-C.portion)>1?[{name:'Ganzes Rezept',amt:Math.round(C.w)}]:[])];save();return f}}
{const _o=A.recipeOpen;A.recipeOpen=function(el){_o(el);const f=S.foods[el.dataset.f],c=cur();if(f&&f.recipe&&c&&c.v==='recipeEdit')c.draft.portionG=f.recipe.portionG||null}}
const kp=(v,l)=>`<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
function rcNutHtml(d){const C=rcCalc(d);if(!d.items.length)return '';const p=C.portion,f=p/(C.w||1);
  const per=k=>C.tot[k]*f;
  return `<div class="panel"><b>Pro 100 g</b><div class="kpis">${kp(fmtInt(C.per100.kcal),'kcal')}${kp(fmt1(C.per100.protein),'g Eiweiß')}${kp(fmt1(C.per100.carbs),'g KH')}${kp(fmt1(C.per100.fat),'g Fett')}</div></div>
    <div class="panel"><b>Pro Portion (${fmtInt(p)} g)</b><div class="kpis">${kp(fmtInt(per('kcal')),'kcal')}${kp(fmt1(per('protein')),'g Eiweiß')}${kp(fmt1(per('carbs')),'g KH')}${kp(fmt1(per('fat')),'g Fett')}</div>
      <span class="muted tiny">Ganzes Rezept: ${fmtInt(C.w)} g · ${fmtInt(C.tot.kcal)} kcal · ${fmt1(C.tot.protein)} g Eiweiß${+d.portionG>0?` · ergibt ca. ${fmt1(C.svEff)} Portionen`:''}</span></div>`}
const rcRowK=x=>`${fmtInt((+x.n.kcal||0)*(+x.amt||0)/100)} kcal · ${fmt1((+x.n.protein||0)*(+x.amt||0)/100)} g E`;
VIEWS.recipeEdit=function(c){const d=c.draft,C=rcCalc(d),q=norm(c.q||'');
  const pool=Object.values(S.foods).filter(f=>f.id!=='water'&&!isRecipe(f)&&(!q||norm(f.name+' '+(f.brand||'')).includes(q))).sort((a,b)=>{if(q){const pa=foodRank(a,q),pb=foodRank(b,q);if(pa!==pb)return pb-pa}return (b.uses||0)-(a.uses||0)||a.name.localeCompare(b.name)}).slice(0,25);
  const byG=+d.portionG>0||c.pmode==='g';
  const html=`${c.fromMeal?`<div class="banner small">Aus ${esc(c.fromMeal)} übernommen. Prüf Name und Mengen, leg die Portion fest und speichere.</div>`:''}
    <div class="panel"><label class="field">Name<input type="text" value="${esc(d.name)}" data-in="rcName" placeholder="z. B. Overnight Oats, Chili con Carne"></label></div>
    <h2>Zutaten</h2><div class="panel">${d.items.length?`<div class="list flat">${d.items.map((x,i)=>`<div class="rcrow" data-i="${i}"><span class="grow"><b>${esc(x.name)}</b><span class="muted tiny rck">${rcRowK(x)}</span></span><input type="text" inputmode="decimal" value="${fmtRaw(x.amt)}" data-in="rcAmt" data-i="${i}" aria-label="Menge ${esc(x.name)}"><span class="muted small">g</span><button class="xbtn" data-a="rcRm" data-i="${i}" aria-label="${esc(x.name)} entfernen">×</button></div>`).join('')}</div>`:'<span class="small muted">Noch keine Zutaten.</span>'}
      ${c.pick?`<div class="rcpick"><input type="search" value="${esc(c.q||'')}" placeholder="In deinen Lebensmitteln suchen" data-in="rcQ" aria-label="Zutat suchen"><div class="list flat">${pool.map(f=>`<button class="rowbtn" data-a="rcAdd" data-f="${esc(f.id)}"><span class="grow">${esc(f.name)}${f.brand?` <span class="muted small">${esc(f.brand)}</span>`:''}<br><span class="muted tiny">${fmtInt(f.n.kcal)} kcal / 100 ${unitOf(f)}</span></span><span class="link">+</span></button>`).join('')||'<div class="muted small">Nichts gefunden. Neue Lebensmittel legst du per Barcode oder unter „Meine Lebensmittel“ an.</div>'}</div><button class="btn sm" data-a="rcPick">Fertig</button></div>`
        :'<button class="btn" data-a="rcPick">+ Zutat hinzufügen</button>'}</div>
    <h2>Gewicht &amp; Portion</h2><div class="panel">
      <label class="field">Gewicht fertig gekocht in g <span class="muted small">(optional)</span><input type="text" inputmode="decimal" value="${fmtRaw(d.cooked)}" placeholder="${fmtInt(C.raw)} g (Summe der Zutaten)" data-in="rcCooked"></label>
      <span class="muted tiny">Reis, Nudeln und Fleisch ändern beim Kochen ihr Gewicht. Wiegst du das fertige Gericht, stimmen 100 g und Portion genauer.</span>
      <div class="field"><span>Portion festlegen</span><div class="seg"><button class="${byG?'':'on'}" data-a="rcPMode" data-v="n">Anzahl Portionen</button><button class="${byG?'on':''}" data-a="rcPMode" data-v="g">Portion in Gramm</button></div></div>
      ${byG?`<label class="field">Eine Portion wiegt (g)<input type="text" inputmode="decimal" value="${fmtRaw(d.portionG)}" placeholder="z. B. 350" data-in="rcPortion"></label>`
        :`<div class="rowflex" style="align-items:center"><span>Ergibt Portionen</span><div class="stepper"><button data-a="rcSv" data-d="-1" aria-label="weniger">−</button><b>${C.sv}</b><button data-a="rcSv" data-d="1" aria-label="mehr">+</button></div></div>`}</div>
    <div id="rcnut">${rcNutHtml(d)}</div>
    <div class="rowflex"><button class="btn" data-a="back">Abbrechen</button><button class="btn primary" data-a="rcSave">${d.id?'Speichern':'Rezept speichern'}</button></div>
    ${d.id?(c.confirmDel?`<div class="panel"><span>Rezept löschen? Einträge im Tagebuch bleiben erhalten.</span><div class="rowflex"><button class="btn" data-a="rcDelNo">Abbrechen</button><button class="btn danger" data-a="rcDelYes">Löschen</button></div></div>`:'<button class="btn danger" data-a="rcDel">Rezept löschen</button>'):''}`;
  return{title:d.id?d.name||'Rezept':'Neues Rezept',sub:'Rezept',html}};
function rcLive(){const c=cur();if(!c||c.v!=='recipeEdit')return;const d=c.draft,b=$('#rcnut');if(b)b.innerHTML=rcNutHtml(d);
  document.querySelectorAll('.rcrow[data-i]').forEach(r=>{const x=d.items[Number(r.dataset.i)],s=r.querySelector('.rck');if(x&&s)s.textContent=rcRowK(x)})}
{const _a=INPUTS.rcAmt,_c=INPUTS.rcCooked;INPUTS.rcAmt=function(el){_a(el);rcLive()};INPUTS.rcCooked=function(el){_c(el);rcLive()}}
INPUTS.rcPortion=function(el){const v=parseNum(el.value);cur().draft.portionG=v>0?v:null;rcLive()};
A.rcPMode=function(el){const c=cur();c.pmode=el.dataset.v;if(c.pmode==='n')c.draft.portionG=null;else if(!c.draft.portionG){const C=recipeCalc(c.draft);c.draft.portionG=Math.round(C.w/C.sv)||null}render()};

/* ---------- 2) Rezept aus Mahlzeit: Editor vorausgefüllt ---------- */
A.recipeFromMeal=function(el){const k=el.dataset.k,m=el.dataset.m,es=mealEntries(k,m);if(!es.length)return;
  const d={name:'',servings:1,cooked:null,portionG:null,meal:m,items:es.map(e=>({fid:e.fid,name:e.snap.name,amt:e.amt,n:{...e.snap.n}}))};
  push({v:'recipeEdit',draft:d,fromMeal:`${MEAL_NAME[m]} (${fmtDay(k)})`})};

/* ---------- 1b) Ein-Tipp-Eintrag aus „Häufig“ ---------- */
A.freqAdd=function(el){const f=S.foods[el.dataset.f],m=el.dataset.m,k=el.dataset.k||todayKey();if(!f)return;const x=mealFreq(m,50).find(y=>y.f.id===f.id);if(!x)return;
  const L=x.last,P=L.pu&&(f.portions||[]).find(p=>p.name===L.pu.name),pu=P?{name:P.name,cnt:L.pu.cnt,amt:P.amt}:null,amt=pu?P.amt*pu.cnt:L.amt;
  addEntry(k,f,amt,m,pu);render();toast(`${f.name} eingetragen · ${fmtInt((+f.n.kcal||0)*amt/100)} kcal`)};

/* ---------- 4) Rezept eintragen: Zutaten für diesen Eintrag anpassen ---------- */
function rcAdjCalc(f,items){const C=recipeCalc(f.recipe),raw=items.reduce((a,x)=>a+(+x.amt||0),0),conv=C.raw?C.w/C.raw:1,amt=raw*conv,tot={};
  NUT_KEYS.forEach(([k])=>tot[k]=items.reduce((a,x)=>a+(+x.n[k]||0)*(+x.amt||0)/100,0));
  const per100={};NUT_KEYS.forEach(([k])=>per100[k]=amt?Math.round(tot[k]/amt*1000)/10:0);return{amt,tot,per100,conv}}
function rcAdjHtml(c,f){const R=rcAdjCalc(f,c.rcAdj);
  return `<div class="panel" id="rcadj"><div class="rowflex"><b>Zutaten für diesen Eintrag</b><button class="link small" data-a="rcAdjOff">Zurücksetzen</button></div>
    <div class="list flat">${c.rcAdj.map((x,i)=>`<div class="rcrow" data-j="${i}"><span class="grow"><b>${esc(x.name)}</b><span class="muted tiny rck">${rcRowK(x)}</span></span><input type="text" inputmode="decimal" value="${fmtRaw(x.amt)}" data-in="rcAdjAmt" data-i="${i}" aria-label="Menge ${esc(x.name)}"><span class="muted small">g</span><span></span></div>`).join('')}</div>
    <span class="muted tiny" id="rcadjsum">${rcAdjSum(R)}</span></div>`}
const rcAdjSum=R=>`Dein Teller: ${fmtInt(R.amt)} g${Math.abs(R.conv-1)>0.01?' (fertig gekocht)':''} · ${fmtInt(R.tot.kcal)} kcal. Das Rezept selbst bleibt unverändert.`;
{const _fa=VIEWS.foodAmount;VIEWS.foodAmount=function(c){const r=_fa(c),f=foodById(c.fid);if(!f||!isRecipe(f)||c.eid||!f.recipe.items||!f.recipe.items.length)return r;
  const T=document.createElement('div');T.innerHTML=r.html;const nut=T.querySelector('#amtnut');if(!nut)return r;
  if(!c.rcAdj){nut.insertAdjacentHTML('beforebegin','<button class="btn wide" data-a="rcAdjOn">✎ Zutaten für diesen Eintrag anpassen</button>');r.html=T.innerHTML;return r}
  const R=rcAdjCalc(f,c.rcAdj),n=Object.fromEntries(NUT_KEYS.map(([x])=>[x,R.tot[x]]));
  nut.innerHTML=amtNutHtml(n,R.amt,'g');nut.insertAdjacentHTML('beforebegin',rcAdjHtml(c,f));
  T.querySelectorAll('.unitsel,label[for="amtIn"]').forEach(x=>{(x.closest('.field')||x).hidden=true});
  T.querySelectorAll('.chips').forEach(x=>{if(x.querySelector('[data-a="amtSet"]'))x.hidden=true});
  T.querySelectorAll('span.muted.small').forEach(x=>{if(/^= /.test(x.textContent))x.hidden=true});
  const sb=T.querySelector('[data-a="amtSave"]');if(sb)sb.textContent=`Hinzufügen · ${fmtInt(R.tot.kcal)} kcal`;
  r.html=T.innerHTML;return r}}
A.rcAdjOn=function(){const c=cur(),f=foodById(c.fid);if(!f||!isRecipe(f))return;const C=recipeCalc(f.recipe),a=amtNum(c.amt)||C.portion,fac=C.w?a/C.w:1;
  c.rcAdj=f.recipe.items.map(x=>({fid:x.fid,name:x.name,amt:Math.round((+x.amt||0)*fac),n:{...x.n}}));c.rcBase=c.rcAdj.map(x=>x.amt);render()};
A.rcAdjOff=function(){const c=cur();c.rcAdj=null;c.rcBase=null;render()};
INPUTS.rcAdjAmt=function(el){const c=cur(),f=foodById(c.fid);if(!c.rcAdj||!f)return;const x=c.rcAdj[Number(el.dataset.i)];x.amt=parseNum(el.value)||0;
  const R=rcAdjCalc(f,c.rcAdj),n=Object.fromEntries(NUT_KEYS.map(([k])=>[k,R.tot[k]]));const b=$('#amtnut');if(b)b.innerHTML=amtNutHtml(n,R.amt,'g');
  const row=document.querySelector(`.rcrow[data-j="${el.dataset.i}"] .rck`);if(row)row.textContent=rcRowK(x);const s=$('#rcadjsum');if(s)s.textContent=rcAdjSum(R);
  const sb=document.querySelector('[data-a="amtSave"]');if(sb)sb.textContent=`Hinzufügen · ${fmtInt(R.tot.kcal)} kcal`};
{const _s=A.amtSave;A.amtSave=function(){const c=cur(),f=foodById(c.fid);if(!c.rcAdj||!f||!isRecipe(f)||c.eid)return _s();
  const R=rcAdjCalc(f,c.rcAdj);if(!(R.amt>0)){toast('Bitte Mengen eingeben');return}
  const changed=c.rcAdj.some((x,i)=>Math.abs(x.amt-((c.rcBase||[])[i]??x.amt))>=1);
  const e=addEntry(c.k,{...f,n:R.per100},R.amt,c.meal,null);e.rcItems=c.rcAdj.map(x=>({name:x.name,amt:x.amt}));if(changed)e.snap.name=f.name+' (angepasst)';save();
  const st=stacks[tab];while(st.length>1&&['foodAmount','foodAdd','foodEdit'].includes(st[st.length-1].v))st.pop();
  const root=st[st.length-1];if(root.v==='track')root.k=c.k;render();toast(`${MEAL_NAME[c.meal]}: eingetragen`)}}

// Einmalige Reparatur: Einträge, bei denen die Menge durch den Tausender-Fehler ×1000 gespeichert wurde
// (Portion mit Kommastelle, z. B. 2 × 93,333 g → 186.666 g). Erkennbar daran, dass Menge ÷ 1000 genau Portion × Anzahl ist.
(function(){let fixed=0;const days=new Set();
  Object.entries(S.foodLog||{}).forEach(([k,L])=>(L||[]).forEach(e=>{const pu=e.pu;if(!pu||!(e.amt>2000))return;const want=(+pu.amt||0)*(+pu.cnt||1);
    if(want>0&&Math.abs(e.amt/1000-want)<0.5){e.amt=Math.round(want*10)/10;fixed++;days.add(k)}}));
  Object.values(S.foods||{}).forEach(f=>{if(f.last>5000&&(f.portions||[]).some(p=>Math.abs(f.last/1000-p.amt*Math.round(f.last/1000/p.amt))<0.5))f.last=Math.round(f.last/100)/10});
  if(fixed){days.forEach(k=>{try{syncFoodDay(k)}catch(e){}});save();setTimeout(()=>toast(`${fixed} Eintrag${fixed===1?'':'e'} mit falscher Menge repariert`),800)}})();
