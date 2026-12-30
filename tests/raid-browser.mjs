import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const report=[];
try{
 await Promise.all([375,1440].map(async width=>{
 const page=await browser.newPage({viewport:{width,height:width===375?812:950},hasTouch:width===375});
 const errors=[];let g;
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('websocket',s=>s.on('framereceived',({payload})=>{const m=JSON.parse(payload);if(m.game)g=m.game;}));
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:3000');
 const pixels=await page.evaluate(async()=>{
  const {paintWall}=await import('/walls.js');
  const {wallAt}=await import('/core/zikel.js');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=750;
  const c=canvas.getContext('2d'),xy=x=>100*x+75,read=(x,y)=>c.getImageData(xy(x),xy(y),1,1).data[2];
  return [0,1,2,3].map(index=>{
   const wall=wallAt(470+400*index+135,9);
   c.clearRect(0,0,750,750);paintWall(c,{wall,hazards:[]},0,100,xy,false);
   const sample=lane=>wall.vertical?read(lane,1.35):read(1.35,lane);
   return [sample(wall.lane),sample(6-wall.lane)];
  });
 });
 assert.ok(pixels.every(([safe,mirror])=>safe>mirror+40),'visible violet lane must match collision coordinates');
 await page.selectOption('#selection','zikel');await page.fill('#seed',width===375?'7':'9');
 await page.click('#solo');await page.waitForSelector('#arena');
 const seen=new Set();let last='';
 const end=Date.now()+35000;
 while(!g?.finished&&Date.now()<end){
 if(g?.phase==='walls'||g?.phase==='orbs'){
 const {phase,vertical,lane,index}=g.wall;
 const key=phase+index;
 if(key!==last){
 last=key;
 const box=await page.locator('#arena').boundingBox();
 const x=phase==='violet'&&vertical?lane:3,y=phase==='orb'?5:phase==='violet'&&!vertical?lane:3;
 const method=width===375?page.touchscreen.tap.bind(page.touchscreen):page.mouse.click.bind(page.mouse);
 await method(box.x+(x+.75)*box.width/7.5,box.y+(y+.75)*box.height/7.5);
 if(!seen.has(phase)){seen.add(phase);if(['violet','sweep','orb'].includes(phase))await page.screenshot({path:'evidence/raid-'+width+'-'+phase+'.png'});}
 }
 if(phase==='orb'&&g.actors[0].y>4.6&&!g.orbs[0].collected)await (width===375?page.locator('#jump').tap():page.locator('#jump').click());
 }
 await page.waitForTimeout(45);
 }
 report.push({width,pixels,seen:[...seen],errors,player:g?.actors[0].errors,finished:g?.finished,orb:g?.orbs[0].collected});
 console.log(report.at(-1));assert.ok(g?.finished&&g.orbs[0].collected);assert.deepEqual(errors,[]);assert.deepEqual(g.actors[0].errors,[]);
 }));
 await writeFile('evidence/raid-browser.json',JSON.stringify(report,null,2));
}finally{await browser.close();}
