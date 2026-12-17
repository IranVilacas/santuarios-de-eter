import {ARENA,CARDS,UPGRADE,createMatch,playCard,step,validZone,upgradeCardTx,CHESTS,openChestTx} from './simulation.js';
const cv=document.querySelector('#arena'),ctx=cv.getContext('2d');
let collection=JSON.parse(localStorage.getItem('eter-collection')||'null')||{gold:300,cards:Object.fromEntries(Object.keys(CARDS).map(id=>[id,{level:1,dup:3}]))};
const saveCol=()=>localStorage.setItem('eter-collection',JSON.stringify(collection));
const levels=()=>Object.fromEntries(Object.entries(collection.cards).map(([k,v])=>[k,v.level]));
let rewarded=false;
let state=createMatch(Date.now()%100000,levels()),selected=null,hover=null,muted=false,last=performance.now(),particles=[];
const $=s=>document.querySelector(s);
let audio=null;
function beep(f=440,d=.08,type='sine',g=.05){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();
 const o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.value=f;v.gain.setValueAtTime(g,audio.currentTime);
 v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
function burst(x,y,color,n=14){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*130,vy:(Math.random()-.5)*130,t:.7,color})}
function renderHand(){
 const p=state.players.player;$('#hand').innerHTML=p.hand.map(id=>{const c=CARDS[id];
  return `<button class="card ${selected===id?'sel':''}" data-id="${id}" ${p.elixir<c.cost?'disabled':''} title="${c.quote}">
  <span class="ic">${c.icon}</span><b>${c.name}</b><small>${c.role} · ◆${c.cost}</small></button>`}).join('')
  +`<div class="next"><span>${CARDS[p.queue[0]].icon}</span><small>próxima</small></div>`;
 document.querySelectorAll('.card').forEach(b=>b.onclick=()=>{selected=selected===b.dataset.id?null:b.dataset.id;beep(660,.05);renderHand()});
}
function pos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*ARENA.w,y:(e.clientY-r.top)/r.height*ARENA.h}}
cv.addEventListener('pointermove',e=>hover=pos(e));
cv.addEventListener('pointerdown',e=>{const p=pos(e);if(!selected){$('#msg').textContent='Escolha uma carta primeiro.';return}
 const r=playCard(state,'player',selected,p.x,p.y);
 if(r.ok){burst(p.x,p.y,CARDS[selected].color,20);beep(selected==='explosao'?160:520,.14,'triangle',.07);
  $('#msg').textContent=`${CARDS[selected].name}: “${CARDS[selected].quote}”`;selected=null;renderHand()}
 else{$('#msg').textContent=r.reason==='INVALID_ZONE'?'Zona inválida: tropas começam no seu lado.':'Éter insuficiente.';beep(180,.12,'sawtooth',.04)}});
function bar(x,y,w,frac,color){ctx.fillStyle='#000a';ctx.fillRect(x-w/2,y,w,5);ctx.fillStyle=color;ctx.fillRect(x-w/2,y,w*Math.max(0,frac),5)}
function draw(now){
 const t=now/1000,remain=Math.max(0,state.duration-state.time),double=remain<=60;
 // arena viva: grama xadrez, rio de éter, pontes, brasas
 for(let y=0;y<14;y++)for(let x=0;x<9;x++){ctx.fillStyle=(x+y)%2?'#166534':'#15803d';ctx.fillRect(x*40,y*40,40,40)}
 const grad=ctx.createLinearGradient(0,258,0,302);grad.addColorStop(0,'#0e7490');grad.addColorStop(.5,'#22d3ee');grad.addColorStop(1,'#155e75');
 ctx.fillStyle=grad;ctx.fillRect(0,262,360,36);
 ctx.strokeStyle='#a5f3fc88';for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo((i*61+t*35)%390-15,270+(i%3)*9);ctx.lineTo((i*61+t*35)%390+18,270+(i%3)*9);ctx.stroke()}
 for(const bx of[62,278]){ctx.fillStyle='#92400e';ctx.fillRect(bx-24,254,48,52);ctx.strokeStyle='#451a03';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(bx-24,262+i*10);ctx.lineTo(bx+24,262+i*10);ctx.stroke()}}
 if(double){ctx.fillStyle=`rgba(124,58,237,${.08+Math.sin(t*5)*.04})`;ctx.fillRect(0,0,360,560)}
 for(let i=0;i<26;i++){ctx.fillStyle=i%2?'#fbbf24aa':'#67e8f9aa';ctx.beginPath();ctx.arc((i*47+t*13)%360,(i*83-t*22%560+560)%560,1.6,0,7);ctx.fill()}
 if(selected&&hover){const c=CARDS[selected],ok=validZone(state,'player',c,hover.x,hover.y);
  ctx.fillStyle=ok?'#22c55e33':'#ef444433';ctx.beginPath();ctx.arc(hover.x,hover.y,c.kind==='spell'?c.radius:34,0,7);ctx.fill();
  ctx.strokeStyle=ok?'#4ade80':'#f87171';ctx.stroke();ctx.font='26px serif';ctx.textAlign='center';ctx.fillText(c.icon,hover.x,hover.y+8)}
 for(const tw of state.towers){const enemy=tw.side==='enemy';
  if(!tw.alive){ctx.fillStyle='#44403c';ctx.beginPath();ctx.ellipse(tw.x,tw.y,30,16,0,0,7);ctx.fill();continue}
  ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(tw.x,tw.y+24,30,9,0,0,7);ctx.fill();
  ctx.fillStyle=enemy?'#7f1d1d':'#1e3a8a';ctx.fillRect(tw.x-tw.radius,tw.y-26,tw.radius*2,52);
  ctx.fillStyle=enemy?'#dc2626':'#2563eb';for(let i=-1;i<=1;i++)ctx.fillRect(tw.x+i*16-6,tw.y-38,12,14);
  ctx.font=tw.kind==='core'?'27px serif':'21px serif';ctx.textAlign='center';ctx.fillText(tw.kind==='core'?(tw.awake?'👑':'💤'):'◆',tw.x,tw.y+8);
  if(tw.hp<tw.maxHp*.45){ctx.strokeStyle='#111';ctx.beginPath();ctx.moveTo(tw.x-12,tw.y-20);ctx.lineTo(tw.x+3,tw.y);ctx.lineTo(tw.x-7,tw.y+20);ctx.stroke()}
  bar(tw.x,tw.y-46,54,tw.hp/tw.maxHp,enemy?'#f87171':'#60a5fa');
  ctx.fillStyle='#fff';ctx.font='bold 10px system-ui';ctx.fillText(Math.ceil(tw.hp),tw.x,tw.y-49)}
 for(const u of state.units){const c=CARDS[u.cardId];
  ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(u.x,u.y+c.radius*.8,c.radius,5,0,0,7);ctx.fill();
  ctx.fillStyle=c.color;ctx.beginPath();ctx.arc(u.x,u.y,c.radius,0,7);ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=u.side==='player'?'#38bdf8':'#fb7185';ctx.stroke();
  ctx.font=`${c.radius+7}px serif`;ctx.textAlign='center';ctx.fillText(c.icon,u.x,u.y+6);
  bar(u.x,u.y-c.radius-9,30,u.hp/u.maxHp,u.side==='player'?'#38bdf8':'#fb7185')}
 ctx.fillStyle='#fef08a';for(const p of state.projectiles){ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,7);ctx.fill()}
 for(const e of state.effects){ctx.globalAlpha=Math.max(0,e.t*1.6);ctx.strokeStyle=e.color;ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(e.x,e.y,(e.r||16)*(1.15-e.t),0,7);ctx.stroke();ctx.globalAlpha=1}
 particles=particles.filter(p=>(p.t-=.016)>0);for(const p of particles){p.x+=p.vx*.016;p.y+=p.vy*.016;ctx.globalAlpha=p.t;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);ctx.globalAlpha=1}
 if(state.over){ctx.fillStyle='#020617cc';ctx.fillRect(0,0,360,560);ctx.fillStyle=state.winner==='player'?'#facc15':'#f87171';
  ctx.font='900 38px system-ui';ctx.textAlign='center';ctx.fillText(state.winner==='player'?'VITÓRIA!':'DERROTA',180,265);
  ctx.fillStyle='#fff';ctx.font='17px system-ui';ctx.fillText('Toque em Nova para outra batalha',180,300)}
 // HUD
 const p=state.players.player;$('#etherFill').style.width=(p.elixir*10)+'%';
 $('#etherText').textContent=`◆ ${Math.floor(p.elixir)} / 10`;
 $('#crowns').textContent=`${p.crowns} × ${state.players.enemy.crowns}`;
 $('#clock').textContent=remain>0?`${Math.floor(remain/60)}:${String(Math.floor(remain%60)).padStart(2,'0')}`:'MORTE SÚBITA';
 $('#mode').textContent=double?'⚡ ÉTER ×2':'Éter normal';
}
let handTimer=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(state,dt);
 for(const e of state.events){if(e.type==='tower'){burst(e.x,e.y,'#fbbf24',36);beep(110,.35,'triangle',.09)}
  if(e.type==='end'){beep(state.winner==='player'?880:220,.5,'triangle',.08);if(!rewarded){rewarded=true;const gold=state.winner==='player'?60:25;collection.gold+=gold;const ids=Object.keys(CARDS);for(let i=0;i<3;i++)collection.cards[ids[Math.floor(Math.random()*ids.length)]].dup++;saveCol();renderCollection();$('#msg').textContent=`Recompensa: +${gold} ouro e 3 cartas duplicadas!`}}}
 draw(now);handTimer+=dt;if(handTimer>.4){handTimer=0;renderHand()}requestAnimationFrame(loop)}
$('#restart').onclick=()=>{state=createMatch(Date.now()%100000,levels());rewarded=false;selected=null;particles=[];$('#msg').textContent='Nova batalha nos Santuários!';renderHand()};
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
 renderCollection();beep(1175,.2,'triangle',.07);burst(180,280,'#facc15',30)};
function renderCollection(){$('#collection').innerHTML=`<p>🪙 <b>${collection.gold}</b> ouro · duplicadas evoluem cartas (+10% vida/dano por nível, até 11)</p>
`+
 Object.values(CARDS).map(c=>{const col=collection.cards[c.id],req=UPGRADE[col.level+1];
 return `<p>${c.icon} <b>${c.name}</b> Nv.${col.level} · duplicadas: ${col.dup} ${req?`<button onclick="upgradeCard('${c.id}')" ${col.dup<req.dup||collection.gold<req.gold?'disabled':''}>Evoluir (${req.dup} dup + ${req.gold}🪙)</button>`:'· MAX'}</p>`}).join('')}
renderChestOpener();renderCollection();renderHand();requestAnimationFrame(loop);
