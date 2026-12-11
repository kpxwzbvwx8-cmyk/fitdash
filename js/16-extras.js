"use strict";
/* ==========================================================================
   Extras: Mahlzeit wie gestern, gespeicherte Mahlzeiten, "Was passt noch?"
   ========================================================================== */
const mealEntries=(k,m)=>((S.foodLog||{})[k]||[]).filter(e=>e.meal===m&&e.fid!=='water');
const mealKcal=es=>es.reduce((a,e)=>a+entryNut(e).kcal,0);
function copyEntries(k,m,src){const L=(S.foodLog[k]=S.foodLog[k]||[]);src.forEach(e=>{L.push({...e,id:uid(),meal:m,t:fromMin(nowMin()),snap:{...e.snap,n:{...e.snap.n}}});const f=S.foods[e.fid];if(f){f.uses=(f.uses||0)+1;f.lastUsed=Date.now()}});syncFoodDay(k);save()}

// Extras unter einer Mahlzeit: "Wie gestern" bzw. "Als Mahlzeit speichern"
function mealExtras(k,m){const es=mealEntries(k,m);
  if(!es.length){const y=ymd(addDays(parseYmd(k),-1)),ys=mealEntries(y,m),combos=(S.combos||[]).filter(x=>x.meal===m).slice(0,2);
    return (ys.length||combos.length)?`<div class="mxtra">${ys.length?`<button data-a="mealCopy" data-k="${k}" data-m="${m}" data-src="${y}">↺ Wie gestern · ${fmtInt(mealKcal(ys))} kcal</button>`:''}${combos.map(x=>`<button data-a="comboAdd" data-id="${x.id}" data-k="${k}" data-m="${m}">★ ${esc(x.name)} · ${fmtInt(mealKcal(x.items))} kcal</button>`).join('')}</div>`:''}
  return es.length>=2?`<div class="mxtra"><button class="ghost" data-a="comboSave" data-k="${k}" data-m="${m}">★ Als Mahlzeit speichern</button></div>`:''}

// "Was passt noch?": eigene Lebensmittel mit viel Protein pro kcal, die in die restlichen Kalorien passen
function fitSuggest(k){if(k!==todayKey())return '';const T=dayFood(k),tg=effNutrition(),kMax=tg.kcal&&(tg.kcal.max??tg.kcal.min),pT=tg.protein&&tg.protein.min;if(!kMax||!pT)return '';
  const kl=kMax-T.kcal,pl=pT-(T.protein||0);if(kl<120||pl<10)return '';
  const cand=Object.values(S.foods).filter(f=>f.id!=='water'&&!f.water&&(f.uses||0)>0&&+f.n.kcal>0&&+f.n.protein>0).map(f=>{const P=(f.portions||[]).find(x=>x.name===f.lastPu),amt=P?P.amt:(f.last||100),kc=f.n.kcal*amt/100,pr=f.n.protein*amt/100;return{f,amt,kc,pr,pu:P,dens:pr/Math.max(kc,1)}})
    .filter(x=>x.kc<=kl&&x.pr>=8).sort((a,b)=>b.dens-a.dens).slice(0,3);
  if(!cand.length)return '';
  return `<div class="fitsug"><span class="tiny muted">Passt noch rein (${fmtInt(kl)} kcal frei, ${fmtInt(pl)} g Protein offen):</span><div class="chips">${cand.map(x=>`<button data-a="fitPick" data-f="${esc(x.f.id)}" data-amt="${x.amt}" data-k="${k}">${esc(x.f.name)} · ${x.pu?esc(x.pu.name):fmtInt(x.amt)+' '+unitOf(x.f)} · ${fmtInt(x.pr)} g E · ${fmtInt(x.kc)} kcal</button>`).join('')}</div></div>`}

Object.assign(A,{
  mealCopy(el){const k=el.dataset.k,m=el.dataset.m,src=mealEntries(el.dataset.src,m);if(!src.length)return;copyEntries(k,m,src);render();toast(`${MEAL_NAME[m]} wie gestern eingetragen`)},
  comboSave(el){const k=el.dataset.k,m=el.dataset.m,es=mealEntries(k,m);if(!es.length)return;const nm=prompt('Name für diese Mahlzeit',`${MEAL_NAME[m]} Standard`);if(!nm)return;
    S.combos=(S.combos||[]).filter(x=>x.name!==nm.trim());S.combos.unshift({id:uid(),name:nm.trim(),meal:m,items:es.map(e=>({fid:e.fid,amt:e.amt,pu:e.pu,snap:e.snap}))});S.combos=S.combos.slice(0,30);save();render();toast(`„${nm.trim()}“ gespeichert`)},
  comboAdd(el){const x=(S.combos||[]).find(c=>c.id===el.dataset.id);if(!x)return;const k=el.dataset.k||todayKey(),m=el.dataset.m||x.meal;copyEntries(k,m,x.items);
    if(cur().v==='foodAdd')back();render();toast(`„${x.name}“ eingetragen`)},
  comboDel(el){S.combos=(S.combos||[]).filter(c=>c.id!==el.dataset.id);save();render()},
  fitPick(el){push({v:'foodAmount',fid:el.dataset.f,k:el.dataset.k,meal:mealNow(),amt:Number(el.dataset.amt)})}
});

// Hinzufügen-Ansicht: gespeicherte Mahlzeiten oben
{const _fa=VIEWS.foodAdd;VIEWS.foodAdd=function(c){const r=_fa(c),cs=S.combos||[];if(!cs.length||c.q)return r;const k=c.k||todayKey(),m=c.meal||mealNow();
  const blk=`<h2>Gespeicherte Mahlzeiten</h2><div class="list">${cs.slice(0,8).map(x=>`<div><button class="grow rowlink" data-a="comboAdd" data-id="${x.id}" data-k="${k}" data-m="${m}"><b>★ ${esc(x.name)}</b><br><span class="muted small">${x.items.length} Teile · ${fmtInt(mealKcal(x.items))} kcal · ${fmt1(x.items.reduce((a,e)=>a+entryNut(e).protein,0))} g Eiweiß</span></button><button class="btn sm" data-a="comboDel" data-id="${x.id}" aria-label="${esc(x.name)} löschen">✕</button></div>`).join('')}</div>`;
  r.html=blk+r.html;return r}}
