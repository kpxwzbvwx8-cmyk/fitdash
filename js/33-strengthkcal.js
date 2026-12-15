"use strict";
/* ==========================================================================
   Krafttraining: Uhren überschätzen die Kalorien beim Heben deutlich (Puls steigt durch Pressatmung/Anspannung
   stärker als der Energieverbrauch). An Tagen mit gebuchtem Krafttraining wird der Trainingsanteil der aktiven
   Energie zusätzlich um 40 % gekürzt (zusammen mit dem allgemeinen Abschlag zählt er nur noch gut die Hälfte).
   Trainingsanteil = aktive Energie des Tages − dein typischer Wert an Tagen ohne Krafttraining (Median, 28 Tage).
   ========================================================================== */
const STR_KEEP=0.6;
let _strBase={k:null,t:0,v:null};
function strBaseline(){const tk=todayKey();if(_strBase.k===tk&&Date.now()-_strBase.t<10000)return _strBase.v;
  const tr=new Set(S.sessions.map(s=>s.date)),vals=[];
  for(let i=1;i<=28;i++){const k=ymd(addDays(new Date(),-i)),d=S.days[k];if(!d||tr.has(k))continue;const v=kc('active',d.active);if(v>0&&!activeImplausible(d,k))vals.push(v)}
  vals.sort((a,b)=>a-b);const v=vals.length>=5?vals[Math.floor(vals.length/2)]:null;_strBase={k:tk,t:Date.now(),v};return v}
function strengthShare(d,k){if(!k||!S.sessions.some(s=>s.date===k))return 0;const raw=kc('active',d&&d.active);if(!(raw>0))return 0;
  const b=strBaseline(),w=latestWeight(),kg=w?w.v:90,cap=Math.round(5*kg*1.5); // Obergrenze: sehr intensives Training, 90 min
  const share=b!=null?raw-b:raw*0.35;return Math.max(0,Math.min(cap,share))}
{const _a=activeFor;activeFor=function(d,k){const r=_a(d,k);if(r&&r.src==='health'){const sh=strengthShare(d,k);if(sh>0){const cut=Math.round(sh*AF()*(1-STR_KEEP));return Object.assign({},r,{v:Math.max(0,r.v-cut),cut})}}return r}}
