"use strict";
/* ---------- Messpunkte: immer an derselben Stelle messen ----------
   Feste Knochen-Orientierungspunkte statt „dickste Stelle“, plus ein eigener,
   einmal ausgemessener Abstand pro Maß (z. B. „17 cm unter der Schulterspitze“). */
const SPOT_BASE={
  'Hals':'Direkt unter dem Kehlkopf (Adamsapfel). Band rundherum senkrecht zum Hals, vorne nicht höher als hinten. Kopf gerade, Blick nach vorn, Schultern locker.',
  'Brust':'Auf Höhe der Brustwarzen, hinten über die Schulterblätter. Band waagerecht (im Spiegel prüfen), Arme hängen lassen, am Ende einer normalen Ausatmung ablesen.',
  'Taille':'Seitlich die unterste Rippe und die Oberkante des Beckenknochens ertasten, genau in der Mitte dazwischen messen. Band waagerecht, nach normalem Ausatmen, Bauch nicht einziehen. Tipp: Einmal den Abstand zum Bauchnabel messen und unten als Messpunkt notieren.',
  'Bauch':'Genau über dem Bauchnabel. Band waagerecht rundherum, entspannt stehen, nach normalem Ausatmen ablesen, Bauch nicht einziehen.',
  'Hüfte':'Von der Seite im Spiegel: an der Stelle, wo das Gesäß am weitesten hinausragt. Füße zusammen, Gewicht auf beiden Beinen, Band waagerecht.',
  'Oberarm':'Immer derselbe Arm (z. B. rechts). Arm 90° beugen und den Abstand von der Schulterspitze (Knochenvorsprung oben an der Schulter) bis zur Ellenbogenspitze messen. In der Mitte markieren, dann bei locker hängendem Arm messen. Den Abstand von der Schulterspitze unten notieren.',
  'Oberschenkel':'Immer dasselbe Bein. Abstand von der Oberkante der Kniescheibe nach oben abmessen, z. B. 15 cm, und dort messen. Stehend, Gewicht auf beiden Beinen, Muskel locker. Den Abstand unten notieren.',
  'Wade':'Immer dasselbe Bein, an der dicksten Stelle. Einmal den Abstand vom Boden (Fußsohle) bis dorthin messen, z. B. 32 cm, und künftig immer auf dieser Höhe messen. Stehend, Gewicht auf beiden Beinen.',
  'Körperfett':'Kein Maßband: Wert von Körperfettwaage oder Messung eintragen. Immer gleiche Tageszeit und gleiche Bedingungen, z. B. morgens nüchtern.'
};
const spotOf=n=>((S.settings.mSpot||{})[n]||'').trim();
function defineSpot(n){const base=SPOT_BASE[n]||MEASURE_HOWTO[n]||'Eigenes Maß: Einen Knochen als Bezugspunkt wählen und den Abstand dazu unten notieren, dann immer genau dort messen.';
  Object.defineProperty(MEASURE_HOWTO,n,{configurable:true,enumerable:true,get(){const s=spotOf(n);return base+(s?` · Dein Messpunkt: ${s}`:'')}})}
Object.keys(SPOT_BASE).forEach(defineSpot);(S.settings.measures||[]).forEach(n=>{if(!SPOT_BASE[n])defineSpot(n)});

// kleine Figur mit markierter Messstelle
const SPOT_Y={Hals:24,Brust:42,Taille:58,Bauch:64,Hüfte:76};
function spotFigure(n){let mark='';
  if(SPOT_Y[n]!=null){const y=SPOT_Y[n],w={Hals:7,Brust:17,Taille:13,Bauch:14,Hüfte:17}[n];mark=`<line x1="${40-w}" y1="${y}" x2="${40+w}" y2="${y}"/>`}
  else if(n==='Oberarm')mark='<line x1="15" y1="47" x2="23" y2="45"/>';
  else if(n==='Oberschenkel')mark='<line x1="41" y1="100" x2="52" y2="100"/>';
  else if(n==='Wade')mark='<line x1="42" y1="128" x2="51" y2="128"/>';
  else return '';
  return `<svg class="spotfig" viewBox="0 0 80 150" aria-hidden="true"><g class="body"><circle cx="40" cy="12" r="8"/><path d="M36 20h8v6h-8z"/><path d="M24 30q16-6 32 0l2 22q-2 10 0 22l-4 6H26l-4-6q2-12 0-22z"/><path d="M24 31l-8 20-3 24 4 1 5-23 4-12zM56 31l8 20 3 24-4 1-5-23-4-12z"/><path d="M27 80h12l-1 30 1 34h-7l-2-34zM41 80h12l-3 30-2 34h-7l1-34z"/></g><g class="mark">${mark}</g></svg>`}

function spotEdit(n){return `<label class="field" for="spot-${esc(n)}">Dein Messpunkt (einmal ausmessen, dann immer gleich)<input id="spot-${esc(n)}" type="text" placeholder="z. B. 17 cm unter Schulterspitze" value="${esc(spotOf(n))}" data-in="mSpot" data-m="${esc(n)}"></label>`}
INPUTS.mSpot=function(el){const o=S.settings.mSpot=S.settings.mSpot||{},n=el.dataset.m;if(el.value.trim())o[n]=el.value.trim();else delete o[n];if(!SPOT_BASE[n])defineSpot(n);save()};

// In die Verlaufsansicht eines Maßes: Figur + eigener Messpunkt
const unesc=s=>String(s).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
function withSpots(html){return html.replace(/<div class="fc"><span class="tiny"><b>So misst du ([^<]+)<\/b><\/span><span class="small">([^<]*)<\/span><\/div>/g,(all,name,txt)=>{const n=unesc(name);
  return `<div class="fc spotbox">${spotFigure(n)}<span class="grow"><span class="tiny"><b>So misst du ${name}</b></span><span class="small">${esc(SPOT_BASE[n]||txt)}</span>${n==='Körperfett'?'':spotEdit(n)}</span></div>`})}
['body','stats'].forEach(v=>{const _v=VIEWS[v];if(_v)VIEWS[v]=function(c){const r=_v(c);if(r&&r.html)r.html=withSpots(r.html);if(r&&r.top)r.top=withSpots(r.top);return r}});
