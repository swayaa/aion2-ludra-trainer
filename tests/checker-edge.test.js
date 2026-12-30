import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,createGame,normalProfile,positionOf,routesFor,ticks,publicState} from '../src/model.js';
import {FixedClock} from '../src/time.js';

function arena(stage=1){
 const g=createGame({seed:0,selection:stage===1?'I':'II',humanCount:2});g.phase='search';g.phaseTick=0;
 for(const a of g.actors){a.bot=false;a.connected=true;a.x=-.5;a.y=-.5;}
 return g;
}
test('checker: exhaustive partition coverage for seeds including zero, both sections',()=>{
 for(const stage of [1,2])for(const seed of [0,1,2,3,4,91,4294967295]){
  const routes=routesFor(stage,seed),flattened=routes.flat();
  assert.equal(routes.length,10);assert.ok(routes.every(r=>r.length>=1&&r.length<=4));assert.equal(flattened.length,36);
  assert.deepEqual([...new Set(flattened)].sort((a,b)=>a-b),Array.from({length:36},(_,i)=>i));
  for(let safe=0;safe<36;safe++){const owner=routes.find(r=>r.includes(safe));const round=owner.indexOf(safe)+1;assert.ok(round>=1&&round<=4);}
 }
});
test('checker: simultaneous lock retains each actual position, impact and damage use separate positions',()=>{
 let g=arena();g.safe=35;g.stageTick=ticks(normalProfile.lock)-1;
 Object.assign(g.actors[0],positionOf(0));Object.assign(g.actors[1],positionOf(1));g=advance(g);
 const first=g.markers.filter(m=>m.actor<2);assert.equal(first.length,2);assert.equal(first[0].x,.5);assert.equal(first[1].x,1.5);
 Object.assign(g.actors[0],positionOf(2));g.stageTick=ticks(normalProfile.impact)-1;g=advance(g);
 assert.equal(g.cells[0].revealed,true);assert.equal(g.cells[1].revealed,true);assert.equal(g.cells[2].revealed,false);
 assert.ok(!g.actors[0].errors.some(e=>e.code==='late_move'));assert.ok(g.actors[1].errors.some(e=>e.code==='late_move'));
});
test('checker: shield boundary is 30/31 uninterrupted ticks and does not survive reentry',()=>{
 let g=arena();g.safe=0;g.found=true;g.foundAt=1;Object.assign(g.actors[0],positionOf(0));
 for(let i=0;i<30;i++)g=advance(g);assert.equal(g.actors[0].safeTicks,30);assert.equal(g.actors[0].protected,false);
 g=advance(g);assert.equal(g.actors[0].protected,true);Object.assign(g.actors[0],positionOf(1));g=advance(g);assert.equal(g.actors[0].safeTicks,0);
 Object.assign(g.actors[0],positionOf(0));g=advance(g);assert.equal(g.actors[0].safeTicks,1);assert.equal(g.actors[0].protected,false);
});
test('checker: early discovery cannot forgive a missed orb; orb collection works during transfer',()=>{
 let g=arena();g.found=true;g.safe=0;g.foundAt=1;g.stageTick=ticks(normalProfile.orbSpawnI)-1;g.phase='transfer';Object.assign(g.actors[0],g.orbs[0]);
 g=advance(g,{0:{jump:true}});assert.equal(g.orbs[0].collected,true);assert.equal(g.orbs[1].collected,false);
 g.stageTick=ticks(normalProfile.stageDuration)-1;Object.assign(g.actors[0],positionOf(0));Object.assign(g.actors[1],positionOf(0));for(const a of g.actors)a.safeTicks=50;
 g=advance(g);assert.ok(!g.actors[0].errors.some(e=>e.code==='orb'));assert.ok(g.actors[1].errors.some(e=>e.code==='orb'));assert.equal(g.actors[1].protected,true);
});
test('checker: exact marker interval independently observed from locks',()=>{
 let g=arena();g.safe=35;const stamps=[];
 for(let i=0;i<1450;i++){g=advance(g);const events=g.events.filter(e=>e.kind==='lock'&&e.actor===0);while(stamps.length<events.length)stamps.push(events[stamps.length].tick);}
 assert.equal(stamps.length,4);for(let i=1;i<4;i++){assert.equal(stamps[i]-stamps[i-1],376);assert.ok(Math.abs((stamps[i]-stamps[i-1])*.01-3.76)<1e-12);}
});
test('checker: pause preserves deep state and the fixed clock consumes no catchup',()=>{
 const g=arena();g.paused=true;const original=structuredClone(g);assert.deepEqual(advance(g,{0:{x:1,jump:true}}),original);
 for(const speed of [1,.5,.25]){const clock=new FixedClock();let steps=0;for(let i=0;i<100;i++)steps+=clock.update(.01,speed,false);assert.equal(steps,100*speed);assert.equal(clock.update(1,speed,true),0);assert.equal(clock.update(.01,1),1);}
});
test('checker: outside-grid impacts stay well-defined; unrevealed safe is not in public tile field',()=>{
 let g=arena();g.stageTick=ticks(normalProfile.lock)-1;g=advance(g);g.stageTick=ticks(normalProfile.impact)-1;g=advance(g);
 assert.equal(g.cells.filter(c=>c.revealed).length,0);assert.equal(publicState(g).safe,null);assert.ok(g.actors[0].errors.some(e=>e.code==='wrong_field'));
});
test('checker: dangerous floor applies periodic damage and leaving it resets the period',()=>{
 let g=arena();g.safe=35;g.found=true;g.foundAt=1;g.cells[0]={revealed:true,at:0};Object.assign(g.actors[0],positionOf(0));
 for(let i=0;i<49;i++)g=advance(g);assert.equal(g.actors[0].hp,100);g=advance(g);assert.equal(g.actors[0].hp,95);
 Object.assign(g.actors[0],positionOf(1));g=advance(g);Object.assign(g.actors[0],positionOf(0));
 for(let i=0;i<49;i++)g=advance(g);assert.equal(g.actors[0].hp,95);g=advance(g);assert.equal(g.actors[0].hp,90);
});
