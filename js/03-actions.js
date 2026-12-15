"use strict";
/* ---------- Aktionen ---------- */
const A={
  push:el=>{if(el.closest&&el.closest('#modal')&&!$('#modal').hidden)closeRecap();push({v:el.dataset.v,id:el.dataset.id})},
  tab:el=>switchTab(el.dataset.t),
  clearDemo(){S=defaults();save();toast('Beispieldaten gelöscht');render()},
  toggleGoal(el){const k=el.dataset.k,a=S.settings.dashboard;S.settings.dashboard=a.includes(k)?a.filter(x=>x!==k):[...a,k];save();render()},
  moveGoal(el){const a=S.settings.dashboard,i=a.indexOf(el.dataset.k),j=i+Number(el.dataset.d);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];save();render()},
  woView(el){cur().view=el.dataset.v;S.settings.woView=el.dataset.v;save();render()},
  startOn(el){const k=$('#tDate').value;if(!k){toast('Bitte ein Datum wählen');return}el.dataset.k=k>todayKey()?todayKey():k;A.startSession(el)},
  woSplit(el){cur().split=el.dataset.id;render()},
  woMode(el){S.settings.weeklyMode=el.dataset.v;if(el.dataset.v==='split'&&!activeSplit()&&splits()[0])S.settings.activeSplit=splits()[0].id;save();render()},
  splitAct(el){S.settings.activeSplit=el.dataset.id;S.settings.weeklyMode='split';save();render();toast('Wochenziel: Split einmal pro Woche')},
  splitNew(){const sp={id:uid(),name:'Neuer Split',ids:[]};splits().push(sp);save();push({v:'splitEdit',id:sp.id});setTimeout(()=>{const i=$('#spName');if(i){i.focus();i.select()}},80)},
  spTog(el){const sp=splits().find(x=>x.id===el.dataset.id);if(!sp)return;const t=el.dataset.t;sp.ids=sp.ids.includes(t)?sp.ids.filter(x=>x!==t):[...sp.ids,t];save();render()},
  spMove(el){const sp=splits().find(x=>x.id===el.dataset.id),i=sp.ids.indexOf(el.dataset.t),j=i+Number(el.dataset.d);if(j<0||j>=sp.ids.length)return;[sp.ids[i],sp.ids[j]]=[sp.ids[j],sp.ids[i]];save();render()},
  spDel(){cur().confirm=true;render()},spDelNo(){cur().confirm=false;render()},
  spDelYes(el){S.splits=splits().filter(x=>x.id!==el.dataset.id);if(S.settings.activeSplit===el.dataset.id){S.settings.activeSplit=S.splits[0]?S.splits[0].id:null}save();back();toast('Split gelöscht')},
  weekly(el){S.settings.weekly=Math.max(1,Math.min(14,S.settings.weekly+Number(el.dataset.d)));save();render()},
  planMine(){$('#planbox').value=MY_PLAN;cur().text=MY_PLAN;cur().preview=parsePlan(MY_PLAN);render();$('#planbox').value=MY_PLAN},
  planPreview(){const t=$('#planbox').value;cur().text=t;cur().preview=parsePlan(t);render();$('#planbox').value=t},
  planSave(){const list=cur().preview||[];
    list.forEach(p=>{const ex=S.templates.find(t=>norm(t.name)===norm(p.name));if(ex)ex.exercises=p.exercises;else{const nid=uid();S.templates.push({id:nid,name:p.name,exercises:p.exercises});const sp=activeSplit();if(sp)sp.ids.push(nid)}});
    save();back();toast(list.length+' Vorlagen gespeichert')},
  newTemplate(el){push({v:'tedit',split:el&&el.dataset.split&&el.dataset.split!=='none'?el.dataset.split:null,draft:{name:'',exercises:[{name:'',sets:3,reps:'8-12'}]}})},
  editTemplate(el){const t=S.templates.find(x=>x.id===el.dataset.id);push({v:'tedit',id:t.id,draft:{name:t.name,exercises:t.exercises.map(e=>({name:e.name,sets:e.sets,reps:repRange(e).replace('–','-'),rest:e.rest??''}))}})},
  tAdd(){cur().draft.exercises.push({name:'',sets:3,reps:'8-12'});render()},
  tRm(el){cur().draft.exercises.splice(Number(el.dataset.i),1);render()},
  tSave(){const c=cur(),d=c.draft;if(!d.name.trim()){toast('Bitte einen Namen eingeben');return}
    const ex=d.exercises.filter(e=>e.name.trim()).map(e=>({name:e.name.trim(),sets:Math.max(1,parseInt(e.sets)||1),...(parseRange(e.reps)||{repsMin:10,repsMax:10}),...(parseInt(e.rest)>0?{rest:parseInt(e.rest)}:{})}));
    if(c.id){Object.assign(S.templates.find(t=>t.id===c.id),{name:d.name.trim(),exercises:ex})}else{const nid=uid();S.templates.push({id:nid,name:d.name.trim(),exercises:ex});const sp=c.split&&splits().find(x=>x.id===c.split);if(sp)sp.ids.push(nid)}
    save();back();toast('Vorlage gesichert')},
  tDel(){cur().confirmDel=true;render()},tDelNo(){cur().confirmDel=false;render()},
  tDelYes(){const id=cur().id;S.templates=S.templates.filter(t=>t.id!==id);save();stacks[tab]=stacks[tab].filter(x=>!(x.v==='template'&&x.id===id)&&!(x.v==='tedit'&&x.id===id));render();toast('Vorlage gelöscht')},
  startSession(el){const t=S.templates.find(x=>x.id===el.dataset.id);
    const d0={templateId:t.id,title:t.name,date:el.dataset.k||todayKey(),updT:false};d0.ex=t.exercises.map(e=>{const sg=suggestFor(d0,e.name);return{name:e.name,sets:Array.from({length:e.sets},()=>({w:sg&&sg.w>0?fmtRaw(sg.w):'',r:''}))}});
    push({v:'session',draft:d0})},
  editSession(el){const s=S.sessions.find(x=>x.id===el.dataset.id);
    push({v:'session',draft:{id:s.id,templateId:s.templateId,title:s.title,date:s.date,updT:false,ex:s.exercises.map(e=>({name:e.name,...(e.orig?{orig:e.orig}:{}),sets:e.sets.map(x=>({w:fmtRaw(x.w),r:String(x.r)}))}))}})},
  sAddSet(el){const e=cur().draft.ex[Number(el.dataset.i)],l=e.sets[e.sets.length-1];e.sets.push({w:l?l.w:'',r:l?l.r:''});render()},
  sRmSet(el){cur().draft.ex[Number(el.dataset.i)].sets.splice(Number(el.dataset.j),1);render()},
  sRmEx(el){cur().draft.ex.splice(Number(el.dataset.i),1);render()},
  sAddEx(){cur().draft.ex.push({name:'',sets:[{w:'',r:''},{w:'',r:''},{w:'',r:''}]});render()},
  sSave(){const d=cur().draft;
    const exs=d.ex.filter(e=>e.name.trim()).map(e=>({name:e.name.trim(),sets:e.sets.map(s=>({w:parseNum(s.w),r:parseNum(s.r)})).filter(s=>s.w!=null||s.r!=null).map(s=>({w:s.w||0,r:Math.round(s.r||0)}))}));
    const title=d.title.trim()||'Training';
    if(d.id) Object.assign(S.sessions.find(s=>s.id===d.id),{title,date:d.date,exercises:exs});
    else S.sessions.push({id:uid(),ts:Date.now(),date:d.date,templateId:d.templateId||null,title,exercises:exs});
    const t=d.updT&&S.templates.find(x=>x.id===d.templateId);
    if(t){const old={};t.exercises.forEach(e=>old[norm(e.name)]={repsMin:e.repsMin,repsMax:e.repsMax});
      t.exercises=d.ex.filter(e=>e.name.trim()).map(e=>({name:e.name.trim(),sets:Math.max(1,e.sets.length),...(old[norm(e.name)]||parseRange(e.sets[0]?.r)||{repsMin:10,repsMax:10})}))}
    const before=allRecords().events.length;
    save();back();
    const ev=allRecords().events;
    const savedId=d.id||S.sessions[S.sessions.length-1].id,mine=ev.filter(r=>r.sid===savedId);
    toast(mine.length?`Neue Bestleistung: ${mine.map(r=>r.name).join(', ')}`:(d.id?'Training gesichert':'Training gebucht'))},
  sDel(){cur().confirmDel=true;render()},sDelNo(){cur().confirmDel=false;render()},
  sDelYes(){const id=cur().draft.id;S.sessions=S.sessions.filter(s=>s.id!==id);save();back();toast('Training gelöscht')},
  month(el){const c=cur();c.month=new Date(c.month.getFullYear(),c.month.getMonth()+Number(el.dataset.d),1);render()},
  day(el){push({v:'day',k:el.dataset.k})},
  markSync(){pendingSync=true},
  async pasteClip(){
    try{const t=await navigator.clipboard.readText();const b=$('#pastebox');if(b)b.value=t||'';
      if(t&&t.trim()){setTimeout(()=>doImport(t),300);return}
      doImport('');return}catch(e){}
    if(!$('#pastebox')){tab='home';stacks.home=[stacks.home[0],{v:'sync'}];render()}const b=$('#pastebox');if(b)b.focus();toast('Lang ins Feld drücken und „Einsetzen“ wählen');
  },
  importBox(){doImport($('#pastebox').value)},
  manualToday(){push({v:'day',k:todayKey()})},
  async backupCopy(){const txt=JSON.stringify(S);
    try{await navigator.clipboard.writeText(txt);S.lastBackup=Date.now();save();toast('Backup kopiert');}catch(e){const b=$('#restorebox');b.value=txt;b.select();toast('Text markiert, bitte kopieren')}},
  restore(){try{const o=JSON.parse($('#restorebox').value);if(!o.settings||!o.days)throw 0;S=Object.assign(defaults(),o);S.settings=Object.assign(defaults().settings,o.settings);save();toast('Backup wiederhergestellt');render()}catch(e){toast('Das ist kein gültiges FitDash-Backup')}},
  reset(){S._confirmReset=true;render()},resetNo(){delete S._confirmReset;render()},
  resetYes(){S=defaults();save();toast('Alle Daten gelöscht');render()},
  week(el){push({v:'week',k:el.dataset.k})},
  bmSel(el){cur().m=el.dataset.m;render()},
  bmGoalAdd(){cur().addGoal=true;render()},bmGoalCancel(){cur().addGoal=false;render()},
  bmGoalSave(){const m=$('#bgM')&&$('#bgM').value,v=parseNum($('#bgV').value);if(!m||v==null||v<=0){toast('Bitte Maß und Zielwert eingeben');return}
    S.settings.measureGoals[m]=v;cur().addGoal=false;cur().m=m;save();render();toast('Ziel gespeichert')},
  bmGoalDel(el){delete S.settings.measureGoals[el.dataset.m];save();render()},
  saveBody(){const w=($('#bWhen').value||nowLocal()),k=w.slice(0,10),t=w.slice(11,16);if(k>todayKey()){toast('Das Datum liegt in der Zukunft');return}
    const b=S.body[k]=S.body[k]||{};b.mt=b.mt||{};let n=0;
    S.settings.measures.forEach((m,i)=>{const v=parseNum($('#bm-'+i).value);if(v!=null&&v>0){b[m]=v;b.mt[m]=t;n++}});
    if(!n){toast('Bitte mindestens ein Maß eintragen');return}save();render();window.scrollTo(0,0);toast(`${n} Maß${n===1?'':'e'} gespeichert`)},
  backupShare(){shareBackup()},
  updateNow(){toast('Suche nach Update …');checkVersion(true)},
  pace(el){S.profile.pace=Number(el.dataset.p);save();refreshLive()},
  applyPlan(){const g=goalPlan();if(!g||!g.intake)return;S.settings.nutrition.kcal={min:null,max:Math.round(g.intake/10)*10};
    if(S.days[todayKey()])upsertDay(todayKey(),{});save();toast(`Ziel gesetzt: max. ${fmtInt(Math.round(g.intake/10)*10)} kcal${S.settings.proteinPerKg?`, Protein ${S.settings.proteinPerKg.toLocaleString('de-DE')} g/kg`:''}`);refreshLive()},
  ppkSet(el){const v=parseNum(el.dataset.v);S.settings.proteinPerKg=v&&v>0?v:null;if(S.days[todayKey()])upsertDay(todayKey(),{});save();render()},
  restGo(el){const d=cur().draft,e=d.ex[Number(el.dataset.i)];ensureAudio();startRest(restFor(d,e.name),e.name)},
  restAdd(){if(REST){REST.end=Math.max(REST.end,Date.now())+30000;REST.total+=30;REST.doneAt=null;drawRest()}},
  restStop(){REST=null;drawRest()},
  photoSel(el){const c=cur(),id=el.dataset.id;c.sel=c.sel||[];c.confirmDel=false;c.sel=c.sel.includes(id)?c.sel.filter(x=>x!==id):[...c.sel,id].slice(-2);render()},
  photoClear(){cur().sel=[];cur().confirmDel=false;render()},
  photoDel(){cur().confirmDel=true;render()},
  async photoDelYes(){const c=cur();for(const id of c.sel||[])await idbDel(id);c.sel=[];c.confirmDel=false;await loadPhotos();render();toast('Gelöscht')},
  theme(el){S.settings.theme=el.dataset.t;save();applyTheme();render()},
  setView(el){S.settings[el.dataset.f]=el.dataset.v;save();applyTheme();render()},
  pfSex(el){S.profile.sex=el.dataset.s;save();render()},
  pfSaveWeight(){const v=parseNum($('#pfWeight').value);if(!v||v<20){toast('Bitte ein Gewicht in kg eingeben');return}
    (S.body[todayKey()]=S.body[todayKey()]||{}).weight=Math.round(v*10)/10;save();render();toast('Gewicht gespeichert')},
  weekNav(el){const c=cur();c.k=ymd(addDays(parseYmd(c.k),Number(el.dataset.d)));render();window.scrollTo(0,0)},
  seg(el){cur().seg=el.dataset.s;render()},
  per(el){cur().per=el.dataset.p;render()},
  pickT(el){cur().t=el.dataset.t;render()},
  pickM(el){cur().m=el.dataset.m;render()},
  saveWeight(){const k=$('#wDate').value,v=parseNum($('#wVal').value);if(!k||!v||v<20){toast('Bitte Datum und Gewicht eingeben');return}
    (S.body[k]=S.body[k]||{}).weight=Math.round(v*10)/10;save();render();toast('Gewicht gespeichert')},
  saveMeasures(){const k=$('#mDate').value;if(!k)return;let n=0;const b=S.body[k]=S.body[k]||{};
    S.settings.measures.forEach((m,i)=>{const v=parseNum($('#m-'+i).value);if(v!=null){b[m]=v;n++}});
    if(!n){toast('Bitte mindestens ein Maß eintragen');return}save();render();toast(n+' Maße gespeichert')},
  delBody(el){const b=S.body[el.dataset.k];if(!b)return;
    if(el.dataset.f==='weight')delete b.weight;else{S.settings.measures.forEach(m=>delete b[m]);delete b.mt}
    if(!Object.keys(b).length)delete S.body[el.dataset.k];save();render()},
  addMeasure(){const v=$('#newMeasure').value.trim();if(!v||S.settings.measures.includes(v))return;S.settings.measures.push(v);save();render()},
  rmMeasure(el){S.settings.measures=S.settings.measures.filter(m=>m!==el.dataset.m);save();render();toast('Maß ausgeblendet, Einträge bleiben erhalten')},
  recapClose(){closeRecap()},
  recapOpen(el){closeRecap();tab='cal';stacks.cal=[stacks.cal[0],{v:'week',k:el.dataset.k}];render();window.scrollTo(0,0)}
};
const INPUTS={
  spName(el){const sp=splits().find(x=>x.id===el.dataset.id);if(sp){sp.name=el.value.trim()||'Split';save()}},
  mo(el){const o=moDraft||(moDraft={...(S.settings.macroOver||{})}),v=parseNum(el.value);o[el.dataset.f]=v&&v>0?v:null;const box=$('#mores');if(box)box.innerHTML=macroRes(macroCalc(o))},
  prof(el){const f=el.dataset.f,p=S.profile,v=el.value.trim();
    if(f==='name')p.name=v;
    else if(f==='birth')p.birth=v||null;
    else if(f==='height'){const n=parseNum(v);p.height=n&&n>100&&n<250?Math.round(n):null}
    else if(f==='targetWeight'){const n=parseNum(v);const nv=n&&n>20?Math.round(n*10)/10:null;
      if(nv!==p.targetWeight){p.targetWeight=nv;const w=latestWeight();p.goalStart=nv&&w?{date:todayKey(),weight:w.v}:null}}
    save();refreshLive()},
  ppk(el){const v=parseNum(el.value);S.settings.proteinPerKg=v&&v>0&&v<5?v:null;if(S.days[todayKey()])upsertDay(todayKey(),{});save();
    document.querySelectorAll('.ppk-info').forEach(x=>x.textContent=ppkInfo());
    el.closest('.ppkbox').querySelectorAll('[data-a="ppkSet"]').forEach(b=>b.classList.toggle('on',String(parseNum(b.dataset.v)||'')===String(S.settings.proteinPerKg||'')));
    if(cur().v==='nutrition')refreshLive()},
  stepWeekAvg(el){const n=parseNum(el.value);S.settings.stepWeekAvg=n&&n>0?Math.round(n):null;save();refreshLive()},
  stepGoal(el){const n=parseNum(el.value);if(n&&n>0){S.settings.stepGoal=Math.round(n);upsertDay(todayKey(),{});save();refreshLive()}},
  target(el){const k=el.dataset.k,t=S.settings.nutrition[k]||{min:null,max:null};t[el.dataset.m]=el.value.trim()===''?null:parseNum(el.value);
    if(isSet(t))S.settings.nutrition[k]=t;else delete S.settings.nutrition[k];if(S.days[todayKey()])upsertDay(todayKey(),{});save();refreshLive()},
  tname(el){cur().draft.name=el.value},
  tex(el){cur().draft.exercises[Number(el.dataset.i)][el.dataset.f]=el.value},
  sTitle(el){cur().draft.title=el.value},
  sDate(el){if(el.value)cur().draft.date=el.value>todayKey()?todayKey():el.value},
  sPast(el){const d=cur().draft;d.past=el.checked;if(!d.past)d.date=todayKey();else if(d.date===todayKey())d.date=ymd(addDays(new Date(),-1));render()},
  exName(el){cur().draft.ex[Number(el.dataset.i)].name=el.value},
  sugApply(el){const e=cur().draft.ex[Number(el.dataset.i)];e.sets.forEach(z=>{if(String(z.r||'').trim()==='')z.w=fmtRaw(Number(el.dataset.w))});render();toast(`${fmt1(Number(el.dataset.w))} kg in alle offenen Sätze übernommen`)},
  set(el){cur().draft.ex[Number(el.dataset.i)].sets[Number(el.dataset.j)][el.dataset.f]=el.value},
  updT(el){cur().draft.updT=el.checked},
  manual(el){const v0=el.value.trim()===''?null:parseNum(el.value),v=v0==null?null:fixScale(el.dataset.f,v0);upsertDay(el.dataset.k,{[el.dataset.f]:v??0});save();refreshLive()},
  scname(el){S.settings.shortcut=el.value.trim()||'FitDash Sync';save()},
  bmr(el){const v=parseNum(el.value);S.settings.bmr=v&&v>=800&&v<=5000?Math.round(v):null;save()},
  manualW(el){const k=el.dataset.k,v=parseNum(el.value),b=S.body[k]=S.body[k]||{};if(v&&v>20)b.weight=Math.round(v*10)/10;else delete b.weight;if(!Object.keys(b).length)delete S.body[k];save()}
};

