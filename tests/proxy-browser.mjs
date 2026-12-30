import http from 'node:http';
import net from 'node:net';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createApp} from '../server.js';
let internalPort;
const proxy=http.createServer((req,res)=>{
 const up=http.request({host:'127.0.0.1',port:internalPort,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:'+internalPort}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});
 up.on('error',()=>{res.writeHead(502);res.end();});req.pipe(up);
});
proxy.on('upgrade',(req,socket,head)=>{
 const up=net.connect(internalPort,'127.0.0.1',()=>{
  const headers={...req.headers,host:'127.0.0.1:'+internalPort};
  up.write(`${req.method} ${req.url} HTTP/1.1\r\n`+Object.entries(headers).map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');
  if(head.length)up.write(head);socket.pipe(up);up.pipe(socket);
 });
 socket.on('error',()=>up.destroy());up.on('error',()=>socket.destroy());socket.on('close',()=>up.destroy());
});
await new Promise(r=>proxy.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+proxy.address().port;
const app=createApp({publicOrigin:origin,previewHost:''});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));internalPort=app.server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(origin);await page.locator('#solo').tap();await page.locator('#play').waitFor({state:'visible',timeout:5000});assert.deepEqual(errors,[]);
 await mkdir('evidence',{recursive:true});await page.screenshot({path:'evidence/proxy-start375.png',fullPage:true});
 const result={at:new Date().toISOString(),hostRewritten:true,publicOriginConfigured:true,viewport:'375x812',started:await page.locator('#play').isVisible(),errors};
 await writeFile('evidence/proxy-start.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await browser.close();for(const ws of app.wss.clients)ws.terminate();app.server.close();proxy.close();}
