"use strict";
/* ==========================================================================
   Technik-Leitfaden je Übung + Übung tauschen (Ersatz zählt separat, verfälscht keine Statistik)
   ========================================================================== */
// [Erkennung, Zielmuskel, Tipps, Häufige Fehler, Ersatzübungen]
const EX_GUIDE=[
 [/schrägbank|incline|schraegbank/,'Obere Brust, vordere Schulter',
  ['Bank auf 30–45°. Schulterblätter nach hinten-unten ziehen und so festhalten, Brust raus.','Kurzhanteln tief ablassen, bis du eine deutliche Dehnung in der Brust spürst – die Dehnung baut Muskel.','Ellenbogen etwa 45–60° vom Körper, nicht ganz seitlich abspreizen.','Gedanklich die Oberarme zur Körpermitte zusammendrücken, nicht „Hanteln hochdrücken“.','Unten kurz kontrolliert, oben nicht ganz durchstrecken, damit die Spannung bleibt.'],
  ['Schultern rollen nach vorn','Zu flach ablassen (halbe Wiederholungen)','Hohlkreuz statt fester Schulterblätter'],['Schrägbank Maschine','Schrägbank Langhantel','Brustpresse Maschine']],
 [/latzug|lat pull|pulldown/,'Breiter Rückenmuskel (Latissimus)',
  ['Gedanklich mit den Ellenbogen ziehen, nicht mit den Händen: Hände sind nur Haken.','Ellenbogen nach unten und zu den Hosentaschen bzw. Rippen führen.','Brust leicht anheben, minimal zurücklehnen, Schultern bewusst weg von den Ohren.','Oben komplett lang werden lassen und die Dehnung im Lat spüren.','Stange zur oberen Brust, nicht hinter den Kopf.'],
  ['Mit Schwung und Oberkörper zurückreißen','Ellenbogen weit nach außen und hinten statt nach unten','Bizeps zieht, Rücken schläft'],['Klimmzug-Maschine (assistiert)','Latzug eng / neutral','Einarmiger Kabelzug']],
 [/rudern|row/,'Mittlerer Rücken, Latissimus, hintere Schulter',
  ['Ellenbogen gedanklich in die Hosentaschen ziehen – nah am Körper führen.','Brust hoch, Oberkörper still: Die Bewegung kommt aus den Armen und Schulterblättern.','Am Ende Schulterblätter zusammen und kurz halten.','Vorne die Schultern kontrolliert nach vorn wandern lassen, um die volle Dehnung zu holen.','Hände nur als Haken, Griff locker – sonst übernehmen Unterarme und Bizeps.'],
  ['Mit dem Oberkörper schwingen','Schultern zu den Ohren hochziehen','Nur halbe Bewegung ohne Dehnung'],['Rudern Maschine (Brust gestützt)','Kurzhantel-Rudern einarmig','T-Bar Rudern','Rudern am Kabel eng']],
 [/butterfly|fly|flys|fliegende/,'Brust',
  ['Ellenbogen leicht gebeugt und in dieser Stellung fixiert – die Arme sind ein starrer Bogen.','Gedanklich einen großen Baum umarmen, Bewegung kommt aus der Schulter.','Weit öffnen bis zur Dehnung in der Brust, Schultern bleiben hinten.','Vorne die Brust zusammendrücken, Hände müssen sich nicht berühren.'],
  ['Arme beugen und strecken (wird zum Drücken)','Schultern rollen nach vorn','Zu schwer, kein Stretch'],['Kabel-Flys','Kurzhantel-Flys','Brustpresse eng']],
 [/reverse butterfly|reverse fly|face ?pull|hintere schulter/,'Hintere Schulter, oberer Rücken',
  ['Leichtes Gewicht, sauber: Die hintere Schulter ist klein.','Arme weit und lang nach außen-hinten führen, nicht nach hinten ziehen.','Gedanklich die Hände so weit wie möglich auseinanderschieben.','Schulterblätter nicht zusammenpressen – sonst arbeitet der Trapez statt der hinteren Schulter.','Kontrolliert zurück, Spannung halten.'],
  ['Zu schwer, mit Schwung','Ellenbogen stark beugen (wird zum Rudern)','Schultern hochziehen'],['Face Pulls am Kabel','Reverse Flys Kabel überkreuzt','Vorgebeugtes Seitheben']],
 [/seitheben|lateral/,'Seitliche Schulter',
  ['Mit den Ellenbogen führen, nicht mit den Händen – die Ellenbogen sind immer leicht höher als die Hände.','Leicht nach vorn lehnen und die Arme etwas vor dem Körper heben (in Schulterblatt-Ebene).','Nur bis etwa Schulterhöhe, oben kurz halten.','Am Kabel: Zug von unten hinter/neben dem Körper, unten die Dehnung mitnehmen.','Schultern unten lassen, kein Hochziehen.'],
  ['Schwung aus dem Oberkörper','Hände höher als Ellenbogen','Schultern zucken mit (Trapez)'],['Seitheben Kurzhanteln','Seitheben Maschine','Seitheben einarmig am Kabel']],
 [/bauchpresse|crunch|bauch/,'Gerade Bauchmuskeln',
  ['Wirbelsäule einrollen: Brustbein Richtung Becken ziehen, nicht aus der Hüfte beugen.','Ausatmen beim Einrollen, unten fest zusammenziehen.','Nicht mit den Armen ziehen, der Bauch macht die Arbeit.','Langsam zurück bis zur Dehnung.'],
  ['Aus der Hüfte klappen statt einrollen','Mit Armen/Schwung ziehen'],['Kabel-Crunch kniend','Beinheben hängend','Crunch auf der Matte mit Gewicht']],
 [/beinpresse|leg press/,'Oberschenkel vorn (Quadrizeps), Gesäß',
  ['Füße schulterbreit; mittig für Oberschenkel, höher für mehr Gesäß.','So tief, wie dein unterer Rücken am Polster bleibt – nicht abrollen.','Knie folgen der Fußspitzen-Richtung, nicht nach innen fallen.','Über die ganze Fußsohle drücken, oben Knie nicht ganz durchschlagen.','Unten nicht abfedern, kontrolliert umkehren.'],
  ['Becken hebt ab, unterer Rücken rundet','Knie fallen nach innen','Nur halbe Wiederholungen'],['Hackenschmidt','Kniebeuge an der Multipresse','Beinpresse einbeinig']],
 [/rückenstrecker|ruckenstrecker|back extension|hyperextension/,'Gesäß und Beinbeuger (hüftdominant)',
  ['Polster knapp unter der Hüftfalte, damit du frei aus der Hüfte klappen kannst.','Hüftdominant: Oberen Rücken leicht rund lassen, Becken leicht einrollen – so arbeitet das Gesäß statt des unteren Rückens.','Aus der Hüfte runter bis zur Dehnung in den Beinbeugern.','Hoch nur bis Körper gerade ist, Gesäß fest anspannen – nicht ins Hohlkreuz überstrecken.','Für mehr Gesäß: Füße leicht nach außen drehen.'],
  ['Oben überstrecken (Hohlkreuz)','Bewegung aus dem unteren Rücken statt der Hüfte'],['Rumänisches Kreuzheben','Hip Thrust','Reverse Hyper']],
 [/beinbeuger|leg curl|hamstring/,'Beinbeuger (hintere Oberschenkel)',
  ['Knie exakt auf Höhe der Maschinenachse, Polster knapp über der Ferse.','Hüfte fest ins Polster, nicht mit dem Becken hochkommen.','Leicht nach vorn lehnen (sitzend) – vorgedehnt wachsen die Beinbeuger besser.','Fersen zum Gesäß ziehen, unten kurz halten, langsam zurück.','Fußspitzen zum Schienbein ziehen hilft, die Wade rauszuhalten.'],
  ['Becken hebt ab','Schnelles Zurückfallen lassen'],['Beinbeuger liegend','Beinbeuger einbeinig','Nordic Curls']],
 [/beinstrecker|leg extension/,'Oberschenkel vorn (Quadrizeps)',
  ['Knie auf Höhe der Drehachse, Polster am unteren Schienbein.','Am Griff festhalten und das Gesäß in den Sitz drücken.','Oben voll strecken und 1 Sekunde fest halten.','Langsam ablassen bis zur tiefen Beugung – volle Bewegung.','Leicht zurücklehnen dehnt den geraden Oberschenkelmuskel mehr.'],
  ['Hochschleudern mit Schwung','Gesäß hebt ab'],['Beinstrecker einbeinig','Sissy Squat','Beinpresse eng']],
 [/wade|calf/,'Waden',
  ['Ganz tief runter und unten 1–2 Sekunden in der Dehnung halten – das ist der wichtigste Teil.','Über den Fußballen drücken, Druck eher auf großem und zweitem Zeh.','Oben voll auf die Zehenspitzen und kurz halten.','Langsam, kein Federn: Die Achillessehne soll nicht die Arbeit machen.'],
  ['Federn statt halten','Zu kleine Bewegung'],['Wadenheben stehend Multipresse','Wadenheben an der Beinpresse','Wadenheben einbeinig']],
 [/preacher|scott|curl|bizeps|hammer/,'Bizeps / Oberarmmuskel',
  ['Oberarme fest aufgelegt bzw. am Körper – nur der Unterarm bewegt sich.','Unten fast ganz strecken, aber Spannung halten – die Dehnung ist wertvoll.','Hoch bis kurz vor senkrecht, oben fest zusammendrücken.','Langsam ablassen (2–3 Sekunden), nicht fallen lassen.','Hammercurls: neutraler Griff trifft stark den Oberarmmuskel (Brachialis) und Unterarm.'],
  ['Ellenbogen wandern nach vorn','Schwung aus der Hüfte','Unten nicht ganz runter'],['Kurzhantel-Curls','Kabel-Curls','Bizeps-Maschine']],
 [/trizeps|triceps|pushdown|overhead|extension/,'Trizeps',
  ['Ellenbogen fest an einer Stelle lassen – nur der Unterarm bewegt sich.','Unten komplett strecken und den Trizeps kurz fest anspannen.','Overhead-Varianten: Arm über Kopf dehnt den langen Trizepskopf – unten tief in die Dehnung gehen.','Schultern unten und hinten, Oberkörper ruhig.'],
  ['Ellenbogen wandern vor und zurück','Mit Oberkörper nachdrücken'],['Trizeps Pushdown Seil','Overhead Extension Kurzhantel','Dips Maschine']],
 [/schulterpresse|shoulder press|militär|military/,'Vordere und seitliche Schulter',
  ['Sitz so einstellen, dass die Griffe unten etwa auf Kinnhöhe sind.','Rücken fest an der Lehne, Bauch fest, kein Hohlkreuz.','Ellenbogen leicht vor dem Körper, nicht ganz seitlich.','Oben nicht ganz durchstrecken, unten tief genug für Dehnung.'],
  ['Hohlkreuz zum Drücken nutzen','Zu kurze Bewegung'],['Schulterdrücken Kurzhanteln','Schulterpresse Multipresse']],
 [/t-?bar/,'Oberer und mittlerer Rücken',
  ['Brust aufs Polster bzw. Oberkörper fest im Winkel halten.','Ellenbogen nach hinten in Richtung Hüfte ziehen.','Schulterblätter am Ende zusammen, kurz halten.','Unten voll strecken und die Schultern nach vorn wandern lassen.'],
  ['Mit Beinen und Oberkörper schwingen','Unterer Rücken rundet'],['Rudern Maschine (Brust gestützt)','Langhantelrudern','Kurzhantel-Rudern einarmig']]
];
const EX_ORDER=[/reverse butterfly|reverse fly|face ?pull|hintere schulter/,/t-?bar/,/rückenstrecker|ruckenstrecker|back extension|hyperextension/];
const guideFor=name=>{const n=norm(name||'');if(!n)return null;const pri=EX_GUIDE.filter(g=>EX_ORDER.some(r=>String(r)===String(g[0]))),g=pri.find(([re])=>re.test(n))||EX_GUIDE.find(([re])=>re.test(n));return g?{muscle:g[1],tips:g[2],errs:g[3],alts:g[4]}:null};
const G_OPEN=new Set();document.addEventListener('toggle',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('exguide')){t.open?G_OPEN.add(t.dataset.g):G_OPEN.delete(t.dataset.g)}},true);
function guideHtml(name,open){const g=guideFor(name);if(!g)return '';const k=norm(name);
  return `<details class="exguide" data-g="${esc(k)}"${open||G_OPEN.has(k)?' open':''}><summary>ⓘ Technik · ${esc(g.muscle)}</summary><ul>${g.tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><div class="exerr"><b>Häufige Fehler:</b> ${g.errs.map(esc).join(' · ')}</div></details>`}

// ---------- Übung tauschen ----------
function altSuggestions(orig){const g=guideFor(orig),hist=(S.altHist||{})[norm(orig)]||[];return [...new Set([...hist,...(g?g.alts:[])])].filter(x=>norm(x)!==norm(orig)).slice(0,6)}
Object.assign(A,{
  exSwap(el){const c=cur(),i=Number(el.dataset.i);c.swap=c.swap===i?null:i;render();setTimeout(()=>{const x=$('#swapIn');if(x)x.focus()},60)},
  exSwapPick(el){const v=el.dataset.v||($('#swapIn')||{}).value||'';doSwap(Number(el.dataset.i),v)},
  exSwapBack(el){const e=cur().draft.ex[Number(el.dataset.i)];if(!e||!e.orig)return;e.name=e.orig;delete e.orig;e.sets.forEach(s=>{if(String(s.r||'').trim()==='')s.w=''});render();toast('Wieder die ursprüngliche Übung')}
});
function doSwap(i,v){v=String(v||'').trim();if(!v){toast('Bitte eine Übung wählen oder eintippen');return}const c=cur(),e=c.draft.ex[i];if(!e)return;
  const orig=e.orig||e.name;if(norm(v)===norm(orig)){A.exSwapBack({dataset:{i}});c.swap=null;return}
  e.orig=orig;e.name=v;e.sets.forEach(s=>{if(String(s.r||'').trim()==='')s.w=''});
  const H=histFor(v,c.draft.id);if(H.length){const last=H[0].ex.sets.filter(z=>z.r>0),w=Math.max(...last.map(z=>+z.w||0));if(w>0)e.sets.forEach(s=>{if(String(s.r||'').trim()==='')s.w=fmtRaw(w)})}
  S.altHist=S.altHist||{};const k=norm(orig);S.altHist[k]=[v,...(S.altHist[k]||[]).filter(x=>norm(x)!==norm(v))].slice(0,6);save();c.swap=null;render();toast(`${orig} → ${v}. Zählt separat.`)}
// Speichern: Ersatz-Markierung mitnehmen, Vorlage nie mit Ersatzübungen überschreiben
{const _s=A.sSave;A.sSave=function(){const d=cur().draft,named=d.ex.filter(e=>e.name.trim()),alts=named.map(e=>e.orig?{alt:e.name.trim(),orig:e.orig}:null);
  if(!alts.some(Boolean))return _s.apply(this,arguments);
  const n0=S.sessions.length,id0=d.id,tmp=!!d.updT;if(tmp)named.forEach((e,j)=>{if(alts[j])e.name=alts[j].orig});
  let r;try{r=_s.apply(this,arguments)}finally{if(tmp)named.forEach((e,j)=>{if(alts[j])e.name=alts[j].alt})}
  const ses=id0?S.sessions.find(x=>x.id===id0):S.sessions.length>n0?S.sessions[S.sessions.length-1]:null;
  if(ses){ses.exercises.forEach((x,j)=>{if(alts[j]){x.name=alts[j].alt;x.orig=alts[j].orig}});save()}
  return r}}
