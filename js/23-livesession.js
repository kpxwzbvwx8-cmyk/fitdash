"use strict";
/* ==========================================================================
   Laufendes Training sichern: Die Eingaben eines noch nicht gebuchten Trainings
   bleiben erhalten, auch wenn die App geschlossen, neu geladen oder von iOS beendet wird.
   ========================================================================== */
const LIVE_KEY='fitdash.live',LIVE_MAX_H=36;
function liveFind(){for(const t of Object.keys(stacks)){const st=stacks[t]||[];for(let i=st.length-1;i>=0;i--)if(st[i]&&st[i].v==='session'&&st[i].draft)return{t,i,c:st[i]}}return null}
let liveLast='';
function livePersist(){try{const f=liveFind();if(!f||S.demo){if(liveLast!==''){localStorage.removeItem(LIVE_KEY);liveLast=''}return}
  const j=JSON.stringify({tab:f.t,draft:f.c.draft,ts:Date.now(),started:f.c.started||(f.c.started=Date.now())});
  if(j.slice(0,j.lastIndexOf('"ts"'))!==liveLast.slice(0,liveLast.lastIndexOf('"ts"'))||Date.now()-(window._liveT||0)>60000){localStorage.setItem(LIVE_KEY,j);liveLast=j;window._liveT=Date.now()}}catch(e){}}
const liveHasInput=d=>d&&d.ex&&d.ex.some(e=>e.sets.some(s=>String(s.r||'').trim()!==''));
// Wiederherstellen beim Start
(function(){try{const raw=localStorage.getItem(LIVE_KEY);if(!raw||S.demo)return;const L=JSON.parse(raw);
  if(!L||!L.draft||Date.now()-L.ts>LIVE_MAX_H*3600e3){localStorage.removeItem(LIVE_KEY);return}
  if(liveFind())return;const t=stacks[L.tab]?L.tab:tab;stacks[t]=[stacks[t][0],{v:'session',draft:L.draft,started:L.started,restored:true}];tab=t;liveLast=raw;
  setTimeout(()=>toast(`Laufendes Training „${L.draft.title||'Training'}“ wiederhergestellt`),400)}catch(e){}})();
// Speichern bei jeder Eingabe, jedem Wechsel und beim Verlassen der App
{const _r=render;render=function(){_r.apply(this,arguments);livePersist()}}
document.addEventListener('input',()=>{if(cur()&&cur().v==='session')livePersist()},true);
document.addEventListener('change',()=>{if(cur()&&cur().v==='session')livePersist()},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')livePersist()});
window.addEventListener('pagehide',livePersist);
// Versehentliches Verlassen ohne Buchen abfangen
let liveSaving=false;{const _s=A.sSave;A.sSave=function(){liveSaving=true;try{return _s.apply(this,arguments)}finally{liveSaving=false;livePersist()}}}
{const _b=back;back=function(){const c=cur();if(!liveSaving&&c&&c.v==='session'&&!c.draft.id&&liveHasInput(c.draft)&&!confirm('Training noch nicht gebucht. Wirklich verwerfen? Deine Eingaben gehen verloren.'))return;_b()}}
