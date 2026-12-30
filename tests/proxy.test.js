import test from 'node:test';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {createApp} from '../server.js';
async function attempt(port,origin){return new Promise((resolve,reject)=>{const ws=new WebSocket(`ws://127.0.0.1:${port}/socket`,{origin});const timeout=setTimeout(()=>{ws.terminate();reject(Error('handshake timeout'));},1500);ws.on('open',()=>ws.send(JSON.stringify({type:'create'})));ws.on('message',bytes=>{clearTimeout(timeout);ws.close();resolve(JSON.parse(bytes));});ws.on('close',code=>{clearTimeout(timeout);resolve({closed:code});});ws.on('error',reject);});}
test('configured public origin works when reverse proxy rewrites Host to the internal listener',async t=>{
 const app=createApp({publicOrigin:'https://preview.example.test'});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.server.close());
 const result=await attempt(app.server.address().port,'https://preview.example.test');assert.equal(result.type,'welcome');
});
test('unconfigured cross-origin sockets are still rejected',async t=>{
 const app=createApp({publicOrigin:'https://preview.example.test'});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.server.close());
 const result=await attempt(app.server.address().port,'https://other.example.test');assert.equal(result.closed,4003);assert.equal(app.rooms.size,0);
});
