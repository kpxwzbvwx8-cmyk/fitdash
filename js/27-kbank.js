"use strict";
/* ==========================================================================
   Kalorien-Tank (pro Woche)
   Rein kommt nur, was nachweislich über dein geplantes Defizit hinaus entstanden ist:
     je abgeschlossenem, getracktem Tag  (Kalorienziel − gegessen) + (verbrannt − üblicher Verbrauch)
     Sparen je Tag und Quelle höchstens 800 kcal, Bewegung nur mit gemessener Aktivität.
   Frei = 70 % des Guthabens (30 % Sicherheit) minus schon Angezapftes.
   Bist du drüber, steht der Tank im Minus; das wird durch die nächsten Tage abgebaut.
   Positives verfällt am Montag, Minus wird in die neue Woche übernommen, bis es abgebaut ist.
   Optional: Sparziel bis zu einem Tag (z. B. Wochenende) mit automatisch kleinerem Tagesziel.
   ========================================================================== */
const KB_FLOOR=()=>S.profile&&S.profile.sex==='w'?1200:1500,KB_SAFE=0.7,KB_FOOD=300,KB_MOVE=800,KB_CAP=KB_MOVE;
// Füllstand: so voll kann der Tank in einer Woche höchstens werden (7 × (300 + 800) × 70 %)
const KB_MAXW=Math.round(7*(KB_FOOD+KB_MOVE)*KB_SAFE);
const kbBase=()=>{const n=S.settings.nutrition||{},k=n.kcal||{};return k.max??k.min??null};
const kbDays=(a,b)=>Math.round((parseYmd(b)-parseYmd(a))/864e5);
const tankUses=k=>(S.tankUse||[]).filter(u=>u.k===k).reduce((a,u)=>a+u.kcal,0);
// Aktivität, die dein Plan pro Tag schon einrechnet (Schrittziel + Training). Nur was darüber liegt, ist Extra.
// Anteil des Tages bis zum Zeitpunkt t (wach 6–23 Uhr). null = unbekannt
function kbFrac(k,t){if(!t)return null;const h=(t-parseYmd(k).getTime())/36e5;return Math.max(.05,Math.min(1,(h-6)/17))}
// Dein Plan: geplanter Verbrauch (fest aus Schrittziel + Training), geplantes Defizit = Verbrauch − Kalorienziel.
// act = geplante Alltagsaktivität ohne Krafttraining (Schritte + Alltag), Krafttraining wird pro Woche abgerechnet.
function kbPlan(){const base=kbBase()==null?null:kbBase()+(typeof dbDelta==='function'?dbDelta():0);let t=null,act=null;try{t=(typeof storedPlanTdee==='function'&&storedPlanTdee())||planTdee()}catch(e){}
  let tr=0,perS=0,tw=0;try{const R=goalCalc();if(R&&!R.missing&&R.e){tr=(R.e.comp&&R.e.comp.train)||0;act=Math.max(0,Math.round(R.tdeeCore-R.e.base-tr));tw=R.e.spw||0;perS=Math.round(TRAIN_KCAL_PER_KG*R.kg)}}catch(e){}
  return t&&base?{tdee:Math.round(t),def:Math.round(t-base),act,trainWeek:tw,perSess:perS}:null}
// Beitrag eines Tages = tatsächliches Defizit − geplantes Defizit, mit denselben Zahlen wie die Wochen-Tabelle.
//  Aufgeteilt, damit die Schutzregeln greifen:
//  Essen   = Kalorienziel − gegessen. Weniger essen zählt nur mit Eiweißziel und Mindestmenge, höchstens 300 kcal. Mehr zählt immer voll als Minus.
//  Bewegung = verbrannt − geplanter Verbrauch (Ruhe + aktive Energie mit Abschlag + Verdauung), ±800 kcal.
//  Vortage zählen mit den Endwerten aus dem Sync. Tage ohne Sync-Zeitstempel (vor dem Update): bei Bewegung nur ein Plus.
//  live (heute): nur Vorschau. Bewegung anteilig bis zum letzten Sync, Essen nur ein Minus.
// Bewegung im Tank = gemessene Aktivität − Aktivität, die dein Plan einrechnet. Nur Verhalten zählt:
//  Ruheenergie und Verdauung stecken auf beiden Seiten gleich drin (Formel) und fallen raus, damit Messunterschiede
//  der Uhr beim Ruheverbrauch oder ein Waagen-Abgleich keinen Dauer-Minus erzeugen.
//  Die Uhr misst in ihrer eigenen Skala. Umgerechnet wird mit deinem persönlichen Verhältnis Uhr ÷ Formel
//  (Median der letzten 28 Tage, Formel = Schritte + gebuchtes Krafttraining + Alltag). Ein Tag wie geplant ergibt so ≈ 0,
//  mehr Schritte, Märsche, Laufen oder Radfahren ergeben ein Plus, weniger ein Minus.
//  Krafttraining zählt nicht täglich, sondern pro Woche: pauschal 3 kcal je kg und Einheit wie im Plan (Uhren überschätzen Heben).
// Aktivität ohne Krafttraining (Uhr-Skala). An Krafttagen wird der Trainingsanteil herausgerechnet.
//  An Krafttagen zählt nur, was die Schritte des Tages hergeben (Uhr kann dort Heben nicht vom Rest trennen).
function kbActRaw(d,k){const v=kc('active',d&&d.active);if(!(v>0)||activeImplausible(d,k))return null;const sess=S.sessions.filter(x=>x.date===k).length;
  if(!sess)return{v,sess};const r=kbRatio(),e=kbExpNoTrain(k);if(r&&e>0)return{v:Math.min(v,r*e),sess};
  const sh=typeof strengthShare==='function'?strengthShare(d,k):0;return{v:Math.max(0,v-sh),sess}}
const kbExpNoTrain=k=>{const w=latestWeight(),b=curBMR(),d=S.days[k]||{};return w?(d.steps||0)/1000*STEP_KCAL_PER_KG*w.v+(b?b*0.08:150):null};
let _kbR={k:null,t:0,v:null};
// persönliches Verhältnis Uhr ÷ Formel, nur an Tagen ohne Krafttraining, Median 28 Tage
function kbRatio(){const tk=todayKey();if(_kbR.k===tk&&Date.now()-_kbR.t<10000)return _kbR.v;const rs=[];
  for(let i=1;i<=28;i++){const k=ymd(addDays(new Date(),-i)),d=S.days[k];if(!d||!(d.steps>0))continue;const fr=kbFrac(k,d.syncAt);if(fr!=null&&fr<1)continue;
    if(S.sessions.some(x=>x.date===k))continue;const a=kbActRaw(d,k),e=kbExpNoTrain(k);if(a&&e>0)rs.push(a.v/e)}
  rs.sort((a,b)=>a-b);const v=rs.length>=5?Math.max(0.6,Math.min(1.8,rs[Math.floor(rs.length/2)])):null;_kbR={k:tk,t:Date.now(),v};return v}
// Aktivität eines Tages in Plan-Einheiten ohne Krafttraining: Alltag, Schritte, Märsche, Laufen von der Uhr (umgerechnet).
// Ohne genug Vergleichstage: Uhr 1:1, aber nie höher als 125 % der Formel.
function kbAct(d,k){const a=kbActRaw(d,k);if(!a)return null;const r=kbRatio();if(r)return{v:a.v/r,r};const e=kbExpNoTrain(k);return{v:e>0?Math.min(a.v,e*1.25):a.v,r:null}}
// Krafttraining pro Kalenderwoche: jede Einheit über dem Wochenziel = Plus (sofort), fehlende Einheiten = Minus (erst nach Wochenende)
function kbTrain(ws,end,P){if(!P||!P.perSess)return{n:0,target:0,v:0};const tk=todayKey(),n=S.sessions.filter(x=>x.date>=ws&&x.date<end&&x.date<=tk).length,diff=n-(P.trainWeek||0),done=end<=tk;
  return{n,target:P.trainWeek||0,v:done?diff*P.perSess:Math.max(0,diff)*P.perSess,open:!done&&diff<0}}
// Beitrag eines Tages:
//  Essen   = Kalorienziel − gegessen. Weniger essen zählt nur mit Eiweißziel und Mindestmenge, höchstens 300 kcal. Mehr zählt immer voll als Minus.
//  Bewegung = Aktivität (umgerechnet) − Aktivität laut Plan, ±800 kcal.
//  Vortage zählen mit den Endwerten aus dem Sync. Tage ohne Sync-Zeitstempel (vor dem Update): bei Bewegung nur ein Plus.
//  live (heute): nur Vorschau. Bewegung anteilig bis zum letzten Sync, Essen nur ein Minus.
// Kalorienziel, das an diesem Tag galt. Spätere Änderungen (neue Wiegung, Neu justieren, Plan) wirken nicht rückwirkend.
//  1. d.kbB: beim Speichern mitgeschrieben, solange der Tag „heute“ war (Ziel ohne Tank- und Diätpausen-Anpassung)
//  2. ältere Tage: Schnappschuss vom Sync (enthält Angezapftes, das wird abgezogen)
//  3. sonst: aktuelles Ziel
const kbDbd=k=>typeof dbDelta==='function'?dbDelta(k):0;
function kbBaseFor(k){const d=S.days[k],now=kbBase();if(now==null)return null;if(k===todayKey()||!d)return now+kbDbd(k);
  if(d.kbB!=null)return d.kbB+kbDbd(k);const sn=d.snap&&d.snap.nutrition&&d.snap.nutrition.kcal,sb=sn?(sn.max??sn.min):null;
  return sb>0?Math.max(sb-tankUses(k),now+kbDbd(k)):now+kbDbd(k)}   // Schnappschuss kann ein Sparziel-Abzug enthalten: nie strenger als heute
// Toleranz wie im Kalender: bis +5 % über dem Ziel gilt als getroffen und zählt nicht als Minus
const kbTolHi=t=>Math.round(t*(typeof KCAL_TOL_HI==='number'?KCAL_TOL_HI:0.05));
function kbDay(k,live){const T=dayFood(k),base=kbBaseFor(k),P=kbPlan();if(!base||(!T.kcal&&!live))return null;const d=S.days[k]||{},used=tankUses(k);
  let food=T.kcal?base+used-T.kcal:0,why=null;const tol=kbTolHi(base);if(food<0)food=food>=-tol?0:food+tol;
  if(live)food=Math.min(0,food);
  else if(food>0){const tg=targetsFor(k)||{},pm=tg.protein&&tg.protein.min;
    if(T.kcal<KB_FLOOR()){why='floor';food=0}else if(pm&&(T.protein||0)<pm*0.95){why='protein';food=0}else food=Math.min(KB_FOOD,food)}
  const cl=v=>Math.max(-KB_MOVE,Math.min(KB_MOVE,v));let move=0,part=false,act=null,planAct=null;
  const st=d.syncAt||(live&&S.lastSync&&ymd(new Date(S.lastSync))===k?S.lastSync:null),fr=kbFrac(k,st),M=kbAct(d,k);
  if(M&&P&&P.act!=null){
    if(!live&&(fr===1||fr==null)){act=M.v;planAct=P.act;move=cl(act-planAct);if(fr==null){part=true;move=Math.max(0,move)}}
    else if(fr!=null){part=true;act=M.v;planAct=P.act*fr;move=cl(act-planAct)}}
  return{food:Math.round(food),move:Math.round(move),used,why,part,live:!!live,eaten:T.kcal,target:base+used,act:act!=null?Math.round(act):null,planAct:planAct!=null?Math.round(planAct):null,ratio:M?M.r:null}}
let _tankC={};
function kbStartWeek(){if(!S.tankStart){S.tankStart=ymd(weekStart(new Date()));try{save()}catch(e){}}return S.tankStart}
const kbVal=(earned,used)=>Math.round((earned>0?earned*KB_SAFE:earned)-used);
function tankWeek(ws,depth=0){ws=ymd(typeof ws==='string'?parseYmd(ws):ws);const key=ws+'|'+todayKey()+'|'+(S._rev||0);if(_tankC[key])return _tankC[key];
  const tk=todayKey(),end=ymd(addDays(parseYmd(ws),7));let carry=0;
  if(depth<6&&ws>kbStartWeek()){const prev=tankWeek(ymd(addDays(parseYmd(ws),-7)),depth+1);if(prev.tracked||prev.carry<0){const goalLive=S.kbank&&S.kbank.end>=ws&&S.kbank.start<ws;carry=prev.value<0?prev.value:goalLive?prev.value:0}}
  // abgeschlossene Tage zählen; heute nur als Vorschau (ein Minus beim Essen zählt aber sofort)
  const days=[];let food=0,move=0,today=null;for(let k=ws;k<end&&k<=tk;k=ymd(addDays(parseYmd(k),1))){const live=k===tk,x=kbDay(k,live);days.push([k,x]);if(!x)continue;if(live){today=x;food+=x.food}else{food+=x.food;move+=x.move}}
  const TR=kbTrain(ws,end,kbPlan());move+=TR.v;
  const usedAll=(S.tankUse||[]).filter(u=>u.k>=ws&&u.k<end).reduce((a,u)=>a+u.kcal,0),earned=carry+food+move;
  const value=kbVal(earned,usedAll),preview=today?kbVal(earned+today.move,usedAll):value;
  const r={ws,carry:Math.round(carry),food,move,train:TR,earned:Math.round(earned),used:usedAll,value,free:Math.max(0,value),debt:Math.min(0,value),days,today,preview,tracked:days.some(d=>d[1]&&!d[1].live)};
  return(_tankC[key]=r)}
// Zusatz-Sicherungen fürs Anzapfen (der Tank füllt sich trotzdem weiter):
//  1. Waage-Abgleich: Nimmst du in den letzten 4 Wochen weniger als die Hälfte dessen ab, was dein Plan vorsieht,
//     stimmt irgendwo die Rechnung nicht (Uhr, Einträge, Plan). Dann ist Anzapfen gesperrt.
//     Ohne Wiegung in den letzten 10 Tagen kann nichts gegengeprüft werden: ebenfalls gesperrt, bis du dich wiegst.
//  Wie viel und wie oft du anzapfst, ist nicht begrenzt: Sicher gerechnet wird beim Befüllen.
function kbScale(){const P=kbPlan();if(!P||P.def<=50)return{ok:true,note:null};
  const from=ymd(addDays(new Date(),-28)),pts=Object.keys(S.body).filter(k=>k>=from&&S.body[k].weight).sort().map(k=>[(parseYmd(k)-parseYmd(from))/864e5,S.body[k].weight]);
  const last=pts.length?pts[pts.length-1][0]:-1,since=28-last;
  if(!pts.length||since>10)return{ok:false,why:'weigh',note:'Wieg dich, dann kann FitDash den Tank mit der Waage gegenprüfen. Bis dahin ist Anzapfen gesperrt.'};
  if(pts.length<4||last-pts[0][0]<14)return{ok:true,note:'Noch zu wenig Wiegungen für den Waage-Abgleich (mind. 4 über 2 Wochen).'};
  const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n,sl=pts.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0)/Math.max(1e-9,pts.reduce((a,p)=>a+(p[0]-mx)**2,0));
  const act=-sl*7,plan=P.def*7/7700;
  return act<plan*0.5?{ok:false,why:'slow',act,plan,note:`Die Waage zeigt ${fmt1(Math.max(0,act))} statt geplant ${fmt1(plan)} kg pro Woche. Irgendwo wird zu optimistisch gerechnet (Uhr, Einträge oder Plan). Bis die Waage wieder mitzieht, ist Anzapfen gesperrt.`}:{ok:true,act,plan,note:null}}
const tankNow=()=>{const t=tankWeek(weekStart(new Date())),tk=todayKey(),ws=ymd(weekStart(new Date()));
  const sc=kbScale();let free=t.free,lock=null;
  if(!sc.ok){lock=sc.note;free=0}
  return Object.assign({},t,{free,freeRaw:t.free,lock,scale:sc})};
// Sparziel (optional): Tank bis zum Tag X auf Betrag bringen (0 = Minus abbauen)
function kbGoal(){const B=S.kbank;if(!B)return null;const tk=todayKey(),t=tankNow(),base=kbBase();if(tk>B.end)return{B,over:true,t};
  const event=tk===B.end&&B.amount>0,daysLeft=event?0:Math.max(1,kbDays(tk,B.end)+(B.amount>0?0:1)),need=Math.max(0,B.amount-t.value)/KB_SAFE;
  const want=daysLeft?Math.ceil(need/daysLeft/10)*10:0,room=base?Math.max(0,Math.min(KB_FOOD,base-KB_FLOOR())):0,cut=Math.min(want,room),move=want-cut;
  return{B,t,event,daysLeft,need:Math.round(need),cut,move,done:t.value>=B.amount}}
// Tagesziel für heute: + angezapft, − Sparziel-Anteil
{const _e=effNutrition;effNutrition=function(){const n=_e.apply(this,arguments);if(!n.kcal)return n;const tk=todayKey(),used=tankUses(tk),g=kbGoal();
  const adj=used-(g&&!g.over&&!g.event&&!g.done?g.cut:0);if(adj){if(n.kcal.max!=null)n.kcal.max=Math.max(KB_FLOOR(),n.kcal.max+adj);if(n.kcal.min!=null)n.kcal.min=Math.max(KB_FLOOR(),n.kcal.min+adj)}
  return n}}
const walkMin=kcal=>{const w=latestWeight();return w?Math.max(5,Math.round(kcal/(w.v*4/60))):null};
const sgn=x=>(x>0?'+':x<0?'−':'±')+fmtInt(Math.abs(x));

// ---------- Tank-Grafik ----------
function tankSvg(t,goal,cls=''){const scale=Math.max(KB_MAXW,goal&&goal.B.amount>0?goal.B.amount:0),lvl=t.value>0?Math.max(.05,Math.min(1,t.value/scale)):0,neg=t.value<0;
  const mark=goal&&goal.B.amount>0?Math.min(1,goal.B.amount/scale):null;
  return `<div class="tank${neg?' neg':''}${cls?' '+cls:''}" style="--lvl:${Math.round(lvl*100)}%"><div class="tfill"><i class="wave"></i></div>${mark!=null?`<span class="tmark" style="bottom:${mark*100}%"><b>Ziel</b></span>`:''}
    <div class="tlabel"><b class="num">${neg?'−'+fmtInt(-t.value):fmtInt(t.free)}</b><span>${neg?'kcal im Minus':'kcal frei'}</span></div></div>`}
// Eine Tageszeile in „So ist der Tank entstanden“
const kbRow=([k,x])=>`<div class="tday"><span class="tdh"><b>${fmtDay(k)}</b><span class="num ${x?(x.food+x.move>=0?'pos':'neg'):'muted'}">${x?`${x.live?'Vorschau ':''}${sgn(x.food+x.move)} kcal`:''}</span></span><span class="small">${x?`<span class="muted">Essen ${x.why==='protein'?'0, Eiweiß verfehlt':x.why==='floor'?'0, zu wenig eingetragen':sgn(x.food)}, Bewegung ${sgn(x.move)}${x.live?' · läuft noch':x.part?' · Tag nicht ganz übertragen':''}</span><br><span class="tiny muted">gegessen ${fmtInt(x.eaten)} von ${fmtInt(x.target)}${x.act!=null?` · Bewegung ${fmtInt(x.act)} von ${fmtInt(x.planAct)} kcal laut Plan`:''}</span>`:'nicht getrackt'}</span></div>`;
// Vorwochen, aus denen ein Übertrag kommt (sonst sieht man nicht, woher ein Minus stammt)
function kbPrevHtml(t){if(!t.carry)return '';const out=[];let ws=ymd(addDays(parseYmd(t.ws),-7));
  for(let i=0;i<6&&ws>=kbStartWeek();i++,ws=ymd(addDays(parseYmd(ws),-7))){const w=tankWeek(ws);out.push(w);if(!w.carry)break}
  return out.map(w=>`<details class="tdays kbprev"><summary><span class="tdh"><b>Woche ab ${fmtDay(w.ws)}</b><span class="num ${w.value<0?'neg':'pos'}">Übertrag ${w.value<0?sgn(w.value):'0 (Plus verfällt)'}</span></span></summary>
    <span class="tiny muted">Essen ${sgn(w.food)} · Bewegung ${sgn(w.move-w.train.v)} · Krafttraining ${w.train.n}/${w.train.target} (${sgn(w.train.v)})${w.carry?` · aus Vorwoche ${sgn(w.carry)}`:''}${w.used?` · angezapft ${fmtInt(w.used)}`:''}${w.earned>0?` · Plus zählt zu 70 %`:''}</span>
    <div class="list flat">${w.days.map(kbRow).join('')}</div></details>`).join('')+'<b class="small">Diese Woche</b>'}
function tankBlock(full){const t=tankNow(),g=kbGoal(),tk=todayKey(),usedT=tankUses(tk);
  const head=`<div class="tankwrap">${tankSvg(t,g&&!g.over?g:null)}<div class="tinfo">
      <b>${t.value<0?'Erst abbauen':t.lock&&t.freeRaw>0?'Gespart, aber gesperrt':t.free?'Frei zum Anzapfen':'Noch leer'}</b>
      <span class="small">${t.value<0?`Du warst diese Woche ${fmtInt(-t.value)} kcal über deinem Plan. Weniger essen als dein Ziel oder mehr Bewegung baut das ab${walkMin(-t.value)?` (≈ ${walkMin(-t.value)} min zügig gehen)`:''}.`:t.free?'Diese Kalorien hast du über dein geplantes Defizit hinaus gespart. Du kannst sie nutzen, ohne deinen Plan zu gefährden.':'Was du über dein geplantes Defizit hinaus sparst, landet hier – jeweils nach Tagesende. Heute siehst du eine Vorschau.'}</span>
      <span class="tiny muted">Diese Woche: Essen ${sgn(t.food)} · Bewegung ${sgn(t.move-t.train.v)} · Krafttraining ${t.train.n}/${t.train.target}${t.train.v?` (${sgn(t.train.v)})`:''}${t.carry?` · aus Vorwoche ${sgn(t.carry)}`:''}${t.used?` · angezapft ${fmtInt(t.used)}`:''}</span>
      ${t.today&&t.today.part&&(t.today.move||t.today.food)?`<span class="tiny muted">Vorschau heute (zählt nach Tagesende): Bewegung ${sgn(t.today.move)} kcal gegenüber deinem Plan bis jetzt${t.today.food<0?`, Essen ${sgn(t.today.food)}`:''}. Tank dann ca. <b>${t.preview<0?'−'+fmtInt(-t.preview):fmtInt(Math.max(0,t.preview))} kcal</b>, plus was du heute beim Essen sparst.</span>`:''}
      ${t.train.open?`<span class="tiny muted">Noch ${t.train.target-t.train.n} Krafteinheit${t.train.target-t.train.n===1?'':'en'} offen. Fehlt sie am Sonntagabend, zählt je ${fmtInt(kbPlan().perSess)} kcal als Minus.</span>`:''}
      ${t.lock&&t.value>=0?`<span class="small st-pending">🔒 ${esc(t.lock)}</span>`:''}${!t.lock&&t.scale&&t.scale.note?`<span class="tiny muted">${esc(t.scale.note)}</span>`:''}${usedT?`<span class="tiny">Heute angezapft: <b>${fmtInt(usedT)} kcal</b> (dein Tagesziel ist entsprechend höher)</span>`:''}</div></div>`;
  if(!full)return head;
  const tapBox=t.free>=50?`<div class="panel tapbox"><b>Anzapfen</b><span class="small">Für etwas, das sonst deinen Tag sprengen würde, z. B. Glühwein oder Schokolade. Dein heutiges Kalorienziel steigt um genau diesen Betrag.</span>
      <div class="chips">${[100,200,300,500].filter(v=>v<=t.free).map(v=>`<button data-a="tankTap" data-v="${v}">${v} kcal</button>`).join('')}${t.free>=100?`<button data-a="tankTap" data-v="${t.free}">Alles (${fmtInt(t.free)})</button>`:''}</div>
      <div class="minmax" style="grid-template-columns:1fr 1fr auto"><input id="tapK" type="text" inputmode="numeric" placeholder="kcal" aria-label="kcal anzapfen"><input id="tapN" type="text" placeholder="wofür? (optional)" aria-label="Wofür"><button class="btn sm primary" data-a="tankTap">OK</button></div></div>`:'';
  const goal=g&&!g.over?`<div class="panel"><div class="rowflex"><b>${g.B.amount>0?`Sparziel: ${fmtInt(g.B.amount)} kcal bis ${fmtDay(g.B.end)}`:`Minus abbauen bis ${fmtDay(g.B.end)}`}</b><button class="link small" data-a="kbEnd">Beenden</button></div>
      <span class="small">${g.event?`Heute ist ${esc(g.B.name)}. Zapf den Tank an, wenn es so weit ist.`:g.done?'Ziel erreicht. Ab jetzt ganz normal weiter.':`Heute ${g.cut?`<b>−${fmtInt(g.cut)} kcal</b> (Tagesziel ${fmtInt(kbBase()-g.cut)})`:'nichts extra'}${g.move>20?` + ca. <b>${walkMin(g.move)} min zügig gehen</b>`:''} · noch ${g.daysLeft} Tag${g.daysLeft===1?'':'e'}.`}</span>
      ${g.B.amount>0?bar(Math.max(0,t.value)/g.B.amount,g.done?'good':'k-nutrition'):''}</div>`
    :`<div class="btnrow"><button class="btn" data-a="push" data-v="kbank">Sparziel fürs Wochenende</button>${t.value<0?'<button class="btn" data-a="kbDebt">Minus gezielt abbauen</button>':''}</div>`;
  const uses=(S.tankUse||[]).filter(u=>u.k>=t.ws);
  const dayList=t.days.length?`<details class="tdays"><summary>So ist der Tank entstanden</summary>${kbPrevHtml(t)}<div class="list flat">${t.days.map(kbRow).join('')}
      ${uses.map(u=>`<div><span class="grow">${fmtDay(u.k)} · angezapft${u.note?' · '+esc(u.note):''}</span><span class="num small">−${fmtInt(u.kcal)} kcal <button class="xbtn" data-a="tankUndo" data-id="${u.id}" aria-label="Rückgängig">×</button></span></div>`).join('')}</div></details>`:'';
  return head+tapBox+goal+dayList+`<span class="tiny muted tankfine">Sicherheitsregeln: Es gilt die Kalenderwoche Montag bis Sonntag. Es zählt nur, was du selbst anders machst als geplant: weniger oder mehr essen und mehr oder weniger Bewegung. Ruheverbrauch und Verdauung stecken im Plan und zählen nicht extra. Ein Tag zählt nach Tagesende mit den Endwerten aus dem Sync, heute siehst du eine Vorschau. Weniger essen als dein Ziel zählt erst nach Tagesende, höchstens ${KB_FOOD} kcal pro Tag und nur, wenn du dein Eiweißziel erreicht und mindestens ${fmtInt(KB_FLOOR())} kcal eingetragen hast, damit Muskeln geschützt sind und vergessene Einträge nicht als Sparen gelten. Bewegung zählt bis ${KB_MOVE} kcal pro Tag, nur mit gemessener Aktivität aus Apple Health, umgerechnet mit deinem persönlichen Verhältnis Uhr zu Schritten der letzten 28 Tage und verglichen mit der Aktivität, die dein Plan einrechnet (Schrittziel, Training, Alltag). Krafttraining zählt pro Woche wie im Plan mit 3 kcal je kg und Einheit: jede Einheit über deinem Wochenziel ist ein Plus, jede fehlende ein Minus nach Wochenende. Jeder Tag wird mit dem Kalorienziel gerechnet, das an diesem Tag galt: Ändert sich dein Ziel später (neue Wiegung, Neu justieren), ändert das vergangene Tage nicht. Bis ${Math.round((typeof KCAL_TOL_HI==="number"?KCAL_TOL_HI:0.05)*100)} % über dem Ziel gilt wie im Kalender als getroffen und zählt nicht als Minus, was darüber liegt, zählt voll. Alles Gesparte zählt zu 70 % (30 % Sicherheit für Schätzfehler). Positives verfällt am Montag, ein Minus bleibt, bis es abgebaut ist. Anzapfen geht nur, wenn die Waage dein geplantes Abnehmen mindestens zur Hälfte bestätigt (Abgleich über 4 Wochen, letzte Wiegung höchstens 10 Tage alt). Ein Puffer für Ausnahmen, kein Freibrief.</span>`}

Object.assign(VIEWS,{
kbank(c){const tk=todayKey(),base=kbBase(),t=tankNow();const d=c.d||(c.d={name:'',amount:'',end:ymd(addDays(weekStart(new Date()),5))});
  if(d.end<=tk)d.end=ymd(addDays(new Date(),3));const amt=parseNum(d.amount)||0,days=kbDays(tk,d.end),need=Math.max(0,amt-t.value)/KB_SAFE,per=days>0?Math.ceil(need/days/10)*10:0,room=base?Math.max(0,Math.min(KB_FOOD,base-KB_FLOOR())):0,cut=Math.min(per,room),mv=per-cut;
  const html=`<div class="panel"><span class="small">Bis zu einem Tag etwas mehr sparen, damit im Tank genug frei ist. Wegen der 30 % Sicherheit musst du etwas mehr einsparen, als später frei wird.</span>
      <label class="field">Wofür?<input type="text" value="${esc(d.name)}" placeholder="z. B. Weihnachtsmarkt Samstag" data-in="kbF" data-f="name"></label>
      <label class="field">Wie viel soll dann frei sein? (kcal)<input type="text" inputmode="numeric" value="${esc(d.amount)}" placeholder="z. B. 1000" data-in="kbF" data-f="amount"></label>
      <div class="chips">${[[600,'≈ 3 Glühwein'],[1000,'≈ 5 Glühwein'],[1500,'≈ 6 Bier + 2 Kurze']].map(([v,x])=>`<button data-a="kbAmt" data-v="${v}">${fmtInt(v)} · ${x}</button>`).join('')}</div>
      <label class="field">Bis wann?<input type="date" min="${ymd(addDays(new Date(),1))}" value="${d.end}" data-in="kbF" data-f="end"></label></div>
    ${amt?`<div class="panel"><b>So sieht das aus</b><span class="small">${t.value>0?`Im Tank sind schon ${fmtInt(t.free)} kcal frei. `:t.value<0?`Erst ${fmtInt(-t.value)} kcal Minus abbauen. `:''}${need>0?`Noch ${days} Tag${days===1?'':'e'} lang je <b>${fmtInt(per)} kcal</b> sparen: Tagesziel <b>${fmtInt(base-cut)}</b> statt ${fmtInt(base)} kcal${mv>20?`, dazu ca. <b>${walkMin(mv)} min zügig gehen</b> pro Tag`:''}.`:'Das ist schon da.'}</span>
      ${mv>20?`<span class="small st-pending">Beim Essen höchstens ${KB_FOOD} kcal pro Tag weniger, damit Eiweiß und Muskeln nicht leiden. Den Rest holst du über Bewegung – oder früher anfangen bzw. weniger einplanen.</span>`:''}
      <button class="btn primary" data-a="kbStart">Sparziel starten</button></div>`:''}`;
  return{title:'Sparziel',sub:'Kalorien-Tank',html}}
});
Object.assign(A,{
  kbAmt(el){cur().d.amount=el.dataset.v;render()},
  kbStart(){const d=cur().d,amt=Math.round(parseNum(d.amount)||0);if(amt<100){toast('Bitte mindestens 100 kcal');return}if(!d.end||d.end<=todayKey()){toast('Bitte ein Datum in der Zukunft');return}
    S.kbank={type:'goal',name:d.name.trim()||'Event',amount:amt,start:todayKey(),end:d.end};S._rev=(S._rev||0)+1;save();back();toast('Sparziel gestartet')},
  kbDebt(){S.kbank={type:'goal',name:'Minus abbauen',amount:0,start:todayKey(),end:ymd(addDays(new Date(),4))};S._rev=(S._rev||0)+1;save();render();toast('Das Minus wird bis in 5 Tagen abgebaut')},
  kbEnd(){delete S.kbank;S._rev=(S._rev||0)+1;save();render();toast('Sparziel beendet')},
  tankTap(el){const t=tankNow();let v=el.dataset.v?Number(el.dataset.v):parseNum(($('#tapK')||{}).value);const note=(($('#tapN')||{}).value||'').trim();
    if(t.lock){toast(t.lock);return}if(!(v>0)){toast('Bitte kcal angeben');return}v=Math.round(v);if(v>t.free){toast(`Es sind nur ${fmtInt(t.free)} kcal frei`);return}
    S.tankUse=[...(S.tankUse||[]).filter(u=>u.k>=ymd(addDays(new Date(),-60))),{id:uid(),k:todayKey(),kcal:v,note}];S._rev=(S._rev||0)+1;save();render();toast(`${fmtInt(v)} kcal angezapft – dein Tagesziel ist heute entsprechend höher`)},
  tankUndo(el){S.tankUse=(S.tankUse||[]).filter(u=>u.id!==el.dataset.id);S._rev=(S._rev||0)+1;save();render();toast('Rückgängig gemacht')}
});
Object.assign(INPUTS,{kbF(el){const d=cur().d;d[el.dataset.f]=el.value;clearTimeout(window._kbT);window._kbT=setTimeout(()=>{const f=el.dataset.f;render();const i=document.querySelector(`[data-in="kbF"][data-f="${f}"]`);if(i&&f!=='end'){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},500)}});
// Cache leeren, wenn sich Daten ändern
{const _s=save;save=function(){try{const tk=todayKey(),b=kbBase();if(b!=null&&S.days&&S.days[tk])S.days[tk].kbB=b}catch(e){}_tankC={};_kbR={k:null,t:0,v:null};try{_strBase={k:null,t:0,v:null}}catch(e){}return _s.apply(this,arguments)}}
// Alte Sparziele (frühere Version) übernehmen
if(S.kbank&&S.kbank.type!=='goal'){if(S.kbank.type==='save')S.kbank={type:'goal',name:S.kbank.name,amount:S.kbank.amount,start:S.kbank.start,end:S.kbank.end};else delete S.kbank}
