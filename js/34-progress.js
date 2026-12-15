"use strict";
/* ==========================================================================
   Aktivität › Fortschritt: sauber nach Ebenen
   1. Gesamtgewicht pro Einheit (Summe Gewicht × Wiederholungen aller Arbeitssätze) je Vorlage
   2. Übungen einzeln: Gesamtgewicht oder stärkster Satz (geschätztes 1-Wdh.-Maximum nach Epley)
   3. Alle Trainings: Gesamtgewicht pro Woche
   Aufwärmsätze werden nicht eingetragen und zählen daher nicht mit.
   ========================================================================== */
const PR_RNG=[['3m','3 Monate',91],['6m','6 Monate',182],['1y','1 Jahr',365],['all','Alles',99999]];
const prVol=sets=>sets.filter(s=>s.r>0&&s.w>0).reduce((a,s)=>a+s.w*s.r,0);
const prReps=sets=>sets.filter(s=>s.r>0).reduce((a,s)=>a+ +s.r,0);
const prE1=sets=>{const v=sets.filter(s=>s.r>0&&s.w>0).map(s=>s.w*(1+Math.min(+s.r,12)/30));return v.length?Math.max(...v):null};
const prTop=sets=>{const v=sets.filter(s=>s.r>0&&s.w>0);if(!v.length)return null;return v.reduce((b,s)=>s.w>b.w||(s.w===b.w&&s.r>b.r)?s:b)};
const prLbl=k=>{const d=parseYmd(k);return d.getDate()+'.'+(d.getMonth()+1)+'.'};
const prPct=(a,b)=>b?Math.round((a-b)/b*100):null;
const prSg=v=>v==null?'–':(v>0?'+':v<0?'−':'±')+Math.abs(v)+' %';
const prCls=v=>v==null||v===0?'':v>0?'pos':'neg';
function prKpis(pts,unit,lab){if(!pts.length)return '';const L=pts[pts.length-1],P=pts[pts.length-2],F=pts[0],fmt=v=>unit==='kg'?fmtInt(v):fmt1(v);
  const d1=P?prPct(L.v,P.v):null,d2=pts.length>1?prPct(L.v,F.v):null;
  return `<div class="kpis"><div class="kpi"><b>${fmt(L.v)}</b><span>${unit} ${lab||'letzte Einheit'}</span></div>
    <div class="kpi"><b class="${prCls(d1)}">${prSg(d1)}</b><span>zum letzten Mal</span></div>
    <div class="kpi"><b class="${prCls(d2)}">${prSg(d2)}</b><span>seit ${F.label}</span></div></div>`}
// Große kg-Werte im Diagramm in Tonnen, damit die Achse lesbar bleibt
function prChart(pts,unit){if(unit==='kg'&&pts.length&&Math.max(...pts.map(p=>p.v))>=1000)return lineChart(pts.map(p=>Object.assign({},p,{v:p.v/1000})),'t');return lineChart(pts,unit)}
function progressView(c){
  if(!S.templates.length)return '<p class="muted">Lege zuerst unter Krafttraining eine Vorlage an.</p>';
  if(!S.templates.some(t=>t.id===c.t))c.t=(activeSplit&&activeSplit()&&splitTpls(activeSplit())[0]||S.templates[0]).id;
  const rng=PR_RNG.find(r=>r[0]===c.rng)||PR_RNG[0],from=ymd(addDays(new Date(),-rng[2])),met=c.met==='e1'?'e1':'vol';
  const t=S.templates.find(x=>x.id===c.t),ss=S.sessions.filter(s=>s.templateId===t.id&&s.date>=from).sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts);
  const sesPts=ss.map(s=>({k:s.date,label:prLbl(s.date),v:s.exercises.reduce((a,e)=>a+prVol(e.sets),0)})).filter(p=>p.v>0);
  let h=`<div class="chips">${S.templates.map(x=>`<button class="${x.id===t.id?'on':''}" data-a="pickT" data-t="${x.id}">${esc(x.name)}</button>`).join('')}</div>
    <div class="seg">${PR_RNG.map(r=>`<button class="${r[0]===rng[0]?'on':''}" data-a="prRng" data-v="${r[0]}">${r[1]}</button>`).join('')}</div>`;
  // 1. Einheit
  h+=`<div class="panel chart"><b>Gesamtgewicht pro Einheit · ${esc(t.name)}</b>
    <span class="muted tiny">Alle Arbeitssätze zusammen: Gewicht × Wiederholungen. ${ss.length} ${ss.length===1?'Einheit':'Einheiten'} im Zeitraum.</span>
    ${sesPts.length?prKpis(sesPts,'kg')+prChart(sesPts,'kg'):'<p class="muted small" style="margin:0">Noch keine Einheit mit Gewichten in diesem Zeitraum.</p>'}
    <span class="muted tiny">Steigt, wenn du mehr Gewicht, mehr Wiederholungen oder mehr Sätze schaffst. Mehr oder weniger Sätze als sonst verschieben den Wert entsprechend.</span></div>`;
  // 2. Übungen
  const names=[...t.exercises.map(e=>e.name)];ss.forEach(s=>s.exercises.forEach(e=>{if(e.name&&!names.some(n=>norm(n)===norm(e.name)))names.push(e.name)}));
  h+=`<h2>Übungen</h2><div class="seg">${[['vol','Gesamtgewicht'],['e1','Stärkster Satz']].map(([k,l])=>`<button class="${met===k?'on':''}" data-a="prMet" data-v="${k}">${l}</button>`).join('')}</div>
    <span class="muted tiny">${met==='e1'?'Stärkster Satz = geschätztes Maximum für 1 Wiederholung (Gewicht × (1 + Wdh./30)). Zeigt, ob du stärker wirst, auch wenn sich Gewicht und Wiederholungen gegeneinander verschieben.':'Gewicht × Wiederholungen aller Arbeitssätze der Übung. Bei Übungen ohne Gewicht: Summe der Wiederholungen.'}</span>`;
  h+=names.map((n,i)=>{const rows=ss.map(s=>({s,e:s.exercises.find(e=>norm(e.name)===norm(n))})).filter(x=>x.e&&x.e.sets.some(z=>z.r>0));
    const bw=rows.length&&rows.every(x=>!x.e.sets.some(z=>z.w>0)),unit=bw?'Wdh':'kg';
    const pts=rows.map(({s,e})=>({k:s.date,label:prLbl(s.date),v:bw?prReps(e.sets):met==='e1'?prE1(e.sets):prVol(e.sets)})).filter(p=>p.v!=null&&p.v>0);
    const last=rows.length?rows[rows.length-1].e:null,top=last&&prTop(last.sets),L=pts[pts.length-1],P=pts[pts.length-2],F=pts[0];
    const sub=!pts.length?'noch keine Daten':`${unit==='kg'&&met==='e1'?fmt1(L.v):fmtInt(L.v)} ${unit}${P?` · <span class="${prCls(prPct(L.v,P.v))}">${prSg(prPct(L.v,P.v))}</span> zum letzten Mal`:''}`;
    const body=!pts.length?'<p class="muted small" style="margin:0">In diesem Zeitraum nicht trainiert.</p>':
      `${top?`<span class="small">Letztes Mal bester Satz: <b>${fmt1(top.w)} kg × ${top.r}</b> · ${last.sets.filter(z=>z.r>0).length} Sätze</span>`:''}
       ${pts.length>1?prKpis(pts,met==='e1'&&!bw?'kg':unit,met==='e1'&&!bw?'geschätztes Max.':'letztes Mal'):''}<div class="chart">${prChart(pts,unit)}</div>
       ${F&&pts.length>1?`<span class="muted tiny">Seit ${F.label}: ${prSg(prPct(L.v,F.v))} in ${pts.length} Einheiten.</span>`:''}`;
    return fold('prx'+i,esc(n),sub,body)}).join('');
  // 3. Alle Trainings pro Woche
  const wk={};S.sessions.filter(s=>s.date>=from).forEach(s=>{const g=ymd(weekStart(parseYmd(s.date)));wk[g]=(wk[g]||0)+s.exercises.reduce((a,e)=>a+prVol(e.sets),0)});
  const cw=ymd(weekStart(new Date())),wpts=Object.keys(wk).sort().slice(-26).map(g=>({k:g,label:'KW'+isoWeek(parseYmd(g)),v:wk[g]})).filter(p=>p.v>0),full=wpts.filter(p=>p.k<cw),now=wk[cw]||0;
  h+=`<h2>Alle Trainings</h2><div class="panel chart"><b>Gesamtgewicht pro Woche</b><span class="muted tiny">Alle Einheiten zusammen, unabhängig von der Vorlage. Verglichen werden nur abgeschlossene Wochen.</span>
    ${full.length?prKpis(full,'kg','letzte volle Woche').replace('zum letzten Mal','zur Woche davor'):''}${now?`<span class="small">Diese Woche bisher: <b>${fmtInt(now)} kg</b></span>`:''}${wpts.length?prChart(wpts,'kg'):'<p class="muted small" style="margin:0">Noch keine Trainings in diesem Zeitraum.</p>'}</div>`;
  return h}
Object.assign(A,{prRng(el){cur().rng=el.dataset.v;render()},prMet(el){cur().met=el.dataset.v;render()}});
{const _m=VIEWS.move;VIEWS.move=function(c){const r=_m(c);if((c.seg||'training')==='progress'){r.html=progressView(c);r.sub='Kraftentwicklung'}return r}}
