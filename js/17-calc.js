"use strict";
/* ==========================================================================
   Mahlzeit-Rechner: Lebensmittel auswählen, FitDash rechnet die Mengen so aus,
   dass Protein möglichst gedeckt ist und die Kalorien-Grenze nicht überschritten wird.
   ========================================================================== */
function calcState(){if(!S.calc)S.calc={items:[],kMode:'rest',cap:'',pMode:'rest',pMan:'',meal:'dinner'};return S.calc}
function calcBudget(){const C=calcState(),k=todayKey(),T=dayFood(k),tg=effNutrition(),kMax=tg.kcal&&(tg.kcal.max??tg.kcal.min);
  const restK=kMax!=null?Math.max(0,Math.round(kMax-T.kcal)):null,capK=parseNum(C.cap);
  const kcal=C.kMode==='cap'&&capK>0?(restK!=null?Math.min(capK,restK):capK):restK;
  const pT=tg.protein&&tg.protein.min,restP=pT?Math.max(0,Math.round(pT-(T.protein||0))):null,h=new Date().getHours(),mealsLeft=h<10?4:h<14?3:h<18?2:1;
  const prot=C.pMode==='man'&&parseNum(C.pMan)>0?parseNum(C.pMan):C.pMode==='meal'&&restP!=null?Math.round(restP/mealsLeft):restP;
  const fMax=tg.fat&&tg.fat.max!=null?Math.max(0,tg.fat.max-(T.fat||0)):null,cMax=tg.carbs&&tg.carbs.max!=null?Math.max(0,tg.carbs.max-(T.carbs||0)):null;
  return{kcal,restK,capK,prot,restP,mealsLeft,fMax,cMax,capOver:C.kMode==='cap'&&capK>0&&restK!=null&&capK>restK}}
// Gieriges Auffüllen in 5-g-Schritten: jeweils der Schritt mit dem größten Nutzen pro kcal
function calcSolve(){const C=calcState(),B=calcBudget(),items=C.items.map(x=>{const f=foodById(x.fid);return f?{x,f,n:f.n,min:parseNum(x.min)||0,max:parseNum(x.max)||Math.max(300,((f.portions||[])[0]||{}).amt*3||0),lock:parseNum(x.lock)}:null}).filter(Boolean);
  if(!items.length||!B.kcal)return{items:[],tot:{kcal:0,protein:0,carbs:0,fat:0},B};
  const a=items.map(i=>i.lock>0?i.lock:i.min),tot=()=>{const t={kcal:0,protein:0,carbs:0,fat:0};items.forEach((i,j)=>Object.keys(t).forEach(k=>t[k]+=(+i.n[k]||0)*a[j]/100));return t};
  const P=B.prot||0,score=t=>{let s=Math.min(t.protein,P)*4*3+Math.min(t.kcal,B.kcal);if(P&&t.protein>P*1.3)s-=(t.protein-P*1.3)*4*1.5;if(B.fMax!=null&&t.fat>B.fMax)s-=(t.fat-B.fMax)*9*3;if(B.cMax!=null&&t.carbs>B.cMax)s-=(t.carbs-B.cMax)*4*2;return s};
  for(let it=0;it<2000;it++){const t0=tot(),s0=score(t0);let best=null;
    items.forEach((i,j)=>{if(i.lock>0||a[j]+5>i.max)return;a[j]+=5;const t=tot();a[j]-=5;if(t.kcal>B.kcal+0.5)return;const dk=Math.max(0.5,t.kcal-t0.kcal),g=(score(t)-s0)/dk;if(!best||g>best.g)best={j,g}});
    if(!best||best.g<=0.05)break;a[best.j]+=5}
  const t=tot();return{items:items.map((i,j)=>({...i,amt:a[j],kc:(+i.n.kcal||0)*a[j]/100,pr:(+i.n.protein||0)*a[j]/100})),tot:t,B}}
Object.assign(VIEWS,{
calcView(c){const C=calcState(),R=calcSolve(),B=R.B,q=norm(c.q||'');
  const pool=c.pick?Object.values(S.foods).filter(f=>f.id!=='water'&&!C.items.some(x=>x.fid===f.id)&&(!q||norm(f.name+' '+(f.brand||'')).includes(q))).sort((a,b)=>(b.lastUsed||0)-(a.lastUsed||0)||(b.uses||0)-(a.uses||0)).slice(0,25):[];
  const seg=(f,opts,cur)=>`<div class="seg segsm">${opts.map(([k,t])=>`<button class="${cur===k?'on':''}" data-a="calcSet" data-f="${f}" data-v="${k}">${t}</button>`).join('')}</div>`;
  const pct=(v,t)=>t?Math.min(100,Math.round(v/t*100)):0;
  const html=`<div class="panel"><b>Kalorien</b>${seg('kMode',[['rest','Rest vom Tag'],['cap','Eigene Obergrenze']],C.kMode)}
      ${C.kMode==='cap'?`<label class="field">Höchstens kcal<input type="text" inputmode="numeric" value="${esc(C.cap)}" placeholder="z. B. 700" data-in="calcF" data-f="cap"></label>`:''}
      <span class="small">${B.kcal!=null?`Verfügbar: <b>${fmtInt(B.kcal)} kcal</b>${B.restK!=null?` · Rest heute ${fmtInt(B.restK)} kcal`:''}`:'Kein Kalorienziel hinterlegt. Gib eine Obergrenze ein.'}</span>
      ${B.capOver?'<span class="small st-pending">Deine Obergrenze liegt über dem Rest vom Tag. Es wird mit dem Rest gerechnet.</span>':''}
      <b style="margin-top:6px">Protein</b>${seg('pMode',[['rest','Rest vom Tag'],['meal','Anteil Mahlzeit'],['man','Eigener Wert']],C.pMode)}
      ${C.pMode==='man'?`<label class="field">Mindestens g Protein<input type="text" inputmode="numeric" value="${esc(C.pMan)}" placeholder="z. B. 50" data-in="calcF" data-f="pMan"></label>`:''}
      <span class="small">${B.prot!=null?`Ziel: <b>${fmtInt(B.prot)} g</b>${C.pMode==='meal'?` (Rest ${fmtInt(B.restP)} g ÷ ${B.mealsLeft} Mahlzeiten)`:C.pMode==='rest'?' (noch offen heute)':''}`:'Kein Proteinziel hinterlegt.'}</span></div>
    <h2>Zutaten</h2><div class="panel">${R.items.length?`<div class="list flat">${R.items.map((i,j)=>`<div class="calcrow"><span class="grow"><b>${esc(i.f.name)}</b><span class="muted tiny">${i.lock>0?'feste Menge, Rest wird drumherum gerechnet':!i.amt?'wird weggelassen · ':`${i.min?'mind. '+fmtInt(i.min)+' · ':''}max. ${fmtInt(i.max)} ${unitOf(i.f)}`} · ${fmt1(i.n.protein)} g E / 100</span></span>
        <span class="calcamt${i.lock>0?' locked':''}"><input type="text" inputmode="decimal" value="${fmtInt(i.amt)}" data-in="calcAmt" data-i="${j}" aria-label="Menge ${esc(i.f.name)} in ${unitOf(i.f)}"><span class="muted small">${unitOf(i.f)}</span>${i.lock>0?`<button class="lockbtn" data-a="calcUnlock" data-i="${j}" aria-label="Wieder automatisch rechnen">🔒</button>`:''}</span><button class="btn sm" data-a="calcOpt" data-i="${j}" aria-label="Grenzen für ${esc(i.f.name)}">⋯</button><button class="xbtn" data-a="calcRm" data-i="${j}" aria-label="${esc(i.f.name)} entfernen">×</button>
        ${c.opt===j?`<div class="calcopt"><label class="field">Fest<input type="text" inputmode="decimal" value="${esc(C.items[j].lock||'')}" placeholder="–" data-in="calcI" data-i="${j}" data-f="lock"></label><label class="field">Mind.<input type="text" inputmode="decimal" value="${esc(C.items[j].min||'')}" placeholder="0" data-in="calcI" data-i="${j}" data-f="min"></label><label class="field">Max.<input type="text" inputmode="decimal" value="${esc(C.items[j].max||'')}" placeholder="${fmtInt(i.max)}" data-in="calcI" data-i="${j}" data-f="max"></label><button class="btn sm primary" data-a="calcOpt" data-i="${j}">OK</button></div>`:''}</div>`).join('')}</div>`:'<span class="small muted">Füge hinzu, was du essen möchtest. FitDash rechnet die Mengen aus.</span>'}${R.items.length?'<span class="muted tiny">Menge antippen und ändern: Sie wird festgehalten (🔒), der Rest passt sich an. 🔒 antippen = wieder automatisch.</span>':''}
      ${c.pick?`<div class="rcpick"><input type="search" value="${esc(c.q||'')}" placeholder="In deinen Lebensmitteln suchen" data-in="calcQ" aria-label="Lebensmittel suchen"><div class="list flat">${pool.map(f=>`<button class="rowbtn" data-a="calcAdd" data-f="${esc(f.id)}"><span class="grow">${f.recipe?'🍲 ':''}${esc(f.name)}<br><span class="muted tiny">${fmtInt(f.n.kcal)} kcal · ${fmt1(f.n.protein)} g E / 100 ${unitOf(f)}</span></span><span class="link">+</span></button>`).join('')||'<div class="muted small">Nichts gefunden. Scanne den Barcode oder leg das Lebensmittel neu an.</div>'}</div><button class="btn sm" data-a="calcPick">Fertig</button></div>`
        :`<div class="btnrow"><button class="btn" data-a="calcPick">+ Lebensmittel</button><button class="btn" data-a="calcScan">Barcode scannen</button></div>`}</div>
    ${R.items.length?`<div class="panel calcres"><b>Ergebnis</b>
      <div class="mgrid">${[['Kalorien',R.tot.kcal,B.kcal,'kcal'],['Eiweiß',R.tot.protein,B.prot,'g'],['Kohlenhydrate',R.tot.carbs,B.cMax,'g'],['Fett',R.tot.fat,B.fMax,'g']].map(([t,v,m,u])=>`<div><div class="rowflex small"><span>${t}</span><span class="num">${fmtInt(v)}${m!=null?' / '+fmtInt(m):''} ${u}</span></div>${m?bar(v/m,t==='Eiweiß'?(v>=m*0.95?'good':'k-nutrition'):(v>m*1.01?'bad':'k-nutrition')):''}</div>`).join('')}</div>
      <span class="small">${B.prot&&R.tot.protein<B.prot*0.9?`Mit diesen Lebensmitteln sind nur ${fmtInt(R.tot.protein)} von ${fmtInt(B.prot)} g Protein möglich. Nimm etwas Proteinreiches dazu, z. B. Magerquark, Skyr oder Hähnchen.`:B.prot?'Protein gedeckt, ohne die Kalorien-Grenze zu überschreiten.':''}</span>
      <div class="field"><span>Eintragen als</span><div class="seg mealseg">${MEAL_DEF.filter(([m])=>m!=='drinks').map(([m,t])=>`<button class="${C.meal===m?'on':''}" data-a="calcSet" data-f="meal" data-v="${m}">${t.replace('Mittagessen','Mittag').replace('Abendessen','Abend')}</button>`).join('')}</div></div>
      <button class="btn primary wide" data-a="calcBook">Alles eintragen · ${fmtInt(R.tot.kcal)} kcal</button><button class="btn" data-a="calcRecipe">Als Rezept speichern</button><button class="link small" data-a="calcClear">Liste leeren</button></div>`:''}`;
  return{html}}
});
Object.assign(A,{
  calcSet(el){calcState()[el.dataset.f]=el.dataset.v;save();render()},
  calcPick(){const c=cur();c.pick=!c.pick;c.q='';render()},
  calcAdd(el){const C=calcState();if(!C.items.some(x=>x.fid===el.dataset.f))C.items.push({fid:el.dataset.f});save();render()},
  calcRm(el){calcState().items.splice(Number(el.dataset.i),1);cur().opt=null;save();render()},
  calcOpt(el){const c=cur(),j=Number(el.dataset.i);c.opt=c.opt===j?null:j;save();render()},
  calcScan(){scanStart({calc:true})},
  calcUnlock(el){calcState().items[Number(el.dataset.i)].lock='';save();render()},
  calcClear(){calcState().items=[];save();render()},
  calcBook(){const C=calcState(),R=calcSolve(),k=todayKey();let n=0;R.items.forEach(i=>{if(i.amt>0){addEntry(k,i.f,i.amt,C.meal);n++}});if(!n){toast('Nichts einzutragen');return}C.items=[];save();goArea('track','today');toast(`${n} Lebensmittel als ${MEAL_NAME[C.meal]} eingetragen`)},
  calcRecipe(){const R=calcSolve(),its=R.items.filter(i=>i.amt>0);if(!its.length)return;const nm=prompt('Name für dieses Rezept','Mein Gericht');if(!nm||!nm.trim())return;
    const f=saveRecipe({name:nm,servings:1,meal:calcState().meal,items:its.map(i=>({fid:i.f.id,name:i.f.name,amt:i.amt,n:i.n}))});toast(`Rezept „${f.name}“ gespeichert`)}
});
Object.assign(INPUTS,{
  calcF(el){calcState()[el.dataset.f]=el.value;save();clearTimeout(window._cT);window._cT=setTimeout(()=>{render();const i=document.querySelector(`[data-in="calcF"][data-f="${el.dataset.f}"]`);if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},500)},
  calcAmt(el){const it=calcState().items[Number(el.dataset.i)],v=parseNum(el.value);it.lock=v>=0&&el.value.trim()!==''?String(v):'';save();clearTimeout(window._cA);window._cA=setTimeout(()=>{const a=document.activeElement&&document.activeElement.dataset.i;render();},900)},
  calcI(el){calcState().items[Number(el.dataset.i)][el.dataset.f]=el.value;save()},
  calcQ(el){const c=cur();c.q=el.value;clearTimeout(c._t);c._t=setTimeout(()=>{render();const i=document.querySelector('[data-in="calcQ"]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}
});
// Segment "Rechner" in der Ernährung
{const _f=VIEWS.food;VIEWS.food=function(c){if((c.seg||'today')!=='calc')return _f(c);const r=VIEWS.calcView(c);return{title:'Ernährung',sub:'Mahlzeit-Rechner',top:'',html:r.html}}}
// Barcode-Scan für den Rechner: Treffer direkt in die Liste
{const _h=handleCode;handleCode=async function(raw,ctx){if(!(ctx&&ctx.calc))return _h(raw,ctx);const code=normCode(raw);
  const add=f=>{const C=calcState();if(!C.items.some(x=>x.fid===f.id))C.items.push({fid:f.id});save();calcShow();toast(`${f.name} im Rechner`)};
  const own=Object.values(S.foods).find(f=>normCode(f.barcode)===code);if(own){add(own);return}
  toast('Suche in Open Food Facts …');try{const f=await offLookup(code);if(f){S.foods[f.id]=f;save();add(f);return}}catch(e){}
  push({v:'foodEdit',draft:newFoodDraft({barcode:code}),then:{calc:true},msg:`Barcode ${code} ist in keiner Datenbank. Leg das Produkt einmal an, dann landet es im Rechner.`})}}
{const _s=A.fdSave;A.fdSave=function(){const c=cur(),then=c.then;if(!(then&&then.calc))return _s();const d=c.draft,before=new Set(Object.keys(S.foods));c.then=null;_s();
  const nid=Object.keys(S.foods).find(k=>!before.has(k))||Object.values(S.foods).find(f=>f.name===d.name.trim())?.id;if(nid){const C=calcState();if(!C.items.some(x=>x.fid===nid))C.items.push({fid:nid});save();calcShow()}}}

function calcShow(){const i=(stacks[tab]||[]).findIndex(x=>x.v==='calcPage');if(i>=0){stacks[tab]=stacks[tab].slice(0,i+1)}else push({v:'calcPage'});render()}
VIEWS.calcPage=function(c){return{title:'Mahlzeit-Rechner',sub:'Mengen passend zu deinem Rest',html:VIEWS.calcView(c).html}};
