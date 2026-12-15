"use strict";
/* ==========================================================================
   Pausentimer: läuft weiter, auch wenn iOS die App im Hintergrund beendet (gespeichert),
   und meldet sich bei Pausenende per Benachrichtigung – auch bei gesperrtem iPhone und auf der Apple Watch.
   iOS erlaubt Web-Apps keine lokalen Wecker. Deshalb plant FitDash die Nachricht beim kostenlosen Dienst ntfy.sh ein
   (verzögerte Zustellung, bei +30 s oder Stopp gelöscht). Übertragen werden nur Text und Zeitpunkt an ein zufälliges Thema.
   ========================================================================== */
const NTFY='https://ntfy.sh',REST_KEY='fitdash-rest';
const RP=()=>S.settings.restPush||{};
function rpTopic(){const r=RP();return r.on&&r.topic?r.topic:null}
function rpNewTopic(){const a=new Uint8Array(12);crypto.getRandomValues(a);return 'fitdash-'+[...a].map(b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('')}
function restSave(){try{REST?localStorage.setItem(REST_KEY,JSON.stringify(REST)):localStorage.removeItem(REST_KEY)}catch(e){}}
function rpCancel(){if(!REST||!REST.push)return;const p=REST.push;REST.push=null;try{fetch(`${NTFY}/${p.t}/${p.seq}/delete`,{mode:'no-cors',keepalive:true}).catch(()=>{})}catch(e){}}
function rpSchedule(){if(!REST)return;rpCancel();const t=rpTopic();if(!t)return;if(REST.end-Date.now()<10500)return; // ntfy: mind. 10 s Verzögerung
  const seq='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  try{fetch(NTFY+'/',{method:'POST',mode:'no-cors',keepalive:true,body:JSON.stringify({topic:t,title:'Pause vorbei',message:REST.label?`Weiter mit ${REST.label}`:'Weiter geht’s',tags:['stopwatch'],priority:4,delay:String(Math.round(REST.end/1000)),sequence_id:seq})}).catch(()=>{})}catch(e){}
  REST.push={t,seq}}
// Timer starten, verlängern, stoppen: speichern und Benachrichtigung planen
{const _s=startRest;startRest=function(sec,label){_s(sec,label);rpSchedule();restSave()}}
{const _a=A.restAdd,_x=A.restStop;
  A.restAdd=function(){_a.apply(this,arguments);if(REST){rpSchedule();restSave()}};
  A.restStop=function(){rpCancel();_x.apply(this,arguments);restSave()}}
// Anzeige: App im Vordergrund kurz vor Ende → Benachrichtigung löschen, der Ton in der App reicht
{const _d=drawRest;drawRest=function(){const had=!!REST;
  if(REST&&REST.push&&!REST.doneAt&&document.visibilityState==='visible'){const l=REST.end-Date.now();if(l>0&&l<2500){rpCancel();restSave()}}
  _d();if(had&&!REST)restSave()}}
// Wiederherstellen nach Neustart oder Rückkehr in die App
function restRestore(){if(REST)return;let r=null;try{r=JSON.parse(localStorage.getItem(REST_KEY)||'null')}catch(e){}if(!r||!r.end)return;
  if(Date.now()-r.end>60000){try{localStorage.removeItem(REST_KEY)}catch(e){}return}
  REST=r;if(Date.now()>=r.end&&!r.doneAt)REST.doneAt=Date.now();clearInterval(restTick);restTick=setInterval(drawRest,250);drawRest()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')restRestore();else restSave()});
setTimeout(restRestore,300);

// ---------- Einstellungen im Konto ----------
VIEWS.restPush=function(c){const r=RP(),t=r.topic||'';
  const html=`<div class="panel"><b>Benachrichtigung bei Pausenende</b>
    <span class="small">Damit dich der Pausentimer auch erreicht, wenn das iPhone gesperrt ist oder du in einer anderen App bist – auf Wunsch auch auf der Apple Watch.</span>
    <label class="check" for="rpOn"><input type="checkbox" id="rpOn" ${r.on?'checked':''} data-in="rpOn"><span>Benachrichtigung einschalten</span></label></div>
  ${r.on?`<div class="panel"><b>Einmalig einrichten (2 Minuten)</b>
    <ol class="small steps"><li>Im App Store die kostenlose App <b>„ntfy“</b> laden.</li>
      <li>In ntfy auf <b>„+“</b> tippen und dieses Thema eintragen (Server: ntfy.sh lassen):</li></ol>
    <div class="rptopic"><code>${esc(t)}</code><button class="btn sm" data-a="rpCopy">Kopieren</button></div>
    <ol class="small steps" start="3"><li><b>Abonnieren</b> tippen und Mitteilungen für ntfy erlauben.</li><li>Hier testen:</li></ol>
    <button class="btn primary wide" data-a="rpTest">Testnachricht in 10 Sekunden</button>
    <span class="tiny muted">Sperr ruhig das iPhone, die Nachricht kommt trotzdem. Kommt nichts: Thema in ntfy genau prüfen, Mitteilungen erlauben, Fokus/Nicht stören kontrollieren.</span></div>
  <div class="panel"><span class="tiny muted">Datenschutz: Übertragen werden nur „Pause vorbei · Übungsname“ und der Zeitpunkt an ntfy.sh, unter einem zufälligen Thema, das nur du kennst. Keine Körper-, Ernährungs- oder Gesundheitsdaten.</span>
    <button class="link small" data-a="rpNew">Neues Thema erzeugen</button></div>`:''}`;
  return{title:'Pausen-Timer',sub:r.on?'Benachrichtigung an':'Benachrichtigung aus',html}};
Object.assign(INPUTS,{rpOn(el){const r=Object.assign({},RP());r.on=el.checked;if(r.on&&!r.topic)r.topic=rpNewTopic();S.settings.restPush=r;save();render()}});
Object.assign(A,{
  rpCopy(){const t=RP().topic;try{navigator.clipboard.writeText(t).then(()=>toast('Thema kopiert'),()=>toast('Bitte von Hand markieren'))}catch(e){toast('Bitte von Hand markieren')}},
  rpNew(){const r=Object.assign({},RP(),{topic:rpNewTopic()});S.settings.restPush=r;save();render();toast('Neues Thema – in ntfy neu abonnieren')},
  rpTest(){const t=RP().topic;if(!t)return;try{fetch(NTFY+'/',{method:'POST',mode:'no-cors',body:JSON.stringify({topic:t,title:'FitDash Test',message:'So meldet sich der Pausentimer.',tags:['stopwatch'],priority:4,delay:String(Math.round(Date.now()/1000)+10)})}).catch(()=>{})}catch(e){}toast('Kommt in etwa 10 Sekunden')}
});
function S_RP_HINT(){return S.settings.restPush&&S.settings.restPush.on?'':' – Benachrichtigung bei gesperrtem iPhone: Konto › Pausen-Timer'}
