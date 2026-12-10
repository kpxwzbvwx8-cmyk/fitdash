"use strict";
/* ---------- Supplements: Ansichten ---------- */
function profileNote(P){
  if(P.miss.length)return `<div class="banner"><div><b>Profil unvollständig</b><br><span class="small">Für genaue Mengen fehlen: ${P.miss.join(', ')}.${P.est?' Gerechnet wird vorerst mit 75 kg.':''}</span></div><button class="btn sm primary" data-a="push" data-v="profile">Profil</button></div>`;
  return `<p class="muted tiny" style="margin:0">Ziel Muskelaufbau · berechnet für ${fmt1(P.w)} kg, ${P.age} Jahre, ${P.sex==='w'?'weiblich':'männlich'}, ${P.h} cm.${P.refNote?' '+esc(P.refNote):''}</p>`}
function suppChip(sd){if(!sd.due)return chip('nodata');if(!sd.open)return chip('met');return sd.late?`<span class="chip st-missed">${sd.late} überfällig</span>`:chip('pending')}
function presetRow(key,on,action){const t=SUPP_PRESETS[key],I=ING[t.ings[0][0]],ev=EVID[I.ev];
  return `<button class="rowbtn pick${on?' on':''}" data-a="${action}" data-k="${key}" aria-pressed="${on}"><span class="pickbox" aria-hidden="true">${on?CHECK_SVG:''}</span>
    <span class="grow"><b>${esc(t.n)}</b><br><span class="muted small">${esc(I.what.split('. ')[0])}.</span></span><span class="chip st-${ev[1]}" style="font-size:11px">${ev[0]}</span></button>`}
Object.assign(VIEWS,{
supps(c){
  const tk=todayKey(),sd=suppDay(tk),A=analyze(S.supps),P=A.P;
  if(!S.supps.length){
    const html=`<div class="panel hero"><b style="font-size:18px">Noch keine Supplements</b><span class="small">Wähle aus, was du nimmst. FitDash schlägt einen Tages- und Wochenplan mit passenden Uhrzeiten vor, prüft die Mengen für dein Ziel Muskelaufbau und zeigt Wechselwirkungen. Vor dem Speichern kannst du alles ändern.</span>
      <button class="btn primary" data-a="planStart">Plan erstellen</button></div>${profileNote(P)}`;
    return{title:'Supplements',html}}
  const cnt=s=>A.issues.filter(i=>i.sev===s).length,nW=cnt('bad')+cnt('warn'),nT=cnt('tip'),fixN=A.issues.filter(i=>i.fix).length;
  const cyc=S.supps.filter(p=>p.cycle&&!p.paused).map(p=>{const ci=cycleInfo(p,tk);return ci?`<div class="cyc${ci.pause?' pause':''}"><b>${esc(p.name)}</b><span class="small">${esc(cycleNote(p,tk))}</span></div>`:''}).join('');
  const top=`<div class="panel"><div class="rowflex"><span><b class="bigval num">${sd.taken} / ${sd.due}</b> <span class="muted small">heute genommen</span></span>${suppChip(sd)}</div>${bar(sd.due?(sd.taken+sd.skip)/sd.due:0,!sd.open&&sd.due?'good':'k-supps')}</div>
    ${sd.due?suppGroups(tk,false):'<div class="panel muted small">Heute ist nichts geplant.</div>'}${cyc}`;
  const checkCard=`<div class="panel checkcard ${cnt('bad')?'bad':nW?'warn':'ok'}"><div class="rowflex" style="align-items:center;flex-wrap:nowrap"><span class="grow"><b>${nW?`${nW} Hinweis${nW>1?'e':''} zu deinem Plan`:'Dein Plan ist im grünen Bereich'}</b><br><span class="muted small">${nT?nT+' Tipp'+(nT>1?'s':'')+' · ':''}${cnt('good')} Punkte passen</span></span>${fixN?`<button class="btn sm primary" data-a="fixStart" data-src="saved">Beheben</button>`:''}</div></div>`;
  const tabs=[['tag','Tag'],['woche','Woche'],['mengen','Mengen']],pt=c.ptab||'tag';
  const planBody=pt==='woche'?weekGrid(S.supps)+'<span class="muted tiny">Zahl = Einnahmen an dem Tag.</span>':pt==='mengen'?Object.values(A.totals).filter(t=>!t.part).map(t=>totalRow(t)).join('')+profileNote(P):timeline(S.supps);
  const r14=(()=>{let due=0,tkn=0;for(let i=1;i<=14;i++){const s=suppDay(ymd(addDays(new Date(),-i)));due+=s.due;tkn+=s.taken}return due?Math.round(tkn/due*100):null})();
  const html=`${checkCard}
    ${fold('sIss','Alle Hinweise im Detail',`${A.issues.length} Einträge`,`<div class="isslist">${A.issues.map(issueHtml).join('')}</div>`)}
    <h2>Dein Plan</h2><div class="seg">${tabs.map(([k,t])=>`<button class="${pt===k?'on':''}" data-a="supTab" data-t="${k}">${t}</button>`).join('')}</div>
    <div class="panel">${planBody}</div>
    <div class="list">${S.supps.map(p=>{const dl=stockDays(p);return `<button class="rowbtn" data-a="push" data-v="supp" data-id="${p.id}"><span class="ico ico-supps">${ICON.supps}</span><span class="grow"><b>${esc(p.name)}</b>${p.paused?' <span class="tag">pausiert</span>':cyclePause(p,tk)?' <span class="tag">Zykluspause</span>':''}<br><span class="muted small">${esc(daysTxt(p))} · ${(p.doses||[]).map(d=>fromMin(doseMin(d))).join(', ')}${dl!=null?` · ${dl<=5?'<span class="st-missed">':''}${dl} Tage Vorrat${dl<=5?'</span>':''}`:''}</span></span><span class="muted">›</span></button>`}).join('')}</div>
    <div class="btnrow"><button class="btn primary" data-a="planEdit">Plan bearbeiten</button><button class="btn" data-a="push" data-v="suppAdd">+ Hinzufügen</button></div>
    ${statFold('sHist','Verlauf',r14!=null?`${r14} % der Einnahmen in den letzten 14 Tagen`:'Noch keine Daten',`<div class="chart">${bars(Array.from({length:14},(_,i)=>{const k=ymd(addDays(new Date(),i-13)),s=suppDay(k);const v=s.due?Math.round(s.taken/s.due*100):0;return{label:i%2?'':parseYmd(k).getDate()+'.',v,cls:!s.due?'b-off':v>=100?'b-met':'b-no',title:`${fmtDay(k)}: ${s.taken}/${s.due}`}}),[{v:100,label:'100 %',cls:'goal'}],'Einnahmetreue der letzten 14 Tage')}</div><button class="btn sm" data-a="push" data-v="suppHistory">Ganzer Verlauf ›</button>`)}
    ${fold('sSet','Einstellungen','Tageszeiten, Erinnerungen, Plan neu vorschlagen',`<span class="muted small">An diesen Zeiten richten sich „Zum Frühstück“, „Vor dem Schlafen“ usw. aus.</span>
      <div class="grid2">${[['wake','Aufstehen'],['breakfast','Frühstück'],['lunch','Mittagessen'],['train','Training'],['dinner','Abendessen'],['bed','Schlafen']].map(([k,t])=>`<label class="field">${t}<input type="time" value="${ST()[k]}" data-in="suppTime" data-k="${k}"></label>`).join('')}</div>
      <div class="list"><button class="rowbtn" data-a="push" data-v="notify"><span class="grow">Erinnerungen & Mitteilungen</span><span class="muted small">${NS().enabled?'An':'Aus'}</span><span class="muted">›</span></button>
      <button class="rowbtn" data-a="planStart"><span class="grow">Plan komplett neu vorschlagen lassen</span><span class="muted">›</span></button></div>`)}
    ${fold('sSrc','Quellen & Hinweis','',`<p class="small" style="margin:0">Richtwerte aus: ISSN Position Stand Kreatin (2017), EFSA-Obergrenzen (UL, Stand 2024), BfR-Höchstmengenvorschläge für Nahrungsergänzungsmittel (2021/2024), DGE-Referenzwerte, BfR-Mitteilung zu Ashwagandha (2024), Meta-Analysen zu Schwarzkümmel. Keine ärztliche Beratung. Bei Erkrankungen, Medikamenten, Schwangerschaft oder auffälligen Blutwerten: mit Arzt oder Apotheke absprechen.</p>`)}`;
  return{title:'Supplements',sub:fmtDayLong(tk),status:{met:'met',pending:'pending',missed:'missed',none:'nodata'}[suppStatus(tk)],top,html}},
suppPlan(c){
  if(c.step!=='edit'){
    const html=`<div class="panel small">Wähle alles, was du nimmst. Im nächsten Schritt trägst du den Gehalt laut Packung ein, und FitDash schlägt Uhrzeiten, Mengen und Wochentage vor. Gespeichert wird erst am Ende.</div>
      <div class="list">${PRESET_ORDER.map(k=>presetRow(k,c.sel.includes(k),'planPick')).join('')}</div>
      ${S.supps.some(p=>p.preset&&!c.sel.includes(p.preset))?'<span class="muted tiny">Nicht ausgewählte, schon angelegte Supplements bleiben unverändert.</span>':''}
      <button class="btn primary wide" data-a="planNext" ${c.sel.length?'':'disabled'}>Weiter: Plan vorschlagen (${c.sel.length})</button>`;
    return{title:c.keep?'Plan bearbeiten':'Plan erstellen',sub:c.keep?'Supplements auswählen':'Schritt 1 von 2: Auswahl',html}}
  const PS=c.list.map(fromDraft),PA=analyze(PS);
  const items=c.list.map((d,i)=>{const p=PS[i];return `<div class="panel pcard" id="pc-${i}" data-st="${worstSt(p,PA)}"><button class="rowflex dsum" data-a="dOpen" data-x="${i}" aria-expanded="${!!c.open[i]}"><span class="grow" style="text-align:left"><b>${esc(d.name)}</b><br><span class="muted small">${esc(daysTxt(p))} · ${p.doses.map(x=>`${fromMin(doseMin(x))} ${qtyTxt(p,x.qty)}`).join(', ')}</span></span><span class="muted">${c.open[i]?'▲':'▼'}</span></button>
    <div class="pbars" id="pb-${i}">${cardBars(p,PA)}</div>
    ${d.why&&d.why.length?`<ul class="why">${d.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
    ${c.open[i]?`<div class="dbody">${productForm(d,'plan',i)}<h3 class="sh">Einnahme</h3>${doseForm(d,'plan',i)}</div>`:`<button class="btn sm" data-a="dOpen" data-x="${i}" style="align-self:flex-start">Packung & Einnahme anpassen</button>`}
    <button class="link tiny danger" data-a="planRm" data-x="${i}" style="align-self:flex-start;color:var(--bad)">Aus dem Plan entfernen</button></div>`}).join('');
  const intro=c.keep?`<div class="panel small"><span>Hier änderst du deinen Plan: Karte öffnen und Uhrzeit, Menge, Tage oder Packungsgehalt anpassen. Balken und Hinweise rechnen live mit. Über „‹ Auswahl“ fügst du Supplements hinzu. Gespeichert wird erst unten mit „Plan speichern“.</span></div>`:`<div class="panel small"><span>Das ist der Vorschlag. Prüf bei jedem Supplement den <b>Gehalt laut Packung</b> und tippe danach auf „Neu berechnen“, wenn du etwas geändert hast. Uhrzeiten und Mengen kannst du frei anpassen.</span></div>`;
  const html=`${intro}${c.keep?'':`    <div class="panel"><span class="small"><b>Einnahmezeiten</b></span><div class="seg">${[['spread','Über den Tag verteilt'],['bundle','Möglichst gebündelt']].map(([k,t])=>`<button class="${(S.settings.suppMode||'spread')===k?'on':''}" data-a="planMode" data-m="${k}">${t}</button>`).join('')}</div>
      <span class="muted tiny">${(S.settings.suppMode||'spread')==='spread'?'Jedes Supplement kommt zu der Mahlzeit, zu der es am besten passt. So nimmst du nicht alles auf einmal.':'Möglichst wenige Zeitpunkte am Tag, vor allem Frühstück und Abendessen.'}</span></div>
`}
    ${items}<div class="rowflex"><button class="btn" data-a="planBack">‹ Auswahl</button>${c.keep?'':'<button class="btn" data-a="planRecalc">Neu berechnen</button>'}</div>
    <div id="dcheck">${planCheckHtml(c)}</div>
    <button class="btn primary wide" data-a="planSave">Plan speichern</button>`;
  return c.keep?{title:'Plan bearbeiten',html}:{title:'Plan erstellen',sub:'Schritt 2 von 2: Vorschlag prüfen',html}},
suppAdd(){
  const have=S.supps.map(p=>p.preset),free=PRESET_ORDER.filter(k=>!have.includes(k));
  const html=`${free.length?`<div class="list">${free.map(k=>presetRow(k,false,'supAddPreset')).join('')}</div>`:'<div class="panel muted small">Alle Vorlagen sind schon angelegt.</div>'}
    <div class="list"><button class="rowbtn" data-a="supAddCustom"><span class="grow"><b>Eigenes Supplement</b><br><span class="muted small">Name, Wirkstoff und Menge selbst eintragen</span></span><span class="muted">›</span></button></div>`;
  return{title:'Hinzufügen',html}},
suppEdit(c){const d=c.draft,isNew=!S.supps.some(p=>p.id===d.id);
  const html=`<div class="panel">${productForm(d,'edit',0)}</div>
    ${d.why&&d.why.length?`<div class="panel"><b class="small">Warum so vorgeschlagen</b><ul class="why">${d.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:''}
    <h2>Soll: Einnahmeplan</h2><div class="panel">${doseForm(d,'edit',0)}${d.preset?`<button class="btn sm" data-a="eReplan">Vorschlag neu berechnen</button>`:''}</div>
    <h2>Erinnerung & Vorrat</h2><div class="panel"><label class="check"><input type="checkbox" ${d.remind?'checked':''} data-in="eF" data-f="remind"> Erinnerung zu jeder Einnahme</label>
      <div class="grid2"><label class="field">Vorrat jetzt (${unitWord(d)})<input type="text" inputmode="decimal" value="${esc(d.stock)}" data-in="eF" data-f="stock" placeholder="leer = aus"></label>
      <label class="field">Packungsinhalt (${unitWord(d)})<input type="text" inputmode="decimal" value="${esc(d.pack)}" data-in="eF" data-f="pack" placeholder="z. B. 120"></label></div>
      <label class="field">Notizen<textarea data-in="eF" data-f="notes" placeholder="z. B. Marke, Bezugsquelle">${esc(d.notes)}</textarea></label></div>
    <h2>Check</h2><div id="dcheck">${editCheckHtml(c)}</div>
    <div class="rowflex"><button class="btn" data-a="back">Abbrechen</button><button class="btn primary" data-a="eSave">${isNew?'Hinzufügen':'Speichern'}</button></div>`;
  return{title:isNew?'Neues Supplement':'Bearbeiten',html}},
supp(c){const p=S.supps.find(x=>x.id===c.id);if(!p)return{title:'Supplement',html:'<div class="panel muted">Nicht gefunden.</div>'};
  const tk=todayKey(),A=analyze(S.supps),dd=dayDoses(tk).filter(x=>x.p.id===p.id),ist=istAmounts(p,7),dl=stockDays(p);
  const iss=A.issues.filter(i=>i.pids&&i.pids.includes(p.id));
  const top=`<div class="panel"><div class="rowflex"><span class="small muted">${esc(FORMS[p.form].t)} · pro ${fmt2(p.per)} ${p.per===1?FORMS[p.form].one:FORMS[p.form].many}: ${p.ings.map(g=>`${fmtA(+g.amount,g.unit)} ${esc(ingName(g))}`).join(', ')}</span>${p.paused?'<span class="tag">pausiert</span>':''}</div>
      <span class="small">${esc(daysTxt(p))}</span>${p.cycle?`<span class="small ${cyclePause(p,tk)?'st-pending':''}">${esc(cycleNote(p,tk))}</span>`:''}</div>
    ${dd.length?`<h2>Heute</h2><div class="list">${dd.map(x=>doseRow(x,tk)).join('')}</div>`:''}`;
  const html=`<h2>Soll vs. Empfehlung</h2><div class="panel">${[...new Set(p.ings.map(g=>baseKey(g.key)))].map(k=>{const g={key:k},t=A.totals[k];if(!t)return '';const mine=t.parts[p.id]||0,ia=ist.amounts[g.key]||0;
      return `${totalRow(t)}<span class="tiny muted">${Object.keys(t.parts).length>1?`Davon aus diesem Produkt Ø ${fmtA(mine,t.u)} · `:''}Ist (Ø letzte ${ist.n} Tage): ${fmtA(ia,t.u,g.key)}</span>`}).join('')}</div>
    ${p.why&&p.why.length?`<h2>Warum so geplant</h2><div class="panel"><ul class="why">${p.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:''}
    ${iss.length?`<h2>Hinweise</h2><div class="isslist">${iss.map(issueHtml).join('')}</div>`:''}
    <h2>Verlauf · 30 Tage</h2><div class="panel">${adhGrid(p.id)}<div class="legend"><span><i class="dot met"></i>alles genommen</span><span><i class="dot pending"></i>teilweise</span><span><i class="dot missed"></i>vergessen</span></div></div>
    <h2>Zusätzlich genommen</h2><div class="panel"><div class="minmax" style="grid-template-columns:1fr auto"><input id="extraQty" type="text" inputmode="decimal" placeholder="Menge in ${unitWord(p)}" aria-label="Menge"><button class="btn sm" data-a="supExtra" data-pid="${p.id}">Eintragen</button></div><span class="muted tiny">Für Einnahmen außerhalb des Plans. Zählt in Ist-Menge und Verlauf.</span></div>
    <h2>Vorrat</h2><div class="panel">${p.stock!=null?`<div class="rowflex"><span><b class="num">${fmt2(p.stock)}</b> ${unitWord(p)}</span><span class="${dl!=null&&dl<=5?'st-missed':'muted'} small">${dl!=null?`reicht ca. ${dl} Tage`:''}</span></div>${p.pack?`<button class="btn sm" data-a="supRefill" data-pid="${p.id}">Neue Packung (+${fmt2(p.pack)})</button>`:''}`:'<span class="muted small">Kein Vorrat erfasst. Unter „Bearbeiten“ eintragen, dann warnt FitDash rechtzeitig.</span>'}</div>
    ${p.ings.filter(g=>ING[g.key]).map(g=>{const I=ING[g.key],ev=EVID[I.ev];return `<details class="fold"><summary><span class="grow"><b>Wissen: ${esc(I.n)}</b><span class="fsub">${EVID[I.ev][0]} für Muskelaufbau</span></span></summary><div class="fb"><span class="chip st-${ev[1]}" style="align-self:flex-start">${ev[0]} für Muskelaufbau</span><span class="small"><b>Wofür:</b> ${esc(I.what)}</span><span class="small"><b>Einnahme:</b> ${esc(I.timing)}</span><span class="small muted">${esc(I.rec(suppCtx()).basis)}</span>${p.variant&&MG_VARIANT[p.variant]?`<span class="small"><b>${MG_VARIANT[p.variant].t}:</b> ${esc(MG_VARIANT[p.variant].tip)}</span>`:''}</div></details>`}).join('')}
    ${p.notes?`<div class="panel small">${esc(p.notes)}</div>`:''}
    <div class="rowflex"><button class="btn" data-a="supEdit" data-pid="${p.id}">Bearbeiten</button><button class="btn" data-a="supPause" data-pid="${p.id}">${p.paused?'Fortsetzen':'Pausieren'}</button></div>
    ${c.confirmDel?`<div class="panel"><span>${esc(p.name)} und den Verlauf löschen?</span><div class="rowflex"><button class="btn" data-a="supDelNo">Abbrechen</button><button class="btn danger" data-a="supDelYes" data-pid="${p.id}">Löschen</button></div></div>`:`<button class="btn danger" data-a="supDel">Löschen</button>`}`;
  return{title:p.name,top,html}},
suppHistory(){
  const days=Array.from({length:30},(_,i)=>ymd(addDays(new Date(),-i)));
  const rate=n=>{let due=0,tk=0;days.slice(0,n).forEach(k=>{const s=suppDay(k);if(k===todayKey())return;due+=s.due;tk+=s.taken});return due?Math.round(tk/due*100):null};
  let streak=0;for(const k of days.slice(1)){const s=suppDay(k);if(!s.due)continue;if(s.taken>=s.due)streak++;else break}
  const html=`<div class="panel"><div class="kpis"><div class="kpi"><b>${rate(8)??'–'}${rate(8)!=null?' %':''}</b><span>letzte 7 Tage</span></div><div class="kpi"><b>${rate(30)??'–'}${rate(30)!=null?' %':''}</b><span>letzte 30 Tage</span></div><div class="kpi"><b>${streak}</b><span>Tage am Stück vollständig</span></div></div><span class="muted tiny">Anteil der geplanten Einnahmen, die du abgehakt hast (ohne heute).</span></div>
    <h2>Je Supplement · 30 Tage</h2><div class="panel">${S.supps.map(p=>`<div style="display:flex;flex-direction:column;gap:4px"><span class="small"><b>${esc(p.name)}</b></span>${adhGrid(p.id)}</div>`).join('')}</div>
    <h2>Protokoll</h2><div class="list">${days.map(k=>{const s=suppDay(k),L=(S.suppLog[k]||[]).filter(e=>!e.skip);if(!s.due&&!L.length)return '';
      return `<button class="rowbtn" data-a="day" data-k="${k}"><span class="grow"><b>${fmtDay(k)}</b> <span class="muted small">${s.taken}/${s.due}</span><br><span class="muted tiny">${L.map(e=>{const p=S.supps.find(x=>x.id===e.pid);return p?`${esc(p.name)} ${e.t||''}${e.did==null?' (extra)':''}`:''}).filter(Boolean).join(' · ')||'nichts abgehakt'}</span></span><i class="dot ${suppStatus(k)==='none'?'nodata':suppStatus(k)}"></i></button>`}).join('')}</div>`;
  return{title:'Supplement-Verlauf',html}},
notify(){
  const N=NS(),perm=notifSupported()?Notification.permission:'unsupported',iOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  const tg=(f,t,sub)=>`<label class="check"><input type="checkbox" ${N[f]?'checked':''} data-in="nf" data-f="${f}"><span class="grow">${t}${sub?`<br><span class="muted tiny">${sub}</span>`:''}</span></label>`;
  const tm=(f,t)=>`<label class="field" style="flex-direction:row;align-items:center;gap:10px;justify-content:space-between"><span>${t}</span><input type="time" value="${N[f]}" data-in="nf" data-f="${f}" style="width:auto"></label>`;
  const chips=(f,opts)=>`<div class="chips">${opts.map(([v,t])=>`<button class="${+N[f]===v?'on':''}" data-a="nfSet" data-f="${f}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const status=perm==='granted'?'<span class="chip st-met">Erlaubt</span>':perm==='denied'?'<span class="chip st-missed">Blockiert</span>':perm==='unsupported'?'<span class="chip st-nodata">Nicht verfügbar</span>':'<span class="chip st-pending">Noch nicht erlaubt</span>';
  const html=`<div class="panel"><div class="rowflex"><b>Mitteilungen auf diesem Gerät</b>${status}</div>
      ${perm==='unsupported'?`<span class="small">${iOS&&!isStandalone()?'Auf dem iPhone gehen Mitteilungen nur, wenn FitDash vom Home-Bildschirm geöffnet wird: in Safari auf <b>Teilen</b> → <b>Zum Home-Bildschirm</b>, dann von dort starten (ab iOS 16.4).':'Dieser Browser kann keine Mitteilungen anzeigen. Erinnerungen erscheinen dann nur in der App und über den Kalender-Export unten.'}</span>`:''}
      ${perm==='default'?'<button class="btn primary" data-a="nfPerm">Mitteilungen erlauben</button>':''}
      ${perm==='denied'?'<span class="small">Du hast Mitteilungen abgelehnt. Erlauben kannst du sie in den iPhone-Einstellungen unter <b>Mitteilungen → FitDash</b>.</span>':''}
      ${perm==='granted'?'<button class="btn sm" data-a="nfTest">Test-Mitteilung senden</button>':''}
      ${tg('enabled','Erinnerungen von FitDash','Hauptschalter für alle Mitteilungen')}</div>
    <h2>Supplements</h2><div class="panel">${tg('supps','Zu jeder geplanten Einnahme','Einzelne Supplements kannst du unter „Bearbeiten“ stumm schalten')}
      <span class="small muted">Erinnern</span>${chips('lead',[[0,'pünktlich'],[10,'10 min vorher'],[15,'15 min vorher'],[30,'30 min vorher']])}
      <span class="small muted">Nachfragen, wenn nicht abgehakt</span>${chips('follow',[[0,'nie'],[30,'nach 30 min'],[60,'nach 1 h'],[120,'nach 2 h']])}
      ${tg('stock','Vorrat geht zur Neige','5 Tage vorher, wenn ein Vorrat eingetragen ist')}</div>
    ${fold('nfGoals','Ziele noch nicht erreicht','Schritte, Ernährung, Training, Sync, Körpermaße',`
      ${tg('steps','Schritte','Wenn dein Tagesziel zur gewählten Uhrzeit noch offen ist')}${N.steps?tm('stepsAt','Prüfen um'):''}
      ${tg('nutr','Ernährung','Wenn Protein oder Ballaststoffe unter dem Minimum liegen')}${N.nutr?tm('nutrAt','Prüfen um'):''}
      ${tg('workout','Training heute','An Tagen mit Einheit laut Plan')}${tg('week','Wochenziel Training','Wenn die Einheiten nur noch knapp zu schaffen sind')}${N.workout||N.week||N.body?tm('workoutAt','Uhrzeit'):''}
      ${tg('sync','Noch nicht synchronisiert','Abends, wenn heute noch kein Sync war')}${N.sync?tm('syncAt','Erinnern um'):''}
      ${tg('body','Körpermaße','Sonntags, wenn die letzte Messung über 2 Wochen her ist')}`)}
    ${fold('nfQuiet','Ruhezeit',N.quiet?`${N.quietFrom}–${N.quietTo} Uhr keine Mitteilungen`:'Aus',`${tg('quiet','Nachts keine Mitteilungen','')}${N.quiet?`<div class="grid2">${tm('quietFrom','Von')}${tm('quietTo','Bis')}</div>`:''}`)}
    ${fold('nfCal','Zusätzlich im Kalender','Erinnerungen auch bei geschlossener App',`<span class="small">Eine Web-App kann Mitteilungen nur senden, solange sie geöffnet ist oder kurz im Hintergrund läuft. Damit Supplement-Erinnerungen auch bei geschlossener App sicher kommen, übernimm sie zusätzlich als wiederkehrende Termine mit Alarm in deinen Kalender.</span>
      <button class="btn" data-a="icsExport">Erinnerungen als Kalenderdatei</button>
      <span class="muted tiny">Datei öffnen und „Alle hinzufügen“ tippen. Nach Planänderungen die alten FitDash-Termine löschen und neu exportieren.</span>`)}
    <details class="fold"><summary><span class="grow"><b>So funktionieren die Erinnerungen</b></span></summary><div class="fb"><ul class="steps-guide small" style="padding-left:18px;margin:0">
      <li>Solange FitDash offen ist, prüft die App jede halbe Minute, ob etwas fällig ist.</li>
      <li>Beim Öffnen siehst du auf dem Dashboard unter „Jetzt wichtig“ alles, was offen ist, mit Abhaken direkt dort.</li>
      <li>Das App-Symbol zeigt die Zahl offener Einnahmen als Kennzeichen, wenn Mitteilungen erlaubt sind.</li>
      <li>Ältere Erinnerungen (mehr als 1,5 Stunden her) kommen nicht nachträglich als Mitteilung, nur in der App.</li></ul></div></details>`;
  return{title:'Erinnerungen',html}}
});

/* ---------- Supplements: Aktionen ---------- */
function leaveEdit(){const st=stacks[tab];while(st.length>1&&['suppEdit','suppPlan','suppAdd'].includes(st[st.length-1].v))st.pop();if(!st.some(x=>x.v==='supps'||(x.v==='food'&&x.seg==='supps')))st.push({v:'supps'});render();window.scrollTo(0,0)}
function validProd(p){if(!p.ings.length){toast(`${p.name}: Bitte den Wirkstoffgehalt eintragen`);return false}if(!p.doses.length){toast(`${p.name}: Bitte eine Menge eintragen`);return false}return true}
Object.assign(A,{
  back:()=>back(),
  planStart(){push({v:'suppPlan',step:'pick',sel:[...new Set(S.supps.map(p=>p.preset).filter(Boolean))]})},
  planPick(el){const c=cur(),k=el.dataset.k;c.sel=c.sel.includes(k)?c.sel.filter(x=>x!==k):[...c.sel,k];render()},
  planNext(){const c=cur();if(!c.sel.length)return;
    if(c.keep){const have=(c.list||[]).map(fromDraft).filter(p=>!p.preset||c.sel.includes(p.preset)),hp=have.map(p=>p.preset),fresh=PRESET_ORDER.filter(k=>c.sel.includes(k)&&!hp.includes(k)).map(presetProduct);
      runPlan(fresh,have);(c.list||[]).forEach(d=>{if(d.preset&&!c.sel.includes(d.preset)&&S.supps.some(p=>p.id===d.id))(c.removed=c.removed||[]).push(d.id)});
      c.list=[...have,...fresh].map(toDraft);c.step='edit';c.open={};render();window.scrollTo(0,0);return}
    const list=PRESET_ORDER.filter(k=>c.sel.includes(k)).map(k=>{const ex=S.supps.find(p=>p.preset===k);return ex?JSON.parse(JSON.stringify(ex)):presetProduct(k)});
    c.list=runPlan(list).map(toDraft);c.step='edit';c.open={};render();window.scrollTo(0,0)},
  planBack(){cur().step='pick';render()},
  planEdit(){push({v:'suppPlan',step:'edit',keep:true,sel:[...new Set(S.supps.map(p=>p.preset).filter(Boolean))],list:S.supps.map(p=>toDraft(JSON.parse(JSON.stringify(p)))),open:{},removed:[]})},
  planRm(el){const c=cur(),i=Number(el.dataset.x),d=c.list[i];if(S.supps.some(p=>p.id===d.id))(c.removed=c.removed||[]).push(d.id);c.list.splice(i,1);if(d.preset)c.sel=c.sel.filter(k=>k!==d.preset);c.open={};render();toast(`${d.name} entfernt (wird beim Speichern gelöscht)`)},
  planMode(el){S.settings.suppMode=el.dataset.m;save();const c=cur();c.list=runPlan(c.list.map(fromDraft)).map(toDraft);render();toast(el.dataset.m==='spread'?'Über den Tag verteilt':'Gebündelt')},
  planRecalc(){const c=cur();c.list=runPlan(c.list.map(fromDraft)).map(toDraft);render();toast('Plan neu berechnet')},
  planSave(){const c=cur(),ps=c.list.map(fromDraft);if(!ps.every(validProd))return;
    (c.removed||[]).forEach(id=>{S.supps=S.supps.filter(p=>p.id!==id);Object.keys(S.suppLog).forEach(k=>{S.suppLog[k]=S.suppLog[k].filter(e=>e.pid!==id);if(!S.suppLog[k].length)delete S.suppLog[k]})});
    ps.forEach(p=>{const i=S.supps.findIndex(x=>x.id===p.id);if(i>=0)S.supps[i]=Object.assign({},S.supps[i],p,{since:S.supps[i].since||p.since});else{p.createdMin=nowMin();S.supps.push(p)}});
    save();leaveEdit();toast(`Plan gespeichert: ${ps.length} Supplement${ps.length>1?'s':''}`)},
  dOpen(el){const c=cur(),x=el.dataset.x;c.open[x]=!c.open[x];render()},
  dForm(el){draftRef(el).form=el.dataset.f;render()},
  dPerMulti(el){draftRef(el).perMulti=true;render()},
  dIngAdd(el){draftRef(el).ings.push({key:'custom',name:'',amount:'',unit:'mg'});render()},
  dIngRm(el){draftRef(el).ings.splice(Number(el.dataset.i),1);render()},
  dDoseAdd(el){const d=draftRef(el),l=d.doses[d.doses.length-1];d.doses.push(mkDose('abend',l?l.qty:'1'));render()},
  dDoseRm(el){draftRef(el).doses.splice(Number(el.dataset.i),1);render()},
  dDays(el){const d=draftRef(el);d.days.mode=el.dataset.m;if(d.days.mode==='days'&&!d.days.wd.length)d.days.wd=[0,1,2,3,4,5,6];render()},
  dWd(el){const d=draftRef(el),i=Number(el.dataset.i);d.days.wd=d.days.wd.includes(i)?d.days.wd.filter(x=>x!==i):[...d.days.wd,i];render()},
  eReplan(){const c=cur(),p=fromDraft(c.draft);runPlan([p],S.supps.filter(x=>x.id!==p.id));const keep={stock:c.draft.stock,pack:c.draft.pack,notes:c.draft.notes,remind:c.draft.remind};c.draft=Object.assign(toDraft(p),keep);render();toast('Vorschlag übernommen')},
  eSave(){const c=cur(),p=fromDraft(c.draft);if(!validProd(p))return;const i=S.supps.findIndex(x=>x.id===p.id);
    if(i>=0)S.supps[i]=Object.assign({},S.supps[i],p);else{p.createdMin=nowMin();S.supps.push(p)}save();
    const st=stacks[tab];while(st.length>1&&['suppEdit','suppAdd'].includes(st[st.length-1].v))st.pop();if(!st.some(x=>x.v==='supps'||(x.v==='food'&&x.seg==='supps')))st.push({v:'supps'});render();window.scrollTo(0,0);toast(i>=0?'Gespeichert':'Hinzugefügt')},
  supAddPreset(el){const p=presetProduct(el.dataset.k);runPlan([p],S.supps);push({v:'suppEdit',draft:toDraft(p)})},
  supAddCustom(){push({v:'suppEdit',draft:{id:uid(),preset:null,variant:null,name:'',form:'kapsel',per:'1',ings:[{key:'custom',name:'',amount:'',unit:'mg'}],doses:[mkDose('fruehstueck','1')],days:{mode:'daily',wd:[]},cycle:null,remind:true,stock:'',pack:'',notes:'',paused:false,since:todayKey(),why:[]}})},
  supEdit(el){const p=S.supps.find(x=>x.id===el.dataset.pid);if(p)push({v:'suppEdit',draft:toDraft(p)})},
  supToggle(el){supLogSet(el.dataset.k,el.dataset.pid,el.dataset.did,'take');runNotify();render()},
  supTake(el){supLogSet(el.dataset.k||todayKey(),el.dataset.pid,el.dataset.did,'take');runNotify();render();toast('Abgehakt')},
  grpToggle(el){const c=cur();c.gexp=c.gexp||{};c.gexp[el.dataset.m]=!c.gexp[el.dataset.m];render()},
  supTakeAt(el){const k=el.dataset.k||todayKey(),m=Number(el.dataset.m),xs=dayDoses(k).filter(x=>x.m===m&&x.state==='open');xs.forEach(x=>supLogSet(k,x.p.id,x.d.id,'take'));runNotify();render();toast(xs.length>1?`${xs.length} abgehakt`:'Abgehakt')},
  supSkip(el){supLogSet(el.dataset.k,el.dataset.pid,el.dataset.did,'skip');runNotify();render()},
  supPause(el){const p=S.supps.find(x=>x.id===el.dataset.pid);p.paused=!p.paused;save();render();toast(p.paused?'Pausiert':'Fortgesetzt')},
  supRefill(el){const p=S.supps.find(x=>x.id===el.dataset.pid);p.stock=Math.round(((p.stock||0)+(p.pack||0))*100)/100;save();render();toast('Vorrat aufgefüllt')},
  supExtra(el){const p=S.supps.find(x=>x.id===el.dataset.pid),q=parseNum($('#extraQty').value);if(!q||q<=0){toast('Bitte eine Menge eintragen');return}
    const k=todayKey();(S.suppLog[k]=S.suppLog[k]||[]).push({pid:p.id,did:null,qty:q,t:fromMin(nowMin())});if(p.stock!=null)p.stock=Math.max(0,Math.round((p.stock-q)*100)/100);save();render();toast('Eingetragen')},
  supDel(){cur().confirmDel=true;render()},supDelNo(){cur().confirmDel=false;render()},
  supDelYes(el){const id=el.dataset.pid;S.supps=S.supps.filter(p=>p.id!==id);Object.keys(S.suppLog).forEach(k=>{S.suppLog[k]=S.suppLog[k].filter(e=>e.pid!==id);if(!S.suppLog[k].length)delete S.suppLog[k]});save();back();toast('Gelöscht')},
  supAll(){cur().all=!cur().all;render()},
  supTab(el){cur().ptab=el.dataset.t;render()},
  async nfPerm(){try{const r=await Notification.requestPermission();if(r==='granted'){S.settings.notify=Object.assign(NS(),{enabled:true});save();toast('Mitteilungen erlaubt')}}catch(e){toast('Konnte nicht nach Erlaubnis fragen')}render()},
  async nfTest(){const ok=await showNotif({id:'test-'+Date.now(),title:'FitDash',body:'So sehen deine Erinnerungen aus.',go:'supps'});toast(ok?'Test gesendet':'Mitteilungen sind nicht erlaubt')},
  nfSet(el){S.settings.notify=Object.assign(NS(),{[el.dataset.f]:Number(el.dataset.v)});save();render()},
  async icsExport(){const {ics,n}=buildIcs();if(!n){toast('Keine Erinnerungen zum Exportieren');return}
    const name='fitdash-erinnerungen.ics';
    try{const f=new File([ics],name,{type:'text/calendar'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'FitDash Erinnerungen'});return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast(`${n} Termine exportiert`)}
});
Object.assign(INPUTS,{
  dN(el){draftRef(el).name=el.value;refreshDraftCheck()},
  dPer(el){draftRef(el).per=el.value;refreshDraftCheck()},
  dIng(el){const d=draftRef(el),g=d.ings[Number(el.dataset.i)],f=el.dataset.f;g[f]=el.value;
    if(f==='key'){g.unit=ING[g.key]?ING[g.key].u:'mg';render();return}refreshDraftCheck()},
  dDose(el){const d=draftRef(el),x=d.doses[Number(el.dataset.i)],f=el.dataset.f;
    if(f==='slot'){x.slot=el.value;const s=SLOTS[x.slot];if(s.ref){x.meal=s.meal||'egal';x.train=s.train||'egal'}else x.time=x.time||'08:00';render();return}
    if(f==='time'){x.time=el.value;x.slot='frei';const sel=el.closest('.doseblk').querySelector('[data-f="slot"]');if(sel)sel.value='frei'}else x[f]=el.value;refreshDraftCheck()},
  dCycle(el){draftRef(el).cycle=el.checked?{on:8,off:4}:null;render()},
  dSince(el){if(el.value){draftRef(el).since=el.value>todayKey()?todayKey():el.value;refreshDraftCheck()}},
  dCycleN(el){const d=draftRef(el);if(d.cycle)d.cycle[el.dataset.f]=parseInt(el.value)||0;refreshDraftCheck()},
  eF(el){const d=cur().draft;d[el.dataset.f]=el.type==='checkbox'?el.checked:el.value},
  suppTime(el){if(!el.value)return;S.settings.suppTimes=Object.assign(ST(),{[el.dataset.k]:el.value});save()},
  nf(el){const f=el.dataset.f;S.settings.notify=Object.assign(NS(),{[f]:el.type==='checkbox'?el.checked:el.value});save();if(el.type==='checkbox')render()}
});

Object.assign(VIEWS,{
suppFix(c){
  if(!c.result){const A=analyze(c.base),fx=A.issues.filter(i=>i.fix),rest=A.issues.filter(i=>!i.fix&&i.sev!=='good');
    const html=`<div class="panel small"><span>Wähle, welche Meldungen FitDash lösen soll. Der neue Plan bleibt so nah wie möglich an deinem jetzigen: erst Mengen, dann Uhrzeiten, immer mit der kleinsten Änderung. Du siehst das Ergebnis, bevor etwas gespeichert wird.</span></div>
      ${fx.length?`<div class="rowflex"><span class="small muted">${c.sel.length} von ${fx.length} ausgewählt</span><button class="link small" data-a="fixAll">${c.sel.length===fx.length?'Keine':'Alle'} auswählen</button></div>
      <div class="list">${fx.map(i=>{const on=c.sel.includes(i.fid);return `<button class="rowbtn pick${on?' on':''}" data-a="fixPick" data-f="${esc(i.fid)}" aria-pressed="${on}"><span class="pickbox" aria-hidden="true">${on?CHECK_SVG:''}</span><span class="grow"><b><i class="dot ${i.sev==='bad'?'missed':i.sev==='tip'?'booked':'pending'}" style="display:inline-block;margin-right:6px"></i>${esc(i.title)}</b><br><span class="muted small">${esc(i.txt)}</span></span></button>`}).join('')}</div>
      <button class="btn primary wide" data-a="fixRun" ${c.sel.length?'':'disabled'}>${c.sel.length} Meldung${c.sel.length===1?'':'en'} beheben</button>`:'<div class="panel muted">Nichts automatisch zu beheben.</div>'}
      ${rest.length?`<h2>Nur Hinweise</h2><span class="muted small">Diese Meldungen betreffen deine Gesundheit oder Medikamente und lassen sich nicht per Plan lösen.</span><div class="isslist">${rest.map(issueHtml).join('')}</div>`:''}`;
    return{title:'Beheben',sub:'Meldungen auswählen',html}}
  const R=c.result,A=analyze(R.list),open=A.issues.filter(i=>i.sev!=='good'&&i.sev!=='info');
  const changed=R.list.filter(p=>{const o=c.base.find(x=>x.id===p.id);return !o||planLine(o)!==planLine(p)});
  const html=`${changed.length?`<h2>Änderungen</h2><div class="list">${changed.map(p=>{const o=c.base.find(x=>x.id===p.id);return `<div style="flex-direction:column;align-items:stretch;gap:3px"><b>${esc(p.name)}</b><span class="small muted"><s>${esc(planLine(o))}</s></span><span class="small">→ ${esc(planLine(p))}</span></div>`}).join('')}</div>`:'<div class="panel muted small">Keine Änderung nötig.</div>'}
    ${R.failed.length?`<div class="isslist">${R.failed.map(i=>`<div class="iss iss-warn"><i class="isd"></i><span class="grow"><b>Nicht automatisch lösbar: ${esc(i.title)}</b><span class="small">Hier musst du selbst entscheiden, z. B. ein Supplement pausieren oder eine andere Packung nehmen.</span></span></div>`).join('')}</div>`:''}
    <h2>Neuer Tagesplan</h2><div class="panel">${timeline(R.list)}</div><div class="panel">${weekGrid(R.list)}</div>
    <h2>Danach noch offen</h2><div class="isslist">${open.map(issueHtml).join('')||'<div class="iss iss-good"><i class="isd"></i><span class="grow"><b>Alles im grünen Bereich</b><span class="small">Keine Warnungen mehr in deinem Plan.</span></span></div>'}</div>
    <div class="rowflex"><button class="btn" data-a="fixBack">‹ Auswahl ändern</button><button class="btn primary" data-a="fixApply" ${changed.length?'':'disabled'}>Übernehmen</button></div>`;
  return{title:'Beheben',sub:'Vorschlag prüfen',html}}
});
Object.assign(A,{
  fixStart(el){const c=cur(),src=el.dataset.src,base=src==='plan'?c.list.map(fromDraft):JSON.parse(JSON.stringify(S.supps));
    const fx=analyze(base).issues.filter(i=>i.fix);push({v:'suppFix',src,base,sel:fx.filter(i=>i.sev!=='tip'||true).map(i=>i.fid),result:null})},
  fixPick(el){const c=cur(),f=el.dataset.f;c.sel=c.sel.includes(f)?c.sel.filter(x=>x!==f):[...c.sel,f];render()},
  fixAll(){const c=cur(),fx=analyze(c.base).issues.filter(i=>i.fix);c.sel=c.sel.length===fx.length?[]:fx.map(i=>i.fid);render()},
  fixRun(){const c=cur();c.result=autoFix(c.base,c.sel);render();window.scrollTo(0,0)},
  fixBack(){cur().result=null;render()},
  fixApply(){const c=cur(),R=c.result;R.log.forEach(l=>{const p=R.list.find(x=>x.id===l.pid);if(p){p.why=(p.why||[]).filter(w=>!w.startsWith('Angepasst:'));p.why.push('Angepasst: '+l.txt+'.')}});
    const st=stacks[tab];st.pop();
    if(c.src==='plan'){const pl=st[st.length-1];if(pl&&pl.v==='suppPlan')pl.list=R.list.map(toDraft);render();window.scrollTo(0,0);toast('Plan angepasst, noch nicht gespeichert')}
    else{S.supps=R.list.map(p=>Object.assign({},S.supps.find(x=>x.id===p.id)||{},p));save();runNotify();render();window.scrollTo(0,0);toast('Plan angepasst und gespeichert')}}
});
