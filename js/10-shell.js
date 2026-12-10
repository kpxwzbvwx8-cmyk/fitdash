"use strict";
/* ==========================================================================
   FitDash 2 · Grundgerüst: Navigation, Kopfzeile, Bereichs-Unterseiten, Schnell-Erfassen
   Bereiche (Tabs): Heute · Ernährung · [+] · Aktivität · Körper
   Über die Kopfzeile: Verlauf (Kalender) und Profil & Einstellungen
   ========================================================================== */

// Startansichten der Tabs (Schlüssel bleiben gleich, damit bestehende Abläufe weiter funktionieren)
stacks.home=[{v:'dashboard'}];
stacks.track=[{v:'food',seg:'today'}];
stacks.move=[{v:'move',seg:'training'}];
stacks.stats=[{v:'bodyHub',hs:'weight',seg:'weight',per:'week'}];
stacks.cal=[{v:'calendar',month:null}];
stacks.more=[{v:'more'}];
stacks.sync=stacks.sync||[{v:'sync'}];

const MAIN_TABS=['home','track','move','stats'];
let prevTab='home';

// Unterseiten je Bereich (als Segmente unter der Kopfzeile)
const HUBS={
  food:{key:'seg',area:'food',segs:[['today','Heute'],['week','Woche'],['supps','Supplements'],['goals','Ziele']]},
  move:{key:'seg',area:'move',segs:[['training','Training'],['progress','Fortschritt'],['steps','Schritte']]},
  bodyHub:{key:'hs',area:'body',segs:[['weight','Gewicht'],['measures','Maße'],['values','Werte'],['photos','Fotos']]}
};
const TAB_AREA={home:'home',track:'food',move:'move',stats:'body',cal:'home',more:'home',sync:'home'};

function switchTab(t){
  if(!stacks[t])return;
  if(MAIN_TABS.includes(t))prevTab=t;else if(MAIN_TABS.includes(tab))prevTab=tab;
  if(t===tab&&stacks[t].length>1)stacks[t]=[stacks[t][0]];
  tab=t;closeSheet();render();window.scrollTo(0,0);
}
function back(){
  if(stacks[tab].length>1){stacks[tab].pop();render();return}
  if(!MAIN_TABS.includes(tab)){tab=prevTab||'home';render();window.scrollTo(0,0)}
}
// Direkt zu einer Unterseite eines Bereichs springen
function goArea(t,seg){switchTab(t);const c=stacks[t][0],h=HUBS[c.v];if(h&&seg){c[h.key]=seg;if(c.v==='bodyHub')c.seg='weight'}stacks[t]=[c];render();window.scrollTo(0,0)}

function hubNavHtml(c){const h=HUBS[c.v];if(!h||stacks[tab].length>1)return '';const cur=c[h.key]||h.segs[0][0];
  return `<div class="hubin" role="tablist">${h.segs.map(([k,t])=>`<button role="tab" aria-selected="${cur===k}" class="${cur===k?'on':''}" data-a="hubSeg" data-s="${k}">${t}</button>`).join('')}</div>`}

function render(){autoMacros();
  const c=cur(),r=VIEWS[c.v](c),root=stacks[tab].length<2,main=MAIN_TABS.includes(tab);
  document.documentElement.dataset.area=TAB_AREA[tab]||'home';
  $('#title').textContent=r.title;
  $('#subtitle').innerHTML=(r.sub?esc(r.sub):'')+(r.status?`${r.sub?' · ':''}<span class="hstat st-${r.status}">${STATUS[r.status]||r.status}</span>`:'');
  $('#back').hidden=root&&main;
  $('#top').classList.toggle('sub',!(root&&main));
  const showAct=root&&main;$('#calbtn').hidden=!showAct;$('#avatar').hidden=!showAct;
  $('#avatar').innerHTML=initials()||'<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  const hn=hubNavHtml(c),nav=$('#hubnav');nav.hidden=!hn;nav.innerHTML=hn;
  $('#main').innerHTML=`<div id="live" style="display:contents">${r.top||''}</div>${r.html||''}`;
  document.querySelectorAll('nav.tabs button[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
}

/* ---------- Schnell-Erfassen (Plus in der Mitte) ---------- */
const QA=[
  ['food','Essen','Lebensmittel suchen oder eintragen',ICON.nutrition,'c-food'],
  ['scan','Barcode','Packung scannen',`<svg class="i" viewBox="0 0 24 24"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>`,'c-food'],
  ['water','Wasser','+250 ml',`<svg class="i" viewBox="0 0 24 24"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>`,'c-water'],
  ['train','Training','Einheit starten',ICON.workout,'c-gym'],
  ['weight','Gewicht','Heute wiegen',`<svg class="i" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9.5a4 4 0 0 1 6 0l-2 2.5"/></svg>`,'c-body'],
  ['measure','Maße','Umfänge messen',ICON.body,'c-body'],
  ['supp','Supplements','Einnahme abhaken',ICON.supps,'c-supp'],
  ['sync','Sync','Apple Health abgleichen',`<svg class="i" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/></svg>`,'c-steps']
];
function openSheet(html){const s=$('#sheet');s.innerHTML=`<div class="sheetbg" data-a="sheetClose"></div><div class="sheetbox" role="dialog" aria-modal="true">${html}</div>`;s.hidden=false;document.body.classList.add('noscroll')}
function closeSheet(){const s=$('#sheet');if(!s)return;s.hidden=true;s.innerHTML='';document.body.classList.remove('noscroll')}
function quickAddHtml(mode){
  if(mode==='weight'){const w=latestWeight();return `<div class="shhead"><b>Gewicht heute</b><button class="xbtn" data-a="sheetClose" aria-label="Schließen">×</button></div>
    <div class="minmax" style="grid-template-columns:1fr auto"><input id="qaW" type="text" inputmode="decimal" placeholder="${w?fmtRaw(w.v):'kg'}" aria-label="Gewicht in kg" autofocus><button class="btn primary" data-a="qaWeightSave">Speichern</button></div>
    <span class="muted tiny">${w?`Zuletzt ${fmt1(w.v)} kg am ${fmtDay(w.k)}.`:'Am besten morgens, nüchtern, nach dem Toilettengang.'}</span>`}
  return `<div class="shhead"><b>Schnell erfassen</b><button class="xbtn" data-a="sheetClose" aria-label="Schließen">×</button></div>
    <div class="qagrid">${QA.map(([k,t,s,ic,col])=>k==='sync'?`<a class="qa ${col}" href="shortcuts://run-shortcut?name=${encodeURIComponent(S.settings.shortcut)}" data-a="qaSync"><span class="qi">${ic}</span><b>${t}</b><span>${s}</span></a>`:`<button class="qa ${col}" data-a="qa" data-k="${k}"><span class="qi">${ic}</span><b>${t}</b><span>${s}</span></button>`).join('')}</div>`}

Object.assign(A,{
  hubSeg(el){const c=cur(),h=HUBS[c.v];if(!h)return;c[h.key]=el.dataset.s;if(c.v==='bodyHub')c.seg='weight';render();window.scrollTo(0,0)},
  sheetClose(){closeSheet()},
  qaSync(){closeSheet();pendingSync=true},
  qa(el){const k=el.dataset.k,tk=todayKey();
    if(k==='weight'){openSheet(quickAddHtml('weight'));setTimeout(()=>{const i=$('#qaW');i&&i.focus()},60);return}
    closeSheet();
    if(k==='food'){goArea('track','today');push({v:'foodAdd',meal:mealNow(),k:tk,q:''})}
    else if(k==='scan'){goArea('track','today');scanStart({meal:mealNow(),k:tk})}
    else if(k==='water'){addEntry(tk,WATER,250,'drinks');toast('+250 ml Wasser');render()}
    else if(k==='train'){goArea('move','training');push({v:'woPick'})}
    else if(k==='measure')goArea('stats','measures');
    else if(k==='supp')goArea('track','supps');
  },
  qaWeightSave(){const v=parseNum(($('#qaW')||{}).value);if(!v||v<20||v>400){toast('Bitte ein Gewicht in kg eingeben');return}
    (S.body[todayKey()]=S.body[todayKey()]||{}).weight=Math.round(v*10)/10;save();closeSheet();render();toast('Gewicht gespeichert: '+fmt1(v)+' kg')},
  goArea(el){goArea(el.dataset.t,el.dataset.s)},
  tab(el){const t=el.dataset.t;if(t==='track'){goArea('track','today');return}switchTab(t)}
});
