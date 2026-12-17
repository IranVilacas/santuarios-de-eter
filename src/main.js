import {ARENA,CARDS,UPGRADE,createMatch,playCard,step,validZone,upgradeCardTx,CHESTS,openChestTx} from './simulation.js';
import {proj,unproj,createBackground,drawRiver,drawTower,drawUnit,drawCharacter,drawProjectile,drawEffect,TEAM} from './render3d.js';
const cv=document.querySelector('#arena'),ctx=cv.getContext('2d');
const background=createBackground();
let collection=JSON.parse(localStorage.getItem('eter-collection')||'null')||{gold:300,cards:Object.fromEntries(Object.keys(CARDS).map(id=>[id,{level:1,dup:3}]))};
for(const id of Object.keys(CARDS))collection.cards[id]??={level:1,dup:0};
const saveCol=()=>localStorage.setItem('eter-collection',JSON.stringify(collection));
const levels=()=>Object.fromEntries(Object.entries(collection.cards).map(([k,v])=>[k,v.level]));
let rewarded=false;
let state=createMatch(Date.now()%100000,levels()),selected=null,hover=null,muted=false,last=performance.now(),particles=[],shake=0;
const $=s=>document.querySelector(s);
let audio=null;
function beep(f=440,d=.08,type='sine',g=.05){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();
 const o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.value=f;v.gain.setValueAtTime(g,audio.currentTime);
 v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
function burst(x,y,color,n=14,up=0){const p=proj(x,y);for(let i=0;i<n;i++)particles.push({x:p.x,y:p.y-10,vx:(Math.random()-.5)*150,vy:(Math.random()-.7)*150-up,t:.75,color,r:1.6+Math.random()*2.6})}
const RARITY_BG={COMMON:['#334155','#0f172a'],RARE:['#1e40af','#172554'],EPIC:['#7e22ce','#3b0764'],LEGENDARY:['#b45309','#451a03']};
function paintPortrait(canvas,id,side='player'){
 const g=canvas.getContext('2d'),[a,b]=RARITY_BG[CARDS[id].rarity];
 const grad=g.createRadialGradient(56,38,6,56,62,74);grad.addColorStop(0,a);grad.addColorStop(1,b);
 g.fillStyle=grad;g.fillRect(0,0,112,112);
 g.fillStyle='#ffffff14';for(let i=0;i<9;i++){g.beginPath();g.arc((i*37)%112,(i*53)%112,1.8,0,7);g.fill()}
 g.fillStyle='#00000066';g.beginPath();g.ellipse(56,101,30,7,0,0,7);g.fill();
 drawCharacter(g,id,{x:56,y:102,s:id==='colosso'?1.28:id==='mortar'?1.5:1.42,side,t:1.2,seed:3});
}
function renderHand(){
 const p=state.players.player;
 $('#hand').innerHTML=p.hand.map(id=>{const c=CARDS[id],lv=collection.cards[id]?.level||1;
  return `<button class="card rarity-${c.rarity.toLowerCase()} ${selected===id?'sel':''}" data-id="${id}" ${p.elixir<c.cost?'disabled':''} title="${c.quote}">
  <span class="cost">${c.cost}</span><canvas class="portrait" width="112" height="112" data-portrait="${id}"></canvas>
  <b>${c.name}</b><small>${c.role} · Nv.${lv}</small></button>`}).join('')
  +`<div class="next"><canvas class="portrait small" width="112" height="112" data-portrait="${p.queue[0]}"></canvas><small>próxima</small></div>`;
 document.querySelectorAll('[data-portrait]').forEach(el=>paintPortrait(el,el.dataset.portrait));
 document.querySelectorAll('.card').forEach(b=>b.onclick=()=>{selected=selected===b.dataset.id?null:b.dataset.id;beep(660,.05);renderHand()});
}
function pos(e){const r=cv.getBoundingClientRect();
 return unproj((e.clientX-r.left)/r.width*ARENA.w,(e.clientY-r.top)/r.height*ARENA.h)}
cv.addEventListener('pointermove',e=>hover=pos(e));
cv.addEventListener('pointerleave',()=>hover=null);
cv.addEventListener('pointerdown',e=>{const p=pos(e);if(!selected){$('#msg').textContent='Escolha uma carta primeiro.';return}
 const r=playCard(state,'player',selected,p.x,p.y);
 if(r.ok){burst(p.x,p.y,CARDS[selected].color,22,40);beep(selected==='explosao'?150:520,.14,'triangle',.07);
  if(selected==='explosao'||selected==='pulso')shake=Math.max(shake,selected==='explosao'?5:2.5);
  $('#msg').textContent=`${CARDS[selected].name}: “${CARDS[selected].quote}”`;selected=null;renderHand()}
 else{$('#msg').textContent=r.reason==='INVALID_ZONE'?'Zona inválida: tropas começam no seu lado.':'Éter insuficiente.';beep(180,.12,'sawtooth',.04)}});
function draw(now){
 const t=now/1000,remain=Math.max(0,state.duration-state.time),double=remain<=60&&!state.over;
 ctx.setTransform(2,0,0,2,0,0);
 if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.86;if(shake<.2)shake=0}
 ctx.drawImage(background,0,0,360,560);
 drawRiver(ctx,t);
 // Brasas e vagalumes de éter flutuando
 for(let i=0;i<30;i++){const ex=(i*47+t*(9+i%5*3))%372-6,ey=(i*83-t*(16+i%4*5)%560+560)%560;
  ctx.globalAlpha=.35+Math.sin(t*3+i)*.3;ctx.fillStyle=i%3?'#fbbf24':'#67e8f9';
  ctx.beginPath();ctx.arc(ex,ey,i%4?1.4:2.2,0,7);ctx.fill();ctx.globalAlpha=1}
 if(double){ctx.fillStyle=`rgba(124,58,237,${.07+Math.sin(t*5)*.035})`;ctx.fillRect(0,0,360,560)}
 if(remain<=0&&!state.over){const g=ctx.createRadialGradient(180,280,150,180,280,360);
  g.addColorStop(0,'rgba(220,38,38,0)');g.addColorStop(1,`rgba(220,38,38,${.24+Math.sin(t*6)*.08})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,360,560)}
 // Prévia de posicionamento com personagem fantasma
 if(selected&&hover&&hover.x>-40&&hover.x<400){
  const c=CARDS[selected],ok=validZone(state,'player',c,hover.x,hover.y),p=proj(hover.x,hover.y);
  const R=(c.kind==='spell'?c.radius:36)*p.s;
  ctx.fillStyle=ok?'#22c55e2e':'#ef44442e';
  ctx.beginPath();ctx.ellipse(p.x,p.y,R,R*.42,0,0,7);ctx.fill();
  ctx.strokeStyle=ok?'#4ade80':'#f87171';ctx.lineWidth=2.4;ctx.setLineDash([7,5]);ctx.stroke();ctx.setLineDash([]);
  if(c.kind!=='spell'){ctx.globalAlpha=.72;
   drawCharacter(ctx,selected,{x:p.x,y:p.y+3,s:p.s*(c.radius/12.5),side:'player',t,seed:7});ctx.globalAlpha=1}
 }
 // Torres e unidades ordenadas por profundidade (efeito 3D)
 const drawables=[
  ...state.towers.map(tw=>({y:tw.y,fn:()=>drawTower(ctx,tw,t)})),
  ...state.units.map(u=>({y:u.y+6,fn:()=>drawUnit(ctx,u,t)})),
 ].sort((a,b)=>a.y-b.y);
 for(const d of drawables)d.fn();
 for(const pr of state.projectiles)drawProjectile(ctx,pr,t);
 for(const e of state.effects)drawEffect(ctx,e,t);
 particles=particles.filter(p=>(p.t-=.016)>0);
 for(const p of particles){p.x+=p.vx*.016;p.y+=p.vy*.016;p.vy+=190*.016;
  ctx.globalAlpha=Math.max(0,p.t);ctx.fillStyle=p.color;
  ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();ctx.globalAlpha=1}
 // Vinheta cinematográfica
 const vg=ctx.createRadialGradient(180,270,190,180,280,390);
 vg.addColorStop(0,'rgba(2,6,23,0)');vg.addColorStop(1,'rgba(2,6,23,.42)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,360,560);
 if(state.over){ctx.fillStyle='#020617b8';ctx.fillRect(0,0,360,560);
  const win=state.winner==='player';
  ctx.font='900 44px system-ui';ctx.textAlign='center';
  ctx.shadowColor=win?'#facc15':'#ef4444';ctx.shadowBlur=26;
  ctx.fillStyle=win?'#fde047':'#fca5a5';ctx.fillText(win?'VITÓRIA!':'DERROTA',180,262);ctx.shadowBlur=0;
  ctx.fillStyle='#fff';ctx.font='700 16px system-ui';
  ctx.fillText(`${state.players.player.crowns} × ${state.players.enemy.crowns} coroas`,180,294);
  ctx.font='14px system-ui';ctx.fillText('Toque em Nova para outra batalha',180,320)}
 // HUD
 const p=state.players.player;$('#etherFill').style.width=(p.elixir*10)+'%';
 $('#etherText').textContent=`◆ ${Math.floor(p.elixir)} / 10`;
 $('#crowns').textContent=`${p.crowns} × ${state.players.enemy.crowns}`;
 $('#clock').textContent=remain>0?`${Math.floor(remain/60)}:${String(Math.floor(remain%60)).padStart(2,'0')}`:'MORTE SÚBITA';
 $('#mode').textContent=double?'⚡ ÉTER ×2':'Éter normal';
}
let handTimer=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(state,dt);
 for(const e of state.events){
  if(e.type==='play'&&e.side==='enemy')burst(e.x,e.y,CARDS[e.cardId].color,16,30);
  if(e.type==='tower'){burst(e.x,e.y,'#fbbf24',46,60);burst(e.x,e.y,'#78716c',30,20);shake=7;beep(105,.4,'triangle',.1)}
  if(e.type==='end'){beep(state.winner==='player'?880:220,.5,'triangle',.08);
   if(!rewarded){rewarded=true;const gold=state.winner==='player'?60:25;collection.gold+=gold;
    const ids=Object.keys(CARDS);for(let i=0;i<3;i++)collection.cards[ids[Math.floor(Math.random()*ids.length)]].dup++;
    saveCol();renderCollection();$('#msg').textContent=`Recompensa: +${gold} ouro e 3 cartas duplicadas!`}}}
 draw(now);handTimer+=dt;if(handTimer>.4){handTimer=0;renderHand()}requestAnimationFrame(loop)}
$('#restart').onclick=()=>{state=createMatch(Date.now()%100000,levels());rewarded=false;selected=null;particles=[];shake=0;$('#msg').textContent='Nova batalha nos Santuários!';renderHand()};
$('#mute').onclick=e=>{muted=!muted;e.target.textContent=muted?'🔇':'🔊'};
$('#lore').innerHTML=Object.values(CARDS).map(c=>`<p>${c.icon} <b>${c.name}</b> — ${c.faction} · ${c.role} · ◆${c.cost}<br><small>“${c.quote}”</small></p>`).join('');
window.upgradeCard=id=>{const r=upgradeCardTx(collection,id,'up-'+id+'-'+collection.cards[id].level+'-'+Date.now());
 if(!r.ok)return;collection=r.collection;saveCol();renderCollection();beep(990,.15,'triangle',.07)};

// ChestOpener: UI dos baús (Madeira/Real/Lendário) ligada a openChestTx.
const RARITY_LABEL={COMMON:'Comum',RARE:'Rara',EPIC:'Épica',LEGENDARY:'Lendária'};
function renderChestOpener(){
 $('#chestOpener').innerHTML='<div class="chestGrid">'+Object.values(CHESTS).map(c=>
  `<div class="chest"><span class="ic">${c.icon}</span><b>${c.name}</b>
   <small>${c.minGold}–${c.maxGold}🪙 · ${c.cardDraws} sorteios${c.guaranteedRarity?`<br>garante ${RARITY_LABEL[c.guaranteedRarity]}+`:''}</small>
   <button onclick="openChest('${c.tier}')">Abrir</button></div>`).join('')+'</div>';
}
let chestMsg='';
window.openChest=tier=>{const r=openChestTx(collection,tier,'chest-'+tier+'-'+Date.now());
 if(!r.ok)return;collection=r.collection;saveCol();
 chestMsg=`${CHESTS[tier].icon} <b>${CHESTS[tier].name}</b> aberto: +${r.gold.totalEarned}🪙 (${r.gold.base} base + ${r.gold.fromExcessCopies} de excedente) · saldo ${r.gold.currentBalance}🪙<br>`+
  r.cards.map(c=>`${c.icon} ${c.name} (${RARITY_LABEL[c.rarity]}) ×${c.drawnCopies}${c.convertedCopies?` — ${c.keptCopies} guardadas, ${c.convertedCopies} viraram ${c.goldFromExcess}🪙`:''}`).join('<br>');
 const el=$('#chestResult');el.innerHTML=`<div class="pop">${chestMsg}</div>`;
 renderCollection();beep(1175,.2,'triangle',.07);burst(180,280,'#facc15',34,50)};
function renderCollection(){$('#collection').innerHTML=`<p>🪙 <b>${collection.gold}</b> ouro · duplicadas evoluem cartas (+10% vida/dano por nível, até 11)</p>
`+
 Object.values(CARDS).map(c=>{const col=collection.cards[c.id],req=UPGRADE[col.level+1];
 return `<p>${c.icon} <b>${c.name}</b> Nv.${col.level} · duplicadas: ${col.dup} ${req?`<button onclick="upgradeCard('${c.id}')" ${col.dup<req.dup||collection.gold<req.gold?'disabled':''}>Evoluir (${req.dup} dup + ${req.gold}🪙)</button>`:'· MAX'}</p>`}).join('')}
renderChestOpener();renderCollection();renderHand();requestAnimationFrame(loop);
