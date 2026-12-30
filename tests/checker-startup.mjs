import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
await mkdir('evidence',{recursive:true});
const observations=[];
async function setup(){const context=await browser.newContext({viewport:{width:375,height:812},hasTouch:true,isMobile:true,deviceScaleFactor:3,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'});const page=await context.newPage();return{context,page};}
async function ui(page){return page.evaluate(()=>({connection:document.querySelector('#connection').textContent,menuVisible:!document.querySelector('#menu').hidden,playVisible:!document.querySelector('#play').hidden,lobbyVisible:!document.querySelector('#lobby').hidden,notice:document.querySelector('#network-notice').hidden?'':document.querySelector('#network-message').textContent,toast:document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent,session:!!sessionStorage.getItem('signal-session'),width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));}
async function realGame(page){await page.locator('#play').waitFor({state:'visible',timeout:6000});assert.equal(await page.locator('#network-notice').isVisible(),false);}
try{
 {
  const{context,page}=await setup();let hold=true;await page.routeWebSocket('**/socket',route=>{if(!hold)route.connectToServer();});await page.goto(base);await page.locator('#solo').tap();await page.waitForTimeout(8800);const state=await ui(page);await page.locator('#network-notice[data-kind="connection-error"]').waitFor();assert.doesNotMatch(state.connection,/Verbinde/);await page.locator('#connection-check').tap();await page.waitForFunction(()=>document.querySelector('#network-message').textContent.includes('Spielserver antwortet'));hold=false;await page.locator('#connection-retry').tap();await realGame(page);await page.screenshot({path:'evidence/checker-startup-silent-recovered375.png',fullPage:true});observations.push({scenario:'Silent WebSocket times out; health check and retry reach real game',state,recovered:await ui(page),problem:false});await context.close();
 }
 {
  const{context,page}=await setup();let block=true;await page.routeWebSocket('**/socket',route=>block?route.close({code:1013,reason:'checker simulated gateway failure'}):route.connectToServer());await page.goto(base);await page.locator('#solo').tap();await page.locator('#network-notice[data-kind="connection-error"]').waitFor();const state=await ui(page);assert.equal(await page.locator('#connection-retry').isVisible(),true);assert.ok(state.notice.length>40);block=false;await page.locator('#connection-retry').tap();await realGame(page);observations.push({scenario:'Rejected WebSocket has persistent diagnosis; retry reaches real game',state,recovered:await ui(page),problem:false});await context.close();
 }
 {
  const{context,page}=await setup();let broken=true;await page.route('**/core/model.js',route=>broken?route.fulfill({status:404,contentType:'text/javascript',body:'not found'}):route.continue());await page.goto(base);await page.locator('#network-notice[data-kind="startup-error"]').waitFor();assert.equal(await page.locator('#solo').isDisabled(),true);assert.equal(await page.locator('#network-reload').isVisible(),true);const failed=await ui(page);await page.screenshot({path:'evidence/checker-startup-module404.png',fullPage:true});broken=false;await page.locator('#network-reload').tap();await page.locator('#solo').tap();await realGame(page);observations.push({scenario:'Core module 404 is visible; actions stay disabled; reload recovers',failed,recovered:await ui(page),problem:false});await context.close();
 }
 {
  const{context,page}=await setup();let release;const barrier=new Promise(r=>release=r);await page.route('**/app.js',async route=>{await barrier;await route.continue();});await page.goto(base,{waitUntil:'commit'});await page.locator('#solo').waitFor({state:'visible'});assert.equal(await page.locator('#solo').isDisabled(),true);release();await page.locator('#solo').tap();await realGame(page);observations.push({scenario:'Delayed app module disables start until handlers are attached',recovered:await ui(page),problem:false});await context.close();
 }
 {
  const{context,page}=await setup();await context.addInitScript(()=>sessionStorage.setItem('signal-session',JSON.stringify({code:'0BAD00',token:'old-expired-test-token',slot:0})));await page.goto(base);await page.waitForTimeout(700);const initial=await ui(page);assert.equal(initial.session,false);await page.locator('#solo').tap();await realGame(page);observations.push({scenario:'Expired session clears and new solo starts',initial,recovered:await ui(page),problem:false});await context.close();
 }
 for(let i=0;i<5;i++){
  const{context,page}=await setup();let socketCount=0;const errors=[];page.on('websocket',()=>socketCount++);page.on('pageerror',e=>errors.push(e.message));await page.goto(base);await page.locator('#solo').dblclick({delay:5});await page.waitForTimeout(700);await realGame(page);assert.deepEqual(errors,[]);assert.equal(socketCount,1);const state=await ui(page);assert.equal(state.width,state.scrollWidth);observations.push({scenario:`rapid double-start ${i+1}`,socketCount,state,errors,problem:false});await context.close();
 }
 {
  const{context,page}=await setup();let dropped=false;await page.routeWebSocket('**/socket',route=>{const server=route.connectToServer();route.onMessage(message=>{const m=JSON.parse(String(message));if(m.type==='start'&&!dropped){dropped=true;return;}server.send(message);});});
  await page.goto(base);await page.locator('#solo').tap();await page.locator('#network-notice[data-kind="connection-error"]').waitFor({timeout:11000});const timedOut=await ui(page);await page.locator('#connection-retry').tap();await realGame(page);observations.push({scenario:'Welcome arrives but first start is lost; retry restores pending start and reaches game',timedOut,recovered:await ui(page),problem:false});await context.close();
 }
 {
  const{context,page}=await setup();let holdGame=true,hiddenGame=null,visibleGame=null,starts=0;
  await page.routeWebSocket('**/socket',route=>{const server=route.connectToServer();route.onMessage(message=>{if(JSON.parse(String(message)).type==='start')starts++;server.send(message);});server.onMessage(message=>{const m=JSON.parse(String(message));if(m.game&&holdGame){hiddenGame={tick:m.game.tick,runId:m.game.runId};return;}if(m.game)visibleGame={tick:m.game.tick,runId:m.game.runId};route.send(message);});});
  await page.goto(base);await page.locator('#solo').tap();await page.locator('#network-notice[data-kind="connection-error"]').waitFor({timeout:11000});assert.ok(hiddenGame?.tick>500);holdGame=false;await page.locator('#connection-retry').tap();await realGame(page);assert.equal(visibleGame.runId,hiddenGame.runId);assert.ok(visibleGame.tick>=hiddenGame.tick);assert.equal(starts,1);observations.push({scenario:'Running game ACK is hidden; retry resumes same run without resetting time',hiddenGame,visibleGame,startRequests:starts,problem:false});await context.close();
 }
}catch(error){observations.push({scenario:'assertion-failure',error:error.stack});process.exitCode=1;}
finally{await writeFile('evidence/checker-startup.json',JSON.stringify({checkedAt:new Date().toISOString(),base,note:'Chromium emulating iPhone viewport, touch and user agent; not an actual Safari test.',observations},null,2));await browser.close();console.log(JSON.stringify(observations,null,2));}
