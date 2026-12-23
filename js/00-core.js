"use strict";
/* Tippfehler in gespeicherten Übungsnamen einmalig korrigieren, bevor irgendetwas geladen wird
   (Vorlagen, Verlauf, laufendes Training, Entwürfe). Weitere Paare einfach in NAME_FIX ergänzen. */
const NAME_FIX=[[/\bWasenmaschine\b/gi,'Wadenmaschine']];
(function(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),v=localStorage.getItem(k);if(!v)continue;let n=v;NAME_FIX.forEach(([re,to])=>{n=n.replace(re,to)});if(n!==v)localStorage.setItem(k,n)}}catch(e){}})();


const APP_VERSION="2.21.2";
/* ---------- Grunddaten ---------- */
const ICON={
  steps:'<svg class="i" viewBox="0 0 24 24"><path d="M8 3c1.7 0 3 2 3 4.5S10 12 8 12s-3-2-3-4.5S6.3 3 8 3zM6 14h4l-.5 4a2 2 0 0 1-3 0zM16 7c1.7 0 3 2 3 4.5S18 16 16 16s-3-2-3-4.5S14.3 7 16 7zM14 18h4l-.5 2.5a2 2 0 0 1-3 0z"/></svg>',
  nutrition:'<svg class="i" viewBox="0 0 24 24"><path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 0-3 3-3 7h3v11"/></svg>',
  workout:'<svg class="i" viewBox="0 0 24 24"><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/></svg>',
  body:'<svg class="i" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="5"/><path d="M8 7v3M12 7v4M16 7v3"/><circle cx="12" cy="13.5" r="0.6"/></svg>',
  supps:'<svg class="i" viewBox="0 0 24 24"><rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.6 9.1l5 5.6"/></svg>'
};
const GOALS={steps:{t:'Schritte'},nutrition:{t:'Ernährung'},workout:{t:'Krafttraining'},body:{t:'Körpermaße'},supps:{t:'Supplements'}};
const NUTR=[['kcal','Kalorien','kcal'],['protein','Protein','g'],['fat','Fett','g'],['carbs','Kohlenhydrate','g'],['fiber','Ballaststoffe','g']];
const STATUS={met:'erreicht',missed:'verfehlt',pending:'läuft noch',nodata:'keine Daten'};
const KEY='fitdash.v1';

const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseYmd=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x};
const todayKey=()=>ymd(new Date());
const weekStart=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const fmtInt=n=>Math.round(n||0).toLocaleString('de-DE');
const fmt1=n=>(Math.round((n||0)*10)/10).toLocaleString('de-DE',{maximumFractionDigits:1});
/* Körpergewicht: bis 2 Nachkommastellen speichern/zeigen (Waagen zeigen oft 92,35) */
const rW=n=>Math.round(Number(n)*100+1e-9)/100;
const fmtW=n=>rW(n||0).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:2});
const fmtWRaw=n=>n==null?'':String(rW(n)).replace('.',',');
const fmtRaw=n=>n==null?'':String(Math.round(n*10)/10).replace('.',',');
const fmtDay=k=>parseYmd(k).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'});
const fmtDayLong=k=>parseYmd(k).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').trim().toLowerCase();
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const $=s=>document.querySelector(s);

// Werte aus dem Kurzbefehl: ohne Tausendertrennung, Komma oder Punkt = Dezimalzeichen (z. B. 285,956)
function parseImportNum(s){
  let str=String(s??'').trim();if(/^-?\d{1,3}([ \u00a0\u202f']\d{3})+([.,]\d+)?(\s|$)/.test(str))str=str.replace(/^(-?[\d \u00a0\u202f'.,]+)/,x=>x.replace(/[ \u00a0\u202f']/g,''));   // 1 068,5
  const m=str.match(/-?\d[\d.,]*/); if(!m) return null;
  let t=m[0].replace(/[.,]$/,'');const lc=t.lastIndexOf(','),ld=t.lastIndexOf('.');
  if(lc>=0&&ld>=0){const dec=lc>ld?',':'.';t=t.split(dec==','?'.':',').join('').replace(dec,'.')}   // 1.068,857 / 1,068.857
  else if(lc>=0)t=(t.match(/,/g).length>1)?t.replace(/,/g,''):t.replace(',','.');                      // 1068,857 = Dezimalkomma
  else if(ld>=0&&(t.match(/\./g).length>1))t=t.replace(/\./g,'');
  const n=parseFloat(t); return isFinite(n)?n:null;
}
// Mengen: Zahlen bleiben Zahlen. Nie über Text gehen, sonst wird 186.666 g (Komma-Zahl) als 186.666 (Tausender) gelesen.
const amtNum=v=>typeof v==='number'?(isFinite(v)?v:null):parseNum(v);
function parseNum(s){
  const m=String(s??'').match(/-?[\d.,]+/); if(!m) return null;
  let t=m[0];
  if(t.includes('.')&&t.includes(',')){
    t=t.lastIndexOf(',')>t.lastIndexOf('.')?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'');
  }else if(t.includes(',')){
    const p=t.split(','); t=p.length===2?t.replace(',','.'):t.replace(/,/g,'');
  }else if(t.includes('.')){
    const p=t.split('.'); if(p.length>2||p[1].length===3) t=t.replace(/\./g,'');
  }
  const n=parseFloat(t); return isFinite(n)?n:null;
}

/* ---------- Speicher ---------- */
const MEASURES_DEFAULT=['Hals','Brust','Taille','Bauch','Hüfte','Oberarm','Oberschenkel','Wade','Körperfett'];
const mUnit=n=>/fett/i.test(n)?'%':'cm';
// Anleitung zum Anlegen des Maßbands, damit immer an derselben Stelle gemessen wird
const MEASURE_HOWTO={
  'Hals':'Knapp unterhalb des Kehlkopfs. Das Band vorne leicht nach unten neigen, Kopf gerade, Blick nach vorn.',
  'Brust':'Auf Höhe der Brustwarzen, unter den Achseln durch. Arme locker hängen lassen, normal ausatmen.',
  'Taille':'An der schmalsten Stelle zwischen unterster Rippe und Beckenknochen, meist ca. 2–3 cm über dem Bauchnabel. Nach normalem Ausatmen, Bauch nicht einziehen.',
  'Bauch':'Genau auf Höhe des Bauchnabels. Entspannt stehen, nach normalem Ausatmen, Bauch nicht einziehen.',
  'Hüfte':'An der breitesten Stelle des Gesäßes. Füße zusammen, Gewicht auf beiden Beinen.',
  'Oberarm':'Rechter Arm, in der Mitte zwischen Schulter und Ellenbogen. Arm locker hängen lassen, nicht anspannen.',
  'Oberschenkel':'Rechtes Bein, an der dicksten Stelle, ca. eine Handbreit unter dem Schritt. Stehend, Gewicht auf beiden Beinen.',
  'Wade':'Rechtes Bein, an der dicksten Stelle der Wade. Stehend, Gewicht auf beiden Beinen.',
  'Körperfett':'Kein Maßband: Wert von Körperfettwaage oder Messung eintragen. Immer gleiche Tageszeit, z. B. morgens nüchtern.'
};
const howto=n=>MEASURE_HOWTO[n]||'Eigenes Maß: Merk dir die Stelle genau (z. B. Abstand zu einem Knochen) und miss immer gleich.';
function defaults(){return{settings:{dashboard:['steps','nutrition','workout','supps','body'],measureGoals:{},stepGoal:10000,stepWeekAvg:10000,nutrition:{},weekly:4,shortcut:'FitDash Sync',bmr:null,theme:'system',proteinPerKg:null,measures:[...MEASURES_DEFAULT]},days:{},body:{},templates:[],sessions:[],supps:[],suppLog:{},notifSent:{},foods:{},foodLog:{},goal:null,demo:false,lastSync:null,recapSeen:null,profile:{name:'',sex:null,height:null,birth:null,targetWeight:null,goalStart:null,pace:0.5},lastBackup:null}}
// Wiederholungen als Bereich, z. B. 6–10
function repRange(e){if(!e)return '';if(e.repsMin!=null)return e.repsMin===e.repsMax?String(e.repsMin):`${e.repsMin}–${e.repsMax}`;return e.reps!=null?String(e.reps):''}
function parseRange(v){const m=String(v??'').match(/(\d+)\s*(?:[-–—\/]|bis|\s)\s*(\d+)/i);
  if(m){let a=+m[1],b=+m[2];if(a>b)[a,b]=[b,a];return{repsMin:Math.max(1,a),repsMax:Math.max(1,b)}}
  const n=parseInt(v);return n>0?{repsMin:n,repsMax:n}:null}
function migrateTemplates(st){(st.templates||[]).forEach(t=>t.exercises.forEach(e=>{if(e.repsMin==null){const n=parseInt(e.reps)||10;e.repsMin=n;e.repsMax=n}delete e.reps}))}
const MY_PLAN="Dienstag – Torso A\n1\tSchrägbank Kurzhantel\t2\t6–10\n2\tLatzug breit\t2\t6–10\n3\tRudern eng am Kabel\t2\t6–10\n4\tButterfly\t2\t8–12\n5\tSeitheben Kabel\t2\t8–12\n6\tReverse Butterfly\t2\t8–12\n7\tBauchpresse\t2\t8–12\n\nMittwoch – Limbs A\n1\tBeinpresse\t2\t6–10\n2\tRückenstrecker, hüftdominant\t2\t8–12\n3\tBeinbeuger\t2\t8–12\n4\tBeinstrecker\t2\t8–12\n5\tWadenmaschine\t2\t8–12\n6\tPreacher Curls\t3\t8–12\n7\tTrizeps Cable Pushdown\t3\t8–12\n\nDonnerstag – Torso B\n1\tT-Bar Rudern\t2\t6–10\n2\tSchrägbank Kurzhantel\t2\t6–10\n3\tLatzug breit\t2\t6–10\n4\tSchulterpresse Maschine\t2\t6–10\n5\tButterfly\t2\t8–12\n6\tSeitheben Kabel\t2\t8–12\n7\tReverse Butterfly\t2\t8–12\n\nSamstag – Limbs B\n1\tBeinbeuger\t2\t8–12\n2\tBeinpresse\t2\t6–10\n3\tRückenstrecker, hüftdominant\t2\t8–12\n4\tBeinstrecker\t2\t8–12\n5\tWadenmaschine\t2\t8–12\n6\tHammercurls am Kabel\t3\t8–12\n7\tTrizeps Overhead Cable Extension\t3\t8–12\n8\tBauchpresse\t2\t8–12";
// Trainingsplan als Text: Überschrift = Einheit, Zeilen = Nr. Übung Sätze Wdh.
function parsePlan(text){
  const out=[];let cur=null;
  for(let line of String(text).split(/\r?\n/)){
    line=line.replace(/\u00a0/g,' ').trim(); if(!line||/^nr\.?(\s|\t|$)/i.test(line)||/^(gesamt|summe)\b/i.test(line)) continue;
    const cols=line.split(/\t+/).map(x=>x.trim()).filter(Boolean);
    let name,sets,reps;
    if(cols.length>=4&&/^\d+$/.test(cols[0])){[,name,sets,reps]=cols}
    else{const m=line.match(/^\d+[.)]?\s+(.+?)\s+(\d+)\s*(?:x|×)?\s+(\d+\s*(?:[-–—]|bis)\s*\d+|\d+)\s*(?:wdh\.?)?$/i);if(m){[,name,sets,reps]=m}}
    if(name&&!cur){cur={name:'Einheit '+(out.length+1),exercises:[]};out.push(cur)}
    if(name&&cur){const r=parseRange(reps);cur.exercises.push({name,sets:Math.max(1,parseInt(sets)||1),...(r||{repsMin:10,repsMax:10})})}
    else if(!/^\d/.test(line)){cur={name:line.replace(/\s+[-–]\s+/,' – '),exercises:[]};out.push(cur)}
  }
  return out.filter(t=>t.exercises.length);
}
/* Progressive Overload: Vorschlag fürs nächste Mal (doppelte Progression) */
const SMALL_EX=/curl|seith|seitl|lateral|trizeps|triceps|fliegend|fly|butterfly|wade|calf|face ?pull|shrug|reverse|kick|abduk|adduk|unterarm|rear|nacken/i;
function histFor(name,exclId){const n=norm(name);return sortedSessions().filter(s=>s.id!==exclId).map(s=>({date:s.date,ex:s.exercises.find(e=>norm(e.name)===n)})).filter(x=>x.ex&&x.ex.sets.some(z=>z.r>0)).slice(0,3)}
function suggestFor(d,name){const h=histFor(name,d.id);if(!h.length)return null;const tg=targetFor(d,name),last=h[0].ex.sets.filter(z=>z.r>0),w=Math.max(...last.map(z=>+z.w||0));
  const top=tg?tg.repsMax:Math.max(...last.map(z=>z.r)),low=tg?tg.repsMin:Math.min(...last.map(z=>z.r)),inc=SMALL_EX.test(name)?1:2.5,work=last.filter(z=>(+z.w||0)>=w-0.01);
  if(!w)return work.every(z=>z.r>=top)?{w:0,kind:'up',txt:`Alle Sätze ${top}+ Wdh.: 1–2 Wdh. mehr oder Zusatzgewicht`}:{w:0,kind:'reps',txt:`Ziel: je 1 Wdh. mehr als letztes Mal`};
  if(work.length&&work.every(z=>z.r>=top))return{w:w+inc,kind:'up',txt:`Letztes Mal überall ${top}+ Wdh. → heute ${fmt1(w+inc)} kg (+${fmt1(inc)})`};
  const stall=h.length>=3&&h.slice(0,3).every(x=>{const ww=Math.max(...x.ex.sets.map(z=>+z.w||0));return Math.abs(ww-w)<0.01})&&(()=>{const reps=h.slice(0,3).map(x=>x.ex.sets.filter(z=>(+z.w||0)>=w-0.01).reduce((a,z)=>a+z.r,0));return reps[0]<=reps[2]})();
  if(stall)return{w:Math.round(w*0.9/inc)*inc,kind:'deload',txt:`3× kein Fortschritt mit ${fmt1(w)} kg → heute leichter (${fmt1(Math.round(w*0.9/inc)*inc)} kg, −10 %), sauber in ${top} Wdh., dann wieder steigern`};
  if(work.some(z=>z.r<low))return{w,kind:'hold',txt:`${fmt1(w)} kg halten, Ziel mind. ${low} Wdh. in jedem Satz`};
  return{w,kind:'reps',txt:`${fmt1(w)} kg halten, je Satz 1 Wdh. mehr (Ziel ${top})`}}
// Ziel-Wiederholungen je Satz für heute (auf dem letzten Mal aufbauen)
function repTargets(d,name,prev,sg){const tg=targetFor(d,name),top=tg?tg.repsMax:null,low=tg?tg.repsMin:null;if(!prev||!prev.length)return [];
  return prev.map(z=>{const r=+z.r||0;if(!sg)return null;if(sg.kind==='up')return low||Math.max(1,r-2);if(sg.kind==='deload')return top||r;if(sg.kind==='hold')return Math.max(low||r,r);return top?Math.min(top,r+1):r+1})}
function lastBox(d,e,i,H,prev,sg){const tg=targetFor(d,e.name),rec=(allRecords().best||{})[norm(e.name)];
  if(!prev||!prev.length)return `<div class="lastbox first"><b>Erstes Mal</b><span class="small">${tg?`Ziel ${tg.sets} × ${repRange(tg)} Wdh. `:''}Wähle ein Gewicht, mit dem du ${tg?tg.repsMax:'die geplanten'} Wiederholungen gerade noch sauber schaffst. Ab dem nächsten Training stehen hier deine Werte und ein Vorschlag.</span></div>`;
  const dt=H.length?H[0].date:null;
  return `<div class="lastbox"><div class="lb-h"><span>Letztes Mal${dt?' · '+fmtDay(dt):''}</span><span>${tg?`Ziel ${repRange(tg)} Wdh.`:''}</span></div>
    <div class="lb-sets">${prev.map(z=>`<span>${+z.w>0?fmt1(z.w)+' kg':'KG'} × <b>${z.r}</b></span>`).join('')}</div>
    ${sg?`<div class="lb-sug sg-${sg.kind}"><span class="grow"><b>${sg.kind==='up'?'↑ Steigern':sg.kind==='deload'?'↓ Entlasten':sg.kind==='hold'?'→ Halten':'→ Mehr Wiederholungen'}</b><span class="small">${esc(sg.txt)}</span></span>${sg.w>0&&e.sets.some(z=>String(z.r||'').trim()===''&&Math.abs((parseNum(z.w)||0)-sg.w)>0.01)?`<button class="btn sm" data-a="sugApply" data-i="${i}" data-w="${sg.w}">${fmt1(sg.w)} kg übernehmen</button>`:''}</div>`:''}</div>`}
function targetFor(d,name){const t=d.templateId&&S.templates.find(x=>x.id===d.templateId);if(!t)return null;const f=t.exercises.find(e=>norm(e.name)===norm(name));if(f)return f;const a=(d.ex||[]).find(x=>x.orig&&norm(x.name)===norm(name));return a?t.exercises.find(e=>norm(e.name)===norm(a.orig)):undefined}
// Energie-Werte, die um den Faktor 1.000 zu groß sind (Komma als Tausender gelesen), zurückrechnen
const KCAL_MAX={active:8000,resting:6000,kcal:15000};
function fixScale(f,v){const mx=KCAL_MAX[f];if(!mx||v==null||!(v>mx*1.5))return v;let r=v;while(r>mx*1.5)r/=1000;return r>=(f==='resting'?500:10)?Math.round(r*1000)/1000:null}   // auch mehrfach falsch skaliert
function repairDays(st){let n=0;Object.values(st.days||{}).forEach(d=>Object.keys(KCAL_MAX).forEach(f=>{if(d[f]!=null){const v=fixScale(f,+d[f]);if(v!==d[f]){if(v==null)delete d[f];else d[f]=v;n++}}}));return n}
function load(){
  try{const raw=localStorage.getItem(KEY);
    if(raw){const s=Object.assign(defaults(),JSON.parse(raw));s.settings=Object.assign(defaults().settings,s.settings);s.profile=Object.assign(defaults().profile,s.profile||{});migrateTemplates(s);if(repairDays(s))try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}if(!s.settings.suppsCardAdded){if(!s.settings.dashboard.includes('supps')){const i=s.settings.dashboard.indexOf('workout');s.settings.dashboard.splice(i>=0?i+1:s.settings.dashboard.length,0,'supps')}s.settings.suppsCardAdded=true}s.supps=s.supps||[];s.suppLog=s.suppLog||{};s.foods=s.foods||{};s.foodLog=s.foodLog||{};if(!s.settings.bodyCardAdded){if(!s.settings.dashboard.includes('body'))s.settings.dashboard.push('body');s.settings.bodyCardAdded=true}s.settings.measureGoals=s.settings.measureGoals||{};if(!s.settings.halsAdded){if(!s.settings.measures.includes('Hals'))s.settings.measures.unshift('Hals');s.settings.halsAdded=true}return s}}catch(e){}
  const d=defaults();seedDemo(d);return d;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function snapNow(){return{stepGoal:S.settings.stepGoal,nutrition:JSON.parse(JSON.stringify(effNutrition()))}}
function upsertDay(k,vals){
  const isNew=!S.days[k]; const d=S.days[k]||(S.days[k]={});
  Object.assign(d,vals);
  if(isNew||k===todayKey()||!d.snap) d.snap=snapNow();
}

function seedDemo(d){
  d.demo=true;
  d.profile={name:'Beispiel',sex:'m',height:182,birth:'1994-05-12',targetWeight:78,goalStart:{date:ymd(addDays(new Date(),-84)),weight:86.1}};
  d.settings.nutrition={kcal:{min:null,max:2300},protein:{min:120,max:null},fiber:{min:25,max:null}};
  const t=new Date(); const snap={stepGoal:10000,nutrition:JSON.parse(JSON.stringify(d.settings.nutrition))};
  for(let i=83;i>=0;i--){
    const k=ymd(addDays(t,-i)); const r=((i*37)%100)/100;
    d.days[k]={steps:Math.round(5600+r*8200),active:Math.round(280+r*380),resting:Math.round(1690+((i*7)%40)),kcal:Math.round(1760+((i*53)%60)*9),
      protein:Math.round(98+((i*29)%45)),fat:Math.round(52+((i*17)%34)),carbs:Math.round(170+((i*41)%110)),fiber:Math.round(17+((i*13)%15)),snap};
  }
  d.days[ymd(t)]={steps:10420,active:512,resting:1702,kcal:1540,protein:104,fat:48,carbs:150,fiber:19,snap};
  const r1=x=>Math.round(x*10)/10;
  for(let i=84;i>=0;i-=2) d.body[ymd(addDays(t,-i))]={weight:r1(82.3+i*0.045+(((i*31)%7)-3)*0.12)};
  for(let i=84;i>=0;i-=14) Object.assign(d.body[ymd(addDays(t,-i))],{Hals:r1(39.5+i*0.008),Brust:r1(103-(84-i)*0.012),Taille:r1(90.5+i*0.05),Bauch:r1(93+i*0.06),'Hüfte':r1(100+i*0.03),Oberarm:r1(36+(84-i)*0.008),Oberschenkel:r1(58.5+i*0.012),Wade:39,'Körperfett':r1(20.5+i*0.035)});
  const tp={id:'demo-push',name:'Push',exercises:[{name:'Bankdrücken',sets:3,repsMin:6,repsMax:8},{name:'Schulterdrücken',sets:3,repsMin:8,repsMax:10},{name:'Dips',sets:3,repsMin:8,repsMax:12},{name:'Trizepsdrücken',sets:3,repsMin:10,repsMax:12}]};
  const tl={id:'demo-pull',name:'Pull',exercises:[{name:'Klimmzüge',sets:3,repsMin:6,repsMax:10},{name:'Langhantelrudern',sets:3,repsMin:8,repsMax:10},{name:'Bizepscurls',sets:3,repsMin:10,repsMax:12}]};
  const tb={id:'demo-legs',name:'Beine',exercises:[{name:'Kniebeugen',sets:4,repsMin:5,repsMax:8},{name:'Rumänisches Kreuzheben',sets:3,repsMin:6,repsMax:10},{name:'Beinpresse',sets:3,repsMin:10,repsMax:12},{name:'Wadenheben',sets:4,repsMin:12,repsMax:15}]};
  d.templates=[tp,tl,tb];
  const base={'Bankdrücken':55,'Schulterdrücken':27.5,'Dips':0,'Trizepsdrücken':17.5,'Klimmzüge':0,'Langhantelrudern':45,'Bizepscurls':10,'Kniebeugen':70,'Rumänisches Kreuzheben':60,'Beinpresse':100,'Wadenheben':50};
  const inc={'Bankdrücken':1.25,'Schulterdrücken':0.6,'Trizepsdrücken':0.5,'Langhantelrudern':1,'Bizepscurls':0.3,'Kniebeugen':1.8,'Rumänisches Kreuzheben':1.5,'Beinpresse':3,'Wadenheben':1.2};
  const rot=[tp,tl,tb]; let n=0;
  for(let w=11;w>=0;w--){
    const ws=addDays(weekStart(t),-7*w); const offs=w%2?[0,2,4]:[0,1,3,5];
    offs.forEach(off=>{const date=addDays(ws,off); if(date>t) return; const tmpl=rot[n%3];
      d.sessions.push({id:'demo-s'+n,ts:date.getTime(),date:ymd(date),templateId:tmpl.id,title:tmpl.name,
        exercises:tmpl.exercises.map(e=>({name:e.name,sets:Array.from({length:e.sets},(_,j)=>({w:base[e.name]?Math.round((base[e.name]+(11-w)*(inc[e.name]||0))*2)/2:0,r:Math.max(e.repsMax-(j===e.sets-1?1:0),1)}))}))});
      n++;});
  }
  d.lastSync=Date.now()-1000*60*42;
}

let S=load();

/* ---------- Auswertung ---------- */
const isSet=t=>t&&(t.min!=null||t.max!=null);
const isMet=(t,v)=>!((t.min!=null&&v<t.min)||(t.max!=null&&v>t.max));
function stepGoalFor(k){const d=S.days[k];return(k!==todayKey()&&d&&d.snap&&d.snap.stepGoal)?d.snap.stepGoal:S.settings.stepGoal}
function targetsFor(k){const d=S.days[k];return(k!==todayKey()&&d&&d.snap&&d.snap.nutrition)?d.snap.nutrition:effNutrition()}
function stepsStatus(k){
  const isT=k===todayKey(),d=S.days[k];
  if(!d||d.steps==null) return isT?'pending':'nodata';
  if(d.steps>=stepGoalFor(k)) return 'met';
  return isT?'pending':'missed';
}
const hasNutr=d=>d&&NUTR.some(([k])=>(d[k]||0)>0);
function nutrStatus(k){
  const isT=k===todayKey(),tg=targetsFor(k),act=NUTR.filter(([n])=>isSet(tg[n]));
  if(!act.length) return 'nodata';
  const d=S.days[k]; if(!hasNutr(d)) return isT?'pending':'nodata';
  if(act.every(([n])=>isMet(tg[n],d[n]||0))) return 'met';
  if(isT) return act.some(([n])=>tg[n].max!=null&&(d[n]||0)>tg[n].max)?'missed':'pending';
  return 'missed';
}
function nutrientStatus(t,v){if(!isSet(t))return 'nodata';if(isMet(t,v))return 'met';if(t.max!=null&&v>t.max)return 'missed';return 'pending'}
/* Splits: Gruppen von Einheiten. Wochenziel entweder feste Anzahl oder "Split einmal komplett" */
function splits(){if(!S.splits){S.splits=[];if(S.templates.length){S.splits.push({id:uid(),name:'Torso / Limbs',ids:S.templates.map(t=>t.id)});S.settings.activeSplit=S.splits[0].id;S.settings.weeklyMode=S.settings.weeklyMode||'split'}save()}
  S.splits.forEach(x=>x.ids=x.ids.filter(id=>S.templates.some(t=>t.id===id)));return S.splits}
const activeSplit=()=>splits().find(x=>x.id===S.settings.activeSplit)||null;
const splitTpls=sp=>sp?sp.ids.map(id=>S.templates.find(t=>t.id===id)).filter(Boolean):[];
const unlisted=()=>S.templates.filter(t=>!splits().some(x=>x.ids.includes(t.id)));
const splitMode=()=>S.settings.weeklyMode==='split'&&activeSplit()&&activeSplit().ids.length>0;
function woCtx(){const ws=weekStart(new Date()),weekSess=S.sessions.filter(x=>x.date>=ymd(ws)&&x.date<ymd(addDays(ws,7))).sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts);
  const n=nextTraining(),sug=n&&(n.today||n.next),done=new Set(weekSess.map(x=>x.templateId).filter(Boolean)),lastOf=id=>sortedSessions().find(x=>x.templateId===id);
  const topSet=e=>{const ok=e.sets.filter(x=>x.r>0);if(!ok.length)return '';const b=ok.reduce((a,x)=>e1rm(x.w,x.r)>e1rm(a.w,a.r)?x:a);return b.w>0?`${fmt1(b.w)} kg × ${b.r}`:`${b.r} Wdh.`};
  const tag=tp=>done.has(tp.id)?'<span class="chip st-met">diese Woche erledigt</span>':n&&n.today&&n.today.id===tp.id?'<span class="chip st-pending">heute laut Plan</span>':sug&&sug.id===tp.id?'<span class="chip st-nodata">als Nächstes</span>':'';
  const card=tp=>{const last=lastOf(tp.id);return `<div class="tcard${done.has(tp.id)?' done':''}">${tag(tp)}<b class="tname">${esc(tp.name)}</b>
    <span class="muted small">${tp.exercises.length} Übungen · zuletzt ${last?fmtDay(last.date):'noch nie'}</span>
    <div class="tex">${tp.exercises.slice(0,7).map(e=>{const pe=last&&last.exercises.find(x=>norm(x.name)===norm(e.name));return `<div><span class="grow">${esc(e.name)}</span><span class="tiny muted num">${pe&&topSet(pe)?topSet(pe):e.sets+' × '+repRange(e)}</span></div>`}).join('')}${tp.exercises.length>7?`<div class="muted tiny">+ ${tp.exercises.length-7} weitere</div>`:''}</div>
    <div class="btnrow"><button class="btn primary" data-a="startSession" data-id="${tp.id}">Jetzt trainieren</button><button class="btn" data-a="push" data-v="template" data-id="${tp.id}">Details</button></div></div>`};
  return{ws,cnt:wCount(ws),t:wTarget(),weekSess,n,sug,done,lastOf,topSet,tag,card}}
function wTarget(){return splitMode()?activeSplit().ids.length:S.settings.weekly}
function wCount(ws){if(!splitMode())return weekCount(ws);const s=ymd(ws),e=ymd(addDays(ws,7)),ids=activeSplit().ids;return new Set(S.sessions.filter(x=>x.date>=s&&x.date<e&&ids.includes(x.templateId)).map(x=>x.templateId)).size}
function weekCount(ws){const s=ymd(ws),e=ymd(addDays(ws,7));return S.sessions.filter(x=>x.date>=s&&x.date<e).length}
function weekStatus(ws){
  const c=wCount(ws); if(c>=wTarget()) return 'met';
  const now=new Date(); if(ws>now) return 'nodata';
  return addDays(ws,7)>now?'pending':'missed';
}
const chip=s=>`<span class="chip st-${s}">${STATUS[s]}</span>`;
const bar=(p,cls='',big=false)=>`<div class="bar${big?' big':''}"><i class="${cls}" style="width:${Math.max(0,Math.min(1,isFinite(p)?p:0))*100}%"></i></div>`;
const targetText=(t,u)=>!isSet(t)?'Kein Ziel festgelegt':(t.min!=null&&t.max!=null)?`Ziel: ${fmt1(t.min)}–${fmt1(t.max)} ${u}`:t.min!=null?`Ziel: mind. ${fmt1(t.min)} ${u}`:`Ziel: max. ${fmt1(t.max)} ${u}`;
const sortedSessions=()=>[...S.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
const setsSummary=sets=>sets.map(s=>`${fmt1(s.w)} kg × ${s.r}`).join(', ');

/* ---------- Energiebilanz & Wochenbewertung ---------- */
const KCAL_PER_KG=7700;
const WD=['Mo','Di','Mi','Do','Fr','Sa','So'];
const kc=(f,v)=>{v=+v||0;return v>KCAL_MAX[f]*1.5?0:v};
/* Energie-Check: Aktivenergie von Uhren ist im Schnitt deutlich zu hoch (Meta-Analyse Apple Watch: ~28 % Fehler,
   Überschätzung steigt mit Körperfett). Plausibilität: Schritte + Krafttraining + Alltagsbewegung, später Abgleich mit der Waage. */
function actExpected(k){const w=latestWeight(),b=curBMR();if(!w)return null;const d=S.days[k]||{},kg=w.v,sess=S.sessions.filter(x=>x.date===k).length;
  return Math.round((d.steps||0)/1000*0.5*kg+sess*3*kg+(b?b*0.08:150))}
function energyCheck(){const keys=Array.from({length:14},(_,i)=>ymd(addDays(new Date(),-1-i))).filter(k=>S.days[k]&&kc('active',S.days[k].active)>0&&!activeImplausible(S.days[k],k));
  if(keys.length<5)return{few:true,n:keys.length};const meas=keys.reduce((a,k)=>a+kc('active',S.days[k].active),0)/keys.length,exp=keys.reduce((a,k)=>a+(actExpected(k)||0),0)/keys.length;
  const ratio=exp?meas/exp:1,rt=realTdeeRaw(),b=curBMR();let calib=null;
  if(rt&&b){const restU=Math.min(avgOf(keys,d=>kc('resting',d.resting))?.v||b,b*1.15),needAct=rt.tdee-restU;calib=Math.max(0.3,Math.min(1.2,needAct/meas))}
  return{n:keys.length,meas:Math.round(meas),exp:Math.round(exp),ratio,calib,rt}}
let _calibUsed=false;
function actFactor(){_calibUsed=false;const m=S.settings.actMode||'auto';if(m==='raw')return 1;if(m==='fix')return (S.settings.actPct||80)/100;
  const c=energyCheck();if(c.few)return 0.8;if(c.calib!=null){_calibUsed=true;return c.calib}return Math.min(1,Math.max(0.5,(c.exp*1.25)/c.meas))}
let _af=null,_afT=0;const AF=()=>{if(Date.now()-_afT>2000){_af=actFactor();_afT=Date.now()}return _af};
const kcA=v=>Math.round(kc('active',v)*AF());
// Verbrauch aus Bewegung: Gehen ≈ 0,5 kcal je kg und 1.000 Schritte, Krafttraining ≈ 3 kcal je kg pro Einheit (ca. 60 Min.)
const STEP_KCAL_PER_KG=0.5,TRAIN_KCAL_PER_KG=3,TEF_SHARE=0.1;
// Verdauung (thermischer Effekt, ca. 10 % der Zufuhr) steckt nicht in Ruhe- und Aktivenergie von Apple Health.
// Ist die Aktivenergie mit der Waage abgeglichen, ist sie dort schon enthalten und wird nicht extra gezählt.
function tefOn(){AF();return !_calibUsed}
// Aktive Energie eines Tages: gemessen (Apple Health, gewertet), sonst geschätzt aus Schritten und gebuchtem Training
// Unplausibel hohe Health-Werte (z. B. mehrere Tage aufsummiert) werden ignoriert und geschätzt
function activeImplausible(d,k){const v=kc('active',d.active),e=k?actExpected(k):null;return v>Math.max(1500,(e||0)*2.5)}
function activeFor(d,k){if(d&&kc('active',d.active)>0){if(!activeImplausible(d,k))return{v:kcA(d.active),src:'health'};const e=k?actExpected(k):null;if(e)return{v:e,src:'est',bad:kc('active',d.active)}}
  if(!k)return{v:0,src:'none'};const has=(d&&d.steps>0)||S.sessions.some(x=>x.date===k),e=has?actExpected(k):null;
  return e?{v:e,src:'est'}:{v:0,src:'none'}}
// Eine Quelle für den Tagesverbrauch: Ruhe (Health, begrenzt auf Formel +15 %, sonst Formel) + Aktivität + Verdauung
function energyParts(d,k,eaten){d=d||{};const b=curBMR(),r0=kc('resting',d.resting),cap=b?Math.round(b*1.15):null,rest=r0>0?(cap?Math.min(r0,cap):r0):(b||0);
  const a=activeFor(d,k),kcal=eaten!=null?eaten:(d.kcal||0),tef=tefOn()&&kcal>0?Math.round(kcal*TEF_SHARE):0;
  return{rest,restSrc:r0>0?(cap&&r0>cap?'capped':'health'):'formula',restRaw:r0,act:a.v,actSrc:a.src,tef,total:rest+a.v+tef}}
function burnedFor(d,k,eaten){if(!d&&!k)return 0;return energyParts(d,k,eaten).total}
function restingMissing(keys){return !curBMR()&&keys.some(k=>hasNutr(S.days[k])&&!(S.days[k].resting>0))}
// Ernährung des Tages: Tagebuch, sonst Werte aus dem Sync (eine Quelle für Startseite und Ernährung)
function dayFood(k){const T=foodTotals(k),d=S.days[k]||{},ext=!T.kcal&&d.kcal>0&&d.nutrSrc!=='app';
  if(ext)['kcal','protein','fat','carbs','fiber'].forEach(x=>T[x]=d[x]||0);return Object.assign(T,{ext})}
function kcalRef(tg){return tg.kcal?(tg.kcal.max??tg.kcal.min):null}

function deficitRows(ws){
  return Array.from({length:7},(_,i)=>{const k=ymd(addDays(ws,i)),d=S.days[k],T=dayFood(k),has=T.kcal>0,b=d||has?burnedFor(d,k,T.kcal):null;
    return{k,eaten:has?T.kcal:null,burned:b,def:has?b-T.kcal:null}});
}
const defText=v=>v==null?'–':(v>=0?'':'+')+fmtInt(Math.abs(v));      // Defizit positiv, Überschuss mit +
const defCls=v=>v==null?'':v>=0?'pos':'neg';
function avgWeight(from,to){const v=Object.entries(S.body).filter(([k,b])=>k>=from&&k<to&&b.weight).map(([,b])=>b.weight);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
function weekSummary(ws){
  const tk=todayKey(),keys=Array.from({length:7},(_,i)=>ymd(addDays(ws,i))),past=keys.filter(k=>k<=tk),en=S.settings.dashboard;
  const parts=[];
  if(en.includes('steps')&&S.settings.stepWeekAvg){const w=weekSteps(ws);if(w.sum>0)parts.push({t:'Schritte Ø',met:Math.round(w.done?w.weekAvg:w.avg),ev:S.settings.stepWeekAvg,r:Math.min((w.done?w.weekAvg:w.avg)/S.settings.stepWeekAvg,1),txt:`Ø ${fmtInt(w.done?w.weekAvg:w.avg)} von ${fmtInt(S.settings.stepWeekAvg)}`})}
  if(en.includes('steps')){const st=past.map(stepsStatus),met=st.filter(x=>x==='met').length,ev=st.filter(x=>x==='met'||x==='missed').length;parts.push({t:'Schritte',met,ev,r:ev?met/ev:null,txt:`${met} von ${ev} Tagen`})}
  if(en.includes('nutrition')){const st=past.map(nutrStatus),met=st.filter(x=>x==='met').length,ev=st.filter(x=>x==='met'||x==='missed').length;parts.push({t:'Ernährung',met,ev,r:ev?met/ev:null,txt:`${met} von ${ev} Tagen`})}
  if(en.includes('workout')){const c=wCount(ws),t=wTarget();parts.push({t:'Krafttraining',met:c,ev:t,r:Math.min(c/t,1),txt:`${c} von ${t} Einheiten`})}
  const rs=parts.filter(p=>p.r!=null),score=rs.length?Math.round(rs.reduce((a,p)=>a+p.r,0)/rs.length*100):null;
  const rows=deficitRows(ws),dd=rows.filter(r=>r.def!=null),total=dd.reduce((a,r)=>a+r.def,0);
  const wNow=avgWeight(keys[0],ymd(addDays(ws,7))),wPrev=avgWeight(ymd(addDays(ws,-7)),keys[0]);
  return{ws,keys,parts,score,rows,defDays:dd.length,defTotal:dd.length?total:null,defAvg:dd.length?total/dd.length:null,wNow,wPrev,wDelta:(wNow!=null&&wPrev!=null)?wNow-wPrev:null};
}
const scoreCls=x=>x==null?'st-nodata':x>=85?'sc-good':x>=65?'sc-ok':x>=40?'sc-warn':'sc-bad';
const scoreText=x=>x==null?'Noch keine Bewertung':x>=85?'Sehr gute Woche':x>=65?'Gute Woche':x>=40?'Solide, mit Luft nach oben':'Schwache Woche';
function isoWeek(d){const x=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=x.getUTCDay()||7;x.setUTCDate(x.getUTCDate()+4-day);const y0=new Date(Date.UTC(x.getUTCFullYear(),0,1));return Math.ceil(((x-y0)/864e5+1)/7)}
const weekLabel=ws=>`KW ${isoWeek(ws)}`;
const weekRange=ws=>`${ws.toLocaleDateString('de-DE',{day:'numeric',month:'short'})} – ${addDays(ws,6).toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'})}`;
/* Wöchentlicher Check-in: Waage, Umfang, Ernährung, Training, Empfehlung */
function protLeft(T,tg,k){const pT=tg.protein&&tg.protein.min;if(!pT||k!==todayKey())return '';const left=Math.round(pT-(T.protein||0));if(left<=0)return '<span class="small pos">Protein-Ziel heute erreicht ✓</span>';
  const h=new Date().getHours(),meals=h<10?4:h<14?3:h<18?2:1;
  return `<span class="small">Noch <b>${fmtInt(left)} g Protein</b> offen${meals>1&&left>=40?` · ca. ${fmtInt(left/meals)} g pro Mahlzeit bei ${meals} Mahlzeiten`:''}. ${left>60&&h>=18?'Tipp: Skyr, Magerquark, Hähnchen oder ein Shake.':''}</span>`}
function volWarn(){const ws=weekStart(new Date()),v4=volume(ymd(addDays(ws,-28)),ymd(ws)),used=new Set(S.templates.flatMap(t=>t.exercises.map(e=>muscleOf(e.name))));
  if(S.sessions.filter(x=>x.date>=ymd(addDays(ws,-28))).length<4)return[];const out=[];
  const lo=[],hi=[];used.forEach(m=>{if(m==='Sonstige')return;const a=(v4[m]||0)/4;if(a<8)lo.push(`${m} ${fmt1(a)}`);else if(a>22)hi.push(`${m} ${fmt1(a)}`)});
  if(lo.length)out.push(['tip','Wenig Trainingsvolumen',`Ø Sätze pro Woche (4 Wochen): ${lo.join(' · ')}. Für Muskelaufbau sind ca. 10–20 üblich, z. B. 1–2 Sätze mehr pro Einheit.`]);
  if(hi.length)out.push(['warn','Sehr viel Trainingsvolumen',`Ø Sätze pro Woche: ${hi.join(' · ')}. Über ca. 20 steigt das Erholungsrisiko, ohne dass es mehr bringt.`]);return out}
function checkinHtml(ws){const s0=ymd(ws),e0=ymd(addDays(ws,6)),tr=weightTrend(400),at=k=>{const t=tr.filter(x=>x.k<=k);return t.length?t[t.length-1].ema:null};
  const wEnd=at(e0),wStart=at(ymd(addDays(ws,-1))),dW=wEnd!=null&&wStart!=null?wEnd-wStart:null;
  const wn=['Bauch','Taille'].find(m=>mEntries(m).length),me=wn?mEntries(wn):[],mIn=me.filter(x=>x.k>=s0&&x.k<=e0),mPrev=me.filter(x=>x.k<s0),dM=mIn.length&&mPrev.length?mIn[mIn.length-1].v-mPrev[mPrev.length-1].v:null;
  const keys=Array.from({length:7},(_,i)=>ymd(addDays(ws,i))).filter(k=>hasNutr(S.days[k])),tg=effNutrition(),avg=f=>keys.length?keys.reduce((a,k)=>a+(S.days[k][f]||0),0)/keys.length:null;
  const kc0=avg('kcal'),pr=avg('protein'),kT=tg.kcal&&(tg.kcal.max??tg.kcal.min),pT=tg.protein&&tg.protein.min,c=wCount(ws),t=wTarget(),pl=planStatus();
  const sg=x=>(x>0?'+':x<0?'−':'±')+fmt1(Math.abs(x));
  const recs=[];
  if(!mIn.length)recs.push(['warn',`${wn||'Bauchumfang'} diese Woche nicht gemessen`,'Miss einmal pro Woche morgens nüchtern auf Nabelhöhe. Ohne Umfang kann FitDash Fett und Muskeln auf der Waage nicht auseinanderhalten.']);
  if(kT&&kc0&&keys.length>=4&&kc0>kT*1.08)recs.push(['warn','Kalorien über dem Ziel',`Ø ${fmtInt(kc0)} statt ${fmtInt(kT)} kcal. Das bremst den Plan stärker als jede Anpassung.`]);
  if(pT&&pr!=null&&keys.length>=4&&pr<pT*0.9)recs.push(['warn','Protein zu niedrig',`Ø ${fmtInt(pr)} g statt ${fmtInt(pT)} g. Für Muskelerhalt und -aufbau das Wichtigste nach den Kalorien.`]);
  if(c<t)recs.push(['tip','Training nicht komplett',`${c} von ${t} Einheiten.`]);
  volWarn().slice(0,3).forEach(x=>recs.push(x));
  if(keys.length<4)recs.push(['tip','Wenig getrackt',`Nur ${keys.length} Tage mit Ernährung. Je vollständiger, desto genauer werden Verbrauch und Plan.`]);
  const plv=pl&&!pl.pending&&!pl.paused?pl.level:null,verdict=plv==='danger'?['bad','Tempo gesundheitlich zu hoch: Kalorien erhöhen (Plan → Neu justieren).']:plv==='behind'&&pl.rec==='catchup'&&!recs.some(r=>r[1].startsWith('Kalorien'))?['warn','Hinter dem Plan, obwohl die Ernährung passt: Neu justieren ist sinnvoll.']:plv==='behind'?['warn','Hinter dem Plan. Erst Ernährung und Tracking sauber halten, dann neu justieren.']:recs.some(r=>r[0]==='warn')?['warn','Ein paar Punkte verbessern, sonst weiter so.']:['good','Alles im Rahmen. Weiter so, nichts ändern.'];
  return `<div class="panel ckin"><b>Wochen-Check-in</b>
    <div class="kpis"><div class="kpi"><b class="${dW==null?'':dW<0?'pos':''}">${dW==null?'–':sg(dW)}</b><span>kg Trend</span></div><div class="kpi"><b class="${dM==null?'':dM<0?'pos':dM>0?'neg':''}">${dM==null?'–':sg(dM)}</b><span>cm ${esc(wn||'Bauch')}</span></div><div class="kpi"><b>${c}/${t}</b><span>Trainings</span></div></div>
    <div class="kpis"><div class="kpi"><b>${kc0?fmtInt(kc0):'–'}</b><span>Ø kcal${kT?' (Ziel '+fmtInt(kT)+')':''}</span></div><div class="kpi"><b>${pr!=null?fmtInt(pr)+' g':'–'}</b><span>Ø Protein${pT?' (Ziel '+fmtInt(pT)+')':''}</span></div></div>
    <div class="iss iss-${verdict[0]}"><i class="isd"></i><span class="grow"><b>${verdict[0]==='good'?'Empfehlung: weiter so':'Empfehlung'}</b><span class="small">${verdict[1]}</span></span></div>
    ${recs.map(([sv,t2,x])=>`<div class="iss iss-${sv}"><i class="isd"></i><span class="grow"><b>${esc(t2)}</b><span class="small">${esc(x)}</span></span></div>`).join('')}
    <div class="btnrow">${!mIn.length?'<button class="btn sm" data-a="push" data-v="body">Umfang eintragen</button>':''}${plv&&plv!=='on'&&plv!=='warm'?'<button class="btn sm" data-a="push" data-v="planAdjust">Neu justieren</button>':''}</div></div>`}
function weekSummaryHtml(sm){
  const kg=sm.defTotal!=null?sm.defTotal/KCAL_PER_KG:null;
  return `<div class="panel"><div class="score"><span class="big ${scoreCls(sm.score)}">${sm.score==null?'–':sm.score+' %'}</span><div><b>${scoreText(sm.score)}</b><br><span class="muted small">Durchschnitt deiner Ziele</span></div></div>
    ${sm.parts.map(p=>`<div style="display:flex;flex-direction:column;gap:4px"><div class="rowflex"><span>${p.area?`<span class="gdot sm a-${p.area}"></span>`:''}${p.t}</span><span class="num muted">${p.txt}</span></div>${p.r==null?'<span class="tiny muted">noch nicht bewertbar</span>':bar(p.r,p.r>=0.85?'good':p.r>=0.4?'':'bad')}</div>`).join('')}</div>
    <div class="panel"><b>Kaloriendefizit</b><div class="kpis">
      <div class="kpi"><b class="${defCls(sm.defTotal)}">${defText(sm.defTotal)}</b><span>kcal ${sm.defTotal!=null&&sm.defTotal<0?'Überschuss':'Defizit'} Woche</span></div>
      <div class="kpi"><b class="${defCls(sm.defAvg)}">${defText(sm.defAvg)}</b><span>kcal Ø pro Tag</span></div>
      <div class="kpi"><b>${kg==null?'–':fmt1(Math.abs(kg))}</b><span>kg Fett ${kg!=null&&kg<0?'zugelegt':'entspricht'}*</span></div></div>
      <span class="muted tiny">Aus ${sm.defDays} Tag${sm.defDays===1?'':'en'} mit Ernährungsdaten. *Faustregel: 7.700 kcal ≈ 1 kg Körperfett.</span>
      ${restingMissing(sm.keys)?'<span class="small st-pending">Grundumsatz fehlt. Ergänze Größe, Geburtsjahr und Geschlecht im Profil, sonst zählt nur die aktive Energie.</span>':''}</div>
    <div class="panel"><b>Gewicht</b><div class="kpis">
      <div class="kpi"><b>${sm.wNow==null?'–':fmt1(sm.wNow)}</b><span>kg Ø diese Woche</span></div>
      <div class="kpi"><b>${sm.wPrev==null?'–':fmt1(sm.wPrev)}</b><span>kg Ø Vorwoche</span></div>
      <div class="kpi"><b class="${sm.wDelta==null?'':sm.wDelta<=0?'pos':'neg'}">${sm.wDelta==null?'–':(sm.wDelta>0?'+':'')+fmt1(sm.wDelta)}</b><span>kg Veränderung</span></div></div></div>`;
}
function deficitTable(rows,clickable){
  const dd=rows.filter(r=>r.def!=null),tot=dd.reduce((a,r)=>a+r.def,0),te=dd.reduce((a,r)=>a+r.eaten,0),tb=dd.reduce((a,r)=>a+r.burned,0),n=dd.length;
  return `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Tag</th><th>Gegessen</th><th>Verbrannt</th><th>Defizit</th></tr></thead><tbody>
    ${rows.map((r,i)=>`<tr${clickable?` class="click" data-a="day" data-k="${r.k}"`:''}><td>${WD[i]} <span class="muted small">${parseYmd(r.k).getDate()}.</span></td><td>${r.eaten==null?'–':fmtInt(r.eaten)}</td><td${r.eaten==null&&r.burned!=null?' class="muted"':''}>${r.burned==null?'–':fmtInt(r.burned)}</td><td class="${defCls(r.def)}">${defText(r.def)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Ø / Tag</td><td>${n?fmtInt(te/n):'–'}</td><td>${n?fmtInt(tb/n):'–'}</td><td class="${defCls(n?tot/n:null)}">${n?defText(tot/n):'–'}</td></tr>
    <tr><td>Woche</td><td>${n?fmtInt(te):'–'}</td><td>${n?fmtInt(tb):'–'}</td><td class="${defCls(n?tot:null)}">${n?defText(tot):'–'}</td></tr></tfoot></table></div>
    ${n?(()=>{const kg=tot/KCAL_PER_KG,loss=kg>=0,g=Math.abs(kg)*1000;
      const tk=todayKey(),open=rows.some(r=>r.k>tk||r.k===tk),proj=open&&n?tot/n*7/KCAL_PER_KG:null;
      return `<div class="fatbox ${loss?'loss':'gain'}"><span class="fatico" aria-hidden="true">${loss?'↓':'↑'}</span><span class="grow"><span class="tiny muted">Geschätzt ${loss?'verbranntes':'zugelegtes'} Körperfett${open?' bisher':''}</span>
        <b class="num">≈ ${g<1000?fmtInt(g)+' g':fmt1(Math.abs(kg))+' kg'}</b>
        ${proj!=null&&Math.abs(proj-kg)>0.005?`<span class="tiny muted">Bei gleichem Ø bis Sonntag: ≈ ${Math.abs(proj)<1?fmtInt(Math.abs(proj)*1000)+' g':fmt1(Math.abs(proj))+' kg'}</span>`:''}</span></div>`})():''}
    ${rows.some(r=>r.eaten==null&&r.burned!=null&&r.k<todayKey())?'<span class="muted tiny"><b>Tage ohne Essen</b> zeigen nur den Verbrauch (grau). Ein Defizit lässt sich erst berechnen, wenn für den Tag gegessene Kalorien da sind, aus deinem Tagebuch oder aus Health (Kurzbefehl Teil 4, letzte 7 Tage). Sie zählen nicht in Ø und Woche.</span>':''}
    <span class="muted tiny">Verbrannt = Ruheenergie + Aktivität + Verdauung. Positive Zahl = Defizit, „+“ = Überschuss. Körperfett geschätzt mit 7.700 kcal ≈ 1 kg; die Waage schwankt zusätzlich durch Wasser.</span>`;
}
function allWeeks(){
  const keys=[...Object.keys(S.days).filter(k=>hasNutr(S.days[k])||S.days[k].steps),...S.sessions.map(s=>s.date),...Object.keys(S.body)].sort();
  if(!keys.length) return [];
  const out=[];for(let ws=weekStart(new Date());ymd(ws)>=ymd(weekStart(parseYmd(keys[0])));ws=addDays(ws,-7)) out.push(ws);
  return out;
}

/* ---------- Zeitreihen ---------- */
const PER_LIMIT={week:12,month:12,year:20};
function groupKey(k,per){return per==='week'?ymd(weekStart(parseYmd(k))):per==='month'?k.slice(0,7):k.slice(0,4)}
function groupLabel(g,per){if(per==='week')return 'KW'+isoWeek(parseYmd(g));if(per==='month'){const[y,m]=g.split('-');return new Date(y,m-1,1).toLocaleDateString('de-DE',{month:'short'})+' '+y.slice(2)}return g}
function series(entries,per){
  const g={};entries.forEach(({k,v})=>{if(v==null||!isFinite(v))return;const key=groupKey(k,per);(g[key]=g[key]||[]).push(v)});
  return Object.keys(g).sort().slice(-PER_LIMIT[per]).map(key=>({g:key,label:groupLabel(key,per),v:g[key].reduce((a,b)=>a+b,0)/g[key].length,n:g[key].length}));
}
function lineChart(pts,unit){
  if(!pts.length) return '<p class="muted small" style="margin:0">Noch keine Daten für diesen Zeitraum.</p>';
  const W=340,H=180,pl=38,pr=14,pt=18,pb=24;
  let mn=Math.min(...pts.map(p=>p.v)),mx=Math.max(...pts.map(p=>p.v));
  if(mx-mn<1){mn-=0.5;mx+=0.5}const padv=(mx-mn)*0.12;mn-=padv;mx+=padv;
  const x=i=>pts.length===1?(pl+W-pr)/2:pl+i*(W-pl-pr)/(pts.length-1),y=v=>pt+(H-pt-pb)*(1-(v-mn)/(mx-mn));
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlauf in ${unit}">`;
  [mn+padv,(mn+mx)/2,mx-padv].forEach(v=>{s+=`<line class="grid" x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl-5}" y="${y(v)+3}" text-anchor="end">${fmt1(v)}</text>`});
  const path=pts.map((p,i)=>`${i?'L':'M'}${x(i)},${y(p.v)}`).join('');
  if(pts.length>1) s+=`<path class="ar" d="${path}L${x(pts.length-1)},${H-pb}L${x(0)},${H-pb}Z"/><path class="ln" d="${path}"/>`;
  const step=Math.ceil(pts.length/6);
  pts.forEach((p,i)=>{const last=i===pts.length-1;s+=`<circle class="pt${last?' last':''}" cx="${x(i)}" cy="${y(p.v)}" r="${last?4.5:3}"><title>${p.label}: ${fmt1(p.v)} ${unit}</title></circle>`;
    if((pts.length-1-i)%step===0) s+=`<text x="${x(i)}" y="${H-6}" text-anchor="${last&&pts.length>1?'end':'middle'}">${p.label}</text>`});
  const lp=pts[pts.length-1];s+=`<text class="vl" x="${Math.min(x(pts.length-1),W-pr)}" y="${y(lp.v)-9}" text-anchor="end">${fmt1(lp.v)} ${unit}</text></svg>`;
  return s;
}
function trendKpis(pts,unit,lowerIsBetter){
  if(!pts.length) return '';
  const last=pts[pts.length-1],prev=pts[pts.length-2],first=pts[0];
  const d1=prev?last.v-prev.v:null,d2=pts.length>1?last.v-first.v:null;
  const cls=d=>d==null||Math.abs(d)<0.05?'':((d<0)===lowerIsBetter?'pos':'neg');
  const sg=d=>d==null?'–':(d>0?'+':'')+fmt1(d);
  return `<div class="kpis"><div class="kpi"><b>${fmt1(last.v)}</b><span>${unit} Ø ${last.label}</span></div>
    <div class="kpi"><b class="${cls(d1)}">${sg(d1)}</b><span>${unit} zum Vorzeitraum</span></div>
    <div class="kpi"><b class="${cls(d2)}">${sg(d2)}</b><span>${unit} seit ${first.label}</span></div></div>`;
}
function exerciseAvg(e){const w=e.sets.filter(x=>x.w>0).map(x=>x.w);return w.length?w.reduce((a,b)=>a+b,0)/w.length:null}

/* ---------- Profil & Körperwerte ---------- */
function latestWeight(){const k=Object.keys(S.body).filter(x=>S.body[x].weight).sort().pop();return k?{k,v:S.body[k].weight}:null}
function latestWeightAt(day){const k=Object.keys(S.body).filter(x=>x<=day&&S.body[x].weight).sort().pop();return k?S.body[k].weight:null}
function latestMeasure(name){const k=Object.keys(S.body).filter(x=>S.body[x][name]!=null).sort().pop();return k?{k,v:S.body[k][name]}:null}
function ageYears(){const b=S.profile.birth;if(!b)return null;const d=parseYmd(b),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return a}
function bmiVal(){const w=latestWeight(),h=S.profile.height;return w&&h?w.v/((h/100)**2):null}
function bmiCat(b){return b<18.5?['Untergewicht','pending']:b<25?['Normalgewicht','met']:b<30?['Übergewicht','pending']:['Adipositas','missed']}
// Grundumsatz nach Mifflin-St Jeor
function curBMR(){return S.settings.bmr||estBMR()||null}
function bmrSrc(){return S.settings.bmr?'manuell':estBMR()?'berechnet':null}
function measuredRest(){const v=[];for(let i=1;i<=14;i++){const d=S.days[ymd(addDays(new Date(),-i))];const r=d&&kc('resting',d.resting);if(r>0)v.push(r)}return v.length>=3?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null}
function bmrLine(){const b=curBMR();if(!b)return '<span class="small st-pending">Grundumsatz unbekannt: Größe, Geburtsjahr und Geschlecht im Profil ergänzen, dann rechnet FitDash ihn automatisch.</span>';const w=latestWeight(),m=measuredRest();
  return `<span class="muted tiny bmrl">Grundumsatz aktuell: <b>${fmtInt(b)} kcal</b> · ${S.settings.bmr?'manuell eingetragen':`automatisch aus ${fmtW(w.v)} kg, Größe, Alter`}${m?` · Apple Health Ø Ruhe: ${fmtInt(m)} kcal`:''}</span>`}
function estBMR(){const p=S.profile||{},w=latestWeight(),a=ageYears();if(!w||!p.height||a==null||!p.sex)return null;return Math.round(10*w.v+6.25*p.height-5*a+(p.sex==='m'?5:-161))}
// Körperfett: gemessen > US-Navy-Formel (Umfänge) > Schätzung aus BMI (Deurenberg)
function bodyFat(){
  const p=S.profile,out=[],h=p.height,a=ageYears(),b=bmiVal();
  const m=latestMeasure('Körperfett');if(m)out.push({v:m.v,method:'Gemessen',note:'eingetragen am '+fmtDay(m.k)});
  const neck=latestMeasure('Hals'),waist=latestMeasure(p.sex==='m'?'Bauch':'Taille')||latestMeasure('Taille'),hip=latestMeasure('Hüfte');
  if(h&&p.sex&&neck){
    let v=null;
    if(p.sex==='m'&&waist&&waist.v>neck.v) v=495/(1.0324-0.19077*Math.log10(waist.v-neck.v)+0.15456*Math.log10(h))-450;
    if(p.sex==='w'&&waist&&hip&&waist.v+hip.v>neck.v) v=495/(1.29579-0.35004*Math.log10(waist.v+hip.v-neck.v)+0.22100*Math.log10(h))-450;
    if(v!=null&&isFinite(v)&&v>2&&v<60) out.push({v,method:'Aus Körperumfängen',note:'US-Navy-Formel: Hals, '+(p.sex==='m'?'Bauch':'Taille und Hüfte')+', Größe'});
  }
  if(b&&a!=null&&p.sex) out.push({v:1.2*b+0.23*a-10.8*(p.sex==='m'?1:0)-5.4,method:'Aus BMI geschätzt',note:'Deurenberg-Formel: BMI, Alter, Geschlecht (ungenau bei viel Muskelmasse)'});
  return out;
}
function bfMissing(){const p=S.profile,miss=[];if(!p.height)miss.push('Größe');if(!p.sex)miss.push('Geschlecht');if(!p.birth)miss.push('Geburtsdatum');
  if(!latestMeasure('Hals'))miss.push('Halsumfang');if(!latestMeasure(p.sex==='m'?'Bauch':'Taille'))miss.push(p.sex==='m'?'Bauchumfang':'Taillenumfang');if(p.sex==='w'&&!latestMeasure('Hüfte'))miss.push('Hüftumfang');return miss}
function bfCat(v,sex){const t=sex==='w'?[21,25,32]:[14,18,25];return v<t[0]?'athletisch':v<t[1]?'fit':v<t[2]?'durchschnittlich':'erhöht'}
// Prognose bis zum Zielgewicht
function goalForecast(){
  const t=S.profile.targetWeight,w=latestWeight();if(!t||!w)return null;
  const diff=t-w.v;if(Math.abs(diff)<0.2)return{reached:true};
  const res={diff};
  // 1) Gewichtstrend: lineare Regression über die letzten 6 Wochen
  const from=ymd(addDays(new Date(),-42)),pts=Object.keys(S.body).filter(k=>k>=from&&S.body[k].weight).sort().map(k=>({x:(parseYmd(k)-parseYmd(from))/864e5,y:S.body[k].weight}));
  if(pts.length>=3&&pts[pts.length-1].x-pts[0].x>=7){
    const n=pts.length,mx=pts.reduce((a,p)=>a+p.x,0)/n,my=pts.reduce((a,p)=>a+p.y,0)/n;
    const slope=pts.reduce((a,p)=>a+(p.x-mx)*(p.y-my),0)/pts.reduce((a,p)=>a+(p.x-mx)**2,0);
    res.trendPerWeek=slope*7;
    if(Math.sign(slope)===Math.sign(diff)&&Math.abs(slope)>0.001) res.trendWeeks=diff/(slope*7);
  }
  // 2) Kalorienbilanz: Ø Defizit der letzten 14 Tage mit Ernährungsdaten
  const days=Array.from({length:14},(_,i)=>ymd(addDays(new Date(),-1-i))).filter(k=>hasNutr(S.days[k]));
  if(days.length>=5){
    const avgDef=days.reduce((a,k)=>a+burnedFor(S.days[k],k)-(S.days[k].kcal||0),0)/days.length;
    res.defAvg=avgDef;res.defPerWeek=-avgDef*7/KCAL_PER_KG;
    if(Math.sign(res.defPerWeek)===Math.sign(diff)&&Math.abs(res.defPerWeek)>0.01) res.defWeeks=diff/res.defPerWeek;
  }
  return res;
}
const weeksText=w=>{const d=addDays(new Date(),Math.round(w*7));return `${w<1.5?Math.max(1,Math.round(w*7))+' Tage':Math.round(w)+' Wochen'} · ca. ${d.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}`};
function initials(){const n=(S.profile.name||'').trim();if(!n)return '';return n.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()}

/* ---------- Ernährung: Protein pro kg, Kalorienziel aus Zielgewicht ---------- */
const PPK_PRESETS=[1.2,1.4,1.6,1.8,2,2.2];
function ppkInfo(){const v=S.settings.proteinPerKg,w=latestWeight();
  if(!v)return 'Aus. Dann gilt das Protein-Minimum aus den Zielwerten.';
  return w?`= mind. ${fmtInt(v*w.v)} g Protein pro Tag bei ${fmtW(w.v)} kg. Passt sich deinem Gewicht automatisch an.`:'Trag dein Gewicht ein, dann berechne ich die Gramm.'}
function ppkControl(id){const v=S.settings.proteinPerKg;
  return `<div class="ppkbox" style="display:flex;flex-direction:column;gap:6px"><b>Protein pro kg Körpergewicht</b>
    <div class="minmax" style="grid-template-columns:1fr auto"><input id="${id}" type="text" inputmode="decimal" placeholder="z. B. 1,8" value="${fmtRaw(v)}" data-in="ppk" aria-label="Protein in Gramm pro Kilogramm Körpergewicht"><span class="muted small">g/kg</span></div>
    <div class="chips">${PPK_PRESETS.map(p=>`<button class="${v===p?'on':''}" data-a="ppkSet" data-v="${p}">${p.toLocaleString('de-DE')}</button>`).join('')}<button class="${!v?'on':''}" data-a="ppkSet" data-v="">Aus</button></div>
    <span class="muted tiny ppk-info">${ppkInfo()}</span>
    <span class="muted tiny">Richtwerte: 1,2–1,6 Erhalt · 1,6–2,2 Muskelaufbau oder Abnehmen mit Krafttraining.</span></div>`}
/* Makros: automatisch aus Plan (Kalorien) + Regeln, optional eigene Vorgaben mit Machbarkeitsprüfung */
// Kohlenhydrate in g/kg (ISSN 2017, Kraftsport 3–5 g/kg; im Aufbau eher mehr, im Defizit weniger)
const CARB_PER_KG={lose:{muscle:3.5,balanced:3,fat:2.5},keep:{muscle:4.5,balanced:4,fat:3},gain:{muscle:5,balanced:4.5,fat:4}};
function macroCalc(o){o=o||S.settings.macroOver||{};const R=goalCalc(),w=latestWeight(),kg=R&&!R.missing?R.kg:w?w.v:null;if(!kg)return{missing:true};
  const refW=R&&!R.missing?R.refW:kg,corr=G().corr,pl=G().plan;
  // Kalorien immer aus dem aktuellen Gewicht neu: Verbrauch sinkt beim Abnehmen, also sinkt auch die Zufuhr
  const RP=pl&&R&&!R.missing?goalCalc({pace:pl.pace,type:pl.type,prio:pl.prio,byDate:pl.byDate||null}):R,planK=corr?corr.kcal:RP&&!RP.missing?RP.intake:pl&&pl.intake?pl.intake:null;
  const kcal=o.kcal||planK;if(!kcal)return{missing:true};
  const autoPpk=R&&!R.missing?R.ppk:1.8,type=R&&!R.missing?R.type:'keep';
  const pBase=o.protBase==='ref'?refW:kg,prot=o.prot?Math.round(o.protMode==='gkg'?o.prot*pBase:o.prot):Math.round(autoPpk*kg);
  const fatFloor=Math.round(Math.max(0.5*kg,kcal*0.15/9)),fatAuto=Math.round(Math.max(0.8*kg,kcal*0.25/9));
  // Kohlenhydrate: g pro kg Körpergewicht, automatisch nach Ziel und Priorität oder eigene Vorgabe; Fett bekommt den Rest
  const prio=G().prio||(pl&&pl.prio)||'balanced',autoCpk=CARB_PER_KG[type][prio]||3,cpk=o.carbs>0?o.carbs:autoCpk,cBase=refW||kg,carbWant=Math.round(cpk*cBase);   // bei BMI ab 30 wie beim Protein: Bezugsgewicht
  let carbs=carbWant,fat=(kcal-prot*4-carbs*4)/9;const I=[];let ok=true,carbCut=false;
  if(o.fatMax&&fat>o.fatMax){fat=o.fatMax;carbs=(kcal-prot*4-fat*9)/4}
  if(fat<fatFloor){fat=fatFloor;carbs=(kcal-prot*4-fat*9)/4;carbCut=carbs<carbWant-2}
  if(carbCut&&carbs>=0)I.push([o.carbs?'warn':'info','Kohlenhydrate begrenzt',`${fmt1(cpk)} g/kg wären ${fmtInt(carbWant)} g. In deine ${fmtInt(kcal)} kcal passen neben ${fmtInt(prot)} g Protein und mindestens ${fmtInt(fatFloor)} g Fett nur ${fmtInt(carbs)} g (${fmt1(carbs/cBase)} g/kg). Mehr geht nur mit mehr Kalorien oder etwas weniger Protein.`]);
  if(carbs<0){ok=false;I.push(['bad','Passt nicht in deine Kalorien',`${fmtInt(prot)} g Protein (${fmtInt(prot*4)} kcal) und mindestens ${fmtInt(fatFloor)} g Fett (${fmtInt(fatFloor*9)} kcal) sind zusammen mehr als ${fmtInt(kcal)} kcal. Protein senken oder Kalorien erhöhen.`]);carbs=0}
  if(fat<fatFloor-0.5){if(o.fatMax&&o.fatMax<fatFloor){ok=false;I.push(['bad','Zu wenig Fett',`Mindestens ca. ${fmtInt(fatFloor)} g Fett pro Tag (0,5 g/kg bzw. 15 % der Kalorien) braucht der Körper für Hormone und fettlösliche Vitamine.`])}}
  const ppk=prot/kg,ppkBody=prot/kg,ppkRef=prot/refW;
  if(ppk>3)I.push(['warn','Sehr viel Protein',`${fmt1(ppk)} g/kg bringt keinen Zusatznutzen für Muskeln, verdrängt aber Kohlenhydrate fürs Training. Sinnvoll sind 1,6–2,2 g/kg.`]);
  else if(ppk<1.2&&type!=='keep')I.push(['warn','Wenig Protein für dein Ziel',`${fmt1(ppk)} g/kg. Für Muskelaufbau und -erhalt sind 1,6–2,2 g/kg sinnvoll.`]);
  if(ok&&carbs<50)I.push(['warn','Sehr wenig Kohlenhydrate',`${fmtInt(carbs)} g. Möglich, aber Kraft und Trainingsvolumen leiden oft. Für Muskelaufbau eher 2–5 g/kg.`]);
  if(o.kcal&&planK&&Math.abs(o.kcal-planK)>=100)I.push(['warn','Weicht von deinem Plan ab',`Dein Plan sieht ${fmtInt(planK)} kcal vor. Mit ${fmtInt(o.kcal)} kcal ${o.kcal<planK?'nimmst du schneller ab':'kommst du langsamer voran'} als geplant, der Plan-Abgleich zeigt das.`]);
  if(o.kcal&&o.kcal<(S.profile.sex==='w'?1200:1500)){ok=false;I.push(['bad','Zu wenig Kalorien',`Unter ${S.profile.sex==='w'?'1.200':'1.500'} kcal pro Tag ist ohne ärztliche Begleitung nicht sinnvoll.`])}
  return{ok,kcal,planK,prot,ppk,ppkBody,ppkRef,kg,autoPpk,fat:Math.round(fat),fatFloor,carbs:Math.round(carbs),fiber:o.fiber||30,refW,type,I,custom:!!(o.kcal||o.prot||o.fatMax||o.carbs||o.fiber),cpk,autoCpk,carbWant,carbCut,cBase}}
let macroSig='';
function autoMacros(){if(S.demo||!G().plan)return;const w=latestWeight(),e=energyBase(),sig=[w&&w.v,w&&w.k,e&&Math.round(e.tdee/10),JSON.stringify(S.settings.macroOver||{}),G().corr&&G().corr.kcal,G().plan.pace,todayKey()].join('|');
  if(sig===macroSig||S.settings.macroSig===sig){macroSig=sig;return}macroSig=sig;try{const M=applyMacros();if(M&&!M.missing&&M.ok){S.settings.macroSig=sig;save()}}catch(e){}}
function applyMacros(){const M=macroCalc();if(M.missing||!M.ok)return M;const n=S.settings.nutrition=S.settings.nutrition||{},o=S.settings.macroOver||{};
  n.kcal=M.type==='lose'?{min:null,max:M.kcal}:{min:M.kcal-100,max:M.kcal+100};
  S.settings.proteinPerKg=null;n.protein={min:M.prot,max:null};
  n.fat={min:M.fatFloor,max:Math.max(M.fat,M.fatFloor)+(o.fatMax?0:10)};if(o.fatMax)n.fat.max=Math.min(n.fat.max,o.fatMax);
  n.carbs={min:M.carbs,max:null};n.fiber={min:M.fiber,max:null};
  if(S.days[todayKey()])upsertDay(todayKey(),{});return M}
function effNutrition(){
  const n=JSON.parse(JSON.stringify(S.settings.nutrition||{})),ppk=S.settings.proteinPerKg,w=latestWeight();
  if(ppk&&w){n.protein={min:Math.round(ppk*w.v),max:n.protein?n.protein.max??null:null}}
  return n;
}
function avgOf(keys,f){const v=keys.map(k=>S.days[k]).filter(d=>d&&f(d)>0).map(f);return v.length?{v:v.reduce((a,b)=>a+b,0)/v.length,n:v.length}:null}
function goalPlan(){
  const t=S.profile.targetWeight,w=latestWeight();if(!t||!w)return null;
  const diff=t-w.v;if(Math.abs(diff)<0.2)return{reached:true};
  const keys=Array.from({length:14},(_,i)=>ymd(addDays(new Date(),-1-i)));
  const rest=avgOf(keys,d=>kc('resting',d.resting)),act=avgOf(keys,d=>kcA(d.active)),bmr=curBMR();
  const base=rest?rest.v:bmr;if(!base)return{missing:true};
  const tdee=base+(act?act.v:300),pace=S.profile.pace||0.5,dir=Math.sign(diff);
  const intake=tdee+dir*pace*KCAL_PER_KG/7,weeks=Math.abs(diff)/pace;
  return{tdee,intake,weeks,pace,dir,belowBmr:bmr&&intake<bmr,actEstimated:!act,date:addDays(new Date(),Math.round(weeks*7))};
}

/* ---------- Gewicht: geglätteter Trend (exponentieller Durchschnitt) ---------- */
function weightTrend(days=120){
  const from=ymd(addDays(new Date(),-days)),ks=Object.keys(S.body).filter(k=>k>=from&&S.body[k].weight).sort();
  let ema=null;return ks.map(k=>{const r=S.body[k].weight;ema=ema==null?r:ema+0.15*(r-ema);return{k,raw:r,ema}});
}
function trendChart(pts){
  if(pts.length<2)return '<p class="muted small" style="margin:0">Für den Trend braucht es mindestens 2 Wiegungen.</p>';
  const W=340,H=190,pl=38,pr=12,pt=18,pb=24,t0=parseYmd(pts[0].k),t1=parseYmd(pts[pts.length-1].k),span=Math.max(1,(t1-t0)/864e5);
  let mn=Math.min(...pts.map(p=>Math.min(p.raw,p.ema))),mx=Math.max(...pts.map(p=>Math.max(p.raw,p.ema)));if(mx-mn<1){mn-=.5;mx+=.5}const pad=(mx-mn)*.1;mn-=pad;mx+=pad;
  const x=k=>pl+(parseYmd(k)-t0)/864e5/span*(W-pl-pr),y=v=>pt+(H-pt-pb)*(1-(v-mn)/(mx-mn));
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewicht mit Trendlinie">`;
  [mn+pad,(mn+mx)/2,mx-pad].forEach(v=>{s+=`<line class="grid" x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl-5}" y="${y(v)+3}" text-anchor="end">${fmt1(v)}</text>`});
  pts.forEach(p=>{s+=`<circle class="rawpt" cx="${x(p.k)}" cy="${y(p.raw)}" r="2.6"><title>${fmtDay(p.k)}: ${fmt1(p.raw)} kg</title></circle>`});
  s+=`<path class="ln" d="${pts.map((p,i)=>`${i?'L':'M'}${x(p.k)},${y(p.ema)}`).join('')}"/>`;
  const l=pts[pts.length-1];s+=`<circle class="pt last" cx="${x(l.k)}" cy="${y(l.ema)}" r="4.5"/><text class="vl" x="${x(l.k)}" y="${y(l.ema)-9}" text-anchor="end">Trend ${fmt1(l.ema)} kg</text>`;
  s+=`<text x="${pl}" y="${H-6}">${fmtDay(pts[0].k)}</text><text x="${W-pr}" y="${H-6}" text-anchor="end">${fmtDay(l.k)}</text></svg>`;
  return s;
}

/* ---------- Krafttraining: Bestleistungen, Muskelgruppen, nächste Einheit ---------- */
const e1rm=(w,r)=>w>0&&r>0?w*(1+Math.min(r,12)/30):0;   // Epley, geschätztes Maximalgewicht
function allRecords(){
  const best={},events=[];
  [...S.sessions].sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts).forEach(s=>s.exercises.forEach(e=>{
    let top=null;e.sets.forEach(x=>{const v=e1rm(x.w,x.r);if(v&&(!top||v>top.v))top={v,w:x.w,r:x.r}});
    if(!top)return;const key=norm(e.name),prev=best[key];
    if(prev&&top.v>prev.v+0.01)events.push({date:s.date,name:e.name,w:top.w,r:top.r,v:top.v,gain:top.v-prev.v,sid:s.id});
    if(!prev||top.v>prev.v)best[key]={...top,date:s.date,name:e.name};
  }));
  return{best,events};
}
const MUSCLES=[['Bizeps',/bizeps|curl/],['Trizeps',/trizeps|pushdown|triceps|french|skull/],['Hintere Schulter',/reverse butterfly|face ?pull|hintere/],
  ['Schultern',/schulter|seitheben|military|overhead press|arnold|frontheben/],['Brust',/bank|butterfly|brust|fly|dips|liegestütz|chest/],
  ['Rücken',/latzug|rudern|klimmzug|pull ?up|t-bar|row|pulldown|pullover/],['Beinbeuger',/beinbeuger|rumänisch|leg curl|hamstring/],
  ['Gesäß & unterer Rücken',/rückenstrecker|hip ?thrust|gesäß|glute|kreuzheben|hyperext/],['Quadrizeps',/beinpresse|beinstrecker|kniebeuge|squat|ausfallschritt|lunge|hack/],
  ['Waden',/wade|calf/],['Bauch',/bauch|crunch|plank|sit-?up/]];
function muscleOf(n){n=norm(n);const m=MUSCLES.find(([,r])=>r.test(n));return m?m[0]:'Sonstige'}
function volume(from,to){const v={};S.sessions.filter(s=>s.date>=from&&s.date<to).forEach(s=>s.exercises.forEach(e=>{const n=e.sets.filter(x=>x.r>0).length;if(n){const m=muscleOf(e.name);v[m]=(v[m]||0)+n}}));return v}
const WEEKDAYS_DE=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
function nextTraining(){
  const T=activeSplit()&&activeSplit().ids.length?splitTpls(activeSplit()):S.templates;if(!T.length)return null;
  const tk=todayKey(),doneToday=S.sessions.filter(s=>s.date===tk);
  const dayPlan=T.some(t=>WEEKDAYS_DE.some(w=>norm(t.name).startsWith(w)));
  const today=T.find(t=>norm(t.name).startsWith(WEEKDAYS_DE[new Date().getDay()]));
  const last=sortedSessions().find(s=>T.some(t=>t.id===s.templateId));
  const next=last?T[(T.findIndex(t=>t.id===last.templateId)+1)%T.length]:T[0];
  return{doneToday,dayPlan,today,next};
}

/* ---------- Pausentimer ---------- */
let REST=null,restTick=null,audioCtx=null;
function ensureAudio(){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume()}catch(e){}}
function beep(){try{ensureAudio();[0,.25,.5].forEach(t=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=880;o.connect(g);g.connect(audioCtx.destination);g.gain.setValueAtTime(.0001,audioCtx.currentTime+t);g.gain.exponentialRampToValueAtTime(.3,audioCtx.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+t+.18);o.start(audioCtx.currentTime+t);o.stop(audioCtx.currentTime+t+.2)})}catch(e){}
  try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function startRest(sec,label){REST={end:Date.now()+sec*1000,label,total:sec,doneAt:null};clearInterval(restTick);restTick=setInterval(drawRest,250);drawRest()}
function drawRest(){const el=$('#rest');if(!REST){el.hidden=true;clearInterval(restTick);return}
  const left=Math.ceil((REST.end-Date.now())/1000);
  if(left<=0&&!REST.doneAt){REST.doneAt=Date.now();beep()}
  if(REST.doneAt&&Date.now()-REST.doneAt>8000){REST=null;el.hidden=true;clearInterval(restTick);return}
  el.hidden=false;el.classList.toggle('over',left<=0);
  const t=Math.max(0,left);
  el.innerHTML=`<div class="rt"><span class="tiny">${left<=0?'Pause vorbei · weiter geht’s':'Pause · '+esc(REST.label)}</span><b class="num">${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}</b></div>
    <div class="rb"><i style="width:${Math.max(0,Math.min(1,t/REST.total))*100}%"></i></div>
    <div class="ra"><button data-a="restAdd">+30 s</button><button data-a="restStop">Stopp</button></div>`;
}
function restFor(d,name){const tg=targetFor(d,name);return tg&&tg.rest?tg.rest:(S.settings.restDefault||120)}

/* ---------- Fortschrittsfotos (IndexedDB, bleiben auf dem Gerät) ---------- */
let PHOTOS=[];
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('fitdash-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function idbAll(){try{const db=await idb();return await new Promise(res=>{const q=db.transaction('photos').objectStore('photos').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])})}catch(e){return[]}}
async function idbPut(o){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction('photos','readwrite');t.objectStore('photos').put(o);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
async function idbDel(id){const db=await idb();return new Promise(res=>{const t=db.transaction('photos','readwrite');t.objectStore('photos').delete(id);t.oncomplete=res})}
async function loadPhotos(){PHOTOS=(await idbAll()).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id))}
function shrinkImage(file){return new Promise((res,rej)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const m=1280,sc=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.82))};img.onerror=rej;img.src=url})}

/* ---------- Backup ---------- */
function backupDue(){if(S.demo)return false;const has=Object.keys(S.days).length||S.sessions.length;if(!has)return false;return !S.lastBackup||Date.now()-S.lastBackup>7*864e5}
async function shareBackup(){
  const name=`fitdash-backup-${todayKey()}.json`,txt=JSON.stringify(S);
  try{const f=new File([txt],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'FitDash Backup'});S.lastBackup=Date.now();save();toast('Backup gesichert');render();return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(txt);S.lastBackup=Date.now();save();toast('Backup in die Zwischenablage kopiert, z. B. in eine Notiz einfügen');render()}catch(e){toast('Backup über Mehr → Backup kopieren sichern')}
}

/* ---------- Körpermaße: Verlauf, Bezugswerte, optionale Ziele ---------- */
const LOWER_BETTER=/taille|bauch|hüfte|fett/i,HIGHER_BETTER=/oberarm|brust|wade|schulter/i;
function mEntries(n){return Object.keys(S.body).filter(k=>S.body[k][n]!=null).sort().map(k=>({k,v:S.body[k][n],t:(S.body[k].mt||{})[n]||''}))}
// gewünschte Richtung: Ziel geht vor, sonst übliche Richtung je Maß, sonst neutral
function mDir(n){const g=(S.settings.measureGoals||{})[n],e=mEntries(n);
  if(g!=null&&e.length)return Math.sign(g-e[0].v)||Math.sign(g-e[e.length-1].v);
  return LOWER_BETTER.test(n)?-1:HIGHER_BETTER.test(n)?1:0}
const dCls=(d,dir)=>d==null||Math.abs(d)<0.05||!dir?'':(d*dir>0?'pos':'neg');
const dTxt=d=>d==null?'–':(d>0?'+':d<0?'−':'±')+fmt1(Math.abs(d));
function mGoalProgress(n){const g=(S.settings.measureGoals||{})[n],e=mEntries(n);if(g==null||!e.length)return null;
  const f=e[0].v,l=e[e.length-1].v,total=g-f;const met=total===0?true:(total<0?l<=g:l>=g);
  return{goal:g,cur:l,first:f,p:total?Math.max(0,Math.min(1,(l-f)/total)):1,met,left:g-l}}
function spark(vals,dir){if(vals.length<2)return '';const W=40,H=20,mn=Math.min(...vals),mx=Math.max(...vals),r=mx-mn||1;
  const pts=vals.map((v,i)=>`${(i/(vals.length-1)*(W-4)+2).toFixed(1)},${(H-3-(v-mn)/r*(H-6)).toFixed(1)}`).join(' ');
  const d=vals[vals.length-1]-vals[0],c=dCls(d,dir);
  return `<svg class="spark ${c}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><polyline points="${pts}"/></svg>`}
function lastBodyEntry(){const ks=Object.keys(S.body).filter(k=>S.settings.measures.some(m=>S.body[k][m]!=null)).sort();return ks.length?ks[ks.length-1]:null}
function nowLocal(){const d=new Date();return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`}

/* ==========================================================================
   Supplements: Wirkstoffe, Plan-Generator, Check, Einnahme-Protokoll
   Quellen (Stand 2024–2026): ISSN Position Stand Kreatin (2017), EFSA UL-Übersicht
   (2024), BfR-Höchstmengenvorschläge für NEM (2021/2024), DGE-Referenzwerte,
   BfR-Mitteilung Ashwagandha (39/2024), Meta-Analysen zu Nigella sativa.
   Allgemeine Richtwerte, keine ärztliche Beratung.
   ========================================================================== */
const SUPP_TIMES={wake:'07:00',breakfast:'07:30',lunch:'12:30',train:'18:00',dinner:'19:30',bed:'23:00'};
const ST=()=>Object.assign({},SUPP_TIMES,S.settings.suppTimes||{});
const toMin=t=>{const m=String(t||'').match(/(\d{1,2}):(\d{2})/);return m?(+m[1])*60+(+m[2]):0};
const fromMin=m=>{m=((Math.round(m)%1440)+1440)%1440;return `${pad(Math.floor(m/60))}:${pad(m%60)}`};
const nowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};
const fmt2=n=>(Math.round((n||0)*100)/100).toLocaleString('de-DE',{maximumFractionDigits:2});
const r05=x=>Math.round(x*2)/2;
const WD_SHORT=['Mo','Di','Mi','Do','Fr','Sa','So'];
const wdIdx=k=>(parseYmd(k).getDay()+6)%7;   // Mo=0 … So=6
const gapTxt=m=>m>=60?`${fmt1(m/60)} h`:`${Math.round(m)} min`;

const MEALS={egal:['Unabhängig vom Essen',''],nuechtern:['Nüchtern (ca. 30 min vor dem Essen)','nüchtern'],vor:['Kurz vor dem Essen','vor dem Essen'],zu:['Zum Essen','zum Essen'],nach:['Nach dem Essen','nach dem Essen'],fett:['Zu einer Mahlzeit mit Fett','mit fetthaltigem Essen']};
const TRAINREL={egal:['Unabhängig vom Training',''],vor:['Vor dem Training','vor dem Training'],nach:['Nach dem Training','nach dem Training']};
const SLOTS={
  morgens:{t:'Morgens nüchtern',ref:'wake',off:0,meal:'nuechtern'},
  fruehstueck:{t:'Zum Frühstück',ref:'breakfast',off:0,meal:'zu'},
  mittag:{t:'Zum Mittagessen',ref:'lunch',off:0,meal:'zu'},
  vorTraining:{t:'Vor dem Training',ref:'train',off:-45,meal:'egal',train:'vor'},
  nachTraining:{t:'Nach dem Training',ref:'train',off:75,meal:'egal',train:'nach'},
  abend:{t:'Zum Abendessen',ref:'dinner',off:0,meal:'zu'},
  schlafen:{t:'Vor dem Schlafen',ref:'bed',off:-45,meal:'egal'},
  frei:{t:'Eigene Uhrzeit',ref:null,off:0}};
function doseMin(d){const s=SLOTS[d.slot]||SLOTS.frei;return s.ref?(toMin(ST()[s.ref])+s.off+1440)%1440:toMin(d.time||'08:00')}
const FORMS={pulver:{t:'Pulver',one:'g',many:'g'},kapsel:{t:'Kapsel',one:'Kapsel',many:'Kapseln'},tablette:{t:'Tablette',one:'Tablette',many:'Tabletten'},softgel:{t:'Softgel',one:'Softgel',many:'Softgels'},tropfen:{t:'Tropfen',one:'Tropfen',many:'Tropfen'},fluessig:{t:'Öl/Flüssig',one:'ml',many:'ml'}};
const qtyTxt=(p,q)=>{const f=FORMS[p.form]||FORMS.kapsel;return `${fmt2(q)} ${q===1?f.one:f.many}`};
const unitWord=p=>(FORMS[p.form]||FORMS.kapsel).many;
const MASS={g:1e6,mg:1e3,'µg':1};
function convAmt(v,from,to,key){if(v==null||!isFinite(v))return 0;if(from===to)return v;
  const ug=from==='IE'?(key==='vitD'?v/40:v):v*(MASS[from]||1);       // Vitamin D: 1 µg = 40 IE
  return to==='IE'?(key==='vitD'?ug*40:ug):ug/(MASS[to]||1)}

/* ---------- Wirkstoffe ---------- */
// rec(P) liefert Richtwerte in der Einheit u: lo/hi = sinnvoller Bereich pro Tag, over = sichere Obergrenze.
// avg: Bewertung über den Wochendurchschnitt (Speicher im Körper), sonst über den Tag mit der höchsten Menge.
const ING={
creatine:{n:'Kreatin',u:'g',ev:'A',
  what:'Füllt die Kreatinspeicher im Muskel. Mehr Kraft und Wiederholungen pro Satz, dadurch mehr Muskelaufbau. Das am besten untersuchte Supplement für Kraftsport.',
  timing:'Jeden Tag, auch an Ruhetagen. Die Uhrzeit ist zweitrangig, wichtig ist die Regelmäßigkeit. Zu einer Mahlzeit mit Kohlenhydraten und Protein wird es etwas besser gespeichert. Ohne Ladephase sind die Speicher nach etwa 3–4 Wochen voll.',
  rec:P=>{const hi=Math.min(10,Math.max(5,r05(0.06*P.refW)));const t=Math.min(hi,Math.max(3,r05(0.06*P.refW)));
    return{lo:3,hi,target:t,basis:`ISSN: 3–5 g pro Tag, schwerere Personen bis 5–10 g. Für ${fmtInt(P.refW)} kg: ${fmt1(t)} g.`,
      msg:{high:`Mehr als ${fmt1(hi)} g bringt nach voller Sättigung keinen Zusatznutzen. Ausnahme Ladephase: ca. 0,3 g/kg (≈ ${fmtInt(0.3*P.refW)} g) für 5–7 Tage.`},
      dose:{hi:10,msg:{high:'Mehr als 10 g auf einmal kann den Magen belasten. Auf mehrere Portionen verteilen.'}}}}},
omega3:{n:'Omega-3 (EPA + DHA)',u:'mg',ev:'C',fat:true,fatSource:true,
  what:'Regulieren Entzündungen, gut für Herz und Gefäße. Für den Muskelaufbau selbst sind die Effekte klein und uneinheitlich, sinnvoll vor allem bei wenig Fisch im Speiseplan.',
  timing:'Zu einer Mahlzeit, dann wird mehr aufgenommen und es gibt weniger Aufstoßen. Passt gut zur selben Mahlzeit wie Vitamin D.',
  rec:()=>({lo:250,hi:3000,over:5000,target:1000,basis:'EFSA: 250 mg EPA+DHA pro Tag als Grundbedarf, bis 5 g pro Tag unbedenklich. Sportstudien meist 1–3 g. Zählen nur EPA + DHA laut Etikett, nicht die Fischöl-Menge.'})},
vitD:{n:'Vitamin D3',u:'µg',units:['µg','IE'],ev:'M',fat:true,avg:true,
  what:'Wichtig für Knochen, Muskelfunktion und Immunsystem. Im Winter bildet die Haut in Deutschland kaum Vitamin D, viele haben dann zu niedrige Werte.',
  timing:'Zur größten Mahlzeit mit etwas Fett (z. B. Frühstück mit Ei, Käse oder Nüssen). Fettlöslich: ohne Fett wird deutlich weniger aufgenommen. Wird im Körper gespeichert, daher zählt der Wochendurchschnitt.',
  rec:()=>({lo:20,hi:50,over:100,target:25,basis:'DGE: 20 µg (800 IE) pro Tag, wenn die Haut kaum selbst bildet (ca. Oktober–März). EFSA-Obergrenze: 100 µg (4.000 IE) pro Tag.',
    msg:{high:'Über 50 µg (2.000 IE) pro Tag nur, wenn ein Bluttest einen Mangel zeigt.'}})},
vitK2:{n:'Vitamin K2',u:'µg',ev:'M',fat:true,avg:true,
  what:'Hilft, Calcium in die Knochen statt in die Gefäße zu lenken. Wird oft mit Vitamin D kombiniert. Für den Muskelaufbau ohne direkten Effekt.',
  timing:'Zusammen mit Vitamin D zu einer Mahlzeit mit Fett.',
  rec:P=>({hi:200,basis:`DGE-Schätzwert Vitamin K gesamt: ${P.sex==='w'?'60–65':'70–80'} µg pro Tag. Kein festgelegter Höchstwert. Wer Blutverdünner wie Marcumar nimmt, darf Vitamin K nur nach Rücksprache ergänzen.`})},
b12:{n:'Vitamin B12',u:'µg',ev:'M',avg:true,
  what:'Wichtig für Blutbildung und Nerven. Für Veganer unverzichtbar, wer regelmäßig Fleisch, Fisch, Eier oder Milchprodukte isst, ist meist versorgt.',
  timing:'Unabhängig vom Essen, am besten morgens. Aus hoch dosierten Tabletten nimmt der Körper nur ca. 1 % auf, deshalb reichen 1.000 µg an wenigen Tagen pro Woche.',
  rec:()=>({lo:4,hi:1000,basis:'DGE: 4 µg pro Tag. Kein festgelegter Höchstwert, mehr als ca. 1.000 µg im Wochenschnitt bringt keinen Zusatznutzen.',msg:{low:'Unter dem Tagesbedarf von 4 µg. Für Veganer zu wenig.'}})},
zinc:{n:'Zink',u:'mg',ev:'M',avg:true,
  what:'Wichtig für Immunsystem, Wundheilung und Hormonhaushalt. Bei ausgewogener Ernährung mit Fleisch meist gedeckt, bei viel Schweiß und pflanzlicher Kost eher knapp.',
  timing:'Am besten mit Abstand zum Essen. Wenn dir nüchtern übel wird, zu einer leichten Mahlzeit ohne Vollkorn, Haferflocken oder Hülsenfrüchte (deren Phytat bindet Zink). Mit etwas Abstand zu Magnesium.',
  rec:P=>({hi:10,over:15,basis:`DGE: ${P.sex==='w'?'7–10':'11–16'} mg pro Tag aus allen Quellen (meist schon übers Essen). BfR: max. 6,5 mg pro Tag aus Nahrungsergänzung. EFSA-Obergrenze: 25 mg pro Tag inkl. Essen (ca. 8–12 mg). Bewertet wird der Wochenschnitt.`,
    msg:{ok:'Im Wochenschnitt passend. Zusammen mit dem Essen bleibst du unter der Obergrenze von 25 mg.',high:'Im Wochenschnitt etwas viel. Mit Essen dauerhaft nahe an 25 mg, dauerhaft viel Zink kann einen Kupfermangel auslösen. Seltener nehmen.',over:'Im Wochenschnitt zu viel: mit Essen dauerhaft über der EFSA-Obergrenze von 25 mg. Risiko für Kupfermangel. Deutlich seltener nehmen.'}})},
magnesium:{n:'Magnesium',u:'mg',ev:'M',
  what:'Wichtig für Muskeln, Nerven und Energiestoffwechsel. Bei viel Schweiß steigt der Bedarf leicht. Wadenkrämpfe sind kein sicheres Zeichen für einen Mangel.',
  timing:'Citrat tagsüber zu einer Mahlzeit, Bisglycinat abends vor dem Schlafen. Die Tagesmenge lieber auf 2 Portionen verteilen. Mit etwas Abstand zu Zink.',
  rec:P=>({hi:250,basis:`Gemeint ist reines (elementares) Magnesium, nicht das Gewicht der Verbindung. DGE gesamt: ${P.sex==='w'?'300':'350'} mg pro Tag (Essen + Supplement). EFSA/BfR: max. 250 mg pro Tag aus Nahrungsergänzung.`,
    msg:{high:'Mehr als 250 mg pro Tag aus Supplements (EFSA-Obergrenze, wegen Durchfallrisiko). Wenn du es gut verträgst, ist das nicht gefährlich, nötig ist es aber selten.'},
    dose:{hi:200,msg:{high:'Mehr als 200 mg auf einmal lockert oft den Darm. Auf 2 Portionen verteilen.'}}})},
ashwagandha:{n:'Ashwagandha (Wurzelextrakt)',u:'mg',ev:'C',
  what:'Pflanzenextrakt gegen Stress. Kleine Studien mit Kraftsportlern fanden mehr Kraft und Muskelzuwachs, z. B. mit KSM-66 (2 × 300 mg über 8 Wochen). Die Studienlage ist dünn, die Studien waren klein und oft vom Hersteller finanziert.',
  timing:'Zu einer Mahlzeit. Viele nehmen es abends, weil es entspannen kann. Studien liefen 8–12 Wochen, danach ist eine Pause sinnvoll.',
  rec:()=>({lo:300,hi:600,over:null,basis:'Studien: 300–600 mg standardisierter Wurzelextrakt (z. B. KSM-66) pro Tag. Das BfR rät zur Zurückhaltung: mögliche Wirkungen auf Leber, Schilddrüse und Hormone. Nicht bei Lebererkrankungen, Schilddrüsenmedikamenten, Schwangerschaft.'})},
nigella:{n:'Schwarzkümmelöl',u:'mg',ev:'C',fatSource:true,
  what:'Öl aus Nigella sativa. Studien zeigen leichte Senkungen von Blutzucker, Blutdruck und Blutfetten. Für den Muskelaufbau gibt es keine belastbaren Belege.',
  timing:'Zu den Mahlzeiten, gegen Aufstoßen und Magendruck. Als Fett passt es gut zur Mahlzeit mit Vitamin D.',
  rec:()=>({lo:1000,hi:3000,over:null,target:2000,basis:'Studien meist 1–3 g Öl pro Tag. Wer Blutzucker-, Blutdruck- oder Blutverdünner-Medikamente nimmt: vorher ärztlich abklären.',msg:{high:'Mehr als 3 g pro Tag ist kaum untersucht.'}})}
};
ING.epa={n:'EPA',u:'mg',ev:'C',fat:true,fatSource:true,part:'omega3',
  what:'Eicosapentaensäure, eine der beiden langkettigen Omega-3-Fettsäuren aus Fischöl oder Algen. Wirkt vor allem entzündungsregulierend.',
  timing:'Zu einer Mahlzeit. Zählt zusammen mit DHA zur Omega-3-Gesamtmenge.',rec:()=>null};
ING.dha={n:'DHA',u:'mg',ev:'C',fat:true,fatSource:true,part:'omega3',
  what:'Docosahexaensäure, die zweite langkettige Omega-3-Fettsäure. Wichtig für Gehirn, Augen und Zellmembranen.',
  timing:'Zu einer Mahlzeit. Zählt zusammen mit EPA zur Omega-3-Gesamtmenge.',rec:()=>null};
Object.keys(ING).forEach(k=>ING[k].key=k);
const baseKey=k=>ING[k]&&ING[k].part?ING[k].part:k;
const EVID={A:['Gut belegt','met'],B:['Teilweise belegt','pending'],C:['Schwach belegt','nodata'],M:['Nur bei Bedarf/Mangel','nodata']};
const ingUnits=k=>ING[k]?(ING[k].units||['g','mg','µg']):['g','mg','µg','IE','ml'];

/* ---------- Deine Supplements (Vorlagen) ---------- */
const SUPP_PRESETS={
  creatine:{n:'Kreatin-Monohydrat',form:'pulver',per:1,ings:[['creatine',1,'g']],hint:'Reines Pulver: 1 g Pulver = 1 g Kreatin.'},
  omega3:{n:'Omega-3',form:'softgel',per:1,ings:[['epa',300,'mg'],['dha',200,'mg']],hint:'EPA und DHA getrennt laut Etikett eintragen, z. B. „1 Kapsel: 300 mg EPA, 200 mg DHA“. Die Fischöl-Menge selbst zählt nicht.'},
  d3k2:{n:'Vitamin D3 + K2',form:'tropfen',per:1,ings:[['vitD',1000,'IE'],['vitK2',20,'µg']],hint:'Häufig: 1 Tropfen = 1.000 IE D3 + 20 µg K2. Bei Kapseln Darreichungsform ändern.'},
  b12:{n:'Vitamin B12',form:'tablette',per:1,ings:[['b12',1000,'µg']]},
  zinc:{n:'Zink',form:'tablette',per:1,ings:[['zinc',25,'mg']]},
  mgCitrat:{n:'Magnesiumcitrat',form:'kapsel',per:1,ings:[['magnesium',150,'mg']],variant:'citrat',hint:'Reines Magnesium eintragen, nicht das Gewicht des Citrats (1 g Magnesiumcitrat ≈ 160 mg Magnesium).'},
  mgBis:{n:'Magnesium-Bisglycinat',form:'kapsel',per:1,ings:[['magnesium',150,'mg']],variant:'bisglycinat',hint:'Reines Magnesium eintragen, nicht das Gewicht der Verbindung (1 g Bisglycinat ≈ 140 mg Magnesium).'},
  ashwagandha:{n:'Ashwagandha KSM-66',form:'kapsel',per:1,ings:[['ashwagandha',300,'mg']],hint:'KSM-66 ist ein Vollspektrum-Wurzelextrakt mit mind. 5 % Withanoliden. Menge des Extrakts pro Kapsel eintragen, meist 300 mg (manche Produkte 500 oder 600 mg).'},
  nigella:{n:'Schwarzkümmelöl',form:'kapsel',per:1,ings:[['nigella',500,'mg']],hint:'Bei Öl aus der Flasche: Darreichungsform „Öl/Flüssig“, 1 ml ≈ 920 mg.'}
};
const PRESET_ORDER=['creatine','omega3','d3k2','b12','zinc','mgCitrat','mgBis','ashwagandha','nigella'];
const MG_VARIANT={citrat:{t:'Citrat',tip:'Magnesiumcitrat wird sehr gut aufgenommen, regt aber in höherer Menge den Darm an. Daher tagsüber zu einer Mahlzeit und nicht kurz vor dem Schlafen.'},
  bisglycinat:{t:'Bisglycinat',tip:'Bisglycinat ist besonders magenfreundlich. Das gebundene Glycin wirkt leicht beruhigend, deshalb passt es abends vor dem Schlafen.'}};

/* ---------- Profil für die Berechnung ---------- */
function suppCtx(){const p=S.profile||{},lw=latestWeight(),a=ageYears(),h=p.height,miss=[];
  if(!lw)miss.push('Gewicht');if(!p.sex)miss.push('Geschlecht');if(a==null)miss.push('Geburtsdatum');if(!h)miss.push('Größe');
  const w=lw?lw.v:75,bmi=lw&&h?w/((h/100)**2):null;let refW=w,refNote='';
  if(bmi&&bmi>=30){refW=Math.round(25*(h/100)**2);refNote=`Bei BMI ${fmt1(bmi)} rechne ich mit ${refW} kg (Gewicht bei BMI 25 für ${h} cm), weil Fettgewebe kaum Kreatin speichert.`}
  return{w,refW,refNote,est:!lw,sex:p.sex||null,age:a,h,bmi,miss}}

/* ---------- Mengen ---------- */
const ingKey=g=>g.key;
const ingName=g=>ING[g.key]?ING[g.key].n:(g.name||'Wirkstoff');
const ingU=g=>ING[g.key]?ING[g.key].u:(g.unit||'mg');
function perUnit(p,g){return convAmt(+g.amount||0,g.unit,ingU(g),g.key)/(+p.per||1)}
function fmtA(v,u,key){const s=v>=100?fmtInt(v):v>=10?fmt1(v):fmt2(v);return `${s} ${u}`+(key==='vitD'?` (${fmtInt(v*40)} IE)`:'')}
function doseAmtTxt(p,d){const gs=(p.ings||[]).filter(g=>+g.amount>0);if(!gs.length)return '';
  if(gs.length>2)return `${gs.length} Wirkstoffe`;
  return gs.map(g=>{const v=perUnit(p,g)*(d.qty||0);if(p.form==='pulver'&&ingU(g)==='g'&&Math.abs(v-(d.qty||0))<1e-6)return '';return fmtA(v,ingU(g),g.key)+(gs.length>1?' '+ingName(g):'')}).filter(Boolean).join(' + ')}
function relTxt(d){const s=SLOTS[d.slot]||SLOTS.frei,parts=[];if(s.ref)parts.push(s.t.replace(/^Z/,'z').replace(/^V/,'v').replace(/^N/,'n').replace(/^M/,'m'));
  if(d.meal&&d.meal!=='egal'&&d.meal!==s.meal)parts.push(MEALS[d.meal][1]);if(d.train&&d.train!=='egal'&&d.train!==s.train)parts.push(TRAINREL[d.train][1]);return parts.join(', ')}
function daysTxt(p){const m=p.days||{mode:'daily'};let t=m.mode==='days'?((m.wd||[]).length===7?'täglich':(m.wd||[]).sort().map(i=>WD_SHORT[i]).join(', ')):m.mode==='training'?'an Trainingstagen':'täglich';
  if(p.cycle)t+=` · ${p.cycle.on} Wo. nehmen, ${p.cycle.off} Wo. Pause`;return t}

/* ---------- Fälligkeit ---------- */
function planWeekdays(){return [...new Set(S.templates.map(t=>WEEKDAYS_DE.findIndex(w=>norm(t.name).startsWith(w))).filter(i=>i>=0))]}
function isTrainingDay(k){if(S.sessions.some(s=>s.date===k))return true;return planWeekdays().includes(parseYmd(k).getDay())}
function cyclePause(p,k){if(!p.cycle||!p.since)return false;const wk=Math.floor((parseYmd(k)-parseYmd(p.since))/864e5/7);return wk>=0&&wk%(p.cycle.on+p.cycle.off)>=p.cycle.on}
function supDue(p,k){if(p.paused)return false;if(p.since&&k<p.since)return false;if(cyclePause(p,k))return false;const m=p.days||{mode:'daily'};
  if(m.mode==='days')return (m.wd||[]).includes(wdIdx(k));if(m.mode==='training')return isTrainingDay(k);return true}
function dayDoses(k){const log=S.suppLog[k]||[],out=[];
  S.supps.forEach(p=>{if(!supDue(p,k))return;(p.doses||[]).forEach(d=>{const e=log.find(x=>x.pid===p.id&&x.did===d.id);out.push({p,d,m:doseMin(d),e,state:e?(e.skip?'skip':'taken'):'open'})})});
  return out.sort((a,b)=>a.m-b.m||a.p.name.localeCompare(b.p.name))}
function suppDay(k){const dd=dayDoses(k),isT=k===todayKey(),nm=nowMin();const r={due:dd.length,taken:0,skip:0,open:0,late:0,next:null,list:dd};
  dd.forEach(x=>{if(x.state==='taken')r.taken++;else if(x.state==='skip')r.skip++;else{r.open++;if(!isT||nm>x.m+30)r.late++;else if(!r.next)r.next=x}});
  if(!r.next)r.next=dd.find(x=>x.state==='open')||null;return r}
function suppStatus(k){const s=suppDay(k);if(!s.due)return 'none';if(!s.open)return s.taken?'met':'missed';return k===todayKey()?'pending':'missed'}

/* ---------- Plan-Generator ---------- */
// Verteilt Einnahmetage gleichmäßig über die Woche (Mo=0)
function spreadDays(n,offset=0){n=Math.max(1,Math.min(7,n));if(n===7)return[0,1,2,3,4,5,6];
  const out=[];for(let i=0;i<n;i++)out.push((Math.floor(i*7/n)+offset)%7);return [...new Set(out)].sort()}
function mkDose(slot,qty,extra={}){const s=SLOTS[slot];return Object.assign({id:uid(),slot,time:fromMin(doseMin({slot})),qty,meal:s.meal||'egal',train:s.train||'egal'},extra)}
// liefert {doses, days, cycle, why[]} für eine Vorlage, abhängig vom Packungsinhalt und den anderen gewählten Supplements
function planFor(key,prod,sel,P,mode='spread'){const SP=mode!=='bundle';
  const unit=g=>perUnit(prod,g),g0=prod.ings[0]||{},u0=unit(g0),why=[];const isCap=prod.form!=='pulver'&&prod.form!=='fluessig';
  const roundQ=q=>isCap||prod.form==='tropfen'?Math.max(1,Math.round(q)):prod.form==='pulver'?Math.max(0.5,r05(q)):Math.max(1,Math.round(q));
  let doses=[],days={mode:'daily',wd:[]},cycle=null;
  if(key==='creatine'){const t=ING.creatine.rec(P).target,q=roundQ(u0?t/u0:t);
    doses=[mkDose(SP?'mittag':'fruehstueck',q)];why.push(`${fmt1(t)} g täglich passend zu ${fmtInt(P.refW)} kg Körpergewicht (ISSN: 3–5 g).`,SP?'Zum Mittagessen: die Uhrzeit ist egal, so ist das Frühstück entlastet. Kohlenhydrate und Protein der Mahlzeit verbessern die Speicherung. Auch an Ruhetagen nehmen.':'Feste Uhrzeit zum Frühstück, damit du es nicht vergisst. Auch an Ruhetagen nehmen.')}
  else if(key==='omega3'){const uo=prod.ings.filter(g=>baseKey(g.key)==='omega3').reduce((a,g)=>a+unit(g),0),q=roundQ(uo?1000/uo:2);
    const split=SP?q>=2:q>=3;doses=split?[mkDose('fruehstueck',Math.ceil(q/2)),mkDose('abend',Math.floor(q/2))]:[mkDose('fruehstueck',q)];
    why.push(`Ziel ca. 1.000 mg EPA+DHA pro Tag. Eine Einheit hat ${fmtInt(uo)} mg${prod.ings.some(g=>g.key==='epa')?` (${prod.ings.filter(g=>baseKey(g.key)==='omega3').map(g=>`${fmtInt(unit(g))} ${ING[g.key]?ING[g.key].n:''}`).join(' + ')})`:''}, also ${qtyTxt(prod,q)} = ${fmtInt(uo*q)} mg.`,'Zum Frühstück zusammen mit Vitamin D: das Öl verbessert dessen Aufnahme.'+(split?' Der Rest zum Abendessen, verteilt gibt es weniger Aufstoßen.':''))}
  else if(key==='d3k2'){const d=prod.ings.find(g=>g.key==='vitD')||g0,ud=unit(d),target=25;
    if(ud>50){const n=Math.max(1,Math.min(7,Math.round(target*7/ud)));days={mode:'days',wd:spreadDays(n)};doses=[mkDose('fruehstueck',1,{meal:'fett'})];
      why.push(`Eine Einheit enthält ${fmtA(ud,'µg','vitD')}. Deshalb nur an ${n} Tag${n>1?'en':''} pro Woche, das ergibt im Schnitt ca. ${fmtA(ud*n/7,'µg','vitD')} pro Tag.`)}
    else{const q=roundQ(ud?target/ud:1);doses=[mkDose('fruehstueck',q,{meal:'fett'})];why.push(`${qtyTxt(prod,q)} täglich = ${fmtA(ud*q,'µg','vitD')}. Das deckt die DGE-Empfehlung von 20 µg (800 IE).`)}
    why.push('Fettlöslich: zum Frühstück mit etwas Fett'+(sel.includes('omega3')?', zusammen mit Omega-3.':sel.includes('nigella')?', zusammen mit Schwarzkümmelöl.':'.'),'Im Sommer (April–September) mit regelmäßig Sonne kannst du pausieren.')}
  else if(key==='b12'){const absorbed=x=>Math.min(x,1.5)+0.01*Math.max(0,x-1.5),n=Math.max(1,Math.min(7,Math.ceil(28/Math.max(0.1,absorbed(u0)))));
    days=n>=7?{mode:'daily',wd:[]}:{mode:'days',wd:spreadDays(n)};doses=[mkDose('fruehstueck',1,{meal:'egal'})];
    why.push(n>=7?'Täglich eine Einheit.':`Aus ${fmtA(u0,'µg')} nimmt der Körper nur ca. ${fmt1(absorbed(u0))} µg auf. ${n}× pro Woche deckt den Bedarf von 4 µg pro Tag.`,'Morgens, unabhängig vom Essen. Als Veganer lieber täglich.')}
  else if(key==='zinc'){const n=u0>7?Math.max(1,Math.min(7,Math.round(7*7/u0))):7;
    days=n>=7?{mode:'daily',wd:[]}:{mode:'days',wd:spreadDays(n,1)};doses=[mkDose('fruehstueck',1,{meal:'zu'})];
    why.push(n>=7?`${fmtA(u0,'mg')} täglich liegt im Rahmen.`:`${fmtA(u0,'mg')} pro Tablette ist viel: zusammen mit dem Zink aus dem Essen (ca. 8–12 mg) wäre das täglich über der EFSA-Obergrenze von 25 mg. Daher an ${n} Tagen pro Woche, im Schnitt ca. ${fmt1(u0*n/7)} mg pro Tag.`,
      'Zum Frühstück, weil Zink nüchtern oft Übelkeit macht. Dazu kein Vollkorn und keine Haferflocken (Phytat bindet Zink).'+(sel.some(k=>k==='mgCitrat'||k==='mgBis')?' Mit Abstand zu Magnesium (mittags/abends).':''))}
  else if(key==='mgCitrat'||key==='mgBis'){const limit=250,o=prod._other,both=!!o;
    const qFor=u=>Math.max(1,Math.min(Math.round(150/(u||150))||1,Math.floor(limit/(u||1))||1));
    const uo=o?perUnit(o,o.ings[0]||{}):0,qs=qFor(u0),qo=o?qFor(uo):0,fits=!both||u0*qs+uo*qo<=limit;
    const alt=both&&!fits,myWd=key==='mgCitrat'?[0,2,4]:[1,3,5,6];
    if(alt)days={mode:'days',wd:myWd};
    if(key==='mgBis'){doses=[mkDose('schlafen',qs)];why.push(`${qtyTxt(prod,qs)} = ${fmtA(u0*qs,'mg')} Magnesium vor dem Schlafen.`,MG_VARIANT.bisglycinat.tip)}
    else{const q=both?qs:Math.max(1,Math.min(Math.round(250/(u0||150))||1,Math.floor(limit/(u0||1))||1));
      doses=q>=2&&u0*q>200?[mkDose('mittag',Math.ceil(q/2)),mkDose('abend',Math.floor(q/2))]:[mkDose('mittag',q)];
      why.push(`${qtyTxt(prod,q)} = ${fmtA(u0*q,'mg')} Magnesium tagsüber.`,MG_VARIANT.citrat.tip)}
    if(both&&fits)why.push('Citrat mittags, Bisglycinat abends: zusammen bleibst du unter 250 mg aus Supplements.');
    if(alt)why.push(`Beide zusammen wären ${fmtInt(u0*qs+uo*qo)} mg am Tag, mehr als die empfohlenen 250 mg aus Supplements. Deshalb im Wechsel: Citrat Mo, Mi, Fr mittags, Bisglycinat Di, Do, Sa, So abends.`)}
  else if(key==='ashwagandha'){const q=roundQ(u0?300/u0:1);doses=[mkDose(SP?'mittag':'fruehstueck',q),mkDose('abend',q)];cycle={on:8,off:4};
    why.push(`2 × ${fmtA(u0*q,'mg')} wie in der Kraftsport-Studie mit KSM-66 (Wankhede 2015: 2 × 300 mg über 8 Wochen, mehr Kraft und Muskelzuwachs).`,`${SP?'Mittags':'Morgens'} und abends zum Essen, so bleibt der Spiegel gleichmäßiger. Abends kann es beim Entspannen helfen.`,'Automatischer Zyklus: 8 Wochen nehmen, 4 Wochen Pause.','Das BfR rät zur Zurückhaltung (Leber, Schilddrüse). Bei Beschwerden absetzen.')}
  else if(key==='nigella'){const q=roundQ(u0?1000/u0:2),first=SP&&sel.includes('omega3')?'mittag':'fruehstueck';doses=[mkDose(first,q),mkDose('abend',q)];
    why.push(`2 × ${fmtA(u0*q,'mg')} = ${fmtA(2*u0*q,'mg')} pro Tag (Studien: 1–3 g).`,first==='mittag'?'Zum Mittag- und Abendessen gegen Aufstoßen. Das Frühstück übernimmt schon Omega-3 als Fett für Vitamin D.':'Zu den Mahlzeiten gegen Aufstoßen. Morgens liefert das Öl gleich das Fett für Vitamin D.')}
  else{doses=[mkDose('fruehstueck',1)]}
  return{doses,days,cycle,why}}
function presetProduct(key){const t=SUPP_PRESETS[key];return{id:uid(),preset:key,name:t.n,variant:t.variant||null,form:t.form,per:t.per,
  ings:t.ings.map(([k,a,u])=>({key:k,amount:a,unit:u})),doses:[],days:{mode:'daily',wd:[]},cycle:null,remind:true,stock:null,pack:null,notes:'',paused:false,since:todayKey(),why:[]}}
function runPlan(list,ctx=[],mode=S.settings.suppMode||'spread'){const P=suppCtx(),all=[...list,...ctx.filter(x=>!x.paused)],sel=[...new Set(all.map(p=>p.preset).filter(Boolean))];
  list.forEach(p=>{if(!p.preset||!SUPP_PRESETS[p.preset])return;if(p.preset==='mgCitrat')p._other=all.find(x=>x.preset==='mgBis');if(p.preset==='mgBis')p._other=all.find(x=>x.preset==='mgCitrat');
    const r=planFor(p.preset,p,sel,P,mode);delete p._other;Object.assign(p,{doses:r.doses,days:r.days,cycle:r.cycle,why:r.why})});return list}

/* ---------- Check: Mengen, Zeitpunkte, Wechselwirkungen ---------- */
function rateVal(v,r,I,dose){if(!r)return{st:'info',msg:'Keine Referenzwerte hinterlegt.'};
  const f=x=>fmtA(x,I.u,dose?null:I.key),rng=r.lo!=null&&r.hi!=null?`${f(r.lo)}–${f(r.hi)}`:r.hi!=null?`bis ${f(r.hi)}`:r.lo!=null?`ab ${f(r.lo)}`:'';
  let st='ok';if(r.over!=null&&v>r.over+1e-9)st='over';else if(r.hi!=null&&v>r.hi+1e-9)st='high';else if(r.lo!=null&&v<r.lo*0.5)st='vlow';else if(r.lo!=null&&v<r.lo-1e-9)st='low';
  const def={ok:dose?'':`Im empfohlenen Bereich (${rng})`,vlow:`Deutlich unter dem üblichen Bereich (${rng})`,low:`Unter dem üblichen Bereich (${rng})`,high:`Über dem empfohlenen Bereich (${rng})`,over:`Über der sicheren Obergrenze (${f(r.over)})`}[st];
  return{st,msg:(r.msg&&(r.msg[st]||(st==='vlow'&&r.msg.low)))||def,rng}}
const IXN=[
  {a:'zinc',b:'magnesium',t:'hemmt',gap:120,txt:'Zink und Magnesium nutzen teils dieselben Aufnahmewege. Der Effekt ist eher klein, mit Abstand bist du auf der sicheren Seite.'},
  {a:'vitD',b:'vitK2',t:'kombi',txt:'Ergänzen sich: K2 hilft, das durch Vitamin D aufgenommene Calcium in die Knochen zu lenken.'},
  {a:'vitD',b:'magnesium',t:'foerdert',loose:true,txt:'Magnesium wird gebraucht, um Vitamin D im Körper zu aktivieren. Gleichzeitig nehmen muss nicht sein.'},
  {a:'vitD',b:'omega3',t:'foerdert',fat:true,txt:'Vitamin D ist fettlöslich. Das Öl der Omega-3-Kapseln verbessert die Aufnahme, wenn beides zur selben Mahlzeit kommt.'},
  {a:'vitD',b:'nigella',t:'foerdert',fat:true,txt:'Schwarzkümmelöl liefert Fett, das die Aufnahme von Vitamin D verbessert, wenn beides zur selben Mahlzeit kommt.'},
  {a:'ashwagandha',b:'nigella',t:'hinweis',txt:'Beide können Blutzucker und Blutdruck leicht senken. Für Gesunde meist unkritisch. Wer Medikamente dafür nimmt, sollte das ärztlich abklären.'},
  {a:'omega3',b:'nigella',t:'hinweis',txt:'Beide können in hohen Mengen die Blutgerinnung leicht beeinflussen. Nur relevant bei Blutverdünnern oder vor Operationen.'}
];
const SEV_ORDER={bad:0,warn:1,tip:2,info:3,good:4};
function analyze(list){
  const P=suppCtx(),prods=list.filter(p=>!p.paused),issues=[],events=[],totals={};
  // pro Wochentag die Tagesmengen berechnen (Mo–So)
  const applies=(p,wd)=>{const m=p.days||{mode:'daily'};if(m.mode==='days')return (m.wd||[]).includes(wd);if(m.mode==='training'){const pw=planWeekdays().map(i=>(i+6)%7);return pw.length?pw.includes(wd):true}return true};
  prods.forEach(p=>(p.doses||[]).forEach(d=>{const am={};(p.ings||[]).forEach(g=>{const v=perUnit(p,g)*(+d.qty||0);if(v>0){am[g.key]=(am[g.key]||0)+v;const b=baseKey(g.key);if(b!==g.key)am[b]=(am[b]||0)+v}});
    const wds=[0,1,2,3,4,5,6].filter(w=>applies(p,w));events.push({p,d,m:doseMin(d),am,wds});
    Object.entries(am).forEach(([k,v])=>{const g=p.ings.find(x=>x.key===k)||{key:k},t=totals[k]=totals[k]||{key:k,name:ingName(g),u:ingU(g),day:[0,0,0,0,0,0,0],parts:{},part:!!(ING[k]&&ING[k].part)};
      wds.forEach(w=>t.day[w]+=v);t.parts[p.id]=(t.parts[p.id]||0)+v*wds.length/7})}));
  Object.values(totals).forEach(t=>{t.max=Math.max(...t.day);t.avg=t.day.reduce((a,b)=>a+b,0)/7;t.days=t.day.filter(x=>x>0).length;
    const I=ING[t.key];if(!I){t.st='info';t.msg='Keine Referenzwerte hinterlegt.';return}
    if(I.part){t.st='info';t.v=I.avg?t.avg:t.max;t.msg=`Teil von ${ING[I.part].n}.`;return}
    const r=t.r=I.rec(P),v=t.v=I.avg?t.avg:t.max;Object.assign(t,rateVal(v,r,I,false));
    const pids=Object.keys(t.parts);
    if(['over','high','low','vlow'].includes(t.st))issues.push({sev:t.st==='over'?'bad':'warn',cat:'dose',key:t.key,pids,fid:`amt:${t.key}`,fix:{type:'amt',key:t.key,dir:t.st==='low'||t.st==='vlow'?'up':'down'},title:`${I.n}: ${fmtA(v,I.u,t.key)} ${I.avg&&t.days<7?'im Schnitt pro Tag':'pro Tag'}`,txt:t.msg});
    if(r.dose)events.filter(e=>e.am[t.key]).forEach(e=>{const rd=rateVal(e.am[t.key],r.dose,I,true);if(rd.st==='high'||rd.st==='over')issues.push({sev:'warn',cat:'dose',key:t.key,pids:[e.p.id],fid:`split:${e.p.id}:${e.d.id}`,fix:{type:'split',pid:e.p.id,did:e.d.id},title:`${e.p.name} um ${fromMin(e.m)}: ${fmtA(e.am[t.key],I.u)} auf einmal`,txt:rd.msg})})});
  if(totals.omega3&&(totals.epa||totals.dha)){const o=totals.omega3,e=totals.epa?totals.epa.max:0,h=totals.dha?totals.dha.max:0;o.msg=`${o.msg} Davon EPA ${fmtInt(e)} mg, DHA ${fmtInt(h)} mg pro Tag.`}
  // Zeitpunkt und Bezug zum Essen
  const bed=toMin(ST().bed);
  events.forEach(e=>{const meal=e.d.meal||'egal',nm=`${e.p.name} (${fromMin(e.m)})`,ks=Object.keys(e.am),pid=[e.p.id];
    const fatHere=events.some(o=>o!==e&&Math.abs(o.m-e.m)<=30&&Object.keys(o.am).some(k=>ING[k]&&ING[k].fatSource)&&o.wds.some(w=>e.wds.includes(w)));
    if(ks.some(k=>ING[k]&&ING[k].fat&&!ING[k].fatSource)&&['egal','nuechtern','vor'].includes(meal)&&!fatHere)issues.push({sev:'tip',cat:'timing',pids:pid,fid:`meal:${e.p.id}:${e.d.id}`,fix:{type:'meal',pid:e.p.id,did:e.d.id,meal:'fett'},title:`${nm}: mit Fett nehmen`,txt:'Fettlösliche Vitamine werden zu einer Mahlzeit mit etwas Fett deutlich besser aufgenommen. Stell den Bezug auf „Zu einer Mahlzeit mit Fett“.'});
    if(ks.includes('magnesium')&&e.p.variant==='citrat'&&(e.d.slot==='schlafen'||(bed-e.m+1440)%1440<120))issues.push({sev:'tip',cat:'timing',pids:pid,fid:`slot:${e.p.id}:${e.d.id}`,fix:{type:'slot',pid:e.p.id,did:e.d.id,slot:'mittag'},title:`${nm}: Citrat lieber tagsüber`,txt:MG_VARIANT.citrat.tip});
    if(ks.includes('magnesium')&&e.p.variant==='bisglycinat'&&e.m<toMin('14:00'))issues.push({sev:'tip',cat:'timing',pids:pid,fid:`slot:${e.p.id}:${e.d.id}`,fix:{type:'slot',pid:e.p.id,did:e.d.id,slot:'schlafen'},title:`${nm}: Bisglycinat passt abends`,txt:MG_VARIANT.bisglycinat.tip});
    if(ks.includes('zinc')&&meal==='nuechtern')issues.push({sev:'info',cat:'timing',pids:pid,title:`${nm}: nüchtern`,txt:'Nüchtern wird Zink am besten aufgenommen. Wenn dir davon übel wird, nimm es zu einer leichten Mahlzeit ohne Vollkorn.'});
    if((ks.includes('nigella')||ks.includes('omega3'))&&['egal','nuechtern'].includes(meal))issues.push({sev:'tip',cat:'timing',pids:pid,fid:`meal:${e.p.id}:${e.d.id}`,fix:{type:'meal',pid:e.p.id,did:e.d.id,meal:'zu'},title:`${nm}: zum Essen`,txt:'Öle nüchtern machen oft Aufstoßen oder Magendruck. Zu einer Mahlzeit verträgst du sie besser.'});
    if(ks.includes('creatine')&&meal==='nuechtern')issues.push({sev:'info',cat:'timing',pids:pid,title:`${nm}: nüchtern`,txt:'Funktioniert auch nüchtern. Zu einer Mahlzeit mit Kohlenhydraten und Protein wird Kreatin etwas besser gespeichert.'})});
  // Wirkstoff-Hinweise
  if(totals.vitK2)issues.push({sev:'info',cat:'info',key:'vitK2',pids:Object.keys(totals.vitK2.parts),title:'Vitamin K2 und Blutverdünner',txt:'Wer gerinnungshemmende Medikamente wie Marcumar nimmt, darf Vitamin K nur nach ärztlicher Rücksprache ergänzen.'});
  if(totals.ashwagandha)issues.push({sev:'warn',cat:'info',key:'ashwagandha',pids:Object.keys(totals.ashwagandha.parts),title:'Ashwagandha: BfR rät zur Zurückhaltung',txt:'Mögliche Wirkungen auf Leber, Schilddrüse und Hormone sind kaum untersucht. Nicht bei Leber- oder Schilddrüsenerkrankungen. Bei Bauchschmerzen, dunklem Urin oder Gelbfärbung sofort absetzen.'});
  if(totals.vitD){const mo=new Date().getMonth();if(mo>=3&&mo<=8)issues.push({sev:'info',cat:'info',key:'vitD',pids:Object.keys(totals.vitD.parts),title:'Vitamin D im Sommer',txt:'Von April bis September bildet die Haut bei regelmäßigem Aufenthalt in der Sonne meist genug. Viele pausieren dann.'})}
  // Wechselwirkungen
  IXN.forEach(r=>{const A=events.filter(e=>e.am[r.a]),B=events.filter(e=>e.am[r.b]);if(!A.length||!B.length)return;
    const na=ING[r.a].n,nb=ING[r.b].n,pids=[...new Set([...A,...B].map(e=>e.p.id))];let gap=Infinity,same=false,pair=null;
    A.forEach(a=>B.forEach(b=>{if(!a.wds.some(w=>b.wds.includes(w)))return;if(a===b){same=true;return}const g=Math.min(Math.abs(a.m-b.m),1440-Math.abs(a.m-b.m));if(g<gap){gap=g;pair=[a,b]}}));
    const shareDay=same||pair;const title=`${na} + ${nb}`;
    if(r.t==='hemmt'){
      if(!shareDay)issues.push({sev:'good',cat:'ixn',pids,title:`${title}: nie am selben Tag`,txt:r.txt});
      else if(pair&&gap<r.gap)issues.push({sev:'warn',cat:'ixn',pids,fid:`gap:${r.a}:${r.b}`,fix:{type:'gap',cands:[...A,...B].filter(e=>!(e.am[r.a]&&e.am[r.b])).flatMap(e=>MOVE_SLOTS.map(slot=>({pid:e.p.id,did:e.d.id,slot})))},title:`${title}: zu nah beieinander`,txt:`${r.txt} ${pair[0].p.name} (${fromMin(pair[0].m)}) und ${pair[1].p.name} (${fromMin(pair[1].m)}) liegen nur ${gapTxt(gap)} auseinander. Besser mind. ${gapTxt(r.gap)} Abstand.`});
      else if(same&&!pair)issues.push({sev:'info',cat:'ixn',pids,title:`${title}: im selben Produkt`,txt:r.txt+' Bei Kombipräparaten lässt sich das nicht trennen.'});
      else issues.push({sev:'good',cat:'ixn',pids,title:`${title}: Abstand passt`,txt:`${r.txt} Dein Plan hält mind. ${gapTxt(r.gap)} Abstand ein.`})}
    else if(r.t==='foerdert'){const tog=same||(pair&&gap<=45);
      if(r.fat&&!tog&&A.every(a=>events.some(o=>o!==a&&Math.abs(o.m-a.m)<=30&&Object.keys(o.am).some(k=>ING[k]&&ING[k].fatSource)&&o.wds.some(w=>a.wds.includes(w)))))return;
      issues.push(tog?{sev:'good',cat:'ixn',pids,title:`${title}: zusammen ✓`,txt:r.txt}:{sev:r.loose?'good':'tip',cat:'ixn',pids,title:`${title}: ${r.loose?'ergänzen sich':'am besten zusammen'}`,txt:r.txt,...(r.loose?{}:{fid:`tog:${r.a}:${r.b}`,fix:{type:'tog',cands:[...B.flatMap(b=>A.filter(a=>SLOTS[a.d.slot]&&SLOTS[a.d.slot].ref).map(a=>({pid:b.p.id,did:b.d.id,slot:a.d.slot}))),...A.flatMap(a=>B.filter(b=>SLOTS[b.d.slot]&&SLOTS[b.d.slot].ref).map(b=>({pid:a.p.id,did:a.d.id,slot:b.d.slot})))]}})})}
    else if(r.t==='kombi')issues.push({sev:'good',cat:'ixn',pids,title:`${title}: ergänzen sich`,txt:r.txt});
    else issues.push({sev:'info',cat:'ixn',pids,title,txt:r.txt})});
  issues.sort((a,b)=>SEV_ORDER[a.sev]-SEV_ORDER[b.sev]);
  return{P,totals,issues,events}}

/* ---------- Beheben: Meldungen automatisch lösen ---------- */
// Sucht möglichst kleine Änderungen am Plan, bis die gewählten Meldungen verschwinden.
const MOVE_SLOTS=['morgens','fruehstueck','mittag','abend','schlafen'];
const FIX_ORDER={amt:0,split:1,slot:2,meal:3,gap:4,tog:5};
const stepOf=p=>p.form==='pulver'?0.5:1;
const wdOf=p=>{const m=p.days||{mode:'daily'};return m.mode==='days'?[...(m.wd||[])]:[0,1,2,3,4,5,6]};
const badCount=A=>A.issues.filter(i=>['bad','warn','tip'].includes(i.sev)).length;
function setSlot(d,slot){const s=SLOTS[slot],keepFat=d.meal==='fett'&&['zu','nach'].includes(s.meal);d.slot=slot;d.time=fromMin(doseMin(d));if(!keepFat)d.meal=s.meal||'egal';d.train=s.train||'egal'}
const slotName=d=>{const s=SLOTS[d.slot];return s&&s.ref?s.t.charAt(0).toLowerCase()+s.t.slice(1):'um '+fromMin(doseMin(d))};
function bestMove(L,cands,fid){let best=null;
  cands.forEach(c=>{const T=JSON.parse(JSON.stringify(L)),p=T.find(x=>x.id===c.pid),d=p&&p.doses.find(x=>x.id===c.did);if(!d||d.slot===c.slot)return;
    const old=doseMin(d);setSlot(d,c.slot);const A=analyze(T),still=A.issues.some(i=>i.fid===fid);
    const sc=(still?1000:0)+10*badCount(A)+Math.abs(doseMin(d)-old)/60;if(!best||sc<best.sc)best={sc,T,c,still,old,neu:doseMin(d),name:p.name,d}});
  return best&&!best.still?best:null}
function applyFix(L,is,A){const f=is.fix,P=id=>L.find(x=>x.id===id),D=(p,id)=>p&&p.doses.find(x=>x.id===id);
  if(f.type==='meal'){const p=P(f.pid),d=D(p,f.did);if(!d||d.meal===f.meal)return null;d.meal=f.meal;return{pid:p.id,txt:`${p.name}: jetzt ${MEALS[f.meal][1]}`}}
  if(f.type==='slot'){const p=P(f.pid),d=D(p,f.did);if(!d||d.slot===f.slot)return null;setSlot(d,f.slot);return{pid:p.id,txt:`${p.name}: jetzt ${slotName(d)} (${fromMin(doseMin(d))})`}}
  if(f.type==='split'){const p=P(f.pid),d=D(p,f.did),st=p?stepOf(p):1;if(!d||+d.qty<=st)return null;
    const a=Math.ceil(+d.qty/2/st)*st,b=Math.round((+d.qty-a)*100)/100,used=p.doses.map(x=>x.slot);d.qty=a;
    const slot=(doseMin(d)<toMin('14:00')?['abend','mittag','fruehstueck']:['fruehstueck','mittag','abend']).find(s=>!used.includes(s))||'abend';
    const nd={id:uid(),slot:'frei',time:'08:00',qty:b,meal:d.meal,train:'egal'};setSlot(nd,slot);p.doses.push(nd);
    return{pid:p.id,txt:`${p.name}: aufgeteilt in ${qtyTxt(p,a)} ${slotName(d)} und ${qtyTxt(p,b)} ${slotName(nd)}`}}
  if(f.type==='amt'){const t=A.totals[f.key];if(!t)return null;const avg=ING[f.key]&&ING[f.key].avg,ids=Object.keys(t.parts).sort((a,b)=>t.parts[b]-t.parts[a]);
    for(const id of ids){const p=P(id);if(!p||!p.doses.length)continue;const st=stepOf(p),big=p.doses.reduce((a,b)=>+b.qty>+a.qty?b:a);
      if(f.dir==='up'){
        if(avg&&wdOf(p).length<7){const n=wdOf(p).length+1;p.days=n>=7?{mode:'daily',wd:[]}:{mode:'days',wd:spreadDays(n)};return{pid:p.id,txt:`${p.name}: jetzt ${daysTxt(p)}`}}
        big.qty=Math.round((+big.qty+st)*100)/100;return{pid:p.id,txt:`${p.name}: ${qtyTxt(p,big.qty)} ${slotName(big)}`}}
      if(avg){if(+big.qty>st){big.qty=Math.round((+big.qty-st)*100)/100;return{pid:p.id,txt:`${p.name}: ${qtyTxt(p,big.qty)} ${slotName(big)}`}}
        const n=wdOf(p).length;if(n>1){p.days={mode:'days',wd:spreadDays(n-1,f.key==='zinc'?1:0)};return{pid:p.id,txt:`${p.name}: jetzt ${daysTxt(p)}`}}continue}
      if(+big.qty>st){big.qty=Math.round((+big.qty-st)*100)/100;return{pid:p.id,txt:`${p.name}: ${qtyTxt(p,big.qty)} ${slotName(big)}`}}
      if(p.doses.length>1){p.doses=p.doses.filter(x=>x!==big);return{pid:p.id,txt:`${p.name}: Einnahme ${slotName(big)} entfernt`}}
      const others=ids.filter(x=>x!==id).map(P).filter(Boolean);if(!others.length)continue;
      const used=new Set(others.flatMap(wdOf)),comp=[0,1,2,3,4,5,6].filter(w=>!used.has(w));
      if(comp.length&&comp.length<wdOf(p).length){p.days={mode:'days',wd:comp};return{pid:p.id,txt:`${p.name}: jetzt ${daysTxt(p)}, im Wechsel mit ${others.map(o=>o.name).join(', ')}`}}
      if(!comp.length&&others.length===1){const o=others[0];p.days={mode:'days',wd:[0,2,4]};o.days={mode:'days',wd:[1,3,5,6]};
        return{pid:p.id,txt:`${p.name} (Mo, Mi, Fr) und ${o.name} (Di, Do, Sa, So) im Wechsel`}}}
    return null}
  if(f.type==='gap'||f.type==='tog'){const b=bestMove(L,f.cands,is.fid);if(!b)return null;L.splice(0,L.length,...b.T);
    return{pid:b.c.pid,txt:`${b.name}: von ${fromMin(b.old)} auf ${fromMin(b.neu)} verschoben (${slotName(b.d)})`}}
  return null}
function autoFix(list,fids){const L=JSON.parse(JSON.stringify(list)),log=[],failed=[];
  const first=analyze(L).issues.filter(i=>i.fix&&fids.includes(i.fid)).sort((a,b)=>FIX_ORDER[a.fix.type]-FIX_ORDER[b.fix.type]);
  first.forEach(i0=>{let ok=false;for(let g=0;g<25;g++){const A=analyze(L),is=A.issues.find(i=>i.fid===i0.fid&&i.fix);if(!is){ok=true;break}
      const r=applyFix(L,is,A);if(!r)break;log.push(r)}
    if(!ok)failed.push(i0)});
  return{list:L,log,failed}}
const planLine=p=>`${daysTxt(p)} · ${p.doses.map(d=>`${fromMin(doseMin(d))} ${qtyTxt(p,d.qty)}${d.meal&&d.meal!==((SLOTS[d.slot]||{}).meal||'egal')?' '+(MEALS[d.meal][1]||'unabhängig vom Essen'):''}`).join(', ')}`;

/* ---------- Protokoll ---------- */
function supLogSet(k,pid,did,mode){const L=S.suppLog[k]=S.suppLog[k]||[],p=S.supps.find(x=>x.id===pid),d=p&&p.doses.find(x=>x.id===did);if(!p||!d)return;
  const i=L.findIndex(x=>x.pid===pid&&x.did===did),old=i>=0?L[i]:null;
  if(old){L.splice(i,1);if(!old.skip&&p.stock!=null)p.stock=Math.round((p.stock+old.qty)*100)/100}
  if(mode==='take'&&!(old&&!old.skip)){const t=k===todayKey()?fromMin(nowMin()):fromMin(doseMin(d));L.push({pid,did,qty:+d.qty||0,t});if(p.stock!=null)p.stock=Math.max(0,Math.round((p.stock-(+d.qty||0))*100)/100)}
  if(mode==='skip'&&!(old&&old.skip))L.push({pid,did,qty:0,skip:true,t:fromMin(nowMin())});
  if(!L.length)delete S.suppLog[k];save()}
function dailyQty(p){const n=(p.days&&p.days.mode==='days')?(p.days.wd||[]).length/7:1;return (p.doses||[]).reduce((a,d)=>a+(+d.qty||0),0)*n}
function stockDays(p){if(p.stock==null)return null;const q=dailyQty(p);return q>0?Math.floor(p.stock/q):null}
function istAmounts(p,days=7){const tk=todayKey(),out={};let n=0;
  for(let i=0;i<days;i++){const k=ymd(addDays(new Date(),-i));if(k<(p.since||k))continue;n++;
    (S.suppLog[k]||[]).filter(e=>e.pid===p.id&&!e.skip).forEach(e=>p.ings.forEach(g=>{const v=perUnit(p,g)*e.qty;out[g.key]=(out[g.key]||0)+v;const b=baseKey(g.key);if(b!==g.key)out[b]=(out[b]||0)+v}))}
  Object.keys(out).forEach(k=>out[k]/=Math.max(1,n));return{amounts:out,n}}

/* ---------- Bausteine ---------- */
const CHECK_SVG='<svg class="i" viewBox="0 0 24 24" style="width:18px;height:18px;stroke-width:3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const BELL_SVG='<svg class="i" viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
function doseRow(x,k){const tk=todayKey(),isT=k===tk,late=x.state==='open'&&(k<tk||(isT&&nowMin()>x.m+30));
  const st=x.state==='taken'?`genommen ${x.e.t||''}`:x.state==='skip'?'ausgelassen':late?(k<tk?'nicht genommen':'überfällig'):'';
  const sub=[qtyTxt(x.p,x.d.qty),doseAmtTxt(x.p,x.d),relTxt(x.d)].filter(Boolean).join(' · ');
  return `<div class="sdose ${x.state}${late?' late':''}"><span class="tm num">${fromMin(x.m)}</span>
    <span class="grow"><b>${esc(x.p.name)}</b><span class="sub">${esc(sub)}</span>${st||x.state==='open'?`<span class="sub">${st?`<span class="${late?'st-missed':x.state==='taken'?'st-met':''}">${st}</span>`:''}${x.state!=='taken'?`${st?' · ':''}<button class="link tiny" data-a="supSkip" data-k="${k}" data-pid="${x.p.id}" data-did="${x.d.id}">${x.state==='skip'?'Rückgängig':'Auslassen'}</button>`:''}</span>`:''}</span>
    <button class="chk" data-a="supToggle" data-k="${k}" data-pid="${x.p.id}" data-did="${x.d.id}" aria-pressed="${x.state==='taken'}" aria-label="${esc(x.p.name)} ${x.state==='taken'?'nicht genommen':'als genommen markieren'}">${x.state==='taken'?CHECK_SVG:''}</button></div>`}
function suppGroups(k,collapse){const tk=todayKey(),list=dayDoses(k),c=cur(),exp=c.gexp||{};if(!list.length)return '';
  const groups=[];list.forEach(x=>{const g=groups[groups.length-1];if(g&&g.m===x.m)g.items.push(x);else groups.push({m:x.m,items:[x]})});
  return `<div class="list sgroups">${groups.map(g=>{const open=g.items.filter(x=>x.state==='open').length,done=g.items.length-open,sl=SLOTS[g.items[0].d.slot];
    const late=open&&(k<tk||(k===tk&&nowMin()>g.m+30)),fold=collapse&&!open&&!exp[g.m];
    const label=sl&&sl.ref?sl.t:'';
    return `<div class="grp${late?' late':''}${!open?' done':''}"><button class="grow ghd" data-a="grpToggle" data-m="${g.m}" aria-expanded="${!fold}"><b class="num">${fromMin(g.m)}</b> <span class="muted small">${esc(label)}${label?' · ':''}${done}/${g.items.length}${!open?' ✓':late?' · offen':''}</span></button>
      ${open>1?`<button class="btn sm${late?' primary':''}" data-a="supTakeAt" data-m="${g.m}" data-k="${k}">Alle ✓</button>`:''}</div>${fold?'':g.items.map(x=>doseRow(x,k)).join('')}`}).join('')}</div>`}
function issueHtml(i){return `<div class="iss iss-${i.sev}"><i class="isd" aria-hidden="true"></i><span class="grow"><b>${esc(i.title)}</b><span class="small">${esc(i.txt)}</span></span></div>`}
function rangeBar(v,r,u,key){if(!r||(r.lo==null&&r.hi==null))return '';
  const lo=r.lo,hi=r.hi,ov=r.over!=null&&(hi==null||r.over>hi)?r.over:(r.over!=null?r.over:null);
  const top=Math.max((ov||hi||lo||1)*1.3,(hi||0)*1.3,(lo||0)*1.6)||1,pc=x=>Math.max(0,Math.min(100,x/top*100));
  const Z=[];let x0=0;const add=(to,c)=>{if(to>x0){Z.push([x0,to,c]);x0=to}};
  if(lo){add(lo*0.5,'zb');add(lo,'zw')}
  if(hi!=null){add(hi,'zg');if(ov!=null&&ov>hi){add(ov,'zw');add(top,'zb')}else if(ov!=null)add(top,'zb');else add(top,'zw')}else add(top,'zg');
  const f=x=>fmtA(x,u||'',null).trim();
  const ticks=[lo,hi,ov&&ov!==hi?ov:null].filter(x=>x!=null&&x>0);
  return `<div class="rbar2" aria-hidden="true"><div class="rtrack">${Z.map(([a,b,c])=>`<i class="z ${c}" style="left:${pc(a)}%;width:${pc(b)-pc(a)}%"></i>`).join('')}<i class="mk${v>top?' beyond':''}" style="left:${Math.min(98.5,pc(v))}%"></i></div>
    <div class="rticks">${ticks.map(t=>`<span style="left:${pc(t)}%">${f(t)}</span>`).join('')}</div>
    <div class="rlab"><span>${lo?'zu wenig':''}</span><span>passt</span><span>zu viel</span></div></div>`}
const ST_LABEL={vlow:'zu wenig',low:'knapp',ok:'passt',high:'viel',over:'zu viel',info:'Info'};
const stChip=s=>`<span class="chip st-${s}">${ST_LABEL[s]||''}</span>`;
const ST_RANK={over:4,vlow:3,high:2,low:2,ok:1,info:0};
function totalRow(t,detail=true){const I=ING[t.key];const v=t.v!=null?t.v:t.max;
  return `<div class="trow"><div class="rowflex"><span><b>${esc(t.name)}</b> <span class="num">${fmtA(v,t.u,t.key)}</span> <span class="muted tiny">${I&&I.avg&&t.days<7?'Ø pro Tag':t.days<7?`pro Einnahmetag (${t.days}× pro Woche)`:'pro Tag'}</span></span>${stChip(t.st)}</div>
    ${I&&t.r?rangeBar(v,t.r,t.u,t.key):''}${detail?`<span class="muted tiny">${esc(t.msg||'')}</span>`:''}</div>`}
function timeline(list){const ev=[];list.filter(p=>!p.paused).forEach(p=>(p.doses||[]).forEach(d=>ev.push({p,d,m:doseMin(d)})));ev.sort((a,b)=>a.m-b.m);
  const groups=[];ev.forEach(e=>{const g=groups[groups.length-1];if(g&&e.m-g.m<=15)g.items.push(e);else groups.push({m:e.m,items:[e]})});
  return groups.length?`<div class="tline">${groups.map(g=>`<div class="tl"><span class="tm num">${fromMin(g.m)}</span><span class="grow">${g.items.map(e=>`<span class="tli${cyclePause(e.p,todayKey())?' paused':''}"><b>${esc(e.p.name)}</b>${cyclePause(e.p,todayKey())?' <span class="tag">gerade Pause</span>':''} <span class="muted small">${esc([qtyTxt(e.p,e.d.qty),relTxt(e.d),(e.p.days&&e.p.days.mode!=='daily')?daysTxt(e.p):''].filter(Boolean).join(' · '))}</span></span>`).join('')}</span></div>`).join('')}</div>`:'<p class="muted small" style="margin:0">Noch keine Einnahmen geplant.</p>'}
function weekGrid(list){const ps=list.filter(p=>!p.paused);if(!ps.length)return '';
  const applies=(p,w)=>{const m=p.days||{mode:'daily'};if(m.mode==='days')return (m.wd||[]).includes(w);if(m.mode==='training'){const pw=planWeekdays().map(i=>(i+6)%7);return pw.length?pw.includes(w):null}return true};
  return `<div style="overflow-x:auto"><table class="wkgrid"><thead><tr><th></th>${WD_SHORT.map(w=>`<th>${w}</th>`).join('')}</tr></thead><tbody>${ps.map(p=>`<tr><td>${esc(p.name)}</td>${[0,1,2,3,4,5,6].map(w=>{const a=applies(p,w);return `<td>${a===null?'<i class="wd wd-q">?</i>':a?`<i class="wd wd-on">${(p.doses||[]).length>1?(p.doses||[]).length+'×':''}</i>`:'<i class="wd"></i>'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`}
function adhGrid(pid,days=30){let s='';for(let i=days-1;i>=0;i--){const k=ymd(addDays(new Date(),-i)),p=S.supps.find(x=>x.id===pid);
  if(!p||!supDue(p,k)||k>todayKey()){s+=`<i class="none" title="${fmtDay(k)}"></i>`;continue}
  const L=(S.suppLog[k]||[]).filter(e=>e.pid===pid),tk=L.filter(e=>!e.skip).length,n=p.doses.length;
  s+=`<i class="${tk>=n?'met':tk?'part':k===todayKey()?'open':'miss'}" title="${fmtDay(k)}: ${tk}/${n}"></i>`}return `<div class="adh">${s}</div>`}

/* ---------- Entwurf (Bearbeiten) ---------- */
function toDraft(p){return{id:p.id,preset:p.preset||null,variant:p.variant||null,name:p.name,form:p.form,per:fmtRaw(p.per),
  ings:p.ings.map(g=>({key:ING[g.key]?g.key:'custom',name:g.name||'',amount:fmtRaw(g.amount),unit:g.unit})),
  doses:p.doses.map(d=>({...d,qty:fmtRaw(d.qty)})),days:{mode:(p.days||{}).mode||'daily',wd:[...((p.days||{}).wd||[])]},cycle:p.cycle?{...p.cycle}:null,
  remind:p.remind!==false,stock:p.stock!=null?fmtRaw(p.stock):'',pack:p.pack!=null?fmtRaw(p.pack):'',notes:p.notes||'',paused:!!p.paused,since:p.since,why:p.why||[],createdMin:p.createdMin}}
function fromDraft(d){return{id:d.id||uid(),preset:d.preset||null,variant:d.variant||null,name:(d.name||'').trim()||'Supplement',form:d.form,per:parseNum(d.per)||1,
  ings:d.ings.filter(g=>parseNum(g.amount)>0&&(g.key!=='custom'||g.name.trim())).map(g=>g.key==='custom'?{key:'x:'+norm(g.name),name:g.name.trim(),amount:parseNum(g.amount),unit:g.unit}:{key:g.key,amount:parseNum(g.amount),unit:g.unit}),
  doses:d.doses.map(x=>({id:x.id||uid(),slot:x.slot,time:x.slot==='frei'?(x.time||'08:00'):fromMin(doseMin(x)),qty:parseNum(x.qty)||0,meal:x.meal||'egal',train:x.train||'egal'})).filter(x=>x.qty>0),
  days:{mode:d.days.mode,wd:d.days.mode==='days'?[...d.days.wd].sort():[]},cycle:d.cycle&&d.cycle.on>0?{on:+d.cycle.on,off:+d.cycle.off||0}:null,
  remind:d.remind!==false,stock:d.stock===''?null:parseNum(d.stock),pack:d.pack===''?null:parseNum(d.pack),notes:d.notes||'',paused:!!d.paused,since:d.since||todayKey(),why:d.why||[],...(d.createdMin!=null?{createdMin:d.createdMin}:{})}}
function ingOptions(sel){const ks=Object.keys(ING);return ks.map(k=>`<option value="${k}" ${sel===k?'selected':''}>${esc(ING[k].n)}</option>`).join('')+`<option value="custom" ${sel==='custom'?'selected':''}>Anderer Wirkstoff …</option>`}
function productForm(d,prefix,idx){   // prefix/idx: welcher Entwurf (Einzel-Bearbeitung oder Plan-Assistent)
  const a=`data-p="${prefix}" data-x="${idx}"`,uw=FORMS[d.form]||FORMS.kapsel;
  return `<label class="field">Name<input type="text" value="${esc(d.name)}" data-in="dN" ${a}></label>
    <div class="field"><span>Darreichungsform</span><div class="chips">${Object.entries(FORMS).map(([k,f])=>`<button class="${d.form===k?'on':''}" data-a="dForm" data-f="${k}" ${a}>${f.t}</button>`).join('')}</div></div>
    <div class="field"><span>Wirkstoffgehalt laut Packung</span>
      ${d.form==='pulver'||d.form==='fluessig'||d.perMulti||(parseNum(d.per)||1)!==1?`<div class="perline small">Gehalt bezieht sich auf <input class="w60" type="text" inputmode="decimal" value="${esc(d.per)}" data-in="dPer" ${a} aria-label="Bezugsmenge"> ${uw.many}${d.form!=='pulver'&&d.form!=='fluessig'?' zusammen':''}</div>
        <span class="muted tiny">${d.form==='pulver'?'Wie viel Wirkstoff steckt in wie viel Gramm Pulver (reines Kreatin: 1 g = 1 g).':d.form==='fluessig'?'Wie viel Wirkstoff steckt in wie viel ml.':'Nur ändern, wenn die Packung den Gehalt für mehrere Stück zusammen angibt (z. B. „2 Kapseln enthalten 1.000 mg“). Wie viele du nimmst, stellst du unten bei der Einnahme ein.'}</span>`
        :`<div class="perline small">Gehalt pro <b>1 ${uw.one}</b> <button class="link tiny" data-a="dPerMulti" ${a}>Packung nennt Gehalt für mehrere?</button></div>`}
      ${d.ings.map((g,i)=>`<div class="ingrow"><select data-in="dIng" data-i="${i}" data-f="key" ${a} aria-label="Wirkstoff">${ingOptions(g.key)}</select>
        <input type="text" inputmode="decimal" value="${esc(g.amount)}" placeholder="Menge" data-in="dIng" data-i="${i}" data-f="amount" ${a} aria-label="Menge">
        <select data-in="dIng" data-i="${i}" data-f="unit" ${a} aria-label="Einheit">${ingUnits(g.key==='custom'?null:g.key).map(u=>`<option ${g.unit===u?'selected':''}>${u}</option>`).join('')}</select>
        <button class="xbtn" data-a="dIngRm" data-i="${i}" ${a} aria-label="Wirkstoff entfernen">×</button>
        ${g.key==='custom'?`<input type="text" value="${esc(g.name)}" placeholder="Name des Wirkstoffs" data-in="dIng" data-i="${i}" data-f="name" ${a} style="grid-column:1/-1">`:''}</div>`).join('')}
      <button class="btn sm" data-a="dIngAdd" ${a} style="align-self:flex-start">+ Wirkstoff</button>
      ${d.preset&&SUPP_PRESETS[d.preset]&&SUPP_PRESETS[d.preset].hint?`<span class="muted tiny">${esc(SUPP_PRESETS[d.preset].hint)}</span>`:''}</div>`}
function doseForm(d,prefix,idx){const a=`data-p="${prefix}" data-x="${idx}"`,uw=FORMS[d.form]||FORMS.kapsel;
  return `${d.doses.map((x,i)=>`<div class="doseblk"><div class="rowflex"><b class="small">Einnahme ${i+1}</b>${d.doses.length>1?`<button class="xbtn" data-a="dDoseRm" data-i="${i}" ${a} aria-label="Einnahme entfernen">×</button>`:''}</div>
      <div class="grid2"><label class="field">Wann<select data-in="dDose" data-i="${i}" data-f="slot" ${a}>${Object.entries(SLOTS).map(([k,s])=>`<option value="${k}" ${x.slot===k?'selected':''}>${s.t}</option>`).join('')}</select></label>
        <label class="field">Uhrzeit<input type="time" value="${fromMin(doseMin(x))}" data-in="dDose" data-i="${i}" data-f="time" ${a}></label></div>
      <div class="grid2"><label class="field">${d.form==='pulver'?'Gramm':d.form==='fluessig'?'Milliliter':'Anzahl '+uw.many} pro Einnahme<input type="text" inputmode="decimal" value="${esc(x.qty)}" data-in="dDose" data-i="${i}" data-f="qty" ${a}></label>
        <label class="field">Essen<select data-in="dDose" data-i="${i}" data-f="meal" ${a}>${Object.entries(MEALS).map(([k,m])=>`<option value="${k}" ${x.meal===k?'selected':''}>${m[0]}</option>`).join('')}</select></label></div>
      <label class="field">Training<select data-in="dDose" data-i="${i}" data-f="train" ${a}>${Object.entries(TRAINREL).map(([k,m])=>`<option value="${k}" ${x.train===k?'selected':''}>${m[0]}</option>`).join('')}</select></label></div>`).join('')}
    <button class="btn sm" data-a="dDoseAdd" ${a} style="align-self:flex-start">+ Einnahme</button>
    <div class="field"><span>An welchen Tagen</span><div class="seg">${[['daily','Täglich'],['days','Wochentage'],['training','Trainingstage']].map(([k,t])=>`<button class="${d.days.mode===k?'on':''}" data-a="dDays" data-m="${k}" ${a}>${t}</button>`).join('')}</div>
      ${d.days.mode==='days'?`<div class="chips" style="margin-top:6px">${WD_SHORT.map((w,i)=>`<button class="${d.days.wd.includes(i)?'on':''}" data-a="dWd" data-i="${i}" ${a}>${w}</button>`).join('')}</div>`:''}
      ${d.days.mode==='training'?'<span class="muted tiny">Trainingstage = Tage mit gebuchtem Training oder laut Wochentag in deinem Plan.</span>':''}</div>
    <label class="check small"><input type="checkbox" ${d.cycle?'checked':''} data-in="dCycle" ${a}> Im Zyklus nehmen${d.cycle?`: <input class="w60" type="text" inputmode="numeric" value="${d.cycle.on}" data-in="dCycleN" data-f="on" ${a} aria-label="Wochen nehmen"> Wochen nehmen, <input class="w60" type="text" inputmode="numeric" value="${d.cycle.off}" data-in="dCycleN" data-f="off" ${a} aria-label="Wochen Pause"> Wochen Pause`:''}</label>
    ${d.cycle?`<label class="field">Zyklus begonnen am<input type="date" value="${d.since||todayKey()}" max="${todayKey()}" data-in="dSince" ${a}></label><span class="muted tiny">${esc(cycleNote(fromDraft(d),todayKey()))} In der Pause verschwindet es automatisch aus Tagesliste und Erinnerungen.</span>`:''}`}
function draftRef(el){const c=cur();return el.dataset.p==='plan'?c.list[Number(el.dataset.x)]:c.draft}
function refreshDraftCheck(){const c=cur(),box=$('#dcheck');if(!box)return;box.innerHTML=c.v==='suppPlan'?planCheckHtml(c):editCheckHtml(c);
  if(c.v==='suppPlan'){const ps=c.list.map(fromDraft),A=analyze(ps);ps.forEach((p,i)=>{const el=$('#pb-'+i);if(el)el.innerHTML=cardBars(p,A);const cd=$('#pc-'+i);if(cd)cd.dataset.st=worstSt(p,A)})}}
function editCheckHtml(c){const p=fromDraft(c.draft),others=S.supps.filter(x=>x.id!==p.id),A=analyze([...others,p]);
  const keys=[...new Set(p.ings.map(g=>baseKey(g.key)))],mine=A.issues.filter(i=>i.pids&&i.pids.includes(p.id)&&i.sev!=='good'),good=A.issues.filter(i=>i.pids&&i.pids.includes(p.id)&&i.sev==='good');
  return `<div class="panel">${keys.length?keys.map(k=>A.totals[k]?totalRow(A.totals[k]):'').join(''):'<span class="muted small">Trag oben den Wirkstoffgehalt ein.</span>'}
    ${others.length&&keys.some(k=>A.totals[k]&&Object.keys(A.totals[k].parts).length>1)?'<span class="muted tiny">Mengen inklusive deiner anderen Supplements.</span>':''}</div>
    ${mine.length||good.length?`<div class="isslist">${[...mine,...good].map(issueHtml).join('')}</div>`:''}`}
function cardBars(p,A){const ks=[...new Set(p.ings.map(g=>baseKey(g.key)))];
  return ks.map(k=>{const t=A.totals[k];if(!t)return '<span class="muted tiny">Menge oder Gehalt fehlt.</span>';const I=ING[k],v=t.v!=null?t.v:t.max;
    return `<div class="trow"><div class="rowflex"><span class="small"><b>${esc(t.name)}</b> <span class="num">${fmtA(v,t.u,k)}</span> <span class="muted tiny">${I&&I.avg&&t.days<7?'Ø pro Tag':t.days<7?'pro Einnahmetag':'pro Tag'}${Object.keys(t.parts).length>1?' · alle Produkte':''}</span></span>${stChip(t.st)}</div>${I&&t.r?rangeBar(v,t.r,t.u,k):''}</div>`}).join('')}
function worstSt(p,A){return p.ings.map(g=>A.totals[baseKey(g.key)]&&A.totals[baseKey(g.key)].st).filter(Boolean).sort((a,b)=>ST_RANK[b]-ST_RANK[a])[0]||'info'}
function planCheckHtml(c){const A=analyze(c.list.map(fromDraft)),bad=A.issues.filter(i=>i.sev!=='good'),good=A.issues.filter(i=>i.sev==='good');
  return `<h2>Tagesplan</h2><div class="panel">${timeline(c.list.map(fromDraft))}</div>
    <h2>Woche</h2><div class="panel">${weekGrid(c.list.map(fromDraft))}</div>
    <h2>Mengen-Check</h2><div class="panel">${Object.values(A.totals).filter(t=>!t.part).map(t=>totalRow(t)).join('')||'<span class="muted small">Noch keine Mengen.</span>'}</div>
    <h2>Hinweise</h2>${A.issues.some(i=>i.fix)?`<button class="btn primary wide" data-a="fixStart" data-src="plan" style="margin-bottom:8px">Beheben (${A.issues.filter(i=>i.fix).length})</button>`:''}<div class="isslist">${[...bad,...good].map(issueHtml).join('')||'<div class="panel muted small">Keine Hinweise.</div>'}</div>`}

/* ---------- Benachrichtigungen ---------- */
const NOTIFY_DEF={enabled:true,supps:true,lead:0,follow:30,steps:true,stepsAt:'18:00',nutr:true,nutrAt:'20:00',workout:true,workoutAt:'09:00',week:true,sync:true,syncAt:'21:00',stock:true,body:true,quiet:true,quietFrom:'23:30',quietTo:'06:30'};
const NS=()=>Object.assign({},NOTIFY_DEF,S.settings.notify||{});
const notifSupported=()=>'Notification' in window;
const isStandalone=()=>!!(window.navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));
function inQuiet(N,m){if(!N.quiet)return false;const a=toMin(N.quietFrom),b=toMin(N.quietTo);return a<b?(m>=a&&m<b):(m>=a||m<b)}
function syncedToday(){return S.lastSync&&ymd(new Date(S.lastSync))===todayKey()}
function nudges(now=new Date()){
  const N=NS(),tk=todayKey(),mins=now.getHours()*60+now.getMinutes(),out=[],en=S.settings.dashboard;
  const grp={};dayDoses(tk).filter(x=>x.state==='open'&&x.p.remind!==false).forEach(x=>(grp[x.m]=grp[x.m]||[]).push(x));
  Object.keys(grp).map(Number).sort((a,b)=>a-b).forEach(m=>{const xs=grp[m],at=m-(+N.lead||0),late=mins>m+30,one=xs.length===1,sl=SLOTS[xs[0].d.slot];
    if(mins<at)return;const when=sl&&sl.ref?sl.t:fromMin(m);
    out.push({id:`s:${tk}:${m}`,kind:'supp',at,m,late,items:xs.map(x=>({pid:x.p.id,did:x.d.id})),go:'supps',
      title:`Supplement-Erinnerung · ${fromMin(m)}${sl&&sl.ref?' '+sl.t.charAt(0).toLowerCase()+sl.t.slice(1):''}`,
      body:(late?'Noch nicht abgehakt: ':'Jetzt dran: ')+xs.map(x=>`${x.p.name} (${qtyTxt(x.p,x.d.qty)})`).join(', ')});
    if(N.follow>0&&mins>=m+(+N.follow))out.push({id:`s2:${tk}:${m}`,kind:'supp2',at:m+(+N.follow),go:'supps',hidden:true,title:`Noch nicht abgehakt (${fromMin(m)})`,body:xs.map(x=>x.p.name).join(', ')})});
  const d=S.days[tk]||{};
  if(en.includes('steps')&&mins>=toMin(N.stepsAt)){const g=S.settings.stepGoal,st=d.steps||0;
    if(st<g)out.push({id:`g:steps:${tk}`,kind:'steps',at:toMin(N.stepsAt),go:'steps',title:`Noch ${fmtInt(g-st)} Schritte bis zum Ziel`,body:`${fmtInt(st)} von ${fmtInt(g)}${syncedToday()?'':' (Stand vom letzten Sync)'}. Ca. ${Math.max(5,Math.round((g-st)/110))} Minuten zügig gehen.`})}
  if(en.includes('nutrition')&&mins>=toMin(N.nutrAt)&&hasNutr(d)){const tg=effNutrition(),miss=NUTR.filter(([k])=>tg[k]&&tg[k].min!=null&&(d[k]||0)<tg[k].min).map(([k,t,u])=>`${t} ${fmtInt(tg[k].min-(d[k]||0))} ${u}`);
    if(miss.length)out.push({id:`g:nutr:${tk}`,kind:'nutr',at:toMin(N.nutrAt),go:'nutrition',title:'Ernährungsziel noch offen',body:'Es fehlen noch: '+miss.join(', ')+'.'})}
  if(en.includes('workout')&&mins>=toMin(N.workoutAt)){const n=nextTraining();
    if(n&&n.today&&!n.doneToday.length)out.push({id:`g:wo:${tk}`,kind:'workout',at:toMin(N.workoutAt),go:'workout',title:`Heute steht ${n.today.name} an`,body:n.today.exercises.slice(0,3).map(e=>e.name).join(' · ')+(n.today.exercises.length>3?' …':'')});
    const ws=weekStart(new Date()),c=wCount(ws),left=wTarget()-c,daysLeft=7-wdIdx(tk);
    if(left>0&&left>=daysLeft)out.push({id:`g:week:${tk}`,kind:'week',at:toMin(N.workoutAt),go:'workout',title:`Noch ${left} Einheit${left>1?'en':''} diese Woche`,body:`Nur noch ${daysLeft} Tag${daysLeft>1?'e':''} bis Sonntag. ${c} von ${wTarget()} geschafft.`})}
  {const tg=effNutrition(),pT=tg.protein&&tg.protein.min,d=S.days[tk]||{},have=d.protein||0;if(pT&&mins>=toMin('19:00')&&have<pT*0.8&&hasNutr(d))out.push({id:`g:prot:${tk}`,kind:'nutr',at:toMin('19:00'),go:'track',title:`Noch ${fmtInt(pT-have)} g Protein offen`,body:'Zum Beispiel 500 g Magerquark (≈ 60 g) oder ein Shake (≈ 25 g).'})}
  if(mins>=toMin(N.syncAt)&&!syncedToday()&&!S.demo)out.push({id:`g:sync:${tk}`,kind:'sync',at:toMin(N.syncAt),go:'sync',title:'Heute noch nicht synchronisiert',body:'Hol deine Schritte und Nährwerte, damit deine Ziele stimmen.'});
  S.supps.filter(p=>!p.paused).forEach(p=>{const dl=stockDays(p);if(dl!=null&&dl<=5&&mins>=toMin('10:00'))out.push({id:`st:${tk}:${p.id}`,kind:'stock',at:toMin('10:00'),pid:p.id,go:'supps',title:`${p.name}: Vorrat fast leer`,body:dl<=0?'Nichts mehr da laut Vorrat.':`Reicht noch ca. ${dl} Tag${dl===1?'':'e'}.`})});
  {const wn=['Bauch','Taille'].find(m=>S.settings.measures.includes(m))||'Bauch',me=mEntries(wn),lastM=me.length?me[me.length-1].k:null,age=lastM?(parseYmd(tk)-parseYmd(lastM))/864e5:99,wd=wdIdx(tk);
    if(age>=7&&(wd===0||wd===6)&&mins>=toMin('08:00'))out.push({id:`g:body:${tk}`,kind:'body',at:toMin('08:00'),go:'body',title:`${wn}umfang messen`,body:`${lastM?'Letzte Messung vor '+Math.round(age)+' Tagen':'Noch nie gemessen'}. Morgens nüchtern auf Nabelhöhe, dauert 1 Minute.`})}
  return out}
const KIND_FLAG={supp:'supps',supp2:'supps',steps:'steps',nutr:'nutr',workout:'workout',week:'week',sync:'sync',stock:'stock',body:'body'};
async function showNotif(n){try{if(!notifSupported()||Notification.permission!=='granted')return false;
  const opt={body:n.body,tag:n.id,icon:'icon-512.png',badge:'icon-180.png',data:{go:n.go||''}};
  const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
  if(reg&&reg.showNotification){await reg.showNotification(n.title,opt);return true}new Notification(n.title,opt);return true}catch(e){return false}}
function updateBadge(list){try{const n=list.filter(x=>x.kind==='supp').reduce((a,x)=>a+x.items.length,0);if(navigator.setAppBadge){n?navigator.setAppBadge(n):navigator.clearAppBadge()}}catch(e){}}
let notifyBusy=false;
async function runNotify(){if(notifyBusy)return;notifyBusy=true;try{
  const N=NS(),now=new Date(),m=now.getHours()*60+now.getMinutes(),list=nudges(now);updateBadge(list);
  const sent=S.notifSent=S.notifSent||{};let ch=false;const cut=Date.now()-3*864e5;Object.keys(sent).forEach(k=>{if(sent[k]<cut){delete sent[k];ch=true}});
  for(const n of list){if(sent[n.id])continue;sent[n.id]=Date.now();ch=true;
    if(!N.enabled||!N[KIND_FLAG[n.kind]]||inQuiet(N,m))continue;if(n.kind==='supp2'&&!(N.follow>0))continue;
    if(m-n.at>90)continue;   // zu alt: nur in der App anzeigen
    const ok=await showNotif(n);if(!ok&&document.visibilityState==='visible'&&!n.hidden)toast(n.title)}
  if(ch)save()}finally{notifyBusy=false}}
function buildIcs(){const now=new Date(),day=ymd(now).replace(/-/g,''),stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),N=NS();
  const E=s=>String(s).replace(/\\/g,'\\\\').replace(/[;,]/g,m=>'\\'+m).replace(/\n/g,'\\n'),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FitDash//Erinnerungen//DE','CALSCALE:GREGORIAN','X-WR-CALNAME:FitDash'];
  const BY=['MO','TU','WE','TH','FR','SA','SU'];
  const ev=(id,title,desc,min,rr)=>{min=Math.min(min,1434);const t=m=>`${day}T${pad(Math.floor(m/60))}${pad(m%60)}00`;
    L.push('BEGIN:VEVENT',`UID:${id}@fitdash`,`DTSTAMP:${stamp}`,`DTSTART:${t(min)}`,`DTEND:${t(min+5)}`,`RRULE:${rr}`,`SUMMARY:${E(title)}`,`DESCRIPTION:${E(desc)}`,'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${E(title)}`,'TRIGGER:PT0M','END:VALARM','END:VEVENT')};
  let n=0;
  S.supps.filter(p=>!p.paused&&p.remind!==false).forEach(p=>(p.doses||[]).forEach(d=>{const m=p.days||{mode:'daily'};let rr='FREQ=DAILY';
    if(m.mode==='days')rr='FREQ=WEEKLY;BYDAY='+(m.wd||[]).map(i=>BY[i]).join(',');
    else if(m.mode==='training'){const pw=planWeekdays().map(i=>(i+6)%7);if(pw.length)rr='FREQ=WEEKLY;BYDAY='+pw.sort().map(i=>BY[i]).join(',')}
    ev(`sup-${p.id}-${d.id}`,`FitDash: ${p.name}`,[qtyTxt(p,d.qty),relTxt(d)].filter(Boolean).join(' · '),doseMin(d),rr);n++}));
  if(N.steps&&S.settings.dashboard.includes('steps')){ev('goal-steps','FitDash: Schritte checken','Schau, wie viele Schritte noch fehlen.',toMin(N.stepsAt),'FREQ=DAILY');n++}
  if(N.nutr&&S.settings.dashboard.includes('nutrition')){ev('goal-nutr','FitDash: Ernährungsziel checken','Protein und Ballaststoffe noch offen?',toMin(N.nutrAt),'FREQ=DAILY');n++}
  if(N.sync){ev('goal-sync','FitDash: Synchronisieren','Kurzbefehl starten und Daten einfügen.',toMin(N.syncAt),'FREQ=DAILY');n++}
  L.push('END:VCALENDAR');return{ics:L.join('\r\n'),n}}

/* ---------- Beispieldaten ---------- */
function seedSupps(d){const t=new Date(),since=ymd(addDays(t,-24));const id=()=>Math.random().toString(36).slice(2,10);
  const mk=(name,preset,form,ings,doses,days,extra={})=>Object.assign({id:id(),preset,name,variant:null,form,per:1,ings,doses:doses.map(([slot,qty,meal])=>({id:id(),slot,time:'08:00',qty,meal:meal||'zu',train:'egal'})),days:days||{mode:'daily',wd:[]},cycle:null,remind:true,stock:null,pack:null,notes:'',paused:false,since,why:[]},extra);
  d.supps=[mk('Kreatin-Monohydrat','creatine','pulver',[{key:'creatine',amount:1,unit:'g'}],[['fruehstueck',5]],null,{stock:118}),
    mk('Vitamin D3 + K2','d3k2','tropfen',[{key:'vitD',amount:1000,unit:'IE'},{key:'vitK2',amount:20,unit:'µg'}],[['fruehstueck',1,'fett']]),
    mk('Omega-3','omega3','softgel',[{key:'omega3',amount:500,unit:'mg'}],[['fruehstueck',2]],null,{stock:9}),
    mk('Zink','zinc','tablette',[{key:'zinc',amount:25,unit:'mg'}],[['fruehstueck',1]],{mode:'days',wd:[1,4]}),
    mk('Magnesium-Bisglycinat','mgBis','kapsel',[{key:'magnesium',amount:150,unit:'mg'}],[['schlafen',1,'egal']],null,{variant:'bisglycinat'})];
  d.suppLog={};   // wird erst nach dem Laden aufgerufen (d === S)
  for(let i=24;i>=0;i--){const k=ymd(addDays(t,-i));dayDoses(k).forEach((x,j)=>{if(i===0&&x.m>nowMin())return;if((i*7+j*3)%11===0)return;(d.suppLog[k]=d.suppLog[k]||[]).push({pid:x.p.id,did:x.d.id,qty:x.d.qty,t:fromMin(x.m+((i+j)%4)*4)})})}}

/* ==========================================================================
   Tracken: Essen, Getränke, Wasser, Barcode (Open Food Facts), Foto-Erkennung
   ========================================================================== */
const MEAL_DEF=[['breakfast','Frühstück',['morgens','fruehstueck']],['lunch','Mittagessen',['mittag']],['dinner','Abendessen',['abend']],['snack','Snacks',['vorTraining','nachTraining','schlafen','frei']],['drinks','Getränke',[]]];
const MEAL_NAME=Object.fromEntries(MEAL_DEF.map(([k,t])=>[k,t]));
const NUT_KEYS=[['kcal','Kalorien','kcal'],['protein','Eiweiß','g'],['fat','Fett','g'],['carbs','Kohlenhydrate','g'],['sugar','davon Zucker','g'],['fiber','Ballaststoffe','g'],['salt','Salz','g']];
const WATER={id:'water',name:'Wasser',unit:'ml',n:{kcal:0,protein:0,fat:0,carbs:0,sugar:0,fiber:0,salt:0},drink:true,water:true};
const foodById=id=>id==='water'?WATER:(S.foods||{})[id];
const unitOf=f=>f&&f.unit==='ml'?'ml':'g';
function mealNow(){const m=nowMin(),t=ST();if(m<toMin(t.breakfast)+150)return 'breakfast';if(m<toMin(t.lunch)+150)return 'lunch';if(m<toMin(t.dinner)-60)return 'snack';if(m<toMin(t.dinner)+150)return 'dinner';return 'snack'}
function entryNut(e){const n=(e.snap&&e.snap.n)||{},f=e.amt/100,o={};NUT_KEYS.forEach(([k])=>o[k]=(+n[k]||0)*f);return o}
function foodTotals(k){const L=(S.foodLog||{})[k]||[],t={kcal:0,protein:0,fat:0,carbs:0,sugar:0,fiber:0,salt:0,water:0,fluid:0,meals:{}};
  L.forEach(e=>{const n=entryNut(e);NUT_KEYS.forEach(([x])=>t[x]+=n[x]);const m=t.meals[e.meal]=t.meals[e.meal]||{kcal:0,n:0};m.kcal+=n.kcal;m.n++;
    if(e.snap&&e.snap.unit==='ml'&&(e.meal==='drinks'||e.snap.drink)){t.fluid+=e.amt;if(e.snap.water)t.water+=e.amt}});return t}
// Trinkmenge: EFSA-Gesamtwasser (2,5 l Männer, 2,0 l Frauen) abzüglich ca. 20 % aus Essen, mind. 30 ml/kg, +500 ml an Trainingstagen
// Kreatin: kein belegter Mehrbedarf, praktische Empfehlung ca. 1 Glas (250 ml) pro 3–5 g
function creatineOn(k){return (S.supps||[]).filter(p=>supDue(p,k)).reduce((a,p)=>a+(p.doses||[]).reduce((b,d)=>b+p.ings.filter(g=>g.key==='creatine').reduce((c,g)=>c+perUnit(p,g)*(+d.qty||0),0),0),0)}
function waterParts(k){const w=(latestWeight()||{}).v||75,base=Math.max(S.profile.sex==='w'?1600:2000,30*w),tr=isTrainingDay(k)?500:0,cg=creatineOn(k),cr=cg>0?250*Math.max(1,Math.ceil(cg/5)):0;
  return{base,tr,cr,cg,total:Math.round((base+tr+cr)/50)*50}}
function waterGoal(k){if(S.settings.waterGoal)return S.settings.waterGoal;return waterParts(k).total}
// Ernährungswerte aus dem Tagebuch in die Tageswerte übernehmen (App hat Vorrang vor dem Sync)
function syncFoodDay(k){const L=(S.foodLog||{})[k]||[],d=S.days[k];
  if(!L.some(e=>!(e.snap&&e.snap.water))){if(d&&d.nutrSrc==='app'){['kcal','protein','fat','carbs','fiber'].forEach(x=>delete d[x]);delete d.nutrSrc}return}
  const t=foodTotals(k);upsertDay(k,{kcal:Math.round(t.kcal),protein:Math.round(t.protein*10)/10,fat:Math.round(t.fat*10)/10,carbs:Math.round(t.carbs*10)/10,fiber:Math.round(t.fiber*10)/10,nutrSrc:'app'})}
function addEntry(k,food,amt,meal,pu){const L=(S.foodLog[k]=S.foodLog[k]||[]);
  const e={id:uid(),fid:food.id,meal,amt:Math.round(amt*10)/10,pu:pu||undefined,t:fromMin(nowMin()),snap:{name:food.name+(food.brand?` (${food.brand})`:''),unit:unitOf(food),n:{...food.n},drink:!!food.drink,water:!!food.water}};
  L.push(e);if(food.id!=='water'&&S.foods[food.id]){const f=S.foods[food.id];f.uses=(f.uses||0)+1;f.last=e.amt;f.lastPu=pu?pu.name:null;f.lastUsed=Date.now()}syncFoodDay(k);save();return e}
function cycleInfo(p,k){if(!p.cycle||!p.since)return null;const L=(p.cycle.on+p.cycle.off)*7,d=Math.floor((parseYmd(k)-parseYmd(p.since))/864e5);if(d<0)return null;
  const pos=d%L,pause=pos>=p.cycle.on*7,left=pause?L-pos:p.cycle.on*7-pos;return{pause,week:Math.floor((pause?pos-p.cycle.on*7:pos)/7)+1,weeks:pause?p.cycle.off:p.cycle.on,until:ymd(addDays(parseYmd(k),left))}}
function cycleNote(p,k){const c=cycleInfo(p,k);if(!c)return '';const dt=parseYmd(c.until).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'long'});
  return c.pause?`Zykluspause (Woche ${c.week} von ${c.weeks}). Ab ${dt} steht es automatisch wieder im Plan.`:`Einnahmephase, Woche ${c.week} von ${c.weeks}. Pause ab ${dt}.`}

/* ---------- Open Food Facts ---------- */
const OFF='https://world.openfoodfacts.org';
function offToFood(p){const n=p.nutriments||{},num=x=>{const v=parseFloat(x);return isFinite(v)?Math.round(v*10)/10:0};
  let kcal=n['energy-kcal_100g'];if(kcal==null&&(n['energy-kj_100g']!=null||n.energy_100g!=null))kcal=(n['energy-kj_100g']??n.energy_100g)/4.184;
  if(kcal==null)return null;const q=String(p.quantity||''),ml=/\d\s*(ml|cl|l)\b/i.test(q);
  const f={id:'off'+(p.code||uid()),name:(p.product_name_de||p.product_name||'Unbenannt').trim(),brand:String(p.brands||'').split(',')[0].trim(),barcode:p.code||'',unit:ml?'ml':'g',
    n:{kcal:Math.round(kcal),protein:num(n.proteins_100g),fat:num(n.fat_100g),carbs:num(n.carbohydrates_100g),sugar:num(n.sugars_100g),fiber:num(n.fiber_100g),salt:num(n.salt_100g)},
    portions:[],src:'off',drink:ml};
  const sq=parseFloat(p.serving_quantity);if(sq>0)f.portions.push({name:'Portion',amt:sq});
  const pq=parseFloat(p.product_quantity);if(pq>0&&(!sq||Math.abs(pq-sq)>1))f.portions.push({name:'Packung',amt:pq});
  else if(!pq){const m=q.match(/(\d+[.,]?\d*)\s*(kg|g|l|ml|cl)\b/i);if(m){let v=parseFloat(m[1].replace(',','.'));const u=m[2].toLowerCase();v*=u==='kg'||u==='l'?1000:u==='cl'?10:1;if(v>0&&(!sq||Math.abs(v-sq)>1))f.portions.push({name:'Packung',amt:Math.round(v)})}}
  return f}
async function offLookup(code){const r=await fetch(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_de,brands,nutriments,quantity,product_quantity,serving_size,serving_quantity`);
  if(!r.ok){if(r.status===404)return null;throw new Error('http '+r.status)}const j=await r.json();if(!j||j.status!==1||!j.product)return null;return offToFood({...j.product,code})}
async function offSearch(q){const r=await fetch(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&lc=de&fields=code,product_name,product_name_de,brands,nutriments,quantity,product_quantity,serving_size,serving_quantity`);
  if(!r.ok)throw new Error('http '+r.status);const j=await r.json();return (j.products||[]).map(offToFood).filter(Boolean)}

/* ---------- Externe Bibliotheken (nur bei Bedarf geladen) ---------- */
const LIBS={zxing:['https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js','https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js'],tess:['https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js','https://unpkg.com/tesseract.js@5/dist/tesseract.min.js']};
const libLoaded={};
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>{s.remove();rej(new Error(src))};document.head.appendChild(s)})}
async function loadLib(k){if(libLoaded[k])return;for(const u of LIBS[k]){try{await loadScript(u);libLoaded[k]=true;return}catch(e){}}throw new Error('Bibliothek konnte nicht geladen werden (keine Internetverbindung?)')}

/* ---------- Barcode scannen ---------- */
let SCAN=null;
const normCode=c=>String(c||'').replace(/\D/g,'');
async function scanStart(ctx){const m=$('#modal');SCAN={ctx,stop:null};
  m.innerHTML=`<div class="sheet scansheet" role="dialog" aria-modal="true" aria-label="Barcode scannen"><div class="scanwrap"><video id="scanv" playsinline muted autoplay></video><div class="scanframe"></div></div>
    <p class="small" id="scanmsg" style="margin:0;text-align:center">Kamera startet …</p>
    <div class="rowflex"><button class="btn" data-a="scanStop">Abbrechen</button><label class="btn" for="bcPhoto" style="cursor:pointer">Foto statt Live</label></div></div>`;m.hidden=false;
  const v=$('#scanv'),msg=t=>{const e=$('#scanmsg');if(e)e.textContent=t};
  try{
    if('BarcodeDetector' in window){const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});
      const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});v.srcObject=st;await v.play();msg('Barcode in den Rahmen halten');let alive=true;
      SCAN.stop=()=>{alive=false;st.getTracks().forEach(t=>t.stop())};
      const loop=async()=>{if(!alive)return;try{const r=await det.detect(v);if(r&&r[0]&&r[0].rawValue){scanDone(r[0].rawValue);return}}catch(e){}setTimeout(loop,180)};loop();return}
    msg('Scanner wird geladen …');await loadLib('zxing');if(!SCAN)return;
    const reader=new ZXingBrowser.BrowserMultiFormatReader();msg('Barcode in den Rahmen halten');
    const ctrl=await reader.decodeFromConstraints({video:{facingMode:'environment'}},v,(res,err,c)=>{if(res){c.stop();scanDone(res.getText())}});
    if(SCAN)SCAN.stop=()=>ctrl.stop();else ctrl.stop();
  }catch(e){msg(e&&e.name==='NotAllowedError'?'Kein Kamerazugriff. Erlaube die Kamera in den Einstellungen oder nimm „Foto statt Live“.':'Live-Scan nicht möglich: '+(e.message||e)+'. Nimm „Foto statt Live“ oder tippe den Code ein.')}}
function scanClose(){if(SCAN&&SCAN.stop)try{SCAN.stop()}catch(e){}$('#modal').hidden=true;$('#modal').innerHTML=''}
function scanDone(code){const ctx=SCAN?SCAN.ctx:{};scanClose();SCAN=null;try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}handleCode(code,ctx)}
async function decodePhoto(file){
  if('BarcodeDetector' in window){try{const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']}),bmp=await createImageBitmap(file),r=await det.detect(bmp);if(r&&r[0])return r[0].rawValue}catch(e){}}
  await loadLib('zxing');const url=URL.createObjectURL(file);try{const r=await new ZXingBrowser.BrowserMultiFormatReader().decodeFromImageUrl(url);return r.getText()}finally{URL.revokeObjectURL(url)}}
async function handleCode(raw,ctx){const code=normCode(raw);if(code.length<6){toast('Kein gültiger Barcode');return}
  ctx=ctx||{};const own=Object.values(S.foods).find(f=>normCode(f.barcode)===code);
  if(own){push({v:'foodAmount',fid:own.id,meal:ctx.meal||mealNow(),k:ctx.k||todayKey()});return}
  toast('Suche in Open Food Facts …');
  try{const f=await offLookup(code);if(f){S.foods[f.id]=f;save();push({v:'foodAmount',fid:f.id,meal:ctx.meal||mealNow(),k:ctx.k||todayKey(),found:true});return}
    push({v:'foodEdit',draft:newFoodDraft({barcode:code}),then:ctx,msg:`Barcode ${code} ist in keiner Datenbank. Leg das Produkt einmal an, beim nächsten Scan kennt FitDash es.`})}
  catch(e){push({v:'foodEdit',draft:newFoodDraft({barcode:code}),then:ctx,msg:'Keine Verbindung zu Open Food Facts. Du kannst das Produkt selbst anlegen.'})}}

/* ---------- Nährwerte per Foto (Texterkennung) ---------- */
/* Texterkennung ist bei Nährwerttabellen fehleranfällig: Komma verschluckt (12,5 → 125), "g" als 9 gelesen (12,5g → 12,59 / 5g → 59),
   o statt 0. Deshalb pro Wert mehrere Lesarten bilden und die Kombination wählen, die zu den kcal passt (4·EW + 4·KH + 9·Fett + 2·BS). */
function numCands(tok,g9){if(tok==null)return[];let t=String(tok).trim().replace(/^[<~≈]\s*/,'').replace(/(\d)\s*[oO]|[oO]\s*(?=[.,]\d)/g,(m,a)=>(a||'')+'0').replace(/(\d)\s*[lI|](?=\d)/g,'$11').replace(/\s+/g,'');
  const m=t.match(/^(\d+)(?:[.,](\d+))?(g|9|mg)?/i);if(!m)return[];const ip=m[1],dp=m[2]||'',u=(m[3]||'').toLowerCase(),out=[];const add=(v,pen,why)=>{if(isFinite(v)&&v>=0&&!out.some(o=>Math.abs(o.v-v)<1e-9))out.push({v,pen,why})};
  add(parseFloat(ip+(dp?'.'+dp:'')),0,'roh');
  if(g9&&!u&&(dp||ip).endsWith('9')&&(dp.length||ip.length>=2)){out[0].pen=0.15;add(dp?parseFloat(ip+(dp.length>1?'.'+dp.slice(0,-1):'')):parseFloat(ip.slice(0,-1)||'0'),0,'g als 9')}
  if(!u&&dp.length>=2&&dp.endsWith('9'))add(parseFloat(ip+'.'+dp.slice(0,-1)),0.02,'g als 9');
  if(!u&&!dp&&ip.length>=2&&ip.endsWith('9'))add(parseFloat(ip.slice(0,-1)||'0'),0.08,'g als 9');
  if(!dp&&ip.length>=2)add(parseFloat(ip)/10,0.12,'Komma fehlt');
  if(!dp&&ip.length>=3)add(parseFloat(ip)/100,0.2,'Komma fehlt');
  if(!u&&!dp&&ip.length>=3&&ip.endsWith('9'))add(parseFloat(ip.slice(0,-1))/10,0.15,'Komma fehlt, g als 9');
  return out}
function parseNutri(text){const raw={},lines=String(text||'').toLowerCase().replace(/[|]/g,' ').split(/\n+/);
  const tokAfter=(l,re)=>{const i=l.search(re);if(i<0)return null;const rest=l.slice(i).replace(re,'');const m=rest.match(/(?:<\s*)?\d[\d\s.,oO]*?(?:\s*(?:mg|g|9))?(?=\s|$|[a-np-zäöü%\/(])/i);return m?m[0]:(/spuren/.test(rest)?'0':null)};
  const all=lines.join(' ').replace(/(\d)\s*[,.]\s*(\d)/g,'$1.$2');let kcal=null,m=all.match(/(\d+(?:\.\d+)?)\s*k\s*c\s*a\s*[l1i]/);if(m)kcal=parseFloat(m[1]);
  else{m=all.match(/(\d+(?:\.\d+)?)\s*k\s*j/);if(m)kcal=parseFloat(m[1])/4.184}
  if(kcal&&kcal>950){const c=numCands(String(Math.round(kcal))).filter(x=>x.v<=950);kcal=c.length?c[0].v:null}
  const rules=[['protein',/eiwei\w*|protein\w*/],['carbs',/kohlen\s*hydrat\w*|kohlenhydr\w*/],['sugar',/zucker\w*/],['fiber',/ballast\s*stoff\w*/],['salt',/salz\w*/]];
  lines.forEach(l=>{if(/^\W*(fett|fat)\b/.test(l)&&!/s(ä|a)ure/.test(l)&&raw.fat==null){const v=tokAfter(l,/fett|fat/);if(v!=null)raw.fat=v}
    rules.forEach(([k,re])=>{if(raw[k]==null&&re.test(l)&&!(k==='protein'&&/milch\s*eiwei/.test(l)&&raw.protein)){const v=tokAfter(l,re);if(v!=null)raw[k]=v}})});
  const toks=Object.values(raw),g9=toks.filter(t=>/9\s*$/.test(t.trim())&&!/g\s*$/i.test(t.trim())).length>=3&&!toks.some(t=>/\dg?\s*g\s*$|\d\s+g\s*$/i.test(t.trim())&&!/9\s*$/.test(t.trim()));
  const C={};Object.keys(raw).forEach(k=>{C[k]=numCands(raw[k],g9).filter(x=>x.v<=100).sort((a,b)=>a.pen-b.pen);if(!C[k].length)delete C[k]});
  const out={},fix={};if(kcal!=null)out.kcal=Math.round(kcal);
  const pick=(k,v)=>{out[k]=Math.round(v.v*100)/100;if(v.why!=='roh')fix[k]=v.why};
  const P=C.protein||[{v:null,pen:0}],F=C.fat||[{v:null,pen:0}],K=C.carbs||[{v:null,pen:0}],B=C.fiber?C.fiber[0].v:0;
  let best=null;P.forEach(p=>F.forEach(f=>K.forEach(c=>{const sum=(p.v||0)+(f.v||0)+(c.v||0);if(sum>100.5)return;let sc=p.pen+f.pen+c.pen;
    if(kcal){const est=4*(p.v||0)+4*(c.v||0)+9*(f.v||0)+2*(B||0);sc+=Math.abs(est-kcal)/Math.max(kcal,40)}
    if(!best||sc<best.sc)best={sc,p,f,c}})));
  if(best){if(best.p.v!=null)pick('protein',best.p);if(best.f.v!=null)pick('fat',best.f);if(best.c.v!=null)pick('carbs',best.c)}
  if(C.sugar){const lim=out.carbs!=null?out.carbs+0.05:100,c=C.sugar.filter(x=>x.v<=lim);if(c.length)pick('sugar',c[0])}
  if(C.fiber)pick('fiber',C.fiber[0]);
  if(C.salt){const c=C.salt.filter(x=>x.v<=25);if(c.length)pick('salt',c[0])}
  Object.defineProperty(out,'_fix',{value:fix,enumerable:false});return out}
/* Bild für die Texterkennung aufbereiten: größer, Graustufen, Kontrast */
async function prepImage(file){try{const bmp=await createImageBitmap(file),sc=Math.min(2.5,Math.max(1,1800/Math.max(bmp.width,bmp.height)));const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*sc);cv.height=Math.round(bmp.height*sc);
  const g=cv.getContext('2d');g.drawImage(bmp,0,0,cv.width,cv.height);const im=g.getImageData(0,0,cv.width,cv.height),d=im.data;let lo=255,hi=0;const L=new Uint8ClampedArray(d.length/4);
  for(let i=0,j=0;i<d.length;i+=4,j++){const y=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];L[j]=y;if(y<lo)lo=y;if(y>hi)hi=y}const r=Math.max(1,hi-lo);
  for(let i=0,j=0;i<d.length;i+=4,j++){const y=Math.max(0,Math.min(255,(L[j]-lo)*255/r));d[i]=d[i+1]=d[i+2]=y}g.putImageData(im,0,0);return cv}catch(e){return file}}
async function ocrLabel(file){await loadLib('tess');const w=await Tesseract.createWorker('deu');try{const img=await prepImage(file);const {data}=await w.recognize(img);const vals=parseNutri(data.text);return{text:data.text,vals,fix:vals._fix||{}}}finally{w.terminate()}}

/* ---------- Bausteine ---------- */
function nutCheck(n){const v=k=>parseNum(n[k]),kc=v('kcal'),p=v('protein')||0,f=v('fat')||0,c=v('carbs')||0,b=v('fiber')||0;if(!kc||!(p||f||c))return '';
  const est=4*p+4*c+9*f+2*b,dv=(est-kc)/kc,sum=p+f+c;
  if(sum>100.5)return `<div class="iss iss-bad"><i class="isd"></i><span class="grow"><b>Kann nicht stimmen</b><span class="small">Eiweiß, Fett und Kohlenhydrate ergeben zusammen ${fmt1(sum)} g pro 100 g. Wahrscheinlich fehlt ein Komma.</span></span></div>`;
  if(Math.abs(dv)>0.15)return `<div class="iss iss-warn"><i class="isd"></i><span class="grow"><b>Passt nicht ganz zusammen</b><span class="small">Aus den Makros ergeben sich ca. ${fmtInt(est)} kcal, eingetragen sind ${fmtInt(kc)}. Prüf Kommas und ob ein „g“ als 9 gelesen wurde.</span></span></div>`;
  return `<span class="small pos">✓ kcal und Makros passen zusammen</span>`}
function newFoodDraft(o={}){return{id:null,name:'',brand:'',barcode:'',unit:'g',drink:false,n:{kcal:'',protein:'',fat:'',carbs:'',sugar:'',fiber:'',salt:''},portions:[],...o,
  n:{kcal:'',protein:'',fat:'',carbs:'',sugar:'',fiber:'',salt:'',...(o.n||{})}}}
function foodRow(f,meal,k){const kc=f.n.kcal;return `<button class="rowbtn" data-a="foodPick" data-f="${esc(f.id)}" data-m="${meal}" data-k="${k}"><span class="grow"><b>${f.recipe?'🍲 ':''}${esc(f.name)}</b>${f.brand?` <span class="muted small">${esc(f.brand)}</span>`:''}<br><span class="muted tiny">${fmtInt(kc)} kcal · ${fmt1(f.n.protein)} g Eiweiß pro 100 ${unitOf(f)}${f.src==='off'?' · Open Food Facts':''}${f.last?` · zuletzt ${fmt1(f.last)} ${unitOf(f)}`:''}</span></span><span class="muted">+</span></button>`}
function macroBar(lbl,v,t,u,cls){const lo=t&&t.min,hi=t&&t.max,rng=lo!=null&&hi!=null&&hi>lo,tg=rng?hi:t&&(lo??hi);return `<div class="mrow"><div class="rowflex"><span class="small">${lbl}</span><span class="small num"><b>${fmt1(v)}</b>${tg?` / ${rng?fmtInt(lo)+'–'+fmtInt(hi):fmt1(tg)}`:''} ${u}</span></div>${tg?bar(v/tg,rng&&v>hi?'bad':cls):''}</div>`}
function weekStrip(k){const ws=weekStart(parseYmd(k)),tk=todayKey(),tg=effNutrition().kcal,ref=tg?(tg.max??tg.min):null;
  return `<div class="wstrip"><button class="wsnav" data-a="trWeek" data-d="-7" aria-label="Vorwoche">‹</button>${Array.from({length:7},(_,i)=>{const d=ymd(addDays(ws,i)),t=foodTotals(d),fut=d>tk,dd=S.days[d]||{};if(!t.kcal&&dd.kcal>0&&dd.nutrSrc!=='app')t.kcal=dd.kcal;const has=t.kcal>0||t.fluid>0;
    const st=!has?'':ref?(tg.max!=null&&t.kcal>tg.max?'over':tg.min!=null&&t.kcal<tg.min?'under':'ok'):'ok';
    return `<button class="wsday${d===k?' on':''}${d===tk?' today':''}" data-a="trDay" data-k="${d}" ${fut?'disabled':''}><span class="tiny">${WD[i]}</span><b class="num">${parseYmd(d).getDate()}</b><span class="tiny num ws-${st}">${has?fmtInt(t.kcal):'·'}</span></button>`}).join('')}<button class="wsnav" data-a="trWeek" data-d="7" ${addDays(ws,7)>new Date()?'disabled':''} aria-label="Nächste Woche">›</button></div>`}
function mealSupps(k,slots){if(!S.supps||!S.supps.length||!slots.length)return '';const xs=dayDoses(k).filter(x=>slots.includes(x.d.slot));if(!xs.length)return '';
  return `<div class="msupp"><span class="tiny muted">Dazu laut Supplement-Plan:</span><div class="chips">${xs.map(x=>`<button class="${x.state==='taken'?'on':''}" data-a="supToggle" data-k="${k}" data-pid="${x.p.id}" data-did="${x.d.id}" aria-pressed="${x.state==='taken'}">${x.state==='taken'?'✓ ':''}${esc(x.p.name)} · ${esc(qtyTxt(x.p,x.d.qty))}${x.d.meal==='fett'?' · mit Fett':''}</button>`).join('')}</div></div>`}

/* ---------- Ausklappbare Bereiche (Zustand bleibt beim Neuzeichnen erhalten) ---------- */
const FOLDS={};
const statFold=(id,title,sub,body)=>fold(id,title,sub,body,{open:!S.settings.foldStats});
function fold(id,title,sub,body,o={}){const open=id in FOLDS?FOLDS[id]:!!o.open;
  return `<details class="fold${o.cls?' '+o.cls:''}" data-fold="${id}" ${open?'open':''}><summary>${o.icon?`<span class="ico ${o.iconCls||''}">${o.icon}</span>`:''}<span class="grow"><b>${title}</b>${sub?`<span class="fsub">${sub}</span>`:''}</span></summary><div class="fb">${body}</div></details>`}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.fold)FOLDS[d.dataset.fold]=d.open},true);
/* ---------- Navigation ---------- */
let tab='home';
const stacks={home:[{v:'dashboard'}],track:[{v:'track',k:null}],cal:[{v:'calendar',month:null}],stats:[{v:'stats',seg:'weight',per:'week'}],sync:[{v:'sync'}],more:[{v:'more'}]};
const cur=()=>stacks[tab][stacks[tab].length-1];
function push(o){stacks[tab].push(o);render();window.scrollTo(0,0)}
// back, switchTab, render: siehe 10-shell.js
function applyTheme(){const t=S.settings.theme||'system',r=document.documentElement;r.dataset.size=S.settings.uiSize||'m';
  if(t==='system')delete r.dataset.theme;else r.dataset.theme=t;
  let m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m)}
  m.content=getComputedStyle(document.body).getPropertyValue('--bg').trim()||'#f2f4f7'}
function refreshLive(){const c=cur(),r=VIEWS[c.v](c);$('#live').innerHTML=r.top||''}
let toastT;function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2400)}

