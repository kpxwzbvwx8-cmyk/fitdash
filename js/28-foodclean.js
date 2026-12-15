"use strict";
/* ==========================================================================
   Aufgeräumte Ernährung: Reiter Ernährung · Supplements · Woche · Konto,
   Mahlzeiten eingeklappt, Energiebilanz eingeklappt, Rechner beim Eintragen, Tank unter Konto.
   Startseite: oben die Gesamtansicht Tag & Woche statt "Ernährung heute".
   ========================================================================== */
const MOPEN=new Set();
HUBS.food.segs=[['today','Ernährung'],['supps','Supplements'],['week','Woche'],['konto','Konto']];
Object.assign(A,{
  mealTog(el){const id=el.dataset.id;MOPEN.has(id)?MOPEN.delete(id):MOPEN.add(id);render()},
  foodWeek(el){const c=cur(),ws=weekStart(c.k?parseYmd(c.k):new Date()),n=addDays(ws,7*Number(el.dataset.d));if(ymd(n)>ymd(weekStart(new Date())))return;c.k=ymd(n);render()}
});
{const _f=VIEWS.food;VIEWS.food=function(c){const seg=c.seg||'today',tk=todayKey();
  if(seg==='calc'||seg==='goals'){c.seg=seg==='goals'?'konto':'today';return VIEWS.food(c)}
  if(seg==='today'){const r=VIEWS.track(c),k=c.k||tk;
    return{title:'Ernährung',sub:k===tk?fmtDayLong(k):fmtDay(k),status:k===tk?nutrStatus(tk):null,top:r.top,
      html:r.html+fold('enBal','Energiebilanz',(()=>{const T=dayFood(k),b=burnedFor(S.days[k]||{},k,T.kcal);return T.kcal&&b?`${b-T.kcal>=0?'Defizit':'Überschuss'} ${fmtInt(Math.abs(b-T.kcal))} kcal`:'Verbrauch und Defizit'})(),dayEnergy(k))}}
  if(seg==='week'){const ws=weekStart(c.k?parseYmd(c.k):new Date()),cw=ymd(ws)>=ymd(weekStart(new Date())),rows=deficitRows(ws),eat=rows.filter(r=>r.eaten!=null);
    const nav=`<div class="weeknav"><button class="btn sm" data-a="foodWeek" data-d="-1" aria-label="Vorherige Woche">‹</button><b>${weekLabel(ws)}${cw?' · diese Woche':''}</b><button class="btn sm" data-a="foodWeek" data-d="1" ${cw?'disabled':''} aria-label="Nächste Woche">›</button></div>`;
    const html=`${nav}<div class="panel">${deficitTable(rows,true)}${restingMissing(rows.map(r=>r.k))?'<span class="small st-pending">Grundumsatz fehlt: Größe, Geburtsdatum und Geschlecht im Profil ergänzen.</span>':''}</div>
      <button class="btn" data-a="week" data-k="${ymd(ws)}">Wochenbewertung ${weekLabel(ws)} ›</button>`;
    return{title:'Ernährung',sub:`${weekLabel(ws)}${eat.length?` · Ø ${fmtInt(eat.reduce((a,r)=>a+r.eaten,0)/eat.length)} kcal gegessen`:''}`,top:'',html}}
  if(seg==='konto'){const g=VIEWS.nutrGoals(c),tk2=tk;
    const html=`<h2 class="sect0">Kalorien-Tank</h2>${tankBlock(true)}
      <h2>Ziele & Einstellungen</h2>${g.top||''}${g.html||''}<div class="list">
      <button class="rowbtn" data-a="push" data-v="goals"><span class="grow"><b>Ziel & Plan</b><span class="muted small">Zielgewicht, Tempo und daraus deine Kalorien</span></span><span class="chev">›</span></button>
      <button class="rowbtn" data-a="push" data-v="waterGoal"><span class="grow"><b>Trinkziel</b><span class="muted small">${fmt1(waterGoal(tk2)/1000)} l pro Tag</span></span><span class="chev">›</span></button>
      <button class="rowbtn" data-a="push" data-v="recipes"><span class="grow"><b>Meine Rezepte</b><span class="muted small">${recipes().length} gespeichert</span></span><span class="chev">›</span></button>
      <button class="rowbtn" data-a="push" data-v="foods"><span class="grow"><b>Meine Lebensmittel</b><span class="muted small">${Object.values(S.foods||{}).filter(f=>!f.base||f.uses).length} gespeichert</span></span><span class="chev">›</span></button></div>`;
    return{title:'Ernährung',sub:'Tank, Ziele und Einstellungen',top:'',html}}
  return _f(c)}}
// Eintragen: Rechner als Knopf
{const _fa=VIEWS.foodAdd;VIEWS.foodAdd=function(c){const r=_fa(c);r.top=(r.top||'').replace('<div class="falinks">','<div class="falinks"><button data-a="push" data-v="calcPage">🧮 Rechner</button>');return r}}
// Startseite: Gesamtansicht Tag & Woche oben, darunter kompakt Ernährung und Tank
{const _d=VIEWS.dashboard;VIEWS.dashboard=function(c){const r=_d(c),tk=todayKey();
  // alte Fläche "Ernährung heute" entfernen
  r.html=r.html.replace(/<section class="hero h-food">[\s\S]*?<\/section>/,'');
  const T=dayFood(tk),tg=effNutrition(),ref=tg.kcal?(tg.kcal.max??tg.kcal.min):null,left=ref!=null?ref-T.kcal:null,t=tankNow();
  const mini=`<button class="dmini" data-a="goArea" data-t="track" data-s="today"><span class="dmi md-food">🍽</span><span class="grow"><b>${fmtInt(T.kcal)}${ref?` / ${fmtInt(ref)}`:''} kcal</b><span class="small muted">${left!=null?(left>=0?`${fmtInt(left)} frei`:`${fmtInt(-left)} drüber`):'gegessen'} · Eiweiß ${fmtInt(T.protein||0)}${tg.protein&&tg.protein.min?' / '+fmtInt(tg.protein.min):''} g</span></span><span class="chev">›</span></button>
    <button class="dmini" data-a="goArea" data-t="track" data-s="konto"><span class="dmi md-tank">⛽</span><span class="grow"><b>${t.value<0?`Tank −${fmtInt(-t.value)} kcal`:`Tank ${fmtInt(t.free)} kcal frei`}</b><span class="small muted">${t.value<0?'über dem Plan, wird abgebaut':'über dein Defizit hinaus gespart'}</span></span><span class="chev">›</span></button>`;
  const i=r.html.indexOf('<section class="hero h-goals"');if(i>=0){const j=r.html.indexOf('</section>',i)+10;r.html=r.html.slice(0,j)+`<div class="dminis">${mini}</div>`+r.html.slice(j)}else r.html=`<div class="dminis">${mini}</div>`+r.html;
  return r}}

// Mehrzahl für Einheiten: 2 Portionen, 2 Scheiben, 2 Gläser
function plural(n){const s=String(n||''),m=s.match(/^(\S+)(.*)$/);if(!m)return s;const w=m[1],r=m[2],X={Glas:'Gläser',Ei:'Eier',Stück:'Stück',Stk:'Stk',Becher:'Becher',Riegel:'Riegel',Löffel:'Löffel',Esslöffel:'Esslöffel',Teelöffel:'Teelöffel',EL:'EL',TL:'TL',Messlöffel:'Messlöffel',Scoop:'Scoops',Shot:'Shots',Handvoll:'Handvoll',Prise:'Prisen'};
  const p=X[w]??(/e$/.test(w)?w+'n':/(ung|ion|heit|keit|schaft)$/.test(w)?w+'en':/(el|er)$/.test(w)?w:w);return p+r}
