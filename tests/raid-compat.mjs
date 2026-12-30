import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true});
 const errors=[];let stripped=0,last;
 page.on('pageerror',e=>errors.push(e.message));
 await page.routeWebSocket('**/socket',route=>{
  const server=route.connectToServer();
  server.onMessage(raw=>{
   const m=JSON.parse(String(raw));
   if(m.game?.wall){
    assert.ok(m.game.wall.duration>0);
    delete m.game.wall.duration;
    stripped++;last=m.game;
   }
   route.send(JSON.stringify(m));
  });
 });
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:3000');
 await page.selectOption('#selection','zikel');await page.tap('#solo');
 await page.waitForSelector('#play[data-phase="walls"]');
 const before=last.actors[0].x;
 const box=await page.locator('#arena').boundingBox();
 await page.touchscreen.tap(box.x+box.width*.72,box.y+box.height*.5);
 await page.waitForTimeout(500);
 assert.ok(stripped>10&&last.actors[0].x>before);
 assert.deepEqual(errors,[]);
 console.log({stripped,errors,before,after:last.actors[0].x});
}finally{await browser.close();}
