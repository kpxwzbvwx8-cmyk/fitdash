"use strict";
/* ==========================================================================
   Extras: Mahlzeit wie gestern, gespeicherte Mahlzeiten, "Was passt noch?"
   ========================================================================== */
const mealEntries=(k,m)=>((S.foodLog||{})[k]||[]).filter(e=>e.meal===m&&e.fid!=='water');
const mealKcal=es=>es.reduce((a,e)=>a+entryNut(e).kcal,0);
function copyEntries(k,m,src){const L=(S.foodLog[k]=S.foodLog[k]||[]);src.forEach(e=>{L.push({...e,id:uid(),meal:m,t:fromMin(nowMin()),snap:{...e.snap,n:{...e.snap.n}}});const f=S.foods[e.fid];if(f){f.uses=(f.uses||0)+1;f.lastUsed=Date.now()}});syncFoodDay(k);save()}

/* ---------- Rezepte: werden als eigenes Lebensmittel gespeichert (Nährwerte pro 100 g + Einheit "Portion"),
   dadurch funktionieren Suche, Menge, Portionen und Verlauf wie bei jedem anderen Lebensmittel. ---------- */
const isRecipe=f=>!!(f&&f.recipe);
const recipes=()=>Object.values(S.foods||{}).filter(isRecipe).sort((a,b)=>(b.lastUsed||0)-(a.lastUsed||0)||a.name.localeCompare(b.name));
function recipeCalc(r){const items=r.items||[],raw=items.reduce((a,x)=>a+(+x.amt||0),0),tot={};NUT_KEYS.forEach(([k])=>tot[k]=items.reduce((a,x)=>a+(+x.n[k]||0)*(+x.amt||0)/100,0));
  const w=+r.cooked>0?+r.cooked:raw,sv=Math.max(1,+r.servings||1),per100={};NUT_KEYS.forEach(([k])=>per100[k]=w?Math.round(tot[k]/w*1000)/10:0);
  return{raw,w,sv,tot,per100,portion:w/sv}}
function saveRecipe(d){const C=recipeCalc(d),id=d.id||('rc_'+uid()),old=S.foods[id]||{};
  S.foods[id]={...old,id,name:d.name.trim()||'Rezept',unit:'g',n:C.per100,portions:[{name:'Portion',amt:Math.round(C.portion)}],lastPu:old.lastPu||'Portion',
    recipe:{items:d.items.map(x=>({fid:x.fid,name:x.name,amt:+x.amt||0,n:{...x.n}})),servings:C.sv,cooked:+d.cooked>0?+d.cooked:null,meal:d.meal||null}};save();return S.foods[id]}
function recipeFromMeal(k,m,name){const es=mealEntries(k,m);return saveRecipe({name,servings:1,meal:m,items:es.map(e=>({fid:e.fid,name:e.snap.name,amt:e.amt,n:e.snap.n}))})}
// alte "gespeicherte Mahlzeiten" in Rezepte überführen
if(S.combos&&S.combos.length){S.combos.forEach(x=>saveRecipe({name:x.name,servings:1,meal:x.meal,items:x.items.map(e=>({fid:e.fid,name:e.snap.name,amt:e.amt,n:e.snap.n}))}));delete S.combos;save()}

// Unter einer Mahlzeit: "Wie gestern", passende Rezepte, "Als Rezept speichern"
function mealExtras(k,m){const es=mealEntries(k,m);
  if(!es.length){const y=ymd(addDays(parseYmd(k),-1)),ys=mealEntries(y,m),rs=recipes().filter(r=>r.recipe.meal===m).slice(0,2);
    return (ys.length||rs.length)?`<div class="mxtra">${ys.length?`<button data-a="mealCopy" data-k="${k}" data-m="${m}" data-src="${y}">↺ Wie gestern · ${fmtInt(mealKcal(ys))} kcal</button>`:''}${rs.map(r=>`<button data-a="recipeQuick" data-f="${r.id}" data-k="${k}" data-m="${m}">🍲 ${esc(r.name)} · ${fmtInt(r.n.kcal*r.portions[0].amt/100)} kcal</button>`).join('')}</div>`:''}
  return es.length>=2?`<div class="mxtra"><button class="ghost" data-a="recipeFromMeal" data-k="${k}" data-m="${m}">🍲 Als Rezept speichern</button></div>`:''}

// "Was passt noch?": eigene Lebensmittel mit viel Protein pro kcal, die in die restlichen Kalorien passen
function fitSuggest(k){if(k!==todayKey())return '';const T=dayFood(k),tg=effNutrition(),kMax=tg.kcal&&(tg.kcal.max??tg.kcal.min),pT=tg.protein&&tg.protein.min;if(!kMax||!pT)return '';
  const kl=kMax-T.kcal,pl=pT-(T.protein||0);if(kl<120||pl<10)return '';
  const cand=Object.values(S.foods).filter(f=>f.id!=='water'&&!f.water&&(f.uses||0)>0&&+f.n.kcal>0&&+f.n.protein>0).map(f=>{const P=(f.portions||[]).find(x=>x.name===f.lastPu),amt=P?P.amt:(f.last||100),kc=f.n.kcal*amt/100,pr=f.n.protein*amt/100;return{f,amt,kc,pr,pu:P,dens:pr/Math.max(kc,1)}})
    .filter(x=>x.kc<=kl&&x.pr>=8).sort((a,b)=>b.dens-a.dens).slice(0,3);
  if(!cand.length)return '';
  return `<div class="fitsug"><span class="tiny muted">Passt noch rein (${fmtInt(kl)} kcal frei, ${fmtInt(pl)} g Protein offen):</span><div class="chips">${cand.map(x=>`<button data-a="fitPick" data-f="${esc(x.f.id)}" data-amt="${x.amt}" data-k="${k}">${esc(x.f.name)} · ${x.pu?esc(x.pu.name):fmtInt(x.amt)+' '+unitOf(x.f)} · ${fmtInt(x.pr)} g E · ${fmtInt(x.kc)} kcal</button>`).join('')}</div></div>`}

Object.assign(VIEWS,{
recipes(){const rs=recipes();
  const html=`<button class="btn primary" data-a="recipeNew">+ Neues Rezept</button>
    ${rs.length?`<div class="list">${rs.map(r=>{const P=r.portions[0];return `<button class="rowbtn" data-a="recipeOpen" data-f="${r.id}"><span class="grow"><b>🍲 ${esc(r.name)}</b><span class="muted small">${r.recipe.items.length} Zutaten · ${r.recipe.servings} Portion${r.recipe.servings>1?'en':''} à ${fmtInt(P.amt)} g · ${fmtInt(r.n.kcal*P.amt/100)} kcal · ${fmt1(r.n.protein*P.amt/100)} g E</span></span><span class="chev">›</span></button>`}).join('')}</div>`
      :'<div class="panel small muted">Noch keine Rezepte. Leg Gerichte an, die du öfter isst. Beim Eintragen tippst du dann nur noch „1 Portion“. Du kannst auch eine fertig eingetragene Mahlzeit mit „Als Rezept speichern“ übernehmen.</div>'}`;
  return{title:'Meine Rezepte',sub:`${rs.length} gespeichert`,html}},
recipeEdit(c){const d=c.draft,C=recipeCalc(d),q=norm(c.q||'');
  const pool=Object.values(S.foods).filter(f=>f.id!=='water'&&!isRecipe(f)&&(!q||norm(f.name+' '+(f.brand||'')).includes(q))).sort((a,b)=>(b.uses||0)-(a.uses||0)||a.name.localeCompare(b.name)).slice(0,25);
  const per=k=>C.sv?C.tot[k]/C.sv:0;
  const html=`<div class="panel"><label class="field">Name<input type="text" value="${esc(d.name)}" data-in="rcName" placeholder="z. B. Overnight Oats, Chili con Carne"></label></div>
    <h2>Zutaten</h2><div class="panel">${d.items.length?`<div class="list flat">${d.items.map((x,i)=>`<div class="rcrow"><span class="grow"><b>${esc(x.name)}</b><span class="muted tiny">${fmtInt((+x.n.kcal||0)*(+x.amt||0)/100)} kcal · ${fmt1((+x.n.protein||0)*(+x.amt||0)/100)} g E</span></span><input type="text" inputmode="decimal" value="${fmtRaw(x.amt)}" data-in="rcAmt" data-i="${i}" aria-label="Menge ${esc(x.name)}"><span class="muted small">g</span><button class="xbtn" data-a="rcRm" data-i="${i}" aria-label="${esc(x.name)} entfernen">×</button></div>`).join('')}</div>`:'<span class="small muted">Noch keine Zutaten.</span>'}
      ${c.pick?`<div class="rcpick"><input type="search" value="${esc(c.q||'')}" placeholder="In deinen Lebensmitteln suchen" data-in="rcQ" aria-label="Zutat suchen"><div class="list flat">${pool.map(f=>`<button class="rowbtn" data-a="rcAdd" data-f="${esc(f.id)}"><span class="grow">${esc(f.name)}${f.brand?` <span class="muted small">${esc(f.brand)}</span>`:''}<br><span class="muted tiny">${fmtInt(f.n.kcal)} kcal / 100 ${unitOf(f)}</span></span><span class="link">+</span></button>`).join('')||'<div class="muted small">Nichts gefunden. Neue Lebensmittel legst du per Barcode oder unter „Meine Lebensmittel“ an.</div>'}</div><button class="btn sm" data-a="rcPick">Fertig</button></div>`
        :'<button class="btn" data-a="rcPick">+ Zutat hinzufügen</button>'}</div>
    <h2>Portionen</h2><div class="panel"><div class="rowflex" style="align-items:center"><span>Ergibt Portionen</span><div class="stepper"><button data-a="rcSv" data-d="-1" aria-label="weniger">−</button><b>${C.sv}</b><button data-a="rcSv" data-d="1" aria-label="mehr">+</button></div></div>
      <label class="field">Gewicht fertig gekocht in g <span class="muted small">(optional)</span><input type="text" inputmode="decimal" value="${fmtRaw(d.cooked)}" placeholder="${fmtInt(C.raw)} g (Summe der Zutaten)" data-in="rcCooked"></label>
      <span class="muted tiny">Reis, Nudeln und Fleisch ändern beim Kochen ihr Gewicht. Wiegst du das fertige Gericht, stimmen die Portionen genauer.</span></div>
    ${d.items.length?`<div class="panel"><b>Pro Portion (${fmtInt(C.portion)} g)</b><div class="kpis"><div class="kpi"><b>${fmtInt(per('kcal'))}</b><span>kcal</span></div><div class="kpi"><b>${fmt1(per('protein'))}</b><span>g Eiweiß</span></div><div class="kpi"><b>${fmt1(per('carbs'))}</b><span>g KH</span></div><div class="kpi"><b>${fmt1(per('fat'))}</b><span>g Fett</span></div></div>
      <span class="muted tiny">Gesamt ${fmtInt(C.tot.kcal)} kcal · pro 100 g ${fmtInt(C.per100.kcal)} kcal</span></div>`:''}
    <div class="rowflex"><button class="btn" data-a="back">Abbrechen</button><button class="btn primary" data-a="rcSave">${d.id?'Speichern':'Rezept speichern'}</button></div>
    ${d.id?(c.confirmDel?`<div class="panel"><span>Rezept löschen? Einträge im Tagebuch bleiben erhalten.</span><div class="rowflex"><button class="btn" data-a="rcDelNo">Abbrechen</button><button class="btn danger" data-a="rcDelYes">Löschen</button></div></div>`:'<button class="btn danger" data-a="rcDel">Rezept löschen</button>'):''}`;
  return{title:d.id?d.name||'Rezept':'Neues Rezept',sub:'Rezept',html}}
});
const rcDraft=f=>f?{id:f.id,name:f.name,servings:f.recipe.servings,cooked:f.recipe.cooked,meal:f.recipe.meal,items:f.recipe.items.map(x=>({...x,n:{...x.n}}))}:{name:'',servings:1,cooked:null,items:[]};
Object.assign(A,{
  mealCopy(el){const k=el.dataset.k,m=el.dataset.m,src=mealEntries(el.dataset.src,m);if(!src.length)return;copyEntries(k,m,src);render();toast(`${MEAL_NAME[m]} wie gestern eingetragen`)},
  recipeFromMeal(el){const k=el.dataset.k,m=el.dataset.m;const nm=prompt('Name für dieses Rezept',`${MEAL_NAME[m]} Standard`);if(!nm||!nm.trim())return;const f=recipeFromMeal(k,m,nm);render();toast(`Rezept „${f.name}“ gespeichert`)},
  recipeQuick(el){const f=S.foods[el.dataset.f];if(!f)return;const P=f.portions[0];addEntry(el.dataset.k||todayKey(),f,P.amt,el.dataset.m,{name:P.name,cnt:1,amt:P.amt});render();toast(`1 Portion ${f.name} eingetragen`)},
  recipeNew(){push({v:'recipeEdit',draft:rcDraft(null),pick:true})},
  recipeOpen(el){const f=S.foods[el.dataset.f];if(f)push({v:'recipeEdit',draft:rcDraft(f)})},
  rcPick(){const c=cur();c.pick=!c.pick;c.q='';render()},
  rcAdd(el){const c=cur(),f=S.foods[el.dataset.f];if(!f)return;const P=(f.portions||[]).find(x=>x.name===f.lastPu);c.draft.items.push({fid:f.id,name:f.name+(f.brand?` (${f.brand})`:''),amt:Math.round(P?P.amt:(f.last||100)),n:{...f.n}});render();toast(`${f.name} hinzugefügt`)},
  rcRm(el){cur().draft.items.splice(Number(el.dataset.i),1);render()},
  rcSv(el){const d=cur().draft;d.servings=Math.max(1,Math.min(30,(+d.servings||1)+Number(el.dataset.d)));render()},
  rcSave(){const d=cur().draft;if(!d.name.trim()){toast('Bitte einen Namen eingeben');return}if(!d.items.length){toast('Mindestens eine Zutat hinzufügen');return}const f=saveRecipe(d);back();toast(`Rezept „${f.name}“ gespeichert`)},
  rcDel(){cur().confirmDel=true;render()},rcDelNo(){cur().confirmDel=false;render()},
  rcDelYes(){const d=cur().draft;delete S.foods[d.id];save();back();toast('Rezept gelöscht')},
  fitPick(el){push({v:'foodAmount',fid:el.dataset.f,k:el.dataset.k,meal:mealNow(),amt:Number(el.dataset.amt)})},
  amtUnitQuick(el){const c=cur();c.newUnit={name:el.dataset.v,amt:''};render();setTimeout(()=>{const i=$('#nuA');if(i)i.focus()},60)}
});
Object.assign(INPUTS,{
  rcName(el){cur().draft.name=el.value},
  rcAmt(el){cur().draft.items[Number(el.dataset.i)].amt=parseNum(el.value)||0},
  rcCooked(el){const v=parseNum(el.value);cur().draft.cooked=v>0?v:null},
  rcQ(el){const c=cur();c.q=el.value;clearTimeout(c._t);c._t=setTimeout(()=>{render();const i=document.querySelector('[data-in="rcQ"]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}
});
// Rezepte im Hinzufügen-Dialog oben; in Ergebnislisten markieren
{const _fa=VIEWS.foodAdd;VIEWS.foodAdd=function(c){const r=_fa(c),rs=recipes(),k=c.k||todayKey(),m=c.meal||mealNow();if(c.q)return r;
  const blk=`<div class="sect"><h2>Rezepte</h2><button class="link small" data-a="push" data-v="recipes">${rs.length?'Alle':'+ Rezept anlegen'}</button></div>${rs.length?`<div class="list">${rs.slice(0,5).map(f=>{const P=f.portions[0];return `<div><button class="grow rowlink" data-a="foodPick" data-f="${f.id}" data-m="${m}" data-k="${k}"><b>🍲 ${esc(f.name)}</b><br><span class="muted small">1 Portion ${fmtInt(P.amt)} g · ${fmtInt(f.n.kcal*P.amt/100)} kcal · ${fmt1(f.n.protein*P.amt/100)} g E</span></button><button class="btn sm primary" data-a="recipeQuick" data-f="${f.id}" data-k="${k}" data-m="${m}" aria-label="1 Portion ${esc(f.name)} eintragen">+1</button></div>`}).join('')}</div>`:''}`;
  r.html=blk+r.html;return r}}
// Menge: fehlt eine Portionsgröße, gleich passende Einheiten anbieten
{const _am=VIEWS.foodAmount;VIEWS.foodAmount=function(c){const r=_am(c),f=foodById(c.fid);
  if(f&&f.id!=='water'&&!(f.portions||[]).length&&!c.newUnit&&S.foods[f.id])r.html=r.html.replace('<label class="field" for="amtIn">',`<div class="unithint"><span class="small">Keine Portionsgröße hinterlegt. Einmal anlegen, dann tippst du nur noch „1 Scheibe“:</span><div class="chips">${['Scheibe','Stück','Portion','Becher','Packung'].map(x=>`<button data-a="amtUnitQuick" data-v="${x}">+ ${x}</button>`).join('')}</div></div><label class="field" for="amtIn">`);
  return r}}
{const _fe=A.foodEditOpen;A.foodEditOpen=function(el){const f=S.foods[el.dataset.f];if(isRecipe(f)){push({v:'recipeEdit',draft:rcDraft(f)});return}_fe(el)}}
