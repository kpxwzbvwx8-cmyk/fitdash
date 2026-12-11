"use strict";
/* ==========================================================================
   Zielplaner: Ziel, Priorität, Tempo, Machbarkeit, Kalorien, Makros, Schritte
   Grundlagen: Helms et al. 2014 (Abnehmen 0,5–1 %/Woche), Iraki et al. 2019 (Aufbau 0,25–0,5 %/Woche),
   Paluch et al. 2022 (Schritte), ISSN Protein 2017. 7.700 kcal ≈ 1 kg Körpergewicht.
   ========================================================================== */
const GOAL_TYPES=[['lose','Abnehmen'],['keep','Halten'],['gain','Zunehmen']];
const PRIOS=[['fat','Fettabbau zuerst'],['balanced','Ausgewogen'],['muscle','Muskeln zuerst']];
const GOALDEF={type:null,prio:'balanced',pace:null,stepShare:0};
const G=()=>Object.assign({},GOALDEF,S.goal||{});
function rateLimits(type,prio){   // % Körpergewicht pro Woche: rec = empfohlen, max = noch vertretbar, hard = darüber unrealistisch
  if(type==='lose')return prio==='muscle'?{rec:0.4,max:0.5,hard:1}:prio==='fat'?{rec:0.8,max:1,hard:1.5}:{rec:0.6,max:1,hard:1.5};
  if(type==='gain')return prio==='fat'?{rec:0.2,max:0.25,hard:1}:prio==='muscle'?{rec:0.4,max:0.5,hard:1}:{rec:0.3,max:0.5,hard:1};
  return null}
const PROT_PER_KG={lose:{muscle:2.4,balanced:2.2,fat:2},keep:{muscle:2.2,balanced:2,fat:2},gain:{muscle:2,balanced:1.8,fat:1.8}};
function energyBase(){const keys=Array.from({length:14},(_,i)=>ymd(addDays(new Date(),-1-i)));
  const rest=avgOf(keys,d=>kc('resting',d.resting)),steps=avgOf(keys,d=>d.steps||0),bmr=curBMR(),w=latestWeight(),kg=w?w.v:null;
  // aktive Energie je Tag: Apple Health, sonst aus Schritten und gebuchtem Training geschätzt (nie beides, keine Doppelzählung)
  const acts=keys.map(k=>activeFor(S.days[k],k)).filter(a=>a.v>0),hN=acts.filter(a=>a.src==='health').length,eN=acts.length-hN;
  const act=acts.length?acts.reduce((a,x)=>a+x.v,0)/acts.length:null;
  const cap=bmr?Math.round(bmr*1.15):null,restCapped=!!(rest&&cap&&rest.v>cap),base=rest?(restCapped?cap:rest.v):bmr;if(!base)return null;
  // Bestandteile der Aktivität (Schätzung zur Einordnung): Schritte, Krafttraining (gebuchte Einheiten der letzten 4 Wochen), Alltag
  const k28=new Set(Array.from({length:28},(_,i)=>ymd(addDays(new Date(),-1-i)))),spw=S.sessions.filter(x=>k28.has(x.date)).length/4;
  const comp=kg?{steps:Math.round((steps?steps.v:0)/1000*STEP_KCAL_PER_KG*kg),train:Math.round(spw*TRAIN_KCAL_PER_KG*kg/7),neat:Math.round(bmr?bmr*0.08:150)}:null;
  const a=act!=null?act:300;
  return{restCapped,restRaw:rest?Math.round(rest.v):null,base,act:a,actEst:act==null,actFromSteps:act!=null&&hN===0,healthDays:hN,estDays:eN,
    tdee:base+a,bmr:bmr||base,steps:steps?steps.v:null,restMeasured:!!rest,spw,comp,kg,tef:tefOn(),calib:_calibUsed,af:AF()}}
const r05k=x=>Math.round(x*20)/20;   // auf 0,05 kg
function goalCalc(over={}){
  const g=Object.assign(G(),over),w=latestWeight(),P=S.profile,e=energyBase(),out={g,issues:[]};
  if(!w){out.missing='Trag dein aktuelles Gewicht ein.';return out}
  if(!e){out.missing='Für den Kalorienverbrauch fehlen Größe, Geburtsdatum oder Geschlecht im Profil.';return out}
  const kg=w.v,tw=P.targetWeight,age=ageYears(),h=P.height,bmi=h?kg/((h/100)**2):null,refW=bmi&&bmi>=30?Math.round(25*(h/100)**2):kg;
  const type=g.type||(!tw||Math.abs(tw-kg)<0.5?'keep':tw<kg?'lose':'gain');
  const L=rateLimits(type,g.prio),dir=type==='lose'?-1:type==='gain'?1:0;
  const recPace=L?r05k(kg*L.rec/100):0,maxPace=L?r05k(kg*L.max/100):0;
  const byW=g.byDate&&tw&&type!=='keep'?(parseYmd(g.byDate)-parseYmd(todayKey()))/864e5/7:null;
  const pace=type==='keep'?0:byW!=null?(byW>0?Math.round(Math.abs(tw-kg)/byW*100)/100:99):(g.pace!=null?g.pace:recPace),pct=kg?pace/kg*100:0;
  let delta=dir*pace*KCAL_PER_KG/7;if(type==='keep')delta=g.prio==='fat'?-Math.round(e.tdee*0.1):0;
  // Schritte
  const health=age!=null&&age>=60?7000:8000,kps=0.5*kg/1000,cur=e.steps||null;
  let stepTarget=health,stepExtra=0;
  if(type==='lose'&&g.stepShare>0){const want=Math.abs(delta)*g.stepShare/100;stepExtra=want/kps;stepTarget=Math.max(health,Math.round(((cur||health)+stepExtra)/500)*500)}
  const stepBonus=cur?Math.max(0,stepTarget-cur)*kps:0;   // mehr Schritte als bisher = mehr Verbrauch
  const tdeeCore=e.tdee+stepBonus,tefF=e.tef?TEF_SHARE:0,intake=Math.round((tdeeCore+delta)/(1-tefF)/10)*10,tef=Math.round(intake*tefF),tdee=tdeeCore+tef;
  const ppk=bmi&&bmi>=30?Math.min(PROT_PER_KG[type][g.prio],1.6):PROT_PER_KG[type][g.prio],prot=Math.round(ppk*kg),fat=Math.round(Math.max(0.8*kg,intake*0.25/9)),carbs=Math.max(0,Math.round((intake-prot*4-fat*9)/4));
  const floor=P.sex==='w'?1200:1500;
  const weeks=byW!=null?Math.max(0,byW):tw&&pace>0&&type!=='keep'?Math.abs(tw-kg)/pace:null;
  // sicherstes schnellstes Tempo: Gesundheitsgrenze und Kalorien-Untergrenze
  const hardPace=L?kg*L.hard/100:0,floorPace=type==='lose'?Math.max(0,((e.tdee+stepBonus)/(1-tefF)-(P.sex==='w'?1200:1500))*7/KCAL_PER_KG):hardPace,safePace=Math.max(0.05,Math.min(hardPace,floorPace));
  Object.assign(out,{byW,safePace,kg,tw,type,L,pace,recPace,maxPace,pct,delta,tdee,tdeeCore,tef,baseTdee:e.tdee,intake,prot,ppk,fat,carbs,floor,weeks,e,refW,health,stepTarget,stepExtra,stepBonus,kps,cur,
    date:weeks!=null?addDays(new Date(),Math.round(weeks*7)):null});
  // Machbarkeit
  const I=out.issues,fmtP=x=>x.toLocaleString('de-DE',{maximumFractionDigits:2});
  if(byW!=null){const dist=Math.abs(tw-kg),dd=x=>addDays(new Date(),Math.ceil(x*7)).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'});
    if(byW<=0)I.push(['bad','Datum liegt nicht in der Zukunft','Wähle ein späteres Datum.']);
    else if(pct>L.hard||intake<floor){const reach=dist-safePace*byW;
      I.push(['bad',`Bis ${fmtDay(g.byDate)} nicht gesund machbar`,`Dafür bräuchtest du ${fmtP(pace)} kg pro Woche (${fmt1(pct)} % deines Gewichts)${intake<floor?` und nur ${fmtInt(intake)} kcal am Tag`:''}. Frühestens machbar: ${dd(dist/safePace)}. Empfohlen für deine Priorität: ${dd(dist/Math.max(0.05,maxPace))}. Oder du nimmst dir bis ${fmtDay(g.byDate)} ${type==='lose'?'höchstens':'höchstens'} ${fmt1(dist-reach)} kg vor (Ziel ${fmt1(type==='lose'?kg-safePace*byW:kg+safePace*byW)} kg).`])}
    else I.push(['info',`Tempo aus deinem Datum: ${fmtP(pace)} kg pro Woche`,`Für ${fmt1(dist)} kg bis ${fmtDay(g.byDate)} (${Math.round(byW)} Wochen).`])}
  if(tw&&type==='lose'&&tw>=kg)I.push(['bad','Zielgewicht passt nicht zu „Abnehmen“',`Dein Ziel (${fmt1(tw)} kg) liegt nicht unter deinem Gewicht (${fmt1(kg)} kg). Stell „Halten“ oder „Zunehmen“ ein oder ändere das Zielgewicht.`]);
  if(tw&&type==='gain'&&tw<=kg)I.push(['bad','Zielgewicht passt nicht zu „Zunehmen“',`Dein Ziel (${fmt1(tw)} kg) liegt nicht über deinem Gewicht (${fmt1(kg)} kg).`]);
  if(I.some(i=>i[0]==='bad'&&/nicht gesund machbar/.test(i[1]))){out.issues=I.filter(i=>i[0]==='bad');out.level='bad';return out}
  if(L&&pct>L.hard&&byW==null)I.push(['bad','So nicht realisierbar',`${fmtP(pace)} kg pro Woche sind ${fmt1(pct)} % deines Gewichts. ${type==='lose'?'Über ca. 1–1,5 % pro Woche verlierst du deutlich Muskulatur, Leistung und Energie brechen ein, und durchhalten lässt sich das kaum.':'So schnell lässt sich keine Muskulatur aufbauen, es wäre fast nur Fett.'} Realistisch: bis ${fmtP(maxPace)} kg pro Woche.`]);
  else if(L&&pct>L.max+1e-9){const why=type==='lose'?(g.prio==='muscle'?'Mit „Muskeln zuerst“ ist das zu schnell: Ab etwa 0,5 % pro Woche steigt der Muskelverlust, Muskelaufbau ist im großen Defizit kaum möglich.':'Schneller als 1 % pro Woche kostet spürbar Muskulatur.'):(g.prio==='fat'?'Mit „Fettabbau zuerst“ ist das zu schnell: Ein großer Überschuss landet vor allem als Fett.':'Mehr als 0,5 % pro Woche bringt kaum mehr Muskeln, aber mehr Fett.');
    I.push(['warn','Ehrgeizig, nicht ideal für deine Priorität',`${why} Für deine Einstellung empfohlen: ${fmtP(recPace)} kg, höchstens ${fmtP(maxPace)} kg pro Woche.`])}
  if(intake<floor&&byW==null)I.push(['bad','Kalorien zu niedrig',`Du müsstest ${fmtInt(intake)} kcal pro Tag essen, weniger als das sinnvolle Minimum von ${fmtInt(floor)} kcal. So bekommst du kaum genug Nährstoffe und Eiweiß, und es ist nicht gesund umsetzbar. Wähle ein langsameres Tempo${type==='lose'?' oder hol mehr über Bewegung':''}.`]);
  else if(type==='lose'&&intake<e.bmr)I.push(['warn','Unter deinem Grundumsatz',`${fmtInt(intake)} kcal liegen unter deinem Grundumsatz (${fmtInt(e.bmr)} kcal). Machbar, aber Hunger und Leistungseinbruch werden wahrscheinlicher. Langsameres Tempo oder mehr Schritte machen es leichter.`]);
  if(stepTarget>15000)I.push(['warn','Sehr viele Schritte',`${fmtInt(stepTarget)} Schritte pro Tag sind über 2 Stunden Gehen. Wähle einen kleineren Anteil, wenn das im Alltag nicht passt.`]);
  if(type==='lose'&&g.prio==='muscle'&&!I.some(i=>i[0]==='bad'))I.push(['info','Muskeln aufbauen beim Abnehmen','Klappt vor allem bei Einsteigern, nach Pausen oder mit mehr Körperfett: kleines Defizit, viel Protein, schweres Krafttraining. Erwarte langsamere Fortschritte auf der Waage.']);
  if(type==='keep'&&g.prio==='muscle')I.push(['info','Rekomposition','Gewicht halten und dabei Muskeln aufbauen geht langsamer als im Überschuss, funktioniert aber gut mit viel Protein und progressivem Training.']);
  if(type==='keep'&&g.prio==='fat')I.push(['info','Leichtes Defizit','„Halten“ mit Fettabbau zuerst rechnet mit ca. 10 % unter deinem Verbrauch. Die Waage bewegt sich kaum, der Bauchumfang meist schon.']);
  if(e.actEst)I.push(['info','Verbrauch geschätzt','Für die aktive Energie fehlen Daten aus Apple Health, Schritte und Trainings. Ich rechne vorerst mit 300 kcal. Synchronisiere ein paar Tage, dann wird es genauer.']);
  else if(e.actFromSteps)I.push(['info','Aktivität aus Schritten und Training geschätzt','Apple Health liefert keine aktive Energie. Ich rechne sie aus deinen Schritten und gebuchten Trainings. Mit aktiver Energie aus Health wird es genauer.']);
  out.level=I.some(i=>i[0]==='bad')?'bad':I.some(i=>i[0]==='warn')?'warn':'ok';
  return out}
// Verbrauch transparent: Ruhe + Aktivität (Schritte, Training, Alltag) + Verdauung, dann Defizit/Überschuss
function energyBreakdown(R){const e=R.e,c=e.comp||{},af=Math.round((e.af||1)*100),sum=(c.steps||0)+(c.train||0)+(c.neat||0);
  const sc=x=>e.actEst?x:sum?Math.round(x*e.act/sum):x;   // Anteile auf die tatsächlich gerechnete Aktivität skalieren
  const row=(l,v,sub,cls)=>`<tr class="${cls||''}"><td>${l}${sub?`<span class="tiny muted">${sub}</span>`:''}</td><td class="num">${v}</td></tr>`;
  const restSub=e.restMeasured?(e.restCapped?`Apple Health Ø ${fmtInt(e.restRaw)}, begrenzt auf Formel + 15 %`:'Apple Health, Ø 14 Tage'):'Grundumsatz nach Formel (keine Ruheenergie aus Health)';
  const actSub=e.actEst?'noch keine Daten, vorläufig':e.actFromSteps?'geschätzt aus Schritten und Training':`Apple Health, ${af} % gewertet${e.calib?' (Abgleich mit der Waage)':S.settings.actMode==='fix'?' (fest eingestellt)':S.settings.actMode==='raw'?'':' (vorsichtig, Uhren überschätzen)'}${e.estDays?`, ${e.estDays} Tag${e.estDays===1?'':'e'} aus Schritten geschätzt`:''}`;
  return `<div class="calcbase small"><b>So setzt sich dein Verbrauch zusammen</b><span class="tiny muted">Ø der letzten 14 Tage · Gewicht ${fmt1(R.kg)} kg${latestWeight()?` vom ${fmtDay(latestWeight().k)}`:''}</span>
    <table class="ebd"><tbody>
    ${row('Ruheenergie',fmtInt(e.base),restSub)}
    ${row('Aktivität',fmtInt(e.act),actSub)}
    ${!e.actEst&&e.comp?`${row('· Schritte',`≈ ${fmtInt(sc(c.steps))}`,`Ø ${fmtInt(e.steps||0)} pro Tag`,'sub')}${row('· Krafttraining',`≈ ${fmtInt(sc(c.train))}`,`Ø ${fmt1(e.spw)} Einheiten pro Woche (gebucht, 4 Wochen)`,'sub')}${row('· Alltagsbewegung',`≈ ${fmtInt(sc(c.neat))}`,'Stehen, Haushalt, kleine Wege','sub')}`:''}
    ${R.stepBonus>0?row('Mehr Schritte laut Plan',`+ ${fmtInt(R.stepBonus)}`,`Ziel ${fmtInt(R.stepTarget)} statt Ø ${fmtInt(R.cur||0)} Schritte`):''}
    ${R.tef?row('Verdauung',`+ ${fmtInt(R.tef)}`,'ca. 10 % der Zufuhr, fehlt in Apple Health'):row('Verdauung','enthalten','steckt im Abgleich mit der Waage')}
    ${row('<b>Verbrauch</b>',`<b>${fmtInt(R.tdee)}</b>`,'','sum')}
    ${R.delta?row(R.delta<0?'Defizit für dein Tempo':'Überschuss für dein Tempo',`${R.delta<0?'−':'+'} ${fmtInt(Math.abs(R.delta))}`,R.pace?`${R.pace.toLocaleString('de-DE')} kg pro Woche × 7.700 kcal ÷ 7`:''):''}
    ${row('<b>Täglich essen</b>',`<b>${fmtInt(R.intake)} kcal</b>`,'','sum')}
    </tbody></table>
    ${e.calib?`<span class="tiny muted">Die Aktivität ist mit deiner Waage abgeglichen: Sie zählt so viel, wie dein Gewichtsverlauf tatsächlich zeigt (${Math.round((e.af||1)*100)} % des Health-Werts). Schritte, Training und Alltag sind darin anteilig aufgeteilt.</span>`:''}
    <span class="tiny muted">Schritte und Training stecken bereits in der aktiven Energie von Apple Health und werden nicht doppelt gezählt. Fehlt sie an einem Tag, rechne ich diesen Tag aus Schritten und Training. Dein Zielgewicht bestimmt nur Richtung und Dauer.</span></div>`}
function goalResHtml(R){
  if(R.missing)return `<div class="panel"><b>Noch nicht berechenbar</b><span class="small">${R.missing}</span><button class="btn sm" data-a="push" data-v="profile">Zum Profil</button></div>`;
  const lv={ok:['Realistisch','Dein Ziel passt so.'],warn:['Machbar, aber ehrgeizig','Lies die Hinweise unten.'],bad:['So nicht realisierbar','Pass Tempo oder Ziel an.']}[R.level];
  const dl=R.delta,dtx=R.type==='keep'&&!dl?'Ausgeglichen':`${dl<0?'Defizit':'Überschuss'} ${fmtInt(Math.abs(dl))} kcal`;
  return `${energyBreakdown(R)}<div class="panel gres g-${R.level}"><div class="rowflex" style="align-items:center"><span><b class="gtitle">${lv[0]}</b><br><span class="muted small">${lv[1]}</span></span><span class="gbadge">${R.level==='ok'?'✓':R.level==='warn'?'!':'×'}</span></div>
      <div class="gbig"><span class="tiny muted">Täglich essen</span><b class="num">${fmtInt(R.intake)} kcal</b><span class="small muted">Verbrauch ≈ ${fmtInt(R.tdee)} kcal · ${dtx}</span></div>
      ${(()=>{const AM=macroCalc({kcal:R.intake});if(AM.missing)return "";return `<div class="kpis"><div class="kpi"><b>${fmtInt(AM.prot)} g</b><span>Eiweiß (${fmt1(AM.prot/AM.kg)} g/kg)</span></div><div class="kpi"><b>${fmtInt(AM.carbs)} g</b><span>Kohlenhydrate (${fmt1(AM.carbs/AM.cBase)} g/kg)</span></div><div class="kpi"><b>${fmtInt(AM.fat)} g</b><span>Fett</span></div></div><span class="muted tiny">Alles automatisch aus Gewicht und Ziel: Eiweiß und Kohlenhydrate in g/kg, Fett bekommt den Rest (mind. ${fmtInt(AM.fatFloor)} g), Ballaststoffe ${fmtInt(AM.fiber)} g.</span>`})()}
      ${R.weeks!=null?`<div class="fc"><span class="tiny muted">Zielgewicht ${fmt1(R.tw)} kg erreicht in</span><b>ca. ${R.weeks<1.5?Math.max(1,Math.round(R.weeks*7))+' Tagen':Math.round(R.weeks)+' Wochen'} · ${R.date.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}</b><span class="tiny muted">bei ${R.pace.toLocaleString('de-DE')} kg pro Woche (${fmt1(R.pct)} % deines Gewichts)</span></div>`:''}
      ${R.issues.length?`<div class="isslist">${R.issues.map(([sv,t,x])=>`<div class="iss iss-${sv==='bad'?'bad':sv==='warn'?'warn':'tip'}"><i class="isd"></i><span class="grow"><b>${esc(t)}</b><span class="small">${esc(x)}</span></span></div>`).join('')}</div>`:''}
      ${Object.keys(S.settings.macroOver||{}).some(k=>k!=='protMode'&&S.settings.macroOver[k])?'<span class="small st-pending">Du hast eigene Ernährungsvorgaben. Beim Übernehmen werden alle Werte (Kalorien, Eiweiß, Kohlenhydrate, Fett, Ballaststoffe) wieder automatisch aus deinem Ziel berechnet.</span>':''}
      <button class="btn ${R.level==='bad'?'':'primary'}" data-a="goalApply" ${R.level==='bad'?'disabled':''}>Als Ernährungsziele übernehmen</button>
      ${R.level==='bad'?'<span class="muted tiny">Übernehmen geht erst, wenn das Ziel realisierbar ist.</span>':''}</div>`}
function goalStepsHtml(R){if(R.missing)return '';const g=R.g,cur=R.cur;
  return `<div class="panel"><span class="small"><b>Gesundes Minimum:</b> ${R.health===7000?'6.000–8.000':'8.000–10.000'} Schritte pro Tag. Bis dahin sinkt das Sterberisiko in großen Studien deutlich, darüber kaum noch (Paluch et al., Lancet 2022).</span>
    ${R.type==='lose'?`<div class="field"><span>Wie viel vom Defizit über Schritte holen?</span><div class="seg">${[0,25,50].map(v=>`<button class="${g.stepShare===v?'on':''}" data-a="goalSet" data-f="stepShare" data-v="${v}">${v?v+' %':'Nur Gesundheit'}</button>`).join('')}</div></div>`:''}
    <div class="kpis"><div class="kpi">${(()=>{const a=avgOf(Array.from({length:14},(_,i)=>ymd(addDays(new Date(),-1-i))),d=>d.steps||0);return `<b>${a?fmtInt(a.v):'–'}</b>`})()}<span>Ø bisher (14 Tage)</span></div><div class="kpi"><b>${fmtInt(R.stepTarget)}</b><span>Ziel pro Tag</span></div><div class="kpi"><b>${fmtInt(R.stepTarget*7)}</b><span>pro Woche</span></div></div>
    ${R.type==='lose'&&g.stepShare>0?`<span class="small">${fmtInt(g.stepShare)} % deines Defizits = ${fmtInt(Math.abs(R.delta)*g.stepShare/100)} kcal ≈ ${fmtInt(R.stepExtra)} Schritte mehr pro Tag (ca. ${fmt1(R.kps*1000)} kcal je 1.000 Schritte bei ${fmt1(R.kg)} kg). ${R.stepBonus>0?`Dafür darfst du ${fmtInt(R.stepBonus)} kcal mehr essen, das ist oben schon eingerechnet.`:''}</span>`:''}
    <button class="btn" data-a="goalSteps">Schrittziele übernehmen</button><span class="muted tiny">Setzt Tagesziel und Wochendurchschnitt auf ${fmtInt(R.stepTarget)} Schritte.</span></div>`}
Object.assign(VIEWS,{goals(){
  const g=G(),w=latestWeight(),P=S.profile,R=goalCalc(),type=R.type||g.type;
  const paces=R.L?[[r05k(R.recPace*0.6)||0.05,'Langsam'],[R.recPace,'Empfohlen'],[R.maxPace,'Schnell']]:[];
  const html=`<div class="panel"><div class="grid2"><div class="kpi"><b>${w?fmt1(w.v)+' kg':'–'}</b><span>aktuell${w?' · '+fmtDay(w.k):''}</span></div>
      <label class="field" for="gTW">Zielgewicht (kg)<input id="gTW" type="text" inputmode="decimal" value="${fmtRaw(P.targetWeight)}" placeholder="z. B. 78" data-in="goalTW"></label></div>
    <label class="field" for="gDelta">oder: so viel ${type==='gain'?'zunehmen':'abnehmen'} (kg)<input id="gDelta" type="text" inputmode="decimal" value="${w&&P.targetWeight?fmtRaw(Math.round(Math.abs(P.targetWeight-w.v)*10)/10):''}" placeholder="z. B. 10" data-in="goalDelta"></label>
    <div class="field"><span>Ziel</span><div class="seg">${GOAL_TYPES.map(([k,t])=>`<button class="${type===k?'on':''}" data-a="goalSet" data-f="type" data-v="${k}">${t}</button>`).join('')}</div>${!g.type&&R.type?'<span class="muted tiny">Automatisch aus Zielgewicht abgeleitet.</span>':''}</div>
    <div class="field"><span>Priorität</span><div class="seg">${PRIOS.map(([k,t])=>`<button class="${g.prio===k?'on':''}" data-a="goalSet" data-f="prio" data-v="${k}">${t}</button>`).join('')}</div>
      <span class="muted tiny">${g.prio==='muscle'?'Muskeln erhalten und aufbauen ist wichtiger als Tempo. Kleineres Defizit bzw. Überschuss, mehr Protein.':g.prio==='fat'?(type==='gain'?'Möglichst wenig Fett zulegen: kleiner Überschuss, langsame Zunahme.':'Fett verlieren ist wichtiger. Etwas größeres Defizit, Muskeln werden mit Protein und Training geschützt.'):'Ausgewogen zwischen Tempo und Muskelerhalt.'}</span></div>
    ${type!=='keep'&&P.targetWeight?`<div class="field"><span>Bis wann? <span class="muted small">(optional)</span></span><div class="minmax" style="grid-template-columns:1fr auto"><input id="gBy" type="date" min="${ymd(addDays(new Date(),7))}" value="${g.byDate||''}" data-in="goalBy" aria-label="Zieldatum">${g.byDate?'<button class="btn sm" data-a="goalByClear">Ohne Datum</button>':''}</div><span class="muted tiny">${g.byDate?'Das Tempo ergibt sich aus dem Datum. Ist es ungesund, wird der Plan nicht angeboten.':'Leer lassen, dann wählst du das Tempo und das Zieldatum wird berechnet.'}</span></div>`:''}
    ${type!=='keep'&&R.L&&!(g.byDate&&P.targetWeight)?`<div class="field"><span>Tempo pro Woche</span><div class="chips">${paces.map(([v,t])=>`<button class="${Math.abs((g.pace??R.recPace)-v)<0.001?'on':''}" data-a="goalSet" data-f="pace" data-v="${v}">${t} · ${v.toLocaleString('de-DE')} kg</button>`).join('')}</div>
      <div class="minmax" style="grid-template-columns:1fr auto"><input id="gPace" type="text" inputmode="decimal" placeholder="eigenes Tempo, z. B. 0,6" value="${g.pace!=null&&!paces.some(([v])=>Math.abs(v-g.pace)<0.001)?fmtRaw(g.pace):''}" data-in="goalPace" aria-label="Eigenes Tempo in kg pro Woche"><span class="muted small">kg/Woche</span></div></div>`:''}</div>
    ${activePlan()?`<h2>Laufender Plan</h2>${planCard(true)}<h2>Neu planen</h2>`:''}<div id="goalres">${goalResHtml(R)}</div>
    <h2>Schritte</h2><div id="goalsteps">${goalStepsHtml(R)}</div>
    ${fold('gSrc','So wird gerechnet','Grundlagen und Quellen',`<ul class="steps-guide small" style="padding-left:18px;margin:0">
      <li><b>Verbrauch:</b> Ø Ruheenergie (Apple Health, sonst Grundumsatz nach Mifflin-St Jeor) + Ø aktive Energie der letzten 14 Tage + Verdauung (ca. 10 % der Zufuhr). Die aktive Energie enthält Schritte und Training; fehlt sie an einem Tag, schätze ich sie aus Schritten (≈ 0,5 kcal je kg und 1.000 Schritte), gebuchtem Krafttraining (≈ 3 kcal je kg pro Einheit) und Alltagsbewegung. Uhren überschätzen die aktive Energie, deshalb wird sie gewertet und, sobald möglich, mit der Waage abgeglichen.</li>
      <li><b>Abnehmen:</b> 0,5–1 % des Körpergewichts pro Woche, um Muskeln zu erhalten (Helms et al. 2014). Mit „Muskeln zuerst“ höchstens ca. 0,5 %.</li>
      <li><b>Zunehmen:</b> ca. 0,25–0,5 % pro Woche bei 10–20 % Überschuss (Iraki et al. 2019). Mit „Fettabbau zuerst“ langsamer.</li>
      <li><b>Energie:</b> 1 kg Körpergewicht ≈ 7.700 kcal. Untergrenze: Grundumsatz bzw. 1.500 kcal (Männer) / 1.200 kcal (Frauen).</li>
      <li><b>Protein:</b> bezogen auf dein aktuelles Gewicht. 1,8–2,4 g pro kg, im Defizit am höchsten (ISSN, Helms et al.). Bei BMI ab 30 höchstens 1,6 g pro kg aktuellem Gewicht.</li>
      <li><b>Fett:</b> ca. 25 % der Kalorien, mind. 0,8 g/kg. Rest Kohlenhydrate.</li>
      <li><b>Schritte:</b> ca. 0,5 kcal je kg Körpergewicht und 1.000 Schritte. Gesundheits-Minimum nach Paluch et al. 2022.</li></ul>
      <span class="muted tiny">Alles Richtwerte. Prüf nach 2–3 Wochen am Gewichtstrend, ob es passt, und justiere nach.</span>`)}`;
  return{title:'Ziele & Planung',html}}});
function refreshGoal(){const R=goalCalc(),a=$('#goalres'),b=$('#goalsteps');if(a)a.innerHTML=goalResHtml(R);if(b)b.innerHTML=goalStepsHtml(R)}
Object.assign(A,{
  goalByClear(){const g=S.goal=Object.assign(G(),S.goal||{});g.byDate=null;save();render()},
  goalSet(el){const f=el.dataset.f,v=el.dataset.v,g=S.goal=Object.assign(G(),S.goal||{});
    if(f==='pace')g.pace=Number(v);else if(f==='stepShare')g.stepShare=Number(v);else{g[f]=v;if(f==='type'||f==='prio')g.pace=null}
    save();render()},
  goalApply(){const R=goalCalc();if(R.missing||R.level==='bad')return;
    S.settings.nutrition=S.settings.nutrition||{};
    S.profile.pace=R.pace||S.profile.pace;const tr=weightTrend(60),sw=tr.length?tr[tr.length-1].ema:R.kg;
    {const old=G().plan;S.goal=Object.assign(G(),S.goal||{},{plan:newPlan({pace:R.pace,type:R.type,prio:R.g.prio,targetW:R.tw,intake:R.intake,byDate:R.byW!=null?R.g.byDate:null},old,R.byW!=null?`Neues Ziel: ${fmt1(R.tw)} kg bis ${fmtDay(R.g.byDate)}`:'Neues Ziel übernommen')})};delete S.goal.corr;
    if(R.tw)S.profile.goalStart={date:todayKey(),weight:Math.round(sw*10)/10};
    S.settings.macroOver={};moDraft=null;const M=applyMacros();save();render();
    toast(M&&!M.missing?`Übernommen: ${fmtInt(M.kcal)} kcal · ${fmtInt(M.prot)} g Eiweiß · ${fmtInt(M.carbs)} g KH · ${fmtInt(M.fat)} g Fett`:`Übernommen: ${fmtInt(R.intake)} kcal`)},
  goalSteps(){const R=goalCalc();if(R.missing)return;S.settings.stepGoal=R.stepTarget;S.settings.stepWeekAvg=R.stepTarget;upsertDay(todayKey(),{});save();render();toast(`Schrittziel: ${fmtInt(R.stepTarget)} pro Tag`)}
});
Object.assign(INPUTS,{
  goalTW(el){const n=parseNum(el.value),p=S.profile,nv=n&&n>20?Math.round(n*10)/10:null;if(nv!==p.targetWeight){p.targetWeight=nv;const w=latestWeight();p.goalStart=nv&&w?{date:todayKey(),weight:w.v}:null}save();refreshGoal();const w=latestWeight(),d=$('#gDelta');if(d&&w)d.value=nv?fmtRaw(Math.round(Math.abs(nv-w.v)*10)/10):''},
  goalDelta(el){const n=parseNum(el.value),w=latestWeight(),p=S.profile;if(!w)return;const g=G(),t=g.type||(p.targetWeight&&p.targetWeight>w.v?'gain':'lose');
    const nv=n&&n>0?Math.round((t==='gain'?w.v+n:w.v-n)*10)/10:null;p.targetWeight=nv;p.goalStart=nv?{date:todayKey(),weight:w.v}:null;save();refreshGoal();const i=$('#gTW');if(i)i.value=nv?fmtRaw(nv):''},
  goalBy(el){const g=S.goal=Object.assign(G(),S.goal||{});g.byDate=el.value||null;save();render()},
  goalPace(el){const n=parseNum(el.value);const g=S.goal=Object.assign(G(),S.goal||{});g.pace=n&&n>0&&n<5?n:null;save();refreshGoal()}
});

Object.assign(VIEWS,{
nutrGoals(){const tg=effNutrition(),o=S.settings.macroOver||{},M=macroCalc(),R=goalCalc();
  if(M.missing)return{title:'Ernährung',html:`<div class="panel"><b>Noch kein Plan</b><span class="small">Leg unter Ziele & Planung dein Ziel fest. Kalorien und Makros werden daraus automatisch berechnet.</span><button class="btn primary" data-a="push" data-v="goals">Ziel festlegen ›</button></div>${bmrLine()}`};
  const fld=(f,t,u,ph)=>`<label class="field" for="mo-${f}">${t}<span class="minmax" style="grid-template-columns:1fr auto"><input id="mo-${f}" type="text" inputmode="decimal" placeholder="${ph}" value="${fmtRaw(o[f])}" data-in="mo" data-f="${f}"><span class="muted small">${u}</span></span></label>`;
  const html=`<div class="panel"><div class="rowflex"><b>Deine Tagesziele</b><span class="chip ${M.custom?'st-pending':'st-met'}">${M.custom?'eigene Vorgaben':'automatisch'}</span></div>
      <div id="mores">${macroRes(M)}</div>
      ${protCtl(M,o)}
      ${carbCtl(M,o)}
      <span class="muted tiny">${G().corr?'Aufholphase aktiv · ':''}Kalorien aus deinem Plan${R&&!R.missing?` (${GOAL_TYPES.find(x=>x[0]===R.type)[1]}, ${fmt1((G().plan&&G().plan.pace)||R.pace||0)} kg/Woche)`:''}. Feste Rechnung aus Schrittziel und Trainings pro Woche. Bei jeder Wiegung neu berechnet: Mit sinkendem Gewicht sinken Grundumsatz, Kalorien und Protein automatisch mit. Apple Health verändert das Ziel nicht.</span>
      <button class="btn sm" data-a="push" data-v="goals">Ziel & Tempo ändern ›</button></div>
    ${bmrLine()}<button class="link small" data-a="push" data-v="energyCheck" style="align-self:flex-start">Energie-Check: wie zuverlässig sind die Health-Werte? ›</button>
    ${fold('moFold','Eigene Vorgaben',M.custom?'aktiv':'optional, z. B. mehr Protein oder weniger Fett',`<span class="small">Leere Felder rechnet FitDash automatisch. Was übrig bleibt, wird auf Kohlenhydrate und Fett verteilt. Nicht machbare Kombinationen werden erkannt.</span>
      <div class="seg segsm">${[['g','Protein in g/Tag'],['gkg','Protein in g/kg']].map(([k,x])=>`<button class="${(o.protMode||'g')===k?'on':''}" data-a="moMode" data-v="${k}">${x}</button>`).join('')}</div>
      ${fld('prot','Protein',(o.protMode||'g')==='gkg'?'g/kg':'g',(o.protMode||'g')==='gkg'?'auto '+fmt1(M.prot/M.refW):'auto '+M.prot)}
      ${fld('fatMax','Fett höchstens','g','auto '+M.fat)}
      ${fld('fiber','Ballaststoffe mindestens','g','30')}
      ${fld('kcal','Kalorien abweichend vom Plan','kcal','Plan: '+fmtInt(M.planK))}
      <div class="btnrow"><button class="btn primary" data-a="moApply">Übernehmen</button><button class="btn" data-a="moReset">Auf automatisch</button></div>`,{open:M.custom})}
    ${fold('nuManual','Werte direkt bearbeiten','Für Sonderfälle, wird beim nächsten Plan-Update überschrieben',`${NUTR.map(([k,t,u])=>`<div><div style="font-weight:600;margin-bottom:4px">${t} <span class="muted">(${u})</span></div>
      <div class="minmax"><input aria-label="${t} Minimum" id="min-${k}" type="text" inputmode="decimal" placeholder="Min" value="${fmtRaw(tg[k]?.min)}" data-in="target" data-k="${k}" data-m="min">
      <span class="muted">–</span><input aria-label="${t} Maximum" id="max-${k}" type="text" inputmode="decimal" placeholder="Max" value="${fmtRaw(tg[k]?.max)}" data-in="target" data-k="${k}" data-m="max"></div></div>`).join('')}`)}`;
  return{title:'Ernährung',html}},
stepGoals(){const g=S.settings.stepGoal,wt=S.settings.stepWeekAvg;
  const html=`<button class="btn primary wide" data-a="push" data-v="goals">Vorschlag berechnen lassen ›</button>
    <div class="panel"><label class="field" for="stepGoal">Tagesziel (Schritte pro Tag)<input id="stepGoal" type="text" inputmode="numeric" value="${g}" data-in="stepGoal"></label>
    <label class="field" for="stepWeekAvg">Wochendurchschnitt (Ø Schritte pro Tag, leer = aus)<input id="stepWeekAvg" type="text" inputmode="numeric" value="${wt||''}" data-in="stepWeekAvg"></label>
    <span class="muted small">Tagesziel erreicht: Kachel wird grün. Der Wochendurchschnitt zählt zusätzlich in die Wochenbewertung und erscheint im Kalender.</span></div>`;
  return{title:'Schrittziele',html}},
workoutGoals(){const t=S.settings.weekly,sp=activeSplit(),m=S.settings.weeklyMode||'count';
  const html=`<div class="panel"><b>Wochenziel</b><div class="seg">${[['split','Split pro Woche'],['count','Feste Anzahl']].map(([k,x])=>`<button class="${m===k?'on':''}" data-a="woMode" data-v="${k}">${x}</button>`).join('')}</div>
    ${m==='split'?(splits().length?`<span class="small">Welcher Split soll jede Woche komplett sein?</span><div class="chips">${splits().map(x=>`<button class="${sp&&sp.id===x.id?'on':''}" data-a="splitAct" data-id="${x.id}">${esc(x.name)} · ${x.ids.length}</button>`).join('')}</div>
      <span class="muted small">${sp?`Ziel: alle ${sp.ids.length} Einheiten von „${esc(sp.name)}“ (${splitTpls(sp).map(x=>esc(x.name)).join(', ')}) einmal pro Woche. Jede Einheit zählt einmal.`:''}</span>`:'<span class="small muted">Noch kein Split angelegt.</span>')
    :`<div class="rowflex" style="align-items:center"><span>Einheiten pro Woche</span><div class="stepper"><button data-a="weekly" data-d="-1" aria-label="weniger">−</button><b>${t}</b><button data-a="weekly" data-d="1" aria-label="mehr">+</button></div></div><span class="muted small">Jede gebuchte Einheit zählt, egal welche.</span>`}</div>
    <div class="list"><button class="rowbtn" data-a="push" data-v="workout"><span class="grow">Splits und Einheiten</span><span class="muted">›</span></button></div>`;
  return{title:'Trainingsziel',html}},
goalHub(){const R=goalCalc(),row=(v,t,sub)=>`<button class="rowbtn" data-a="push" data-v="${v}"><span class="grow"><b>${t}</b><br><span class="muted small">${sub}</span></span><span class="muted">›</span></button>`,tg=effNutrition();
  const html=`<div class="list">${row('goals','Ziele & Planung',R.missing?'Ziel, Priorität, Tempo, Kalorien':`${GOAL_TYPES.find(x=>x[0]===R.type)[1]} · ${PRIOS.find(x=>x[0]===R.g.prio)[1]} · ${fmtInt(R.intake)} kcal`)}</div>
    <div class="list">${row('nutrGoals','Ernährung',(()=>{const M=macroCalc();return M.missing?'Automatisch, sobald ein Ziel steht':`${fmtInt(M.kcal)} kcal · ${fmtInt(M.prot)} g Protein · ${M.custom?'eigene Vorgaben':'automatisch'}`})())}
      ${row('stepGoals','Schritte',`${fmtInt(S.settings.stepGoal)} pro Tag${S.settings.stepWeekAvg?' · Wochen-Ø '+fmtInt(S.settings.stepWeekAvg):''}`)}
      ${row('workoutGoals','Krafttraining',splitMode()?`Split „${esc(activeSplit().name)}“ einmal pro Woche`:`${S.settings.weekly} Einheiten pro Woche`)}
      ${row('body','Körpermaße',Object.keys(S.settings.measureGoals||{}).length?Object.keys(S.settings.measureGoals).length+' Ziele':'Ziele optional')}
      ${row('waterGoal','Trinken',`${fmt1(waterGoal(todayKey())/1000)} l heute`)}
      ${row('supps','Supplements',S.supps.length?S.supps.length+' im Plan':'Plan erstellen')}</div>`;
  return{title:'Ziele',html}}
});

/* ==========================================================================
   Plan-Abgleich: Soll-Gewicht vs. Trend, Tempo, Umfänge, echter Verbrauch, Neujustierung
   ========================================================================== */
/* Plan-Anker: Ein Plan startet erst mit der ersten Wiegung ab dem Tag, an dem er angelegt wurde.
   Das Startgewicht wird dann eingefroren (spätere Änderungen an alten Wiegungen ändern es nicht).
   Schutz gegen Schönrechnen: Startgewicht = niedrigster Wert aus erster Wiegung und Wiegungen der 3 Tage davor.
   Neustarts werden protokolliert, der ursprüngliche Planbeginn bleibt sichtbar. */
const weighIns=()=>Object.keys(S.body).filter(k=>S.body[k]&&S.body[k].weight>0).sort();
function newPlan(o,old,why){const tk=todayKey();return{v:2,created:tk,start:null,startW:null,byDate:o.byDate||null,pace:o.pace,type:o.type,prio:o.prio,targetW:o.targetW,intake:o.intake,
  origin:old&&old.origin?old.origin:{date:tk},log:[...(old&&old.log||[]).slice(-19),{d:tk,t:why||'Plan erstellt'}]}}
function anchorPlan(p){if(p.start)return p;const ks=weighIns().filter(k=>k>=p.created);if(!ks.length)return p;const k=ks[0];
  const pre=weighIns().filter(x=>x<k&&x>=ymd(addDays(parseYmd(k),-3))).map(x=>S.body[x].weight);const w=Math.min(S.body[k].weight,...pre);
  p.start=k;p.startW=Math.round(w*10)/10;if(!p.origin.w)p.origin.w=p.startW;if(!p.origin.start)p.origin.start=k;
  if(p.targetW&&p.type!=='keep'){const t=p.targetW<p.startW?'lose':p.targetW>p.startW?'gain':'keep';p.type=t}
  p.log.push({d:k,t:`Start mit Wiegung ${fmt1(p.startW)} kg`});save();return p}
function migratePlan(){const g=G(),P=S.profile||{},tk=todayKey();let p=g.plan;
  if(p&&!p.v){const ks=weighIns().filter(k=>k>=p.start&&k<=ymd(addDays(parseYmd(p.start),14)));
    const np=newPlan(p,null,'Plan übernommen');np.created=ks.length?p.start:tk;np.origin={date:np.created};S.goal=Object.assign(g,S.goal||{},{plan:np});save()}
  else if(!p&&P.targetWeight&&P.goalStart&&P.goalStart.weight&&Math.abs(P.targetWeight-P.goalStart.weight)>=0.5){
    const lw=latestWeight(),type=P.targetWeight<(lw?lw.v:P.goalStart.weight)?'lose':'gain',np=newPlan({pace:P.pace||0.5,type,prio:g.prio,targetW:P.targetWeight},null,'Plan aus Zielgewicht');
    const fresh=P.goalStart.date&&(parseYmd(tk)-parseYmd(P.goalStart.date))/864e5<=14;np.created=fresh?P.goalStart.date:tk;np.origin={date:np.created};S.goal=Object.assign(g,S.goal||{},{plan:np});save()}}
function activePlan(){migratePlan();const g=G();if(!g.plan)return null;return anchorPlan(g.plan)}
// Trend nur ab Planstart, mit dem Startgewicht als Ausgangswert (alte Daten ziehen nicht)
function planTrend(p){let ema=p.startW;return weighIns().filter(k=>k>p.start).map(k=>{const r=S.body[k].weight;ema=ema+0.15*(r-ema);return{k,raw:r,ema}}).reduce((a,x)=>(a.push(x),a),[{k:p.start,raw:S.body[p.start]?S.body[p.start].weight:p.startW,ema:p.startW}])}
const planDir=p=>p.type==='lose'?-1:p.type==='gain'?1:0;
function planExpected(p,k){const d=planDir(p),wk=Math.max(0,(parseYmd(k)-parseYmd(p.start))/864e5/7);let w=p.startW+d*p.pace*wk;
  if(p.targetW&&d)w=d<0?Math.max(w,p.targetW):Math.min(w,p.targetW);return w}
function planEnd(p){const d=planDir(p);if(!d||!p.targetW||!p.pace)return null;return addDays(parseYmd(p.start),Math.round(Math.abs(p.targetW-p.startW)/p.pace*7))}
function rateRecent(days=21,minK){let from=ymd(addDays(new Date(),-days));if(minK&&minK>from)from=minK;const pts=Object.keys(S.body).filter(k=>k>=from&&S.body[k].weight).sort().map(k=>({x:(parseYmd(k)-parseYmd(from))/864e5,y:S.body[k].weight}));
  if(pts.length<3||pts[pts.length-1].x-pts[0].x<10)return null;const n=pts.length,mx=pts.reduce((a,p)=>a+p.x,0)/n,my=pts.reduce((a,p)=>a+p.y,0)/n;
  const den=pts.reduce((a,p)=>a+(p.x-mx)**2,0);return den?pts.reduce((a,p)=>a+(p.x-mx)*(p.y-my),0)/den*7:null}
function mAt(name,k){const e=mEntries(name);if(!e.length)return null;const b=e.filter(x=>x.k<=k);return (b.length?b[b.length-1]:e[0])}
function measureDelta(name,from){const e=mEntries(name);if(e.length<2)return null;const a=mAt(name,from),b=e[e.length-1];if(!a||a.k===b.k)return null;return{d:b.v-a.v,from:a,to:b}}
function realTdeeRaw(days=21){return realTdee(days)}
function realTdee(days=21){const rate=rateRecent(days);if(rate==null)return null;const ks=Array.from({length:days},(_,i)=>ymd(addDays(new Date(),-1-i))).filter(k=>hasNutr(S.days[k])&&(S.days[k].kcal||0)>800);
  if(ks.length<10)return null;const avg=ks.reduce((a,k)=>a+S.days[k].kcal,0)/ks.length;return{tdee:Math.round(avg-rate*KCAL_PER_KG/7),avgIntake:Math.round(avg),days:ks.length,rate}}
function planStatus(){const p=activePlan();if(!p)return null;const tk=todayKey();if(!p.start)return{p,pending:true,msgs:[]};
  const tr=planTrend(p),lastW=weighIns().pop(),gap=lastW?(parseYmd(tk)-parseYmd(lastW))/864e5:99;
  if(gap>21)return{p,paused:true,lastW,msgs:[]};
  const cur=tr[tr.length-1].ema,exp=planExpected(p,tk),d=planDir(p),diff=cur-exp,tol=Math.max(0.6,0.006*cur),weeks=(parseYmd(tk)-parseYmd(p.start))/864e5/7;
  const L=rateLimits(p.type,p.prio||G().prio)||{rec:0,max:0.5,hard:1},rate=rateRecent(21,p.start),pct=rate!=null?rate/cur*100:null;
  const st={p,cur,exp,diff,tol,weeks,rate,pct,L,d,msgs:[],level:'on',rec:'none',real:realTdee()};
  const behindKg=d<0?diff:d>0?-diff:Math.abs(diff);   // > 0 = hinter dem Plan
  if(d===0){st.level=Math.abs(diff)>tol*1.5?(diff>0?'behind':'ahead'):'on'}
  else if(behindKg>tol)st.level='behind';else if(behindKg<-tol)st.level='ahead';
  st.warm=weeks<1;if(st.warm&&(st.level==='behind'||st.level==='ahead'))st.level='warm';
  // Tempo-Prüfung (nur mit genug Wiegungen)
  if(pct!=null&&d<0&&pct<-1.5&&weeks>=1.5){st.level='danger';st.msgs.push(['bad','Gesundheitsrisiko: du nimmst zu schnell ab',`In den letzten 3 Wochen ${fmt1(Math.abs(rate))} kg pro Woche (${fmt1(Math.abs(pct))} % deines Gewichts). Über 1,5 % pro Woche drohen Muskelabbau, Nährstoffmangel, Kreislaufprobleme und ein erhöhtes Gallensteinrisiko. Erhöhe deine Kalorien. Bei Schwindel, Herzrasen, starker Müdigkeit oder Haarausfall: bitte ärztlich abklären lassen. Ausnahme: Du nimmst ärztlich begleitet ab.`])}
  else if(pct!=null&&d<0&&Math.abs(pct)>L.max&&rate<0){st.level=st.level==='behind'?'behind':'fast';st.msgs.push(['warn','Schneller als für deine Priorität sinnvoll',`${fmt1(Math.abs(rate))} kg pro Woche (${fmt1(Math.abs(pct))} %). Für „${PRIOS.find(x=>x[0]===(p.prio||G().prio))[1]}“ höchstens ca. ${fmt1(L.max)} %. Mehr Tempo kostet Muskulatur.`])}
  if(pct!=null&&d>0&&pct>L.max){st.level='fast';st.msgs.push(['warn','Du nimmst schneller zu als geplant',`${fmt1(rate)} kg pro Woche (${fmt1(pct)} %). Über ca. ${fmt1(L.max)} % pro Woche landet der Überschuss vor allem als Fett.`])}
  if(pct!=null&&d<0&&rate>0.15&&st.level==='behind')st.msgs.push(['warn','Gewicht steigt statt zu sinken',`Trend +${fmt1(rate)} kg pro Woche. Prüf, ob die Kalorienangaben vollständig sind (Öle, Getränke, Snacks).`]);
  // Umfänge
  const wn=['Bauch','Taille'].find(m=>S.settings.measures.includes(m)&&mEntries(m).length>1),dW=wn?measureDelta(wn,p.start):null,dA=measureDelta('Oberarm',p.start),dC=measureDelta('Brust',p.start);
  const dKg=cur-p.startW;
  st.m={wn,dW,dA,dC,dKg};
  if(d<0&&st.level==='behind'&&dW&&dW.d<=-1){const mild=behindKg<=2*tol;if(mild)st.rec='observe';st.msgs.push(['tip',`Waage hinterher, aber ${wn} −${fmt1(Math.abs(dW.d))} cm`,mild?'Der Umfang sinkt, also geht Fett runter. Wahrscheinlich gleichen Muskelaufbau oder Wasser auf der Waage etwas aus. Beobachte erst 1–2 Wochen, bevor du Kalorien kürzt.':'Der Umfang sinkt, das ist gut. Der Rückstand auf der Waage ist trotzdem deutlich, eine moderate Neujustierung ist sinnvoll.'])}
  if(d>0&&dW&&dKg>0.5){const r=dW.d/dKg;if(r>1)st.msgs.push(['warn',`${wn} wächst stark mit`,`+${fmt1(dW.d)} cm bei +${fmt1(dKg)} kg. Mehr als ca. 1 cm pro kg spricht für viel Fett. Überschuss etwas verkleinern.`]);else if(r<=0.5)st.msgs.push(['good','Zunahme sieht nach Muskeln aus',`${wn} nur ${dW.d>=0?'+':''}${fmt1(dW.d)} cm bei +${fmt1(dKg)} kg.`])}
  if(dA&&dA.d>=0.5)st.msgs.push(['good',`Oberarm +${fmt1(dA.d)} cm seit Planstart`,d<0?'Trotz Defizit wächst der Arm: Muskeln bleiben erhalten oder wachsen.':'Spricht für Muskelzuwachs.']);
  if(d<0&&dA&&dA.d<=-1&&dW&&dW.d>-1)st.msgs.push(['warn','Arm schrumpft, Bauch kaum','Hinweis auf Muskelverlust. Protein hoch halten, Defizit eher verkleinern, schwer trainieren.']);
  // Empfehlung
  if(st.level==='danger'||st.level==='fast')st.rec='slowdown';else if(st.level==='behind'&&st.rec!=='observe')st.rec='catchup';else if(st.level==='ahead')st.rec='observe';
  if(st.level==='warm')st.msgs.unshift(['tip','Plan läuft an',`Gestartet am ${fmtDay(p.start)} mit ${fmt1(p.startW)} kg. In der ersten Woche schwanken Wasser und Darminhalt stark, deshalb gibt es bis ${fmtDay(ymd(addDays(parseYmd(p.start),7)))} noch keine Bewertung „vor“ oder „hinter“ dem Plan.`]);
  if(st.level==='ahead')st.msgs.unshift(['tip','Vor dem Plan',`Du liegst ${fmt1(Math.abs(behindKg))} kg vor dem Soll. Erst einmal nichts ändern und beobachten. Wenn das Tempo dauerhaft über deiner Grenze liegt, Kalorien leicht erhöhen.`]);
  if(st.level==='behind'&&st.rec==='catchup')st.msgs.unshift(['warn','Hinter dem Plan',`Du liegst ${fmt1(behindKg)} kg hinter dem Soll. Wasser schwankt um bis zu ±${fmt1(tol)} kg, das ist schon herausgerechnet. Du kannst neu justieren.`]);
  return st}
const PLAN_LV={warm:['Plan läuft an','nodata','·'],on:['Im Plan','met','✓'],ahead:['Vor dem Plan','met','↗'],behind:['Hinter dem Plan','pending','!'],fast:['Zu schnell','pending','!'],danger:['Gesundheitsrisiko','missed','×']};
function planCard(compact,inTrack){const st=planStatus();
  if(!st)return compact?'':`<div class="panel small muted">Noch kein Plan. Unter <button class="link small" data-a="push" data-v="goals">Ziele & Planung</button> ein Ziel übernehmen, dann siehst du hier, ob du im Plan liegst.</div>`;
  if(st.pending)return `<div class="panel plancard pl-warm"><span class="tiny muted">Plan-Abgleich</span><b class="gtitle">Wartet auf deine erste Wiegung</b>
    <span class="small">Dein Plan (${st.p.type==='lose'?'−':st.p.type==='gain'?'+':'±'}${fmt1(st.p.pace||0)} kg/Woche${st.p.targetW?` bis ${fmt1(st.p.targetW)} kg`:''}) beginnt mit der ersten Wiegung ab ${fmtDay(st.p.created)}. Am besten morgens nach dem Toilettengang, vor dem Frühstück.</span>
    <span class="muted tiny">Das Startgewicht wird danach festgeschrieben. Liegt eine Wiegung der 3 Tage davor niedriger, zählt die niedrigere.</span></div>`;
  if(st.paused)return `<div class="panel plancard pl-behind"><span class="tiny muted">Plan-Abgleich</span><b class="gtitle">Plan pausiert</b>
    <span class="small">Seit ${fmtDay(st.lastW)} keine Wiegung mehr. Nach über 3 Wochen Pause ist ein Vergleich mit dem alten Soll nicht mehr fair.</span>
    <button class="btn primary" data-a="planRestart">Ab nächster Wiegung neu starten</button><span class="muted tiny">Der Neustart wird im Verlauf vermerkt.</span></div>`;
  const lv=PLAN_LV[st.level],sg=x=>(x>0?'+':x<0?'−':'±')+fmt1(Math.abs(x));
  return `<div class="panel plancard pl-${st.level}"><div class="rowflex" style="align-items:center;flex-wrap:nowrap"><span class="grow"><span class="tiny muted">Plan-Abgleich · seit ${fmtDay(st.p.start)} (${fmt1(st.p.startW)} kg)</span><br><b class="gtitle">${lv[0]}</b></span><span class="gbadge pb-${lv[1]}">${lv[2]}</span></div>
    <div class="kpis"><div class="kpi"><b>${fmt1(st.exp)}</b><span>Soll heute (kg)</span></div><div class="kpi"><b>${fmt1(st.cur)}</b><span>Trend (kg)</span></div><div class="kpi"><b class="${st.level==='on'||st.level==='ahead'?'pos':st.level==='danger'?'neg':''}">${sg(st.diff)}</b><span>kg Abweichung</span></div></div>
    ${st.rate!=null?`<span class="small">Tempo 3 Wochen: <b>${sg(st.rate)} kg/Woche</b> · Plan: ${st.d?(st.d<0?'−':'+')+fmt1(st.p.pace):'±0'} kg/Woche</span>`:'<span class="muted tiny">Fürs Tempo braucht es mind. 3 Wiegungen über 10 Tage.</span>'}
    ${!compact&&st.m&&(st.m.dW||st.m.dA||st.m.dC)?`<div class="mcard">${[[st.m.wn,st.m.dW,-1],['Brust',st.m.dC,1],['Oberarm',st.m.dA,1]].filter(x=>x[1]).map(([n,x,dir])=>`<span class="mchip">${esc(n)} <span class="num ${x.d*dir>0?'pos':x.d*dir<0?'neg':''}">${sg(x.d)} cm</span></span>`).join('')}<span class="mchip">Gewicht <span class="num">${sg(st.m.dKg)} kg</span></span></div><span class="muted tiny">Veränderung seit Planstart (${fmtDay(st.p.start)})</span>`:''}
    ${(compact?st.msgs.filter(m=>m[0]==='bad'):st.msgs).map(([sv,t,x])=>`<div class="iss iss-${sv==='bad'?'bad':sv==='warn'?'warn':sv==='good'?'good':'tip'}"><i class="isd"></i><span class="grow"><b>${esc(t)}</b><span class="small">${esc(x)}</span></span></div>`).join('')}
    ${G().corr?`<span class="small st-pending">Aufholphase aktiv bis ${fmtDay(G().corr.until)}: ${fmtInt(G().corr.kcal)} kcal, danach automatisch zurück auf ${fmtInt(G().corr.planKcal)} kcal.</span>`:''}
    <div class="btnrow"><button class="btn ${st.rec!=='none'&&st.rec!=='observe'?'primary':''}" data-a="push" data-v="planAdjust">Neu justieren</button>${inTrack?'':'<button class="btn" data-a="push" data-v="planTrack">Verlauf</button>'}</div></div>`}
function planChart(p){const tr=planTrend(p);const end=planEnd(p),today=new Date();
  const last=end&&end>today?(end-today>182*864e5?addDays(today,84):end):addDays(today,14),t0=addDays(parseYmd(p.start),-2),span=Math.max(14,(last-t0)/864e5);
  const exps=[];for(let i=0;i<=span;i+=Math.max(1,Math.round(span/40)))exps.push({k:ymd(addDays(t0,i)),v:planExpected(p,ymd(addDays(t0,i))<p.start?p.start:ymd(addDays(t0,i)))});
  const tol=Math.max(0.6,0.006*p.startW),vals=[...tr.map(x=>x.raw),...tr.map(x=>x.ema),...exps.map(x=>x.v+tol),...exps.map(x=>x.v-tol)];
  if(!vals.length)return '';let mn=Math.min(...vals),mx=Math.max(...vals);const pad=(mx-mn)*0.08||0.5;mn-=pad;mx+=pad;
  const W=340,H=200,pl=36,pr=10,pt=14,pb=22,x=k=>pl+((parseYmd(k)-t0)/864e5)/span*(W-pl-pr),y=v=>pt+(H-pt-pb)*(1-(v-mn)/(mx-mn));
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Soll-Gewicht und Trend">`;
  [mn+pad,(mn+mx)/2,mx-pad].forEach(v=>{s+=`<line class="grid" x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl-4}" y="${y(v)+3}" text-anchor="end">${fmt1(v)}</text>`});
  s+=`<path class="pband" d="${exps.map((e,i)=>`${i?'L':'M'}${x(e.k)},${y(e.v+tol)}`).join('')}${[...exps].reverse().map(e=>`L${x(e.k)},${y(e.v-tol)}`).join('')}Z"/>`;
  s+=`<path class="pline" d="${exps.map((e,i)=>`${i?'L':'M'}${x(e.k)},${y(e.v)}`).join('')}"/>`;
  const tx=x(todayKey());s+=`<line class="ptoday" x1="${tx}" x2="${tx}" y1="${pt}" y2="${H-pb}"/>`;
  tr.forEach(p2=>{s+=`<circle class="rawpt" cx="${x(p2.k)}" cy="${y(p2.raw)}" r="2.2"/>`});
  if(tr.length>1)s+=`<path class="ln" d="${tr.map((p2,i)=>`${i?'L':'M'}${x(p2.k)},${y(p2.ema)}`).join('')}"/>`;
  s+=`<text x="${pl}" y="${H-6}">${fmtDay(ymd(t0))}</text><text x="${W-pr}" y="${H-6}" text-anchor="end">${fmtDay(ymd(last))}</text></svg>`;
  return s+`<div class="legend"><span><i class="lg lg-plan"></i>Soll-Kurve</span><span><i class="lg lg-band"></i>Toleranz ±${fmt1(tol)} kg</span><span><i class="lg lg-trend"></i>Trend</span><span><i class="dot nodata"></i>Wiegung</span></div>`}
function adjustOptions(st){const p=st.p,d=planDir(p),e=energyBase();if(!e)return{missing:true};
  const base=st.real?st.real.tdee:e.tdee,planIntake=Math.round((base+d*p.pace*KCAL_PER_KG/7)/(st.real||!e.tef?1:1-TEF_SHARE)/10)*10,floor=S.profile.sex==='w'?1200:1500,maxPace=st.cur*st.L.max/100;
  const behind=d<0?st.diff:-st.diff,opts=[];
  if(st.level==='behind'&&behind>0)[2,4,6].forEach(n=>{const extra=behind*KCAL_PER_KG/(n*7),intake=Math.round((planIntake+d*extra)/10)*10,tot=p.pace+behind/n;
    const ok=intake>=floor&&tot<=maxPace+0.001;opts.push({id:'c'+n,kind:'catchup',weeks:n,intake,tot,ok,why:ok?'':(intake<floor?`unter ${fmtInt(floor)} kcal`:`Tempo ${fmt1(tot)} kg/Woche über deiner Grenze von ${fmt1(maxPace)} kg`)})});
  const tw=p.targetW,remain=tw?Math.abs(tw-st.cur):null;
  if(d)opts.push({id:'ext',kind:'extend',intake:planIntake,ok:planIntake>=floor,weeks:remain!=null&&p.pace?remain/p.pace:null});
  if(st.rec==='slowdown'){const safePace=Math.min(p.pace,st.cur*st.L.rec/100),intake=Math.round((base+d*safePace*KCAL_PER_KG/7)/10)*10;opts.unshift({id:'slow',kind:'slowdown',intake,pace:safePace,ok:true})}
  return{base,planIntake,real:st.real,floor,opts,behind}}
Object.assign(VIEWS,{
planTrack(){const st=planStatus(),p=activePlan();if(!p)return{title:'Plan-Verlauf',html:planCard(false)};
  const end=planEnd(p),rows=[];if(!st||st.pending||st.paused)return{title:'Plan-Verlauf',html:planCard(false)+planLog(p)};const ptr=planTrend(p);
  const ws0=weekStart(parseYmd(p.start));for(let ws=ws0;ws<=new Date();ws=addDays(ws,7)){const we=ymd(addDays(ws,6)),k=we>todayKey()?todayKey():we,t=ptr.filter(x=>x.k<=k),tv=t.length?t[t.length-1].ema:null,ev=planExpected(p,k<p.start?p.start:k);
    const wn=st.m.wn,mv=wn?mAt(wn,k):null;rows.push({ws,ev,tv,diff:tv!=null?tv-ev:null,m:mv&&mv.k>=ymd(ws)?mv.v:null})}
  const html=`${planCard(false,true)}
    <div class="panel chart"><b>Soll-Kurve und Trend</b>${planChart(p)}</div>
    <div class="panel"><div class="kpis"><div class="kpi"><b>${fmt1(p.startW)}</b><span>Start ${fmtDay(p.start)}</span></div><div class="kpi"><b>${p.targetW?fmt1(p.targetW):'–'}</b><span>Ziel (kg)</span></div><div class="kpi"><b>${end?end.toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'2-digit'}):'–'}</b><span>laut Plan</span></div></div>
      ${st.real?`<span class="small">Dein echter Verbrauch laut Waage und Tagebuch: <b>≈ ${fmtInt(st.real.tdee)} kcal</b> (Ø ${fmtInt(st.real.avgIntake)} kcal gegessen an ${st.real.days} Tagen, Trend ${st.real.rate>0?'+':''}${fmt1(st.real.rate)} kg/Woche).</span>`:'<span class="muted tiny">Mit mind. 10 getrackten Tagen in 3 Wochen berechne ich deinen echten Verbrauch aus Essen und Waage.</span>'}</div>
    <h2>Woche für Woche</h2><div class="panel"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Woche</th><th>Soll</th><th>Trend</th><th>Abw.</th>${st.m.wn?`<th>${esc(st.m.wn)}</th>`:''}</tr></thead><tbody>
      ${rows.reverse().map(r=>`<tr><td>${weekLabel(r.ws)}</td><td>${fmt1(r.ev)}</td><td>${r.tv!=null?fmt1(r.tv):'–'}</td><td class="${r.diff==null?'':Math.abs(r.diff)<=st.tol?'pos':(planDir(p)*r.diff<0?'pos':'neg')}">${r.diff==null?'–':(r.diff>0?'+':'')+fmt1(r.diff)}</td>${st.m.wn?`<td>${r.m!=null?fmt1(r.m):'–'}</td>`:''}</tr>`).join('')}</tbody></table></div>
      <span class="muted tiny">Grün = innerhalb ±${fmt1(st.tol)} kg oder vor dem Plan. Trend = geglättetes Gewicht am Wochenende.</span></div>
    ${planLog(p)}
    <div class="list"><button class="rowbtn" data-a="push" data-v="goals"><span class="grow">Ziel oder Tempo ändern</span><span class="muted">›</span></button></div>`;
  return{title:'Plan-Verlauf',status:st.level==='on'||st.level==='ahead'?'met':st.level==='danger'?'missed':'pending',html}},
planAdjust(){const st=planStatus();if(!st||st.pending||st.paused)return{title:'Neu justieren',html:planCard(false)};
  const O=adjustOptions(st);if(O.missing)return{title:'Neu justieren',html:'<div class="panel muted">Für die Berechnung fehlen Profilangaben.</div>'};
  const d=planDir(st.p),lbl={catchup:o=>`In ${o.weeks} Wochen aufholen`,extend:()=>'Plan ab heute neu starten',slowdown:()=>'Tempo drosseln'};
  const txt=o=>o.kind==='catchup'?`${fmtInt(o.intake)} kcal pro Tag für ${o.weeks} Wochen, danach zurück auf ${fmtInt(O.planIntake)} kcal. Tempo in der Zeit ca. ${fmt1(o.tot)} kg/Woche.`
    :o.kind==='extend'?`Kalorien bleiben bei ${fmtInt(o.intake)} kcal${O.real?' (angepasst an deinen echten Verbrauch)':''}. Neuer Startpunkt ist dein aktuelles Trendgewicht. Der Neustart wird im Verlauf vermerkt${o.weeks!=null?`, Ziel dann in ca. ${Math.round(o.weeks)} Wochen`:''}.`
    :`Kalorien auf ${fmtInt(o.intake)} kcal ${d<0?'erhöhen':'senken'}. Tempo ca. ${fmt1(o.pace)} kg/Woche.`;
  const disc=o=>o.kind==='catchup'&&d<0?'In der Aufholphase ist das Defizit größer. Muskelaufbau fällt in der Zeit etwas schwächer aus, bis du wieder im Plan bist. Protein hoch halten und schwer weitertrainieren.':o.kind==='catchup'&&d>0?'In der Aufholphase ist der Überschuss größer. Etwas mehr Fettzunahme ist in der Zeit normal.':o.kind==='slowdown'&&st.level==='danger'?'Wichtig: Dein aktuelles Tempo ist gesundheitlich riskant. Erhöhe die Kalorien jetzt. Bei Beschwerden bitte ärztlich abklären.':'';
  const html=`${planCard(true)}
    <div class="panel small"><span>Grundlage: ${O.real?`dein echter Verbrauch laut Waage und Tagebuch ≈ <b>${fmtInt(O.base)} kcal</b>`:`geschätzter Verbrauch ≈ <b>${fmtInt(O.base)} kcal</b> (genauer, sobald du ein paar Wochen trackst)`}. Plan-Tempo ${fmt1(st.p.pace)} kg/Woche → <b>${fmtInt(O.planIntake)} kcal</b>.</span></div>
    ${st.rec==='observe'?`<div class="iss iss-tip"><i class="isd"></i><span class="grow"><b>Empfehlung: erst beobachten</b><span class="small">${st.level==='ahead'?'Du liegst vor dem Plan. Ändere vorerst nichts.':'Die Umfänge zeigen Fortschritt, obwohl die Waage hinterherhängt.'} Schau in 1–2 Wochen wieder rein.</span></span></div>`:''}
    ${O.opts.map(o=>`<div class="panel adjopt${o.ok?'':' off'}"><div class="rowflex" style="align-items:center"><b>${lbl[o.kind](o)}</b>${o.ok?'':'<span class="chip st-missed">nicht sinnvoll</span>'}</div>
      <span class="small">${txt(o)}</span>${o.ok?'':`<span class="small st-missed">Geht nicht: ${esc(o.why||'unter dem Minimum')}.</span>`}
      ${disc(o)?`<div class="iss iss-${o.kind==='slowdown'&&st.level==='danger'?'bad':'warn'}"><i class="isd"></i><span class="grow"><span class="small">${disc(o)}</span></span></div>`:''}
      ${o.ok?`<button class="btn ${o===O.opts.find(x=>x.ok)?'primary':''}" data-a="adjApply" data-o="${o.id}">Übernehmen</button>`:''}</div>`).join('')}`;
  return{title:'Neu justieren',html}}
});
function setKcal(type,intake){const g=G();if(g.plan&&!g.corr)g.plan.intake=intake;S.settings.nutrition=S.settings.nutrition||{};S.settings.nutrition.kcal=type==='lose'?{min:null,max:intake}:{min:intake-100,max:intake+100};applyMacros()}
function checkCorrection(){const g=S.goal;if(!g||!g.corr)return;if(todayKey()>g.corr.until){const p=activePlan();setKcal(p?p.type:'lose',g.corr.planKcal);delete g.corr;save();setTimeout(()=>toast('Aufholphase beendet: Kalorienziel wieder auf Plan'),600)}}
function planLog(p){const L=(p.log||[]).slice().reverse(),rs=L.filter(x=>/^Neustart/.test(x.t)).length,o=p.origin||{},cur=latestWeight();
  const tot=o.w&&cur?cur.v-o.w:null,wk=o.start?(parseYmd(todayKey())-parseYmd(o.start))/864e5/7:0;
  return `<h2>Planhistorie</h2><div class="panel">${o.start&&o.start!==p.start?`<span class="small">Ursprünglicher Planbeginn: <b>${fmtDay(o.start)}</b> mit ${fmt1(o.w)} kg${tot!=null?` · seitdem <b>${tot>0?'+':''}${fmt1(tot)} kg</b> in ${Math.max(1,Math.round(wk))} Wochen`:''}</span>`:''}
    ${rs?`<span class="small st-pending">${rs}× neu gestartet. Neustarts setzen das Soll zurück, die Gesamtbilanz oben bleibt ehrlich.</span>`:''}
    <div class="list flat">${L.map(x=>`<div><span class="muted small num" style="min-width:72px">${fmtDay(x.d)}</span><span class="grow small">${esc(x.t)}</span></div>`).join('')}</div></div>`}
function protCtl(M,o){const isK=o.prot&&o.protMode==='gkg',isG=o.prot&&o.protMode!=='gkg',base=o.protBase==='ref'?'ref':'body',refDiff=Math.abs(M.refW-M.kg)>1;
  const cur=isK?o.prot:Math.round((base==='ref'?M.ppkRef:M.ppkBody)*10)/10;
  return `<div class="protctl"><div class="rowflex" style="align-items:center"><b>Protein mindestens</b><span class="chip ${o.prot?'st-pending':'st-met'}">${isK?'eigene Vorgabe':isG?'eigene Vorgabe (g)':'automatisch'}</span></div>
    <span class="small">Aktuell: <b>${fmt1(cur)} g pro kg</b> ${base==='body'?'Körpergewicht':refDiff?`Bezugsgewicht (${fmtInt(M.refW)} kg)`:'Körpergewicht'} = <b>${fmtInt(M.prot)} g</b> am Tag${refDiff&&base==='ref'?` · entspricht ${fmt1(M.ppkBody)} g/kg Körpergewicht`:''}</span>
    <div class="chips">${[1.6,1.8,2,2.2,2.4].map(v=>`<button class="${isK&&Math.abs(o.prot-v)<0.01?'on':''}" data-a="protSet" data-v="${v}">${v.toLocaleString('de-DE')}</button>`).join('')}<button class="${!o.prot?'on':''}" data-a="protSet" data-v="">Auto (${fmt1(M.autoPpk)})</button></div>
    <div class="minmax" style="grid-template-columns:1fr auto auto"><input id="protK" type="text" inputmode="decimal" placeholder="eigener Wert, z. B. 2,1" value="${isK&&![1.6,1.8,2,2.2,2.4].includes(o.prot)?fmtRaw(o.prot):''}" aria-label="Protein in Gramm pro Kilogramm"><span class="muted small">g/kg</span><button class="btn sm" data-a="protSet" data-in="1">OK</button></div>
    ${refDiff?`<div class="seg segsm">${[['body',`Aktuelles Gewicht ${fmt1(M.kg)} kg`],['ref',`Bezugsgewicht ${fmtInt(M.refW)} kg`]].map(([k,t])=>`<button class="${base===k?'on':''}" data-a="protBase" data-v="${k}">${t}</button>`).join('')}</div>
    <span class="muted tiny">Standard ist dein aktuelles Gewicht (letzte Wiegung), neu gerechnet bei jeder Wiegung. Bei BMI ab 30 empfiehlt FitDash dann höchstens 1,6 g/kg, weil Fettgewebe kein Protein braucht. Alternativ: Bezugsgewicht = Gewicht bei BMI 25.</span>`:'<span class="muted tiny">Wird bei jeder Wiegung mit deinem aktuellen Gewicht neu gerechnet.</span>'}</div>`}
function carbCtl(M,o){const own=o.carbs>0,ch=[2,3,4,5,6];
  return `<div class="protctl"><div class="rowflex" style="align-items:center"><b>Kohlenhydrate</b><span class="chip ${own?'st-pending':'st-met'}">${own?'eigene Vorgabe':'automatisch'}</span></div>
    <span class="small">Aktuell: <b>${fmt1(M.carbs/M.cBase)} g pro kg</b> ${Math.abs(M.cBase-M.kg)>1?`Bezugsgewicht (${fmtInt(M.cBase)} kg = Gewicht bei BMI 25, weil Fettgewebe kaum Kohlenhydrate braucht)`:'Körpergewicht'} = <b>${fmtInt(M.carbs)} g</b> am Tag${M.carbCut?` <span class="st-pending">(gewünscht ${fmt1(M.cpk)} g/kg, mehr passt nicht in die Kalorien)</span>`:''}</span>
    <div class="chips">${ch.map(v=>`<button class="${own&&Math.abs(o.carbs-v)<0.01?'on':''}" data-a="carbSet" data-v="${v}">${v}</button>`).join('')}<button class="${!own?'on':''}" data-a="carbSet" data-v="">Auto (${fmt1(M.autoCpk)})</button></div>
    <div class="minmax" style="grid-template-columns:1fr auto auto"><input id="carbK" type="text" inputmode="decimal" placeholder="eigener Wert, z. B. 4,5" value="${own&&!ch.includes(o.carbs)?fmtRaw(o.carbs):''}" aria-label="Kohlenhydrate in Gramm pro Kilogramm"><span class="muted small">g/kg</span><button class="btn sm" data-a="carbSet" data-in="1">OK</button></div>
    <span class="muted tiny">Automatisch aus Ziel und Priorität: Muskelaufbau 4,5–5 g/kg, Halten 3–4,5, im Defizit 2,5–3,5 (Kraftsport-Empfehlung 3–5 g/kg). Neu gerechnet bei jeder Wiegung. Fett bekommt, was übrig bleibt, aber nie weniger als das Minimum.</span></div>`}
function macroRes(M){if(M.missing)return '';
  return `<div class="kpis"><div class="kpi"><b>${fmtInt(M.kcal)}</b><span>kcal</span></div><div class="kpi"><b>${fmtInt(M.prot)} g</b><span>Protein (${fmt1(M.ppk)} g/kg)</span></div></div>
    <div class="kpis"><div class="kpi"><b>${fmtInt(M.carbs)} g</b><span>Kohlenhydrate (${fmt1(M.carbs/(M.cBase||M.kg))} g/kg)</span></div><div class="kpi"><b>${fmtInt(M.fat)} g</b><span>Fett (mind. ${fmtInt(M.fatFloor)})</span></div><div class="kpi"><b>${fmtInt(M.fiber)} g</b><span>Ballaststoffe</span></div></div>
    ${M.I.map(([sv,t,x])=>`<div class="iss iss-${sv}"><i class="isd"></i><span class="grow"><b>${esc(t)}</b><span class="small">${esc(x)}</span></span></div>`).join('')}
    ${M.ok?'':'<span class="small st-missed">So nicht übernehmbar. Passe die Vorgaben an.</span>'}`}
let moDraft=null;
Object.assign(A,{
  protSet(el){const o={...(S.settings.macroOver||{})};let v=el.dataset.in?parseNum(($('#protK')||{}).value):parseNum(el.dataset.v);
    if(el.dataset.in&&!(v>0)){toast('Bitte einen Wert eingeben, z. B. 2,1');return}
    if(v&&(v<0.8||v>3.5)){toast('Sinnvoll sind 0,8 bis 3,5 g/kg');return}
    if(v){o.prot=v;o.protMode='gkg'}else{o.prot=null;o.protMode='g'}
    const M=macroCalc(o);if(M.missing)return;if(!M.ok){toast(M.I.find(i=>i[0]==='bad')[1]+': '+fmtInt(M.prot)+' g passen nicht in deine Kalorien');return}
    S.settings.macroOver=o;moDraft=null;applyMacros();save();render();toast(v?`Protein: mind. ${fmt1(v)} g/kg = ${fmtInt(M.prot)} g`:'Protein wieder automatisch')},
  carbSet(el){const o={...(S.settings.macroOver||{})};let v=el.dataset.in?parseNum(($('#carbK')||{}).value):parseNum(el.dataset.v);
    if(el.dataset.in&&!(v>0)){toast('Bitte einen Wert eingeben, z. B. 4,5');return}
    if(v&&(v<0.5||v>10)){toast('Sinnvoll sind 0,5 bis 10 g/kg');return}
    o.carbs=v||null;delete o.carbsMax;const M=macroCalc(o);if(M.missing)return;if(!M.ok){toast('So nicht machbar');return}
    S.settings.macroOver=o;moDraft=null;applyMacros();save();render();toast(v?`Kohlenhydrate: ${fmt1(v)} g/kg = ${fmtInt(M.carbs)} g${M.carbCut?' (begrenzt)':''}`:`Kohlenhydrate wieder automatisch: ${fmtInt(M.carbs)} g`)},
  protBase(el){const o={...(S.settings.macroOver||{}),protBase:el.dataset.v};const M=macroCalc(o);if(!M.ok){toast('So nicht machbar');return}S.settings.macroOver=o;applyMacros();save();render()},
  actMode(el){S.settings.actMode=el.dataset.v;_afT=0;save();render()},
  actPct(el){S.settings.actPct=Number(el.dataset.v);_afT=0;save();render()},
  moMode(el){const o=moDraft||(moDraft={...(S.settings.macroOver||{})});o.protMode=el.dataset.v;o.prot=null;S.settings.macroOver={...(S.settings.macroOver||{}),protMode:el.dataset.v,prot:null};moDraft=null;save();render()},
  moApply(){const o=moDraft||S.settings.macroOver||{},M=macroCalc(o);if(M.missing||!M.ok){toast('Nicht machbar, bitte Vorgaben anpassen');return}S.settings.macroOver=o;moDraft=null;applyMacros();save();render();toast('Ernährungsziele aktualisiert')},
  moReset(){S.settings.macroOver={};moDraft=null;applyMacros();save();render();toast('Wieder automatisch')},
  planRestart(){const g=G(),p=g.plan;if(!p)return;S.goal=Object.assign(g,S.goal||{},{plan:newPlan(p,p,'Neustart nach Pause')});delete S.goal.corr;save();render();toast('Plan startet mit deiner nächsten Wiegung')},
  adjApply(el){const st=planStatus(),O=adjustOptions(st),o=O.opts.find(x=>x.id===el.dataset.o);if(!o||!o.ok)return;const g=S.goal=Object.assign(G(),S.goal||{}),p=activePlan();
    if(o.kind==='catchup'){g.corr={until:ymd(addDays(new Date(),o.weeks*7)),kcal:o.intake,planKcal:O.planIntake};p.log.push({d:todayKey(),t:`Aufholphase ${o.weeks} Wochen mit ${fmtInt(o.intake)} kcal`});setKcal(p.type,o.intake)}
    else if(o.kind==='extend'){g.plan={...p,start:todayKey(),startW:Math.round(st.cur*10)/10,intake:o.intake,log:[...p.log,{d:todayKey(),t:`Neustart ab Trend ${fmt1(st.cur)} kg (vorher ${fmt1(st.diff>0?st.diff:-st.diff)} kg ${st.level==='ahead'?'vor':'hinter'} dem Plan)`}]};delete g.corr;setKcal(p.type,o.intake)}
    else{g.plan={...p,start:todayKey(),startW:Math.round(st.cur*10)/10,pace:Math.round(o.pace*20)/20,intake:o.intake,log:[...p.log,{d:todayKey(),t:`Tempo gedrosselt auf ${fmt1(o.pace)} kg/Woche`}]};delete g.corr;setKcal(p.type,o.intake)}
    save();back();toast(`Übernommen: ${p.type==='lose'?'max. ':'ca. '}${fmtInt(o.intake)} kcal`)}
});

