// Transporte de referência sem dependências: HTTP + SSE (snapshots).
// Para produção, troque o transporte por ws/Socket.IO mantendo MatchRoom e o protocolo.
import http from 'node:http';import {MatchRoom} from './match-room.mjs';
const rooms=new Map(),clients=new Map();
const send=(res,obj)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(obj))};
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x');
  if(req.method==='POST'&&url.pathname==='/matches'){let b='';for await(const c of req)b+=c;
    const{matchId='m1',userA='a',userB='b'}=JSON.parse(b||'{}');
    const room=new MatchRoom(matchId,userA,userB,(id,p)=>{for(const c of clients.get(id)||[])c.write(`data: ${JSON.stringify(p)}\n\n`)});
    rooms.set(matchId,room);room.start();return send(res,{type:'MATCH_START',matchId,sides:{[userA]:'BOTTOM',[userB]:'TOP'}})}
  if(req.method==='POST'&&url.pathname==='/play'){let b='';for await(const c of req)b+=c;const a=JSON.parse(b);
    const room=rooms.get(a.matchId);return send(res,room?room.enqueuePlay(a):{ok:false,reason:'MATCH_NOT_FOUND'})}
  if(url.pathname==='/events'){const id=url.searchParams.get('matchId');res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache'});
    if(!clients.has(id))clients.set(id,[]);clients.get(id).push(res);req.on('close',()=>clients.set(id,clients.get(id).filter(c=>c!==res)));return}
  res.writeHead(404);res.end('not found');
}).listen(process.env.PORT||8787,()=>console.log('Santuários de Éter server :8787'));
