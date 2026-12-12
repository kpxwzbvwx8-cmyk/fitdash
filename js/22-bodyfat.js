/* Körperfett automatisch aus den Körpermaßen (US-Navy-Formel).
   Jede Messung mit Bauch (Männer) bzw. Taille + Hüfte (Frauen) bekommt einen berechneten
   Körperfettwert. Dafür werden Hals, Größe und Geschlecht genutzt. Halsmaß und Hüfte dürfen
   bis zu 21 Tage älter sein. Berechnete Werte tragen S.body[k].bfCalc=1. Ein selbst
   eingetragener Wert (Waage, Caliper) hat immer Vorrang und wird nie überschrieben.
   Neu berechnet wird bei jedem Speichern, also auch nach einer Änderung von Größe oder Geschlecht. */
const BF_NAME='Körperfett',BF_NEAR=21;
function bfOn(){return S.settings.bfAuto!==false&&(S.settings.measures||[]).includes(BF_NAME)}
function navyBF(neck,waist,hip,h,sex){let v=null;
  if(sex==='m'&&waist>neck)v=495/(1.0324-0.19077*Math.log10(waist-neck)+0.15456*Math.log10(h))-450;
  if(sex==='w'&&hip&&waist+hip>neck)v=495/(1.29579-0.35004*Math.log10(waist+hip-neck)+0.22100*Math.log10(h))-450;
  return v!=null&&isFinite(v)&&v>2&&v<60?Math.round(v*10)/10:null}
function bfWaistName(){return S.profile.sex==='m'?'Bauch':'Taille'}
function navyAt(k){const p=S.profile||{},b=S.body[k];if(!b||!p.height||!p.sex)return null;
  const near=n=>{if(b[n]!=null)return b[n];const m=measureAt(n,k);return m&&(parseYmd(k)-parseYmd(m.k))/864e5<=BF_NEAR?m.v:null};
  const waist=b[bfWaistName()]!=null?b[bfWaistName()]:(p.sex==='m'?b.Taille:null);   // Taille als Ersatz bei Männern
  if(waist==null)return null;const neck=near('Hals');if(neck==null)return null;
  return navyBF(neck,waist,p.sex==='w'?near('Hüfte'):null,p.height,p.sex)}
function bfIsCalc(k){return !!(S.body[k]&&S.body[k].bfCalc)}
function bfAuto(){if(!S.body)return;const on=bfOn();
  Object.keys(S.body).forEach(k=>{const b=S.body[k];if(b[BF_NAME]!=null&&!b.bfCalc)return;
    const v=on?navyAt(k):null;
    if(v!=null){b[BF_NAME]=v;b.bfCalc=1}
    else if(b.bfCalc){delete b[BF_NAME];delete b.bfCalc;if(b.mt)delete b.mt[BF_NAME];if(!Object.keys(b).filter(x=>x!=='mt'||Object.keys(b.mt).length).length)delete S.body[k]}})}
{const _save=save;save=function(){try{bfAuto()}catch(e){}_save()}}
try{bfAuto();localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}

// Selbst eingetragener Körperfettwert ersetzt die Berechnung für diesen Tag
{const _sb=A.saveBody;A.saveBody=function(el){const i=S.settings.measures.indexOf(BF_NAME),inp=i>=0&&$('#bm-'+i),w=($('#bWhen')&&$('#bWhen').value)||nowLocal(),k=w.slice(0,10);
  if(inp&&parseNum(inp.value)!=null&&S.body[k])delete S.body[k].bfCalc;return _sb.call(this,el)}}

// Werte-Ansicht: berechneter Eintrag nicht als „Gemessen“ ausgeben
{const _bf=bodyFat;bodyFat=function(){const r=_bf(),m=latestMeasure(BF_NAME);if(m&&bfIsCalc(m.k))return r.filter(x=>x.method!=='Gemessen');return r}}
if(typeof photoSnap==='function'){const _ps=photoSnap;photoSnap=function(day){const s=_ps(day),m=measureAt(BF_NAME,day);if(s&&s.bf&&s.bf.src==='gemessen'&&m&&bfIsCalc(m.k))s.bf.src='aus Umfängen';return s}}

// Text unter „So misst du Körperfett“
SPOT_BASE[BF_NAME]='Wird automatisch berechnet, sobald du Hals und '+'Bauch (Männer) bzw. Taille und Hüfte (Frauen) misst: US-Navy-Formel mit deiner Größe. Genauigkeit etwa ±3 Prozentpunkte, der Verlauf ist aussagekräftiger als der Einzelwert. Hast du einen Wert von Waage oder Caliper, trag ihn ein: Er ersetzt die Berechnung für diesen Tag.';

// Maße-Ansicht: Kennzeichnung „berechnet“, Eingabefeld „automatisch“
{const _b=VIEWS.body;VIEWS.body=function(c){const r=_b(c);if(!r||!bfOn())return r;const m=latestMeasure(BF_NAME),p=S.profile||{};
  if(r.top&&m&&bfIsCalc(m.k))r.top=r.top.replace(`<td><b>${BF_NAME}</b>`,`<td><b>${BF_NAME}</b><br><span class="tiny muted">berechnet</span>`);
  if(r.top&&c.m===BF_NAME){const miss=[];if(!p.height)miss.push('Größe');if(!p.sex)miss.push('Geschlecht');
    if(!m)miss.push(...['Hals',bfWaistName()].concat(p.sex==='w'?['Hüfte']:[]).filter(n=>!latestMeasure(n)));
    const note=miss.length?`<div class="fc"><span class="tiny"><b>Für die Berechnung fehlt</b></span><span class="small">${esc(miss.join(', '))}${!p.height||!p.sex?' (im Profil ergänzen)':''}</span></div>`
      :m&&bfIsCalc(m.k)?`<span class="muted tiny bfnote">Berechnet aus Hals ${p.sex==='w'?', Taille, Hüfte':'und Bauch'} und ${fmtInt(p.height)} cm Größe · Einstufung: ${bfCat(m.v,p.sex)}</span>`:'';
    if(note)r.top=r.top.replace(/(<div class="fc spotbox">|<div class="fc">)/,note+'$1')}
  if(r.html){const i=S.settings.measures.indexOf(BF_NAME);r.html=r.html.replace(new RegExp(`(id="bm-${i}"[^>]*placeholder=")[^"]*"`),`$1automatisch"`)}
  return r}}
