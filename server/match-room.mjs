// Servidor autoritativo: cliente envia intenções; esta sala valida e é a fonte da verdade.
import {createMatch,playCard,step,snapshot} from '../src/simulation.js';
export class MatchRoom{
  constructor(matchId,userA,userB,onBroadcast=()=>{},onEnd=()=>{}){
    this.matchId=matchId;this.users={player:userA,enemy:userB};this.state=createMatch(matchId.length*7919);
    this.state.ai=false;this.queue=[];this.onBroadcast=onBroadcast;this.onEnd=onEnd;this.timer=null;this.seq=new Map();
  }
  sideOf(userId){return Object.entries(this.users).find(([,u])=>u===userId)?.[0]||null}
  enqueuePlay({userId,cardId,x,y,seq}){
    const side=this.sideOf(userId);
    if(!side)return{ok:false,type:'ACTION_REJECTED',seq,reason:'NOT_IN_MATCH'};
    if(seq!==undefined&&seq<=(this.seq.get(userId)??-1))return{ok:false,type:'ACTION_REJECTED',seq,reason:'DUPLICATE_SEQ'};
    if(seq!==undefined)this.seq.set(userId,seq);
    this.queue.push({side,cardId,x,y,seq});return{ok:true,queued:true};
  }
  tick(){ // 20 Hz => dt fixo de 0,05s
    const results=[];
    while(this.queue.length){const a=this.queue.shift();const r=playCard(this.state,a.side,a.cardId,a.x,a.y);
      results.push(r.ok?{type:'ACTION_ACCEPTED',seq:a.seq}:{type:'ACTION_REJECTED',seq:a.seq,reason:r.reason});}
    step(this.state,.05);
    const payload={type:'ARENA_STATE',matchId:this.matchId,...snapshot(this.state),results};
    this.onBroadcast(this.matchId,payload);
    if(this.state.over){this.stop();this.onEnd(this.matchId,this.users[this.state.winner]);}
    return payload;
  }
  start(){this.timer??=setInterval(()=>this.tick(),50)}
  stop(){if(this.timer)clearInterval(this.timer);this.timer=null}
}
