"use strict";
/* ==========================================================================
   FitDash 2 · Heute (Startseite)
   Oben: Abgleich mit Apple Health. Darunter die Energie des Tages als Einstieg in die Ernährung,
   danach was jetzt ansteht, dann je Bereich eine Kachel.
   ========================================================================== */

// Ring-Grafik (Fortschritt 0..1), in allen Bereichen gleich
function ringSvg(p,size,cls,stroke){const r=(size-stroke)/2,C=2*Math.PI*r,v=Math.max(0,Math.min(1,isFinite(p)?p:0));
  return `<svg class="rg ${cls||''}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle class="rt" cx="${size/2}" cy="${size/2}" r="${r}" stroke-width="${stroke}"/><circle class="rp" cx="${size/2}" cy="${size/2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-v)}"/></svg>`}

function syncBlock(){
  const url=`shortcuts://run-shortcut?name=${encodeURIComponent(S.settings.shortcut)}`,last=S.lastSync?new Date(S.lastSync):null;
  const ago=last?Math.floor((parseYmd(todayKey())-parseYmd(ymd(last)))/864e5):null;
  const SV='<svg class="i" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/></svg>';
  if(pendingSync)return `<button class="syncbar go" data-a="pasteClip"><span class="si">${SV}</span><span class="grow"><b>Daten einfügen</b><span>Schritt 2 von 2 · der Kurzbefehl hat deine Werte kopiert</span></span><span class="sgo">Einfügen</span></button>`;
  if(syncedToday())return `<div class="syncbar ok"><span class="sdot"></span><span class="grow"><span>Abgeglichen ${last.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})} Uhr</span></span><a class="link small" href="${url}" data-a="markSync">Erneut</a></div>`;
  return `<a class="syncbar" href="${url}" data-a="markSync"><span class="si">${SV}</span><span class="grow"><b>Mit Apple Health abgleichen</b><span>${ago===null?'Noch nie abgeglichen':ago===0?'Heute noch nicht':ago===1?'Zuletzt gestern':`Seit ${ago} Tagen nicht`}</span></span><span class="sgo">Sync</span></a>`;
}

function energyHero(tk){
  const T=dayFood(tk),tg=effNutrition(),ref=kcalRef(tg),d=S.days[tk]||{},burned=burnedFor(d,tk,T.kcal),wg=waterGoal(tk);
  const max=tg.kcal&&tg.kcal.max!=null?tg.kcal.max:null,left=max!=null?max-T.kcal:ref?ref-T.kcal:null,over=left!=null&&left<0;
  const mac=(l,v,t)=>{const r=t&&(t.min??t.max);return `<div class="hm"><span class="tiny">${l}</span><b class="num">${fmtInt(v)}<small>${r?' / '+fmtInt(r):''} g</small></b><i style="--p:${r?Math.min(1,v/r):0}"></i></div>`};
  return `<section class="hero h-food">
    <button class="herohd" data-a="goArea" data-t="track" data-s="today"><span>Ernährung heute</span><span class="go">Öffnen ›</span></button>
    <div class="herobody">
      <div class="heroring">${ringSvg(ref?T.kcal/ref:0,132,over?'over':'',12)}<div class="hc"><b class="num">${left!=null?fmtInt(Math.abs(left)):fmtInt(T.kcal)}</b><span>${left!=null?(over?'kcal drüber':'kcal frei'):'kcal gegessen'}</span></div></div>
      <div class="herostats">
        <div class="hs"><span class="tiny">Gegessen</span><b class="num">${fmtInt(T.kcal)}<small>${ref?' / '+fmtInt(ref):''}</small></b></div>
        <div class="hs"><span class="tiny">Verbraucht</span><b class="num">${burned?fmtInt(burned):'–'}</b></div>
        <div class="hs"><span class="tiny">${burned-T.kcal>=0?'Defizit':'Überschuss'}</span><b class="num ${T.kcal&&burned?(burned-T.kcal>=0?'pos':'neg'):''}">${T.kcal&&burned?fmtInt(Math.abs(burned-T.kcal)):'–'}</b></div>
      </div></div>
    <div class="heromac">${mac('Eiweiß',T.protein,tg.protein)}${mac('Kohlenhydrate',T.carbs,tg.carbs)}${mac('Fett',T.fat,tg.fat)}</div>
    <div class="heroact">
      <button class="btn primary" data-a="qa" data-k="food">+ Essen</button>
      <button class="btn" data-a="qa" data-k="scan">Barcode</button>
      <button class="btn water" data-a="water" data-v="250" data-k="${tk}">+250 ml <small class="num">${fmt1(T.water/1000)}/${fmt1(wg/1000)} l</small></button>
    </div>
    ${T.ext?'<span class="tiny muted">Werte aus dem Sync (z. B. FatSecret). Sobald du selbst etwas einträgst, zählt dein Tagebuch.</span>':''}
  </section>`;
}

function tile(o){return `<button class="tile t-${o.area} ${o.st==='met'?'met':''}" data-a="goArea" data-t="${o.t}" data-s="${o.s}">
  <span class="th"><span class="ti">${o.ic}</span><span class="tn">${o.name}</span>${o.st==='met'?'<span class="tok" aria-label="erreicht">✓</span>':''}</span>
  <b class="tv num">${o.val}</b><span class="td">${o.det}</span>${o.p!=null?`<span class="tb"><i style="width:${Math.max(0,Math.min(1,o.p))*100}%"></i></span>`:''}${o.extra||''}</button>`}

function dashTiles(tk){const d=S.days[tk]||{},out={};
  {const g=S.settings.stepGoal,w=weekSteps(weekStart(new Date()));
    out.steps=tile({area:'steps',t:'move',s:'steps',ic:ICON.steps,name:'Schritte',val:fmtInt(d.steps||0),det:`von ${fmtInt(g)}`+(w.target?` · Woche Ø ${fmtInt(w.avg)}`:''),p:(d.steps||0)/g,st:stepsStatus(tk)})}
  {const nx=typeof nextTraining==='function'?nextTraining():null;
    if(nx&&nx.next){const done=nx.doneToday&&nx.doneToday.length,tpl=done?nx.next:nx.today||nx.next;
      out.workout=tile({area:'gym',t:'move',s:'training',ic:ICON.workout,name:'Training',val:esc(tpl.name),det:done?'Heute erledigt · als Nächstes':nx.today?'Heute laut Plan':nx.dayPlan?'Heute Ruhetag · als Nächstes':'Als Nächstes',p:null,st:done?'met':'pending'})}
    else out.workout=tile({area:'gym',t:'move',s:'training',ic:ICON.workout,name:'Training',val:'–',det:'Plan anlegen',p:null})}
  {const tr=weightTrend(30),w=latestWeight(),pst=planStatus();let det='Noch keine Wiegung',val='–',extra='';
    if(w){val=fmt1(tr.length?tr[tr.length-1].ema:w.v)+' kg';const wk=tr.filter(x=>x.k<=ymd(addDays(new Date(),-7)));
      const dl=wk.length&&tr.length?tr[tr.length-1].ema-wk[wk.length-1].ema:null;det=dl!=null?`${dl>0?'+':dl<0?'−':'±'}${fmt1(Math.abs(dl))} kg in 7 Tagen`:'Trendgewicht';
      if(pst&&!pst.pending&&!pst.paused){const lv=PLAN_LV[pst.level];extra=`<span class="tx st-${lv[1]}">${lv[0]}</span>`}}
    out.body=tile({area:'body',t:'stats',s:'weight',ic:ICON.body,name:'Körper',val,det,p:null,extra})}
  if(S.supps.length){const s=suppDay(tk);out.supps=tile({area:'supp',t:'track',s:'supps',ic:ICON.supps,name:'Supplements',val:`${s.taken} / ${s.due}`,
    det:!s.due?'heute nichts geplant':!s.open?'alles erledigt':s.next?`${esc(s.next.p.name)} ${fromMin(s.next.m)}`:'heute',p:s.due?(s.taken+s.skip)/s.due:null,st:s.due&&!s.open?'met':'pending',
    extra:s.late?`<span class="tx st-missed">${s.late} überfällig</span>`:''})}
  else out.supps=tile({area:'supp',t:'track',s:'supps',ic:ICON.supps,name:'Supplements',val:'–',det:'Plan erstellen',p:null});
  return out}

Object.assign(VIEWS,{dashboard(){
  const tk=todayKey();let html=syncBlock();
  if(backupDue()){const days=S.lastBackup?Math.floor((Date.now()-S.lastBackup)/864e5):null;
    html+=`<button class="notice warn" data-a="backupShare"><b>${days==null?'Noch kein Backup':'Backup vor '+days+' Tagen'}</b><span>Deine Daten liegen nur auf diesem iPhone. Jetzt sichern ›</span></button>`}
  {const P=S.profile,miss=[!P.height&&'Größe',!P.birth&&'Geburtsdatum',!P.sex&&'Geschlecht',!latestWeight()&&'Gewicht'].filter(Boolean);
    if(!S.demo&&miss.length)html+=`<button class="notice" data-a="tab" data-t="more"><b>Profil vervollständigen</b><span>Für Kalorienbedarf und Ziele fehlt noch: ${miss.join(', ')} ›</span></button>`}
  if(S.demo)html+=`<div class="notice"><b>Beispieldaten</b><span>So sieht FitDash nach ein paar Wochen aus.</span><button class="btn sm primary" data-a="clearDemo">Löschen und starten</button></div>`;
  const en=S.settings.dashboard;
  if(en.includes('nutrition'))html+=energyHero(tk);
  const nw=nudges().filter(n=>!n.hidden&&n.kind!=='supp').slice(0,3);
  if(nw.length)html+=`<h2>Jetzt dran</h2><div class="list nowl">${nw.map(n=>`<button class="rowbtn" data-a="push" data-v="${n.go}" ${n.pid?`data-id="${n.pid}"`:''}><span class="nd nd-${n.sev||n.kind}"></span><span class="grow"><b>${esc(n.title)}</b><span class="muted small">${esc(n.body)}</span></span><span class="chev">›</span></button>`).join('')}</div>`;
  const T=dashTiles(tk),order=en.filter(k=>(k==='workout'||k==='body')&&T[k]);
  if(order.length)html+=`<div class="tiles">${order.map(k=>T[k]).join('')}</div>`;
  const rec=allRecords().events.slice(-10).reverse();
  if(rec.length)html+=`<h2>Bestleistungen</h2><div class="medals" role="list">${rec.map(r=>`<button class="medal" role="listitem" data-a="push" data-v="records" aria-label="Bestleistung ${esc(r.name)} am ${fmtDay(r.date)}"><span class="disc">${ICON.workout}</span><span class="nm">${esc(r.name)}</span><span class="dt">${fmt1(r.w)} kg × ${r.r}</span></button>`).join('')}</div>`;
  html+=`<button class="btn ghost wide" data-a="push" data-v="customize">Startseite anpassen</button>`;
  const h=new Date().getHours(),hi=h<11?'Guten Morgen':h<18?'Hallo':'Guten Abend',nm=(S.profile.name||'').split(' ')[0];
  return{title:nm?`${hi}, ${nm}`:hi,sub:new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}),html};
}});
