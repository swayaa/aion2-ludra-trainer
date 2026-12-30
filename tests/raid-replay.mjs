import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:3000');
 await page.selectOption('#selection','zikel');
 await page.fill('#seed','42');
 await page.tap('#solo');
 // Intentionally stand still to miss the first violet lane.
 await page.getByText('Bahn verpasst',{exact:true}).first().waitFor({timeout:18000});
 await page.tap('#abort');
 await page.locator('#errors button').first().tap();
 await page.waitForFunction(()=>document.querySelector('#replay-time').textContent.startsWith('Zikel ·'));
 assert.equal(await page.innerText('#replay-title'),'Bahn verpasst');
 await page.tap('#replay-toggle');
 await page.screenshot({path:'evidence/raid-replay.png'});
 await page.tap('#replay-dialog .dialog-close');
 await page.tap('#retry');await page.waitForSelector('#play[data-stage="3"][data-phase="countdown"]');
 await page.tap('#abort');await page.tap('#new-run');
 await page.selectOption('#mode','practice');await page.tap('#solo');
 await page.waitForSelector('#play:not([hidden])');
 assert.equal(await page.isChecked('#hints'),false);
 assert.deepEqual(errors,[]);
 console.log('Zikel · Fehlversuch, Replay, Wiederholung, Moduswechsel beim selben Seed bestanden.');
}finally{await browser.close();}
