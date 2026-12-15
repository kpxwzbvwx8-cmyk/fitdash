"use strict";
/* ==========================================================================
   FitDash 2 · Bereiche
   Ernährung  = Heute (Tagebuch, Energie) · Woche · Supplements · Ziele
   Aktivität  = Training · Schritte
   Körper     = Gewicht · Maße · Werte (BMI, Körperfett, Grundumsatz) · Fotos
   Profil     = persönliche Daten; Einstellungen gebündelt
   Jede Information hat genau einen Ort, andere Stellen verlinken dorthin.
   ========================================================================== */

function sectionTitle(t,link){return `<div class="sect"><h2>${t}</h2>${link||''}</div>`}

/* ---------- Energiebilanz des Tages (einzige Stelle mit der vollen Aufschlüsselung) ---------- */
function dayEnergy(k){const d=S.days[k]||{},T=dayFood(k),E=energyParts(d,k,T.kcal),rest=E.rest,r0=E.restRaw,cap=curBMR()?Math.round(curBMR()*1.15):null,a={v:E.act,src:E.actSrc,bad:activeFor(d,k).bad},tef=E.tef,burned=E.total,bal=burned-T.kcal;
  const row=(l,v,sub,cls)=>`<div class="${cls||''}"><span class="grow">${l}${sub?`<span class="tiny muted">${sub}</span>`:''}</span><b class="num">${v}</b></div>`;
  return `<div class="list ebal">
    ${row('Ruheenergie',fmtInt(rest)+' kcal',r0>0?(cap&&r0>cap?`Health ${fmtInt(r0)}, begrenzt`:'Apple Health'):'Grundumsatz (Formel)')}
    ${row('Aktivität',fmtInt(a.v)+' kcal',a.src==='health'?((AF()<0.99?`Health ${fmtInt(kc('active',d.active))}, gewertet ${Math.round(AF()*100)} %`:'Apple Health')+(activeFor(d,k).cut?` · Krafttraining −${fmtInt(activeFor(d,k).cut)} (Uhr überschätzt)`:'')):a.src==='est'?(a.bad?`Health meldet ${fmtInt(a.bad)}, unplausibel · aus Schritten geschätzt`:'aus Schritten und Training geschätzt'):'noch keine Daten')}
    ${tef?row('Verdauung',fmtInt(tef)+' kcal','ca. 10 % der Zufuhr'):''}
    ${row('<b>Verbraucht</b>','<b>'+fmtInt(burned)+' kcal</b>','','sum')}
    ${row('Gegessen',fmtInt(T.kcal)+' kcal','')}
    ${row(`<b>${bal>=0?'Defizit':'Überschuss'}</b>`,T.kcal?`<b class="${bal>=0?'pos':'neg'}">${fmtInt(Math.abs(bal))} kcal</b>`:'–','','sum')}
  </div><button class="link small" data-a="push" data-v="energyCheck">Wie wird der Verbrauch berechnet? ›</button>`}

/* ---------- Ernährung ---------- */
Object.assign(VIEWS,{food(c){
  const seg=c.seg||'today',tk=todayKey();let top='',html='',sub='';
  if(seg==='today'){const r=VIEWS.track(c),k=c.k||tk;top=r.top;
    html=r.html+sectionTitle('Energiebilanz',k===tk?'':`<span class="muted small">${fmtDay(k)}</span>`)+dayEnergy(k);sub=k===tk?fmtDayLong(k):fmtDay(k)}
  else if(seg==='week'){const ws=weekStart(c.k?parseYmd(c.k):new Date()),rows=deficitRows(ws),eat=rows.filter(r=>r.eaten!=null);
    const keys=Array.from({length:14},(_,i)=>ymd(addDays(new Date(),-i)));
    html=`<div class="panel">${deficitTable(rows,true)}${restingMissing(rows.map(r=>r.k))?'<span class="small st-pending">Grundumsatz fehlt: Größe, Geburtsdatum und Geschlecht im Profil ergänzen.</span>':''}</div>
      <button class="btn" data-a="week" data-k="${ymd(ws)}">Wochenbewertung ${weekLabel(ws)} ›</button>
      ${sectionTitle('Letzte 14 Tage')}<div class="list">${keys.map(k=>`<button class="rowbtn" data-a="foodDay" data-k="${k}"><span class="grow">${fmtDay(k)}</span><span class="num">${S.days[k]&&(S.days[k].kcal||dayFood(k).kcal)?fmtInt(dayFood(k).kcal)+' kcal':'–'}</span>${chip(nutrStatus(k))}</button>`).join('')}</div>`;
    sub=`${weekLabel(ws)}${eat.length?` · Ø ${fmtInt(eat.reduce((a,r)=>a+r.eaten,0)/eat.length)} kcal gegessen`:''}`}
  else if(seg==='supps'){const r=VIEWS.supps(c);top=r.top||'';html=r.html||'';sub='Einnahmen, Plan und Wissen'}
  else{const r=VIEWS.nutrGoals(c);top=r.top||'';
    html=`${r.html||''}<div class="list">
      <button class="rowbtn" data-a="push" data-v="waterGoal"><span class="grow"><b>Trinkziel</b><span class="muted small">${fmt1(waterGoal(tk)/1000)} l pro Tag</span></span><span class="chev">›</span></button>
      <button class="rowbtn" data-a="push" data-v="goals"><span class="grow"><b>Ziel & Plan</b><span class="muted small">Zielgewicht, Tempo und daraus deine Kalorien</span></span><span class="chev">›</span></button>
      <button class="rowbtn" data-a="push" data-v="kbank"><span class="grow"><b>Kalorien-Konto</b><span class="muted small">${S.kbank?(S.kbank.type==='save'?'Ansparen für ':'Ausgleich: ')+esc(S.kbank.name):'Für ein Event ansparen oder einen Ausreißer ausgleichen'}</span></span><span class="chev">›</span></button>
      <button class="rowbtn" data-a="push" data-v="recipes"><span class="grow"><b>Meine Rezepte</b><span class="muted small">${recipes().length} gespeichert · Gerichte mit einem Tipp eintragen</span></span><span class="chev">›</span></button>
      <button class="rowbtn" data-a="push" data-v="foods"><span class="grow"><b>Meine Lebensmittel</b><span class="muted small">${Object.keys(S.foods||{}).length} gespeichert</span></span><span class="chev">›</span></button></div>`;sub='Kalorien, Makros, Trinken'}
  return{title:'Ernährung',sub,status:seg==='today'&&(c.k||tk)===tk?nutrStatus(tk):null,top,html}},

/* ---------- Aktivität ---------- */
move(c){const seg=c.seg||'training';let r;
  if(seg==='steps')r=VIEWS.steps(c);else if(seg==='progress'){if(!c.per)c.per='month';const sc=Object.assign(Object.create(c),{seg:'sport',noSeg:true});r=VIEWS.stats(sc);r.html=`<span class="muted small">Ø Gewicht pro Vorlage und Übung, nach Zeitraum.</span>`+r.html}else r=VIEWS.workout(c);
  return{title:'Aktivität',sub:{steps:'Schritte',progress:'Kraftentwicklung',training:'Krafttraining'}[seg],status:seg==='progress'?null:r.status,top:r.top||'',html:r.html||''}},

/* ---------- Körper ---------- */
bodyHub(c){const hs=c.hs||'weight';let r;
  if(hs==='measures')r=VIEWS.body(c);else if(hs==='photos')r=VIEWS.photos(c);else if(hs==='values')r=VIEWS.bodyValues(c);else{c.seg='weight';c.noSeg=true;r=VIEWS.stats(c)}
  return{title:'Körper',sub:{weight:'Gewicht',measures:'Körpermaße',values:'Körperwerte',photos:'Fortschrittsfotos'}[hs],top:r.top||'',html:r.html||''}},

bodyValues(){const p=S.profile,w=latestWeight(),b=bmiVal(),bf=bodyFat(),bmr=curBMR(),t=weightTrend(60),prim=bf[0];
  const miss=[];if(!p.height)miss.push('Größe');if(!p.birth)miss.push('Geburtsdatum');if(!p.sex)miss.push('Geschlecht');
  const html=`${miss.length?`<button class="notice" data-a="tab" data-t="more"><b>Profil ergänzen</b><span>Für BMI, Körperfett und Grundumsatz fehlt: ${miss.join(', ')} ›</span></button>`:''}
    <div class="panel"><div class="kpis">
      <div class="kpi"><b>${t.length?fmt1(t[t.length-1].ema):w?fmt1(w.v):'–'}</b><span>kg Trendgewicht</span></div>
      <div class="kpi"><b>${b?fmt1(b):'–'}</b><span>BMI${b?' · '+bmiCat(b)[0]:''}</span></div>
      <div class="kpi"><b>${prim?fmt1(prim.v)+' %':'–'}</b><span>Körperfett${prim?' · '+bfCat(prim.v,p.sex):''}</span></div></div>
      ${b?`<div class="bmiwrap" aria-label="BMI ${fmt1(b)} auf der Skala von 15 bis 35"><div class="bmi"><i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i></div><span class="bmimark" style="left:${Math.max(1,Math.min(99,(b-15)/20*100))}%"></span></div><div class="scale tiny muted"><span style="left:0">15</span><span style="left:17.5%">18,5</span><span style="left:50%">25</span><span style="left:75%">30</span><span style="left:100%">35</span></div>`:''}
      <span class="muted tiny">Der BMI berücksichtigt keine Muskelmasse. Aussagekräftiger ist der Körperfettanteil.</span></div>
    ${sectionTitle('Körperfett')}<div class="list">${bf.length?bf.map((x,i)=>`<div><span class="grow"><b>${x.method}</b>${i===0?' <span class="chip st-met">Hauptwert</span>':''}<span class="muted tiny">${x.note}</span></span><b class="num">${fmt1(x.v)} %</b></div>`).join(''):'<div class="muted">Noch nicht berechenbar.</div>'}
      ${bfMissing().length?`<div class="small muted">Für die genaue Umfang-Methode fehlt: ${bfMissing().join(', ')}.</div><button class="rowbtn" data-a="hubSeg" data-s="measures"><span class="grow">Umfänge eintragen</span><span class="chev">›</span></button>`:''}</div>
    ${sectionTitle('Grundumsatz')}<div class="panel"><div class="rowflex"><span>${bmrSrc()?esc(bmrSrc()):'Grundumsatz'}</span><b class="num">${bmr?fmtInt(bmr)+' kcal':'–'}</b></div>
      <span class="muted tiny">Energie, die dein Körper in Ruhe braucht. Grundlage für Verbrauch und Kalorienziel. Ändern im Profil.</span></div>`;
  return{title:'Körperwerte',html}},

/* ---------- Profil (nur persönliche Daten) ---------- */
profile(){const p=S.profile;
  const html=`<div class="panel">
      <label class="field" for="pfName">Name<input id="pfName" type="text" value="${esc(p.name)}" data-in="prof" data-f="name" autocomplete="given-name"></label>
      <div class="field">Geschlecht<div class="seg"><button class="${p.sex==='m'?'on':''}" data-a="pfSex" data-s="m">männlich</button><button class="${p.sex==='w'?'on':''}" data-a="pfSex" data-s="w">weiblich</button></div></div>
      <div class="grid2"><label class="field" for="pfHeight">Größe (cm)<input id="pfHeight" type="text" inputmode="numeric" value="${p.height??''}" data-in="prof" data-f="height"></label>
      <label class="field" for="pfBirth">Geburtsdatum<input id="pfBirth" type="date" max="${todayKey()}" value="${p.birth??''}" data-in="prof" data-f="birth"></label></div>
      <span class="muted tiny">Brauche ich für Grundumsatz, Körperfett und sinnvolle Ziele. Alles bleibt auf deinem iPhone.</span></div>
    ${fold('mBmr','Grundumsatz',curBMR()?`${fmtInt(curBMR())} kcal · ${bmrSrc()}`:'Profil ergänzen',`${bmrLine()}<span class="small">Automatisch nach Mifflin-St Jeor aus Gewicht, Größe, Alter und Geschlecht, passt sich bei jeder Wiegung an.</span>
      <label class="field" for="bmr">Eigener Wert (optional)<input id="bmr" type="text" inputmode="numeric" placeholder="${estBMR()?'automatisch: '+fmtInt(estBMR()):'z. B. 1750'}" value="${S.settings.bmr??''}" data-in="bmr"></label><span class="muted tiny">Leer lassen = automatisch.</span>`)}`;
  return{title:'Profil',html}},

/* ---------- Profil & Einstellungen ---------- */
more(){const p=S.profile,a=ageYears(),row=(v,t,sub)=>`<button class="rowbtn" data-a="push" data-v="${v}"><span class="grow"><b>${t}</b>${sub?`<span class="muted small">${sub}</span>`:''}</span><span class="chev">›</span></button>`;
  const R=goalCalc(),th=S.settings.theme||'system';
  const html=`<button class="profcard" data-a="push" data-v="profile"><span class="avatar lg">${initials()||'?'}</span><span class="grow"><b>${esc(p.name||'Profil anlegen')}</b><span class="muted small">${[a!=null?a+' Jahre':null,p.height?p.height+' cm':null,p.sex?({m:'männlich',w:'weiblich'})[p.sex]:null].filter(Boolean).join(' · ')||'Größe, Geburtsdatum, Geschlecht'}</span></span><span class="chev">›</span></button>
    ${sectionTitle('Ziele')}<div class="list">
      ${row('goalHub','Ziele & Plan',R.missing?'Gewicht, Ernährung, Schritte, Training':`${GOAL_TYPES.find(x=>x[0]===R.type)[1]} · ${fmtInt((macroCalc().kcal)||R.intake)} kcal · ${fmtInt(S.settings.stepGoal)} Schritte · ${splitMode()?esc(activeSplit().name):wTarget()+'× Training'}`)}</div>
    ${sectionTitle('Ernährung')}<div class="list">
      ${row('nutrGoals','Kalorien & Makros',(()=>{const M=macroCalc();return M.missing?'Automatisch, sobald ein Ziel steht':`${fmtInt(M.kcal)} kcal · ${fmtInt(M.prot)} g Eiweiß · ${M.custom?'eigene Vorgaben':'automatisch'}`})())}
      ${row('waterGoal','Trinkziel',`${fmt1(waterGoal(todayKey())/1000)} l pro Tag`)}
      ${row('recipes','Meine Rezepte',`${recipes().length} gespeichert`)}
      ${row('foods','Meine Lebensmittel',Object.values(S.foods||{}).filter(f=>!f.base||f.uses).length+' gespeichert')}</div>
    ${sectionTitle('Daten')}<div class="list">
      ${row('sync','Apple Health & Kurzbefehl',S.lastSync?'Zuletzt '+new Date(S.lastSync).toLocaleString('de-DE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Einrichten')}
      ${row('energyCheck','Verbrauch & Energie-Check',`Aktive Energie zählt zu ${Math.round(AF()*100)} %`)}
</div>
    ${sectionTitle('App')}<div class="list">
      ${row('notify','Erinnerungen',NS().enabled?'An':'Aus')}
      ${row('restPush','Pausen-Timer',S.settings.restPush&&S.settings.restPush.on?'Benachrichtigung an · auch bei gesperrtem iPhone':'Benachrichtigung bei Pausenende einrichten')}
      ${row('appearance','Darstellung',`${{system:'Automatisch',light:'Hell',dark:'Dunkel'}[th]} · Schrift ${({s:'klein',m:'normal',l:'groß'})[S.settings.uiSize||'m']}`)}
      ${row('customize','Startseite','Welche Kacheln, in welcher Reihenfolge')}</div>
    ${fold('mBackup','Datensicherung',S.lastBackup?'Letztes Backup: '+new Date(S.lastBackup).toLocaleDateString('de-DE',{day:'numeric',month:'long'}):'Noch kein Backup',`<span class="muted small">Deine Daten liegen nur auf diesem iPhone. Sichere ab und zu ein Backup, z. B. in „Dateien“ oder iCloud Drive. Fotos sind nicht enthalten.</span>
      <button class="btn primary" data-a="backupShare">Backup als Datei sichern</button>
      <label class="btn" for="restoreFile" style="cursor:pointer">Aus Datei wiederherstellen</label><input id="restoreFile" type="file" accept=".json,application/json" hidden>
      ${fold('mBackupTxt','Als Text sichern oder einfügen','',`<button class="btn" data-a="backupCopy">Backup als Text kopieren</button><label class="field" for="restorebox">Backup-Text einsetzen<textarea id="restorebox" placeholder="Backup-Text hier einsetzen"></textarea></label><button class="btn sm" data-a="restore">Wiederherstellen</button>`,{cls:'inner'})}`,{open:backupDue()})}
    ${fold('mApp','Über FitDash',`Version ${APP_VERSION}`,`<button class="btn" data-a="updateNow">Nach Update suchen</button><span class="muted tiny">Updates laden beim Öffnen automatisch. Deine Daten bleiben erhalten.</span>
      <span class="small"><b>Auf den Home-Bildschirm:</b> In Safari auf <b>Teilen</b> und dann <b>Zum Home-Bildschirm</b>.</span>`)}
    ${fold('mReset','Alle Daten löschen','',S._confirmReset?`<span>Wirklich alle Daten löschen? Das lässt sich nicht rückgängig machen.</span><div class="rowflex"><button class="btn" data-a="resetNo">Abbrechen</button><button class="btn danger" data-a="resetYes">Alles löschen</button></div>`:`<span class="muted small">Löscht Tage, Trainings, Maße, Supplements und Lebensmittel auf diesem Gerät.</span><button class="btn danger" data-a="reset">Alle Daten löschen</button>`,{cls:'danger'})}`;
  return{title:'Profil & Einstellungen',html}},

/* ---------- Kalender bleibt, heißt jetzt Verlauf ---------- */
});
{const _cal=VIEWS.calendar;VIEWS.calendar=c=>{const r=_cal(c);return Object.assign(r,{title:'Verlauf',sub:'Tage, Wochen, Ziele'})}}

Object.assign(A,{
  foodDay(el){const c=stacks.track[0];c.seg='today';c.k=el.dataset.k;stacks.track=[c];render();window.scrollTo(0,0)}
});
// Ansichten, die früher als eigene Seiten geöffnet wurden, öffnen jetzt den passenden Bereich
const _push=push;
const ROUTES={nutrition:['track','today'],track:['track','today'],supps:['track','supps'],nutrGoals:['track','goals'],steps:['move','steps'],workout:['move','training'],body:['stats','measures'],photos:['stats','photos'],stats:['stats','weight'],profile:['more',null],more:['more',null],calendar:['cal',null]};
push=function(o){
  const m=ROUTES[o&&o.v];if(m&&!m[1]&&!o.keep){if(tab!==m[0])switchTab(m[0]);if(o.v==='profile'){_push(o)}return}if(m&&!o.keep){goArea(m[0],m[1]);return}_push(o)};
