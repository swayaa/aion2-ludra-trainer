import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {WebSocketServer, WebSocket} from 'ws';
import {createGame, advance, normalProfile, publicState, validateProfile} from './src/model.js';
import {FixedClock} from './src/time.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const contentType={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json'};
export function createApp({publicOrigin=process.env.PUBLIC_ORIGIN,previewHost=process.env.CODEX_PREVIEW_HOST}={}){
 const allowedOrigins=new Set();
 for(const configured of [publicOrigin,previewHost?`https://${previewHost}`:null])if(configured){
  const parsed=new URL(configured);if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash)throw Error('PUBLIC_ORIGIN muss eine vollständige HTTP(S)-Origin ohne Pfad sein.');
  allowedOrigins.add(parsed.origin);
 }
 const rooms=new Map();
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,rooms:rooms.size}));return;}
   let name=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname);
   const base=name.startsWith('/core/')?path.join(root,'src'):path.join(root,'public');
   if(name.startsWith('/core/'))name=name.slice(5);
   const file=path.resolve(base,'.'+name);
   if(!file.startsWith(base+path.sep)||!contentType[path.extname(file)]){res.writeHead(404);res.end('Nicht gefunden');return;}
   const bytes=await readFile(file);
   res.writeHead(200,{'Content-Type':contentType[path.extname(file)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; connect-src 'self' ws: wss:; style-src 'self'; img-src 'self' data:; script-src 'self'; frame-ancestors 'self'"});res.end(bytes);
  }catch{res.writeHead(404);res.end('Nicht gefunden');}
 });
 const wss=new WebSocketServer({server,path:'/socket',maxPayload:8192});
 const send=(ws,data)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));};
 function snapshot(room){return{type:'state',room:room.code,multiplayer:room.multiplayer,members:room.slots.map((s,id)=>({id,connected:!!s?.ws})),speed:room.speed,suspended:room.suspended,revision:room.revision,game:room.g?publicState(room.g):null};}
 const broadcast=room=>{const data=snapshot(room);for(const s of room.slots)send(s?.ws,data);};
 function bind(ws,room,id){
  const slot=room.slots[id];if(slot.ws&&slot.ws!==ws){slot.ws.close(4001,'Sitzung an anderem Fenster übernommen');}
  slot.ws=ws;slot.seq=-1;ws.room=room;ws.slot=id;room.updated=Date.now();room.suspended=false;
  if(room.g){room.g.actors[id].connected=true;room.g.actors[id].bot=false;}
  send(ws,{type:'welcome',code:room.code,token:slot.token,slot:id,...snapshot(room),type:'welcome'});broadcast(room);
 }
 function action(ws,m){
  if(m.type==='ping'){send(ws,{type:'pong',sent:m.sent,server:Date.now()});return;}
  if(m.type==='create'){
   if(ws.room)throw Error('Du bist bereits in einem Raum.');
   if(rooms.size>=200)throw Error('Server ausgelastet. Bitte später versuchen.');
   let code;do{code=randomBytes(4).toString('hex').slice(0,6).toUpperCase();}while(rooms.has(code));
   const room={code,multiplayer:!!m.multiplayer,slots:[{token:randomBytes(24).toString('hex'),ws:null},null],g:null,speed:1,suspended:false,revision:0,inputs:{},clock:new FixedClock(),updated:Date.now(),options:null};rooms.set(code,room);bind(ws,room,0);return;
  }
  if(m.type==='join'||m.type==='resume'){
   if(ws.room)throw Error('Du bist bereits in einem Raum.');
   const room=rooms.get(String(m.code||'').toUpperCase());if(!room)throw Error('Raum nicht gefunden oder abgelaufen.');
   let id=room.slots.findIndex(s=>s&&s.token===m.token);
   if(m.type==='resume'&&id<0)throw Error('Sitzung abgelaufen. Bitte erneut beitreten.');
   if(id<0){if(!room.multiplayer||room.slots[1])throw Error('Dieser Raum ist voll.');id=1;room.slots[1]={token:randomBytes(24).toString('hex'),ws:null};}
   bind(ws,room,id);return;
  }
  const room=ws.room;if(!room)throw Error('Bitte zuerst einen Raum öffnen.');
  room.updated=Date.now();const host=ws.slot===0;
  if(m.type==='input'){
   if(!room.g||room.g.finished)return;
   if(!Number.isSafeInteger(m.seq)||m.seq<0||m.seq<=(room.slots[ws.slot].seq??-1))return;
   room.slots[ws.slot].seq=m.seq;
   const x=Number.isFinite(m.x)?m.x:0,y=Number.isFinite(m.y)?m.y:0,n=Math.max(1,Math.hypot(x,y));
   const target=m.target&&Number.isFinite(m.target.x)&&Number.isFinite(m.target.y)?{x:Math.max(-.55,Math.min(6.55,m.target.x)),y:Math.max(-.55,Math.min(6.55,m.target.y))}:null;
   const old=room.inputs[ws.slot]||{};
   room.inputs[ws.slot]={x:x/n,y:y/n,target,block:m.block===true,jump:!!m.jump||!!old.jump,dodge:!!m.dodge||!!old.dodge,at:Date.now(),seq:m.seq};return;
  }
  if(!host)throw Error('Diese Einstellung steuert der Gastgeber.');
  if(m.type==='start'||m.type==='retry'){
   if(m.requestId!==undefined&&(typeof m.requestId!=='string'||m.requestId.length>80||!/^[a-zA-Z0-9_-]+$/.test(m.requestId)))throw Error('Ungültige Rundenanfrage.');
   if(m.requestId&&room.g?.runId===m.requestId){broadcast(room);return;}
   if(room.multiplayer&&!room.slots[1])throw Error('Warte auf den zweiten Spieler.');
   let options=room.options;
   if(m.type==='start'){
    const profile={...normalProfile};for(const key of Object.keys(normalProfile))if(m.profile&&Object.hasOwn(m.profile,key))profile[key]=m.profile[key];
    options={selection:['I','II','both','zikel','progression','orbs'].includes(m.selection)?m.selection:'both',mode:['guided','practice','exam','free'].includes(m.mode)?m.mode:'guided',seed:Number.isSafeInteger(m.seed)?m.seed>>>0:randomBytes(4).readUInt32LE(),profile:validateProfile(profile)};room.options=options;
   }
   if(!options)throw Error('Noch keine Runde gestartet.');
   room.g=createGame({...options,humanCount:room.multiplayer?2:1});room.g.runId=m.requestId||randomBytes(12).toString('hex');
   for(let id=0;id<2;id++)if(room.slots[id])room.g.actors[id].connected=!!room.slots[id].ws;
   room.inputs={};room.speed=1;room.clock=new FixedClock();room.revision++;broadcast(room);return;
  }
  if(m.type==='pause'&&room.g&&!room.g.finished){room.g={...room.g,paused:!!m.value};room.inputs={};}
  if(m.type==='speed'&&[1,.5,.25].includes(m.value)){room.speed=m.value;}
  if(m.type==='abort'&&room.g){room.g={...room.g,phase:'aborted',finished:true,paused:false};room.inputs={};}
  room.revision++;broadcast(room);
 }
 wss.on('connection',(ws,req)=>{
  // Same-origin browser connections only; command-line test clients may omit Origin.
  const origin=req.headers.origin;
  if(origin){try{const parsed=new URL(origin);if(parsed.host!==req.headers.host&&!allowedOrigins.has(parsed.origin)){ws.close(4003,'Fremder Ursprung');return;}}catch{ws.close(4003);return;}}
  ws.isAlive=true;ws.on('pong',()=>ws.isAlive=true);
  ws.on('message',bytes=>{try{
   const second=Math.floor(Date.now()/1000);if(ws.second!==second){ws.second=second;ws.count=0;}if(++ws.count>160)throw Error('Zu viele Eingaben.');
   const m=JSON.parse(bytes);if(!m||typeof m.type!=='string')throw Error('Ungültige Nachricht.');action(ws,m);
  }catch(e){send(ws,{type:'error',message:e.message});}});
  ws.on('close',()=>{const room=ws.room;if(!room||room.slots[ws.slot]?.ws!==ws)return;room.slots[ws.slot].ws=null;room.slots[ws.slot].seq=-1;delete room.inputs[ws.slot];if(room.g)room.g.actors[ws.slot].connected=false;room.suspended=room.slots.every(s=>!s?.ws);room.updated=Date.now();broadcast(room);});
 });
 let previous=performance.now(),broadcastAt=0;
 const timer=setInterval(()=>{
  const now=performance.now(),elapsed=(now-previous)/1000;previous=now;
  for(const [code,room]of rooms){
   if(Date.now()-room.updated>60*60*1000){for(const s of room.slots)s?.ws?.close(4004,'Raum abgelaufen');rooms.delete(code);continue;}
   if(!room.g||room.g.finished)continue;
   const count=room.clock.update(elapsed,room.speed,room.suspended||room.g.paused);
   for(let i=0;i<count;i++){
    for(const input of Object.values(room.inputs))if(Date.now()-input.at>400){input.x=0;input.y=0;input.block=false;}
    room.g=advance(room.g,room.inputs);
    for(const input of Object.values(room.inputs)){input.jump=false;input.dodge=false;}
   }
   if(count)room.revision++;
   if(room.g.finished||now-broadcastAt>=50)broadcast(room);
  }
  if(now-broadcastAt>=50)broadcastAt=now;
 },10);
 timer.unref();
 const heartbeat=setInterval(()=>{for(const ws of wss.clients){if(!ws.isAlive){ws.terminate();continue;}ws.isAlive=false;ws.ping();}},5000);heartbeat.unref();
 server.on('close',()=>{clearInterval(timer);clearInterval(heartbeat);for(const ws of wss.clients)ws.terminate();wss.close();});
 return{server,rooms,wss};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const{server}=createApp();server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Signal Garden bereit auf Port '+(Number(process.env.PORT)||3000)));
}
