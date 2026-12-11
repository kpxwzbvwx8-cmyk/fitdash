"use strict";
/* ---------- Fortschrittsfotos mit Protokoll ----------
   Jedes Foto speichert beim Hinzufügen einen Schnappschuss: Gewicht, Trendgewicht, BMI,
   Körperfett und alle Körpermaße zum Fotodatum. Ältere Fotos ohne Schnappschuss werden
   beim Anzeigen aus den gespeicherten Werten rekonstruiert. */
const POSES=[['front','Vorne'],['side','Seite'],['back','Hinten']];
const poseName=p=>(POSES.find(x=>x[0]===p)||[])[1]||'';
function measureAt(n,day){const k=Object.keys(S.body).filter(x=>x<=day&&S.body[x][n]!=null).sort().pop();return k?{k,v:S.body[k][n]}:null}
function trendAt(day){const ks=Object.keys(S.body).filter(k=>k<=day&&S.body[k].weight).sort();let ema=null;ks.forEach(k=>{const r=S.body[k].weight;ema=ema==null?r:ema+0.15*(r-ema)});return ema}
function photoSnap(day){
  const wk=Object.keys(S.body).filter(x=>x<=day&&S.body[x].weight).sort().pop(),w=wk?S.body[wk].weight:null,h=S.profile&&S.profile.height;
  const ms={};(S.settings.measures||[]).forEach(n=>{if(n==='Körperfett')return;const m=measureAt(n,day);if(m&&(parseYmd(day)-parseYmd(m.k))/864e5<=45)ms[n]={v:m.v,k:m.k}});
  const bfm=measureAt('Körperfett',day);let bf=null;
  if(bfm&&(parseYmd(day)-parseYmd(bfm.k))/864e5<=45)bf={v:bfm.v,src:'gemessen'};
  else if(day===todayKey()){const b=bodyFat()[0];if(b)bf={v:Math.round(b.v*10)/10,src:b.method}}
  const tr=trendAt(day);
  return{w,wk,trend:tr!=null?Math.round(tr*10)/10:null,bmi:w&&h?Math.round(w/((h/100)**2)*10)/10:null,bf,ms,at:Date.now()};
}
const snapOf=p=>p.snap||Object.assign(photoSnap(p.date),{late:true});

async function savePhoto(file){
  const day=($('#photoDate')||{}).value||todayKey(),pose=($('#photoPose')||{}).value||'',note=(($('#photoNote')||{}).value||'').trim();
  const data=await shrinkImage(file);
  await idbPut({id:uid(),date:day,data,pose,note,snap:photoSnap(day)});
  await loadPhotos();render();
  const s=photoSnap(day);toast('Foto gespeichert'+(s.w?` · ${fmt1(s.w)} kg protokolliert`:''));
}

function snapRows(s,prev){
  const d=(a,b,dir)=>a!=null&&b!=null&&Math.abs(a-b)>=0.05?` <span class="small ${dCls(a-b,dir)}">${dTxt(a-b)}</span>`:'';
  const rows=[];
  if(s.w!=null)rows.push(['Gewicht',`${fmt1(s.w)} kg${d(s.w,prev&&prev.w,-1)}`,s.wk?`gewogen ${fmtDay(s.wk)}`:'']);
  if(s.trend!=null)rows.push(['Trendgewicht',`${fmt1(s.trend)} kg${d(s.trend,prev&&prev.trend,-1)}`,'geglättet']);
  if(s.bf)rows.push(['Körperfett',`${fmt1(s.bf.v)} %${d(s.bf.v,prev&&prev.bf&&prev.bf.v,-1)}`,s.bf.src]);
  if(s.bmi!=null)rows.push(['BMI',fmt1(s.bmi),'']);
  Object.entries(s.ms||{}).forEach(([n,m])=>rows.push([n,`${fmt1(m.v)} cm${d(m.v,prev&&prev.ms&&prev.ms[n]&&prev.ms[n].v,mDir(n))}`,`gemessen ${fmtDay(m.k)}`]));
  return rows.length?`<div class="list ebal">${rows.map(([l,v,sub])=>`<div><span class="grow">${l}${sub?`<span class="tiny muted">${esc(sub)}</span>`:''}</span><b class="num">${v}</b></div>`).join('')}</div>`:'<span class="muted small">Zu diesem Datum sind keine Körperwerte erfasst.</span>';
}

VIEWS.photos=function(c){
  const sel=c.sel||[],picked=sel.map(id=>PHOTOS.find(p=>p.id===id)).filter(Boolean).sort((x,y)=>x.date.localeCompare(y.date));
  const w=latestWeightAt(todayKey());
  const add=`<div class="panel"><b>Foto hinzufügen</b>
    <div class="rowflex" style="gap:8px;flex-wrap:wrap">
      <label class="field" for="photoDate" style="flex:1;min-width:140px">Datum<input id="photoDate" type="date" max="${todayKey()}" value="${todayKey()}"></label>
      <label class="field" for="photoPose" style="flex:1;min-width:120px">Ansicht<select id="photoPose"><option value="">–</option>${POSES.map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label></div>
    <label class="field" for="photoNote">Notiz (optional)<input id="photoNote" type="text" placeholder="z. B. morgens, nüchtern"></label>
    <label class="btn primary" for="photoInput" style="cursor:pointer">Foto auswählen</label><input id="photoInput" type="file" accept="image/*" hidden>
    <span class="muted tiny">Zum Foto wird automatisch protokolliert: Gewicht${w?` (aktuell ${fmt1(w)} kg)`:''}, Trendgewicht, Körperfett, BMI und deine Körpermaße zu diesem Datum. Fotos bleiben nur auf diesem iPhone und sind nicht im Text-Backup enthalten.</span></div>`;
  let focus='';
  if(picked.length===1){const p=picked[0],s=snapOf(p);
    focus=`<h2>Foto vom ${fmtDay(p.date)}</h2><div class="panel"><img class="photobig" src="${p.data}" alt="Fortschrittsfoto vom ${fmtDay(p.date)}">
      <span class="small">${[poseName(p.pose),p.note?esc(p.note):''].filter(Boolean).join(' · ')}</span>${snapRows(s)}${s.late?'<span class="muted tiny">Nachträglich aus deinen gespeicherten Werten ermittelt.</span>':''}
      <span class="muted tiny">Tipp: Ein zweites Foto antippen, um beide zu vergleichen.</span></div>`}
  else if(picked.length===2){const [a,b]=picked,sa=snapOf(a),sb=snapOf(b);
    focus=`<h2>Vergleich</h2><div class="panel"><div class="compare">${picked.map(p=>`<figure><img src="${p.data}" alt="Fortschrittsfoto vom ${fmtDay(p.date)}"><figcaption>${fmtDay(p.date)}${snapOf(p).w?' · '+fmt1(snapOf(p).w)+' kg':''}</figcaption></figure>`).join('')}</div>
      <span class="muted tiny">${Math.round((parseYmd(b.date)-parseYmd(a.date))/864e5)} Tage dazwischen · Werte vom ${fmtDay(b.date)}, Veränderung gegenüber ${fmtDay(a.date)}</span>${snapRows(sb,sa)}</div>`}
  const grid=PHOTOS.length?`<p class="muted small" style="margin:0">Foto antippen für das Protokoll, zwei antippen zum Vergleichen.</p><div class="photos">${PHOTOS.map(p=>{const s=snapOf(p);return `<button class="${sel.includes(p.id)?'sel':''}" data-a="photoSel" data-id="${p.id}" aria-label="Foto vom ${fmtDay(p.date)}"><img src="${p.data}" alt=""><span>${fmtDay(p.date)}${s.w?' · '+fmt1(s.w)+' kg':''}</span></button>`}).join('')}</div>
    ${sel.length?`<div class="rowflex"><button class="btn sm" data-a="photoClear">Auswahl aufheben</button>${c.confirmDel?`<button class="btn sm danger" data-a="photoDelYes">Wirklich löschen</button>`:`<button class="btn sm danger" data-a="photoDel">${sel.length} löschen</button>`}</div>`:''}`:'<div class="panel muted">Noch keine Fotos.</div>';
  const log=PHOTOS.length?`<h2>Protokoll</h2><div class="panel" style="padding:0"><div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Datum</th><th>Ansicht</th><th>Gewicht</th><th>Trend</th><th>KFA %</th>${(S.settings.measures||[]).filter(n=>n!=='Körperfett').slice(0,3).map(n=>`<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>
    ${PHOTOS.map(p=>{const s=snapOf(p);return `<tr class="click" data-a="photoSel" data-id="${p.id}"><td style="white-space:nowrap">${p.date.slice(8)}.${p.date.slice(5,7)}.${p.date.slice(2,4)}</td><td>${poseName(p.pose)||'–'}</td><td class="num">${s.w!=null?fmt1(s.w):'–'}</td><td class="num">${s.trend!=null?fmt1(s.trend):'–'}</td><td class="num">${s.bf?fmt1(s.bf.v):'–'}</td>${(S.settings.measures||[]).filter(n=>n!=='Körperfett').slice(0,3).map(n=>`<td class="num">${s.ms&&s.ms[n]?fmt1(s.ms[n].v):'–'}</td>`).join('')}</tr>`}).join('')}</tbody></table></div></div>`:'';
  return{title:'Fortschrittsfotos',html:focus+`<h2>Alle Fotos</h2>`+grid+log+add};
};

QA.splice(QA.findIndex(q=>q[0]==='sync'),0,['photo','Foto','Fortschrittsfoto',`<svg class="i" viewBox="0 0 24 24"><path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.5"/></svg>`,'c-body']);
{const _qa=A.qa;A.qa=function(el){if(el.dataset.k==='photo'){closeSheet();goArea('stats','photos');return}return _qa.call(this,el)}}
{const _ps=A.photoSel;A.photoSel=function(el){_ps.call(this,el);window.scrollTo({top:0,behavior:'smooth'})}}
