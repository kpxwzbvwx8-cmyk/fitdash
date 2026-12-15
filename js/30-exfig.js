"use strict";
/* ==========================================================================
   Technik-Grafiken je Übung: Start (blass) und Ende (kräftig), Bewegungspfeil, Winkel.
   Schrägbank: Lehnenwinkel + Handy-Winkelmesser (Lagesensor), damit man keinen Winkelmesser braucht.
   ========================================================================== */
const FR=Math.PI/180;
const fp=(p,a,l)=>[+(p[0]+Math.cos(a*FR)*l).toFixed(1),+(p[1]+Math.sin(a*FR)*l).toFixed(1)];
const fl=(a,b,c='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${c}"/>`;
const fpl=(ps,c='')=>`<polyline points="${ps.map(p=>p.join(',')).join(' ')}" class="${c}"/>`;
const fci=(p,r,c='')=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" class="${c}"/>`;
const ftx=(p,t,c='ft',an='middle')=>`<text x="${p[0]}" y="${p[1]}" class="${c}" text-anchor="${an}">${t}</text>`;
function fhead(p,ang){const h1=fp(p,ang+150,7),h2=fp(p,ang-150,7);return `<polygon points="${p.join(',')} ${h1.join(',')} ${h2.join(',')}" class="fah"/>`}
function farr(a,b){return fl(a,b,'fa')+fhead(b,Math.atan2(b[1]-a[1],b[0]-a[0])/FR)}
function farc(c,r,a1,a2,cls='fa',head=true){const p1=fp(c,a1,r),p2=fp(c,a2,r),lg=Math.abs(a2-a1)>180?1:0,sw=a2>a1?1:0;
  return `<path d="M${p1} A${r} ${r} 0 ${lg} ${sw} ${p2}" class="${cls}"/>`+(head?fhead(p2,a2+(sw?90:-90)):'')}
const fang=(c,r,a1,a2,t,d=13)=>farc(c,r,a1,a2,'fang',false)+ftx(fp(c,(a1+a2)/2,r+d),t,'ft fta');
// Körper von der Seite: h Hüfte, t Rumpf, th Oberschenkel, sh Unterschenkel, ft Fuß, ua Oberarm, fa Unterarm (Winkel in Grad, 0 = rechts, 90 = unten)
function fbody(o,cls='fb'){const H=o.h,S=fp(H,o.t,42),Hd=fp(S,o.t,13),K=fp(H,o.th,30),A=fp(K,o.sh,29),F=fp(A,o.ft??0,o.fl||10),E=fp(S,o.ua,22),W=fp(E,o.fa,20);
  return{H,S,Hd,K,A,F,E,W,s:`<g class="${cls}">${o.noLeg?'':fpl([H,K,A,F],'lg')}${fl(S,H,'tr')}${fci(Hd,8,'hd')}${o.noArm?'':fpl([S,E,W],'ar')}</g>`}}
// nur Arm (für blasse Startposition)
const farm=(S,ua,fa,cls='fg')=>{const E=fp(S,ua,22),W=fp(E,fa,20);return{E,W,s:`<g class="fb ${cls}">${fpl([S,E,W],'ar')}</g>`}};
const fleg=(H,th,sh,ft=0,cls='fg')=>{const K=fp(H,th,30),A=fp(K,sh,29),F=fp(A,ft,10);return{K,A,F,s:`<g class="fb ${cls}">${fpl([H,K,A,F],'lg')}</g>`}};
// Körper von vorn
function ffront(cx,y,arms,cls='fb'){const Hd=[cx,y],SL=[cx-17,y+18],SR=[cx+17,y+18],HL=[cx-10,y+60],HR=[cx+10,y+60];
  const arm=(S,ua,fa,m)=>{const E=fp(S,m?180-ua:ua,22),W=fp(E,m?180-fa:fa,20);return{E,W,s:fpl([S,E,W],'ar')}};
  const R=arm(SR,arms[0],arms[1],false),L=arm(SL,arms[0],arms[1],true);
  return{SL,SR,R,L,s:`<g class="${cls}"><path d="M${SL} L${SR} L${HR} L${HL} Z" class="tor"/>${fpl([HL,[cx-12,y+92],[cx-13,y+124]],'lg')}${fpl([HR,[cx+12,y+92],[cx+13,y+124]],'lg')}${fci(Hd,9,'hd')}${R.s}${L.s}</g>`}}
// Körper von oben (für Arme im Raum: Butterfly, Ellenbogenwinkel)
function ftopS(cx,cy){return `<g class="fb"><ellipse cx="${cx}" cy="${cy}" rx="31" ry="12" class="tor"/>${fci([cx,cy],11,'hd')}${fl([cx,cy-11],[cx,cy-17],'ar')}</g>${ftx([cx,cy+30],'Blick nach vorn ↑','ft')}`}
function ftop(cx,cy){return `<g class="fb"><rect x="${cx-22}" y="${cy-4}" width="44" height="56" rx="14" class="tor"/>${fci([cx,cy-14],10,'hd')}</g>`}
const FW=(inner,h=150,vb)=>`<svg viewBox="${vb||'0 0 240 '+h}" class="exsvg" role="img" aria-hidden="true">${inner}</svg>`;
const ground=y=>fl([8,y],[232,y],'fgr');
const db=p=>fci(p,5.5,'fdb');

const EX_FIG={
 'schrägbank':()=>{const P=[138,98];const H=fp(P,-60,7),B=fbody({h:H,t:-150,th:6,sh:93,ua:-90,fa:-90});
   const g=farm(B.S,72,-82);
   const side=FW(`${ground(128)}${fl(P,[P[0]-100,P[1]],'fref')}${fl(P,fp(P,-135,92),'fe fdash')}${ftx(fp(P,-135,100),'45°','ft fta')}
     ${fl(P,fp(P,-150,96),'fe fbench')}${fl(P,[184,98],'fe fbench')}${fl([118,102],[118,128],'fe')}${fl([172,102],[172,128],'fe')}
     ${fang(P,34,-180,-150,'30°',12)}${g.s}${db(g.W)}${B.s}${db(B.W)}${farr([B.S[0]+18,g.W[1]-2],[B.S[0]+18,B.W[1]+6])}`,150,'34 10 176 122');
   const top=FW(`${ftop(120,62)}${(()=>{const SR=[140,62],SL=[100,62],E=fp(SR,40,40),E2=fp(SL,140,40),X=fp(SR,0,40);
     return `<g class="fb">${fl(SR,E,'ar')}${fl(SL,E2,'ar')}</g>${fl(SR,X,'fbad fdash')}${ftx([X[0]+4,X[1]+4],'✕','ft fbadt','start')}${fl([120,62],[120,122],'fref')}
       ${fang(SR,26,40,90,'',0)}${ftx([178,114],'45–60°','ft fta')}${ftx([196,48],'nicht 90°','ft fbadt')}`})()}`,130,'60 22 160 106');
   return [[side,'Lehne auf 30°, höchstens 45°. Steiler arbeitet vor allem die Schulter. Hantel tief ablassen, dann gerade nach oben.'],[top,'Von oben gesehen: Ellenbogen 45–60° vom Körper, nicht seitlich auf 90° abspreizen.']]},
 'latzug':()=>{const H=[112,96],B=fbody({h:H,t:-101,th:0,sh:90,ua:102,fa:-62});const g=farm(B.S,-80,-86);
   return [[FW(`${ground(130)}${fl([88,101],[134,101],'fe fbench')}${fl([134,86],[152,86],'fe fbench')}${fl([g.W[0],6],g.W,'fe fthin fdash')}${fl([g.W[0],6],B.W,'fe fthin')}
     ${g.s}${fci(g.W,4,'fdb fg')}${B.s}${fci(B.W,4,'fdb')}
     ${fl(H,[H[0],H[1]-56],'fref')}${fang(H,46,-101,-90,'',0)}${ftx([70,52],'leicht','ft fta')}${ftx([70,63],'zurücklehnen','ft fta')}${farr([158,24],[158,62])}${ftx([162,76],'Ellenbogen','ft','start')}${ftx([162,87],'zu den Rippen','ft','start')}`,140,'30 2 190 134'),
     'Stange zur oberen Brust. Mit den Ellenbogen nach unten ziehen, Oberkörper nur leicht zurück.']]},
 'rudern':()=>{const H=[92,98],B=fbody({h:H,t:-92,th:-14,sh:42,ft:-50,ua:122,fa:-8});const g=farm(B.S,8,4);
   return [[FW(`${ground(132)}${fl([66,103],[118,103],'fe fbench')}${fl([152,92],[152,128],'fe fbench')}${fl([118,103],[118,132],'fe')}
     ${fl(g.W,[200,g.W[1]],'fe fthin fdash')}${fl(B.W,[200,B.W[1]],'fe fthin')}${fl([200,20],[200,132],'fe')}${g.s}${db(g.W)}${B.s}${db(B.W)}
     ${farr([176,36],[128,36])}${ftx([116,20],'Brust hoch, Rücken still','ft')}${ftx([40,62],'Ellenbogen','ft')}${ftx([40,73],'nah am Körper','ft')}`,150,'10 8 210 130'),
     'Ellenbogen nah am Körper nach hinten ziehen, Schulterblätter am Ende zusammen. Oberkörper bleibt ruhig.']]},
 'butterfly':()=>{const SR=[150,82],SL=[90,82];const arm=(S,u,f,m)=>{const E=fp(S,m?180-u:u,30),W=fp(E,m?180-f:f,26);return fpl([S,E,W],'ar')};
   return [[FW(`${ftopS(120,82)}<g class="fb fg">${arm(SR,6,-14)}${arm(SL,6,-14,true)}</g><g class="fb">${arm(SR,-108,-142)}${arm(SL,-108,-142,true)}</g>
     ${farc(SR,62,-4,-58)}${farc(SL,62,184,238)}${ftx([120,136],'Ellenbogen leicht gebeugt und fest','ft')}`,145,'20 8 200 137'),
     'Von oben gesehen: Arme vor der Brust zusammenführen, als würdest du einen Baum umarmen. Der Ellenbogenwinkel bleibt gleich.']]},
 'reverse butterfly':()=>{const SR=[150,82],SL=[90,82];const arm=(S,u,f,m)=>{const E=fp(S,m?180-u:u,30),W=fp(E,m?180-f:f,26);return fpl([S,E,W],'ar')};
   return [[FW(`${ftopS(120,82)}<g class="fb fg">${arm(SR,-104,-128)}${arm(SL,-104,-128,true)}</g><g class="fb">${arm(SR,-2,-4)}${arm(SL,-2,-4,true)}</g>
     ${farc(SR,62,-60,-6)}${farc(SL,62,240,186)}${ftx([120,136],'Arme lang nach außen führen','ft')}`,145,'20 8 200 137'),
     'Von oben gesehen: Arme aus der Mitte weit nach außen führen, nicht nach hinten ziehen. Leichtes Gewicht, Schultern unten.']]},
 'seitheben':()=>{const F=ffront(120,18,[-4,-2]),G=ffront(120,18,[82,86],'fb fg');
   return [[FW(`${ground(144)}${G.s}${db(G.R.W)}${db(G.L.W)}${F.s}${db(F.R.W)}${db(F.L.W)}${fl([30,F.SR[1]],[210,F.SR[1]],'fref')}
     ${farc(F.SR,40,80,8)}${farc(F.SL,40,100,172)}${ftx([232,F.SR[1]-9],'Schulterhöhe','ft','end')}`),
     'Seitlich bis etwa Schulterhöhe heben, Ellenbogen minimal gebeugt und leicht vor dem Körper. Nicht höher, nicht mit Schwung.']]},
 'bauchpresse':()=>{const H=[132,122],B=fbody({h:H,t:-148,th:-58,sh:60,ft:0,noArm:true});const G=fbody({h:H,t:180,noLeg:true,noArm:true},'fb fg');
   return [[FW(`${ground(132)}${G.s}${B.s}${farc(H,58,-178,-152)}${ftx([84,64],'Rippen zum Becken','ft fta')}${ftx([120,146],'unterer Rücken bleibt unten','ft')}`,150,'20 50 200 100'),
     'Wie ein Einrollen: Rippen Richtung Becken, der untere Rücken bleibt am Boden oder Polster. Nicht am Nacken ziehen.']]},
 'beinpresse':()=>{const H=[80,110],B=fbody({h:H,t:-155,th:-70,sh:20,ft:-116,noArm:true});const G=fleg(H,-26,-26,-116);
   const pl=A=>{const c=fp(A,-26,4);return fl(fp(c,64,-20),fp(c,64,10),'fe fbench')},bp=fp(H,115,7);
   return [[FW(`${ground(140)}${fl(bp,fp(bp,-155,58),'fe fbench')}${fl([62,118],[96,118],'fe fbench')}${fl([80,122],[80,140],'fe')}${fl(H,fp(H,-26,150),'fref')}
     ${G.s}${pl(G.A)}${B.s}${pl(B.A)}${fang(B.K,12,20,110,'≈90°',14)}${farr(fp(fp(B.A,-26,4),64,-28),fp(fp(G.A,-26,4),64,-28))}${ftx([156,134],'Rücken bleibt am Polster','ft')}`,150,'10 30 200 115'),
     'Unten etwa 90° im Knie, der untere Rücken bleibt am Polster. Oben Knie nicht durchdrücken.']]},
 'rückenstrecker':()=>{const H=[124,82],B=fbody({h:H,t:-135,th:45,sh:45,ft:-45,noArm:true});const G=fbody({h:H,t:100,noLeg:true,noArm:true},'fb fg');
   return [[FW(`${ground(140)}${fl(fp(H,135,-2),fp(fp(H,135,-2),45,-14),'fe fbench')}${fl(fp(H,45,8),fp(H,45,-14),'fe fbench')}${fl([170,140],[140,92],'fe')}
     ${G.s}${B.s}${farc(H,34,104,218)}${ftx([60,20],'oben: eine gerade Linie,','ft')}${ftx([60,31],'nicht überstrecken','ft')}${ftx([186,72],'Bank ≈ 45°','ft')}`),
     'Aus der Hüfte beugen, Rücken neutral. Oben bis zur geraden Linie Ferse–Hüfte–Kopf, nicht ins Hohlkreuz.']]},
 'beinbeuger':()=>{const H=[92,92],B=fbody({h:H,t:-96,th:0,sh:118,ft:28,noArm:true});const G=fleg(H,0,8,-80);
   return [[FW(`${ground(134)}${fl([64,97],[122,97],'fe fbench')}${fl([66,97],[66,134],'fe')}${fl([60,48],[64,97],'fe fbench')}${fl([112,82],[134,82],'fe fbench')}
     ${G.s}${fci(fp(G.A,-90,6),6,'fdb fg')}${B.s}${fci(fp(B.A,-180,6),6,'fdb')}${farc(B.K,34,10,108)}${ftx([150,146],'Fersen nach unten-hinten','ft fta')}`),
     'Hüfte fest im Sitz, Oberschenkel vom Polster fixiert. Fersen kräftig nach unten-hinten ziehen, langsam zurück.']]},
 'beinstrecker':()=>{const H=[92,92],B=fbody({h:H,t:-96,th:0,sh:-4,ft:-80,noArm:true});const G=fleg(H,0,92,0);
   return [[FW(`${ground(134)}${fl([64,97],[122,97],'fe fbench')}${fl([66,97],[66,134],'fe')}${fl([60,48],[64,97],'fe fbench')}
     ${G.s}${fci(fp(G.A,0,6),6,'fdb fg')}${B.s}${fci(fp(B.A,90,6),6,'fdb')}${farc(B.K,34,88,2)}${fang(G.K,12,0,92,'',0)}${ftx([112,121],'Start 90°','ft fta','end')}${ftx([182,40],'oben kurz halten','ft')}`),
     'Start etwa 90° im Knie. Oben 1 Sekunde anspannen, Knie und Fußspitzen zeigen nach vorn.']]},
 'wade':()=>{const B0=[130,138];const mk=(ft,cls)=>{const A=fp(B0,ft+180,12),K=fp(A,-90,29),H=fp(K,-90,30);return fbody({h:H,t:-90,th:90,sh:90,ft,fl:17,ua:92,fa:92},cls)};
   const G=mk(-22,'fb fg'),B=mk(50,'fb');
   return [[FW(`${fl([128,141],[196,141],'fe fbench')}${fl([194,141],[194,160],'fe')}${fl([20,160],[232,160],'fgr')}${G.s}${B.s}${farr([168,116],[168,82])}${ftx([172,76],'ganz hoch','ft fta','start')}${ftx([150,157],'Ferse tief unter die Stufe','ft')}`,165,'66 58 160 106'),
     'Fußballen auf der Kante. Ganz tief in die Dehnung, dann so hoch wie möglich und kurz halten.']]},
 'preacher':()=>{const H=[110,80],B=fbody({h:H,t:-90,th:90,sh:90,ua:80,fa:-50});const g=farm(B.S,80,88);
   return [[FW(`${ground(142)}${g.s}${db(g.W)}${B.s}${db(B.W)}${farc(B.E,26,86,-44)}${ftx([156,92],'Ellenbogen','ft','start')}${ftx([156,103],'bleibt am Körper','ft','start')}`),
     'Oberarm bleibt still am Körper, nur der Unterarm bewegt. Langsam ganz ablassen.']]},
 'trizeps':()=>{const H=[104,82],B=fbody({h:H,t:-80,th:94,sh:88,ua:98,fa:92});const g=farm(B.S,98,-38);
   return [[FW(`${ground(142)}${fl(g.W,[150,6],'fe fthin fdash')}${fl(B.W,[150,6],'fe fthin')}${g.s}${B.s}${farc(B.E,24,-34,86)}${ftx([158,80],'Ellenbogen','ft','start')}${ftx([158,91],'fest an der Seite','ft','start')}`),
     'Ellenbogen fest an der Seite, nur der Unterarm bewegt. Unten ganz strecken.']]},
 'schulterpresse':()=>{const F=ffront(120,34,[-76,-86]),G=ffront(120,34,[2,-88],'fb fg');
   return [[FW(`${ground(166)}${G.s}${db(G.R.W)}${db(G.L.W)}${F.s}${db(F.R.W)}${db(F.L.W)}${fang(G.R.E,12,-88,182,'≈90°',12)}${farr([214,86],[214,40])}`,170),
     'Start mit etwa 90° im Ellenbogen, Unterarme senkrecht. Nach oben drücken, Rippen unten, kein Hohlkreuz.']]},
 't-?bar':()=>{const H=[96,86],B=fbody({h:H,t:-44,th:80,sh:100,ua:150,fa:95});const g=farm(B.S,90,90);
   return [[FW(`${ground(142)}${fl([18,142],g.W,'fe fdash fthin')}${fl([18,142],B.W,'fe fbar')}${g.s}${B.s}${fl(H,[H[0]+70,H[1]],'fref')}${fang(H,30,-44,0,'≈45°',26)}${ftx([170,24],'Rücken gerade,','ft')}${ftx([170,35],'Brust raus','ft')}`),
     'Oberkörper etwa 45° vorgebeugt, Rücken gerade. Griff zum Bauch ziehen, Oberkörper bleibt still.']]}
};
const figKey=name=>{const n=norm(name||'');if(!n)return null;const pri=EX_GUIDE.filter(g=>EX_ORDER.some(r=>String(r)===String(g[0]))),g=pri.find(([re])=>re.test(n))||EX_GUIDE.find(([re])=>re.test(n));
  return g?String(g[0]).slice(1,-1).split('|')[0]:null};
function exFigHtml(name){const k=figKey(name),f=k&&EX_FIG[k];if(!f)return '';let figs;try{figs=f()}catch(e){return ''}
  return `<div class="exfigs">${figs.map(([svg,cap])=>`<figure class="exfig">${svg}<figcaption>${esc(cap)}</figcaption></figure>`).join('')}${k==='schrägbank'?'<button class="btn sm wide" data-a="angleMeter" data-lo="30" data-hi="45">📐 Lehnenwinkel mit dem Handy messen</button>':''}</div>`}
{const _g=guideHtml;guideHtml=function(name,open){const h=_g(name,open);if(!h)return h;const fig=exFigHtml(name);return fig?h.replace('</summary>','</summary>'+fig):h}}

// ---------- Winkelmesser über den Lagesensor ----------
let AMETER=null;
function ameterGauge(a,lo,hi){const C=[26,118],R=92,ok=a!=null&&a>=lo-1&&a<=hi+1;
  const arc=(a1,a2,cls)=>{const p1=fp(C,-a1,R),p2=fp(C,-a2,R);return `<path d="M${p1} A${R} ${R} 0 0 0 ${p2}" class="${cls}"/>`};
  const nd=a!=null?fp(C,-Math.max(0,Math.min(90,a)),R-6):null;
  return `<svg viewBox="0 0 160 132" class="agauge">${arc(0,90,'ag-bg')}${arc(lo,hi,'ag-ok')}${[0,15,30,45,60,75,90].map(v=>`${fl(fp(C,-v,R+4),fp(C,-v,R+10),'ag-tk')}${ftx(fp(C,-v,R+20).map((x,i)=>i?x+3:x),v+'°','ag-tx')}`).join('')}
    ${fl(C,[C[0]+R,C[1]],'ag-base')}${nd?fl(C,nd,'ag-nd'+(ok?' ok':'')):''}${fci(C,5,'ag-c')}</svg>`}
function ameterRender(){const M=AMETER;if(!M)return;const a=M.a!=null?Math.round(M.a):null,el=$('#ameter');if(!el)return;
  const st=a==null?'Warte auf den Sensor …':a<M.lo-1?`Zu flach – noch ${M.lo-a}° steiler`:a>M.hi+1?`Zu steil – ${a-M.hi}° flacher`:'Passt ✓';
  el.innerHTML=`${ameterGauge(M.a,M.lo,M.hi)}<div class="ameter-v${a!=null&&a>=M.lo-1&&a<=M.hi+1?' ok':''}">${a==null?'–':a+'°'}</div><b class="ameter-st">${st}</b>`}
Object.assign(A,{
  async angleMeter(el){const lo=+el.dataset.lo||30,hi=+el.dataset.hi||45;
    try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){toast('Ohne Bewegungssensor kann ich den Winkel nicht messen');return}}}catch(e){toast('Sensor nicht verfügbar');return}
    const m=$('#modal');m.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Winkel messen"><b style="font-size:18px">Lehnenwinkel messen</b>
      <span class="small">Leg das iPhone mit dem Display nach oben <b>längs flach auf die Rückenlehne</b>. Ziel: ${lo}–${hi}°.</span>
      <div id="ameter" class="ameter"></div>
      <span class="tiny muted">Tipp: Merk dir die Raste (z. B. „3. Loch von unten“), dann musst du nächstes Mal nicht messen.</span>
      <button class="btn primary" data-a="angleStop">Fertig</button></div>`;m.hidden=false;
    AMETER={lo,hi,a:null,got:false};
    const on=e=>{if(!AMETER||e.beta==null)return;const b=e.beta*FR,g=(e.gamma||0)*FR,t=Math.acos(Math.max(-1,Math.min(1,Math.cos(b)*Math.cos(g))))/FR;
      AMETER.a=AMETER.a==null?t:AMETER.a*0.75+t*0.25;AMETER.got=true;ameterRender()};
    window.addEventListener('deviceorientation',on);AMETER.stop=()=>window.removeEventListener('deviceorientation',on);ameterRender();
    setTimeout(()=>{if(AMETER&&!AMETER.got){const e=$('#ameter');if(e)e.insertAdjacentHTML('beforeend','<span class="small st-pending">Keine Sensordaten. Das geht nur auf dem Handy (iPhone: in der App vom Home-Bildschirm oder in Safari).</span>')}},1800)},
  angleStop(){if(AMETER&&AMETER.stop)AMETER.stop();AMETER=null;const m=$('#modal');m.hidden=true;m.innerHTML=''}
});
