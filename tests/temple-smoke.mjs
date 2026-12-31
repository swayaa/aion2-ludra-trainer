import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const errors=[],checks=[];
try{
 const page=await b.newPage({viewport:{width:375,height:812},hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto((process.env.TEST_URL||'http://127.0.0.1:3000')+'/?training=orbs');
 await page.waitForSelector('#solo:enabled');
 assert.equal(await page.inputValue('#selection'),'orbs');
 for(const [selection,phase] of [['orbs','orbs'],['I','search'],['zikel','walls']]){
  await page.selectOption('#selection',selection);
  await page.tap('#solo');await page.waitForSelector('#play[data-phase="'+phase+'"]');
  assert.equal(await page.isVisible('#block'),selection==='orbs');
  const data=await page.evaluate(async()=>{
   const t=[];for(let i=0;i<70;i++)t.push(await new Promise(resolve=>requestAnimationFrame(resolve)));
   return {fps:Math.round(69000/(t.at(-1)-t[0])),overflow:document.documentElement.scrollWidth>innerWidth};
  });
  assert.equal(data.overflow,false);
  checks.push({selection,...data});
  await page.tap('#abort');await page.tap('#new-run');
 }
 assert.deepEqual(errors,[]);
 console.log(checks);await writeFile('evidence/temple-smoke.json',JSON.stringify({checks,errors},null,2));
}finally{await b.close();}
