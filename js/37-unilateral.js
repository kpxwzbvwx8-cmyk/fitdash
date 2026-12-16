"use strict";
/* ==========================================================================
   Einseitig / beidseitig: Einseitig ist eine eigene Variante (Name mit „(einseitig)“).
   Dadurch laufen Verlauf, Bestleistungen, Steigerung und Kraftkurve getrennt, und 120 kg pro Bein sehen nicht
   nach einem Rückschritt gegenüber 245 kg beidseitig aus. Gewicht und Wiederholungen werden pro Seite eingetragen.
   Beim Gesamtgewicht zählen beide Seiten (× 2), Anleitung, Muskelgruppe und Pausen bleiben dieselben.
   ========================================================================== */
const UNI_RE=/\s*\(einseitig\)\s*$/i;
const isUni=n=>UNI_RE.test(String(n||''));
const uniBase=n=>String(n||'').replace(UNI_RE,'');
const UNI_OK=/beinpresse|leg ?press|beinstrecker|leg ?extension|beinbeuger|leg ?curl|wade|calf|rudern|row|latzug|pulldown|curl|bizeps|trizeps|triceps|pushdown|seitheben|lateral|schulterpresse|shoulder ?press|brustpresse|chest ?press|kabel|cable|hip ?thrust|abduk|adduk|kickback|kurzhantel|\bkh\b/;
const uniOk=n=>UNI_OK.test(norm(uniBase(n)));
// Gesamtgewicht einer Übung: einseitig zählen beide Seiten
const prVolE=e=>prVol(e.sets||[])*(isUni(e.name)?2:1);

function uniToggleHtml(d,i){const e=d.ex[i];if(!e||!e.name||!uniOk(e.name))return '';const u=isUni(e.name);
  return `<div class="unirow"><div class="seg sm">${[[0,'Beidseitig'],[1,'Einseitig']].map(([v,l])=>`<button class="${(+u)===v?'on':''}" data-a="uniSet" data-i="${i}" data-v="${v}">${l}</button>`).join('')}</div>
    ${u?'<span class="tiny muted">Gewicht und Wdh. <b>pro Seite</b>. Eigener Verlauf, beim Gesamtgewicht zählen beide Seiten.</span>':''}${(()=>{const st=uniStart(d,e.name);return st?`<span class="small st-pending">Erstes Mal einseitig: Start mit ca. <b>${fmt1(st.w)} kg pro Seite</b> (rund 45 % von beidseitig ${fmt1(st.w0)} kg). Lieber leichter anfangen und von Einheit zu Einheit steigern.</span>`:''})()}</div>`}
{const _s=VIEWS.session;VIEWS.session=function(c){const r=_s(c),d=c.draft;if(!d||!d.ex)return r;
  r.html=r.html.replace(/(<input class="exname" id="ex-(\d+)"[^>]*>)/g,(m,tag,i)=>tag+uniToggleHtml(d,+i));return r}}
Object.assign(A,{uniSet(el){const c=cur(),d=c.draft,i=+el.dataset.i,e=d&&d.ex[i];if(!e)return;const want=el.dataset.v==='1';if(isUni(e.name)===want)return;
  const old=e.name,nw=want?uniBase(old)+' (einseitig)':uniBase(old);e.name=nw;
  // Vorlage merkt sich die Wahl fürs nächste Mal
  const t=S.templates.find(x=>x.id===d.templateId),te=t&&t.exercises.find(x=>norm(x.name)===norm(old));if(te){te.name=nw;save()}
  render();toast(want?'Einseitig: eigener Verlauf, Gewicht pro Seite':'Beidseitig')}});

// Erstes Mal einseitig: Startgewicht aus dem beidseitigen Verlauf ableiten (vorsichtig ca. 45 % pro Seite)
function uniStart(d,name){if(!isUni(name)||histFor(name,d&&d.id).length)return null;const hb=histFor(uniBase(name),d&&d.id);if(!hb.length)return null;
  const w0=Math.max(...hb[0].ex.sets.filter(z=>z.r>0).map(z=>+z.w||0));if(!(w0>0))return null;const step=SMALL_EX.test(name)?1:2.5;return{w0,w:Math.max(step,Math.floor(w0*0.45/step)*step)}}
