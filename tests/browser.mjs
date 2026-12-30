import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {currentGoal} from '../src/model.js';
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
await mkdir('evidence',{recursive:true});
const evidence={base,at:new Date().toISOString(),runs:[]};
try{
 for(const width of [1440,375]){
  const context=await browser.newContext({viewport:{width,height:1000},hasTouch:width===375});const page=await context.newPage();let latest=null,errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('websocket',socket=>socket.on('framereceived',({payload})=>{try{const m=JSON.parse(String(payload));if(m.game)latest=m.game;}catch{}}));
  const start=performance.now();await page.goto(base);await page.locator('#solo').waitFor();const ready=performance.now()-start;
  await page.screenshot({path:`evidence/builder-menu-${width}.png`,fullPage:true});
  await page.fill('#seed','1');await page.click('#solo');
  let lastGoal='',lastStage=0;const limit=Date.now()+85000;
  while(!latest?.finished&&Date.now()<limit){
   const g=latest;
   if(g&&!g.paused&&['search','found','transfer','orbs'].includes(g.phase)){
    const a=g.actors[0],goal=currentGoal(g,a),time=g.stageTick*.01,p=g.profile;
    const key=g.stage+':'+goal.x+','+goal.y;
    if(key!==lastGoal){const box=await page.locator('#arena').boundingBox();await page.mouse.click(box.x+(goal.x+.75)/7.5*box.width,box.y+(goal.y+.75)/7.5*box.height);lastGoal=key;}
    let jump=goal.kind==='orb'&&Math.hypot(a.x-goal.x,a.y-goal.y)<p.orbRadius,nearbyRing=false;
    if(g.stage===2)for(const at of p.ringTimes)if(Math.abs(Math.hypot(a.x-3,a.y-3)-(time-at)*p.ringSpeed)<.5){jump=true;nearbyRing=true;}
    if(jump&&a.jumpReady<=g.stageTick)await page.keyboard.press('Space');
    // While moving inward, paired contacts can fall inside the jump cooldown.
    // Use the ordinary available dodge as a human can; never change rule values.
    if(nearbyRing&&a.jumpReady>g.stageTick&&a.jumpUntil<=g.stageTick+20&&a.dodgeReady<=g.stageTick)await page.keyboard.press('Shift');
    if(g.stage===1&&p.beamTimes.some(at=>time>at-.2&&time<at+p.beamDuration)&&a.dodgeReady<=g.stageTick)await page.keyboard.press('Shift');
    if(g.stage!==lastStage){lastStage=g.stage;await page.screenshot({path:`evidence/builder-play-${width}-stage${g.stage}.png`,fullPage:true});}
   }
   await page.waitForTimeout(45);
  }
  assert.equal(latest?.finished,true,'UI run must finish');assert.equal(latest.results.length,2);assert.deepEqual(latest.actors[0].errors,[],`width ${width}`);
  await page.locator('#result').waitFor({state:'visible'});assert.equal(await page.locator('body').evaluate(e=>e.scrollWidth),width);
  const sizes=await page.locator('#retry,#new-run').evaluateAll(nodes=>nodes.map(n=>({id:n.id,width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})));
  assert.ok(sizes.every(s=>s.width>=56&&s.height>=56));assert.deepEqual(errors,[]);
  await page.screenshot({path:`evidence/builder-result-${width}.png`,fullPage:true});
  evidence.runs.push({width,readyMs:Math.round(ready),errors,playerErrors:latest.actors[0].errors,stages:latest.results.map(r=>({stage:r.stage,errors:r.actors[0].errors.length})),resultTargets:sizes});
  await context.close();
 }
 await writeFile('evidence/builder-browser.json',JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence,null,2));
}finally{await browser.close();}
