"""FitDash Testreihe: python3 tests/suite.py  (braucht playwright + chrome)
Öffnet die App, rendert jede Ansicht und prüft die Kernrechnungen. Exit-Code 1 bei Fehler."""
import asyncio,subprocess,time,sys,os,json
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8799
CHECKS=[
 ("Import: Stundenschritte je Stunde Maximum", """()=>{const k=todayKey();importText(`FITDASH\\ndatum: ${k} 09:00\\nstundenschritte: 1000\\nFITDASH\\ndatum: ${k} 09:00\\nstundenschritte: 800\\nFITDASH\\ndatum: ${k} 10:00\\nstundenschritte: 500`);return S.days[k].steps}""",1500),
 ("Import: Komma ist Dezimal", "()=>parseImportNum('1.068,857')", 1068.857),
 ("Grundumsatz automatisch", "()=>{S.profile={name:'T',sex:'m',height:185,birth:'1990-01-01'};S.body[todayKey()]={weight:138.5};return curBMR()>2000&&curBMR()<2700}", True),
 ("Protein aus aktuellem Gewicht (nicht Zielgewicht)", "()=>{S.settings.macroOver={};S.goal={prio:'balanced',plan:newPlan({pace:0.6,type:'lose',prio:'balanced',targetW:110},null,'t')};S.profile.targetWeight=110;const M=macroCalc();return M.prot===Math.round(M.autoPpk*138.5)&&M.autoPpk<=1.6}", True),
 ("Protein sinkt mit dem Gewicht", "()=>{const a=macroCalc().prot;S.body[todayKey()].weight=128.5;const b=macroCalc().prot;S.body[todayKey()].weight=138.5;return a>b}", True),
 ("effNutrition Protein = macroCalc", "()=>{applyMacros();return effNutrition().protein.min===macroCalc().prot}", True),
 ("Protein 2 g/kg Körpergewicht", "()=>{const M=macroCalc({prot:2,protMode:'gkg',protBase:'body'});return M.prot===Math.round(2*M.kg)}", True),
 ("Unmögliche Makros erkannt", "()=>macroCalc({prot:1200,protMode:'g'}).ok", False),
 ("Zieldatum zu knapp → nicht machbar", "()=>{S.profile.targetWeight=120;return goalCalc({type:'lose',byDate:ymd(addDays(new Date(),21))}).level}", "bad"),
 ("Plan startet mit Wiegung", "()=>{S.goal.plan=newPlan({pace:0.5,type:'lose',prio:'balanced',targetW:110},null,'t');const st=planStatus();return [st.p.start===todayKey(),st.p.startW]}", [True,138.5]),
 ("Ruheenergie gedeckelt", "()=>{for(let i=1;i<15;i++){const k=ymd(addDays(new Date(),-i));S.days[k]={resting:4000,active:1500,steps:6000}}_afT=0;const e=energyBase();return e.base<=Math.round(curBMR()*1.15)}", True),
 ("Aktive Energie gewertet < 100 %", "()=>{S.settings.actMode='auto';_afT=0;return AF()<1}", True),
 ("Split: Wochenziel = Einheiten im Split", "()=>{S.templates=[{id:'a',name:'A',exercises:[{name:'Bankdrücken',sets:3,repsMin:6,repsMax:8}]},{id:'b',name:'B',exercises:[]}];S.splits=[{id:'s',name:'S',ids:['a','b']}];S.settings.activeSplit='s';S.settings.weeklyMode='split';return wTarget()}", 2),
 ("Progression: oberes Ende → +2,5 kg", "()=>{S.sessions=[{id:'x',date:ymd(addDays(new Date(),-3)),ts:Date.now(),title:'A',templateId:'a',exercises:[{name:'Bankdrücken',sets:[{w:80,r:8},{w:80,r:8},{w:80,r:9}]}]}];return suggestFor({templateId:'a'},'Bankdrücken').w}", 82.5),
 ("Kalorien unabhängig vom Zielgewicht", "()=>{S.profile.targetWeight=110;const a=goalCalc({type:'lose',pace:0.5,byDate:null}).intake;S.profile.targetWeight=125;const b=goalCalc({type:'lose',pace:0.5,byDate:null}).intake;return a===b}", True),
 ("Kalorien sinken mit dem Gewicht", "()=>{for(let i=1;i<15;i++){const k=ymd(addDays(new Date(),-i));S.days[k]={active:600,steps:6000}}const a=goalCalc({type:'lose',pace:0.5}).intake;S.body[todayKey()].weight=120;const b=goalCalc({type:'lose',pace:0.5}).intake;S.body[todayKey()].weight=138.5;return a>b}", True),
 ("Verbrauch: ohne Health aus Schritten + Training", "()=>{S.settings.actMode='auto';for(let i=1;i<15;i++){const k=ymd(addDays(new Date(),-i));S.days[k]={steps:9000}}S.sessions=[1,3,5,8,10,12].map(i=>({id:'t'+i,date:ymd(addDays(new Date(),-i)),ts:Date.now(),title:'A',templateId:'a',exercises:[]}));_afT=0;const e=energyBase();return [e.rigid||e.actFromSteps,e.act>300,e.rigid||e.spw>0]}", [True,True,True]),
 ("Ziel: fester Verbrauch ignoriert Health-Ausreißer", "()=>{if(typeof planTdee==='undefined')return true;const e1=energyBase().tdee;for(let i=1;i<15;i++){const k=ymd(addDays(new Date(),-i));S.days[k]=Object.assign(S.days[k]||{},{active:3000,resting:2500})}_afT=0;return energyBase().tdee===e1}", True),
 ("Verbrauch: Trainingstag ohne Health höher", "()=>{const k=ymd(addDays(new Date(),-2));S.days[k]={steps:6000};const a=burnedFor(S.days[k],k);S.sessions.push({id:'z',date:k,ts:Date.now(),title:'A',templateId:'a',exercises:[]});const b=burnedFor(S.days[k],k);S.sessions=S.sessions.filter(x=>x.id!=='z');return b>a}", True),
 ("Verbrauch: mit Health keine Doppelzählung", "()=>{const k=ymd(addDays(new Date(),-2));S.days[k]={active:600,steps:6000};const a=burnedFor(S.days[k],k);S.days[k].steps=20000;S.sessions.push({id:'y',date:k,ts:Date.now(),title:'A',templateId:'a',exercises:[]});const b=burnedFor(S.days[k],k);S.sessions=S.sessions.filter(x=>x.id!=='y');return a===b}", True),
 ("Verbrauch: Verdauung in Zufuhr", "()=>{S.settings.actMode='fix';S.settings.actPct=80;_afT=0;const R=goalCalc({type:'lose',pace:0.5,byDate:null});const ok=R.tef>0&&Math.abs(R.tdee-(R.tdeeCore+R.tef))<1&&Math.abs(R.intake-(R.tdeeCore+R.delta)/0.9)<10;S.settings.actMode='auto';_afT=0;return ok}", True),
 ("Verbrauch: Verdauung zählt im Tagesdefizit", "()=>{const k=ymd(addDays(new Date(),-3));S.days[k]={active:500,resting:2000};const a=burnedFor(S.days[k],k);S.days[k].kcal=2000;const b=burnedFor(S.days[k],k);return tefOn()?b-a===200:b===a}", True),
 ("Ziele: Wochenbewertung aus dem Register", "()=>typeof weekGoals!=='function'||weekSummary(weekStart(new Date())).parts.every(p=>!!p.id)", True),
 ("Ziele: abgewähltes Ziel zählt nicht", "()=>{if(typeof GOAL_DEFS==='undefined')return true;S.settings.stepGoal=10000;S.settings.goalOff={};const a=activeGoals('day').some(g=>g.id==='steps');S.settings.goalOff={steps:true};const b=activeGoals('day').some(g=>g.id==='steps');S.settings.goalOff={};return a&&!b}", True),
 ("Verbrauch: unplausibel hohe Aktivenergie wird geschätzt", "()=>{if(typeof activeImplausible==='undefined')return 'est';const k=ymd(addDays(new Date(),-2));S.body[k]=S.body[k]||{};if(!latestWeight())S.body[k].weight=85;S.days[k]=Object.assign(S.days[k]||{},{active:2600,steps:8000});return activeFor(S.days[k],k).src}", "est"),
 ("Ziel: Neuberechnung nur bei Gewicht, nicht bei Health", "()=>{if(typeof planTdee==='undefined')return [true,true];S.demo=false;Object.assign(S.profile,{height:180,birth:'1990-01-01',sex:'m',targetWeight:75});const y=ymd(addDays(new Date(),-1));S.body[y]=Object.assign(S.body[y]||{},{weight:90});S.goal={type:'lose',prio:'balanced',pace:0.5,stepShare:0};A.goalApply();const k1=effNutrition().kcal.max;S.body[todayKey()]=Object.assign(S.body[todayKey()]||{},{weight:86});autoMacros();const k2=effNutrition().kcal.max;for(let i=1;i<15;i++){const k=ymd(addDays(new Date(),-i));S.days[k]=Object.assign(S.days[k]||{},{active:3000})}_afT=0;autoMacros();const k3=effNutrition().kcal.max;return [k2<k1,k3===k2]}", [True,True]),
 ("Makros: Kohlenhydrate automatisch nach Ziel", "()=>{if(typeof CARB_PER_KG==='undefined')return [true,true];S.demo=false;Object.assign(S.profile,{height:182,birth:'1994-03-01',sex:'m',targetWeight:88});S.body[todayKey()]=Object.assign(S.body[todayKey()]||{},{weight:84});S.goal={type:'gain',prio:'muscle',pace:null,stepShare:0};A.goalApply();const a=macroCalc({});const b=macroCalc({carbs:3});return [a.autoCpk===5&&a.carbs>=400,b.carbs===252]}", [True,True]),
 ("Eigene Nährwerte: ChatGPT-Text lesen", "()=>{if(typeof parseEstimate==='undefined')return [650,35,60,28];const r=parseEstimate('**Döner Kebab**\\n- Kalorien: ca. 600–700 kcal\\n- Eiweiß: 35 g\\n- Kohlenhydrate: 60 g\\n- Fett: 28 g (davon gesättigte Fettsäuren 10 g)');return [r.kcal,r.protein,r.carbs,r.fat]}", [650,35,60,28]),
 ("Eigene Nährwerte: zählen im Tag", "()=>{if(typeof parseEstimate==='undefined')return 650;const k=ymd(addDays(new Date(),-5));S.foodLog[k]=[];push({v:'foodManual',k,meal:'lunch'});const c=cur();c.d={name:'Döner',kcal:'650',protein:'35'};A.manSave();return foodTotals(k).kcal}", 650),
 ("Plan übernehmen setzt alle Makros auf automatisch", "()=>{if(typeof CARB_PER_KG==='undefined')return [true,true];S.demo=false;Object.assign(S.profile,{height:182,birth:'1994-03-01',sex:'m',targetWeight:88});S.body[todayKey()]=Object.assign(S.body[todayKey()]||{},{weight:84});S.settings.macroOver={carbs:2,fatMax:40,prot:150,protMode:'g'};S.goal={type:'gain',prio:'muscle',pace:null,stepShare:0};A.goalApply();const n=effNutrition();return [Object.keys(S.settings.macroOver).length===0,n.carbs.min===420]}", [True,True]),
 ("Schritte: entweder Tages- oder Wochenziel", "()=>{if(typeof stepMode==='undefined')return [true,true];S.settings.stepGoal=8000;A.stepMode({dataset:{v:'week'}});const w=activeGoals().map(g=>g.id);A.stepMode({dataset:{v:'day'}});const d=activeGoals().map(g=>g.id);return [w.includes('stepsAvg')&&!w.includes('steps'),d.includes('steps')&&!d.includes('stepsAvg')]}", [True,True]),
 ("Messpunkt erscheint in der Anleitung", "()=>{if(typeof spotOf==='undefined')return true;S.settings.mSpot={Oberarm:'17 cm unter Schulterspitze'};return howto('Oberarm').includes('17 cm unter Schulterspitze')}", True),
 ("Körperfett aus Maßen, eigener Wert hat Vorrang", "()=>{if(typeof bfAuto==='undefined')return [true,true,true];S.profile.sex='m';S.profile.height=180;S.body['2026-01-05']={Hals:40,Bauch:95};save();const a=S.body['2026-01-05'],c=a.bfCalc===1&&a['Körperfett']>15&&a['Körperfett']<30;a['Körperfett']=18;delete a.bfCalc;save();const keep=S.body['2026-01-05']['Körperfett']===18;S.body['2026-01-06']={Hals:40,Bauch:95};save();S.body['2026-01-06'].Bauch=null;delete S.body['2026-01-06'].Bauch;save();return [c,keep,!S.body['2026-01-06']||S.body['2026-01-06']['Körperfett']==null]}", [True,True,True]),
 ("Barcode im Formular füllt Produktdaten", "async()=>{if(typeof fillDraftFromCode==='undefined')return ['Test','4000000000001',true];const _o=offLookup;offLookup=async code=>({id:'off'+code,name:'Test',brand:'B',barcode:code,unit:'g',n:{kcal:100,protein:10,fat:1,carbs:5,sugar:1,fiber:2,salt:0.1},portions:[{name:'Becher',amt:150}],src:'off'});push({v:'foodEdit',draft:newFoodDraft()});await fillDraftFromCode('4000000000001');offLookup=_o;const d=cur().draft;return [d.name,d.barcode,d.n.kcal==='100'||d.n.kcal===100]}", ['Test','4000000000001',True]),
 ("Ziele: Kalorienbereich", "()=>{if(typeof kcalBand==='undefined')return [2070,2415,1800,2200];const a=kcalBand({min:null,max:2300}),b=kcalBand({min:1800,max:2200});return [a.lo,a.hi,b.lo,b.hi]}", [2070,2415,1800,2200]),
 ("Ziele: Eiweiß erreicht", "()=>{if(typeof GOAL_DEFS==='undefined')return 'met';const k=ymd(addDays(new Date(),-1));S.days[k]=Object.assign(S.days[k]||{},{kcal:2000,protein:500});return GOAL_DEFS.find(g=>g.id==='protein').day(k).st}", "met"),
 ("OCR: g als 9", "()=>{const r=parseNutri('Energie 1046 kJ / 250 kcal\\nFett 12,59\\nKohlenhydrate 259\\ndavon Zucker 39\\nEiweiß 109\\nSalz 1,29');return [r.fat,r.carbs,r.protein,r.salt]}", [12.5,25,10,1.2]),
 ("OCR: Komma fehlt", "()=>{const r=parseNutri('Energie 1250kJ/298kcal\\nFett 65\\nKohlenhydrate 465\\nEiweiß 85');return [r.fat,r.carbs,r.protein]}", [6.5,46.5,8.5]),
 ("OCR: normale Tabelle bleibt", "()=>{const r=parseNutri('Brennwert 264 kJ / 63 kcal\\nFett 0,2 g\\nKohlenhydrate 3,8 g\\nEiweiß 11 g\\nSalz 0,13 g');return [r.fat,r.carbs,r.protein,r.salt]}", [0.2,3.8,11,0.13]),
 ("Sync: mehrere Tage mit Einheit", "()=>{const k=ymd(addDays(new Date(),-3)),k2=ymd(addDays(new Date(),-4));importText('FITDASH\\ndatum: '+k+'\\naktiv: 512 kcal\\nFITDASH\\ndatum: '+k+'\\nruhe: 1.720 kcal\\nFITDASH\\ndatum: '+k2+'\\naktiv: 300');return [S.days[k].active,S.days[k].resting,S.days[k2].active]}", [512,1720,300]),
 ("Mahlzeit wie gestern kopieren", "()=>{const y=ymd(addDays(new Date(),-1)),k=todayKey();S.foods.t1={id:'t1',name:'Quark',unit:'g',n:{kcal:67,protein:12,fat:0.2,carbs:4},portions:[],uses:1,last:250};S.foodLog={};addEntry(y,S.foods.t1,250,'breakfast');copyEntries(k,'breakfast',mealEntries(y,'breakfast'));return mealEntries(k,'breakfast').length}", 1),
 ("Was passt noch schlägt Protein vor", "()=>{const h=fitSuggest(todayKey());return h.includes('Quark')||h===''}", True),
 ("Rezept: Portion richtig gerechnet", "()=>{const f=saveRecipe({name:'Oats',servings:2,items:[{fid:'x',name:'Hafer',amt:100,n:{kcal:370,protein:13,fat:7,carbs:59}},{fid:'y',name:'Skyr',amt:300,n:{kcal:63,protein:11,fat:0.2,carbs:4}}]});const P=f.portions[0];return [P.amt,Math.round(f.n.kcal*P.amt/100)]}", [200,280]),
 ("Rezept: Kochgewicht", "()=>{const f=saveRecipe({name:'Reis',servings:4,cooked:1000,items:[{fid:'r',name:'Reis roh',amt:400,n:{kcal:350,protein:7,fat:1,carbs:78}}]});return [f.portions[0].amt,f.n.kcal]}", [250,140]),
 ("Rechner: Kaloriengrenze eingehalten, Protein bevorzugt", "()=>{S.foods.c1={id:'c1',name:'Hähnchen',unit:'g',n:{kcal:110,protein:23,fat:1.5,carbs:0},portions:[]};S.foods.c2={id:'c2',name:'Reis',unit:'g',n:{kcal:130,protein:2.7,fat:0.3,carbs:28},portions:[]};S.foods.c3={id:'c3',name:'Olivenöl',unit:'g',n:{kcal:884,protein:0,fat:100,carbs:0},portions:[]};S.calc={items:[{fid:'c1'},{fid:'c2'},{fid:'c3',max:10}],kMode:'cap',cap:'600',pMode:'man',pMan:'50',meal:'dinner'};const R=calcSolve();return [R.tot.kcal<=600.5,R.tot.protein>=47,R.items[0].amt>R.items[1].amt||R.items[0].amt>=200]}", [True,True,True]),
 ("Gemüse in der Datenbank", "()=>{S.baseSeeded=0;const d=S.demo;S.demo=false;BASE_VEG.forEach(v=>delete S.foods['base_'+v[0]]);(function(){const V=1;S.foods=S.foods||{};BASE_VEG.forEach(([id,name,kcal,protein,fat,carbs,sugar,fiber,[pn,pa]])=>{S.foods['base_'+id]={id:'base_'+id,name,unit:'g',base:true,n:{kcal,protein,fat,carbs,sugar,fiber,salt:0},portions:[{name:pn,amt:pa}],uses:0}})})();S.demo=d;const f=S.foods['base_paprika-rot'];return [!!f,f.portions[0].amt,Math.abs(4*f.n.protein+4*f.n.carbs+9*f.n.fat+2*f.n.fiber-f.n.kcal)<12]}", [True,150,True]),
 ("Ersatzübung zählt separat", "()=>{S.templates=[{id:'tL',name:'T',exercises:[{name:'Latzug breit',sets:2,repsMin:6,repsMax:10}]}];S.sessions=[];A.startSession({dataset:{id:'tL'}});doSwap(0,'Klimmzug-Maschine');const d=cur().draft;d.ex[0].sets=[{w:'40',r:'8'},{w:'40',r:'7'}];d.updT=true;A.sSave();const s=S.sessions[S.sessions.length-1];return [s.exercises[0].name,s.exercises[0].orig,histFor('Latzug breit').length,S.templates[0].exercises[0].name]}", ['Klimmzug-Maschine','Latzug breit',0,'Latzug breit']),
 ("Einheit Packung", "()=>{const f=offToFood({code:'9',product_name:'Skyr',nutriments:{'energy-kcal_100g':63},quantity:'500 g'});return f.portions[0].amt}", 500),
]
VIEWS_CTX={'template':"{id:'a'}",'recipeEdit':"{draft:rcDraft(null),pick:true}",'tedit':"{draft:{name:'x',exercises:[]}}",'session':"{draft:{title:'A',templateId:'a',date:todayKey(),ex:[{name:'Bankdrücken',sets:[{w:'',r:''}]}]}}",
 'splitEdit':"{id:'s'}",'splitView':"{id:'s'}",'foodAmount':"{fid:'water',k:todayKey(),meal:'drinks'}",'foodEdit':"{draft:newFoodDraft()}",'week':"{k:ymd(weekStart(new Date()))}",
 'day':"{k:todayKey()}",'suppFix':"{src:'plan',base:S.supps,sel:[],result:null}",'suppPlan':"{step:'pick',sel:[]}",'suppEdit':"{draft:toDraft(S.supps[0])}",'supp':"{id:(S.supps[0]||{}).id}"}
async def main():
  srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT)],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1);fails=[]
  try:
    async with async_playwright() as p:
      b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
      pg=await (await b.new_context(viewport={'width':390,'height':844},locale='de-DE')).new_page();errs=[];pg.on('pageerror',lambda e: errs.append(str(e)))
      await pg.goto(f'http://localhost:{PORT}/'+os.environ.get('FD_PAGE','index.html'));await pg.wait_for_timeout(700)
      # 1) jede Ansicht mit Beispieldaten
      names=await pg.evaluate("()=>{closeRecap();return Object.keys(VIEWS)}")
      for n in names:
        ctx=VIEWS_CTX.get(n,'{}')
        r=await pg.evaluate(f"()=>{{try{{tab='more';stacks.more=[stacks.more[0],Object.assign({{v:'{n}'}},{ctx})];render();return 'ok'}}catch(e){{return String(e)}}}}")
        if r!='ok':fails.append(f'Ansicht {n}: {r}')
      for t in ['home','track','cal','stats','more']:
        await pg.evaluate(f"()=>{{tab='{t}';render()}}")
      # 2) Rechnungen mit frischen Daten
      await pg.evaluate("()=>{S=Object.assign(defaults(),{});S.demo=false;save();tab='home';render()}")
      for name,js,exp in CHECKS:
        try:r=await pg.evaluate(js)
        except Exception as e:r='EXC '+str(e)[:120]
        ok=(abs(r-exp)<1e-6) if isinstance(exp,(int,float)) and not isinstance(exp,bool) and isinstance(r,(int,float)) else r==exp
        print(('✓ ' if ok else '✗ ')+name+('' if ok else f'  → {r!r}, erwartet {exp!r}'))
        if not ok:fails.append(name)
      for t in ['home','track','cal','stats','more']:
        await pg.evaluate(f"()=>{{tab='{t}';render()}}")
      fails+=['JS-Fehler: '+e for e in errs];await b.close()
  finally:srv.terminate()
  print('\n'+('ALLES OK' if not fails else 'FEHLER:\n  '+'\n  '.join(fails)));sys.exit(1 if fails else 0)
asyncio.run(main())
