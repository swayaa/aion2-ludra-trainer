import test from 'node:test';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {createApp} from '../server.js';
import {ticks,positionOf} from '../src/model.js';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function connect(url,message){
 const ws=new WebSocket(url),messages=[];ws.on('message',raw=>messages.push(JSON.parse(raw)));
 await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});ws.send(JSON.stringify(message));
 const until=async predicate=>{for(let i=0;i<200;i++){const found=messages.findLast(predicate);if(found)return found;await sleep(10);}throw Error('Network assertion timeout');};
 const welcome=await until(m=>m.type==='welcome');return{ws,messages,until,welcome,send:m=>ws.send(JSON.stringify(m))};
}
test('checker: authority rejects guest settings, duplicated input and client-side position/field claims',async t=>{
 const app=createApp();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const url=`ws://127.0.0.1:${app.server.address().port}/socket`;
 t.after(()=>{for(const socket of app.wss.clients)socket.terminate();app.server.close();});
 const host=await connect(url,{type:'create',multiplayer:true});const guest=await connect(url,{type:'join',code:host.welcome.code});
 host.send({type:'start',seed:1,selection:'I'});await host.until(m=>m.game?.phase==='countdown');
 guest.send({type:'pause',value:true});await guest.until(m=>m.type==='error');const room=app.rooms.get(host.welcome.code);assert.equal(room.g.paused,false);
 host.send({type:'input',seq:100,x:999,y:999,position:{x:200,y:200},cells:Array(36).fill({revealed:true}),safe:0});await sleep(40);
 assert.ok(Math.abs(Math.hypot(room.inputs[0].x,room.inputs[0].y)-1)<1e-12);assert.equal(room.g.cells.some(c=>c.revealed),false);
 host.send({type:'input',seq:100,x:-1,y:0});await sleep(30);assert.ok(room.inputs[0].x>0);host.send({type:'input',seq:99,x:-1,y:0});await sleep(30);assert.ok(room.inputs[0].x>0);
});
test('checker: reconnect during final judgement preserves identity, tick and result and final snapshot reaches both clients',async t=>{
 const app=createApp();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const url=`ws://127.0.0.1:${app.server.address().port}/socket`;
 t.after(()=>{for(const socket of app.wss.clients)socket.terminate();app.server.close();});
 const host=await connect(url,{type:'create',multiplayer:true}),guest=await connect(url,{type:'join',code:host.welcome.code});
 host.send({type:'start',seed:1,selection:'II'});await host.until(m=>m.game?.phase==='countdown');
 const room=app.rooms.get(host.welcome.code);room.g.phase='search';room.g.stageTick=ticks(room.g.profile.stageDuration)-1;room.g.found=true;room.g.foundAt=1;
 for(const a of room.g.actors){Object.assign(a,positionOf(room.g.safe));a.safeTicks=50;a.protected=true;}for(const o of room.g.orbs)o.collected=true;
 const judgement=await guest.until(m=>m.game?.phase==='judgement');const guestToken=guest.welcome.token;guest.ws.terminate();await sleep(50);
 const resumed=await connect(url,{type:'resume',code:host.welcome.code,token:guestToken});assert.equal(resumed.welcome.slot,1);assert.ok(resumed.welcome.game.tick>=judgement.game.tick);assert.equal(room.slots.length,2);
 const doneA=await host.until(m=>m.game?.finished),doneB=await resumed.until(m=>m.game?.finished);assert.equal(doneA.game.phase,'result');assert.equal(doneB.game.phase,'result');assert.deepEqual(doneA.game.results,doneB.game.results);assert.equal(doneA.game.results.length,1);
});
test('checker: repeated start and retry request IDs never reset a live round',async t=>{
 const app=createApp();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const url=`ws://127.0.0.1:${app.server.address().port}/socket`;
 t.after(()=>{for(const socket of app.wss.clients)socket.terminate();app.server.close();});
 const host=await connect(url,{type:'create',multiplayer:false});
 host.send({type:'start',seed:42,selection:'both',requestId:'checker-first'});await host.until(m=>m.game?.runId==='checker-first'&&m.game.tick>=10);
 const before=app.rooms.get(host.welcome.code).g.tick;host.send({type:'start',seed:999,selection:'I',requestId:'checker-first'});await sleep(60);
 const game=app.rooms.get(host.welcome.code).g;assert.equal(game.seed,42);assert.equal(game.selection,'both');assert.ok(game.tick>=before);
 host.send({type:'retry',requestId:'checker-retry'});await host.until(m=>m.game?.runId==='checker-retry'&&m.game.tick>=10);const retryTick=app.rooms.get(host.welcome.code).g.tick;
 host.send({type:'retry',requestId:'checker-retry'});await sleep(60);assert.ok(app.rooms.get(host.welcome.code).g.tick>=retryTick);assert.equal(app.rooms.get(host.welcome.code).g.runId,'checker-retry');
});
