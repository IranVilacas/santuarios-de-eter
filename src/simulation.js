// Santuários de Éter — simulação determinística compartilhada (cliente local, IA e servidor autoritativo).
export const ARENA = { w: 360, h: 560, riverY: 280 };
export const CARDS = {
  sentinela:{id:'sentinela',rarity:'COMMON',name:'Sentinela de Ferro',cost:4,kind:'troop',faction:'Forja',role:'Tanque',hp:1450,dmg:105,speed:34,range:18,atk:1.1,radius:15,color:'#94a3b8',icon:'🛡',quote:'A linha não recua.'},
  cacadora:{id:'cacadora',rarity:'COMMON',name:'Caçadora de Brasa',cost:3,kind:'troop',faction:'Brasa',role:'Distância',hp:520,dmg:92,speed:46,range:105,atk:.85,radius:11,color:'#f97316',icon:'🏹',quote:'Uma faísca basta.',projectile:true},
  lamina:{id:'lamina',rarity:'COMMON',name:'Lâmina Veloz',cost:2,kind:'troop',faction:'Véu',role:'Assassina',hp:430,dmg:78,speed:78,range:16,atk:.55,radius:10,color:'#a78bfa',icon:'🗡',quote:'Você piscou.'},
  enxame:{id:'enxame',rarity:'COMMON',name:'Enxame de Faíscas',cost:3,kind:'troop',faction:'Brasa',role:'Enxame',hp:190,dmg:52,speed:58,range:15,atk:.7,radius:8,color:'#facc15',icon:'✨',quote:'Somos muitas luzes.',count:5},
  mortar:{id:'mortar',rarity:'RARE',name:'Mortar de Cinzas',cost:4,kind:'structure',faction:'Forja',role:'Estrutura',hp:980,dmg:150,speed:0,range:135,atk:2.2,radius:16,color:'#78716c',icon:'🏯',quote:'Cinzas anunciam.',splash:42,projectile:true,life:35},
  explosao:{id:'explosao',rarity:'EPIC',name:'Explosão Solar',cost:3,kind:'spell',faction:'Aurora',role:'Área',dmg:340,radius:72,color:'#fbbf24',icon:'☀',quote:'O céu responde.'},
  pulso:{id:'pulso',rarity:'RARE',name:'Pulso de Éter',cost:2,kind:'spell',faction:'Éter',role:'Controle',dmg:45,radius:78,color:'#22d3ee',icon:'◉',quote:'Respire. Recue.',knockback:34,stun:1.1},
  colosso:{id:'colosso',rarity:'EPIC',name:'Colosso de Pedra',cost:5,kind:'troop',faction:'Raiz',role:'Cerco',hp:2300,dmg:210,speed:25,range:20,atk:1.5,radius:19,color:'#65a30d',icon:'🗿',quote:'A montanha caminha.',siege:true},
};
export const DECK = Object.keys(CARDS);
let uid=1;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function shuffled(a,rng){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export const levelFactor=l=>1+(Math.max(1,Math.min(11,l||1))-1)*0.10;
// Upgrade transacional: valida tudo antes, debita duplicadas+ouro e sobe o nível
// numa única operação sobre uma cópia — falha não altera a coleção (atomicidade),
// e txId repetido é idempotente (clique duplo/retry não cobra duas vezes).
export function upgradeCardTx(collection,cardId,txId){
  if(!collection||!CARDS[cardId])return{ok:false,reason:'UNKNOWN_CARD'};
  if(txId&&collection.processedTx?.includes(txId))return{ok:true,duplicate:true,collection};
  const cur=collection.cards?.[cardId];if(!cur)return{ok:false,reason:'NOT_OWNED'};
  const next=cur.level+1,req=UPGRADE[next];
  if(!req)return{ok:false,reason:'MAX_LEVEL'};
  if(cur.dup<req.dup)return{ok:false,reason:'INSUFFICIENT_COPIES'};
  if(collection.gold<req.gold)return{ok:false,reason:'INSUFFICIENT_GOLD'};
  const nextCol=structuredClone(collection);
  nextCol.cards[cardId].dup-=req.dup;nextCol.gold-=req.gold;nextCol.cards[cardId].level=next;
  // Excedente no nível máximo vira ouro (5/cópia), sem travar progresso.
  let converted=0;
  if(next>=11&&nextCol.cards[cardId].dup>0){converted=nextCol.cards[cardId].dup;nextCol.gold+=converted*5;nextCol.cards[cardId].dup=0}
  if(txId)nextCol.processedTx=[...(nextCol.processedTx||[]),txId].slice(-100);
  return{ok:true,collection:nextCol,level:next,spent:req,converted};
}
export const UPGRADE={2:{dup:2,gold:20},3:{dup:4,gold:50},4:{dup:10,gold:150},5:{dup:20,gold:400},6:{dup:50,gold:1000},7:{dup:100,gold:2000},8:{dup:200,gold:4000},9:{dup:400,gold:8000},10:{dup:800,gold:20000},11:{dup:1000,gold:50000}};

// Baús transacionais: sorteio de ouro + cópias, teto de armazenamento por nível
// (2× o custo do próximo upgrade; nível máximo = 0) e conversão automática do
// excedente em ouro. Opera sobre cópia (atomicidade) e txId é idempotente.
export const CHESTS={
  WOODEN:{tier:'WOODEN',name:'Baú de Madeira',icon:'📦',minGold:40,maxGold:90,cardDraws:3,excessGoldPerCopy:15},
  ROYAL:{tier:'ROYAL',name:'Baú Real',icon:'👑',minGold:120,maxGold:240,cardDraws:6,guaranteedRarity:'RARE',excessGoldPerCopy:25},
  LEGENDARY:{tier:'LEGENDARY',name:'Baú Lendário',icon:'🏆',minGold:300,maxGold:550,cardDraws:8,guaranteedRarity:'EPIC',excessGoldPerCopy:40},
};
export const MAX_LEVEL=11;
export function maxStorableCopies(level){if(level>=MAX_LEVEL)return 0;return (UPGRADE[level+1]?.dup??0)*2}
const RARITY_RANK={COMMON:1,RARE:2,EPIC:3,LEGENDARY:4};
export function openChestTx(collection,tier,txId,rng=Math.random){
  const config=CHESTS[String(tier||'').toUpperCase()];
  if(!collection||!config)return{ok:false,reason:'INVALID_CHEST_TIER'};
  if(txId&&collection.processedTx?.includes(txId))return{ok:true,duplicate:true,collection};
  const randInt=(a,b)=>a+Math.floor(rng()*(b-a+1));
  const baseGold=randInt(config.minGold,config.maxGold);
  const drawn={};
  for(let i=0;i<config.cardDraws;i++){
    let pool=DECK;
    if(i===config.cardDraws-1&&config.guaranteedRarity){
      const f=DECK.filter(id=>RARITY_RANK[CARDS[id].rarity]>=RARITY_RANK[config.guaranteedRarity]);
      if(f.length)pool=f;
    }
    const id=pool[randInt(0,pool.length-1)];
    drawn[id]=(drawn[id]||0)+randInt(1,3);
  }
  const nextCol=structuredClone(collection);nextCol.cards??={};
  let convertedGold=0;const cards=[];
  for(const [cardId,drawnCopies] of Object.entries(drawn)){
    const cur=nextCol.cards[cardId]??{level:1,dup:0};
    const space=Math.max(0,maxStorableCopies(cur.level)-cur.dup);
    const keptCopies=Math.min(drawnCopies,space),convertedCopies=drawnCopies-keptCopies;
    const goldFromExcess=convertedCopies*config.excessGoldPerCopy;
    convertedGold+=goldFromExcess;
    nextCol.cards[cardId]={level:cur.level,dup:cur.dup+keptCopies};
    cards.push({cardId,name:CARDS[cardId].name,icon:CARDS[cardId].icon,rarity:CARDS[cardId].rarity,
      drawnCopies,keptCopies,convertedCopies,goldFromExcess,level:cur.level,totalCopies:cur.dup+keptCopies});
  }
  const totalGold=baseGold+convertedGold;nextCol.gold=(nextCol.gold||0)+totalGold;
  if(txId)nextCol.processedTx=[...(nextCol.processedTx||[]),txId].slice(-100);
  return{ok:true,collection:nextCol,chestTier:config.tier,
    gold:{base:baseGold,fromExcessCopies:convertedGold,totalEarned:totalGold,currentBalance:nextCol.gold},cards};
}
export function createMatch(seed=1,levels={}){
  let s=seed>>>0||1; const rng=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  const mkPlayer=side=>{const d=shuffled(DECK,rng);return{side,elixir:5,hand:d.slice(0,4),queue:d.slice(4),crowns:0}};
  const tower=(side,kind,x,y,hp)=>({uid:uid++,side,kind,x,y,hp,maxHp:hp,radius:kind==='core'?30:24,range:112,dmg:kind==='core'?95:72,atk:1,cool:0,alive:true,awake:kind!=='core'});
  return {time:0,duration:180,overtime:0,over:false,winner:null,players:{player:mkPlayer('player'),enemy:mkPlayer('enemy')},
    towers:[tower('enemy','guard',82,92,1650),tower('enemy','guard',278,92,1650),tower('enemy','core',180,58,2600),
            tower('player','guard',82,468,1650),tower('player','guard',278,468,1650),tower('player','core',180,502,2600)],
    levels,units:[],projectiles:[],effects:[],events:[],aiTimer:2,rng};
}
export function validZone(state,side,card,x,y){
  if(x<16||x>ARENA.w-16||y<16||y>ARENA.h-16)return false;
  if(card.kind==='spell')return true;
  const enemyGuardDown=state.towers.some(t=>t.side!==side&&t.kind==='guard'&&!t.alive&&((x<180)===(t.x<180)));
  if(side==='player')return y>ARENA.riverY+8||(enemyGuardDown&&y>150);
  return y<ARENA.riverY-8||(enemyGuardDown&&y<410);
}
export function playCard(state,side,cardId,x,y){
  const p=state.players[side],card=CARDS[cardId];
  if(state.over||!card)return{ok:false,reason:'INVALID_CARD'};
  const idx=p.hand.indexOf(cardId); if(idx<0)return{ok:false,reason:'NOT_IN_HAND'};
  if(p.elixir<card.cost)return{ok:false,reason:'INSUFFICIENT_ELIXIR'};
  if(!validZone(state,side,card,x,y))return{ok:false,reason:'INVALID_ZONE'};
  p.elixir-=card.cost; const next=p.queue.shift(); p.queue.push(cardId); p.hand[idx]=next;
  state.events.push({type:'play',side,cardId,x,y});
  if(card.kind==='spell'){castSpell(state,side,card,x,y);return{ok:true}}
  const n=card.count||1;
  for(let i=0;i<n;i++){const a=(i/n)*Math.PI*2,off=n>1?18:0;
    state.units.push({uid:uid++,side,cardId,x:clamp(x+Math.cos(a)*off,14,346),y:clamp(y+Math.sin(a)*off,14,546),
      hp:Math.round(card.hp*levelFactor(side==='player'?state.levels?.[cardId]:1)),maxHp:Math.round(card.hp*levelFactor(side==='player'?state.levels?.[cardId]:1)),dmg:Math.round(card.dmg*levelFactor(side==='player'?state.levels?.[cardId]:1)),level:side==='player'?(state.levels?.[cardId]||1):1,cool:.35,stun:0,haste:0,life:card.life||Infinity,kx:0,ky:0});}
  return{ok:true};
}
function damage(state,target,amount,sourceSide){
  if(!target||target.hp<=0)return; target.hp-=amount;
  if(target.kind==='core')target.awake=true;
  state.effects.push({type:'hit',x:target.x,y:target.y,t:.25,color:'#fff'});
  if(target.hp<=0&&target.alive!==false){
    if(target.kind==='guard'||target.kind==='core'){target.alive=false;target.hp=0;
      state.players[sourceSide].crowns++;state.events.push({type:'tower',side:sourceSide,x:target.x,y:target.y});
      const core=state.towers.find(t=>t.side===target.side&&t.kind==='core'); if(core)core.awake=true;
      if(target.kind==='core')end(state,sourceSide,'core');
    }
  }
}
function castSpell(state,side,card,x,y){
  state.effects.push({type:'spell',x,y,r:card.radius,t:.55,color:card.color});
  const foes=[...state.units.filter(u=>u.side!==side&&u.hp>0),...state.towers.filter(t=>t.side!==side&&t.alive)];
  for(const f of foes)if(Math.hypot(f.x-x,f.y-y)<=card.radius+f.radius){
    damage(state,f,(f.kind?card.dmg*.35:card.dmg)*levelFactor(side==='player'?state.levels?.[card.id]:1),side);
    if(card.knockback&&!f.kind){const d=Math.max(1,Math.hypot(f.x-x,f.y-y));f.kx+=(f.x-x)/d*card.knockback;f.ky+=(f.y-y)/d*card.knockback;f.stun=Math.max(f.stun,card.stun)}
  }
}
function end(state,winner,reason){if(!state.over){state.over=true;state.winner=winner;state.endReason=reason;state.events.push({type:'end',winner})}}
function nearestFoe(state,u){
  const card=CARDS[u.cardId];
  const foes=state.units.filter(e=>e.side!==u.side&&e.hp>0);
  if(!card.siege&&foes.length){foes.sort((a,b)=>dist(u,a)-dist(u,b));if(dist(u,foes[0])<150)return foes[0]}
  const towers=state.towers.filter(t=>t.side!==u.side&&t.alive&&(t.kind!=='core'||!state.towers.some(g=>g.side===t.side&&g.kind==='guard'&&g.alive&&Math.abs(g.x-u.x)<130)));
  towers.sort((a,b)=>dist(u,a)-dist(u,b));return towers[0];
}
function shoot(state,from,target,dmg,splash=0){state.projectiles.push({x:from.x,y:from.y-8,target,dmg,side:from.side,speed:260,splash,t:0})}
function aiThink(state,dt){
  state.aiTimer-=dt; if(state.aiTimer>0)return; state.aiTimer=.65;
  const p=state.players.enemy, threats=state.units.filter(u=>u.side==='player'&&u.hp>0&&u.y<300);
  const swarm=threats.filter(u=>u.cardId==='enxame').length>=3;
  const tank=threats.find(u=>['colosso','sentinela'].includes(u.cardId));
  const pick=id=>p.hand.includes(id)&&p.elixir>=CARDS[id].cost?id:null;
  let card=null,x=180,y=190;
  if(swarm&&pick('explosao')){card='explosao';x=threats[0].x;y=threats[0].y}
  else if(tank&&(pick('enxame')||pick('cacadora')||pick('lamina'))){card=pick('enxame')||pick('cacadora')||pick('lamina');x=tank.x;y=Math.max(60,tank.y-55)}
  else if(threats.length){const affordable=p.hand.filter(id=>CARDS[id].kind!=='spell'&&p.elixir>=CARDS[id].cost);card=affordable[0];if(card){x=threats[0].x;y=Math.max(70,threats[0].y-60)}}
  else if(p.elixir>=8){const affordable=p.hand.filter(id=>CARDS[id].kind!=='spell'&&p.elixir>=CARDS[id].cost);card=affordable.sort((a,b)=>CARDS[b].cost-CARDS[a].cost)[0];x=state.rng()<.5?82:278;y=235}
  if(card)playCard(state,'enemy',card,clamp(x,30,330),clamp(y,30,265));
}
export function step(state,dt){
  if(state.over)return state;
  state.events=[]; state.time+=dt;
  const remaining=state.duration-state.time;
  const rate=remaining<=60?1/1.4:1/2.8; // éter em dobro no último minuto
  for(const p of Object.values(state.players))p.elixir=Math.min(10,p.elixir+rate*dt);
  if(state.ai!==false)aiThink(state,dt);
  for(const u of state.units){
    if(u.hp<=0)continue; const card=CARDS[u.cardId];
    u.cool-=dt;u.stun-=dt;u.life-=dt;if(u.life<=0){u.hp=0;continue}
    u.x=clamp(u.x+u.kx*dt,12,348);u.y=clamp(u.y+u.ky*dt,12,548);u.kx*=.82;u.ky*=.82;
    if(u.stun>0)continue;
    const target=nearestFoe(state,u); if(!target)continue;
    const d=dist(u,target),reach=card.range+target.radius;
    if(d>reach&&card.speed){u.x+=(target.x-u.x)/d*card.speed*dt;u.y+=(target.y-u.y)/d*card.speed*dt}
    else if(u.cool<=0){u.cool=card.atk;state.events.push({type:'attack',x:u.x,y:u.y,cardId:u.cardId});
      if(card.projectile)shoot(state,u,target,u.dmg||card.dmg,card.splash||0);else damage(state,target,u.dmg||card.dmg,u.side)}
  }
  for(const t of state.towers){
    if(!t.alive||!t.awake)continue;t.cool-=dt;
    const inRange=state.units.filter(u=>u.side!==t.side&&u.hp>0&&dist(t,u)<=t.range+CARDS[u.cardId].radius).sort((a,b)=>dist(t,a)-dist(t,b));
    if(inRange[0]&&t.cool<=0){t.cool=t.atk;shoot(state,t,inRange[0],t.dmg)}
  }
  for(const pr of state.projectiles){
    const t=pr.target;if(!t||t.hp<=0){pr.done=true;continue}
    const d=Math.hypot(t.x-pr.x,t.y-pr.y),move=pr.speed*dt;
    if(d<=move+6){pr.done=true;
      if(pr.splash){state.effects.push({type:'spell',x:t.x,y:t.y,r:pr.splash,t:.35,color:'#fb923c'});
        for(const e of state.units.filter(e=>e.side!==pr.side&&e.hp>0&&Math.hypot(e.x-t.x,e.y-t.y)<=pr.splash))damage(state,e,pr.dmg,pr.side);
        if(t.kind)damage(state,t,pr.dmg,pr.side);
      }else damage(state,t,pr.dmg,pr.side);
    }else{pr.x+=(t.x-pr.x)/d*move;pr.y+=(t.y-pr.y)/d*move}
  }
  state.projectiles=state.projectiles.filter(p=>!p.done);
  state.units=state.units.filter(u=>u.hp>0);
  for(const e of state.effects)e.t-=dt; state.effects=state.effects.filter(e=>e.t>0);
  if(remaining<=0){
    const a=state.players.player.crowns,b=state.players.enemy.crowns;
    if(a!==b)end(state,a>b?'player':'enemy','crowns');
    else{state.overtime+=dt;if(state.overtime>=60){ // desempate: menor vida de torre
      const low=s=>Math.min(...state.towers.filter(t=>t.side===s&&t.alive).map(t=>t.hp));
      end(state,low('enemy')<low('player')?'player':'enemy','tiebreak')}}}
  return state;
}
export function snapshot(state){return{time:state.time,over:state.over,winner:state.winner,
  players:Object.fromEntries(Object.entries(state.players).map(([k,p])=>[k,{elixir:+p.elixir.toFixed(2),hand:p.hand,crowns:p.crowns}])),
  towers:state.towers.map(t=>({side:t.side,kind:t.kind,x:t.x,y:t.y,hp:Math.max(0,Math.round(t.hp)),alive:t.alive})),
  units:state.units.map(u=>({uid:u.uid,side:u.side,cardId:u.cardId,x:Math.round(u.x),y:Math.round(u.y),hp:Math.round(u.hp)}))}}
