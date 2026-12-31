import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {screen,ground} from '../public/temple.js';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
const report=[];
try{
 const clients=await Promise.all([1440,375].map(async width=>{
  const page=await browser.newPage({viewport:{width,height:width===375?812:920},hasTouch:width===375});
  const c={page,width,errors:[],wave:-1,shots:new Set()};
  page.on('pageerror',e=>{if(c.errors.length<2){console.log(e.message);c.errors.push(e.message);}});
  page.on('websocket',s=>s.on('framereceived',({payload})=>{const m=JSON.parse(String(payload));if(m.game)c.g=m.game;}));
  await page.goto(base);return c;
 }));
 const [h,j]=clients;
 await h.page.selectOption('#selection','orbs');await h.page.fill('#seed','42');
 await h.page.click('#create-room');await h.page.waitForSelector('#room-code');
 const code=await h.page.innerText('#room-code');
 await j.page.goto(base+'/?room='+code);await h.page.click('#start-room');
 await Promise.all(clients.map(c=>c.page.waitForSelector('#play[data-phase="orbs"]',{timeout:8000})));
 const end=Date.now()+32000;
 while(!clients.every(c=>c.g.finished)&&Date.now()<end){
  await Promise.all(clients.map(async(c,id)=>{
   const {page,g,width}=c,w=g.encounter,o=g.orbs[id],a=g.actors[id];
   if(c.errors.length)throw Error(c.errors[0]);
   if(c.wave!==w.index){
    c.wave=w.index;
    const rect=await page.locator('#arena').boundingBox();
    const [u,v]=screen(o.x,o.y);assert.ok(Math.abs(ground(u,v).x-o.x)<.001);
    const x=rect.x+u*rect.width,y=rect.y+v*rect.height;
    if(id)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
    if(!id)await page.keyboard.down('f');
    else if(!c.hold&&o.color==='red'){
     c.hold=await page.context().newCDPSession(page);
     const b=await page.locator('#block').boundingBox();
     await c.hold.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+20,y:b.y+20}]});
    }
   }
   if(id&&w.age>605&&c.hold){await c.hold.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});c.hold=null;}
   if(a.jumpReady<=g.stageTick&&(g.hazards.some(h=>h.type==='ring'&&!a.hitRings.includes(h.id)&&Math.abs(h.radius-Math.hypot(a.x-3,a.y-3))<1.17)||(o.color==='blue'&&w.impact-w.age<42&&w.age<w.impact))){
    if(id){const b=await page.locator('#jump').boundingBox();await page.touchscreen.tap(b.x+22,b.y+30);}else await page.keyboard.press('Space');
   }
   if(!c.shots.has(w.index)&&w.age>155){c.shots.add(w.index);await page.screenshot({path:'evidence/temple-'+width+'-'+w.index+'.png'});}
  }));
  await h.page.waitForTimeout(35);
 }
 for(const [id,c] of clients.entries()){
  const a=c.g.actors[id];console.log(c.g.events.filter(e=>e.actor===id));
  report.push({width:c.width,errors:c.errors,catches:a.catches,playerErrors:a.errors,finished:c.g.finished});
 }
 console.log(report);await writeFile('evidence/temple.json',JSON.stringify(report,null,2));
 for(const r of report){assert.ok(r.finished);assert.deepEqual(r.errors,[]);assert.equal(r.catches,3);assert.deepEqual(r.playerErrors,[]);}
}finally{await browser.close();}
