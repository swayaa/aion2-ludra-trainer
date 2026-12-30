import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const origin=process.env.TEST_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
await mkdir('evidence',{recursive:true});
const report={checkedAt:new Date().toISOString(),origin,tests:[],errors:[]};
const active=[];
const progression=process.env.PROGRESSION==='1';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function open(width=1440,height=1000,touch=false){
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch});
 const page=await context.newPage();
 const record={context,page,touch,slot:null,latest:null,frames:new Map(),errors:[],phases:new Set(),seenSockets:0,goals:[],lastGoal:''};
 active.push(record);
 page.on('pageerror',e=>record.errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')record.errors.push(m.text());});
 page.on('websocket',socket=>{record.seenSockets++;socket.on('framereceived',({payload})=>{
  try{const msg=JSON.parse(String(payload));if(msg.type==='welcome')record.slot=msg.slot;
   if(msg.game){record.latest=msg;record.phases.add(msg.game.paused?'pause':msg.game.phase);record.frames.set(msg.revision,msg);if(record.frames.size>2000)record.frames.delete(record.frames.keys().next().value);}
  }catch{}
 });});
 const start=performance.now();await page.goto(origin);await page.locator('#solo').waitFor();record.loadMs=Math.round(performance.now()-start);
 return record;
}
async function until(fn,timeout=5000){const end=Date.now()+timeout;while(Date.now()<end){if(fn())return;await sleep(20);}throw Error('Checker wait timed out');}
function decide(g,id){
 const a=g.actors[id],p=g.profile,t=g.stageTick*.01;
 const obligation=g.orbs.find(o=>o.actor===id&&!o.collected&&!o.missed);
 if(g.wall){
  if(g.wall.phase==='orb'&&obligation)return {...obligation,kind:'orb'};
  const cross=g.wall.phase==='violet'?g.wall.lane:3;
  return {x:g.wall.vertical?cross:3,y:g.wall.vertical?3:cross,kind:'wall'};
 }
 if(obligation&&t>=(g.stage===1?p.orbSpawnI:p.orbSpawnII)&&(g.found||t>p.orbDeadline-5))return {...obligation,kind:'orb'};
 if(g.found)return{x:g.safe%6+.5,y:Math.floor(g.safe/6)+.5,kind:'safe'};
 const drop=Math.min(3,Math.floor(t/p.interval))+(t%p.interval>=p.lock?1:0),cell=g.routes[id][drop];
 return cell==null?{x:-.35,y:3,kind:'wait'}:{x:cell%6+.5,y:Math.floor(cell/6)+.5,kind:'route'};
}
async function tapPoint(c,locator,x,y){await locator.scrollIntoViewIfNeeded();const box=await locator.boundingBox();const px=box.x+x*box.width,py=box.y+y*box.height;if(c.touch)await c.page.touchscreen.tap(px,py);else await c.page.mouse.click(px,py);}
async function control(c){
 const g=c.latest?.game;if(!g||g.finished||g.paused||!['walls','search','found','transfer','orbs'].includes(g.phase))return;
 const id=c.slot,a=g.actors[id],p=g.profile,t=g.stageTick*.01,goal=decide(g,id),key=g.stage+':'+goal.kind+':'+goal.x+','+goal.y;
 if(key!==c.lastGoal){await tapPoint(c,c.page.locator('#arena'),(goal.x+.75)/7.5,(goal.y+.75)/7.5);c.lastGoal=key;c.goals.push({stage:g.stage,t,kind:goal.kind,x:goal.x,y:goal.y});}
 let leap=goal.kind==='orb'&&Math.hypot(a.x-goal.x,a.y-goal.y)<p.orbRadius;
 // Approaching a ring while moving inward can close five tiles per second.
 const nearRing=limit=>p.ringTimes.some((at,i)=>{
  const distance=Math.hypot(a.x-3,a.y-3)-(t-at)*p.ringSpeed;
  return !a.hitRings.includes(i)&&distance>=0&&distance<limit;
 });
 if(g.stage===2)leap ||= nearRing(progression?.85:.5);
 if(leap&&a.jumpReady<=g.stageTick){if(c.touch)await c.page.locator('#jump').tap();else await c.page.keyboard.press('Space');}
 if(g.stage===2&&a.jumpReady>g.stageTick&&a.jumpUntil<g.stageTick+20&&nearRing(progression?.70:.45)&&a.dodgeReady<=g.stageTick){if(c.touch)await c.page.locator('#dodge').tap();else await c.page.keyboard.press('Shift');}
 if(g.stage===1&&p.beamTimes.some(at=>t>at-.2&&t<at+p.beamDuration)&&a.dodgeReady<=g.stageTick){if(c.touch)await c.page.locator('#dodge').tap();else await c.page.keyboard.press('Shift');}
}
async function checkLayout(c,label){
 const layout=await c.page.evaluate(()=>{
  const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
  const selectors=['#jump','#dodge','#stick','#pause','#abort','#hints'];
  return{viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,targets:selectors.map(s=>{let e=document.querySelector(s);if(e?.type==='checkbox')e=e.closest('label');if(!e||!visible(e))return null;const r=e.getBoundingClientRect();return{selector:s,x:r.x,y:r.y,width:r.width,height:r.height};}).filter(Boolean)};
 });
 assert.equal(layout.scrollWidth,layout.viewport,`${label}: horizontal overflow`);
 for(const r of layout.targets)assert.ok(r.width>=56&&r.height>=56,`${label}: ${r.selector} ${r.width}x${r.height}`);
 const controls=layout.targets.filter(t=>['#jump','#dodge','#stick'].includes(t.selector));
 for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){const a=controls[i],b=controls[j];assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,`${label}: overlapping controls`);}
 await c.page.screenshot({path:`evidence/checker-${label}.png`,fullPage:true});return layout;
}

try{
 if(!progression){
 // A real touchscreen path, with no window hooks or model state writes.
 const mobile=await open(375,812,true);await mobile.page.fill('#seed','1');await mobile.page.locator('#solo').tap();await until(()=>mobile.latest);
 const layout=await checkLayout(mobile,'mobile375-playing');let pauseDone=false;
 const deadline=Date.now()+85000;
 while(!mobile.latest?.game.finished&&Date.now()<deadline){
  if(!pauseDone&&mobile.latest.game.phase==='search'){
   await mobile.page.locator('#pause').tap();await until(()=>mobile.latest.game.paused);const tick=mobile.latest.game.tick;await sleep(140);assert.equal(mobile.latest.game.tick,tick);await mobile.page.locator('#resume').tap();await until(()=>!mobile.latest.game.paused);pauseDone=true;
  }
  await control(mobile);await sleep(35);
 }
 assert.equal(mobile.latest?.game.finished,true);assert.equal(mobile.latest.game.results.length,2);assert.deepEqual(mobile.latest.game.actors[0].errors,[]);assert.deepEqual(mobile.errors,[]);
 await mobile.page.locator('#result').waitFor({state:'visible'});await mobile.page.screenshot({path:'evidence/checker-mobile375-result.png',fullPage:true});
 report.tests.push({name:'375px touchscreen solo complete I+II',loadMs:mobile.loadMs,layout,phases:[...mobile.phases],humanErrors:mobile.latest.game.actors[0].errors,consoleErrors:mobile.errors,goals:mobile.goals});
 await mobile.context.close();
 }

 // Separate browser contexts, invite URL, synchronized authority and reconnect.
 const host=await open();if(progression)await host.page.selectOption('#selection','progression');await host.page.fill('#seed',progression?'377':'1');await host.page.click('#create-room');await host.page.locator('#room-code').waitFor({state:'visible'});
 const code=(await host.page.locator('#room-code').innerText()).trim();const guest=progression?await open(375,812,true):await open();await guest.page.goto(origin+'/?room='+code);await guest.page.locator('#room-code').waitFor({state:'visible'});
 await host.page.click('#start-room');await until(()=>host.latest&&guest.latest);let reconnected=false,disconnectTick=null;
 const duoEnd=Date.now()+95000;
 while(!host.latest.game.finished&&Date.now()<duoEnd){
  await Promise.all([control(host),control(guest)]);
  if(!reconnected&&host.latest.game.phase==='judgement'){
   const before=guest.latest.game.tick;disconnectTick=before;await guest.context.setOffline(true);await sleep(180);await guest.context.setOffline(false);await guest.page.reload();await until(()=>guest.latest.game.tick>=before&&guest.seenSockets>=2,5000);assert.equal(guest.slot,1);reconnected=true;
  }
  await sleep(30);
 }
 await until(()=>guest.latest?.game.finished,5000);assert.equal(host.latest.game.finished,true);assert.equal(host.latest.game.results.length,progression?3:2);assert.equal(reconnected,true);
 const common=[...host.frames.keys()].reverse().find(rev=>guest.frames.has(rev));assert.ok(common);assert.deepEqual(host.frames.get(common).game,guest.frames.get(common).game);
 assert.deepEqual(host.latest.game.actors[0].errors,[]);assert.deepEqual(guest.latest.game.actors[1].errors,[]);assert.deepEqual(host.errors,[]);assert.deepEqual(guest.errors,[]);
 await host.page.screenshot({path:(progression?'evidence/progression-':'evidence/checker-duo-')+'host-result.png',fullPage:true});await guest.page.screenshot({path:(progression?'evidence/progression-':'evidence/checker-duo-')+'guest-result.png',fullPage:true});
 report.tests.push({stages:host.latest.game.results.map(r=>r.stage),seed:host.latest.game.seed,name:progression?'Duo I → Zikel → II':'two real browser contexts I+II + reconnect at judgement',room:code,reconnected,disconnectTick,comparedRevision:common,hostErrors:host.errors,guestErrors:guest.errors,humanErrors:host.latest.game.actors.filter(a=>a.id<2).map(a=>a.errors),hostPhases:[...host.phases],guestPhases:[...guest.phases]});
 await host.context.close();await guest.context.close();
}catch(error){report.errors.push(error.stack);report.failureStates=active.map(c=>({slot:c.slot,phase:c.latest?.game.phase,stage:c.latest?.game.stage,tick:c.latest?.game.tick,finished:c.latest?.game.finished,errors:c.latest?.game.actors[c.slot]?.errors,console:c.errors}));process.exitCode=1;}
finally{await writeFile(progression?'evidence/progression.json':'evidence/checker-browser.json',JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report,null,2));}
