import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const samples=[];await mkdir('evidence',{recursive:true});
try{
 for(const width of [375,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});let last=null;const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('websocket',socket=>socket.on('framereceived',({payload})=>{try{const m=JSON.parse(String(payload));if(m.game)last=m.game;}catch{}}));
  const begin=performance.now();await page.goto('http://127.0.0.1:3000');await page.locator('#solo').waitFor();const readyMs=performance.now()-begin;
  const small=await page.locator('a,button,input,select,summary').evaluateAll(nodes=>nodes.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return{tag:e.tagName,id:e.id,width:r.width,height:r.height};}).filter(r=>r.width<56||r.height<56));
  assert.deepEqual(small,[],'every visible menu touch target must be >=56px');
  await page.screenshot({path:`evidence/checker-menu-${width}.png`,fullPage:true});await page.fill('#seed','42');await page.click('#solo');await page.locator('#play[data-phase="search"]').waitFor();
  if(width===1440){const before=last.actors[0].x;await page.keyboard.down('d');await page.waitForTimeout(140);await page.keyboard.up('d');await page.waitForTimeout(70);assert.ok(last.actors[0].x>before,'WASD movement');}
  const frameStats=await page.evaluate(()=>new Promise(resolve=>{const stamps=[],begin=performance.now();function frame(now){stamps.push(now);if(now-begin<2000)requestAnimationFrame(frame);else{const intervals=stamps.slice(1).map((v,i)=>v-stamps[i]);resolve({frames:stamps.length,seconds:(stamps.at(-1)-stamps[0])/1000,fps:1000/((stamps.at(-1)-stamps[0])/(stamps.length-1)),p95FrameMs:intervals.sort((a,b)=>a-b)[Math.floor(intervals.length*.95)]});}}requestAnimationFrame(frame);}));
  const widthMatch=await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth}));assert.equal(widthMatch.viewport,widthMatch.scrollWidth);assert.ok(readyMs<2000);assert.deepEqual(errors,[]);
  await page.screenshot({path:`evidence/checker-playing-${width}.png`,fullPage:true});samples.push({width,readyMs:Math.round(readyMs),frameStats,widthMatch,consoleErrors:errors,environment:'local headless Chromium; viewport emulation, no physical phone claim'});await page.close();
 }
}finally{await writeFile('evidence/checker-performance.json',JSON.stringify({checkedAt:new Date().toISOString(),samples},null,2));await browser.close();console.log(JSON.stringify(samples,null,2));}
