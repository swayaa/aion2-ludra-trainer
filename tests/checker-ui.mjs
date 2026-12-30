import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
const records=[];const failures=[];await mkdir('evidence',{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<300;i++){if(await fn())return;await sleep(20);}throw Error('UI condition timeout');}
try{
 for(const mode of ['guided','practice','exam','free']){
  const context=await browser.newContext({viewport:{width:375,height:812},hasTouch:true}),page=await context.newPage();let msg=null;const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('websocket',socket=>socket.on('framereceived',({payload})=>{try{const m=JSON.parse(String(payload));if(m.game)msg=m;}catch{}}));
  await page.goto(base);await page.selectOption('#mode',mode);await page.selectOption('#selection',mode==='exam'?'II':'I');await page.fill('#seed','42');
  await page.locator('#solo').tap();await until(()=>msg?.game.phase==='search');
  assert.equal(msg.game.mode,mode);assert.equal(msg.game.selection,mode==='exam'?'II':'I');
  assert.equal(await page.locator('#hints').isChecked(),mode==='guided');
  if(mode==='exam'){assert.equal(await page.locator('#hints').isDisabled(),true);assert.equal(await page.locator('#route button').count(),0);}
  if(mode==='practice'){await page.locator('#hints').check();await until(()=>page.locator('#route button').count());assert.equal(await page.locator('#route button').count(),4);}
  // Physical joystick movement, pause, slow motion, and abort, through the UI.
  const before=msg.game.actors[0].x;await page.locator('#stick').scrollIntoViewIfNeeded();const box=await page.locator('#stick').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+32,box.y+box.height/2);await page.waitForTimeout(140);await page.mouse.up();assert.ok(msg.game.actors[0].x>before,'joystick controls movement');
  await page.locator('#pause').tap();await until(()=>msg.game.paused);const tick=msg.game.tick;await page.selectOption('#speed','0.5');await until(()=>msg.speed===.5);assert.equal(msg.game.tick,tick);await page.selectOption('#speed','0.25');await until(()=>msg.speed===.25);assert.equal(msg.game.profile.interval,3.76);assert.equal(msg.game.profile.protect,.31);await page.locator('#resume').tap();await until(()=>!msg.game.paused);await page.selectOption('#speed','1');await until(()=>msg.speed===1);
  await until(()=>msg.game.actors[0].errors.length>0);await page.locator('#abort').tap();await page.locator('#result').waitFor({state:'visible'});assert.equal(msg.game.phase,'aborted');
  await page.locator('#errors button').first().tap();await page.locator('#replay-dialog').waitFor({state:'visible'});await until(()=>page.locator('#replay-time').innerText());const replayLabel=await page.locator('#replay-time').innerText();assert.match(replayLabel,/Wiedergabe/);await page.locator('#replay-toggle').tap();assert.equal(await page.locator('#replay-toggle').innerText(),'Wiedergabe starten');await page.screenshot({path:`evidence/checker-${mode}-replay375.png`,fullPage:true});await page.locator('#replay-dialog .dialog-close').tap();
  await page.locator('#retry').tap();await until(()=>msg.game.phase==='countdown');assert.equal(msg.game.seed,42);await page.locator('#abort').tap();await page.locator('#new-run').tap();await page.locator('#menu').waitFor({state:'visible'});
  await page.locator('#profile-open').tap();await page.fill('#profile-json','{}');await page.locator('#profile-save').tap();assert.ok((await page.locator('#profile-error').innerText()).length>0);await page.locator('#profile-reset').tap();await page.locator('#profile-save').tap();await page.locator('#profile-dialog').waitFor({state:'hidden'});
  await page.locator('#solo').tap();await page.locator('#play').waitFor({state:'visible'});await page.locator('a.brand').tap();await page.locator('#menu').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);records.push({mode,selection:mode==='exam'?'II':'I',joystick:true,pause:true,speeds:[.5,.25,1],abort:true,retrySameSeed:true,replay:replayLabel,profileValidation:true,consoleErrors:errors});await context.close();
 }
}catch(error){failures.push(error.stack);process.exitCode=1;}
finally{await writeFile('evidence/checker-ui.json',JSON.stringify({checkedAt:new Date().toISOString(),records,failures},null,2));await browser.close();console.log(JSON.stringify({records,failures},null,2));}
