"use strict";
/* ---------- Ansichten ---------- */
const VIEWS={
dashboard(){
  const tk=todayKey(),d=S.days[tk]||{};
  let html='';
  {const last=S.lastSync?new Date(S.lastSync).toLocaleString('de-DE',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'noch nie',url=`shortcuts://run-shortcut?name=${encodeURIComponent(S.settings.shortcut)}`,ago=S.lastSync?Math.floor((Date.now()-S.lastSync)/864e5):null;
    const SV='<svg class="i" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/></svg>';
    html+=syncedToday()&&!pendingSync?`<div class="syncok"><span class="sdot"></span><span class="grow">Synchronisiert · ${last}</span><a class="link" href="${url}" data-a="markSync">Erneut</a></div>`
      :pendingSync?`<button class="synchero step2" data-a="pasteClip"><span class="shico">${SV}</span><span class="grow"><span class="shk">Schritt 2 von 2</span><b>Daten einfügen</b><span class="shs">Der Kurzbefehl hat deine Werte kopiert.</span></span><span class="shbtn">Einfügen ›</span></button>`
      :`<a class="synchero" href="${url}" data-a="markSync"><span class="shico spin">${SV}</span><span class="grow"><span class="shk">${ago===null?'Noch nie':ago<=1?'Heute noch nicht':`Seit ${ago} Tagen nicht`} synchronisiert</span><b>Jetzt synchronisieren</b><span class="shs">Zuletzt: ${last}</span></span><span class="shbtn">Sync ›</span></a>`}
  if(backupDue()){const days=S.lastBackup?Math.floor((Date.now()-S.lastBackup)/864e5):null;
    html+=`<button class="synchero backup" data-a="backupShare"><span class="shico"><svg class="i" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg></span><span class="grow"><span class="shk">${days==null?'Noch kein Backup':'Letztes vor '+days+' Tagen'}</span><b>Backup machen</b><span class="shs">Sichert alle Daten als Datei, z. B. in iCloud Drive.</span></span><span class="shbtn">Sichern ›</span></button>`}
  if(S.demo) html+=`<div class="banner"><div><b>Beispieldaten</b><br><span class="small">So sieht FitDash nach ein paar Wochen aus.</span></div><button class="btn sm primary" data-a="clearDemo">Löschen und starten</button></div>`;
  const nw=nudges().filter(n=>!n.hidden&&n.kind!=='supp');
  if(nw.length){const sh=nw.slice(0,4);
    html+=`<h2 style="margin-top:4px">Jetzt wichtig</h2><div class="list nowlist">${sh.map(n=>n.kind==='supp'?`<div><span class="ico ico-supps">${ICON.supps}</span><span class="grow"><b>${esc(n.title)}</b><br><span class="muted small">${esc(n.body)}</span></span><button class="btn sm ${n.late?'primary':''}" data-a="supTakeAt" data-m="${n.m}" aria-label="${esc(n.title)} abhaken">${n.items.length>1?'Alle ✓':'✓'}</button></div>`
      :`<button class="rowbtn" data-a="push" data-v="${n.go}" ${n.pid?`data-id="${n.pid}"`:''}><span class="ico ${n.kind==='stock'?'ico-supps':'ico-'+({steps:'steps',nutr:'nutrition',workout:'workout',week:'workout',body:'body',sync:'steps'}[n.kind]||'steps')}">${BELL_SVG}</span><span class="grow"><b>${esc(n.title)}</b><br><span class="muted small">${esc(n.body)}</span></span><span class="muted">›</span></button>`).join('')}${nw.length>4?`<button class="rowbtn" data-a="push" data-v="supps"><span class="grow link">${nw.length-4} weitere</span><span class="muted">›</span></button>`:''}</div>`}
  html+=`<div class="cards lay-${S.settings.dashLayout||'list'}">`+S.settings.dashboard.map(k=>k==='workout'?workoutGroup(tk,d):card(k,tk,d)).join('')+'</div>';
  const rec=allRecords().events.slice(-12).reverse();
  if(rec.length) html+=`<h2>Bestleistungen</h2><div class="medals" role="list">${rec.map(r=>`<button class="medal" role="listitem" data-a="push" data-v="records" aria-label="Bestleistung ${esc(r.name)} am ${fmtDay(r.date)}"><span class="disc">${ICON.workout}</span><span class="nm">${esc(r.name)}</span><span class="dt">${fmt1(r.w)} kg × ${r.r} · ${parseYmd(r.date).toLocaleDateString('de-DE',{day:'numeric',month:'short'})}</span></button>`).join('')}</div>`;
  if(!S.settings.dashboard.length) html+='<p class="muted">Keine Ziele ausgewählt.</p>';
  html+=`<button class="btn ghost wide" data-a="push" data-v="customize">Dashboard anpassen</button>`;
  return{title:'Heute',sub:new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}),html};
},
appearance(){const st=S.settings,seg=(f,opts,cur)=>`<div class="seg" role="radiogroup">${opts.map(([k,t])=>`<button class="${cur===k?'on':''}" role="radio" aria-checked="${cur===k}" data-a="setView" data-f="${f}" data-v="${k}">${t}</button>`).join('')}</div>`;
  const prev=k=>`<div class="lprev lp-${k}">${Array.from({length:k==='grid'?4:3},()=>'<i></i>').join('')}</div>`;
  const html=`<div class="panel"><b>Farbschema</b>${seg('theme',[['system','Automatisch'],['light','Hell'],['dark','Dunkel']],st.theme||'system')}</div>
    <div class="panel"><b>Schriftgröße</b>${seg('uiSize',[['s','Klein'],['m','Normal'],['l','Groß']],st.uiSize||'m')}<span class="muted tiny">Verkleinert oder vergrößert alle Inhalte, die Leiste unten bleibt gleich.</span></div>
    <div class="panel"><b>Krafttraining</b>${seg('woView',[['cards','Karten zum Wischen'],['list','Liste']],st.woView||'cards')}</div>
    <div class="panel"><label class="check"><input type="checkbox" ${st.foldStats?'checked':''} data-in="foldStats"><span class="grow">Statistiken & Wochenübersichten eingeklappt<br><span class="muted tiny">Diagramme und Verläufe erst beim Antippen öffnen</span></span></label></div>
    <div class="list"><button class="rowbtn" data-a="push" data-v="customize"><span class="grow"><b>Startseite</b><br><span class="muted small">Welche Kacheln, in welcher Reihenfolge</span></span><span class="muted">›</span></button></div>`;
  return{title:'Darstellung',html}},
splitEdit(c){const sp=splits().find(x=>x.id===c.id);if(!sp)return{title:'Split',html:'<div class="panel muted">Nicht gefunden.</div>'};
  const inS=splitTpls(sp),other=S.templates.filter(t=>!sp.ids.includes(t.id));
  const html=`<div class="panel"><label class="field" for="spName">Name<input id="spName" type="text" value="${esc(sp.name)}" data-in="spName" data-id="${sp.id}" placeholder="z. B. Torso / Limbs"></label>
      ${activeSplit()&&activeSplit().id===sp.id?'<span class="chip st-met">Aktiver Split fürs Wochenziel</span>':`<button class="btn sm" data-a="splitAct" data-id="${sp.id}">Als Wochenziel nutzen</button>`}</div>
    <h2>Einheiten im Split</h2><div class="list">${inS.map((t,i)=>`<div><span class="grow"><b>${esc(t.name)}</b><br><span class="muted small">${t.exercises.length} Übungen</span></span>
      <button class="btn sm" data-a="spMove" data-id="${sp.id}" data-t="${t.id}" data-d="-1" ${i===0?'disabled':''} aria-label="nach oben">↑</button><button class="btn sm" data-a="spMove" data-id="${sp.id}" data-t="${t.id}" data-d="1" ${i===inS.length-1?'disabled':''} aria-label="nach unten">↓</button>
      <button class="btn sm" data-a="spTog" data-id="${sp.id}" data-t="${t.id}">Entfernen</button></div>`).join('')||'<div class="muted">Noch leer.</div>'}</div>
    <button class="btn" data-a="newTemplate" data-split="${sp.id}">+ Neue Einheit in diesem Split</button>
    ${other.length?`<h2>Vorhandene hinzufügen</h2><div class="list">${other.map(t=>`<button class="rowbtn" data-a="spTog" data-id="${sp.id}" data-t="${t.id}"><span class="grow">${esc(t.name)}<br><span class="muted small">${(()=>{const o=splits().find(x=>x.ids.includes(t.id));return o?'in „'+esc(o.name)+'“':'ohne Split'})()}</span></span><span class="link">Hinzufügen</span></button>`).join('')}</div>`:''}
    <span class="muted tiny">Eine Einheit kann in mehreren Splits sein. Entfernte Einheiten bleiben erhalten und stehen unter „Ohne Split“.</span>
    ${c.confirm?`<div class="panel"><span>Split „${esc(sp.name)}“ löschen? Die Einheiten bleiben erhalten.</span><div class="rowflex"><button class="btn" data-a="spDelNo">Abbrechen</button><button class="btn danger" data-a="spDelYes" data-id="${sp.id}">Löschen</button></div></div>`:`<button class="btn danger" data-a="spDel">Split löschen</button>`}`;
  return{title:sp.name||'Split',sub:'Split',html}},
energyCheck(){const c=energyCheck(),m=S.settings.actMode||'auto',f=AF(),b=curBMR(),mr=measuredRest(),e=energyBase();
  const html=`<div class="panel"><b>Wie FitDash deinen Verbrauch wertet</b>
      <span class="small">Uhren schätzen Kalorien nur aus Puls und Bewegung. Studien finden bei der Apple Watch im Schnitt rund 28 % Fehler beim Energieverbrauch, meist zu hoch, und mit mehr Körperfett wird die Überschätzung größer. Deshalb prüft FitDash die Werte, bevor sie in Defizit und Kalorienziel einfließen.</span></div>
    <h2>Aktive Energie · letzte 14 Tage</h2><div class="panel">${c.few?`<span class="small muted">Noch zu wenig Tage mit aktiver Energie (${c.n} von mind. 5). Bis dahin wertet FitDash vorsichtig mit 80 %.</span>`:`
      <div class="kpis"><div class="kpi"><b>${fmtInt(c.meas)}</b><span>Ø laut Health</span></div><div class="kpi"><b>${fmtInt(c.exp)}</b><span>Ø plausibel*</span></div><div class="kpi"><b class="${c.ratio>1.4?'neg':c.ratio>1.15?'':'pos'}">${Math.round(c.ratio*100)} %</b><span>Health vs. plausibel</span></div></div>
      <span class="small">${c.ratio>1.4?'Health liegt deutlich über dem, was deine Schritte und Trainings erklären. Wahrscheinlich überschätzt.':c.ratio>1.15?'Health liegt etwas über der Schätzung. Das kann an Sport ohne Schritte liegen (Rad, Schwimmen) oder an Überschätzung.':'Health passt gut zu deinen Schritten und Trainings.'}</span>
      <span class="muted tiny">*Schätzung: Schritte (0,5 kcal je kg und 1.000 Schritte) + Krafttraining (ca. 3 kcal je kg pro Einheit) + Alltagsbewegung (8 % vom Grundumsatz).</span>`}</div>
    <h2>Abgleich mit deiner Waage</h2><div class="panel">${c.rt?`<span class="small">Aus Essen und Gewichtsverlauf (${c.rt.days} Tage) ergibt sich dein echter Verbrauch: <b>≈ ${fmtInt(c.rt.tdee)} kcal</b>. Damit stimmen deine Health-Aktivwerte zu ca. <b>${Math.round((c.calib||0)*100)} %</b>.</span><span class="muted tiny">Das ist die genaueste Prüfung, weil die Waage nicht schätzt. Sie wird mit jeder Woche Tracking besser.</span>`
      :'<span class="small muted">Sobald du ca. 3 Wochen lang Gewicht und Essen trackst (mind. 10 Tage mit Essen), berechnet FitDash deinen echten Verbrauch aus der Waage und eicht die Aktivwerte daran. Das ist die genaueste Kontrolle.</span>'}</div>
    <h2>Wertung</h2><div class="panel"><div class="seg">${[['auto','Automatisch'],['fix','Fester Anteil'],['raw','Wie gemessen']].map(([k,x])=>`<button class="${m===k?'on':''}" data-a="actMode" data-v="${k}">${x}</button>`).join('')}</div>
      ${m==='fix'?`<div class="chips">${[50,60,70,80,90,100].map(v=>`<button class="${(S.settings.actPct||80)===v?'on':''}" data-a="actPct" data-v="${v}">${v} %</button>`).join('')}</div>`:''}
      <span class="small">Aktuell zählt <b>${Math.round(f*100)} %</b> deiner aktiven Energie aus Health.</span>
      <span class="muted tiny">${m==='auto'?'Automatisch: zuerst vorsichtig, dann begrenzt auf höchstens 25 % über der Schätzung aus Schritten und Training. Sobald der Abgleich mit der Waage möglich ist, gilt dieser.':m==='raw'?'Werte aus Health werden ungeprüft übernommen. Nicht empfohlen beim Abnehmen.':'Ein fester Anteil, z. B. 70 %, ist eine einfache, vorsichtige Variante.'}</span></div>
    <h2>Ruheenergie</h2><div class="panel"><span class="small">Grundumsatz nach Formel: <b>${b?fmtInt(b):'–'} kcal</b>${mr?` · Health Ø: <b>${fmtInt(mr)} kcal</b>`:''}.</span>
      <span class="muted tiny">Liegt Health mehr als 15 % über der Formel, rechnet FitDash mit höchstens ${b?fmtInt(b*1.15):'–'} kcal.</span></div>
    ${e?`<div class="panel"><span class="small">Damit Ø Verbrauch: <b>${fmtInt(e.tdee)} kcal</b> pro Tag (Ruhe ${fmtInt(e.base)} + aktiv ${fmtInt(e.act)}${e.actEst?' vorläufig':e.actFromSteps?' aus Schritten und Training':''})${e.tef?', dazu Verdauung mit ca. 10 % der Zufuhr':''}.</span></div>`:''}`;
  return{title:'Energie-Check',html}},
customize(){
  const shown=S.settings.dashboard,hidden=Object.keys(GOALS).filter(k=>!shown.includes(k));
  let html='<h2>Angezeigte Ziele</h2><div class="list">'+shown.map((k,i)=>`<div>${ICON[k]}<span class="grow">${GOALS[k].t}</span>
    <button class="btn sm" data-a="moveGoal" data-k="${k}" data-d="-1" ${i===0?'disabled':''} aria-label="nach oben">↑</button>
    <button class="btn sm" data-a="moveGoal" data-k="${k}" data-d="1" ${i===shown.length-1?'disabled':''} aria-label="nach unten">↓</button>
    <button class="btn sm danger" data-a="toggleGoal" data-k="${k}">Ausblenden</button></div>`).join('')+'</div>';
  if(!shown.length) html+='<p class="muted small">Keine Ziele sichtbar.</p>';
  if(hidden.length) html+='<h2>Weitere Ziele</h2><div class="list">'+hidden.map(k=>`<button class="rowbtn" data-a="toggleGoal" data-k="${k}">${ICON[k]}<span class="grow">${GOALS[k].t}</span><span class="link">Hinzufügen</span></button>`).join('')+'</div>';
  return{title:'Startseite anpassen',html};
},
steps(){
  const tk=todayKey(),d=S.days[tk]||{},st=d.steps||0,g=S.settings.stepGoal,p=Math.min(st/g,1),C=2*Math.PI*84;
  const keys=Array.from({length:14},(_,i)=>ymd(addDays(new Date(),i-13)));
  const ws=weekStart(new Date()),w=weekSteps(ws),wt=w.target,wst=weekAvgStatus(ws);
  const weekItems=w.keys.map((k,i)=>{const v=S.days[k]?.steps||0,fut=k>tk;return{label:WD[i],v:fut?0:v,cls:fut?'b-off':v>=stepGoalFor(k)?'b-met':'b-no',title:`${fmtDay(k)}: ${fut?'–':fmtInt(v)}`}});
  const hist=Array.from({length:12},(_,i)=>addDays(ws,-7*(11-i)));
  const histItems=hist.map((h,i)=>{const x=weekSteps(h);const v=x.done?x.weekAvg:x.avg;return{label:i%2===1?String(isoWeek(h)):'',v,cls:wt&&v>=wt?'b-met':'b-no',title:`${weekLabel(h)}: Ø ${fmtInt(v)}${x.done?'':' (laufend)'}`}});
  const top=`<div class="panel">
    <div class="ring"><svg viewBox="0 0 200 200"><circle class="trk" cx="100" cy="100" r="84"/><circle class="prg" cx="100" cy="100" r="84" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p)}"/></svg>
    <div class="c"><b>${fmtInt(st)}</b><span class="muted">von ${fmtInt(g)}</span></div></div>
    <div style="text-align:center;font-weight:600">${st>=g?'Tagesziel erreicht':'Noch '+fmtInt(g-st)+' Schritte heute'}</div>
    <div style="text-align:center" class="muted small">${fmtInt(kc('active',d.active))} kcal aktiv verbrannt</div></div>
    ${wt?`<h2>Wochendurchschnitt · ${weekLabel(ws)}</h2><div class="panel">
      <div class="rowflex"><b style="font-family:var(--font-display);font-size:22px" class="num">Ø ${fmtInt(w.avg)}</b>${chip(wst)}</div>
      ${bar(w.avg/wt,wst==='met'?'good':'',true)}
      <div class="kpis"><div class="kpi"><b>${fmtInt(wt)}</b><span>Ziel Ø pro Tag</span></div>
        <div class="kpi"><b>${fmtInt(w.sum)}</b><span>Schritte diese Woche</span></div>
        <div class="kpi"><b>${wst==='met'?'✓':fmtInt(w.needed)}</b><span>${wst==='met'?'Wochenziel sicher':'nötig Ø pro Tag ab heute'}</span></div></div>
      <span class="muted tiny">Ø über ${w.past.length} Tag${w.past.length===1?'':'e'} bisher (heute läuft noch). Das Wochenziel ist erreicht, wenn die Woche insgesamt ${fmtInt(wt*7)} Schritte hat.</span></div>`:''}
`;
  const charts=`${statFold('stWeek','Diese Woche','Schritte pro Tag',`<div class="chart">${bars(weekItems,[{v:g,label:'Tagesziel '+fmtInt(g),cls:'goal'},...(w.avg?[{v:w.avg,label:'Ø '+fmtInt(w.avg),cls:'avg',left:true}]:[])],'Schritte dieser Woche')}</div>`)}
    ${statFold('st12','Wochendurchschnitte','12 Wochen',`<div class="chart">${bars(histItems,wt?[{v:wt,label:'Ziel Ø '+fmtInt(wt),cls:'goal'}]:[],'Wochendurchschnitt der Schritte')}</div><span class="muted tiny">Grün = Wochenziel erreicht. Die aktuelle Woche zeigt den bisherigen Durchschnitt.</span>`)}
    ${statFold('st14','Letzte 14 Tage','Balken pro Tag',`<div class="chart">${barChart(keys,g)}</div>`)}`;
  const html=`<button class="btn wide" data-a="push" data-v="stepGoals">Ziele einstellen · ${fmtInt(g)} pro Tag${wt?' · Ø '+fmtInt(wt):''}</button>
    <h2>Statistik</h2>${charts}
    ${statFold('stHist','Verlauf','Letzte 14 Tage',`<div class="list flat">${[...keys].reverse().map(k=>`<div><span class="grow">${fmtDay(k)}</span><span class="num">${S.days[k]?fmtInt(S.days[k].steps):'–'}</span>${chip(stepsStatus(k))}</div>`).join('')}</div>`)}`;
  return{title:'Schritte',status:stepsStatus(tk),top,html};
},
nutrition(){
  const tk=todayKey(),d=S.days[tk]||{},tg=effNutrition();
  const top=`<h2 style="margin-top:0">Heute · ${d.nutrSrc==='app'?'aus deinem Tagebuch':'aus FatSecret'}</h2><div class="panel">${NUTR.map(([k,t,u])=>{const v=d[k]||0,tt=tg[k],s=nutrientStatus(tt,v),ref=tt?(tt.max??tt.min):null;
      return `<div style="display:flex;flex-direction:column;gap:5px"><div class="rowflex"><span>${t}</span><b class="num">${fmt1(v)} ${u}${s!=='nodata'?' '+`<span class="chip st-${s}" style="padding:0 0 0 4px"></span>`:''}</b></div>
      ${ref?bar(v/ref,s==='met'?'good':s==='missed'?'bad':'warn'):''}<span class="muted tiny">${targetText(tt,u)}</span></div>`}).join('')}</div>
    <h2>Energiebilanz heute</h2><div class="list">
      <div><span class="grow">Gegessen</span><b class="num">${fmtInt(d.kcal)} kcal</b></div>
      <div><span class="grow">Aktiv verbrannt${AF()<0.99?` <span class="muted tiny">(Health ${fmtInt(kc('active',d.active))}, gewertet ${Math.round(AF()*100)} %)</span>`:''}</span><b class="num">${fmtInt(kcA(d.active))} kcal</b></div>
      <div><span class="grow">Ruheenergie${d.resting>0?'':curBMR()?' <span class="muted tiny">(Grundumsatz)</span>':''}</span><b class="num">${fmtInt(d.resting>0?d.resting:curBMR())} kcal</b></div>
      <div><span class="grow muted small">Grundumsatz aktuell${bmrSrc()?' ('+bmrSrc()+')':''}</span><span class="num small">${curBMR()?fmtInt(curBMR())+' kcal':'–'}</span></div>
      ${tefOn()&&d.kcal>0?`<div><span class="grow">Verdauung <span class="muted tiny">(≈ 10 % der Zufuhr)</span></span><b class="num">${fmtInt(d.kcal*TEF_SHARE)} kcal</b></div>`:''}
      <div><span class="grow"><b>${burnedFor(d,tk)-(d.kcal||0)>=0?'Defizit':'Überschuss'}</b></span><b class="num ${defCls(hasNutr(d)?burnedFor(d,tk)-(d.kcal||0):null)}">${hasNutr(d)?fmtInt(Math.abs(burnedFor(d,tk)-(d.kcal||0)))+' kcal':'–'}</b></div></div>
`;
  const keys=Array.from({length:14},(_,i)=>ymd(addDays(new Date(),-i)));
  const html=`<button class="btn wide" data-a="push" data-v="nutrGoals">Ziele einstellen</button>
    <h2>Statistik</h2>${statFold('nuWeek','Laufende Woche',`${weekLabel(weekStart(new Date()))} · gegessen gegen verbrannt`,`${deficitTable(deficitRows(weekStart(new Date())),true)}
      ${restingMissing(Array.from({length:7},(_,i)=>ymd(addDays(weekStart(new Date()),i))))?'<span class="small st-pending">Grundumsatz fehlt. Ergänze Größe, Geburtsjahr und Geschlecht im Profil.</span>':''}
      <button class="btn sm" data-a="week" data-k="${ymd(weekStart(new Date()))}">Wochenbewertung ansehen</button>`)}
    ${statFold('nuHist','Verlauf','Letzte 14 Tage',`<div class="list flat">${keys.map(k=>`<div><span class="grow">${fmtDay(k)}</span><span class="num">${S.days[k]?fmtInt(S.days[k].kcal)+' kcal':'–'}</span>${chip(nutrStatus(k))}</div>`).join('')}</div>`)}
    <button class="btn wide" data-a="tab" data-t="track">Essen tracken ›</button>`;
  return{title:'Ernährung',status:nutrStatus(tk),top,html};
},
workout(c){
  const W=woCtx(),SP=splits(),lay=S.settings.dashLayout||'list',tk=todayKey(),daysLeft=7-wdIdx(tk),{ws,cnt,t,weekSess,done}=W;
  const tile=(id,name,tpls,act)=>{const d=tpls.filter(x=>done.has(x.id)).length,all=tpls.length;return `<button class="card ${all&&d>=all?'met':''}" data-a="push" data-v="splitView" data-id="${id}">
    <span class="head"><span class="ico ico-workout">${ICON.workout}</span><span class="grow">${esc(name)}${act?' ★':''}</span><span aria-hidden="true">›</span></span>
    <span class="line2"><span class="val">${d} / ${all}</span><span class="detail">${all?'diese Woche':'noch leer'}</span></span>${all?bar(d/all,all&&d>=all?'good':'k-workout'):''}
    <span class="muted tiny">${tpls.map(x=>esc(x.name)).join(' · ')||'Einheiten hinzufügen'}</span></button>`};
  const top=`<div class="panel"><div class="rowflex"><b style="font-family:var(--font-display);font-size:20px">${cnt} von ${t} Einheiten</b><button class="link small" data-a="push" data-v="workoutGoals">${splitMode()?'Ziel: '+esc(activeSplit().name):'Ziel '+t+'/Woche'}</button></div>
    ${bar(cnt/t,cnt>=t?'good':'k-workout',true)}<span class="muted small">${cnt>=t?'Wochenziel geschafft.':`Noch ${t-cnt} offen · ${daysLeft} Tag${daysLeft>1?'e':''} bis Sonntag`}</span>
    ${S.templates.length?`<button class="btn primary wide big" data-a="push" data-v="woPick">Jetzt trainieren</button>${W.sug?`<span class="muted tiny" style="text-align:center">Vorschlag: ${esc(W.sug.name)}</span>`:''}`:''}</div>`;
  const html=`<h2>Splits</h2>${S.templates.length||SP.length?`<div class="cards lay-${lay}">${SP.map(x=>tile(x.id,x.name,splitTpls(x),activeSplit()&&activeSplit().id===x.id)).join('')}${unlisted().length?tile('none','Ohne Split',unlisted(),false):''}</div>`
      :'<div class="panel"><b>Noch kein Training angelegt</b><span class="small muted">Leg einen Split mit deinen Einheiten an oder füge deinen Plan als Text ein.</span></div>'}
    <div class="btnrow"><button class="btn" data-a="splitNew">+ Split</button><button class="btn" data-a="newTemplate" data-split="none">+ Einheit</button><button class="btn" data-a="push" data-v="planImport">Plan als Text</button></div>
    ${fold('woWeek','Diese Woche',`${weekLabel(ws)} · ${weekSess.length?weekSess.length+' Training'+(weekSess.length>1?'s':''):'noch nichts'}`,`<div class="list flat">${weekSess.length?weekSess.map(x=>{const d0=x.ts?new Date(x.ts):null,tm=d0&&ymd(d0)===x.date&&(d0.getHours()||d0.getMinutes())?d0.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr':'';const sets=x.exercises.reduce((a,e)=>a+e.sets.filter(z=>z.r>0).length,0);
      return `<button class="rowbtn" data-a="editSession" data-id="${x.id}"><span class="grow"><b>${esc(x.title)}</b><br><span class="muted small">${fmtDay(x.date)}${tm?' · '+tm:''} · ${x.exercises.length} Übungen · ${sets} Sätze</span></span><span class="muted">›</span></button>`}).join(''):'<div class="muted">Diese Woche noch kein Training.</div>'}</div>`)}
    <h2>Statistik</h2>${(()=>{const ws0=weekStart(new Date()),vw=volume(ymd(ws0),ymd(addDays(ws0,7))),v4=volume(ymd(addDays(ws0,-28)),ymd(ws0)),groups=MUSCLES.map(m=>m[0]).concat('Sonstige').filter(g=>vw[g]||v4[g]);
      return groups.length?statFold('woVol','Sätze pro Muskelgruppe','Diese Woche',`${groups.map(g=>{const k=vw[g]||0,avg=(v4[g]||0)/4;return `<div class="vol"><span>${g}</span><span class="vb"><span class="rng" style="left:${10/24*100}%;right:${(1-20/24)*100}%"></span><i style="width:${Math.min(1,k/24)*100}%"></i></span><b class="num" style="text-align:right">${k}</b></div><span class="muted tiny" style="margin-top:-6px">Ø letzte 4 Wochen: ${fmt1(avg)}</span>`}).join('')}<span class="muted tiny">Gestrichelt: 10–20 Sätze pro Woche, ein üblicher Richtwert für Muskelaufbau.</span>${volWarn().map(([sv,t2,x])=>`<div class="iss iss-${sv}"><i class="isd"></i><span class="grow"><b>${esc(t2)}</b><span class="small">${esc(x)}</span></span></div>`).join('')}<button class="btn sm" data-a="push" data-v="records">Bestleistungen ansehen</button>`):''})()}
    ${(()=>{const ss=sortedSessions().slice(0,40);return statFold('woHist','Alle Trainings',ss.length?`${S.sessions.length} gebucht`:'Noch nichts gebucht',`<div class="list flat">${ss.map(x=>`<button class="rowbtn" data-a="editSession" data-id="${x.id}"><span class="grow"><b>${esc(x.title)}</b><br><span class="muted small">${fmtDayLong(x.date)}</span></span><span class="muted">›</span></button>`).join('')||'<div class="muted">Noch nichts gebucht.</div>'}</div>`)})()}`;
  return{title:'Krafttraining',status:weekStatus(ws),top,html};
},
splitView(c){const W=woCtx(),sp=c.id==='none'?null:splits().find(x=>x.id===c.id),pool=sp?splitTpls(sp):unlisted(),view=c.view||S.settings.woView||'cards';
  if(c.id!=='none'&&!sp)return{title:'Split',html:'<div class="panel muted">Nicht gefunden.</div>'};
  const si=W.sug?Math.max(0,pool.findIndex(x=>x.id===W.sug.id)):0,ordered=pool.length?[...pool.slice(si),...pool.slice(0,si)]:[];
  const html=`<div class="rowflex" style="align-items:center"><span class="muted small">${pool.length} Einheiten${sp&&activeSplit()&&activeSplit().id===sp.id?' · dein Wochenziel':''}</span>${sp?`<button class="link small" data-a="push" data-v="splitEdit" data-id="${sp.id}">Bearbeiten</button>`:''}</div>
    ${pool.length?`<div class="seg segsm">${[['cards','Karten'],['list','Liste']].map(([k,x])=>`<button class="${view===k?'on':''}" data-a="woView" data-v="${k}">${x}</button>`).join('')}</div>
    ${view==='cards'?`<div class="tcar">${ordered.map(W.card).join('')}</div>${ordered.length>1?'<span class="muted tiny" style="text-align:center">← wischen für weitere Einheiten →</span>':''}`
      :`<div class="list">${ordered.map(tp=>{const last=W.lastOf(tp.id);return `<div><button class="grow rowlink" data-a="push" data-v="template" data-id="${tp.id}"><b>${esc(tp.name)}</b> ${W.tag(tp)}<br><span class="muted small">${tp.exercises.length} Übungen · zuletzt ${last?fmtDay(last.date):'noch nie'}</span></button><button class="btn sm primary" data-a="startSession" data-id="${tp.id}">Start</button></div>`}).join('')}</div>`}`
    :'<div class="panel small muted">Noch keine Einheiten. Leg eine neue an.</div>'}
    <button class="btn" data-a="newTemplate" data-split="${sp?sp.id:'none'}">+ Neue Einheit${sp?' in „'+esc(sp.name)+'“':''}</button>`;
  return{title:sp?sp.name:'Ohne Split',sub:'Split',html}},
woPick(){const W=woCtx(),act=activeSplit(),first=act?splitTpls(act):[],rest=splits().filter(x=>!act||x.id!==act.id);
  const row=tp=>{const last=W.lastOf(tp.id),isSug=W.sug&&W.sug.id===tp.id;return `<button class="pickrow${isSug?' sug':''}" data-a="startSession" data-id="${tp.id}"><span class="grow"><span class="rowflex" style="justify-content:flex-start;gap:8px"><b>${esc(tp.name)}</b>${isSug?'<span class="chip st-pending">Vorschlag</span>':W.done.has(tp.id)?'<span class="chip st-met">diese Woche erledigt</span>':''}</span>
    <span class="muted small">${tp.exercises.slice(0,4).map(e=>esc(e.name)).join(' · ')}${tp.exercises.length>4?' …':''}</span><span class="muted tiny">zuletzt ${last?fmtDay(last.date):'noch nie'}</span></span><span class="pickgo">Los ›</span></button>`};
  const sec=(t,L)=>L.length?`<h2>${esc(t)}</h2><div class="picklist">${L.map(row).join('')}</div>`:'';
  const sortS=L=>[...L].sort((a,b)=>(W.sug&&b.id===W.sug.id)-(W.sug&&a.id===W.sug.id)||W.done.has(a.id)-W.done.has(b.id));
  const html=`${act?sec(act.name+' · dein Split',sortS(first)):''}${rest.map(x=>sec(x.name,splitTpls(x))).join('')}${sec(act||splits().length?'Ohne Split':'Einheiten',unlisted())}
    <span class="muted tiny">Antippen startet das Training sofort. Die vorgeschlagenen Gewichte sind schon eingetragen.</span>`;
  return{title:'Was trainierst du?',html}},
template(c){
  const tp=S.templates.find(t=>t.id===c.id); if(!tp) return{title:'Vorlage',html:'<p class="muted">Diese Vorlage gibt es nicht mehr.</p>'};
  const hist=sortedSessions().filter(s=>s.templateId===tp.id),last=hist[0];
  const html=`<div class="panel"><button class="btn primary wide" data-a="startSession" data-id="${tp.id}">Heute trainieren</button>
      <div class="minmax" style="grid-template-columns:1fr auto"><input id="tDate" type="date" max="${todayKey()}" value="${ymd(addDays(new Date(),-1))}" aria-label="Datum"><button class="btn sm" data-a="startOn" data-id="${tp.id}">An diesem Tag buchen</button></div>
      <span class="muted small">${last?`Zuletzt: ${fmtDayLong(last.date)} · ${hist.length}× trainiert`:'Noch nie trainiert'}</span></div>
    <h2>Übungen</h2>${tp.exercises.length?tp.exercises.map(e=>{const pe=last&&last.exercises.find(x=>norm(x.name)===norm(e.name)),rec=allRecords().best[norm(e.name)];
      return `<div class="panel exd"><div class="rowflex"><b>${esc(e.name)}</b><span class="muted small">${e.sets} × ${repRange(e)} Wdh.${e.rest?` · ${e.rest} s Pause`:''}</span></div>
        ${pe&&pe.sets.length?`<div class="setgrid">${pe.sets.map((x,i)=>`<span class="sg"><span class="tiny muted">Satz ${i+1}</span><b class="num">${x.w>0?fmt1(x.w)+' kg':'KG'}</b><span class="small num">× ${x.r}</span></span>`).join('')}</div><span class="muted tiny">Letztes Mal (${fmtDay(last.date)})${rec?` · Bestwert ≈ ${fmt1(rec.v)} kg (1RM)`:''}</span>`:'<span class="muted tiny">Noch keine Werte.</span>'}${guideHtml(e.name)}</div>`}).join(''):'<div class="panel muted">Keine Übungen. Tippe auf „Vorlage bearbeiten“.</div>'}
    <button class="btn wide" data-a="editTemplate" data-id="${tp.id}">Vorlage bearbeiten</button>`;
  return{title:tp.name,sub:`${tp.exercises.length} Übungen`,html};
},
tedit(c){
  const d=c.draft;
  const html=`<div class="panel"><label class="field" for="tname">Name der Einheit<input id="tname" type="text" placeholder="z. B. Oberkörper A" value="${esc(d.name)}" data-in="tname"></label></div>
    <h2>Übungen</h2><div class="panel">${d.exercises.map((e,i)=>`<div class="exrow">
      <label class="field" for="te-n-${i}">Übung<input id="te-n-${i}" type="text" value="${esc(e.name)}" placeholder="z. B. Bankdrücken" data-in="tex" data-i="${i}" data-f="name"></label>
      <label class="field" for="te-s-${i}">Sätze<input id="te-s-${i}" type="text" inputmode="numeric" value="${e.sets}" data-in="tex" data-i="${i}" data-f="sets"></label>
      <label class="field" for="te-r-${i}">Wdh.<input id="te-r-${i}" type="text" inputmode="text" autocomplete="off" placeholder="6-10" value="${esc(e.reps)}" data-in="tex" data-i="${i}" data-f="reps"></label>
      <label class="field" for="te-p-${i}">Pause s<input id="te-p-${i}" type="text" inputmode="numeric" placeholder="${typeof restAuto==='function'?restAuto(e.name):120} (auto)" value="${e.rest??''}" data-in="tex" data-i="${i}" data-f="rest"></label>
      <button class="xbtn" data-a="tRm" data-i="${i}" aria-label="Übung löschen">×</button></div>`).join('')}
      <button class="btn sm" data-a="tAdd">+ Übung hinzufügen</button>
      <span class="muted small">Wiederholungen als Bereich eingeben, z. B. <b>6-10</b>, oder als feste Zahl, z. B. <b>8</b>. Pause in Sekunden, leer = 120.</span></div>
    <button class="btn primary wide" data-a="tSave">Vorlage sichern</button>
    ${c.id?(c.confirmDel?`<div class="panel"><span>Vorlage wirklich löschen? Gebuchte Trainings bleiben erhalten.</span><div class="rowflex"><button class="btn" data-a="tDelNo">Abbrechen</button><button class="btn danger" data-a="tDelYes">Löschen</button></div></div>`:`<button class="btn danger wide" data-a="tDel">Vorlage löschen</button>`):''}`;
  return{title:c.id?'Vorlage bearbeiten':'Neue Einheit',html};
},
session(c){
  const d=c.draft,tp=d.templateId&&S.templates.find(t=>t.id===d.templateId);
  const html=`<div class="panel"><label class="field" for="s-title">Titel<input id="s-title" type="text" value="${esc(d.title)}" data-in="sTitle"></label>
      ${d.id?`<label class="field" for="s-date">Datum<input id="s-date" type="date" max="${todayKey()}" value="${d.date}" data-in="sDate"></label>`
        :`<label class="check" for="s-past"><input type="checkbox" id="s-past" ${d.past?'checked':''} data-in="sPast"><span>Vergessenes Training nachtragen (anderer Tag)</span></label>
        ${d.past?`<label class="field" for="s-date">An welchem Tag hast du trainiert?<input id="s-date" type="date" max="${todayKey()}" value="${d.date}" data-in="sDate"></label>`:`<span class="muted small">Wird für heute gebucht.</span>`}`}</div>
    ${d.ex.map((e,i)=>{const H=histFor(e.name,d.id),prev=H.length?H[0].ex.sets.filter(z=>z.r>0):prevSets(d,e.name),sg=d.id?null:suggestFor(d,e.name),rt=repTargets(d,e.name,prev,sg);return `<section class="ex">
      <input class="exname" id="ex-${i}" aria-label="Übung" value="${esc(e.name)}" placeholder="Übung" data-in="exName" data-i="${i}">
      ${e.orig?`<div class="altbadge"><span>⇄ Ersatz für <b>${esc(e.orig)}</b> · zählt separat</span><button class="link small" data-a="exSwapBack" data-i="${i}">Zurück</button></div>`:''}
      ${c.swap===i?`<div class="swapbox"><b class="small">Übung tauschen für heute</b><div class="chips">${altSuggestions(e.orig||e.name).map(x=>`<button data-a="exSwapPick" data-i="${i}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="minmax" style="grid-template-columns:1fr auto"><input id="swapIn" type="text" placeholder="Andere Übung eintippen" aria-label="Ersatzübung"><button class="btn sm primary" data-a="exSwapPick" data-i="${i}">Tauschen</button></div>
        <span class="muted tiny">Gerät belegt oder anders gemacht? Die Ersatzübung wird mit eigenem Verlauf gespeichert und verändert weder die Werte von ${esc(e.orig||e.name)} noch deine Vorlage.</span></div>`:''}
      ${guideHtml(e.orig&&!guideFor(e.name)?e.orig:e.name)}
      ${typeof warmupBox==='function'?warmupBox(d,i,sg,prev):''}
      ${lastBox(d,e,i,H,prev,sg)}
      ${e.sets.map((s,j)=>{const p=prev&&prev[j];return `<div class="setrow"><span class="muted">${j+1}.</span>
        <input id="w-${i}-${j}" aria-label="Gewicht Satz ${j+1}" type="text" inputmode="decimal" placeholder="${p?fmtRaw(p.w):'kg'}" value="${esc(s.w)}" data-in="set" data-i="${i}" data-j="${j}" data-f="w"><span class="muted small">kg</span>
        <input id="r-${i}-${j}" aria-label="Wiederholungen Satz ${j+1}" type="text" inputmode="numeric" placeholder="${rt[j]!=null?rt[j]:p?p.r:(targetFor(d,e.name)?repRange(targetFor(d,e.name)):'Wdh')}" value="${esc(s.r)}" data-in="set" data-i="${i}" data-j="${j}" data-f="r"><span class="muted small">Wdh</span>
        <span class="ps">${p?`zuletzt ${p.w>0?fmt1(p.w):'KG'}×${p.r}`:''}</span>
        <button class="xbtn" data-a="sRmSet" data-i="${i}" data-j="${j}" aria-label="Satz löschen">×</button></div>`}).join('')}
      <div class="rowflex"><button class="btn sm" data-a="sAddSet" data-i="${i}">+ Satz</button><button class="btn sm" data-a="exSwap" data-i="${i}">⇄ Tauschen</button><button class="btn sm" data-a="restGo" data-i="${i}">Pause ${Math.round(restFor(d,e.name)/60*10)/10} min</button><button class="xbtn" data-a="sRmEx" data-i="${i}" aria-label="Übung entfernen" title="Übung entfernen">×</button></div></section>`}).join('')}
    <p class="muted small" style="margin:0">Der Pausentimer startet automatisch, wenn du die Wiederholungen eines Satzes einträgst. Pausen: 3 min bei schweren Grundübungen, 2 min bei Isolationsübungen, 1,5 min bei Bauch. Kürzer als 90 s kostet Wiederholungen und damit Muskelaufbau. Eigene Pausen legst du in der Vorlage fest. Der Timer läuft weiter, auch wenn du die App verlässt${S_RP_HINT()}.</p>
    <button class="btn wide" data-a="sAddEx">+ Übung hinzufügen</button>
    ${tp?`<label class="check panel" for="updT"><input type="checkbox" id="updT" ${d.updT?'checked':''} data-in="updT"><span>Geänderte Übungen auch in der Vorlage „${esc(tp.name)}“ speichern</span></label>`:''}
    <p class="muted small" style="margin:0">Gerät belegt? Mit „⇄ Tauschen“ machst du die Übung heute anders, sie zählt separat. Rechts neben jedem Satz steht, was du letztes Mal geschafft hast, die grauen Zahlen im Feld sind das Ziel für heute.</p>
    <button class="btn good wide" data-a="sSave">${d.id?'Änderungen sichern':d.date===todayKey()?'Training buchen':'Für '+fmtDay(d.date)+' buchen'}</button>
    ${d.id?(c.confirmDel?`<div class="panel"><span>Dieses Training löschen?</span><div class="rowflex"><button class="btn" data-a="sDelNo">Abbrechen</button><button class="btn danger" data-a="sDelYes">Löschen</button></div></div>`:`<button class="btn danger wide" data-a="sDel">Training löschen</button>`):''}`;
  return{title:d.id?'Training bearbeiten':'Training buchen',html};
},
calendar(c){
  if(!c.month){const n=new Date();c.month=new Date(n.getFullYear(),n.getMonth(),1)}
  const m=c.month,en=S.settings.dashboard,showW=en.includes('workout'),tk=todayKey();
  const first=weekStart(m),end=new Date(m.getFullYear(),m.getMonth()+1,1);
  const byDay={};S.sessions.forEach(s=>byDay[s.date]=(byDay[s.date]||0)+1);
  const weeks=[];
  let grid=['Mo','Di','Mi','Do','Fr','Sa','So'].map(w=>`<div class="wd">${w}</div>`).join('')+`<div class="wd">Wo</div>`;
  for(let ws=first;ws<end;ws=addDays(ws,7)){
    for(let i=0;i<7;i++){
      const day=addDays(ws,i),k=ymd(day),fut=k>tk;
      grid+=`<button class="day${day.getMonth()!==m.getMonth()?' out':''}${k===tk?' today':''}" data-a="day" data-k="${k}" aria-label="${fmtDayLong(k)}"><span class="n">${day.getDate()}</span><span class="dots">${calDots(k)}</span></button>`;
    }
    if(ws>new Date()) grid+='<div></div>';
    else{const sm=weekSummary(ws);grid+=`<button class="wkbtn ${scoreCls(sm.score)}" data-a="week" data-k="${ymd(ws)}" aria-label="${weekLabel(ws)} ansehen"><span class="num">${sm.score==null?'–':sm.score+'%'}</span><small class="num">${(()=>{const p=sm.parts.filter(x=>x.r!=null);return p.filter(x=>x.st==='met').length+'/'+p.length})()}</small></button>`;weeks.push(sm)}
  }
  const html=`<div class="cal-head"><button class="btn sm" data-a="month" data-d="-1" aria-label="Vormonat">‹</button><b>${m.toLocaleDateString('de-DE',{month:'long',year:'numeric'})}</b><button class="btn sm" data-a="month" data-d="1" aria-label="Nächster Monat">›</button></div>
    <div class="calgrid">${grid}</div>
    <div class="panel">${calLegend()}
    <span class="muted tiny">Spalte „Wo“: Wochenbewertung in Prozent und erreichte Wochenziele. Antippen öffnet den Wochenrückblick. Welche Ziele zählen, stellst du unter Profil → Ziele & Plan ein.</span></div>
    <h2>Wochen in diesem Monat</h2><div class="list">${weeks.length?[...weeks].reverse().map(weekRow).join(''):'<div class="muted">Noch keine Wochen.</div>'}</div>
    <button class="btn wide" data-a="push" data-v="weekHistory">Wochen-Historie (alle Wochen)</button>`;
  return{title:'Kalender',html};
},
day(c){
  const k=c.k,d=S.days[k]||{},tg=targetsFor(k),ss=S.sessions.filter(s=>s.date===k);
  const top=`<h2>Schritte</h2><div class="list"><div><span class="grow num">${fmtInt(d.steps)} / ${fmtInt(stepGoalFor(k))}</span>${chip(stepsStatus(k))}</div>
      <div><span class="grow">Aktiv verbrannt</span><span class="num">${fmtInt(d.active)} kcal</span></div></div>
    <h2>Ernährung</h2><div class="list"><div><span class="grow">Status</span>${chip(nutrStatus(k))}</div>
      ${NUTR.map(([n,t,u])=>{const v=d[n]||0,s=nutrientStatus(tg[n],v);return `<div><span class="grow">${t}<br><span class="muted tiny">${targetText(tg[n],u)}</span></span><span class="num">${fmt1(v)} ${u}</span>${s!=='nodata'?`<i class="dot ${s}"></i>`:''}</div>`}).join('')}</div>`;
  const sdd=dayDoses(k),sx=(S.suppLog[k]||[]).filter(e=>e.did==null&&!e.skip);
  const suppHtml=S.supps.length?`<h2>Supplements</h2>${sdd.length||sx.length?`<div class="list">${sdd.map(x=>doseRow(x,k)).join('')}${sx.map(e=>{const p=S.supps.find(q=>q.id===e.pid);return p?`<div><span class="grow">${esc(p.name)} <span class="muted small">zusätzlich · ${qtyTxt(p,e.qty)} · ${e.t||''}</span></span></div>`:''}).join('')}</div>`:'<div class="panel muted small">An diesem Tag war nichts geplant.</div>'}`:'';
  const html=suppHtml+`<h2>Krafttraining</h2><div class="list">
      ${ss.map(s=>`<button class="rowbtn" data-a="editSession" data-id="${s.id}"><span class="grow"><b>${esc(s.title)}</b><br><span class="muted small">${esc(s.exercises.map(e=>e.name).join(' · '))}</span></span><span class="muted">›</span></button>`).join('')||'<div class="muted">Kein Training gebucht</div>'}
      <div><span class="grow">Wochenpensum</span><span class="num">${wCount(weekStart(parseYmd(k)))} / ${wTarget()}</span></div></div>
    ${S.templates.length?`<details><summary>Training an diesem Tag buchen</summary><div class="list">${S.templates.map(t=>`<button class="rowbtn" data-a="startSession" data-id="${t.id}" data-k="${k}"><span class="grow">${esc(t.name)}</span><span class="muted">›</span></button>`).join('')}</div></details>`:''}
    <details><summary>Werte manuell eintragen</summary><div style="display:flex;flex-direction:column;gap:8px">
      <label class="field" for="man-weight">Gewicht (kg)<input id="man-weight" type="text" inputmode="decimal" value="${fmtWRaw(S.body[k]?.weight)}" data-in="manualW" data-k="${k}"></label>
      ${[['steps','Schritte'],['active','Aktive kcal'],['resting','Ruheenergie kcal'],...NUTR.map(([n,t,u])=>[n,`${t} (${u})`])].map(([f,t])=>`<label class="field" for="man-${f}">${t}<input id="man-${f}" type="text" inputmode="decimal" value="${fmtRaw(d[f])}" data-in="manual" data-k="${k}" data-f="${f}"></label>`).join('')}
      <span class="muted tiny">Für Tage ohne Sync oder zum Korrigieren.</span></div></details>`;
  return{title:fmtDay(k),sub:fmtDayLong(k),top,html};
},
planImport(c){
  const html=`<div class="panel"><span class="small">Füge deinen Plan als Text ein: Eine Überschrift pro Einheit, darunter je Zeile <b>Nr. · Übung · Sätze · Wdh.</b> Wiederholungsbereiche wie 6–10 werden erkannt. Gibt es schon eine Vorlage mit demselben Namen, wird sie ersetzt.</span>
    <button class="btn sm" data-a="planMine">Meinen Plan (Torso/Limbs) einsetzen</button>
    <label class="field" for="planbox">Trainingsplan<textarea id="planbox" style="min-height:220px" placeholder="Dienstag – Torso A&#10;1  Schrägbank Kurzhantel  2  6–10&#10;2  Latzug breit  2  6–10"></textarea></label>
    <button class="btn" data-a="planPreview">Vorschau</button></div>
    ${c.preview?`<h2>Vorschau</h2>${c.preview.length?c.preview.map(t=>`<div class="panel"><b>${esc(t.name)}</b><span class="small muted">${t.exercises.map(e=>`${esc(e.name)} · ${e.sets} × ${repRange(e)}`).join('<br>')}</span></div>`).join('')+`<button class="btn primary wide" data-a="planSave">${c.preview.length} Vorlagen speichern</button>`:'<p class="muted">Im Text wurde kein Plan erkannt.</p>'}`:''}`;
  return{title:'Plan einfügen',html};
},
body(c){
  const ms=S.settings.measures,goals=S.settings.measureGoals||{},lk=lastBodyEntry();
  if(!ms.includes(c.m))c.m=ms.find(m=>mEntries(m).length)||ms[0];
  const rows=ms.map(m=>{const e=mEntries(m),l=e[e.length-1],pr=e[e.length-2],f=e[0];return{m,e,l,dl:l&&pr?l.v-pr.v:null,df:l&&f&&e.length>1?l.v-f.v:null,dir:mDir(m)}});
  const sel=rows.find(r=>r.m===c.m),u=mUnit(c.m||'');
  const pts=sel?sel.e.slice(-24).map(x=>({label:parseYmd(x.k).toLocaleDateString('de-DE',{day:'numeric',month:'short'}),v:x.v})):[];
  const gl=Object.keys(goals).filter(m=>ms.includes(m));
  const top=`<div class="panel"><div class="rowflex"><b>Übersicht</b><span class="muted small">${lk?'Letzte Messung: '+fmtDay(lk):'Noch keine Messung'}</span></div>
      <div style="overflow-x:auto"><table class="mtab"><thead><tr><th>Maß</th><th>Aktuell</th><th>zur letzten</th><th>seit Start</th><th></th></tr></thead><tbody>
      ${rows.map(r=>!r.e.length?`<tr class="${r.m===c.m?'sel':''}" data-a="bmSel" data-m="${esc(r.m)}"><td><b>${esc(r.m)}</b></td><td colspan="4" class="muted small">noch nicht gemessen · Messstelle ›</td></tr>`:`<tr class="${r.m===c.m?'sel':''}" data-a="bmSel" data-m="${esc(r.m)}"><td><b>${esc(r.m)}</b>${goals[r.m]!=null?`<br><span class="tiny muted">Ziel ${fmt1(goals[r.m])}</span>`:''}</td><td><b>${fmt1(r.l.v)}</b> <span class="tiny muted">${mUnit(r.m)}</span></td>
        <td class="${dCls(r.dl,r.dir)}">${dTxt(r.dl)}</td><td class="${dCls(r.df,r.dir)}">${dTxt(r.df)}</td><td>${spark(r.e.slice(-10).map(x=>x.v),r.dir)}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Trag unten deine erste Messung ein.</td></tr>'}</tbody></table></div>
      <span class="muted tiny"><span class="pos">Grün</span> = in die gewünschte Richtung, <span class="neg">rot</span> = entgegen. Mit Ziel gilt die Richtung zum Ziel, sonst: Taille, Bauch, Hüfte, Körperfett sinken; Brust, Oberarm, Wade steigen. Zeile antippen für den Verlauf und die Messstelle.</span></div>
    ${sel&&!sel.e.length?`<div class="panel"><div class="rowflex"><b>${esc(c.m)}</b><span class="muted small">noch nicht gemessen</span></div>
      <div class="fc"><span class="tiny"><b>So misst du ${esc(c.m)}</b></span><span class="small">${esc(howto(c.m))}</span></div></div>`:''}
    ${sel&&sel.e.length?`<div class="panel chart"><div class="rowflex"><b>${esc(c.m)}</b><span class="muted small">${sel.e.length} Messung${sel.e.length===1?'':'en'}</span></div>
      <div class="kpis"><div class="kpi"><b>${fmt1(sel.l.v)}</b><span>${u} · ${fmtDay(sel.l.k)}${sel.l.t?' '+sel.l.t:''}</span></div>
        <div class="kpi"><b class="${dCls(sel.dl,sel.dir)}">${dTxt(sel.dl)}</b><span>${u} seit letzter Messung</span></div>
        <div class="kpi"><b class="${dCls(sel.df,sel.dir)}">${dTxt(sel.df)}</b><span>${u} seit ${fmtDay(sel.e[0].k)}</span></div></div>
      ${lineChart(pts,u)}
      <div class="fc"><span class="tiny"><b>So misst du ${esc(c.m)}</b></span><span class="small">${esc(howto(c.m))}</span></div></div>`:''}
    <h2>Ziele <span class="muted" style="text-transform:none;letter-spacing:0">(freiwillig)</span></h2><div class="panel">
      ${gl.map(m=>{const g=mGoalProgress(m);return `<div class="goalrow"><span><b>${esc(m)}</b> <span class="muted small">Ziel ${fmt1(goals[m])} ${mUnit(m)}</span></span>
        <span class="small ${g&&g.met?'pos':''}">${g?(g.met?'erreicht':`noch ${fmt1(Math.abs(g.left))} ${mUnit(m)}`):'noch keine Messung'}</span>
        <button class="xbtn" data-a="bmGoalDel" data-m="${esc(m)}" aria-label="Ziel ${esc(m)} entfernen">×</button>${g?bar(g.p,g.met?'good':'k-body'):''}</div>`}).join('')}
      ${c.addGoal?`<div class="minmax" style="grid-template-columns:1fr 1fr"><label class="field" for="bgM">Maß<select id="bgM" style="font:inherit;color:var(--fg);background:var(--surface-2);border:0;border-radius:10px;padding:9px 10px">${ms.filter(m=>goals[m]==null).map(m=>`<option ${m===c.m?'selected':''}>${esc(m)}</option>`).join('')}</select></label>
          <label class="field" for="bgV">Zielwert<input id="bgV" type="text" inputmode="decimal" placeholder="z. B. 85"></label></div>
        <div class="rowflex"><button class="btn sm" data-a="bmGoalCancel">Abbrechen</button><button class="btn sm primary" data-a="bmGoalSave">Ziel speichern</button></div>`
        :`<button class="btn sm" data-a="bmGoalAdd">+ Ziel hinzufügen</button>${gl.length?'':'<span class="muted tiny">Ziele sind optional. Der Verlauf funktioniert auch ohne.</span>'}`}</div>`;
  const log=Object.keys(S.body).filter(k=>ms.some(m=>S.body[k][m]!=null)).sort().reverse();
  const html=`<h2>Neue Messung</h2><div class="panel"><label class="field" for="bWhen">Datum und Uhrzeit<input id="bWhen" type="datetime-local" max="${nowLocal()}" value="${nowLocal()}"></label>
      <div class="grid2">${ms.map((x,i)=>`<label class="field" for="bm-${i}"><span><b style="color:var(--fg)">${esc(x)}</b> (${mUnit(x)})</span><input id="bm-${i}" type="text" inputmode="decimal" placeholder="${mEntries(x).length?'zuletzt '+fmtRaw(mEntries(x).slice(-1)[0].v):mUnit(x)}"></label>`).join('')}</div>
      <span class="muted tiny">Wo genau du misst: Maß oben in der Übersicht antippen, dann steht die Anleitung beim Verlauf.</span>
      <button class="btn primary" data-a="saveBody">Messung speichern</button><span class="muted tiny">Nur ausgefüllte Felder werden gespeichert.</span></div>
    <details class="fold"><summary><span class="grow"><b>Grundregeln fürs Messen</b></span></summary><div class="fb"><ul class="steps-guide small" style="padding-left:18px;margin:0">
      <li>Morgens messen, nach dem Toilettengang und vor dem Essen und Training.</li><li>Ohne Kleidung oder in dünner Unterwäsche, vor einem Spiegel.</li>
      <li>Band waagerecht anlegen, es liegt an, schneidet aber nicht ein.</li><li>Bei Armen und Beinen immer dieselbe Seite messen, am besten rechts.</li>
      <li>Jedes Maß zweimal messen und den Mittelwert eintragen.</li><li>Alle 1–2 Wochen messen reicht. Tägliche Werte schwanken zu stark.</li></ul></div></details>
    ${fold('bdLog','Protokoll',`${log.length} Messung${log.length===1?'':'en'}`,`<div class="list flat">${log.length?log.slice(0,40).map(k=>{const b=S.body[k],mt=b.mt||{},times=[...new Set(ms.filter(m=>b[m]!=null).map(m=>mt[m]).filter(Boolean))];
      return `<div><span class="grow"><b>${fmtDayLong(k)}</b>${times.length?` <span class="muted small">· ${times.join(', ')} Uhr</span>`:''}<br><span class="muted tiny">${ms.filter(m=>b[m]!=null).map(m=>`${esc(m)} ${fmt1(b[m])}`).join(' · ')}</span></span><button class="xbtn" data-a="delBody" data-k="${k}" data-f="measures" aria-label="Messung löschen">×</button></div>`}).join(''):'<div class="muted">Noch keine Messungen.</div>'}</div>`)}
    ${fold('bdMs','Maße verwalten',`${ms.length} Maße`,`<div class="list flat">${ms.map(m=>`<div><span class="grow">${esc(m)} <span class="muted">(${mUnit(m)})</span></span><button class="xbtn" data-a="rmMeasure" data-m="${esc(m)}" aria-label="${esc(m)} entfernen">×</button></div>`).join('')}
      <div><input id="newMeasure" type="text" placeholder="Neues Maß, z. B. Unterarm" aria-label="Neues Maß"><button class="btn sm" data-a="addMeasure">Hinzufügen</button></div></div>`)}`;
  return{title:'Körpermaße',top,html};
},
weekHistory(){
  const ws=allWeeks().map(w=>weekSummary(w)),scored=ws.filter(w=>w.score!=null);
  const avg=scored.length?Math.round(scored.reduce((a,w)=>a+w.score,0)/scored.length):null,best=scored.reduce((a,w)=>!a||w.score>a.score?w:a,null);
  const defs=ws.filter(w=>w.defTotal!=null),fat=defs.reduce((a,w)=>a+w.defTotal,0)/KCAL_PER_KG;
  const html=`${ws.length?`<div class="panel"><div class="kpis">
      <div class="kpi"><b class="${scoreCls(avg)}">${avg==null?'–':avg+' %'}</b><span>Ø Bewertung</span></div>
      <div class="kpi"><b>${best?weekLabel(best.ws):'–'}</b><span>beste Woche${best?' · '+best.score+' %':''}</span></div>
      <div class="kpi"><b class="${fat>=0?'pos':'neg'}">${defs.length?(Math.abs(fat)<1?fmtInt(Math.abs(fat)*1000)+' g':fmt1(Math.abs(fat))+' kg'):'–'}</b><span>Körperfett ${fat>=0?'verbrannt':'zugelegt'} (geschätzt)</span></div></div>
      <span class="muted tiny">Über ${ws.length} Wochen. Antippen öffnet den Wochenrückblick.</span></div>
    <div class="list">${ws.map(weekRow).join('')}</div>`:'<div class="panel muted">Noch keine Daten.</div>'}`;
  return{title:'Wochen-Historie',html};
},
week(c){
  const ws=parseYmd(c.k),sm=weekSummary(ws),en=S.settings.dashboard,tk=todayKey();
  const byDay={};S.sessions.forEach(x=>byDay[x.date]=(byDay[x.date]||0)+1);
  const DG=activeGoals('day');
  const days=`<div style="overflow-x:auto"><table class="tbl gtbl"><thead><tr><th>Tag</th>${DG.map(g=>`<th title="${g.name}"><span class="gdot sm a-${g.area}">${g.icon()}</span></th>`).join('')}<th title="Training">${ICON.workout}</th></tr></thead><tbody>
    ${sm.keys.map((k,i)=>{const fut=k>tk;return `<tr class="click" data-a="day" data-k="${k}"><td>${WD[i]} <span class="muted small">${parseYmd(k).getDate()}.</span></td>
      ${DG.map(g=>`<td>${fut?'':`<i class="dot ${g.day(k).st}" title="${g.name}: ${ST_LBL[g.day(k).st]}"></i>`}</td>`).join('')}<td>${byDay[k]?byDay[k]+'×':''}</td></tr>`}).join('')}</tbody></table></div>
    <span class="muted tiny">${DG.map(g=>g.name).join(' · ')} · Training gebucht</span>`;
  const html=`${checkinHtml(sm.ws||weekStart(parseYmd(c.k)))}${weekSummaryHtml(sm)}<h2>Ziele pro Tag</h2><div class="panel">${days}</div>
    <h2>Energiebilanz</h2><div class="panel">${deficitTable(sm.rows,true)}</div>
    <div class="rowflex"><button class="btn sm" data-a="weekNav" data-d="-7">‹ Vorwoche</button>${addDays(ws,7)<=new Date()?'<button class="btn sm" data-a="weekNav" data-d="7">Nächste Woche ›</button>':''}</div>`;
  return{title:weekLabel(ws),sub:weekRange(ws),html};
},
records(){
  const {best,events}=allRecords(),list=Object.values(best).sort((a,b)=>b.date.localeCompare(a.date));
  const html=`<div class="panel small muted">Eine Medaille gibt es, wenn du bei einer Übung dein bisher bestes geschätztes Maximalgewicht übertriffst. Es wird aus Gewicht × Wiederholungen berechnet (Epley-Formel), so zählen auch mehr Wiederholungen mit gleichem Gewicht.</div>
    <h2>Medaillen</h2>${events.length?`<div class="list">${[...events].reverse().map(r=>`<button class="rowbtn" data-a="editSession" data-id="${r.sid}"><span class="medal" style="width:auto"><span class="disc" style="width:40px;height:40px">${ICON.workout}</span></span><span class="grow"><b>${esc(r.name)}</b><br><span class="muted small">${fmtDayLong(r.date)} · ${fmt1(r.w)} kg × ${r.r}</span></span><span class="num small pos">+${fmt1(r.gain)} kg</span></button>`).join('')}</div>`:'<div class="panel muted">Noch keine Medaillen. Die erste Buchung einer Übung legt den Startwert fest.</div>'}
    <h2>Bestwerte je Übung</h2><div class="list">${list.length?list.map(b=>`<div><span class="grow"><b>${esc(b.name)}</b><br><span class="muted small">${fmt1(b.w)} kg × ${b.r} · ${fmtDay(b.date)}</span></span><span class="num">≈ ${fmt1(b.v)} kg</span></div>`).join(''):'<div class="muted">Noch keine Trainings mit Gewicht.</div>'}</div>`;
  return{title:'Bestleistungen',html};
},
photos(c){
  const sel=c.sel||[],a=PHOTOS.find(p=>p.id===sel[0]),b=PHOTOS.find(p=>p.id===sel[1]);
  const pair=[a,b].filter(Boolean).sort((x,y)=>x.date.localeCompare(y.date));
  const html=`<div class="panel"><label class="field" for="photoDate">Datum des Fotos<input id="photoDate" type="date" max="${todayKey()}" value="${todayKey()}"></label>
      <label class="btn primary" for="photoInput" style="cursor:pointer">Foto hinzufügen</label><input id="photoInput" type="file" accept="image/*" hidden>
      <span class="muted tiny">Fotos bleiben nur auf diesem iPhone und sind nicht im Text-Backup enthalten.</span></div>
    ${pair.length===2?`<h2>Vergleich</h2><div class="panel"><div class="compare">${pair.map(p=>`<figure><img src="${p.data}" alt="Fortschrittsfoto vom ${fmtDay(p.date)}"><figcaption>${fmtDay(p.date)}${latestWeightAt(p.date)?' · '+fmt1(latestWeightAt(p.date))+' kg':''}</figcaption></figure>`).join('')}</div>
      <span class="muted tiny">${Math.round((parseYmd(pair[1].date)-parseYmd(pair[0].date))/864e5)} Tage dazwischen</span></div>`:''}
    <h2>Alle Fotos</h2>${PHOTOS.length?`<p class="muted small" style="margin:0">Zwei Fotos antippen, um sie zu vergleichen.</p><div class="photos">${PHOTOS.map(p=>`<button class="${sel.includes(p.id)?'sel':''}" data-a="photoSel" data-id="${p.id}" aria-label="Foto vom ${fmtDay(p.date)}"><img src="${p.data}" alt=""><span>${fmtDay(p.date)}</span></button>`).join('')}</div>
      ${sel.length?`<div class="rowflex"><button class="btn sm" data-a="photoClear">Auswahl aufheben</button>${c.confirmDel?`<button class="btn sm danger" data-a="photoDelYes">Wirklich löschen</button>`:`<button class="btn sm danger" data-a="photoDel">${sel.length} löschen</button>`}</div>`:''}`:'<div class="panel muted">Noch keine Fotos.</div>'}`;
  return{title:'Fortschrittsfotos',html};
},
profile(c){
  const p=S.profile,w=latestWeight(),b=bmiVal(),a=ageYears(),bf=bodyFat(),f=goalForecast(),bmr=curBMR();
  const prim=bf[0];
  let goal='';const pl=activePlan();
  if(pl&&pl.targetW&&w&&pl.origin&&pl.origin.w){const st0=pl.origin.w,total=pl.targetW-st0,doneKg=w.v-st0,prog=total?doneKg/total:1;
    goal=`<div class="panel"><div class="rowflex"><b>Ziel: ${fmt1(pl.targetW)} kg</b><span class="muted small">noch ${fmt1(Math.abs(pl.targetW-w.v))} kg</span></div>
      ${bar(Math.max(0,Math.min(1,prog)),prog>=1?'good':'',true)}<span class="muted tiny">Start ${fmt1(st0)} kg am ${fmtDay(pl.origin.start)} · bisher ${doneKg>0?'+':''}${fmt1(doneKg)} kg</span></div>`}
  const top=`<div class="panel"><div class="kpis">
      <div class="kpi"><b>${w?fmtW(w.v):'–'}</b><span>kg${w?' · '+fmtDay(w.k):''}</span></div>
      <div class="kpi"><b>${b?fmt1(b):'–'}</b><span>BMI${b?' · '+bmiCat(b)[0]:''}</span></div>
      <div class="kpi"><b>${prim?fmt1(prim.v)+' %':'–'}</b><span>Körperfett${prim?' · '+bfCat(prim.v,p.sex):''}</span></div></div>
      <div class="kpis"><div class="kpi"><b>${a??'–'}</b><span>Jahre</span></div>
      <div class="kpi"><b>${p.height?fmtInt(p.height):'–'}</b><span>cm Größe</span></div>
      <div class="kpi"><b>${bmr?fmtInt(bmr):'–'}</b><span>kcal Grundumsatz*</span></div></div>
      ${b?`<div class="bmiwrap" aria-label="BMI ${fmt1(b)} auf der Skala von 15 bis 35"><div class="bmi"><i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i></div><span class="bmimark" style="left:${Math.max(1,Math.min(99,(b-15)/20*100))}%"></span></div><div class="scale tiny muted"><span style="left:0">15</span><span style="left:17.5%">18,5</span><span style="left:50%">25</span><span style="left:75%">30</span><span style="left:100%">35</span></div>`:''}
      <span class="muted tiny">*${S.settings.bmr?'Eigener Wert':'Automatisch nach Mifflin-St Jeor aus Gewicht, Größe, Alter und Geschlecht'}. Gilt an Tagen ohne Ruhe-kcal aus Apple Health.</span></div>
    ${(()=>{const t=weightTrend(60);return t.length>=2?`<div class="panel"><div class="rowflex"><span>Trendgewicht <span class="muted tiny">(geglättet)</span></span><b class="num">${fmt1(t[t.length-1].ema)} kg</b></div><span class="muted tiny">Tägliche Schwankungen durch Wasser und Essen werden herausgerechnet. Den Verlauf siehst du unter Statistik → Gewicht.</span></div>`:''})()}
    <h2>Ziel & Plan</h2>${goal}${planCard(true)}${activePlan()?'':''}<div class="btnrow"><button class="btn primary" data-a="push" data-v="goals">${activePlan()?'Ziel oder Tempo ändern':'Ziel festlegen'}</button>${activePlan()&&activePlan().start?'<button class="btn" data-a="push" data-v="planTrack">Verlauf</button>':''}</div>
    <h2>Körperfett</h2><div class="list">${bf.length?bf.map((x,i)=>`<div><span class="grow"><b>${x.method}</b>${i===0?' <span class="chip st-met" style="padding:0 6px">Hauptwert</span>':''}<br><span class="muted tiny">${x.note}</span></span><b class="num">${fmt1(x.v)} %</b></div>`).join(''):'<div class="muted">Noch nicht berechenbar.</div>'}
      ${bfMissing().length?`<div class="small muted">Für die genaue Umfang-Methode fehlt: ${bfMissing().join(', ')}. Umfänge trägst du in der Kachel „Körpermaße“ auf dem Dashboard ein.</div>`:''}</div>`;
  const html=`<div class="list"><button class="rowbtn" data-a="push" data-v="photos"><span class="grow"><b>Fortschrittsfotos</b><br><span class="muted small">${PHOTOS.length?PHOTOS.length+' Fotos · zuletzt '+fmtDay(PHOTOS[0].date):'Fotos mit Datum ablegen und vergleichen'}</span></span><span class="muted">›</span></button></div>
    <h2>Gewicht eintragen</h2><div class="panel"><div class="minmax" style="grid-template-columns:1fr auto"><input id="pfWeight" type="text" inputmode="decimal" placeholder="${w?fmtWRaw(w.v):'kg'}" aria-label="Gewicht heute in kg"><button class="btn primary" data-a="pfSaveWeight">Speichern</button></div>
      <span class="muted tiny">Wird für heute gespeichert. Gewicht aus Apple Health (Kurzbefehl) und aus Statistik → Gewicht wird automatisch übernommen.</span></div>
    <h2>Profil</h2><div class="panel">
      <label class="field" for="pfName">Name (für den Profilkreis)<input id="pfName" type="text" value="${esc(p.name)}" data-in="prof" data-f="name"></label>
      <div class="field">Geschlecht (für Körperfett und Grundumsatz)<div class="sexsel"><button class="btn sm ${p.sex==='m'?'primary':''}" data-a="pfSex" data-s="m">männlich</button><button class="btn sm ${p.sex==='w'?'primary':''}" data-a="pfSex" data-s="w">weiblich</button></div></div>
      <label class="field" for="pfHeight">Größe in cm<input id="pfHeight" type="text" inputmode="numeric" value="${p.height??''}" data-in="prof" data-f="height"></label>
      <label class="field" for="pfBirth">Geburtsdatum<input id="pfBirth" type="date" max="${todayKey()}" value="${p.birth??''}" data-in="prof" data-f="birth"></label>
      <span class="muted tiny">Alle Werte sind Schätzungen und ersetzen keine ärztliche Untersuchung.</span></div>
    ${fold('mBmr','Grundumsatz',curBMR()?`${fmtInt(curBMR())} kcal · ${bmrSrc()}`:'Profil ergänzen',`${bmrLine()}<span class="small">Wird automatisch nach Mifflin-St Jeor aus deinem aktuellen Gewicht, Größe, Alter und Geschlecht berechnet und passt sich bei jeder Wiegung an.</span>
      <label class="field" for="bmr">Eigener Wert (optional, überschreibt die Berechnung)<input id="bmr" type="text" inputmode="numeric" placeholder="${estBMR()?'automatisch: '+fmtInt(estBMR()):'z. B. 1750'}" value="${S.settings.bmr??''}" data-in="bmr"></label><span class="muted tiny">Leer lassen = automatisch. Sind Ruhe-kcal aus Apple Health da, zählen an diesen Tagen die gemessenen Werte.</span>`)}`;
  return{title:'Profil',top,html};
},
stats(c){
  const segs=[['weight','Gewicht'],['sport','Kraft']];
  let html=c.noSeg?'':`<div class="seg" role="tablist">${segs.map(([k,t])=>`<button class="${c.seg===k?'on':''}" data-a="seg" data-s="${k}">${t}</button>`).join('')}</div>`;
  const perSel=`<div class="seg">${[['week','Wöchentlich'],['month','Monatlich'],['year','Jährlich']].map(([k,t])=>`<button class="${c.per===k?'on':''}" data-a="per" data-p="${k}">${t}</button>`).join('')}</div>`;
  const bodyRows=Object.keys(S.body).sort().reverse();
  if(!['weight','sport'].includes(c.seg))c.seg='weight';
  if(c.seg==='weight'){
    const pts=series(bodyRows.filter(k=>S.body[k].weight).map(k=>({k,v:S.body[k].weight})),c.per);
    html+=planCard(false)+`<div class="panel chart"><b>Trend · letzte 120 Tage</b>${trendChart(weightTrend(120))}<span class="muted tiny">Punkte = einzelne Wiegungen, Linie = geglätteter Trend. Der Trend zeigt die echte Entwicklung ohne tägliche Wasserschwankungen.</span></div>`;
    html+=perSel+`<div class="panel chart">${trendKpis(pts,'kg',true)}${lineChart(pts,'kg')}<span class="muted tiny">Durchschnitt aller Wiegungen pro ${c.per==='week'?'Woche':c.per==='month'?'Monat':'Jahr'}.</span></div>
      <h2>Gewicht eintragen</h2><div class="panel"><div class="minmax" style="grid-template-columns:1fr 1fr"><label class="field" for="wDate">Datum<input id="wDate" type="date" value="${todayKey()}"></label>
      <label class="field" for="wVal">Gewicht (kg)<input id="wVal" type="text" inputmode="decimal" placeholder="${latestWeight()?fmtRaw(latestWeight().v):'kg'}"></label></div>
      <button class="btn primary" data-a="saveWeight">Speichern</button><span class="muted tiny">Oder automatisch per Kurzbefehl aus Apple Health.</span></div>
      <h2>Einträge</h2><div class="list">${bodyRows.filter(k=>S.body[k].weight).slice(0,20).map(k=>`<div><span class="grow">${fmtDay(k)}</span><b class="num">${fmtW(S.body[k].weight)} kg</b><button class="xbtn" data-a="delBody" data-k="${k}" data-f="weight" aria-label="Eintrag löschen">×</button></div>`).join('')||'<div class="muted">Noch keine Einträge.</div>'}</div>`;
  }else if(c.seg==='body'){
    const ms=S.settings.measures; if(!ms.includes(c.m)) c.m=ms[0];
    const m=c.m,u=mUnit(m||''),lower=/taille|bauch|hüfte|fett/i.test(m||'');
    const pts=m?series(bodyRows.filter(k=>S.body[k][m]!=null).map(k=>({k,v:S.body[k][m]})),c.per):[];
    html+=`<div class="chips">${ms.map(x=>`<button class="${x===m?'on':''}" data-a="pickM" data-m="${esc(x)}">${esc(x)}</button>`).join('')}</div>${perSel}
      ${m?`<div class="panel chart"><b>${esc(m)}</b>${trendKpis(pts,u,lower)}${lineChart(pts,u)}
        <div class="fc"><span class="tiny"><b>So misst du ${esc(m)}</b></span><span class="small">${esc(howto(m))}</span></div></div>`:''}
      <details><summary>Grundregeln fürs Messen</summary><ul class="steps-guide small" style="padding-left:18px;margin:0">
        <li>Morgens messen, nach dem Toilettengang und vor dem Essen und Training.</li>
        <li>Ohne Kleidung oder in dünner Unterwäsche, vor einem Spiegel.</li>
        <li>Band waagerecht anlegen, es liegt an, schneidet aber nicht ein.</li>
        <li>Bei Armen und Beinen immer dieselbe Seite messen, am besten rechts.</li>
        <li>Jedes Maß zweimal messen und den Mittelwert eintragen.</li>
        <li>Alle 1–2 Wochen messen reicht. Tägliche Werte schwanken zu stark.</li></ul></details>
      <h2>Maße eintragen</h2><div class="panel"><label class="field" for="mDate">Datum<input id="mDate" type="date" value="${todayKey()}"></label>
      ${ms.map((x,i)=>`<label class="field" for="m-${i}"><span><b style="color:var(--fg)">${esc(x)}</b> (${mUnit(x)})</span><span class="tiny">${esc(howto(x))}</span><input id="m-${i}" type="text" inputmode="decimal" placeholder="${latestMeasure(x)?fmtRaw(latestMeasure(x).v):mUnit(x)}"></label>`).join('')}
      <button class="btn primary" data-a="saveMeasures">Speichern</button><span class="muted tiny">Leere Felder werden nicht überschrieben. Weitere Maße legst du unter „Einstellungen“ an.</span></div>
      <h2>Einträge</h2><div class="list">${bodyRows.filter(k=>ms.some(x=>S.body[k][x]!=null)).slice(0,15).map(k=>`<div><span class="grow">${fmtDay(k)}<br><span class="muted tiny">${ms.filter(x=>S.body[k][x]!=null).map(x=>`${esc(x)} ${fmt1(S.body[k][x])}`).join(' · ')}</span></span><button class="xbtn" data-a="delBody" data-k="${k}" data-f="measures" aria-label="Maße löschen">×</button></div>`).join('')||'<div class="muted">Noch keine Einträge.</div>'}</div>`;
  }else{
    if(!S.templates.length) return{title:'Statistik',html:html+'<p class="muted">Lege zuerst unter Krafttraining eine Vorlage an.</p>'};
    if(!S.templates.some(t=>t.id===c.t)) c.t=S.templates[0].id;
    const t=S.templates.find(x=>x.id===c.t),ss=S.sessions.filter(x=>x.templateId===t.id);
    const overall=series(ss.map(x=>{const a=x.exercises.map(exerciseAvg).filter(v=>v!=null);return{k:x.date,v:a.length?a.reduce((p,q)=>p+q,0)/a.length:null}}),c.per);
    const cnt=series(ss.map(x=>({k:x.date,v:1})),c.per);
    html+=`<div class="chips">${S.templates.map(x=>`<button class="${x.id===t.id?'on':''}" data-a="pickT" data-t="${x.id}">${esc(x.name)}</button>`).join('')}</div>${perSel}
      <div class="panel chart"><b>Ø Gewicht „${esc(t.name)}“</b><span class="muted tiny">Mittelwert aller Sätze mit Gewicht, über alle Übungen der Vorlage. ${ss.length} Trainings gebucht.</span>${trendKpis(overall,'kg',false)}${lineChart(overall,'kg')}</div>
      <h2>Übungen</h2>${t.exercises.map(e=>{const pts=series(ss.map(x=>{const ex=x.exercises.find(y=>norm(y.name)===norm(e.name));return{k:x.date,v:ex?exerciseAvg(ex):null}}),c.per);
        return `<div class="panel chart"><b>${esc(e.name)}</b>${pts.length?trendKpis(pts,'kg',false)+lineChart(pts,'kg'):'<span class="muted small">Keine Gewichte eingetragen (z. B. Körpergewichtsübung).</span>'}</div>`}).join('')}`;
  }
  return{title:'Statistik',html};
},
sync(c){
  const name=S.settings.shortcut;
  const top=(c.msg?`<div class="panel" style="background:var(--good-soft)"><b>Übernommen</b><span class="small">${c.msg}</span></div>`:'')
    +(c.err?`<div class="panel" style="border:2px solid var(--bad)"><b class="st-missed">Nicht übernommen</b><span class="small">${c.err}</span></div>`:'');
  const html=`<div class="panel"><b>Daten aus Apple Health holen</b>
      <span class="muted small">Schritte und aktive kcal kommen aus der Fitness-App, Nährwerte aus FatSecret. Ein Kurzbefehl liest sie aus Apple Health und kopiert sie.</span>
      <a class="btn primary" href="shortcuts://run-shortcut?name=${encodeURIComponent(name)}" data-a="markSync">1 · Kurzbefehl „${esc(name)}“ starten</a>
      <span class="muted tiny">Danach oben links auf „◀ FitDash“ tippen, um zurückzukommen.</span>
      <button class="btn" data-a="pasteClip">2 · Daten einfügen</button>
      <label class="field" for="pastebox">Oder hier lang drücken und „Einsetzen“ wählen
      <textarea id="pastebox" placeholder="FITDASH&#10;datum: ${todayKey()}&#10;schritte: 8234&#10;…"></textarea></label>
      <button class="btn sm" data-a="importBox">Text übernehmen</button></div>
    <button class="btn wide" data-a="manualToday">Heute manuell eintragen</button>
    <details class="fold"><summary><span class="grow"><b>Kurzbefehl einrichten</b><span class="fsub">einmalig, ca. 10 Minuten</span></span></summary><div class="fb">${GUIDE()}</div></details>
    <details class="fold"><summary><span class="grow"><b>FatSecret mit Apple Health verbinden</b></span></summary><div class="fb"><ol class="steps-guide">
      <li>FatSecret öffnen und zu <b>Ich</b> bzw. <b>Profil</b> gehen, dann <b>Einstellungen</b> öffnen.</li>
      <li><b>Apple Health</b> bzw. <b>Health-App</b> wählen und das Schreiben von Ernährungsdaten erlauben.</li>
      <li>Prüfen: In der Health-App unter <b>Ernährung → Protein</b> sollte FatSecret als Quelle stehen.</li></ol></div></details>
    ${S.lastImport&&S.lastImport.days?(()=>{const L=S.lastImport,ks=Object.keys(L.days).sort(),v=x=>x==null?'<span class="muted">–</span>':fmtInt(x);
      return fold('syDays','Was kam beim letzten Sync an?',`${new Date(L.t).toLocaleString('de-DE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · ${ks.length} Tag${ks.length===1?'':'e'}`,`<div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Tag</th><th>Schritte</th><th>Aktiv</th><th>Ruhe</th><th>kcal</th>${ks.some(k=>L.days[k].sleep!=null)?'<th>Schlaf</th>':''}</tr></thead><tbody>${ks.map(k=>{const o=L.days[k];return `<tr><td>${fmtDay(k)}</td><td class="num">${v(o.steps)}</td><td class="num">${v(o.active)}</td><td class="num">${v(o.resting)}</td><td class="num">${v(o.kcal)}</td>${ks.some(k=>L.days[k].sleep!=null)?`<td class="num">${o.sleep!=null?fmt1(o.sleep)+' h':'<span class="muted">–</span>'}</td>`:''}</tr>`}).join('')}</tbody></table></div>
      ${(()=>{const ls=String(L.raw||'').split(/\r?\n/).filter(x=>/^\s*schlaf/i.test(x));return `<div class="panel" style="padding:8px 10px"><b class="small">Schlaf-Zeilen im Sync</b>${ls.length?`<pre class="mono" style="font-size:11px;margin:4px 0 0">${esc(ls.join('\n'))}</pre>`:'<span class="small st-pending">Keine Zeile „schlaf:“ angekommen. Der Schlaf-Block im Kurzbefehl läuft nicht oder hängt nicht an „daten“.</span>'}</div>`})()}<span class="muted tiny">${L.blocks} Blöcke, ${fmtInt(L.len||0)} Zeichen${L.bad?` · <b>${L.bad} Blöcke mit unlesbarem Datum übersprungen</b>`:''}. Steht hier nur ein Tag, schickt der Kurzbefehl nur heute (oder das Datum im Text ist immer das heutige).</span>${ks.some(k=>(L.days[k].active||0)>2500||(L.days[k].resting||0)>3500)?'<span class="small st-missed"><b>Auffällig hohe Energiewerte.</b> Wahrscheinlich rechnet „Statistik berechnen“ über mehrere Tage zusammen (z. B. Zeitraum start bis ende) und schreibt die Summe auf einen Tag. Für mehrere Tage: Gruppieren nach Tag und Mit jedem Objekt wiederholen (Anleitung Teil 4).</span>':''}`)})():''}
    ${S.lastImport?fold('syDiag','Schritte stimmen nicht?',`Letzter Import ${new Date(S.lastImport.t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}${S.lastImport.steps?` · ${fmtInt(S.lastImport.steps.v)} Schritte`:''}`,`<ol class="steps-guide small">
      <li>Öffne die <b>Health-App → Schritte</b>. Steht dort derselbe Wert wie in FitDash, hat die Uhr ihre Schritte noch nicht ans iPhone übertragen. Uhr entsperrt in die Nähe des iPhones legen, kurz die Aktivität-App öffnen, ein paar Minuten warten, dann erneut synchronisieren.</li>
      <li>Steht in Health mehr: Dann zählt der Kurzbefehl anders. ${S.lastImport.steps&&S.lastImport.steps.mode==='hour'?`Dein Kurzbefehl liefert <b>Stundenwerte</b> (${S.lastImport.steps.hours} Stunden). Laufen iPhone und Uhr in derselben Stunde, kann nur der höhere Wert gezählt werden, das ergibt zu wenig. `:''}Stell die Schritte-Aktion auf <b>Gruppieren nach: Tag</b> um (siehe Anleitung oben). Dann rechnet Apple Health iPhone und Uhr richtig zusammen.</li>
      <li>Die Uhr-Anzeige (Aktivität) kann ein paar Minuten vor Health liegen, das gleicht sich aus.</li></ol>
      <span class="muted tiny">Das kam beim letzten Mal an:</span><pre class="mono" style="max-height:220px;overflow:auto;font-size:11px">${esc(S.lastImport.raw)}</pre>`):''}
    ${fold('mShortcut','Kurzbefehl für den Sync',esc(S.settings.shortcut),`<label class="field" for="scname">Name deines Kurzbefehls<input id="scname" type="text" value="${esc(S.settings.shortcut)}" data-in="scname"></label><span class="muted tiny">Muss genau so heißen wie in der Kurzbefehle-App.</span>`)}`;
  return{title:'Synchronisieren',top,html};
},
more(){
  const th=S.settings.theme||'system',row=(v,t,sub,ico)=>`<button class="rowbtn" data-a="push" data-v="${v}">${ico?`<span class="ico ${ico[1]}">${ico[0]}</span>`:''}<span class="grow"><b>${t}</b>${sub?`<br><span class="muted small">${sub}</span>`:''}</span><span class="muted">›</span></button>`;
  const LAY={list:'Liste',grid:'Raster',compact:'Kompakt'},SZ={s:'klein',m:'normal',l:'groß'};
  const html=`<h2>Ansicht</h2><div class="list">${row('appearance','Ansicht & Layout',`${{system:'Automatisch',light:'Hell',dark:'Dunkel'}[th]} · Dashboard ${LAY[S.settings.dashLayout||'list']} · Schrift ${SZ[S.settings.uiSize||'m']}`,['<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>','ico-steps'])}
      ${row('customize','Dashboard-Kacheln','Auswahl und Reihenfolge',[ICON.workout,'ico-workout'])}</div>
    <h2>Bereiche</h2><div class="list">
      ${row('goalHub','Ziele',(()=>{const R=goalCalc();return R.missing?'Ziel, Tempo, Ernährung, Schritte, Training':`${GOAL_TYPES.find(x=>x[0]===R.type)[1]} · ${fmtInt((macroCalc().kcal)||R.intake)} kcal · ${fmtInt(S.settings.stepGoal)} Schritte · ${splitMode()?esc(activeSplit().name):wTarget()+'× Training'}`})(),['<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>','ico-nutrition'])}
      ${row('profile','Profil',S.profile.name||'Größe, Gewicht, Zielgewicht',[ICON.body,'ico-body'])}
      ${row('supps','Supplements',S.supps.length?S.supps.length+' im Plan':'Plan erstellen',[ICON.supps,'ico-supps'])}
      ${row('foods','Meine Lebensmittel',Object.keys(S.foods||{}).length+' gespeichert',[ICON.nutrition,'ico-nutrition'])}
      ${row('sync','Sync & Kurzbefehl',S.lastSync?'Zuletzt '+new Date(S.lastSync).toLocaleString('de-DE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Einrichten',['<svg class="i" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/></svg>','ico-steps'])}
      ${row('energyCheck','Energie-Check',`Aktive Energie zählt zu ${Math.round(AF()*100)} %`,[ICON.steps,'ico-steps'])}
      ${row('notify','Erinnerungen',NS().enabled?'An':'Aus',[BELL_SVG,'ico-steps'])}
      </div>
    <h2>Einstellungen</h2>
    ${fold('mBackup','Datensicherung',S.lastBackup?'Letztes Backup: '+new Date(S.lastBackup).toLocaleDateString('de-DE',{day:'numeric',month:'long'}):'Noch kein Backup',`<span class="muted small">Deine Daten liegen nur auf diesem iPhone. Sichere ab und zu ein Backup, z. B. in „Dateien“ oder iCloud Drive. Fotos sind nicht enthalten.</span>
      <button class="btn primary" data-a="backupShare">Backup als Datei sichern</button>
      <label class="btn" for="restoreFile" style="cursor:pointer">Aus Datei wiederherstellen</label><input id="restoreFile" type="file" accept=".json,application/json" hidden>
      ${fold('mBackupTxt','Als Text sichern oder einfügen','',`<button class="btn" data-a="backupCopy">Backup als Text kopieren</button><label class="field" for="restorebox">Backup-Text einsetzen<textarea id="restorebox" placeholder="Backup-Text hier einsetzen"></textarea></label><button class="btn sm" data-a="restore">Wiederherstellen</button>`,{cls:'inner'})}`,{open:backupDue()})}
    ${fold('mApp','App',`Version ${APP_VERSION}`,`<button class="btn" data-a="updateNow">Nach Update suchen und neu laden</button><span class="muted tiny">Updates laden normalerweise beim Öffnen automatisch. Deine Daten bleiben erhalten.</span>
      <span class="small"><b>Auf den Home-Bildschirm:</b> In Safari unten auf <b>Teilen</b> tippen, dann <b>Zum Home-Bildschirm</b>. Danach öffnet sich FitDash wie eine normale App.</span>`)}
    ${fold('mReset','Alle Daten löschen','',S._confirmReset?`<span>Wirklich alle Daten löschen? Das lässt sich nicht rückgängig machen.</span><div class="rowflex"><button class="btn" data-a="resetNo">Abbrechen</button><button class="btn danger" data-a="resetYes">Alles löschen</button></div>`:`<span class="muted small">Löscht Tage, Trainings, Maße, Supplements und Lebensmittel auf diesem Gerät.</span><button class="btn danger" data-a="reset">Alle Daten löschen</button>`,{cls:'danger'})}`;
  return{title:'Einstellungen',html};
}
};

function weekRow(sm){
  return `<button class="rowbtn" data-a="week" data-k="${ymd(sm.ws)}"><span class="grow"><b>${weekLabel(sm.ws)}</b> <span class="muted small">${weekRange(sm.ws)}</span><br>
    <span class="small"><span class="${defCls(sm.defTotal)}">${sm.defTotal==null?'kein Defizit erfasst':(sm.defTotal>=0?'Defizit ':'Überschuss ')+fmtInt(Math.abs(sm.defTotal))+' kcal'}</span>${sm.wNow!=null?` · Ø ${fmt1(sm.wNow)} kg`:''}</span></span>
    <b class="num ${scoreCls(sm.score)}">${sm.score==null?'–':sm.score+' %'}</b><span class="muted">›</span></button>`;
}
function checkRecap(){
  const last=addDays(weekStart(new Date()),-7),k=ymd(last);
  if(S.recapSeen===k||!$('#modal').hidden) return;
  const sm=weekSummary(last);
  if(!(sm.defDays||weekCount(last)||sm.parts.some(p=>p.t!=='Krafttraining'&&p.ev>0))){S.recapSeen=k;save();return}
  $('#modal').innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rtitle"><div><span class="muted small">Wochenrückblick · ${weekRange(last)}</span><h3 id="rtitle">Deine Woche ${weekLabel(last)}</h3></div>
    ${checkinHtml(last)}${weekSummaryHtml(sm)}<div class="rowflex"><button class="btn" data-a="recapClose">Schließen</button><button class="btn primary" data-a="recapOpen" data-k="${k}">Woche im Detail</button></div></div>`;
  $('#modal').hidden=false;
}
function closeRecap(){S.recapSeen=ymd(addDays(weekStart(new Date()),-7));save();$('#modal').hidden=true}

function GUIDE(){
  const pre=t=>`<pre class="mono">${t}</pre>`,sc=esc(S.settings.shortcut);
  return `<div class="small" style="display:flex;flex-direction:column;gap:10px">
    <p style="margin:0"><b>Warum so?</b> iPhone und Apple Watch speichern vieles doppelt. Health rechnet das in der eigenen App heraus, ein Kurzbefehl aber nicht. Deshalb holt FitDash Schritte <b>pro Stunde und Gerät</b> und nimmt je Stunde den höheren Wert. Energie kommt nur von der Uhr.</p>
    <b>Teil 1 · Grundgerüst</b>
    <ol class="steps-guide"><li>App <b>Kurzbefehle</b> → <b>+</b> → Name <b>${sc}</b>.</li></ol>
    <b>Teil 2 · Schritte der Uhr</b>
    <ol class="steps-guide"><li><b>Health-Samples suchen</b>: Typ <i>Schritte</i>, Filter <i>Startdatum ist in den letzten 7 Tagen</i>, Filter <i>Quelle ist [deine Apple Watch]</i>, <b>Gruppieren nach: Stunde</b>, Einheit <i>Anzahl</i>.</li>
      <li><b>Mit jedem Objekt wiederholen</b>, darin eine Aktion <b>Text</b>:${pre('FITDASH\ndatum: [Objekt wiederholen → Startdatum]\nstundenschritte: [Objekt wiederholen]')}Beim Startdatum auf die Variable tippen → Datumsformat <b>Benutzerdefiniert</b> <code>yyyy-MM-dd HH:mm</code>.</li>
      <li>Nach <b>Ende der Wiederholung</b>: <b>Zu Variable hinzufügen</b> → <i>Wiederholungsergebnisse</i> zu Variable <code>daten</code>.</li></ol>
    <b>Teil 3 · Schritte des iPhones</b>
    <ol class="steps-guide"><li>Teil 2 komplett duplizieren (lange drücken → Duplizieren) und nur die Quelle auf <i>[dein iPhone]</i> ändern. Prüfen, dass die Variablen im Text zur neuen Schleife gehören. Auch hier zu <code>daten</code> hinzufügen.</li></ol>
    <b>Teil 4 · Tageswerte der letzten 7 Tage</b>
    <ol class="steps-guide"><li>Für jeden Wert der Tabelle: <b>Health-Samples suchen</b>: Typ und Quelle laut Tabelle, Filter <i>Startdatum ist in den letzten 7 Tagen</i>, <b>Gruppieren nach: Tag</b>.</li>
      <li>Direkt darunter <b>Mit jedem Objekt wiederholen</b>, darin eine Aktion <b>Text</b> (Beispiel Aktive Energie):${pre('FITDASH\ndatum: [Objekt wiederholen → Startdatum]\naktiv: [Objekt wiederholen]')}Startdatum im Format <code>yyyy-MM-dd</code>. Nach <b>Ende der Wiederholung</b>: <b>Zu Variable hinzufügen</b> → <i>Wiederholungsergebnisse</i> zu <code>daten</code>.
      <div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Typ</th><th>Quelle</th><th>Zeile im Text</th></tr></thead><tbody>
      <tr><td>Aktive Energie</td><td>Apple Watch</td><td><code>aktiv:</code></td></tr>
      <tr><td>Ruheenergie</td><td>Apple Watch</td><td><code>ruhe:</code></td></tr>
      <tr><td>Nahrungsenergie</td><td>Ernährungs-App*</td><td><code>kcal:</code></td></tr>
      <tr><td>Protein</td><td>Ernährungs-App*</td><td><code>protein:</code></td></tr>
      <tr><td>Fett gesamt</td><td>Ernährungs-App*</td><td><code>fett:</code></td></tr>
      <tr><td>Kohlenhydrate</td><td>Ernährungs-App*</td><td><code>kh:</code></td></tr>
      <tr><td>Ballaststoffe</td><td>Ernährungs-App*</td><td><code>ballaststoffe:</code></td></tr></tbody></table></div>
      Tipp: Ersten Block fertig bauen, dann duplizieren und nur Typ, Quelle und das Wort vor dem Doppelpunkt ändern.
      <span class="muted tiny">*Nur nötig, wenn mehrere Apps Ernährung in Health schreiben. Trackst du nur in FitDash, lass die Ernährungsblöcke weg: FitDash nutzt dann dein Tagebuch.</span></li>
      <li><b>Gewicht</b> (nur heute): <b>Health-Samples suchen</b> Typ <i>Gewicht</i>, Filter <i>Startdatum ist heute</i> → <b>Statistik berechnen</b> Durchschnitt → <b>Text</b>:${pre('FITDASH\ndatum: [Aktuelles Datum]\ngewicht: [Statistik]')}Datum im Format <code>yyyy-MM-dd</code>, dann <b>Zu Variable hinzufügen</b> → <i>Text</i> zu <code>daten</code>.</li></ol>
    <b>Teil 5 · Abschluss</b>
    <ol class="steps-guide"><li><b>Text kombinieren</b>: <code>daten</code> mit <i>Neue Zeile</i>.</li><li><b>In Zwischenablage kopieren</b>: <i>Kombinierter Text</i>.</li><li>Einmal ausführen und den Health-Zugriff erlauben.</li></ol>
    <p class="muted" style="margin:0">Prüfen: Nach dem Sync unter „Schritte stimmen nicht?“ sollte „Stundenwerte“ stehen und der Wert nahe an der Health-App liegen (Health gleicht minutengenau ab, FitDash stundenweise, wenige Prozent Unterschied sind normal). Fehlt ein Wert in Health, bleibt die Zeile leer und zählt als 0. Weil jedes Mal die letzten 7 Tage mitkommen, füllen sich Tage ohne Sync beim nächsten Abgleich automatisch nach.</p></div>`;
}
// Krafttraining-Kachel mit "ausgeklapptem" Bereich für das nächste Training
function workoutGroup(tk,d){return card('workout',tk,d)}
function card(k,tk,d){
  let val,det,p,st,extra='';
  if(k==='steps'){const g=S.settings.stepGoal;val=fmtInt(d.steps);det=`von ${fmtInt(g)} Schritten`;p=(d.steps||0)/g;st=stepsStatus(tk);
    const w=weekSteps(weekStart(new Date()));if(w.target){const ws2=weekAvgStatus(weekStart(new Date()));
      extra=`<span class="line2 small" style="margin-top:2px"><span>Wochen-Ø <b class="num">${fmtInt(w.avg)}</b></span><span class="detail">Ziel Ø ${fmtInt(w.target)}${ws2==='met'?' ✓':''}</span></span>${bar(w.avg/w.target,ws2==='met'?'good':'k-steps')}`}}
  else if(k==='nutrition'){
    const tg=effNutrition(),act=NUTR.filter(([n])=>isSet(tg[n])),met=act.filter(([n])=>isMet(tg[n],d[n]||0)).length,ref=tg.kcal?(tg.kcal.max??tg.kcal.min):null;
    val=`${fmtInt(d.kcal)} kcal`;det=act.length?`${met} von ${act.length} Werten im Ziel`:'Keine Zielwerte festgelegt';
    p=ref?(d.kcal||0)/ref:(act.length?met/act.length:0);st=nutrStatus(tk);
  }else if(k==='body'){
    const lk=lastBodyEntry(),goals=Object.keys(S.settings.measureGoals||{}).filter(m=>S.settings.measures.includes(m)).map(mGoalProgress).filter(Boolean);
    if(!lk){val='Noch keine Messung';det='Antippen zum Eintragen';p=null;st='nodata'}
    else{const days=Math.round((parseYmd(todayKey())-parseYmd(lk))/864e5);
      val=goals.length?`${goals.filter(g=>g.met).length} / ${goals.length}`:fmtDay(lk);
      det=goals.length?'Ziele erreicht':(days===0?'heute gemessen':`letzte Messung vor ${days} Tag${days===1?'':'en'}`);
      p=goals.length?goals.reduce((a,g)=>a+g.p,0)/goals.length:null;st=goals.length&&goals.every(g=>g.met)?'met':'pending';
      const show=S.settings.measures.filter(m=>m!=='Körperfett'&&mEntries(m).length>1).sort((a,b)=>(LOWER_BETTER.test(b)?1:0)-(LOWER_BETTER.test(a)?1:0)).slice(0,3);
      const pst=planStatus();if(pst&&!pst.pending&&!pst.paused){const lv=PLAN_LV[pst.level];extra+=`<span class="small">Plan: ${lv[0]}${pst.level==='on'?'':' ('+(pst.diff>0?'+':'−')+fmt1(Math.abs(pst.diff))+' kg)'}</span>`}
      if(show.length)extra+=`<span class="mcard">${show.map(m=>{const e=mEntries(m),d=e[e.length-1].v-e[0].v;return `<span class="mchip">${esc(m)} <b class="num">${fmt1(e[e.length-1].v)}</b><span class="num ${dCls(d,mDir(m))}">${dTxt(d)}</span></span>`}).join('')}</span>`}
  }else if(k==='supps'){
    if(!S.supps.length){val='Noch keine';det='Antippen und Plan erstellen';p=null;st='nodata'}
    else{const s=suppDay(tk),iss=analyze(S.supps).issues.filter(i=>i.sev==='bad'||i.sev==='warn').length;
      val=`${s.taken} / ${s.due}`;det=!s.due?'heute nichts geplant':!s.open?'heute alles erledigt':s.next?`Nächste: ${esc(s.next.p.name)} ${fromMin(s.next.m)}`:'Einnahmen heute';
      p=s.due?(s.taken+s.skip)/s.due:null;st=s.due&&!s.open?'met':s.due?'pending':'nodata';
      const bits=[];if(s.late)bits.push(`<span class="${st==='met'?'':'st-missed'}">${s.late} überfällig</span>`);if(iss)bits.push(`${iss} Hinweis${iss>1?'e':''} zur Einnahme`);
      if(bits.length)extra=`<span class="small">${bits.join(' · ')}</span>`}
  }else{const c=wCount(weekStart(new Date())),t=wTarget();val=`${c} / ${t}`;det=splitMode()?esc(activeSplit().name)+' diese Woche':'Einheiten diese Woche';p=c/t;st=c>=t?'met':'pending'}
  return `<button class="card ${st==='met'?'met':''} ${st==='missed'?'missed':''}" data-a="push" data-v="${k}">
    <span class="head"><span class="ico ico-${k}">${ICON[k]}</span><span class="grow">${GOALS[k].t}</span>${st==='met'?'<span class="small">Erreicht</span>':''}<span aria-hidden="true">›</span></span>
    <span class="line2"><span class="val">${val}</span><span class="detail">${det}</span></span>${p==null?'':bar(p,st==='missed'?'bad':'k-'+k)}${extra||''}</button>`;
}

// Schritte: Wochendurchschnitt (Mo–So)
function weekSteps(ws){
  const tk=todayKey(),keys=Array.from({length:7},(_,i)=>ymd(addDays(ws,i))),past=keys.filter(k=>k<=tk);
  const sum=past.reduce((a,k)=>a+(S.days[k]?.steps||0),0),before=past.filter(k=>k<tk).reduce((a,k)=>a+(S.days[k]?.steps||0),0);
  const done=keys[6]<tk,daysLeft=done?0:7-past.filter(k=>k<tk).length;
  const target=S.settings.stepWeekAvg||0;
  return{keys,past,sum,avg:past.length?sum/past.length:0,weekAvg:sum/7,done,target,
    needed:target&&daysLeft?Math.max(0,(target*7-before)/daysLeft):0,daysLeft};
}
function weekAvgStatus(ws){
  const w=weekSteps(ws);if(!w.target||!w.past.length)return 'nodata';
  if(w.sum>=w.target*7)return 'met';
  return w.done?'missed':'pending';
}
// Allgemeines Balkendiagramm: items [{label,v,cls,title}], lines [{v,label,cls}]
function bars(items,lines,aria){
  const W=340,H=180,pl=4,pr=4,pt=16,pb=22,max=Math.max(1,...items.map(i=>i.v),...lines.map(l=>l.v))*1.1;
  const bw=(W-pl-pr)/items.length,y=v=>pt+(H-pt-pb)*(1-v/max);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">`;
  items.forEach((it,i)=>{const x=pl+i*bw+bw*.16,h=Math.max(H-pb-y(it.v),it.v?2:0);
    s+=`<rect class="${it.cls}" x="${x}" y="${H-pb-h}" width="${bw*.68}" height="${h}" rx="3"><title>${it.title||it.label+': '+fmtInt(it.v)}</title></rect>`;
    if(it.label) s+=`<text x="${x+bw*.34}" y="${H-6}" text-anchor="middle">${it.label}</text>`});
  lines.forEach(l=>{s+=`<line class="${l.cls}" x1="${pl}" x2="${W-pr}" y1="${y(l.v)}" y2="${y(l.v)}"/><text class="${l.cls}-t" x="${l.left?pl+2:W-pr}" y="${y(l.v)-4}" text-anchor="${l.left?'start':'end'}">${l.label}</text>`});
  return s+'</svg>';
}
function barChart(keys,goal){
  const W=340,H=170,pl=4,pr=4,pt=14,pb=20,vals=keys.map(k=>S.days[k]?.steps||0);
  const max=Math.max(goal,...vals)*1.08,bw=(W-pl-pr)/keys.length,y=v=>pt+(H-pt-pb)*(1-v/max);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schritte der letzten 14 Tage">`;
  keys.forEach((k,i)=>{const v=vals[i],x=pl+i*bw+bw*.18,h=Math.max(H-pb-y(v),v?2:0);
    s+=`<rect class="${v>=stepGoalFor(k)?'b-met':'b-no'}" x="${x}" y="${H-pb-h}" width="${bw*.64}" height="${h}" rx="3"><title>${fmtDay(k)}: ${fmtInt(v)}</title></rect>`;
    if(i%2===(keys.length-1)%2) s+=`<text x="${x+bw*.32}" y="${H-6}" text-anchor="middle">${parseYmd(k).getDate()}.</text>`});
  s+=`<line class="goal" x1="${pl}" x2="${W-pr}" y1="${y(goal)}" y2="${y(goal)}"/><text x="${W-pr}" y="${y(goal)-4}" text-anchor="end">Ziel ${fmtInt(goal)}</text></svg>`;
  return s;
}

function prevSets(d,name){
  const key=norm(name); if(!key) return null;
  const others=sortedSessions().filter(s=>s.id!==d.id&&s.date<=d.date);
  const same=others.find(s=>d.templateId&&s.templateId===d.templateId);
  let e=same&&same.exercises.find(x=>norm(x.name)===key); if(e&&e.sets.length) return e.sets;
  for(const s of others){e=s.exercises.find(x=>norm(x.name)===key);if(e&&e.sets.length) return e.sets}
  return null;
}

// Vorwerte einer Übung aktualisieren, ohne die Seite neu aufzubauen (Fokus und Taps bleiben erhalten)
function updatePrev(i){
  const d=cur().draft,e=d&&d.ex[i];if(!e)return;
  const sec=document.getElementById('ex-'+i)?.closest('.ex');if(!sec)return;
  const H=histFor(e.name,d.id),prev=H.length?H[0].ex.sets.filter(z=>z.r>0):prevSets(d,e.name),sg=d.id?null:suggestFor(d,e.name),rt=repTargets(d,e.name,prev,sg);
  const box=sec.querySelector('.lastbox'),tmp=document.createElement('div');tmp.innerHTML=lastBox(d,e,i,H,prev,sg);if(box)box.replaceWith(tmp.firstElementChild);
  e.sets.forEach((_,j)=>{const ps=prev&&prev[j];
    const w=document.getElementById(`w-${i}-${j}`),r=document.getElementById(`r-${i}-${j}`);
    if(w)w.placeholder=ps?fmtRaw(ps.w):'kg';if(r)r.placeholder=rt[j]!=null?rt[j]:ps?ps.r:'Wdh';
    const sp=w&&w.closest('.setrow').querySelector('.ps');if(sp)sp.textContent=ps?`zuletzt ${ps.w>0?fmt1(ps.w):'KG'}×${ps.r}`:''});
}

