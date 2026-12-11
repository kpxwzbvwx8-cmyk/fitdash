"use strict";
/* ---------- Schritte: entweder Tagesziel oder Wochenziel ----------
   Ein Zielwert (Schritte pro Tag). Als Tagesziel zählt jeder Tag einzeln,
   als Wochenziel zählt nur der Wochendurchschnitt. Nie beides gleichzeitig. */
const stepMode=()=>S.settings.stepMode==='week'?'week':'day';
function stepSync(){S.settings.stepWeekAvg=stepMode()==='week'?(S.settings.stepGoal||8000):null}
if(!S.settings.stepMode){S.settings.stepMode='day';stepSync();save()}else stepSync();

GOAL_DEFS.find(g=>g.id==='steps').has=()=>stepMode()==='day'&&S.settings.stepGoal>0;
GOAL_DEFS.find(g=>g.id==='stepsAvg').has=()=>stepMode()==='week'&&S.settings.stepGoal>0;
GOAL_DEFS.find(g=>g.id==='steps').hide=()=>stepMode()==='week';GOAL_DEFS.find(g=>g.id==='stepsAvg').hide=()=>stepMode()==='day';

VIEWS.stepGoals=function(){const m=stepMode(),g=S.settings.stepGoal;
  const html=`<div class="panel"><b>Wie soll dein Schrittziel zählen?</b>
      <div class="seg">${[['day','Tagesziel'],['week','Wochenziel (Ø)']].map(([k,t])=>`<button class="${m===k?'on':''}" data-a="stepMode" data-v="${k}">${t}</button>`).join('')}</div>
      <span class="small">${m==='day'?'Jeder Tag wird einzeln bewertet: erreicht, wenn du an dem Tag das Ziel schaffst. Zählt in die Tagesziele, den Kalender-Punkt und die Wochenbewertung (an 70 % der Tage erreicht).':'Nur der Wochendurchschnitt zählt: Ein ruhiger Tag lässt sich an anderen Tagen ausgleichen. Zählt in die Wochenziele und die Wochenbewertung, nicht in die Tagesprozente.'}</span>
      <label class="field" for="stepGoal">${m==='day'?'Schritte pro Tag':'Ø Schritte pro Tag in der Woche'}<input id="stepGoal" type="text" inputmode="numeric" value="${g||''}" data-in="stepGoal"></label>
      ${m==='week'?`<span class="muted small">Entspricht ${fmtInt((g||0)*7)} Schritten pro Woche.</span>`:''}</div>
    <button class="btn wide" data-a="push" data-v="goals">Vorschlag aus deinem Ziel berechnen ›</button>`;
  return{title:'Schrittziel',html}};
A.stepMode=function(el){S.settings.stepMode=el.dataset.v==='week'?'week':'day';stepSync();upsertDay(todayKey(),{});save();render();toast(stepMode()==='week'?'Schritte zählen jetzt als Wochenziel':'Schritte zählen jetzt als Tagesziel')};
{const _sg=INPUTS.stepGoal;INPUTS.stepGoal=function(el){_sg(el);stepSync();save()}}
{const _gs=A.goalSteps;A.goalSteps=function(el){_gs.call(this,el);stepSync();save();render()}}
const stepGoalText=()=>`${fmtInt(S.settings.stepGoal)} ${stepMode()==='week'?'Ø pro Tag (Wochenziel)':'pro Tag'}`;
{const _st=VIEWS.steps;VIEWS.steps=function(c){const r=_st(c);
  r.html=r.html.replace(/Ziele einstellen · [^<]*<\/button>/,`Schrittziel · ${stepGoalText()}</button>`);
  if(stepMode()==='week'&&typeof weekAvgStatus==='function')r.status=weekAvgStatus(weekStart(new Date()));return r}}
{const _gh=VIEWS.goalHub;VIEWS.goalHub=function(c){const r=_gh(c);r.html=r.html.replace(/(data-v="stepGoals"><span class="grow"><b>Schritte<\/b><br><span class="muted small">)[^<]*/,`$1${stepGoalText()}`);return r}}
