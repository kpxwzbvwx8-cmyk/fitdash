"use strict";
/* ==========================================================================
   Aufgeräumte Ernährung: Reiter Ernährung · Supplements · Woche · Konto,
   Mahlzeiten eingeklappt, Energiebilanz eingeklappt, Rechner beim Eintragen, Tank unter Konto.
   Startseite: oben die Gesamtansicht Tag & Woche statt "Ernährung heute".
   ========================================================================== */
const MOPEN=new Set();
HUBS.food.segs=[['today','Ernährung'],['supps','Supplements'],['week','Woche'],['tank','Tank']];
Object.assign(A,{
  mealTog(el){const id=el.dataset.id;MOPEN.has(id)?MOPEN.delete(id):MOPEN.add(id);render()},
  foodWeek(el){const c=cur(),ws=weekStart(c.k?parseYmd(c.k):new Date()),n=addDays(ws,7*Number(el.dataset.d));if(ymd(n)>ymd(weekStart(new Date())))return;c.k=ymd(n);render()}
});
{const _f=VIEWS.food;VIEWS.food=function(c){const seg=c.seg||'today',tk=todayKey();
  if(seg==='calc'||seg==='goals'||seg==='konto'){c.seg=seg==='konto'?'tank':'today';return VIEWS.food(c)}
  if(seg==='today'){const r=VIEWS.track(c),k=c.k||tk;
    return{title:'Ernährung',sub:k===tk?fmtDayLong(k):fmtDay(k),status:k===tk?nutrStatus(tk):null,top:r.top,
      html:r.html+fold('enBal','Energiebilanz',(()=>{const T=dayFood(k),b=burnedFor(S.days[k]||{},k,T.kcal);return T.kcal&&b?`${b-T.kcal>=0?'Defizit':'Überschuss'} ${fmtInt(Math.abs(b-T.kcal))} kcal`:'Verbrauch und Defizit'})(),dayEnergy(k))}}
  if(seg==='week'){const ws=weekStart(c.k?parseYmd(c.k):new Date()),cw=ymd(ws)>=ymd(weekStart(new Date())),rows=deficitRows(ws),eat=rows.filter(r=>r.eaten!=null);
    const nav=`<div class="weeknav"><button class="btn sm" data-a="foodWeek" data-d="-1" aria-label="Vorherige Woche">‹</button><b>${weekLabel(ws)}${cw?' · diese Woche':''}</b><button class="btn sm" data-a="foodWeek" data-d="1" ${cw?'disabled':''} aria-label="Nächste Woche">›</button></div>`;
    const html=`${nav}<div class="panel">${deficitTable(rows,true)}${restingMissing(rows.map(r=>r.k))?'<span class="small st-pending">Grundumsatz fehlt: Größe, Geburtsdatum und Geschlecht im Profil ergänzen.</span>':''}</div>
      <button class="btn" data-a="week" data-k="${ymd(ws)}">Wochenbewertung ${weekLabel(ws)} ›</button>`;
    return{title:'Ernährung',sub:`${weekLabel(ws)}${eat.length?` · Ø ${fmtInt(eat.reduce((a,r)=>a+r.eaten,0)/eat.length)} kcal gegessen`:''}`,top:'',html}}
  if(seg==='tank'){const html=`${tankBlock(true)}<button class="link small" data-a="push" data-v="nutrGoals">Kalorien & Makros im Konto ändern ›</button>`;
    return{title:'Ernährung',sub:'Kalorien-Tank · letzte 14 Tage',top:'',html}}
  return _f(c)}}
// Eintragen: Rechner als Knopf
{const _fa=VIEWS.foodAdd;VIEWS.foodAdd=function(c){const r=_fa(c);r.top=(r.top||'').replace('<div class="falinks">','<div class="falinks"><button data-a="push" data-v="calcPage">🧮 Rechner</button>');return r}}
// Startseite: Gesamtansicht Tag & Woche oben, darunter kompakt Ernährung und Tank
{const _d=VIEWS.dashboard;VIEWS.dashboard=function(c){const r=_d(c),tk=todayKey();
  // alte Fläche "Ernährung heute" entfernen
  r.html=r.html.replace(/<section class="hero h-food">[\s\S]*?<\/section>/,'');
  const T=dayFood(tk),tg=effNutrition(),ref=tg.kcal?(tg.kcal.max??tg.kcal.min):null,left=ref!=null?ref-T.kcal:null;
  const mini=`<button class="dmini" data-a="goArea" data-t="track" data-s="today"><span class="dmi md-food">🍽</span><span class="grow"><b>${fmtInt(T.kcal)}${ref?` / ${fmtInt(ref)}`:''} kcal</b><span class="small muted">${left!=null?(left>=0?`${fmtInt(left)} frei`:`${fmtInt(-left)} drüber`):'gegessen'} · Eiweiß ${fmtInt(T.protein||0)}${tg.protein&&tg.protein.min?' / '+fmtInt(tg.protein.min):''} g</span></span><span class="chev">›</span></button>`;
  const i=r.html.indexOf('<section class="hero h-goals"');if(i>=0){const j=r.html.indexOf('</section>',i)+10;r.html=r.html.slice(0,j)+`<div class="dminis">${mini}</div>`+r.html.slice(j)}else r.html=`<div class="dminis">${mini}</div>`+r.html;
  return r}}

// Mehrzahl für Einheiten: 2 Portionen, 2 Scheiben, 2 Gläser
function plural(n){const s=String(n||''),m=s.match(/^(\S+)(.*)$/);if(!m)return s;const w=m[1],r=m[2],X={Glas:'Gläser',Ei:'Eier',Stück:'Stück',Stk:'Stk',Becher:'Becher',Riegel:'Riegel',Löffel:'Löffel',Esslöffel:'Esslöffel',Teelöffel:'Teelöffel',EL:'EL',TL:'TL',Messlöffel:'Messlöffel',Scoop:'Scoops',Shot:'Shots',Handvoll:'Handvoll',Prise:'Prisen'};
  const p=X[w]??(/e$/.test(w)?w+'n':/(ung|ion|heit|keit|schaft)$/.test(w)?w+'en':/(el|er)$/.test(w)?w:w);return p+r}

// Startseite: Tank als dritte Anzeige neben Heute und Woche
function tankCell(){const t=tankNow();return `<button class="rcell rtank" data-a="goArea" data-t="track" data-s="tank" aria-label="Kalorien-Tank">${tankSvg(t,null,'mini')}<b class="gtl">Tank</b><span class="small muted">${t.value<0?'im Minus,<br>wird abgebaut':t.free?'frei zum<br>Anzapfen':'füllt sich mit<br>Sparen &amp; Schritten'}</span></button>`}

// Zeitpunkt des Syncs je Tag merken (nur wenn aktive Energie mitkommt). Der Kurzbefehl schickt die letzten Tage jedes Mal mit:
// Ein Vortag, der nach Mitternacht erneut übertragen wird, gilt damit als vollständig und wird voll gerechnet.
{const _u=upsertDay;upsertDay=function(k,vals){const r=_u.apply(this,arguments);try{if(vals&&vals.active!=null&&S.days[k])S.days[k].syncAt=Math.max(S.days[k].syncAt||0,Date.now())}catch(e){}return r}}

// Heute: sichtbar machen, wenn der Tank das Tagesziel verändert (Sparziel / Minus abbauen / angezapft)
function kbTodayNote(){const g=typeof kbGoal==='function'?kbGoal():null,tk=todayKey(),used=typeof tankUses==='function'?tankUses(tk):0,base=kbBase();if(base==null)return '';
  const cut=g&&!g.over&&!g.event&&!g.done?g.cut:0;if(!cut&&!used)return '';
  const parts=[cut?`${g.B.amount>0?`Sparziel „${esc(g.B.name)}“`:'Minus abbauen'} −${fmtInt(cut)}`:'',used?`angezapft +${fmtInt(used)}`:''].filter(Boolean).join(' · ');
  return `<div class="notice"><b>Tagesziel heute ${fmtInt(base-cut+used)} statt ${fmtInt(base)} kcal</b><span>Tank: ${parts}.</span>${cut?`<div class="btnrow"><button class="btn sm" data-a="goArea" data-t="track" data-s="tank">Zum Tank</button><button class="btn sm" data-a="kbEnd">${g.B.amount>0?'Sparziel':'Abbauen'} beenden</button></div>`:''}</div>`}
{const _f=VIEWS.food;VIEWS.food=function(c){const r=_f(c),seg=c.seg||'today';if(seg==='today'&&(!c.k||c.k===todayKey())){const n=kbTodayNote();if(n)r.top=n+(r.top||'')}return r}}
