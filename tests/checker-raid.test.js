import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,currentGoal,normalProfile} from '../src/model.js';
import {wallAt,walls,wallEnd,orbAt} from '../src/zikel.js';

test('checker raid: wall phases switch at the exact warning, strike and burst boundaries',()=>{
 assert.equal(wallAt(walls.cast-1,42).phase,'cast');
 assert.equal(wallAt(walls.cast+walls.warning-1,42).phase,'orange');
 assert.equal(wallAt(walls.cast+walls.warning,42).phase,'memory');
 assert.equal(wallAt(walls.cast+walls.strike-1,42).phase,'memory');
 assert.equal(wallAt(walls.cast+walls.strike,42).phase,'violet');
 assert.equal(wallAt(walls.cast+walls.burst,42).phase,'gap');
 assert.deepEqual([0,1,2,3].map(i=>wallAt(walls.cast+i*walls.period,42).direction),['S','W','O','N']);
});
test('checker raid: every Zikel cast-bar phase supplies a finite positive duration',()=>{
 for(const seed of [0,42])for(let t=0;t<=wallEnd;t++){
  const w=wallAt(t,seed);assert.ok(Number.isFinite(w.duration)&&w.duration>0,`${seed}/${t}/${w.phase}`);assert.ok(Number.isFinite(w.until));
 }
});
function staged(t){const g=createGame({selection:'zikel',seed:1});g.phase='walls';g.stageTick=t;return g;}
test('checker raid: being early inside orange or outside at the violet pulse cannot be bypassed with dodge',()=>{
 let g=staged(walls.cast+walls.strike-1);g.actors[0].x=4;g.actors[0].y=3;g=advance(g,{0:{dodge:true}});assert.equal(g.actors[0].hp,0);assert.ok(g.actors[0].errors.some(e=>e.code==='early_lane'));
 g=staged(walls.cast+walls.burst-1);g.actors[0].x=3;g.actors[0].y=3;g=advance(g,{0:{dodge:true}});assert.equal(g.actors[0].hp,0);assert.ok(g.actors[0].errors.some(e=>e.code==='outside'));
});
test('checker raid: correct lane at pulse preserves health and final orb requires a real jump',()=>{
 let g=staged(walls.cast+walls.burst-1);g.actors[0].x=4;g.actors[0].y=3;g=advance(g);assert.equal(g.actors[0].hp,normalProfile.health);assert.ok(!g.actors[0].errors.some(e=>e.code==='outside'));
 g=staged(orbAt-1);Object.assign(g.actors[0],{x:g.orbs[0].x,y:g.orbs[0].y});g=advance(g);assert.equal(g.orbs[0].collected,false);g=advance(g,{0:{jump:true}});assert.equal(g.orbs[0].collected,true);
});
test('checker raid: standalone Zikel and all three progression results have distinct stage identifiers',()=>{
 for(const [selection,expected]of [['zikel',[3]],['progression',[1,3,2]]]){
  let g=createGame({selection,seed:42});let ticks=0;
  while(!g.finished&&ticks++<15000){const a=g.actors[0],goal=currentGoal(g,a);g=advance(g,{0:{target:goal,jump:goal.kind==='orb'}});}
  assert.equal(g.finished,true);assert.deepEqual(g.results.map(r=>r.stage),expected);
  const wallResult=g.results.find(r=>r.stage===3);assert.ok(!wallResult.actors[0].errors.some(e=>e.code==='late_shield'));
 }
 assert.ok(wallEnd>orbAt);
});
