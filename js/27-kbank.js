"use strict";
/* ==========================================================================
   Kalorien-Konto: vorübergehend ansparen (für ein Event) oder ausgleichen (nach einem Ausreißer).
   Gezählt wird, was du gegenüber deinem Plan zusätzlich einsparst:
   (Kalorienziel − gegessen) + (verbrannt − dein üblicher Verbrauch). Weniger essen und mehr bewegen zählen beide.
   ========================================================================== */
const KB_FLOOR=()=>S.profile&&S.profile.sex==='w'?1200:1500;
const kbBase=()=>{const n=S.settings.nutrition||{},k=n.kcal||{};return k.max??k.min??null};
const kbDays=(a,b)=>Math.round((parseYmd(b)-parseYmd(a))/864e5);
function kbExtra(k){const T=dayFood(k),base=kbBase();if(!base||!T.kcal)return null;const d=S.days[k],e=energyBase();
  const move=d&&e&&(d.active||d.resting)?Math.max(-400,Math.min(1500,burnedFor(d,k,T.kcal)-e.tdee)):0;return Math.round(base-T.kcal+move)}
function kbState(){const B=S.kbank;if(!B)return null;const tk=todayKey(),base=kbBase(),last=B.type==='save'?ymd(addDays(parseYmd(B.end),-1)):B.end;
  const done=[];for(let k=B.start;k<tk&&k<=last;k=ymd(addDays(parseYmd(k),1))){const x=kbExtra(k);done.push([k,x])}
  const got=done.reduce((a,[,x])=>a+(x||0),0),rest=Math.max(0,B.amount-got),daysLeft=tk<=last?kbDays(tk,last)+1:0;
  const want=daysLeft?Math.ceil(rest/daysLeft/10)*10:0,room=base?Math.max(0,base-KB_FLOOR()):0,cut=Math.min(want,room),moveNeed=want-cut;
  const event=B.type==='save'&&tk===B.end,over=tk>B.end;
  return{B,base,got,rest,daysLeft,want,cut,moveNeed,event,over,done,last,bonus:event?Math.max(0,Math.round(got)):0}}
// Tagesziel anpassen (nur für heute)
{const _e=effNutrition;effNutrition=function(){const n=_e.apply(this,arguments),st=kbState();if(!st||st.over||!n.kcal)return n;
  if(st.event&&st.bonus){if(n.kcal.max!=null)n.kcal.max+=st.bonus;if(n.kcal.min!=null)n.kcal.min+=st.bonus;n.kcalNote=`+${fmtInt(st.bonus)} kcal angespart für ${st.B.name}`}
  else if(st.cut&&st.daysLeft){if(n.kcal.max!=null)n.kcal.max-=st.cut;if(n.kcal.min!=null)n.kcal.min=Math.max(KB_FLOOR(),n.kcal.min-st.cut);n.kcalNote=`−${fmtInt(st.cut)} kcal ${st.B.type==='save'?'ansparen für '+st.B.name:'zum Ausgleich'}`}
  return n}}
const walkMin=kcal=>{const w=latestWeight();return w?Math.round(kcal/(w.v*4/60)):null};
function kbCard(k){if(k!==todayKey())return '';const st=kbState();
  if(!st){const y=ymd(addDays(parseYmd(k),-1)),T=dayFood(y),base=kbBase();if(!base||!T.kcal)return '';const over=Math.round(T.kcal-base);
    if(over<300||(S.kbankDismiss===y))return '';
    return `<div class="kbcard kb-pay"><span class="grow"><b>Gestern ${fmtInt(over)} kcal über dem Ziel</b><span class="small">Ehrlich getrackt, gut so. Willst du das in den nächsten Tagen ausgleichen? Weniger essen oder mehr bewegen zählt beides.</span></span>
      <div class="btnrow"><button class="btn sm primary" data-a="kbPay" data-v="${over}">Ausgleichen</button><button class="btn sm" data-a="kbDismiss" data-k="${y}">Nein</button></div></div>`}
  if(st.over)return `<div class="kbcard"><span class="grow"><b>${st.B.type==='save'?'Event vorbei':'Ausgleich abgeschlossen'}: ${esc(st.B.name)}</b><span class="small">${st.B.type==='save'?`Angespart: ${fmtInt(Math.max(0,st.got))} von ${fmtInt(st.B.amount)} kcal.`:`Ausgeglichen: ${fmtInt(Math.max(0,st.got))} von ${fmtInt(st.B.amount)} kcal.`}</span></span><button class="btn sm" data-a="kbEnd">Schließen</button></div>`;
  const p=Math.max(0,Math.min(1,st.got/st.B.amount));
  return `<button class="kbcard ${st.B.type==='save'?'kb-save':'kb-pay'}" data-a="push" data-v="kbank"><span class="grow"><b>${st.event?`🎉 Heute: ${esc(st.B.name)}`:st.B.type==='save'?`Ansparen für ${esc(st.B.name)}`:`Ausgleich: ${esc(st.B.name)}`}</b>
    <span class="small">${st.event?`Du hast ${fmtInt(st.bonus)} kcal angespart, die heute zusätzlich frei sind.`:`${fmtInt(Math.max(0,st.got))} von ${fmtInt(st.B.amount)} kcal · heute ${st.cut?`−${fmtInt(st.cut)} kcal`:'nichts extra'}${st.moveNeed>20?` + ca. ${walkMin(st.moveNeed)} min zügig gehen`:''} · noch ${st.daysLeft} Tag${st.daysLeft===1?'':'e'}`}</span>
    ${bar(p,p>=1?'good':'k-nutrition')}</span><span class="chev">›</span></button>`}

Object.assign(VIEWS,{
kbank(c){const st=kbState(),base=kbBase(),tk=todayKey();
  if(st&&!st.over){const B=st.B;
    const rows=st.done.map(([k,x])=>`<div><span class="grow">${fmtDay(k)}</span><b class="num ${x>0?'pos':x<0?'neg':''}">${x==null?'nicht getrackt':(x>0?'+':'')+fmtInt(x)+' kcal'}</b></div>`).join('');
    const html=`<div class="panel"><b>${B.type==='save'?'Ansparen für':'Ausgleich'}: ${esc(B.name)}</b>
        <div class="kpis"><div class="kpi"><b>${fmtInt(Math.max(0,st.got))}</b><span>von ${fmtInt(B.amount)} kcal</span></div><div class="kpi"><b>${st.event?'heute':st.daysLeft}</b><span>${st.event?'ist der Tag':'Tage übrig'}</span></div><div class="kpi"><b>${st.event?'+'+fmtInt(st.bonus):st.cut?'−'+fmtInt(st.cut):'0'}</b><span>kcal heute</span></div></div>
        ${bar(Math.max(0,Math.min(1,st.got/B.amount)),st.got>=B.amount?'good':'k-nutrition',true)}
        <span class="small">${st.event?`Heute stehen dir <b>${fmtInt(st.bonus)} kcal</b> zusätzlich zur Verfügung – du bleibst damit trotzdem in deinem geplanten Defizit.`
          :st.rest<=0?'Ziel erreicht. Ab jetzt normal weiter.':`Noch ${fmtInt(st.rest)} kcal. Heute: Kalorienziel <b>${fmtInt(base-st.cut)}</b> statt ${fmtInt(base)} kcal${st.moveNeed>20?`, dazu ca. <b>${walkMin(st.moveNeed)} min zügig gehen</b> (Laufband mit Steigung zählt mehr), weil du nicht unter ${fmtInt(KB_FLOOR())} kcal essen solltest`:''}.`}</span>
        <span class="muted tiny">Gezählt wird, was du gegenüber deinem Plan zusätzlich einsparst: weniger gegessen als dein Ziel plus mehr verbrannt als sonst. Schlechte Tage verteilt die App automatisch auf die restlichen Tage.</span></div>
      ${rows?`<h2>Bisher</h2><div class="list flat">${rows}</div>`:''}
      ${B.type==='save'?`<div class="panel small"><b>Tipp fürs Event:</b> Trag die Getränke ehrlich ein, alle gängigen sind schon drin (Glühwein, Bier, Kurze, Longdrinks). Vorher eiweißreich essen und zwischendurch Wasser trinken hilft auch am nächsten Tag.</div>`:''}
      <button class="btn danger" data-a="kbEnd">Konto beenden</button>`;
    return{title:'Kalorien-Konto',sub:B.type==='save'?'Ansparen':'Ausgleichen',html}}
  const d=c.d||(c.d={type:'save',name:'',amount:'',end:ymd(addDays(new Date(),4))}),amt=parseNum(d.amount)||0;
  const days=d.type==='save'?kbDays(tk,d.end):kbDays(tk,d.end)+1,per=days>0&&amt?Math.ceil(amt/days/10)*10:0,room=base?Math.max(0,base-KB_FLOOR()):0,cut=Math.min(per,room),move=per-cut;
  const html=`<div class="panel"><div class="seg">${[['save','Ansparen für ein Event'],['pay','Ausgleichen']].map(([k,t])=>`<button class="${d.type===k?'on':''}" data-a="kbType" data-v="${k}">${t}</button>`).join('')}</div>
      <span class="small muted">${d.type==='save'?'Bis zum Tag X etwas weniger essen oder mehr bewegen. Am Tag selbst sind die angesparten Kalorien zusätzlich frei – und du bleibst in deinem geplanten Defizit.':'Ein Ausreißer, z. B. Feier oder Restaurant? Über ein paar Tage wieder reinholen, damit dein Plan stimmt.'}</span>
      <label class="field">${d.type==='save'?'Wofür?':'Wofür ausgleichen?'}<input type="text" value="${esc(d.name)}" placeholder="${d.type==='save'?'z. B. Weihnachtsmarkt Samstag':'z. B. Geburtstag Freitag'}" data-in="kbF" data-f="name"></label>
      <label class="field">Wie viele kcal?<input type="text" inputmode="numeric" value="${esc(d.amount)}" placeholder="z. B. 1500" data-in="kbF" data-f="amount"></label>
      ${d.type==='save'?`<div class="chips">${[[1000,'≈ 5 Glühwein'],[1500,'≈ 6 Bier + 2 Kurze'],[2000,'≈ 8 Longdrinks']].map(([v,t])=>`<button data-a="kbAmt" data-v="${v}">${fmtInt(v)} · ${t}</button>`).join('')}</div>`:''}
      <label class="field">${d.type==='save'?'Wann ist das Event?':'Ausgeglichen bis'}<input type="date" min="${ymd(addDays(new Date(),1))}" value="${d.end}" data-in="kbF" data-f="end"></label></div>
    ${amt&&days>0?`<div class="panel"><b>So sieht das aus</b><span class="small">${days} Tag${days===1?'':'e'} lang je <b>${fmtInt(per)} kcal</b>: Kalorienziel <b>${fmtInt(base-cut)}</b> statt ${fmtInt(base)} kcal${move>20?` und zusätzlich ca. <b>${walkMin(move)} min zügig gehen</b> pro Tag`:''}.</span>
      ${move>20?`<span class="small st-pending">Unter ${fmtInt(KB_FLOOR())} kcal am Tag solltest du nicht gehen. Den Rest holst du über Bewegung – oder du wählst ein späteres Datum bzw. weniger kcal.</span>`:''}
      ${per>700?'<span class="small st-pending">Das ist viel auf einmal. Realistischer: früher anfangen oder etwas weniger einplanen.</span>':''}
      <button class="btn primary" data-a="kbStart">${d.type==='save'?'Ansparen starten':'Ausgleich starten'}</button></div>`:days<=0&&amt?'<div class="panel small st-pending">Bitte ein Datum in der Zukunft wählen.</div>':''}`;
  return{title:'Kalorien-Konto',sub:'Ansparen oder ausgleichen',html}}
});
Object.assign(A,{
  kbType(el){cur().d.type=el.dataset.v;if(el.dataset.v==='pay'&&!cur().d.name)cur().d.end=ymd(addDays(new Date(),6));render()},
  kbAmt(el){cur().d.amount=el.dataset.v;render()},
  kbStart(){const d=cur().d,amt=Math.round(parseNum(d.amount)||0);if(!amt||amt<100){toast('Bitte mindestens 100 kcal angeben');return}if(!d.end||d.end<=todayKey()){toast('Bitte ein Datum in der Zukunft');return}
    S.kbank={type:d.type,name:d.name.trim()||(d.type==='save'?'Event':'Ausreißer'),amount:amt,start:todayKey(),end:d.end,created:Date.now()};save();render();toast(d.type==='save'?'Ansparen gestartet':'Ausgleich gestartet')},
  kbPay(el){push({v:'kbank',d:{type:'pay',name:'Gestern',amount:el.dataset.v,end:ymd(addDays(new Date(),6))}})},
  kbDismiss(el){S.kbankDismiss=el.dataset.k;save();render()},
  kbEnd(){if(S.kbank){S.kbankHist=[{...S.kbank,closed:todayKey(),got:Math.round((kbState()||{}).got||0)},...(S.kbankHist||[])].slice(0,20);delete S.kbank;save()}if(cur().v==='kbank')back();else render();toast('Kalorien-Konto geschlossen')}
});
Object.assign(INPUTS,{kbF(el){const d=cur().d;d[el.dataset.f]=el.value;clearTimeout(window._kbT);window._kbT=setTimeout(()=>{const f=el.dataset.f;render();const i=document.querySelector(`[data-in="kbF"][data-f="${f}"]`);if(i&&f!=='end'){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},500)}});

/* ---------- Wochen-Puffer: was du diese Woche über den Plan hinaus gespart hast ----------
   Nur getrackte, abgeschlossene Tage. 30 % Sicherheitsabzug, weil Verbrauch und Einträge Schätzungen sind
   und Gespartes nicht 1:1 nachgegessen werden soll. */
const KB_SAFETY=0.3;
function weekBuffer(){const tk=todayKey(),ws=ymd(weekStart(new Date())),days=[];let food=0,move=0;
  for(let k=ws;k<tk;k=ymd(addDays(parseYmd(k),1))){const T=dayFood(k),base=kbBase();if(!base||!T.kcal)continue;const d=S.days[k],e=energyBase();
    const mv=d&&e&&(d.active||d.resting)?Math.max(-400,Math.min(1500,burnedFor(d,k,T.kcal)-e.tdee)):0,fo=base-T.kcal;food+=fo;move+=mv;days.push([k,Math.round(fo),Math.round(mv)])}
  const net=Math.round(food+move),free=Math.max(0,Math.round(net*(1-KB_SAFETY)/10)*10),bank=S.kbank&&!(kbState()||{}).over;
  return{days,food:Math.round(food),move:Math.round(move),net,free,bank}}
function bufferLine(compact){const W=weekBuffer();if(!W.days.length)return '';
  const sign=x=>(x>0?'+':x<0?'−':'±')+fmtInt(Math.abs(x));
  if(W.bank)return `<span class="small kbline">Diese Woche über Plan: <b class="${W.net>=0?'pos':'neg'}">${sign(W.net)} kcal</b> · fließt in dein Kalorien-Konto „${esc(S.kbank.name)}“</span>`;
  if(W.net<0)return `<span class="small kbline">Diese Woche <b class="neg">${fmtInt(-W.net)} kcal über dem Plan</b>${compact?'':' – kein Puffer frei. Mit etwas mehr Bewegung oder einem kleineren Abend holst du das rein.'}</span>`;
  return `<span class="small kbline">Diese Woche über Plan gespart: <b class="pos">${sign(W.net)} kcal</b>${compact?'':` (Essen ${sign(W.food)}, Bewegung ${sign(W.move)})`} · <b>frei: ${fmtInt(W.free)} kcal</b>${compact?'':` <span class="muted">(30 % Sicherheit abgezogen)</span>`}</span>`}
// Ernährung heute: unter dem Konto-Hinweis
{const _c=kbCard;kbCard=function(k){const h=_c(k);return h+(k===todayKey()?bufferLine(false):'')}}
// Startseite: in der Ernährungs-Fläche
{const _h=energyHero;energyHero=function(){const h=_h.apply(this,arguments),b=bufferLine(true);if(!b)return h;const j=h.lastIndexOf('</section>');return j<0?h:h.slice(0,j)+`<div class="herobuf">${b}</div>`+h.slice(j)}}
