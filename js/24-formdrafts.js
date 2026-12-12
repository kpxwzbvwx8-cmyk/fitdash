"use strict";
/* ==========================================================================
   Formular-Entwürfe: Eingetragene, noch nicht gespeicherte Maße und Gewicht bleiben erhalten,
   auch wenn die App geschlossen oder von iOS beendet wird. Gelöscht wird erst nach dem Speichern.
   ========================================================================== */
const FD_KEY='fitdash.forms';
// Feld-ID -> stabiler Schlüssel (bei Maßen nach Name, damit sich nichts verschiebt)
function fdKeyOf(id){let m;if((m=id.match(/^bm-(\d+)$/)))return 'body:'+S.settings.measures[+m[1]];if(id==='bWhen')return 'body:@when';
  if((m=id.match(/^m-(\d+)$/)))return 'meas:'+S.settings.measures[+m[1]];if(id==='mDate')return 'meas:@date';if(id==='wVal')return 'weight:val';if(id==='wDate')return 'weight:@date';return null}
const fdLoad=()=>{try{return JSON.parse(localStorage.getItem(FD_KEY)||'{}')}catch(e){return{}}};
const fdStore=o=>{try{Object.keys(o).length?localStorage.setItem(FD_KEY,JSON.stringify(o)):localStorage.removeItem(FD_KEY)}catch(e){}};
document.addEventListener('input',e=>{const el=e.target;if(!el||!el.id)return;const k=fdKeyOf(el.id);if(!k)return;const o=fdLoad();
  if(String(el.value).trim()==='')delete o[k];else o[k]=el.value;o['@'+k.split(':')[0]]=Date.now();fdStore(o)},true);
function fdRestore(){const o=fdLoad();if(!Object.keys(o).length)return;let n=0;
  ['body','meas','weight'].forEach(g=>{const ts=o['@'+g];if(ts&&Date.now()-ts>48*3600e3){Object.keys(o).filter(k=>k.startsWith(g+':')||k==='@'+g).forEach(k=>delete o[k]);fdStore(o)}});
  document.querySelectorAll('input[id]').forEach(el=>{const k=fdKeyOf(el.id);if(!k||o[k]==null)return;const g=k.split(':')[0],hasVal=Object.keys(o).some(x=>x.startsWith(g+':')&&!x.includes('@'));
    if(!hasVal)return;if(el.value!==o[k]){el.value=o[k];if(!k.includes('@')){el.closest('.field,.mrow,label')?.classList.add('restored');n++}}});
  if(n&&!window._fdToast){window._fdToast=1;toast(`${n} noch nicht gespeicherte${n===1?'r Wert':' Werte'} wiederhergestellt`);setTimeout(()=>window._fdToast=0,4000)}}
{const _r=render;render=function(){_r.apply(this,arguments);try{fdRestore()}catch(e){}}}
// Nach erfolgreichem Speichern den passenden Entwurf löschen
[['saveBody','body'],['saveMeasures','meas'],['saveWeight','weight']].forEach(([a,g])=>{const f=A[a];if(!f)return;A[a]=function(){const before=JSON.stringify(S.body);
  const o0=fdLoad(),keep={};Object.keys(o0).forEach(k=>{if(k.startsWith(g+':')||k==='@'+g){keep[k]=o0[k];delete o0[k]}});fdStore(o0);
  const r=f.apply(this,arguments);if(JSON.stringify(S.body)===before){const o=fdLoad();Object.assign(o,keep);fdStore(o);fdRestore()}return r}});
