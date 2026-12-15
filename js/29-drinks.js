// FitDash: eigenes Getränke-Fenster. Plus bei Getränke → ml eintippen (Standard Wasser), Schnellmengen, Barcode, letzte Getränke.
const DK_Q=[150,250,330,500,750];
const DK_SCAN='<svg class="i" viewBox="0 0 24 24"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>';
function dkFood(c){return c.fid&&c.fid!=='water'&&foodById(c.fid)||WATER}
function dkDrinks(){const all=Object.values(S.foods).filter(f=>f&&!f.recipe&&(f.drink||unitOf(f)==='ml')),used=all.filter(f=>f.uses||f.lastUsed).sort((a,b)=>(b.lastUsed||0)-(a.lastUsed||0)||(b.uses||0)-(a.uses||0)).slice(0,8);
  return used.length?used:all.sort((a,b)=>a.name.localeCompare(b.name)).slice(0,6)}
function dkLabel(c){const f=dkFood(c),u=unitOf(f),v=parseNum(c.ml)||0;if(!v)return'Menge eingeben';
  return f.water?`＋ ${fmtInt(v)} ${u} Wasser`:`＋ ${fmtInt(v)} ${u} · ${fmtInt((f.n.kcal||0)*v/100)} kcal`}
VIEWS.drinkAdd=function(c){const k=c.k||todayKey();if(!c.fid)c.fid='water';const f=dkFood(c),u=unitOf(f);
  if(c.ml==null)c.ml=String(f.water?250:(f.last||(f.portions&&f.portions[0]?f.portions[0].amt:330)));
  const T=foodTotals(k),wg=waterGoal(k),v=parseNum(c.ml)||0;
  const q=[...(f.portions||[]).map(p=>[p.amt,`${p.name} ${fmtInt(p.amt)}`]),...DK_Q.filter(x=>!(f.portions||[]).some(p=>Math.abs(p.amt-x)<1)).map(x=>[x,String(x)])].slice(0,7);
  const list=dkDrinks().filter(x=>x.id!==f.id);
  const html=`${c.found?'<div class="banner small" style="background:var(--good-soft)">Gefunden und in deinen Getränken gespeichert.</div>':''}
  <div class="panel dkpanel">
    <div class="dksel"><span class="mdot md-drinks"></span><b>${esc(f.name)}</b><span class="muted small">${f.water?'0 kcal':`${fmtInt(f.n.kcal||0)} kcal / 100 ${u}`}</span>${f.water?'':`<button class="link small" data-a="dkPick" data-f="water">↺ Wasser</button>`}</div>
    <label class="dkin" for="dkIn"><input id="dkIn" type="text" inputmode="numeric" value="${esc(c.ml)}" data-in="dkMl" aria-label="Menge in ${u}"><span>${u}</span></label>
    <div class="dkq">${q.map(([x,t])=>`<button class="${Math.abs(x-v)<0.5?'on':''}" data-a="dkSet" data-v="${x}">${esc(t)}</button>`).join('')}</div>
    <button id="dkBtn" class="btn primary wide big" data-a="dkAdd">${dkLabel(c)}</button>
    <span class="muted tiny">Heute getrunken: Wasser ${fmt1(T.water/1000)} / ${fmt1(wg/1000)} l</span></div>
  <button class="btn wide dkscan" data-a="dkScan">${DK_SCAN} Getränk mit Barcode scannen</button>
  ${list.length?`<h2 class="sect0">${list.some(x=>x.uses||x.lastUsed)?'Deine Getränke':'Getränke'}</h2><div class="list">${list.map(x=>`<button class="rowbtn" data-a="dkPick" data-f="${esc(x.id)}"><span class="grow"><b>${esc(x.name)}</b>${x.brand?` <span class="muted small">${esc(x.brand)}</span>`:''}<br><span class="muted tiny">${fmtInt(x.n.kcal||0)} kcal pro 100 ${unitOf(x)}${x.last?` · zuletzt ${fmtInt(x.last)} ${unitOf(x)}`:''}</span></span><span class="muted">›</span></button>`).join('')}</div>`:''}
  <button class="link small" data-a="foodAdd" data-m="drinks" data-k="${k}">Getränk suchen oder neu anlegen ›</button>`;
  return{title:'Getränk',sub:k===todayKey()?'Heute':fmtDay(k),html}};
Object.assign(A,{
  drinkAdd(el){push({v:'drinkAdd',k:el.dataset.k||todayKey()})},
  dkSet(el){cur().ml=el.dataset.v;render()},
  dkPick(el){const c=cur();c.fid=el.dataset.f;c.ml=null;c.found=false;render();window.scrollTo(0,0)},
  dkScan(){const c=cur();scanStart({meal:'drinks',k:c.k||todayKey(),drink:true})},
  dkAdd(){const c=cur(),f=dkFood(c),v=parseNum(c.ml)||0;if(!(v>0)){toast('Bitte eine Menge eingeben');return}
    if(v>5000){toast('Das ist mehr als 5 Liter. Bitte prüfen.');return}
    const k=c.k||todayKey();addEntry(k,f,v,'drinks');back();toast(`+${fmtInt(v)} ${unitOf(f)} ${f.name}`)}
});
Object.assign(INPUTS,{dkMl(el){const c=cur();c.ml=el.value;const b=$('#dkBtn');if(b)b.textContent=dkLabel(c);
  document.querySelectorAll('.dkq button').forEach(x=>x.classList.toggle('on',Math.abs(+x.dataset.v-(parseNum(el.value)||0))<0.5))}});
// Barcode aus dem Getränke-Fenster: zurück ins Getränke-Fenster statt in die normale Mengenansicht
{const _h=handleCode;handleCode=async function(code,ctx){const r=await _h(code,ctx);
  if(ctx&&ctx.drink){const c=cur();if(c&&c.v==='foodAmount'){const st=stacks[tab];st[st.length-1]={v:'drinkAdd',k:c.k,fid:c.fid,found:!!c.found};
    const prev=st[st.length-2];if(prev&&prev.v==='drinkAdd')st.splice(st.length-2,1);render()}}
  return r}}
