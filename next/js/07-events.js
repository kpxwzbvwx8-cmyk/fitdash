"use strict";
/* ---------- Events ---------- */
let pendingSync=false;
document.addEventListener('pointerdown',()=>{if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume()},{passive:true});
document.addEventListener('focusin',e=>{if(e.target.dataset&&e.target.dataset.in==='set')ensureAudio()});
document.addEventListener('click',e=>{
  if(e.target.closest('#fab')){openSheet(quickAddHtml());return}
  const tb=e.target.closest('nav.tabs button[data-tab]');if(tb){switchTab(tb.dataset.tab);return}
  if(e.target.closest('#back')){back();return}
  if(e.target.closest('#avatar')){switchTab('more');return}
  if(e.target.closest('#calbtn')){switchTab('cal');return}
  const el=e.target.closest('[data-a]');if(!el)return;
  const fn=A[el.dataset.a];if(!fn)return;
  if(el.tagName!=='A')e.preventDefault();
  fn(el);
});
document.addEventListener('input',e=>{const el=e.target.closest('[data-in]');if(el&&INPUTS[el.dataset.in])INPUTS[el.dataset.in](el)});
document.addEventListener('change',async e=>{
  if(e.target.id==='photoInput'&&e.target.files[0]){try{const data=await shrinkImage(e.target.files[0]);await idbPut({id:uid(),date:($('#photoDate')||{}).value||todayKey(),data});await loadPhotos();render();toast('Foto gespeichert')}catch(err){toast('Foto konnte nicht gespeichert werden')}return}
  if(e.target.id==='restoreFile'&&e.target.files[0]){try{const o=JSON.parse(await e.target.files[0].text());if(!o.settings||!o.days)throw 0;S=Object.assign(defaults(),o);S.settings=Object.assign(defaults().settings,o.settings);S.profile=Object.assign(defaults().profile,o.profile||{});save();applyTheme();toast('Backup wiederhergestellt');render()}catch(err){toast('Das ist keine gültige FitDash-Backup-Datei')}return}
  const el=e.target.closest('[data-in]');if(!el)return;
  if(el.dataset.in==='set'&&el.dataset.f==='r'&&el.value.trim()){const d=cur().draft,ex=d&&d.ex[Number(el.dataset.i)];if(ex)startRest(restFor(d,ex.name),ex.name)}
  if(el.dataset.in==='exName')updatePrev(Number(el.dataset.i));   // Vorwerte neu suchen
  if(el.dataset.in==='sDate')cur().draft.ex.forEach((_,i)=>updatePrev(i));
});
// Text sichtbar einfügen lassen, danach übernehmen
document.addEventListener('paste',e=>{
  if(e.target.id!=='pastebox')return;
  setTimeout(()=>{const b=$('#pastebox');doImport(b?b.value:'')},250);
});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){
    if(pendingSync){toast('Jetzt „Einfügen“ tippen');if(tab!=='home'||stacks.home.length>1){tab='home';stacks.home=[stacks.home[0]]}}
    render();   // neuer Tag oder neue Woche: Werte neu berechnen
    checkRecap();
  }
});
applyTheme();
if(S.demo&&!S.supps.length&&!S.suppSeeded){seedSupps(S);S.suppSeeded=true}
checkCorrection();if(!S.settings.macroV&&!S.demo&&G().plan){S.settings.macroV=1;try{applyMacros();save()}catch(e){}}
// Deep-Link aus einer Mitteilung, z. B. ./#supps
function openGo(go){if(!go||!VIEWS[go])return;const m=ROUTES[go];if(m&&m[1]){goArea(m[0],m[1]);return}tab='home';stacks.home=[stacks.home[0]];if(go!=='dashboard')push({v:go});else render();window.scrollTo(0,0)}
render();
if(location.hash.length>1){openGo(location.hash.slice(1));history.replaceState(null,'',location.pathname+location.search)}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.go)openGo(e.data.go)});
runNotify();
setInterval(()=>{if(document.visibilityState!=='visible')return;runNotify();
  const a=document.activeElement,typing=a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName);if(!typing&&['dashboard','supps'].includes(cur().v)&&$('#modal').hidden)render()},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')runNotify()});
checkRecap();
loadPhotos().then(()=>{if(PHOTOS.length&&cur().v==='profile')render()});
// Updates zuverlässig laden: neuer Service Worker übernimmt sofort, Seite lädt einmal neu
if('serviceWorker' in navigator&&location.protocol==='https:'&&!location.hostname.endsWith('claude.ai')){
  const hadCtrl=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadCtrl&&!reloaded){reloaded=true;location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})});
  }).catch(()=>{});
}
// Neueste Version prüfen: Versionsdatei vom Server mit der eigenen vergleichen
async function checkVersion(manual){
  try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();
    if(j.version&&j.version!==APP_VERSION){if(manual||!sessionStorage.getItem('fd-upd-'+j.version)){try{sessionStorage.setItem('fd-upd-'+j.version,'1')}catch(e){}await hardReload()}}
    else if(manual)toast('Du hast die neueste Version ('+APP_VERSION+')');
  }catch(e){if(manual)toast('Keine Verbindung zum Server')}
}
async function hardReload(){try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(e){}
  try{const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.update()))}catch(e){}
  location.replace(location.pathname+'?v='+Date.now())}
if(location.protocol==='https:'&&!location.hostname.endsWith('claude.ai')){checkVersion(false);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkVersion(false)})}

