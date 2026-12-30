import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,createGame,currentGoal} from '../src/model.js';
const start=(selection='zikel',seed=1)=>createGame({selection,seed});
test('Zikel · four directions, mandatory violet lane, no dodge bypass',()=>{
 let g=start();assert.equal(g.stage,3);
 while(g.phase==='countdown')g=advance(g);
 const seen=new Set();
 while(!g.finished){g=advance(g,{0:{dodge:true}});seen.add(g.wall.direction);}
 assert.deepEqual([...seen],['S','W','O','N']);
 assert.equal(g.actors[0].errors.filter(e=>e.code==='outside').length,4);
 assert.ok(g.actors[0].errors.some(e=>e.code==='orb'));
});
test('Zikel · orange, memory, strike, entry, sweep, final orb',()=>{
 for(const seed of [1,37,992]){
 let g=start('zikel',seed);assert.equal(g.stage,3);
 const phases=new Set();
 while(!g.finished){
 const goal=currentGoal(g,g.actors[0]);
 g=advance(g,{0:{target:goal,jump:goal.kind==='orb'}});
 phases.add(g.wall.phase);
 }
 assert.deepEqual([...phases],['cast','orange','memory','violet','gap','sweep','orb']);
 assert.deepEqual(g.actors[0].errors,[]);assert.ok(g.orbs[0].collected);
 }
});
test('Progression includes all encounters once',()=>{
 let g=start('progression');while(!g.finished)g=advance(g);
 assert.deepEqual(g.results.map(r=>r.stage),[1,3,2]);
});
