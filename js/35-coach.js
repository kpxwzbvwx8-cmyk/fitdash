"use strict";
/* ==========================================================================
   Coach: schützt das Ziel (abnehmen, Muskeln behalten und aufbauen)
   1. Muskelschutz: Kraft sinkt, während du abnimmst → Defizit verkleinern / Diätpause
   2. Wiege-Erinnerung (Mo/Mi/Fr) und wöchentliche Backup-Erinnerung
   3. Schlaf aus Apple Health mit Wochenziel (Mindestwert aus deinem Ziel abgeleitet)
   4. Rekomposition: Gewicht und Bauchumfang zusammen bewerten
   5. Diätpause: nach 10 Wochen Defizit 2 Wochen Erhaltungskalorien, Plan verschiebt sich mit
   6. Sätze pro Muskelgruppe und Woche im Fortschritt
   ========================================================================== */
const avgA=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};

// ---------- 1. Muskelschutz ----------
// Bester Satz (geschätztes 1-Wdh.-Maximum) der letzten 3 Wochen gegen den besten Satz 3–7 Wochen davor, je Übung.
function strengthTrend(){const a=ymd(addDays(new Date(),-21)),b=ymd(addDays(new Date(),-49)),by={};
  S.sessions.filter(s=>s.date>=b).forEach(s=>(s.exercises||[]).forEach(e=>{const v=prE1(e.sets||[]);if(!v||!e.name)return;const n=norm(e.name);
    (by[n]=by[n]||{name:e.name,rec:[],old:[]})[s.date>=a?'rec':'old'].push(v)}));
  const list=Object.values(by).filter(x=>x.rec.length&&x.old.length).map(x=>({name:x.name,pct:(Math.max(...x.rec)-Math.max(...x.old))/Math.max(...x.old)*100}));
  return list.length?{n:list.length,med:median(list.map(x=>x.pct)),list:list.sort((x,y)=>x.pct-y.pct)}:null}
function muscleGuard(){const T=strengthTrend();if(!T||T.n<3||T.med>-5)return null;const w=latestWeight(),r=rateRecent(21),loss=r!=null&&w?Math.max(0,-r/w.v*100):null;
  const fast=loss!=null&&loss>=0.8,worst=T.list.slice(0,3).map(x=>`${x.name} ${fmt1(x.pct)} %`).join(', ');
  return{level:fast?'warn':'tip',title:fast?'Kraft sinkt bei schnellem Abnehmen':'Kraft sinkt',med:T.med,loss,
    body:`Deine besten Sätze liegen im Schnitt ${fmt1(-T.med)} % unter denen vor 3–7 Wochen (${worst}).`+(fast?` Gleichzeitig nimmst du ${fmt1(loss)} % deines Gewichts pro Woche ab. Das spricht dafür, dass auch Muskeln verloren gehen. Vorschlag: Abnehm-Tempo im Plan senken oder eine Diätpause einlegen.`:' Prüf Schlaf, Eiweiß und Erholung. Hält das an, Abnehm-Tempo senken oder Diätpause einlegen.')}}

// ---------- 3. Schlaf ----------
// Zwei Werte, beide mit Mindestwert aus dem Hauptziel (im Defizit und beim Muskelaufbau):
//  Schlafdauer Ø mind. 7 h · Schlafwert Ø mind. 80 (nur wenn die Uhr einen Schlafwert liefert).
//  Das Wochenziel ist erreicht, wenn beide Schnitte reichen. Höher setzen geht, niedriger nicht.
const SLEEP_MIN_H=7,SLEEP_MIN_SCORE=80;
function sleepCfg(){return Object.assign({h:SLEEP_MIN_H,score:SLEEP_MIN_SCORE},S.settings.sleepGoal||{})}
function sleepTarget(){const c=sleepCfg();return{h:Math.max(SLEEP_MIN_H,+c.h||SLEEP_MIN_H),score:Math.max(SLEEP_MIN_SCORE,+c.score||SLEEP_MIN_SCORE)}}
const hasSleep=()=>Object.values(S.days).some(d=>d&&(d.sleep>0||d.sleepScore>0));
function sleepAvg(from,to,f){const v=[];for(let k=from;k<=to;k=ymd(addDays(parseYmd(k),1))){const x=(S.days[k]||{})[f];if(x>0)v.push(x)}return{avg:avgA(v),n:v.length}}
const fmtH=v=>v==null?'–':fmt1(v)+' h',fmtSc=v=>v==null?'–':fmtInt(v);
// Bewertung eines Zeitraums: Dauer zählt immer, Schlafwert nur wenn vorhanden
function sleepEval(from,to){const T=sleepTarget(),d=sleepAvg(from,to,'sleep'),s=sleepAvg(from,to,'sleepScore');
  const okH=d.n?d.avg>=T.h:null,okS=s.n?s.avg>=T.score:null,parts=[okH,okS].filter(x=>x!=null);
  return{T,d,s,ok:parts.length?parts.every(Boolean):null,p:Math.min(d.n?d.avg/T.h:9,s.n?s.avg/T.score:9)}}
GOAL_DEFS.push({id:'sleep',scope:'week',area:'body',name:'Schlaf Ø',icon:()=>'<svg class="i" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',go:['stats','sleep'],set:'sleepGoal',
  has:()=>hasSleep(),
  week:ws=>{const tk=todayKey(),s=ymd(ws),e=ymd(addDays(ws,6)),E=sleepEval(s,e<tk?e:tk);if(E.ok==null)return{st:'nodata',p:0,txt:'keine Daten'};
    const done=e<tk,txt=[E.d.n?`Ø ${fmtH(E.d.avg)} / ${fmtH(E.T.h)}`:'',E.s.n?`Wert ${fmtSc(E.s.avg)} / ${E.T.score}`:''].filter(Boolean).join(' · ');
    return{st:E.ok?(done?'met':'pending'):done?'missed':'pending',p:Math.min(1.5,E.p),txt}}});
function sleepView(){const T=sleepTarget(),c=sleepCfg(),tk=todayKey(),f7=ymd(addDays(new Date(),-6)),E7=sleepEval(f7,tk),a28=sleepAvg(ymd(addDays(new Date(),-27)),tk,'sleep');
  const lastK=(()=>{for(let i=0;i<4;i++){const k=ymd(addDays(new Date(),-i)),d=S.days[k];if(d&&(d.sleep>0||d.sleepScore>0))return k}return null})(),ld=lastK?S.days[lastK]:null;
  const pts=f=>{const o=[];for(let i=29;i>=0;i--){const k=ymd(addDays(new Date(),-i)),v=(S.days[k]||{})[f];if(v>0)o.push({k,label:prLbl(k),v})}return o},ph=pts('sleep'),ps=pts('sleepScore');
  const cls=(v,t)=>v==null?'':v>=t?'pos':'neg';
  return `<div class="panel"><div class="kpis"><div class="kpi"><b>${ld&&ld.sleep?fmtH(ld.sleep):'–'}</b><span>${lastK===tk?'letzte Nacht':lastK?'zuletzt '+prLbl(lastK):'letzte Nacht'}${ld&&ld.sleepScore?' · Wert '+ld.sleepScore:''}</span></div>
      <div class="kpi"><b class="${cls(E7.d.avg,T.h)}">${fmtH(E7.d.avg)}</b><span>Ø 7 Nächte (Ziel ${fmtH(T.h)})</span></div>
      <div class="kpi"><b class="${cls(E7.s.avg,T.score)}">${fmtSc(E7.s.avg)}</b><span>Schlafwert Ø (Ziel ${T.score})</span></div></div>
    ${ph.length?`<div class="chart">${lineChart(ph,'h')}</div>`:'<span class="small muted">Noch keine Schlafdaten. Unten eintragen oder per Kurzbefehl schicken.</span>'}
    ${ps.length>1?`<b class="small">Schlafwert</b><div class="chart">${lineChart(ps,'')}</div>`:''}
    ${a28.n?`<span class="tiny muted">Ø 4 Wochen: ${fmtH(a28.avg)} aus ${a28.n} Nächten.</span>`:''}</div>
  ${typeof sleepEntryHtml==='function'?sleepEntryHtml():''}
  <div class="panel"><b>Schlafziel</b><span class="small">Abgeleitet aus deinem Ziel: Im Kaloriendefizit verlierst du mit wenig Schlaf deutlich mehr Muskeln und weniger Fett, und Muskelaufbau braucht Erholung. Deshalb gilt im Wochenschnitt mindestens <b>${SLEEP_MIN_H} h</b> Schlafdauer und, wenn deine Uhr einen Schlafwert liefert, mindestens Schlafwert <b>${SLEEP_MIN_SCORE}</b>. Das Wochenziel ist erreicht, wenn beides passt. Höher setzen geht, niedriger nicht.</span>
    <div class="minmax" style="grid-template-columns:1fr 1fr"><label class="field" for="slT">Dauer Ø (h)<input id="slT" type="text" inputmode="decimal" value="${fmt1(T.h)}" data-in="slT"></label>
    <label class="field" for="slS">Schlafwert Ø<input id="slS" type="text" inputmode="numeric" value="${T.score}" data-in="slS"></label></div></div>
  ${fold('slHow','Schlaf in den Kurzbefehl aufnehmen','einmalig',`<ol class="steps-guide small">
    <li>Im Kurzbefehl <b>${esc(S.settings.shortcut)}</b> vor „daten kombinieren“: <b>Health-Messungen suchen</b>, Typ <i>Schlaf</i>, Filter: Startdatum innerhalb der letzten 2 Tage, Enddatum innerhalb des letzten 1 Tages, Quelle ist deine Apple Watch, Wert ist nicht Wach, Wert ist nicht Im Bett.</li>
    <li><b>Mit jedem Objekt wiederholen</b>, darin <b>Zeit zwischen Datumsangaben abrufen</b>: Startdatum bis Enddatum in Minuten.</li>
    <li>Nach der Wiederholung: <b>Statistik berechnen</b>, Summe der Wiederholungsergebnisse.</li>
    <li><b>Text</b>:<pre class="mono">FITDASH\ndatum: [Aktuelles Datum]\nschlaf: [Statistik] min</pre>und mit <b>Zu Variable hinzufügen</b> an <code>daten</code> hängen.</li>
    <li>Schlafwert (falls vorhanden) genauso mit <code>schlafwert: [Wert]</code>.</li></ol>
    <span class="tiny muted">Die Nacht zählt zum Tag, an dem du aufwachst.</span>`)}`}
Object.assign(INPUTS,{
  slT(el){const v=parseNum(el.value),c=sleepCfg();if(v>0){c.h=Math.max(SLEEP_MIN_H,Math.min(10,v));S.settings.sleepGoal=c;save()}},
  slS(el){const v=parseNum(el.value),c=sleepCfg();if(v>0){c.score=Math.max(SLEEP_MIN_SCORE,Math.min(100,Math.round(v)));S.settings.sleepGoal=c;save()}}});
VIEWS.sleepGoal=function(){return{title:'Schlaf',sub:'Ziel und Verlauf',html:sleepView()}};
HUBS.bodyHub.segs.push(['sleep','Schlaf']);
{const _b=VIEWS.bodyHub;VIEWS.bodyHub=function(c){if(c.hs==='sleep')return{title:'Körper',sub:'Schlaf',top:'',html:sleepView()};const r=_b(c);
  if((c.hs||'weight')==='weight'){const rc=recompCard();if(rc)r.html=rc+r.html}return r}}

// ---------- 4. Rekomposition ----------
function recompCard(){const tr=weightTrend(60);if(tr.length<2)return '';const from=ymd(addDays(new Date(),-28)),old=tr.filter(x=>x.k<=from).pop()||tr[0],now=tr[tr.length-1];
  if((parseYmd(now.k)-parseYmd(old.k))/864e5<14)return '';const dW=now.ema-old.ema;
  const wn=['Bauch','Taille'].find(m=>mEntries(m).length>=2),me=wn?mEntries(wn):[],mOld=me.filter(x=>x.k<=from).pop()||me[0],mNow=me[me.length-1];
  const hasM=mOld&&mNow&&mOld.k!==mNow.k&&(parseYmd(mNow.k)-parseYmd(mOld.k))/864e5>=14,dM=hasM?mNow.v-mOld.v:null;
  let tone='',t,x;
  if(dM==null){t='Bauchumfang fehlt';x='Ohne zwei Messungen im Abstand von 2 Wochen kann FitDash Fett und Muskeln auf der Waage nicht auseinanderhalten. Einmal pro Woche messen reicht.'}
  else if(dW<=-0.5&&dM<=-0.5){tone='pos';t='Fett geht runter';x='Gewicht und Bauch sinken gemeinsam. Genau so soll es sein.'}
  else if(Math.abs(dW)<0.5&&dM<=-1){tone='pos';t='Rekomposition';x='Das Gewicht bleibt, der Bauch wird schmaler: Fett geht runter, Muskeln kommen sehr wahrscheinlich dazu. Fortschritt, auch wenn die Waage steht.'}
  else if(dW>=0.5&&dM<=0.3){tone='pos';t='Muskelaufbau';x='Mehr Gewicht bei gleichem Bauch spricht für Muskeln.'}
  else if(dW<=-0.5&&dM>-0.5){tone='';t='Gewicht runter, Bauch gleich';x='Kann Wasser oder Darminhalt sein, im ungünstigen Fall auch Muskeln. Eiweiß, Training und Schlaf im Blick behalten und weiter messen.'}
  else if(dW>=0.5&&dM>0.3){tone='neg';t='Fett nimmt zu';x='Gewicht und Bauch steigen. Kalorien prüfen.'}
  else{t='Stabil';x='Gewicht und Bauch haben sich kaum verändert.'}
  return `<div class="panel recomp"><b>Körper in 4 Wochen: <span class="${tone}">${t}</span></b>
    <div class="kpis"><div class="kpi"><b class="${dW<0?'pos':dW>0?'neg':''}">${dW>0?'+':dW<0?'−':'±'}${fmt1(Math.abs(dW))}</b><span>kg Trendgewicht</span></div>
    <div class="kpi"><b class="${dM==null?'':dM<0?'pos':dM>0?'neg':''}">${dM==null?'–':(dM>0?'+':dM<0?'−':'±')+fmt1(Math.abs(dM))}</b><span>cm ${esc(wn||'Bauch')}</span></div></div>
    <span class="small">${x}</span></div>`}

// ---------- 5. Diätpause ----------
const DB_WEEKS=10,DB_LEN=14;
const dbList=()=>S.dietBreaks||[];
const dbAt=k=>dbList().find(b=>b.start<=k&&k<=b.end);
function dbDaysBetween(a,b){let n=0;dbList().forEach(x=>{const s=x.start>a?x.start:a,e=x.end<b?x.end:ymd(addDays(parseYmd(b),-1));if(e>=s)n+=Math.round((parseYmd(e)-parseYmd(s))/864e5)+1});return n}
function dbDelta(k){const p=activePlan();if(!p||p.type!=='lose'||!dbAt(k||todayKey()))return 0;const t=storedPlanTdee(),n=S.settings.nutrition||{},kc0=n.kcal||{},base=kc0.max??kc0.min;return t&&base?Math.max(0,Math.round(t-base)):0}
function dbWeeksInDeficit(){const p=activePlan();if(!p||!p.start||p.type!=='lose')return null;const lastEnd=dbList().map(b=>b.end).filter(e=>e<todayKey()).sort().pop();const from=lastEnd&&lastEnd>p.start?lastEnd:p.start;
  return Math.floor((parseYmd(todayKey())-parseYmd(from))/864e5/7)}
function dbSuggest(){if(dbAt(todayKey()))return null;const w=dbWeeksInDeficit();if(w==null)return null;const mg=muscleGuard();
  if(w>=DB_WEEKS)return{level:'tip',title:'Zeit für eine Diätpause',body:`Du bist seit ${w} Wochen im Defizit. 2 Wochen auf Erhaltungskalorien helfen gegen Kraftverlust, Hunger und Erschöpfung. Der Plan verschiebt sich einfach um 2 Wochen.`};
  if(w>=6&&mg&&mg.level==='warn')return{level:'warn',title:'Diätpause sinnvoll',body:`Seit ${w} Wochen im Defizit und die Kraft sinkt. Eine Diätpause schützt jetzt deine Muskeln.`};return null}
// Kalorienziel während der Pause = Erhaltung
{const _e=effNutrition;effNutrition=function(){const r=_e.apply(this,arguments),d=dbDelta();if(!d||!r||!r.kcal)return r;const n=Object.assign({},r,{kcal:Object.assign({},r.kcal)});if(n.kcal.max!=null)n.kcal.max+=d;if(n.kcal.min!=null)n.kcal.min+=d;return n}}
// Plan verschiebt sich um die Pausentage
{const _pe=planExpected;planExpected=function(p,k){const sh=p&&p.start?dbDaysBetween(p.start,k):0;return _pe(sh?Object.assign({},p,{start:ymd(addDays(parseYmd(p.start),sh))}):p,k)}}
{const _pn=planEnd;planEnd=function(p){const r=_pn(p);if(!r||!p||!p.start)return r;const n=dbDaysBetween(p.start,'9999-12-31');return n?addDays(r,n):r}}
function dbPanel(){const cur=dbAt(todayKey()),w=dbWeeksInDeficit(),sg=dbSuggest();
  return `<div class="panel"><b>Diätpause</b>${cur?`<span class="small">Läuft bis <b>${fmtDay(cur.end)}</b>. Dein Kalorienziel liegt auf Erhaltung (+${fmtInt(dbDelta())} kcal). Das Gewicht darf dabei leicht steigen (Wasser und Glykogen), das ist kein Fett. Der Plan verschiebt sich um die Pausentage.</span><button class="btn" data-a="dbStop">Pause vorzeitig beenden</button>`
    :`<span class="small">${w!=null?(w?`Seit ${w} ${w===1?'Woche':'Wochen'} im Defizit. `:'Dein Defizit hat gerade erst begonnen. '):''}Nach etwa ${DB_WEEKS} Wochen Defizit empfiehlt FitDash 2 Wochen auf Erhaltungskalorien. Das schützt Kraft und Muskeln, der Plan verschiebt sich einfach.</span>${sg?`<span class="small st-pending">${esc(sg.body)}</span>`:''}${w!=null?`<button class="btn${sg?' primary':''}" data-a="dbStart">Diätpause starten (2 Wochen)</button>`:'<span class="tiny muted">Nur mit aktivem Abnehm-Plan.</span>'}`}</div>`}
Object.assign(A,{
  dbStart(){const s=todayKey();S.dietBreaks=[...dbList(),{start:s,end:ymd(addDays(parseYmd(s),DB_LEN-1))}];S._rev=(S._rev||0)+1;save();render();toast('Diätpause gestartet: 2 Wochen Erhaltung')},
  dbStop(){const tk=todayKey(),y=ymd(addDays(parseYmd(tk),-1));S.dietBreaks=dbList().map(b=>b.start<=tk&&tk<=b.end?Object.assign({},b,{end:y}):b).filter(b=>b.end>=b.start);S._rev=(S._rev||0)+1;save();render();toast('Diätpause beendet')}});
{const _g=VIEWS.goalHub;VIEWS.goalHub=function(c){const r=_g(c);r.html=r.html+dbPanel();return r}}

// ---------- Hinweise: Startseite und Wochenbewertung ----------
function coachRecs(){const out=[],mg=muscleGuard(),db=dbSuggest(),tk=todayKey(),E7=sleepEval(ymd(addDays(new Date(),-6)),tk);
  if(mg)out.push([mg.level,mg.title,mg.body]);if(db)out.push([db.level,db.title,db.body]);
  if(E7.d.n>=4&&E7.d.avg<E7.T.h)out.push(['warn','Zu wenig Schlaf',`Ø ${fmtH(E7.d.avg)} statt mind. ${fmtH(E7.T.h)}. Im Defizit kostet das Muskeln statt Fett.`]);
  else if(E7.s.n>=4&&E7.s.avg<E7.T.score)out.push(['tip','Schlafqualität unter Ziel',`Schlafwert Ø ${fmtSc(E7.s.avg)} statt mind. ${E7.T.score}. Regelmäßige Zeiten, kühles dunkles Zimmer, kein spätes Essen helfen.`]);
  return out}
{const _v=volWarn;volWarn=function(){return [...coachRecs(),..._v()]}}
{const _d=VIEWS.dashboard;VIEWS.dashboard=function(c){const r=_d(c),items=[];
  const cur=dbAt(todayKey());if(cur)items.push(`<button class="notice" data-a="goArea" data-t="more" ><b>Diätpause bis ${fmtDay(cur.end)}</b><span>Kalorienziel auf Erhaltung. Gewicht darf leicht steigen, das ist Wasser, kein Fett.</span></button>`);
  const mg=muscleGuard();if(mg&&mg.level==='warn')items.push(`<button class="notice" data-a="push" data-v="goalHub"><b>${esc(mg.title)}</b><span>${esc(mg.body)}</span></button>`);
  else{const db=dbSuggest();if(db)items.push(`<button class="notice" data-a="push" data-v="goalHub"><b>${esc(db.title)}</b><span>${esc(db.body)}</span></button>`)}
  if(items.length){const i=r.html.indexOf('<div class="dminis">');r.html=i>=0?r.html.slice(0,i)+items.join('')+r.html.slice(i):items.join('')+r.html}
  return r}}

// ---------- 2. Erinnerungen: wiegen, Backup ----------
// Feste Wiegetage (Mo=0 … So=6): Samstag und Sonntag. Wiegungen an anderen Tagen zählen trotzdem voll mit, es wird nur nicht erinnert.
const weighDays=()=>S.settings.weighDays||[5,6];
{const _n=nudges;nudges=function(now=new Date()){const out=_n(now),tk=todayKey(),mins=now.getHours()*60+now.getMinutes();
  const ws=weighIns(),last=ws.length?ws[ws.length-1]:null,age=last?(parseYmd(tk)-parseYmd(last))/864e5:99,wd=wdIdx(tk);
  if(last!==tk&&mins>=toMin('07:00')&&weighDays().includes(wd))out.push({id:`g:weigh:${tk}`,kind:'body',at:toMin('07:00'),go:'body',title:'Heute wiegen',body:`${last?'Letzte Wiegung vor '+Math.round(age)+' Tagen':'Noch keine Wiegung'}. Morgens nüchtern nach dem Klo, an beiden Wochenendtagen gleich. Davon hängen Waage-Abgleich und Tank-Freigabe ab.`});
  if(typeof backupDue==='function'&&backupDue()&&wd===6&&mins>=toMin('10:00'))out.push({id:`g:backup:${tk}`,kind:'sync',at:toMin('10:00'),go:'more',title:'Backup sichern',body:'Einmal pro Woche: iOS kann Daten von Web-Apps löschen. Konto › Backup, dauert 10 Sekunden.'});
  return out}}

// ---------- 6. Sätze pro Muskelgruppe ----------
{const _p=progressView;progressView=function(c){let h=_p(c);const ws=weekStart(new Date()),cur=volume(ymd(ws),ymd(addDays(ws,7))),v4=volume(ymd(addDays(ws,-28)),ymd(ws));
  const ms=[...new Set(S.templates.flatMap(t=>t.exercises.map(e=>muscleOf(e.name))))].filter(m=>m!=='Sonstige');if(!ms.length)return h;
  const rows=ms.map(m=>{const now=cur[m]||0,avg=(v4[m]||0)/4,st=avg<10?'neg':avg>20?'neg':'pos',x=v=>Math.min(100,v/25*100);
    return `<div class="msrow"><span class="msn">${esc(m)}</span><span class="msbar"><i class="msband"></i><i class="msavg ${st}" style="width:${x(avg)}%"></i><i class="msnow" style="left:${x(now)}%"></i></span><span class="msv num">${fmt1(avg)}<span class="muted tiny"> · ${now}</span></span></div>`}).join('');
  const block=`<h2>Sätze pro Muskelgruppe</h2><div class="panel"><span class="muted tiny">Balken = Ø Arbeitssätze pro Woche (letzte 4 Wochen), Strich = diese Woche. Grün hinterlegt: 10–20 Sätze, der Bereich für Muskelaufbau. Zahl: Ø · diese Woche.</span>${rows}</div>`;
  const i=h.indexOf('<h2>Alle Trainings</h2>');return i>=0?h.slice(0,i)+block+h.slice(i):h+block}}
