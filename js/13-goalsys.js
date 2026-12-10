"use strict";
/* ==========================================================================
   FitDash 2 · Zielsystem
   Jedes Ziel ist hier einmal beschrieben: wann es gilt, wie es pro Tag oder Woche
   bewertet wird und wo man es einstellt. Startseite, Kalender, Tagesansicht,
   Wochenrückblick und Historie lesen alle aus diesem Register.
   Status: met (erreicht) · missed (verfehlt) · pending (läuft noch) · nodata (nicht erfasst)
   ========================================================================== */
const ICON_WATER='<svg class="i" viewBox="0 0 24 24"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>';
const ICON_PROT='<svg class="i" viewBox="0 0 24 24"><path d="M6 14c0-4 3-9 6-9s6 5 6 9a6 6 0 0 1-12 0z"/><path d="M10 13h4"/></svg>';
const ICON_SCALE='<svg class="i" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9.5a4 4 0 0 1 6 0l-2 2.5"/></svg>';
const isT=k=>k===todayKey();
const pct=(v,t)=>t?Math.max(0,v/t):0;
function waterLogged(k){return ((S.foodLog||{})[k]||[]).some(e=>e.fid==='water')}
const anyWater=()=>Object.keys(S.foodLog||{}).some(waterLogged);

const GOAL_DEFS=[
  {id:'steps',scope:'day',area:'steps',name:'Schritte',icon:()=>ICON.steps,go:['move','steps'],set:'stepGoals',
    has:()=>S.settings.stepGoal>0,
    day:k=>{const v=(S.days[k]||{}).steps||0,t=stepGoalFor(k);return{st:stepsStatus(k),p:pct(v,t),txt:`${fmtInt(v)} / ${fmtInt(t)}`}}},
  {id:'kcal',scope:'day',area:'food',name:'Kalorien',icon:()=>ICON.nutrition,go:['track','today'],set:'nutrGoals',
    has:()=>isSet(effNutrition().kcal),
    day:k=>{const t=targetsFor(k).kcal,T=dayFood(k),v=T.kcal;if(!isSet(t))return{st:'nodata',p:0,txt:'kein Ziel'};
      const ref=t.max??t.min,txt=`${fmtInt(v)} / ${fmtInt(ref)} kcal`;
      if(!v)return{st:isT(k)?'pending':'nodata',p:0,txt};
      if(t.max!=null&&v>t.max)return{st:'missed',p:pct(v,ref),txt};
      if(t.min!=null&&v<t.min)return{st:isT(k)?'pending':'missed',p:pct(v,ref),txt};
      return{st:isT(k)&&t.min==null?'pending':'met',p:pct(v,ref),txt}}},
  {id:'protein',scope:'day',area:'food',name:'Eiweiß',icon:()=>ICON_PROT,go:['track','today'],set:'nutrGoals',
    has:()=>{const t=effNutrition().protein;return !!(t&&t.min)},
    day:k=>{const t=targetsFor(k).protein,v=dayFood(k).protein||0;if(!t||!t.min)return{st:'nodata',p:0,txt:'kein Ziel'};
      const txt=`${fmtInt(v)} / ${fmtInt(t.min)} g`;if(!dayFood(k).kcal)return{st:isT(k)?'pending':'nodata',p:0,txt};
      return{st:v>=t.min?'met':isT(k)?'pending':'missed',p:pct(v,t.min),txt}}},
  {id:'water',scope:'day',area:'water',name:'Trinken',icon:()=>ICON_WATER,go:['track','today'],set:'waterGoal',
    has:()=>anyWater(),
    day:k=>{const v=foodTotals(k).water||0,t=waterGoal(k),txt=`${fmt1(v/1000)} / ${fmt1(t/1000)} l`;
      if(!waterLogged(k))return{st:isT(k)?'pending':'nodata',p:0,txt};return{st:v>=t?'met':isT(k)?'pending':'missed',p:pct(v,t),txt}}},
  {id:'supps',scope:'day',area:'supp',name:'Supplements',icon:()=>ICON.supps,go:['track','supps'],set:'supps',
    has:()=>S.supps.length>0,
    day:k=>{const s=suppDay(k),st=suppStatus(k);return{st:st==='none'?'nodata':st,p:s.due?(s.taken+s.skip)/s.due:0,txt:s.due?`${s.taken} / ${s.due}`:'nichts geplant'}}},
  {id:'training',scope:'week',area:'gym',name:'Training',icon:()=>ICON.workout,go:['move','training'],set:'workoutGoals',
    has:()=>wTarget()>0,
    week:ws=>{const c=wCount(ws),t=wTarget(),end=addDays(ws,7)<=parseYmd(todayKey());
      return{st:c>=t?'met':ws>new Date()?'nodata':end?'missed':'pending',p:pct(c,t),txt:`${c} / ${t} ${splitMode()?'aus dem Split':'Einheiten'}`}}},
  {id:'stepsAvg',scope:'week',area:'steps',name:'Schritte Ø',icon:()=>ICON.steps,go:['move','steps'],set:'stepGoals',
    has:()=>S.settings.stepWeekAvg>0,
    week:ws=>{const w=weekSteps(ws),st=weekAvgStatus(ws),v=w.done?w.weekAvg:w.avg;return{st:w.sum>0?st:'nodata',p:pct(v,w.target),txt:`Ø ${fmtInt(v)} / ${fmtInt(w.target)}`}}},
  {id:'weight',scope:'week',area:'body',name:'Gewicht im Plan',icon:()=>ICON_SCALE,go:['stats','weight'],set:'goals',
    has:()=>{const p=activePlan();return !!(p&&p.start)},
    week:ws=>{const p=activePlan(),tk=todayKey(),end=ymd(addDays(ws,6))<tk?ymd(addDays(ws,6)):tk;if(!p||!p.start||end<p.start)return{st:'nodata',p:0,txt:'vor dem Plan'};
      const tr=planTrend(p).filter(x=>x.k<=end),inWeek=weighIns().some(k=>k>=ymd(ws)&&k<=end);if(!tr.length||!inWeek)return{st:'nodata',p:0,txt:'keine Wiegung'};
      const cur=tr[tr.length-1].ema,exp=planExpected(p,end),dir=planDir(p),tol=Math.max(0.6,0.006*cur),off=(cur-exp)*dir;   // off > 0: vor dem Plan
      const st=off>=-tol?'met':end<tk?'missed':'pending';
      return{st,p:off>=-tol?1:Math.max(0,1+off/(tol*4)),txt:`${fmt1(cur)} kg · Soll ${fmt1(exp)}`}}}
];
// Ziele zählen, wenn sie eingestellt sind und nicht abgewählt wurden
function goalOn(g){return g.has()&&!(S.settings.goalOff||{})[g.id]}
const activeGoals=scope=>GOAL_DEFS.filter(g=>(!scope||g.scope===scope)&&goalOn(g));
function dayGoals(k){return activeGoals('day').map(g=>({g,r:g.day(k)}))}
function weekGoals(ws){const tk=todayKey(),keys=Array.from({length:7},(_,i)=>ymd(addDays(ws,i))).filter(k=>k<=tk);
  const daily=activeGoals('day').map(g=>{const rs=keys.map(k=>g.day(k).st),met=rs.filter(s=>s==='met').length,ev=rs.filter(s=>s==='met'||s==='missed').length;
      return{g,met,ev,r:ev?met/ev:null,st:ev?(met/ev>=0.7?'met':keys.length===7&&keys[6]<tk?'missed':'pending'):'nodata',txt:`${met} von ${ev} Tag${ev===1?'':'en'}`}}),
    weekly=activeGoals('week').map(g=>{const x=g.week(ws);return{g,r:x.st==='nodata'?null:Math.min(1,x.p),st:x.st,txt:x.txt}});
  return weekly.concat(daily)}
function dayScore(k){const d=dayGoals(k).filter(x=>x.r.st==='met'||x.r.st==='missed'||(isT(k)&&x.r.st==='pending'));return{met:d.filter(x=>x.r.st==='met').length,n:d.length}}

/* ---------- Wochenbewertung aus dem Register ---------- */
{const _ws=weekSummary;weekSummary=function(ws){const sm=_ws(ws),parts=weekGoals(ws).map(x=>({t:x.g.name,id:x.g.id,area:x.g.area,met:x.met,ev:x.ev,r:x.r,st:x.st,txt:x.txt}));
  const rs=parts.filter(p=>p.r!=null);return Object.assign(sm,{parts,score:rs.length?Math.round(rs.reduce((a,p)=>a+p.r,0)/rs.length*100):null})}}

/* ---------- Darstellung ---------- */
const ST_LBL={met:'erreicht',missed:'verfehlt',pending:'läuft',nodata:'offen'};
function goalChip(x,k){const r=x.r,col=`a-${x.g.area}`;
  return `<button class="gchip ${col} st-${r.st}" data-a="goArea" data-t="${x.g.go[0]}" data-s="${x.g.go[1]}">
    <span class="gring">${ringSvg(r.st==='met'?1:r.p,40,'',4)}<span class="gi">${x.g.icon()}</span></span>
    <span class="gt"><b>${x.g.name}</b><span class="num">${r.txt}</span></span></button>`}
function todayGoalsHtml(k){const dg=dayGoals(k),wg=activeGoals('week').map(g=>({g,r:g.week(weekStart(parseYmd(k)))}));if(!dg.length&&!wg.length)return '';
  const sc=dayScore(k);
  return `<section class="goalsec"><div class="sect"><h2>Ziele heute</h2><span class="muted small">${sc.n?`${sc.met} von ${sc.n} erreicht`:''}</span></div>
    <div class="gchips">${dg.map(x=>goalChip(x,k)).join('')}</div>
    ${wg.length?`<div class="sect"><h2>Diese Woche</h2></div><div class="gchips">${wg.map(x=>goalChip(x,k)).join('')}</div>`:''}</section>`}

// Startseite: Ziele direkt unter der Ernährung
{const _d=VIEWS.dashboard;VIEWS.dashboard=function(c){const r=_d(c),tk=todayKey(),g=todayGoalsHtml(tk);
  if(g){const i=r.html.indexOf('<h2>Jetzt dran</h2>'),j=r.html.indexOf('<div class="tiles">'),at=i>=0?i:j>=0?j:r.html.length;r.html=r.html.slice(0,at)+g+r.html.slice(at)}return r}}

// Tagesansicht im Verlauf: Ziele des Tages und der Woche oben
{const _day=VIEWS.day;VIEWS.day=function(c){const r=_day(c),k=c.k,dg=dayGoals(k),wg=weekGoals(weekStart(parseYmd(k))).filter(x=>x.g.scope==='week');
  const row=(x,st,txt)=>`<button class="rowbtn" data-a="goArea" data-t="${x.g.go[0]}" data-s="${x.g.go[1]}"><span class="gdot a-${x.g.area}">${x.g.icon()}</span><span class="grow"><b>${x.g.name}</b><span class="muted small num">${txt}</span></span>${chip(st)}</button>`;
  const sc=dayScore(k),blk=dg.length||wg.length?`<div class="sect"><h2>Ziele an diesem Tag</h2><span class="muted small">${sc.n?`${sc.met} von ${sc.n}`:''}</span></div><div class="list">${dg.map(x=>row(x,x.r.st,x.r.txt)).join('')}${wg.map(x=>row(x,x.st,x.txt+' (Woche)')).join('')}</div>`:'';
  return Object.assign(r,{top:blk+(r.top||'')})}}

// Zielübersicht: was zählt in Bewertung und Kalender, mit aktuellem Stand
{const _gh=VIEWS.goalHub;VIEWS.goalHub=function(c){const r=_gh(c),tk=todayKey(),ws=weekStart(new Date());
  const off=S.settings.goalOff||{},row=g=>{const has=g.has(),x=has?(g.scope==='day'?g.day(tk):g.week(ws)):null;
    return `<div class="goalrowx"><span class="gdot a-${g.area}">${g.icon()}</span><span class="grow"><b>${g.name}</b><span class="muted small">${has?`${g.scope==='day'?'Heute':'Diese Woche'}: ${x.txt}`:'noch kein Ziel eingestellt'}</span></span>
      ${has?`<label class="tgl"><input type="checkbox" ${off[g.id]?'':'checked'} data-in="goalOn" data-id="${g.id}" aria-label="${g.name} in Bewertung und Kalender"><i></i></label>`:`<button class="btn sm" data-a="push" data-v="${g.set}">Einstellen</button>`}</div>`};
  const html=`<div class="panel"><b>Was zählt</b><span class="muted small">Eingeschaltete Ziele erscheinen auf der Startseite, als Punkte im Kalender und in der Wochenbewertung.</span>
    <div class="goallist">${GOAL_DEFS.map(row).join('')}</div></div>`+r.html;
  return Object.assign(r,{title:'Ziele & Plan',html})}}
Object.assign(INPUTS,{goalOn(el){const o=S.settings.goalOff=S.settings.goalOff||{};if(el.checked)delete o[el.dataset.id];else o[el.dataset.id]=true;save()}});

// Kalender: Punkte je aktivem Tagesziel, dazu Training gebucht
function calDots(k){const fut=k>todayKey(),dots=fut?[]:dayGoals(k).map(x=>`<i class="dot ${x.r.st} a-${x.g.area}" title="${x.g.name}: ${ST_LBL[x.r.st]}"></i>`);
  if(S.sessions.some(s=>s.date===k))dots.push('<i class="dot booked a-gym" title="Training gebucht"></i>');return dots.join('')}
function calLegend(){const dg=activeGoals('day');return `<span class="small"><b>Punkte je Tag:</b> ${dg.map(g=>g.name).concat(['Training gebucht']).join(' · ')}</span>`}
