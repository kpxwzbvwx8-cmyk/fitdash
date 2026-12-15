"use strict";
/* ---------- Import ---------- */
const KEYMAP={stundenschritte:'stepsHour',schrittestunde:'stepsHour',schritte:'steps',steps:'steps',aktiv:'active',aktive:'active',active:'active',kcal:'kcal',kalorien:'kcal',energie:'kcal',nahrungsenergie:'kcal',protein:'protein',eiweiss:'protein','eiweiß':'protein',fett:'fat',fat:'fat',kh:'carbs',kohlenhydrate:'carbs',carbs:'carbs',ballaststoffe:'fiber',fiber:'fiber',datum:'date',date:'date',ruhe:'resting',ruheenergie:'resting',resting:'resting',gewicht:'weight',weight:'weight',schlaf:'sleep',sleep:'sleep',schlafdauer:'sleep',schlafwert:'sleepScore',schlafscore:'sleepScore',schlafindex:'sleepScore'};
// Schlaf: "7,2" (Stunden), "7:12", "7 Std. 12 Min.", "432 min" oder Sekunden
function parseSleep(raw){let t=String(raw).toLowerCase().trim();
  // deutsche Zahlen: 25.920 (Tausenderpunkt) oder 25.920,5 → 25920 bzw. 25920.5
  if(/\d\.\d{3}(?!\d)/.test(t)&&!/:\d/.test(t))t=t.replace(/(\d)\.(?=\d{3}(?!\d))/g,'$1');t=t.replace(',','.');let m=t.match(/(\d+)\s*:\s*(\d{1,2})/);if(m)return +m[1]+m[2]/60;
  const h=t.match(/(\d+(?:\.\d+)?)\s*(?:h|std|stunden?)/),mi=t.match(/(\d+)\s*(?:m|min|minuten?)\b/);if(h||mi)return (h?+h[1]:0)+(mi?mi[1]/60:0);
  const v=parseFloat(t);if(!(v>0))return null;return v<=24?v:v<=1440?v/60:v/3600}
const MONTHS=['jan','feb','mär','apr','mai','jun','jul','aug','sep','okt','nov','dez'];
const MONTHS_EN=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const WEEKDAYS=[['sonntag','sunday'],['montag','monday'],['dienstag','tuesday'],['mittwoch','wednesday'],['donnerstag','thursday'],['freitag','friday'],['samstag','saturday']];
function monthIdx(w){w=w.toLowerCase().replace('ä','a').slice(0,3);let i=MONTHS.map(m=>m.replace('ä','a')).indexOf(w);if(i<0)i=MONTHS_EN.indexOf(w);if(w==='mrz')i=2;return i}
function noYear(d,m){ // Datum ohne Jahr: dieses Jahr, außer es läge in der Zukunft
  const now=new Date();let x=new Date(now.getFullYear(),m,d);if(x>addDays(now,1))x=new Date(now.getFullYear()-1,m,d);return ymd(x)}
function parseDate(v){
  v=String(v).trim().toLowerCase();if(!v)return null;
  let m=v.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if(m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m=v.match(/(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?!\d)/); if(m) return `${m[3].length===2?'20'+m[3]:m[3]}-${pad(m[2])}-${pad(m[1])}`;
  m=v.match(/(\d{1,2})\.?\s+([a-zäöü]{3,})\.?,?\s+(\d{4})/); if(m&&monthIdx(m[2])>=0) return `${m[3]}-${pad(monthIdx(m[2])+1)}-${pad(m[1])}`;
  m=v.match(/([a-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/); if(m&&monthIdx(m[1])>=0) return `${m[3]}-${pad(monthIdx(m[1])+1)}-${pad(m[2])}`;
  m=v.match(/(\d{1,2})\.?\s+([a-zäöü]{3,})/); if(m&&monthIdx(m[2])>=0) return noYear(+m[1],monthIdx(m[2]));
  m=v.match(/([a-z]{3,})\.?\s+(\d{1,2})(?!\d)/); if(m&&monthIdx(m[1])>=0) return noYear(+m[2],monthIdx(m[1]));
  m=v.match(/(\d{1,2})\.(\d{1,2})\.(?!\d)/); if(m) return noYear(+m[1],+m[2]-1);
  if(/vorgestern/.test(v)) return ymd(addDays(new Date(),-2));
  if(/gestern|yesterday/.test(v)) return ymd(addDays(new Date(),-1));
  if(/heute|today/.test(v)) return todayKey();
  for(let i=0;i<7;i++){if(WEEKDAYS[i].some(w=>v.includes(w))){const t=new Date();let back=(t.getDay()-i+7)%7;if(back===0)back=7;return ymd(addDays(t,-back))}}
  return null;
}
function importText(text){
  try{S.lastImport={t:Date.now(),raw:String(text).slice(0,12000),len:String(text).length}}catch(e){}
  const blocks=[];let cur=null;
  for(const line of String(text).split(/\r?\n/)){
    const m=line.match(/^\s*([A-Za-zÄÖÜäöüß]+)\s*[:=]\s*(.*)$/);
    if(/^\s*fitdash\s*$/i.test(line)){if(cur&&Object.keys(cur).length)blocks.push(cur);cur={};continue}
    if(!m) continue; const f=KEYMAP[m[1].toLowerCase()]; if(!f) continue;
    cur=cur||{};
    if(f==='date'){if(cur.date||cur.badDate){blocks.push(cur);cur={}}const dk=parseDate(m[2]);if(dk){cur.date=dk;const hm=m[2].match(/T(\d{1,2}):|\s(\d{1,2}):\d{2}/);cur.hour=hm?+(hm[1]??hm[2]):null}else if(m[2].trim())cur.badDate=m[2].trim()}
    else if(f==='weight'){const w=parseImportNum(m[2]);if(w&&w>20)cur.weight=w}
    else if(f==='sleep'){const h=parseSleep(m[2]);if(h!=null&&h>0&&h<=16)cur.sleep=Math.round(h*100)/100}
    else if(f==='sleepScore'){const v=parseImportNum(m[2]);if(v>0&&v<=100)cur.sleepScore=Math.round(v)}
    else{const raw=String(m[2]).trim();let v=parseImportNum(raw)??0;if(/^-?\d{1,3}\.\d{3}(?![\d.,])\s*[a-zA-Zäöü]*$/.test(raw)&&['steps','stepsHour','kcal','active','resting'].includes(f))v=Math.round(v*1000);cur[f]=v}   // 8.193 Schritte = 8193
  }
  if(cur&&Object.keys(cur).length) blocks.push(cur);
  const done=[];importText.bad=[];
  // Stundenschritte von Watch und iPhone: pro Stunde den höheren Wert, dann zum Tag addieren
  // Schritte zusammenführen (Watch und iPhone):
  //  - mit Uhrzeit (Gruppieren nach Stunde): pro Stunde den höheren Wert, dann Stunden addieren
  //  - ohne Uhrzeit (Gruppieren nach Tag) oder als "schritte": pro Tag den höheren Wert
  const hourly={},daily={};importText.noHour=0;
  for(const b of blocks){
    if(b.badDate)continue;const k=b.date||todayKey();
    if(b.stepsHour!=null){
      if(b.hour!=null){const day=hourly[k]=hourly[k]||{};day[b.hour]=Math.max(day[b.hour]||0,b.stepsHour)}
      else daily[k]=Math.max(daily[k]||0,b.stepsHour);
      delete b.stepsHour;
    }
    if(b.steps!=null){daily[k]=Math.max(daily[k]||0,b.steps);delete b.steps}
  }
  new Set([...Object.keys(hourly),...Object.keys(daily)]).forEach(k=>{
    const v=hourly[k]?Object.values(hourly[k]).reduce((a,x)=>a+x,0):daily[k];
    blocks.push({date:k,steps:Math.round(v)});if(S.lastImport&&k===todayKey())S.lastImport.steps={mode:hourly[k]?'hour':'day',v:Math.round(v),hours:hourly[k]?Object.keys(hourly[k]).length:0};
  });
  for(const b of blocks){
    if(b.badDate){importText.bad.push(b.badDate);continue}
    const k=b.date||todayKey(); const vals={};
    ['steps','active','resting',...NUTR.map(n=>n[0])].forEach(f=>{if(b[f]!=null) vals[f]=fixScale(f,b[f])});
    if(b.weight){(S.body[k]=S.body[k]||{}).weight=Math.round(b.weight*10)/10}
    if(b.sleep!=null||b.sleepScore!=null){const d=S.days[k]=S.days[k]||{};if(b.sleep!=null)d.sleep=b.sleep;if(b.sleepScore!=null)d.sleepScore=b.sleepScore}
    if(!Object.keys(vals).length){if(b.weight||b.sleep!=null||b.sleepScore!=null)done.push(k);continue}
    upsertDay(k,vals); done.push(k);
  }
  try{const per={};blocks.forEach(b=>{if(b.badDate)return;const k=b.date||todayKey(),o=per[k]=per[k]||{};['steps','active','resting','kcal','protein','sleep','sleepScore'].forEach(f=>{if(b[f]!=null)o[f]=b[f]});if(b.weight)o.weight=b.weight});
    S.lastImport.days=per;S.lastImport.bad=importText.bad.length;S.lastImport.blocks=blocks.length}catch(e){}
  if(done.length){S.lastSync=Date.now();save()}
  return done;
}
function showSync(c){tab='home';if(c.err){stacks.home=[stacks.home[0],c]}else{stacks.home=[stacks.home[0]];pendingSync=false;toast(c.msg||'Daten übernommen')}render();window.scrollTo(0,0)}
function doImport(text){
  const done=importText(text);
  const bad=importText.bad||[];
  const noHourMsg='';
  if(bad.length&&!done.length){const c=stacks.sync[0];c.msg=null;c.err=`Das Datum wurde nicht erkannt: „${esc(bad[0])}“. Bitte schick diesen Text an Claude oder stell im Kurzbefehl beim Startdatum das Format „ISO 8601“ ein.`;showSync(c);return}
  if(!done.length&&noHourMsg){const c=stacks.sync[0];c.msg=null;c.err=noHourMsg;showSync(c);return}
  if(!done.length){
    const c=stacks.sync[0];c.msg=null;
    c.err=String(text||'').trim()?`Im eingefügten Text wurden keine Werte erkannt. Angekommen ist: „${esc(String(text).trim().slice(0,160))}“`:'Die Zwischenablage war leer. Der Kurzbefehl hat nichts kopiert: Prüfe, ob am Ende „In Zwischenablage kopieren“ mit „Text“ steht.';
    showSync(c);const b=$('#pastebox');if(b)b.value=String(text||'');return}
  stacks.sync[0].err=noHourMsg||null;
  [...new Set(done)].forEach(x=>{if((S.foodLog||{})[x]&&S.foodLog[x].length)syncFoodDay(x)});save();
  const days=[...new Set(done)].sort(),k=days[days.length-1],d=S.days[k]||{};
  const c=stacks.sync[0]; c.msg=days.length>1?`${days.length} Tage übernommen (${fmtDay(days[0])} bis ${fmtDay(k)}).${bad.length?` ${bad.length} Block/Blöcke mit unbekanntem Datum übersprungen.`:''}`:`${fmtDayLong(k)}: ${fmtInt(d.steps)} Schritte, ${fmtInt(d.kcal)} kcal, ${fmt1(d.protein)} g Protein`;
  toast('Daten übernommen');
  showSync(c);
}

