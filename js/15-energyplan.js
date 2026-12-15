"use strict";
/* ---------- Fester Plan-Verbrauch ----------
   Das Kalorienziel kommt aus einer festen Rechnung, nicht aus schwankenden Health-Durchschnitten:
   Grundumsatz (Formel) + Schrittziel + geplante Trainings + Alltag + Verdauung − Defizit.
   Es ändert sich nur, wenn du es selbst übernimmst (Ziel, Plan, Makros, „Neu berechnen“).
   Mehr Bewegung an einem Tag gibt optional einen Tagesbonus. */
const BONUS_SHARE=0.5,BONUS_CAP=500;
const _energyMeasured=energyBase;   // gemessene Werte (Health), nur noch zur Info
energyBase=function(){const bmr=curBMR(),w=latestWeight();if(!bmr||!w)return null;const kg=w.v;
  const steps=S.settings.stepGoal||8000,spw=wTarget()||0;
  const comp={steps:Math.round(steps/1000*STEP_KCAL_PER_KG*kg),train:Math.round(spw*TRAIN_KCAL_PER_KG*kg/7),neat:Math.round(bmr*0.08)};
  const act=comp.steps+comp.train+comp.neat;
  return{rigid:true,restCapped:false,restRaw:null,base:bmr,act,actEst:false,actFromSteps:false,healthDays:0,estDays:0,
    tdee:bmr+act,bmr,steps,restMeasured:false,spw,comp,kg,tef:true,calib:false,af:1}};
// Neu gerechnet wird nur, wenn sich deine Angaben ändern: Gewicht, Schrittziel, Trainings pro Woche, Plan, Profil.
// Health-Werte spielen dafür keine Rolle.
autoMacros=function(){if(S.demo||!G().plan)return;const w=latestWeight(),P=S.profile||{},pl=G().plan;
  const sig=['r2',w&&w.v,S.settings.stepGoal,wTarget(),S.settings.bmr||'',P.height,P.birth,P.sex,JSON.stringify(S.settings.macroOver||{}),G().corr&&G().corr.kcal,pl.pace,pl.type,pl.prio].join('|');
  if(S.settings.macroSig===sig)return;const old=effNutrition().kcal,ok=old?(old.max??old.min):null;
  try{const M=applyMacros();if(M&&!M.missing&&M.ok){const first=!String(S.settings.macroSig||'').startsWith('r2');S.settings.macroSig=sig;save();
    if(!first&&ok!=null&&Math.abs(M.kcal-ok)>=10)setTimeout(()=>toast(`Neu berechnet${w?` für ${fmt1(w.v)} kg`:''}: ${fmtInt(M.kcal)} kcal, ${fmtInt(M.prot)} g Eiweiß`),400)}}catch(e){}};
// Abgleich mit der Waage darf Health nur herunter-, nie hochrechnen
{const _af=actFactor;actFactor=function(){const f=_af();return Math.min(1,f)}}

// Fester Verbrauch laut Plan (inkl. Verdauung auf die Zielzufuhr), Grundlage für den Tagesbonus
function planTdee(){const R=goalCalc();return R&&!R.missing?R.tdee:null}
function storedPlanTdee(){if(!S.settings.planTdee&&G().plan){const t=planTdee();if(t)S.settings.planTdee=t}return S.settings.planTdee||null}
{const _am=applyMacros;applyMacros=function(){const M=_am();try{const t=planTdee();if(t)S.settings.planTdee=t}catch(e){}return M}}

// Tagesbonus: Hälfte des Mehrverbrauchs gegenüber dem Plan, höchstens 500 kcal, nur mit gemessener Aktivität
function kcalBonus(k){if(typeof kbDay==='function')return 0;if(S.settings.burnBonus===false)return 0;const d=S.days[k];if(!d)return 0;const pt=storedPlanTdee();if(!pt)return 0;
  const a=activeFor(d,k);if(a.src!=='health')return 0;const T=dayFood(k),b=burnedFor(d,k,T.kcal);
  return Math.min(BONUS_CAP,Math.max(0,Math.round((b-pt)*BONUS_SHARE/10)*10))}
// Ziel eines Tages inklusive Bonus
{const _tf=targetsFor;targetsFor=function(k){const t=_tf(k),bo=kcalBonus(k);if(!bo||!t||!t.kcal)return t;
  const n=Object.assign({},t,{kcal:Object.assign({},t.kcal)});if(n.kcal.max!=null)n.kcal.max+=bo;if(n.kcal.min!=null)n.kcal.min+=bo;return n}}

// Aufschlüsselung im Zielplaner
energyBreakdown=function(R){const e=R.e,c=e.comp||{},m=(()=>{try{return _energyMeasured()}catch(x){return null}})();
  const row=(l,v,sub,cls)=>`<tr class="${cls||''}"><td>${l}${sub?`<span class="tiny muted">${sub}</span>`:''}</td><td class="num">${v}</td></tr>`;
  return `<div class="calcbase small"><b>So setzt sich dein Verbrauch zusammen</b><span class="tiny muted">Feste Rechnung · Gewicht ${fmt1(R.kg)} kg${latestWeight()?` vom ${fmtDay(latestWeight().k)}`:''}</span>
    <table class="ebd"><tbody>
    ${row('Grundumsatz',fmtInt(e.base),S.settings.bmr?'manuell eingetragen':'Formel aus Gewicht, Größe, Alter, Geschlecht')}
    ${row('Schritte',`+ ${fmtInt(c.steps)}`,`Ziel ${fmtInt(e.steps)} pro Tag`)}
    ${row('Krafttraining',`+ ${fmtInt(c.train)}`,`${e.spw} Einheiten pro Woche laut Plan, auf 7 Tage verteilt`)}
    ${row('Alltagsbewegung',`+ ${fmtInt(c.neat)}`,'Stehen, Haushalt, kleine Wege')}
    ${R.stepBonus>0?row('Mehr Schritte laut Plan',`+ ${fmtInt(R.stepBonus)}`,`Ziel ${fmtInt(R.stepTarget)} statt ${fmtInt(R.cur||0)} Schritte`):''}
    ${row('Verdauung',`+ ${fmtInt(R.tef)}`,'ca. 10 % der Zufuhr')}
    ${row('<b>Verbrauch</b>',`<b>${fmtInt(R.tdee)}</b>`,'','sum')}
    ${R.delta?row(R.delta<0?'Defizit für dein Tempo':'Überschuss für dein Tempo',`${R.delta<0?'−':'+'} ${fmtInt(Math.abs(R.delta))}`,R.pace?`${R.pace.toLocaleString('de-DE')} kg pro Woche × 7.700 kcal ÷ 7`:''):''}
    ${row('<b>Täglich essen</b>',`<b>${fmtInt(R.intake)} kcal</b>`,'','sum')}
    </tbody></table>
    <span class="tiny muted">Das Ziel hängt nur von deinen Angaben ab (Gewicht, Schrittziel, Trainings pro Woche, Tempo) und wird neu berechnet, sobald sich eine davon ändert, z. B. bei jeder Wiegung. Apple Health verändert es nicht. Bewegst du dich an einem Tag mehr als geplant, bekommst du die Hälfte des Mehrverbrauchs als Tagesbonus (höchstens ${BONUS_CAP} kcal).${m&&m.tdee?` Zum Vergleich: Apple Health ergibt im Schnitt der letzten 14 Tage ${fmtInt(m.tdee)} kcal ohne Verdauung.`:''}</span></div>`};

// Hinweis, wenn sich die feste Rechnung geändert hat (z. B. weniger Gewicht): nur Vorschlag, nichts passiert automatisch
function kcalRecalcHtml(){const g=G();if(!g.plan||S.demo)return '';let M;try{M=macroCalc()}catch(e){return ''}if(!M||M.missing||!M.ok)return '';
  const cur=effNutrition().kcal,now=cur?(cur.max??cur.min):null;if(now==null||Math.abs(M.kcal-now)<100)return '';
  return `<div class="notice"><span class="grow"><b>Neu berechnet wären es ${fmtInt(M.kcal)} kcal</b><span class="small">Aktuell gilt ${fmtInt(now)} kcal. Grund: geändertes Gewicht, Schrittziel oder Trainingsplan. Es ändert sich nur, wenn du übernimmst.</span></span><button class="btn sm primary" data-a="kcalRecalc">Übernehmen</button></div>`}
A.kcalRecalc=function(){const M=applyMacros();save();render();if(M&&M.kcal)toast(`Kalorienziel: ${fmtInt(M.kcal)} kcal`)};
A.burnBonusTgl=function(){S.settings.burnBonus=S.settings.burnBonus===false;save();render()};
{const _f=VIEWS.food;VIEWS.food=function(c){const r=_f(c);if((c.seg||'today')==='goals'){
  const on=S.settings.burnBonus!==false;
  r.html=r.html+`<div class="panel"><div class="rowflex" style="align-items:center;gap:12px"><span class="grow" style="display:flex;flex-direction:column;gap:3px"><b>Tagesbonus bei mehr Bewegung</b><span class="small muted">Verbrauchst du laut Apple Health mehr als geplant (${storedPlanTdee()?fmtInt(storedPlanTdee())+' kcal':'Plan-Verbrauch'}), darfst du die Hälfte davon zusätzlich essen, höchstens ${BONUS_CAP} kcal.</span></span><button class="btn sm${on?' primary':''}" data-a="burnBonusTgl">${on?'An':'Aus'}</button></div></div>`}
  else if((c.seg||'today')==='today'){const k=c.k||todayKey(),bo=kcalBonus(k);if(bo)r.html=`<div class="notice"><span class="grow"><b>+${fmtInt(bo)} kcal Bonus ${k===todayKey()?'heute':'an diesem Tag'}</b><span class="small">Du hast mehr verbraucht als geplant. Die Hälfte davon ist im Kalorienziel schon dazugerechnet.</span></span></div>`+r.html}
  return r}}
// Einmalig: bisheriges (aus Health-Durchschnitten hochgerechnetes) Ziel auf die feste Rechnung umstellen
if(!S.settings.rigidV&&!S.demo){S.settings.rigidV=1;if(G().plan){try{const M=applyMacros();save();if(M&&M.kcal)setTimeout(()=>toast(`Kalorienziel jetzt fest: ${fmtInt(M.kcal)} kcal`),900)}catch(e){}}else save()}
