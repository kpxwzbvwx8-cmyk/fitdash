"use strict";
/* ==========================================================================
   Kalorien-Tank (Neubau)
   Zweck: ein Puffer für Ausnahmen. Was du über deinen Plan hinaus sparst, kannst du später
   ausgeben (Glühwein, Essen gehen). Was du drüber bist, gleichst du wieder aus.

   Regeln (bewusst einfach, jede Zahl ist in der Aufschlüsselung nachvollziehbar):
   1. Jeder abgeschlossene Tag bringt einen Betrag:
        Essen     = Kalorienziel des Tages − gegessen
                    Plus nur, wenn der Tag ordentlich getrackt ist (Eiweißziel ≥ 90 %, mindestens
                    1.500/1.200 kcal eingetragen), höchstens 500 kcal pro Tag.
                    Bis +5 % über dem Ziel gilt als getroffen (wie im Kalender), darüber zählt als Minus.
        Schritte  = (Schritte − Schrittziel) × 0,5 kcal je kg Körpergewicht je 1.000 Schritte, ±800 kcal.
                    Nur mit vollständig übertragenem Tag (Sync nach Mitternacht), sonst nur ein Plus.
      Es zählt das Ziel, das an diesem Tag galt (spätere Wiegungen oder Planänderungen wirken nicht rückwirkend).
   2. Der Tank ist ein Konto über die letzten 14 Tage: Gespartes und Minus verfallen nach 14 Tagen.
      Neues Plus baut zuerst ein bestehendes Minus ab. Anzapfen nimmt das älteste Gesparte zuerst.
   3. Heute: Anzapfen und ein Minus beim Essen zählen sofort, alles andere nach Tagesende.
   Krafttraining und die Uhr-Kalorien zählen nicht: Training steckt fest im Plan, und Uhren schätzen zu ungenau.
   ========================================================================== */
const KB_DAYS=14,KB_FOOD=500,KB_MOVE=800,KB_LOOKBACK=60;
const KB_FLOOR=()=>S.profile&&S.profile.sex==='w'?1200:1500;
const KB_TOL=()=>typeof KCAL_TOL_HI==='number'?KCAL_TOL_HI:0.05;
const KB_MAXW=3000;   // Skala der Tank-Grafik
const kbBase=()=>{const k=((S.settings.nutrition||{}).kcal)||{};return k.max??k.min??null};
const kbDbd=k=>typeof dbDelta==='function'?dbDelta(k):0;
const kbDays=(a,b)=>Math.round((parseYmd(b)-parseYmd(a))/864e5);
const kbAdd=(k,n)=>ymd(addDays(parseYmd(k),n));
const tankUses=k=>(S.tankUse||[]).filter(u=>u.k===k).reduce((a,u)=>a+u.kcal,0);
// Ziel des Tages (ohne Tank- und Sparziel-Anpassung): beim Speichern mitgeschrieben, solange der Tag heute war
function kbBaseFor(k){const d=S.days[k],now=kbBase();if(now==null)return null;return(k!==todayKey()&&d&&d.kbB!=null?d.kbB:now)+kbDbd(k)}
function kbStepGoal(k){const d=S.days[k];return k!==todayKey()&&d&&d.kbS!=null?d.kbS:(S.settings.stepGoal||8000)}
function kbKg(k){const m=typeof measureAt==='function'?measureAt('weight',k):null,w=m||latestWeight();return w?w.v:null}
const kbPerStep=k=>{const kg=kbKg(k);return kg?STEP_KCAL_PER_KG*kg/1000:null};
const kbStepsFor=kcal=>{const p=kbPerStep(todayKey());return p?Math.round(kcal/p/100)*100:null};
// Anteil des Tages bis zum Sync (wach 6–23 Uhr), für die Vorschau heute
function kbFrac(k,t){if(!t)return null;const h=(t-parseYmd(k).getTime())/36e5;return Math.max(.05,Math.min(1,(h-6)/17))}

// ---------- Ein Tag ----------
function kbDay(k,live){const base=kbBaseFor(k);if(base==null)return null;const T=dayFood(k),d=S.days[k]||{},used=tankUses(k),target=base+used;
  let food=null,why=null;
  if(T.kcal>0){const diff=target-T.kcal,tol=Math.round(base*KB_TOL());
    if(diff<0)food=-diff<=tol?0:diff+tol;
    else if(live){food=0;why='live'}
    else{const tg=targetsFor(k)||{},pm=tg.protein&&tg.protein.min;
      if(T.kcal<KB_FLOOR()){food=0;why='floor'}else if(pm&&(T.protein||0)<pm*0.9){food=0;why='protein'}else{food=Math.min(KB_FOOD,diff);if(diff>KB_FOOD)why='cap'}}}
  let move=null,part=false;const steps=d.steps>0?d.steps:null,goal=kbStepGoal(k),per=kbPerStep(k);
  if(steps!=null&&per){const end=parseYmd(kbAdd(k,1)).getTime();
    if(live){const fr=kbFrac(k,d.syncAt||S.lastSync)??1;move=Math.round((steps-goal*fr)*per);part=true}
    else{move=Math.round((steps-goal)*per);if(!(d.syncAt>=end)){part=true;move=Math.max(0,move)}}
    move=Math.max(-KB_MOVE,Math.min(KB_MOVE,move))}
  if(food==null&&move==null&&!used)return null;
  // gebucht wird: Vortage komplett, heute nur ein Minus beim Essen
  const booked=live?Math.min(0,food||0):(food||0)+(move||0);
  return{k,food:food==null?null:Math.round(food),move,why,part,live:!!live,eaten:T.kcal||0,target,base,used,steps,goal,booked:Math.round(booked),total:Math.round((food||0)+(move||0))}}

// ---------- Konto: 14 Tage, älteste Beträge zuerst ----------
let _tankC={key:null,v:null};
function kbStartDay(){if(!S.tankStart){S.tankStart=todayKey();try{save()}catch(e){}}return S.tankStart}
function tankLedger(){const tk=todayKey(),key=tk+'|'+(S._rev||0);if(_tankC.key===key)return _tankC.v;
  const start=[kbStartDay(),kbAdd(tk,-KB_LOOKBACK)].sort().pop();let lots=[],debts=[];const days=[];
  const pay=(k,v)=>{while(v>0&&debts.length){const x=debts[0],m=Math.min(v,x.v);x.v-=m;v-=m;if(x.v<=0)debts.shift()}if(v>0)lots.push({k,v})};
  const take=(k,v)=>{while(v>0&&lots.length){const x=lots[0],m=Math.min(v,x.v);x.v-=m;v-=m;if(x.v<=0)lots.shift()}if(v>0)debts.push({k,v})};
  for(let k=start;k<=tk;k=kbAdd(k,1)){
    lots=lots.filter(x=>kbDays(x.k,k)<KB_DAYS);debts=debts.filter(x=>kbDays(x.k,k)<KB_DAYS);
    const live=k===tk,x=kbDay(k,live);if(x)days.push(x);
    const u=tankUses(k);if(u>0)take(k,u);
    if(x&&x.booked>0)pay(k,x.booked);else if(x&&x.booked<0)take(k,-x.booked)}
  const sum=a=>Math.round(a.reduce((s,x)=>s+x.v,0)),value=sum(lots)-sum(debts);
  const soon=sum(lots.filter(x=>kbDays(x.k,tk)>=KB_DAYS-3)),today=days.length&&days[days.length-1].live?days[days.length-1]:null;
  const preview=today?value+(today.total-today.booked):value;
  const v={value,free:Math.max(0,value),debt:Math.min(0,value),lots,debts,soon,today,preview,
    days:days.filter(x=>kbDays(x.k,tk)<KB_DAYS).reverse(),used:(S.tankUse||[]).filter(u=>kbDays(u.k,tk)<KB_DAYS).reduce((a,u)=>a+u.kcal,0)};
  _tankC={key,v};return v}
const tankNow=()=>Object.assign({},tankLedger(),{lock:null,freeRaw:tankLedger().free});

// ---------- Sparziel (optional) ----------
function kbGoal(){const B=S.kbank;if(!B)return null;const tk=todayKey(),t=tankNow(),base=kbBase();if(tk>B.end)return{B,over:true,t};
  const event=tk===B.end&&B.amount>0,daysLeft=event?0:Math.max(1,kbDays(tk,B.end)+(B.amount>0?0:1)),need=Math.max(0,B.amount-t.value);
  const want=daysLeft?Math.ceil(need/daysLeft/10)*10:0,room=base?Math.max(0,Math.min(KB_FOOD,base-KB_FLOOR())):0,cut=Math.min(want,room),move=want-cut;
  return{B,t,event,daysLeft,need:Math.round(need),cut,move,done:t.value>=B.amount}}
// Tagesziel heute: + angezapft, − Sparziel-Anteil
{const _e=effNutrition;effNutrition=function(){const n=_e.apply(this,arguments);if(!n.kcal)return n;const tk=todayKey(),used=tankUses(tk),g=kbGoal();
  const adj=used-(g&&!g.over&&!g.event&&!g.done?g.cut:0);if(adj){if(n.kcal.max!=null)n.kcal.max=Math.max(KB_FLOOR(),n.kcal.max+adj);if(n.kcal.min!=null)n.kcal.min=Math.max(KB_FLOOR(),n.kcal.min+adj)}
  return n}}
const sgn=x=>(x>0?'+':x<0?'−':'±')+fmtInt(Math.abs(x));
const kbStepTxt=kcal=>{const s=kbStepsFor(kcal);return s?`≈ ${fmtInt(s)} Schritte`:''};

// ---------- Anzeige ----------
function tankSvg(t,goal,cls=''){const scale=Math.max(KB_MAXW,goal&&goal.B.amount>0?goal.B.amount:0),lvl=t.value>0?Math.max(.05,Math.min(1,t.value/scale)):0,neg=t.value<0;
  const mark=goal&&goal.B.amount>0?Math.min(1,goal.B.amount/scale):null;
  return `<div class="tank${neg?' neg':''}${cls?' '+cls:''}" style="--lvl:${Math.round(lvl*100)}%"><div class="tfill"><i class="wave"></i></div>${mark!=null?`<span class="tmark" style="bottom:${mark*100}%"><b>Ziel</b></span>`:''}
    <div class="tlabel"><b class="num">${neg?'−'+fmtInt(-t.value):fmtInt(t.free)}</b><span>${neg?'kcal im Minus':'kcal frei'}</span></div></div>`}
function kbRow(x){const tk=todayKey(),exp=kbAdd(x.k,KB_DAYS);
  const f=x.food==null?'nichts eingetragen':x.why==='protein'?'0 (Eiweiß unter 90 %)':x.why==='floor'?`0 (unter ${fmtInt(KB_FLOOR())} kcal eingetragen)`:x.why==='live'?'zählt nach Tagesende':`${sgn(x.food)}${x.why==='cap'?' (max. 500)':''}`;
  const m=x.move==null?'keine Schritte':`${sgn(x.move)}${x.live?' bis jetzt':x.part&&x.move>=0?' (Tag nicht ganz übertragen, nur Plus)':''}`;
  const tot=x.live?x.total:x.booked;
  return `<div class="tday"><span class="tdh"><b>${fmtDay(x.k)}</b><span class="num ${tot>0?'pos':tot<0?'neg':'muted'}">${x.live?'Vorschau ':''}${sgn(tot)} kcal</span></span>
    <span class="small"><span class="muted">Essen ${f} · Schritte ${m}${x.used?` · angezapft ${fmtInt(x.used)}`:''}</span><br>
    <span class="tiny muted">gegessen ${fmtInt(x.eaten)} von ${fmtInt(x.target)} kcal${x.steps!=null?` · ${fmtInt(x.steps)} von ${fmtInt(x.goal)} Schritten`:''}${x.live?' · läuft noch':` · zählt bis ${fmtDay(exp)}`}</span></span></div>`}
function tankBlock(full){const t=tankNow(),g=kbGoal(),tk=todayKey(),usedT=tankUses(tk),T=t.today;
  const msg=t.value<0?`Du liegst ${fmtInt(-t.value)} kcal über deinem Plan. Das baust du ab, indem du unter deinem Kalorienziel bleibst oder mehr gehst als dein Schrittziel (${fmtInt(-t.value)} kcal ${kbStepTxt(-t.value)}). Was nach 14 Tagen nicht abgebaut ist, fällt raus.`
    :t.free?`So viel hast du in den letzten 14 Tagen über deinen Plan hinaus gespart. Du kannst es anzapfen, ohne deinen Plan zu gefährden.${t.soon?` ${fmtInt(t.soon)} kcal davon verfallen in den nächsten Tagen.`:''}`
    :'Weniger essen als dein Kalorienziel und mehr Schritte als dein Schrittziel füllen den Tank. Ein Tag zählt nach Tagesende.';
  const head=`<div class="tankwrap">${tankSvg(t,g&&!g.over?g:null)}<div class="tinfo">
      <b>${t.value<0?'Im Minus':t.free?'Frei zum Anzapfen':'Noch leer'}</b><span class="small">${msg}</span>
      ${T&&T.total?`<span class="tiny muted">Heute bisher: Essen ${T.food==null?'–':T.food<0?sgn(T.food):'zählt nach Tagesende'} · Schritte ${T.move==null?'–':sgn(T.move)} gegenüber deinem Ziel bis jetzt. Tank dann ca. <b>${t.preview<0?'−'+fmtInt(-t.preview):fmtInt(Math.max(0,t.preview))} kcal</b>.</span>`:''}
      ${usedT?`<span class="tiny">Heute angezapft: <b>${fmtInt(usedT)} kcal</b> (dein Tagesziel ist entsprechend höher)</span>`:''}</div></div>`;
  if(!full)return head;
  const tapBox=t.free>=50?`<div class="panel tapbox"><b>Anzapfen</b><span class="small">Für etwas, das sonst deinen Tag sprengen würde, z. B. Glühwein oder Schokolade. Dein heutiges Kalorienziel steigt um genau diesen Betrag.</span>
      <div class="chips">${[100,200,300,500].filter(v=>v<=t.free).map(v=>`<button data-a="tankTap" data-v="${v}">${v} kcal</button>`).join('')}${t.free>=100?`<button data-a="tankTap" data-v="${t.free}">Alles (${fmtInt(t.free)})</button>`:''}</div>
      <div class="minmax" style="grid-template-columns:1fr 1fr auto"><input id="tapK" type="text" inputmode="numeric" placeholder="kcal" aria-label="kcal anzapfen"><input id="tapN" type="text" placeholder="wofür? (optional)" aria-label="Wofür"><button class="btn sm primary" data-a="tankTap">OK</button></div></div>`:'';
  const goal=g&&!g.over?`<div class="panel"><div class="rowflex"><b>${g.B.amount>0?`Sparziel: ${fmtInt(g.B.amount)} kcal bis ${fmtDay(g.B.end)}`:`Minus abbauen bis ${fmtDay(g.B.end)}`}</b><button class="link small" data-a="kbEnd">Beenden</button></div>
      <span class="small">${g.event?`Heute ist ${esc(g.B.name)}. Zapf den Tank an, wenn es so weit ist.`:g.done?'Ziel erreicht. Ab jetzt ganz normal weiter.':`Heute ${g.cut?`<b>−${fmtInt(g.cut)} kcal</b> (Tagesziel ${fmtInt(kbBase()-g.cut)})`:'nichts extra'}${g.move>20?` + ca. <b>${fmtInt(kbStepsFor(g.move)||0)} Schritte extra</b>`:''} · noch ${g.daysLeft} Tag${g.daysLeft===1?'':'e'}.`}</span>
      ${g.B.amount>0?bar(Math.max(0,t.value)/g.B.amount,g.done?'good':'k-nutrition'):''}</div>`
    :`<div class="btnrow"><button class="btn" data-a="push" data-v="kbank">Sparziel fürs Wochenende</button>${t.value<0?'<button class="btn" data-a="kbDebt">Minus gezielt abbauen</button>':''}</div>`;
  const uses=(S.tankUse||[]).filter(u=>kbDays(u.k,tk)<KB_DAYS);
  const dayList=t.days.length||uses.length?`<details class="tdays" open><summary>So ist der Tank entstanden (14 Tage)</summary><div class="list flat">${t.days.map(kbRow).join('')}
      ${uses.map(u=>`<div><span class="grow">${fmtDay(u.k)} · angezapft${u.note?' · '+esc(u.note):''}</span><span class="num small">−${fmtInt(u.kcal)} kcal <button class="xbtn" data-a="tankUndo" data-id="${u.id}" aria-label="Rückgängig">×</button></span></div>`).join('')}</div></details>`:'';
  return head+tapBox+goal+dayList+`<details class="fold"><summary><span class="grow"><b>So rechnet der Tank</b></span></summary><div class="fb"><ul class="steps-guide small" style="padding-left:18px;margin:0">
    <li><b>Essen:</b> weniger als dein Kalorienziel = Plus (höchstens ${KB_FOOD} kcal am Tag, nur wenn du dein Eiweißziel zu mindestens 90 % erreicht und mindestens ${fmtInt(KB_FLOOR())} kcal eingetragen hast). Bis ${Math.round(KB_TOL()*100)} % über dem Ziel gilt wie im Kalender als getroffen, was darüber liegt, ist Minus.</li>
    <li><b>Schritte:</b> mehr als dein Schrittziel = Plus, weniger = Minus. ${kbPerStep(tk)?`1.000 Schritte ≈ ${fmtInt(kbPerStep(tk)*1000)} kcal bei deinem Gewicht`:'Umgerechnet mit deinem Gewicht'}, höchstens ±${KB_MOVE} kcal am Tag. Ein Minus zählt nur, wenn der Tag vollständig übertragen ist (Sync nach Mitternacht).</li>
    <li>Jeder Tag zählt mit dem Kalorien- und Schrittziel, das an diesem Tag galt. Spätere Wiegungen oder Planänderungen ändern vergangene Tage nicht.</li>
    <li>Ein Tag zählt nach Tagesende. Heute siehst du eine Vorschau, nur ein Minus beim Essen und Anzapfen zählen sofort.</li>
    <li>Der Tank gilt für 14 Tage: Gespartes und Minus fallen nach 14 Tagen raus. Neues Plus baut zuerst ein Minus ab, Anzapfen nimmt das älteste Gesparte zuerst.</li>
    <li>Krafttraining und die Kalorien der Uhr zählen nicht: Training steckt fest in deinem Plan, und Uhren schätzen den Verbrauch zu ungenau.</li></ul></div></details>`}

Object.assign(VIEWS,{
kbank(c){const tk=todayKey(),base=kbBase(),t=tankNow(),maxEnd=kbAdd(tk,10);const d=c.d||(c.d={name:'',amount:'',end:[ymd(addDays(weekStart(new Date()),5)),maxEnd].sort()[0]});
  if(d.end<=tk)d.end=kbAdd(tk,3);if(d.end>maxEnd)d.end=maxEnd;const amt=parseNum(d.amount)||0,days=kbDays(tk,d.end),need=Math.max(0,amt-t.value),per=days>0?Math.ceil(need/days/10)*10:0,room=base?Math.max(0,Math.min(KB_FOOD,base-KB_FLOOR())):0,cut=Math.min(per,room),mv=per-cut;
  const html=`<div class="panel"><span class="small">Bis zu einem Tag etwas mehr sparen, damit im Tank genug frei ist. Höchstens 10 Tage im Voraus, weil Gespartes nach 14 Tagen verfällt.</span>
      <label class="field">Wofür?<input type="text" value="${esc(d.name)}" placeholder="z. B. Weihnachtsmarkt Samstag" data-in="kbF" data-f="name"></label>
      <label class="field">Wie viel soll dann frei sein? (kcal)<input type="text" inputmode="numeric" value="${esc(d.amount)}" placeholder="z. B. 1000" data-in="kbF" data-f="amount"></label>
      <div class="chips">${[[600,'≈ 3 Glühwein'],[1000,'≈ 5 Glühwein'],[1500,'≈ 6 Bier + 2 Kurze']].map(([v,x])=>`<button data-a="kbAmt" data-v="${v}">${fmtInt(v)} · ${x}</button>`).join('')}</div>
      <label class="field">Bis wann?<input type="date" min="${kbAdd(tk,1)}" max="${maxEnd}" value="${d.end}" data-in="kbF" data-f="end"></label></div>
    ${amt?`<div class="panel"><b>So sieht das aus</b><span class="small">${t.value>0?`Im Tank sind schon ${fmtInt(t.free)} kcal frei. `:t.value<0?`Erst ${fmtInt(-t.value)} kcal Minus abbauen. `:''}${need>0?`Noch ${days} Tag${days===1?'':'e'} lang je <b>${fmtInt(per)} kcal</b> sparen: Tagesziel <b>${fmtInt(base-cut)}</b> statt ${fmtInt(base)} kcal${mv>20?`, dazu ca. <b>${fmtInt(kbStepsFor(mv)||0)} Schritte</b> mehr pro Tag`:''}.`:'Das ist schon da.'}</span>
      ${mv>20?`<span class="small st-pending">Beim Essen höchstens ${KB_FOOD} kcal pro Tag weniger, damit Eiweiß und Muskeln nicht leiden. Den Rest holst du über Schritte – oder weniger einplanen.</span>`:''}
      <button class="btn primary" data-a="kbStart">Sparziel starten</button></div>`:''}`;
  return{title:'Sparziel',sub:'Kalorien-Tank',html}}
});
Object.assign(A,{
  kbAmt(el){cur().d.amount=el.dataset.v;render()},
  kbStart(){const d=cur().d,amt=Math.round(parseNum(d.amount)||0);if(amt<100){toast('Bitte mindestens 100 kcal');return}if(!d.end||d.end<=todayKey()){toast('Bitte ein Datum in der Zukunft');return}
    S.kbank={type:'goal',name:d.name.trim()||'Event',amount:amt,start:todayKey(),end:d.end};S._rev=(S._rev||0)+1;save();back();toast('Sparziel gestartet')},
  kbDebt(){S.kbank={type:'goal',name:'Minus abbauen',amount:0,start:todayKey(),end:kbAdd(todayKey(),4)};S._rev=(S._rev||0)+1;save();render();toast('Das Minus wird bis in 5 Tagen abgebaut')},
  kbEnd(){delete S.kbank;S._rev=(S._rev||0)+1;save();render();toast('Sparziel beendet')},
  tankTap(el){const t=tankNow();let v=el.dataset.v?Number(el.dataset.v):parseNum(($('#tapK')||{}).value);const note=(($('#tapN')||{}).value||'').trim();
    if(!(v>0)){toast('Bitte kcal angeben');return}v=Math.round(v);if(v>t.free){toast(`Es sind nur ${fmtInt(t.free)} kcal frei`);return}
    S.tankUse=[...(S.tankUse||[]).filter(u=>kbDays(u.k,todayKey())<KB_LOOKBACK),{id:uid(),k:todayKey(),kcal:v,note}];S._rev=(S._rev||0)+1;save();render();toast(`${fmtInt(v)} kcal angezapft – dein Tagesziel ist heute entsprechend höher`)},
  tankUndo(el){S.tankUse=(S.tankUse||[]).filter(u=>u.id!==el.dataset.id);S._rev=(S._rev||0)+1;save();render();toast('Rückgängig gemacht')}
});
Object.assign(INPUTS,{kbF(el){const d=cur().d;d[el.dataset.f]=el.value;clearTimeout(window._kbT);window._kbT=setTimeout(()=>{const f=el.dataset.f;render();const i=document.querySelector(`[data-in="kbF"][data-f="${f}"]`);if(i&&f!=='end'){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},500)}});
// Beim Speichern: Ziele von heute festhalten (damit spätere Änderungen nicht rückwirkend zählen), Cache leeren
{const _s=save;save=function(){try{const tk=todayKey(),b=kbBase(),d=S.days&&S.days[tk];if(d){if(b!=null)d.kbB=b;d.kbS=S.settings.stepGoal||8000}}catch(e){}_tankC={key:null,v:null};try{_strBase={k:null,t:0,v:null}}catch(e){}return _s.apply(this,arguments)}}
// Einmalig: „Minus abbauen“ aus dem alten Tank beenden (das Minus kam aus der fehlerhaften alten Rechnung)
if(!S.settings.kbV3){S.settings.kbV3=1;if(S.kbank&&S.kbank.amount===0&&S.kbank.start<='2026-12-23')delete S.kbank;try{save()}catch(e){}}
// Alte Sparziele (frühere Version) übernehmen
if(S.kbank&&S.kbank.type!=='goal'){if(S.kbank.type==='save')S.kbank={type:'goal',name:S.kbank.name,amount:S.kbank.amount,start:S.kbank.start,end:S.kbank.end};else delete S.kbank}
