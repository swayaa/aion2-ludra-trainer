import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,currentGoal,positionOf,ticks,normalProfile,publicState} from '../src/model.js';
function isolated(){const g=createGame({seed:71});g.phase='search';for(const a of g.actors){a.bot=false;a.connected=true;a.x=-.5;a.y=-.5;}return g;}
test('all simultaneous locked markers resolve even when one reveals the safe field',()=>{
 let g=isolated();g.safe=0;g.profile.lock=.01;g.profile.impact=.02;for(const a of g.actors)Object.assign(a,positionOf(a.id));
 g=advance(g);g=advance(g);assert.equal(g.cells.slice(0,10).filter(c=>c.revealed).length,10);assert.equal(g.found,true);
});
test('leaving at impact uses the new position; no stale hit at old position',()=>{
 let g=isolated();Object.assign(g.actors[0],positionOf(0));g.profile.lock=.01;g.profile.impact=.02;
 g=advance(g);g.actors[0].x+=g.profile.markerRadius+.01;g=advance(g);assert.equal(g.actors[0].errors.some(e=>e.code==='late_move'),false);
});
test('orb can be collected during transfer after an early reveal',()=>{
 let g=isolated();g.found=true;g.foundAt=1;g.stageTick=100;g.phase='transfer';g.profile.orbSpawnI=.1;
 Object.assign(g.actors[0],g.orbs[0]);g=advance(g,{0:{jump:true}});assert.equal(g.orbs[0].collected,true);
});
test('final check rejects a player who leaves protection on the very last tick',()=>{
 let g=isolated();g.found=true;g.safe=0;Object.assign(g.actors[0],positionOf(0));g.actors[0].safeTicks=50;g.actors[0].protected=true;g.stageTick=ticks(g.profile.stageDuration)-1;
 g.actors[0].x=1.5;g=advance(g);assert.equal(g.phase,'judgement');assert.ok(g.actors[0].errors.some(e=>e.code==='late_shield'));
});
test('public snapshot hides undiscovered safe tile',()=>{const g=createGame({seed:1});assert.equal(publicState(g).safe,null);assert.notEqual(g.safe,null);});
test('both sections can be completed without a human error using legal movement, jump and dodge inputs',()=>{
 let g=createGame({seed:1});const phases=new Set();let steps=0;
 while(!g.finished&&steps++<8000){phases.add(g.phase);const a=g.actors[0],goal=currentGoal(g,a),time=g.stageTick*.01,p=g.profile;
  const command={target:goal,jump:goal.kind==='orb'&&Math.hypot(a.x-goal.x,a.y-goal.y)<p.orbRadius};
  if(g.stage===2)for(const at of p.ringTimes)if(Math.abs(Math.hypot(a.x-3,a.y-3)-(time-at)*p.ringSpeed)<.5)command.jump=true;
  if(g.stage===1)for(const at of p.beamTimes)if(time>at-.2&&time<at+p.beamDuration)command.dodge=true;
  g=advance(g,{0:command});
 }
 assert.equal(g.finished,true);assert.equal(g.results.length,2);assert.deepEqual(g.actors[0].errors,[]);
 for(const p of ['countdown','search','found','transfer','orbs','judgement','intermission'])assert.ok(phases.has(p),p);
});
