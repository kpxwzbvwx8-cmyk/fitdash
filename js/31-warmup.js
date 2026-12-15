"use strict";
/* ==========================================================================
   Aufwärmsätze: Vorschlag immer dann, wenn in dieser Einheit ein Muskel drankommt, der noch nicht warm ist.
   Warm = Muskel wurde in einer früheren Übung dieser Einheit schon direkt oder als Mithelfer belastet
   (z. B. Bankdrücken wärmt Brust, Trizeps und Schultern; Rudern wärmt Rücken, Bizeps und hintere Schulter).
   Aufwärmsätze zählen nicht als Arbeitssätze (kein Volumen, keine Bestleistung).
   ========================================================================== */
const WARMS={'Brust':['Brust','Trizeps','Schultern'],'Schultern':['Schultern','Trizeps'],'Rücken':['Rücken','Bizeps','Hintere Schulter'],
  'Quadrizeps':['Quadrizeps','Gesäß & unterer Rücken'],'Gesäß & unterer Rücken':['Gesäß & unterer Rücken','Beinbeuger'],'Beinbeuger':['Beinbeuger'],
  'Bizeps':['Bizeps'],'Trizeps':['Trizeps'],'Hintere Schulter':['Hintere Schulter'],'Waden':['Waden'],'Bauch':['Bauch']};
// Schwere Mehrgelenksübungen bekommen 2 Aufwärmsätze, Isolationsübungen 1
const WU_COMPOUND=/bank|drück|press|rudern|latzug|klimmzug|t-?bar|kniebeuge|squat|beinpresse|kreuzheben|hip ?thrust|dips|row|pulldown|hack/;
const WU_MUSCLE_ONLY=/bauch|crunch|plank|sit-?up/; // Bauch: kein Aufwärmsatz nötig
function warmedBefore(d,i){const w=new Set();d.ex.slice(0,i).forEach(e=>{if(!e.name)return;const m=muscleOf(e.name);(WARMS[m]||[m]).forEach(x=>w.add(x))});return w}
function warmupPlan(d,i,sg,prev){const e=d.ex[i];if(!e||!e.name)return null;const n=norm(e.name),m=muscleOf(e.name);
  if(m==='Sonstige'||m==='Bauch'||WU_MUSCLE_ONLY.test(n))return null;
  if(warmedBefore(d,i).has(m))return null;
  const comp=WU_COMPOUND.test(n)&&!SMALL_EX.test(n),step=SMALL_EX.test(n)?1:2.5;
  const work=sg&&sg.w>0?sg.w:prev&&prev.length?Math.max(...prev.map(z=>+z.w||0)):0;
  const rd=v=>Math.max(step,Math.floor(v/step+1e-9)*step);
  let sets;
  if(work>0){sets=comp&&work>=20?[{w:rd(work*0.5),r:'10'},{w:rd(work*0.75),r:'5'}]:[{w:rd(work*0.55),r:'10–12'}]}
  else if(prev&&prev.length){sets=[{w:0,r:'8–10',t:'locker, ohne Zusatzgewicht'}]}
  else sets=comp?[{w:0,r:'12',t:'leicht'},{w:0,r:'6',t:'mittel'}]:[{w:0,r:'12–15',t:'leicht'}];
  return{muscle:m,sets,first:d.ex.slice(0,i).every(x=>!x.name)}}
function warmupBox(d,i,sg,prev){let P;try{P=warmupPlan(d,i,sg,prev)}catch(e){return ''}if(!P)return '';const done=!!d.ex[i].wu;
  return `<div class="wubox${done?' done':''}"><div class="wuh"><b>🔥 Aufwärmen</b><span class="muted small">${esc(P.muscle)} ist noch nicht warm</span></div>
    ${P.first?'<span class="small muted">Vorher 5 Min. locker auf Laufband, Rad oder Crosstrainer.</span>':''}
    <div class="wusets">${P.sets.map((s,j)=>`<span class="wuset"><span class="muted">A${j+1}</span> <b>${s.w>0?fmt1(s.w)+' kg':esc(s.t||'leicht')}</b> × ${esc(s.r)}</span>`).join('')}
      <button class="wudone" data-a="wuDone" data-i="${i}" aria-pressed="${done}">${done?'✓ erledigt':'Erledigt'}</button></div>
    <span class="tiny muted">Zügig, nicht bis zur Ermüdung. Zählt nicht als Arbeitssatz.</span></div>`}
Object.assign(A,{wuDone(el){const c=cur(),e=c&&c.draft&&c.draft.ex[+el.dataset.i];if(!e)return;e.wu=!e.wu;render()}});
// Muskelzuordnung: „Leg Curl“ ist Beinbeuger, nicht Bizeps
{const i=MUSCLES.findIndex(m=>m[0]==='Bizeps');if(i>=0)MUSCLES[i][1]=/bizeps|(?<!leg )curl|hammer/}

// Satzpausen nach Studienlage: unter ~90 s leidet die Wiederholungszahl und damit der Muskelaufbau, darüber kaum Unterschied.
// Schwere Mehrgelenksübungen brauchen mehr, damit die Leistung in den Folgesätzen hält (gerade im Kaloriendefizit).
// Eigene Pausen aus der Vorlage haben Vorrang.
function restAuto(name){const n=norm(name||'');if(WU_MUSCLE_ONLY.test(n))return 90;return WU_COMPOUND.test(n)&&!SMALL_EX.test(n)?180:120}
restFor=function(d,name){const tg=targetFor(d,name);return tg&&tg.rest?tg.rest:restAuto(name)};
