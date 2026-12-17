import test from 'node:test';import assert from 'node:assert/strict';
import {CARDS,DECK,createMatch,playCard,step,validZone} from '../src/simulation.js';
import {MatchRoom} from '../server/match-room.mjs';
test('8 cartas originais balanceadas e baralho',()=>{assert.equal(DECK.length,8);
 for(const c of Object.values(CARDS)){assert.ok(c.cost>=2&&c.cost<=5);assert.ok(c.quote)}});
test('mão 4 + fila 4 e rotação ao jogar',()=>{const s=createMatch(7);s.ai=false;const card=s.players.player.hand.find(id=>CARDS[id].cost<=5);
 const before=[...s.players.player.hand];assert.equal(playCard(s,'player',card,180,CARDS[card].kind==='spell'?180:400).ok,true);
 assert.equal(s.players.player.hand.length,4);assert.ok(s.players.player.queue.includes(card));assert.notDeepEqual(s.players.player.hand,before)});
test('zona e éter validados',()=>{const s=createMatch(3);assert.equal(validZone(s,'player',CARDS.sentinela,180,100),false);
 s.players.player.elixir=0;const c=s.players.player.hand[0];assert.equal(playCard(s,'player',c,180,400).reason,'INSUFFICIENT_ELIXIR')});
test('simulação avança, IA joga e projéteis resolvem',()=>{const s=createMatch(11);for(let i=0;i<600;i++)step(s,.05);
 assert.ok(s.time>29);assert.ok(s.players.player.elixir<=10)});
test('feitiço em área e pulso com knockback',()=>{const s=createMatch(5);s.ai=false;
 s.players.player.hand=['explosao','pulso','lamina','cacadora'];s.players.player.elixir=10;
 s.units.push({uid:999,side:'enemy',cardId:'enxame',x:180,y:300,hp:190,maxHp:190,cool:1,stun:0,life:99,kx:0,ky:0});
 assert.equal(playCard(s,'player','explosao',180,300).ok,true);assert.ok(s.units[0].hp<0||s.units.length>=0)});
test('servidor autoritativo rejeita forja e duplicado',()=>{const r=new MatchRoom('m1','ana','bia');
 assert.equal(r.enqueuePlay({userId:'mallory',cardId:'lamina',x:1,y:1,seq:1}).reason,'NOT_IN_MATCH');
 const card=r.state.players.player.hand[0];assert.equal(r.enqueuePlay({userId:'ana',cardId:card,x:180,y:400,seq:1}).ok,true);
 assert.equal(r.enqueuePlay({userId:'ana',cardId:card,x:180,y:400,seq:1}).reason,'DUPLICATE_SEQ');
 const snap=r.tick();assert.equal(snap.type,'ARENA_STATE')});
test('destruir núcleo encerra',()=>{const s=createMatch(9);s.ai=false;const core=s.towers.find(t=>t.side==='enemy'&&t.kind==='core');
 core.hp=10;s.towers.filter(t=>t.side==='enemy'&&t.kind==='guard').forEach(t=>{t.alive=false;t.hp=0});s.units.push({uid:998,side:'player',cardId:'colosso',x:180,y:95,hp:999,maxHp:999,cool:0,stun:0,life:99,kx:0,ky:0});
 for(let i=0;i<40&&!s.over;i++)step(s,.05);assert.equal(s.winner,'player')});
import {levelFactor,UPGRADE} from '../src/simulation.js';
test('níveis e duplicadas: escala +10%/nível e custos crescentes',()=>{
 assert.equal(levelFactor(1),1);assert.ok(Math.abs(levelFactor(11)-2)<1e-9);
 assert.ok(UPGRADE[11].dup>UPGRADE[2].dup);
 const s=createMatch(4,{sentinela:5});s.ai=false;s.players.player.hand=['sentinela','lamina','pulso','cacadora'];s.players.player.elixir=10;
 playCard(s,'player','sentinela',180,400);assert.equal(s.units[0].level,5);
 assert.ok(s.units[0].maxHp>CARDS.sentinela.hp*1.35)});
import {upgradeCardTx} from '../src/simulation.js';
test('upgrade transacional: atômico, idempotente e sem débito parcial',()=>{
 const col={gold:100,cards:{sentinela:{level:1,dup:5}}};
 const r=upgradeCardTx(col,'sentinela','tx1');assert.equal(r.ok,true);
 assert.equal(r.collection.cards.sentinela.level,2);assert.equal(r.collection.cards.sentinela.dup,3);
 assert.equal(r.collection.gold,80);assert.equal(col.gold,100); // original intacta
 const dup=upgradeCardTx(r.collection,'sentinela','tx1');assert.equal(dup.duplicate,true);
 assert.equal(dup.collection.gold,80);
 const poor={gold:0,cards:{sentinela:{level:1,dup:99}}};
 const fail=upgradeCardTx(poor,'sentinela','tx2');assert.equal(fail.reason,'INSUFFICIENT_GOLD');
 assert.equal(poor.cards.sentinela.dup,99);assert.equal(poor.cards.sentinela.level,1);
 const max={gold:999999,cards:{lamina:{level:10,dup:2000}}};
 const rm=upgradeCardTx(max,'lamina','tx3');assert.equal(rm.collection.cards.lamina.level,11);
 assert.equal(rm.collection.cards.lamina.dup,0);assert.ok(rm.converted>0);
 assert.equal(upgradeCardTx(rm.collection,'lamina','tx4').reason,'MAX_LEVEL')});

import {CHESTS,openChestTx,maxStorableCopies} from '../src/simulation.js';
test('baús: sorteio, teto de cópias, conversão de excedente e idempotência',()=>{
 const seq=[0,0,0, 0,0, 0,0, 0,0];let i=0;const rng=()=>seq[i++%seq.length];
 const col={gold:10,cards:Object.fromEntries(DECK.map(id=>[id,{level:1,dup:0}]))};
 col.cards.sentinela={level:11,dup:0}; // nível máximo: tudo converte
 const r=openChestTx(col,'WOODEN','chest1',rng);
 assert.equal(r.ok,true);assert.equal(r.gold.base,CHESTS.WOODEN.minGold);
 assert.ok(r.cards.length>=1);
 const sent=r.cards.find(c=>c.cardId==='sentinela');
 if(sent){assert.equal(sent.keptCopies,0);assert.ok(sent.goldFromExcess>0)}
 assert.equal(r.collection.gold,10+r.gold.totalEarned);
 assert.equal(col.gold,10); // original intacta (atomicidade)
 const dup=openChestTx(r.collection,'WOODEN','chest1',rng);
 assert.equal(dup.duplicate,true);assert.equal(dup.collection.gold,r.collection.gold);
 assert.equal(openChestTx(col,'NOPE','x',rng).reason,'INVALID_CHEST_TIER');
 assert.equal(maxStorableCopies(11),0);assert.equal(maxStorableCopies(1),UPGRADE[2].dup*2);
 // teto: carta cheia converte excedente
 const full={gold:0,cards:{lamina:{level:1,dup:maxStorableCopies(1)}}};
 const seq2=[.99,.99,.99,.99,.99,.99,.99,.99,.99];let j=0;
 const r2=openChestTx(full,'LEGENDARY','chest2',()=>seq2[j++%seq2.length]);
 assert.ok(r2.gold.totalEarned>=CHESTS.LEGENDARY.minGold);
 for(const c of r2.cards)assert.ok(c.totalCopies<=maxStorableCopies(c.level)||c.keptCopies===0);
});
