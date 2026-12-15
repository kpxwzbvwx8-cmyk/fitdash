"use strict";
/* ==========================================================================
   Schlaf: Tagesziel (letzte Nacht) für „Heute“ und Eintragen per Hand oder per Screenshot aus Health.
   Die Nacht zählt zum Tag, an dem du aufwachst. Ohne Wert zählt der Tag nicht (kein Abzug).
   ========================================================================== */
GOAL_DEFS.push({id:'sleepDay',scope:'day',area:'body',name:'Schlaf',icon:()=>'<svg class="i" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',go:['stats','sleep'],set:'sleepGoal',
  has:()=>hasSleep(),
  day:k=>{const d=S.days[k]||{},T=sleepTarget(),h=d.sleep>0?d.sleep:null,sc=d.sleepScore>0?d.sleepScore:null;
    if(h==null&&sc==null)return{st:'nodata',p:0,txt:'nicht erfasst'};
    const okH=h==null||h>=T.h,okS=sc==null||sc>=T.score,p=Math.min(h!=null?h/T.h:9,sc!=null?sc/T.score:9);
    return{st:okH&&okS?'met':'missed',p:Math.min(1.5,p),txt:[h!=null?`${fmtH(h)} / ${fmtH(T.h)}`:'',sc!=null?`Wert ${sc}`:''].filter(Boolean).join(' · ')}}});

// ---------- Eintragen ----------
let SLD=null;const sld=()=>SLD||(SLD={k:todayKey(),h:'',m:'',sc:'',msg:''});
function sleepEntryHtml(){const D=sld(),ex=S.days[D.k]||{};
  return `<div class="panel"><b>Schlaf eintragen</b><span class="small muted">Für Nächte, die der Kurzbefehl nicht liefert. Ein Screenshot der Health-App (Schlaf, Ansicht „T“) reicht, FitDash liest Dauer, Datum und Schlafwert aus.</span>
    <label class="btn" for="sleepShot" style="cursor:pointer">📷 Aus Health-Screenshot lesen</label><input id="sleepShot" type="file" accept="image/*" hidden>
    ${D.msg?`<span class="small ${D.err?'st-missed':'st-pending'}">${esc(D.msg)}</span>`:''}
    <label class="field" for="sldK">Aufgewacht am<input id="sldK" type="date" max="${todayKey()}" value="${D.k}" data-in="sldK"></label>
    <div class="minmax" style="grid-template-columns:1fr 1fr 1fr"><label class="field" for="sldH">Stunden<input id="sldH" type="text" inputmode="numeric" placeholder="7" value="${esc(D.h)}" data-in="sldF" data-f="h"></label>
      <label class="field" for="sldM">Minuten<input id="sldM" type="text" inputmode="numeric" placeholder="12" value="${esc(D.m)}" data-in="sldF" data-f="m"></label>
      <label class="field" for="sldS">Schlafwert<input id="sldS" type="text" inputmode="numeric" placeholder="optional" value="${esc(D.sc)}" data-in="sldF" data-f="sc"></label></div>
    ${ex.sleep||ex.sleepScore?`<span class="tiny muted">Gespeichert für diesen Tag: ${ex.sleep?fmtH(ex.sleep):''}${ex.sleepScore?' · Wert '+ex.sleepScore:''}. Speichern überschreibt.</span>`:''}
    <button class="btn primary" data-a="sldSave">Speichern</button></div>`}
Object.assign(INPUTS,{sldK(el){sld().k=el.value||todayKey();render()},sldF(el){sld()[el.dataset.f]=el.value}});
Object.assign(A,{sldSave(){const D=sld(),h=parseNum(D.h)||0,m=parseNum(D.m)||0,sc=parseNum(D.sc),tot=h+m/60;
  if(!(tot>0)&&!(sc>0)){toast('Bitte Dauer oder Schlafwert eintragen');return}if(tot>16){toast('Mehr als 16 Stunden? Bitte prüfen.');return}if(sc!=null&&(sc<1||sc>100)){toast('Schlafwert liegt zwischen 1 und 100');return}
  const d=S.days[D.k]=S.days[D.k]||{};if(tot>0)d.sleep=Math.round(tot*100)/100;if(sc>0)d.sleepScore=Math.round(sc);d.sleepSrc='manuell';S._rev=(S._rev||0)+1;save();
  toast(`Schlaf für ${fmtDay(D.k)} gespeichert`);SLD=null;render()}});

// ---------- Screenshot auslesen ----------
// Health zeigt z. B. „SCHLAFDAUER 7 Std. 12 Min. · 15. Dez. 2026“. Dunkles Design wird für die Texterkennung umgekehrt.
async function sleepPrep(file,th=190){const bmp=await createImageBitmap(file),cropH=Math.round(bmp.height*0.45),sc=Math.min(2,1600/bmp.width),cv=document.createElement('canvas');
  cv.width=Math.round(bmp.width*sc);cv.height=Math.round(cropH*sc);const x=cv.getContext('2d');x.drawImage(bmp,0,0,bmp.width,cropH,0,0,cv.width,cv.height);
  const im=x.getImageData(0,0,cv.width,cv.height),px=im.data;let sum=0;for(let i=0;i<px.length;i+=4)sum+=px[i]*.3+px[i+1]*.59+px[i+2]*.11;const dark=sum/(px.length/4)<110;
  for(let i=0;i<px.length;i+=4){let g=px[i]*.3+px[i+1]*.59+px[i+2]*.11;if(dark)g=255-g;g=g<th?0:255;px[i]=px[i+1]=px[i+2]=g}x.putImageData(im,0,0);return cv}
function parseSleepShot(t){const s=String(t).replace(/\s+/g,' '),o={};
  let m=s.match(/(\d{1,2})\s*(?:st\w{0,3}|stunden|h)\.?\s*(\d{1,2})\s*(?:min|m)\w{0,2}\b/i);if(m){o.h=+m[1];o.m=+m[2]}
  else{m=s.match(/(\d{1,2})\s*(?:st\w{0,3}|stunden)\b\.?(?!\s*\d)/i);if(m){o.h=+m[1];o.m=0}}
  if(o.h!=null&&(o.h>16||o.m>59)){delete o.h;delete o.m}
  const dm=s.match(/(\d{1,2})\.\s*([A-Za-zÄÖÜäöü]{3,})\.?\s*(\d{4})/);if(dm){const k=parseDate(`${dm[1]}. ${dm[2]} ${dm[3]}`);if(k&&k<=todayKey())o.k=k}
  if(!o.k&&/heute/i.test(s))o.k=todayKey();if(!o.k&&/gestern/i.test(s))o.k=ymd(addDays(new Date(),-1));
  const sm=s.match(/Schlaf(?:wert|score|index)\D{0,25}(\d{2,3})/i);if(sm&&+sm[1]<=100)o.sc=+sm[1];
  return o}
document.addEventListener('change',async e=>{if(e.target.id!=='sleepShot'||!e.target.files[0])return;const f=e.target.files[0];e.target.value='';const D=sld();D.msg='Screenshot wird gelesen … beim ersten Mal ca. 10–30 Sekunden.';D.err=false;render();
  try{await loadLib('tess');const w=await Tesseract.createWorker('deu');let r;try{for(const th of [190,130,220]){const {data}=await w.recognize(await sleepPrep(f,th));r=parseSleepShot(data.text);if(r.h!=null)break}}finally{w.terminate()}
    if(r.h==null&&r.sc==null){D.msg='Keine Schlafdauer erkannt. Screenshot von Health › Schlaf (Ansicht „T“) nehmen oder Werte eintippen.';D.err=true}
    else{if(r.h!=null){D.h=String(r.h);D.m=String(r.m||0)}if(r.sc!=null)D.sc=String(r.sc);if(r.k)D.k=r.k;
      D.msg=`Erkannt: ${r.h!=null?r.h+' Std. '+(r.m||0)+' Min.':''}${r.sc!=null?' · Schlafwert '+r.sc:''}${r.k?' · '+fmtDay(r.k):' · Datum bitte prüfen'}. Kurz prüfen, dann Speichern.`;D.err=false}}
  catch(err){D.msg='Texterkennung nicht möglich: '+(err.message||err);D.err=true}render()});
