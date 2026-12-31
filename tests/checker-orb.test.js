import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,createGame} from '../src/model.js';
import {beginWave,drill} from '../src/encounter.js';

const seeds=[0,1,8,37,992,4294967295];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function fixture(index=0,seed=1){
 const g=createGame({selection:'orbs',seed,humanCount:2});
 assert.equal(g.stage,4);beginWave(g,index);g.phase='orbs';
 return g;
}
function atImpact(index=0,seed=1){
 const g=fixture(index,seed);g.stageTick=index*drill.period+g.encounter.impact-1;
 return g;
}
function safeTarget(g,a,o){
 if(!o)return{x:a.x,y:a.y};
 if(g.encounter.index===0)return{x:o.x,y:o.y};
 // Walk around the boss, not through the rotating tornadoes in wave 1.
 const boss=g.encounter.boss,angle=Math.atan2(a.y-boss.y,a.x-boss.x),end=Math.atan2(o.y-boss.y,o.x-boss.x);
 const delta=Math.atan2(Math.sin(end-angle),Math.cos(end-angle));
 if(Math.abs(delta)<.10)return{x:o.x,y:o.y};
 const next=angle+Math.sign(delta)*Math.min(.18,Math.abs(delta));
 return{x:boss.x+2.85*Math.cos(next),y:boss.y+2.85*Math.sin(next)};
}
function legalInputs(g){
 const inputs={};
 for(const id of [0,1]){
  const a=g.actors[id],o=g.orbs.find(o=>o.actor===id),w=g.encounter;
  inputs[id]={target:safeTarget(g,a,o),block:o?.color==='red',jump:(o?.color==='blue'&&w.impact-w.age===22)||(w.index===2&&[255,400].includes(w.age))};
 }
 return inputs;
}
function finish(seed,policy=legalInputs){
 let g=createGame({selection:'orbs',seed,humanCount:2}),steps=0;const caught=new Set();
 while(!g.finished&&steps++<6000){
  g=advance(g,policy(g));
  for(const o of g.orbs)if(o.collected&&o.actor<2)caught.add(`${g.encounter.index}:${o.actor}`);
 }
 assert.equal(g.finished,true,'orb drill must reach its final result');return{g,caught};
}

test('checker orbs: every seed has six/six/five assigned orbs with red exactly in front and behind the boss',()=>{
 const headings=new Set();
 for(const seed of seeds)for(const index of [0,1,2]){
  const g=fixture(index,seed),{boss}=g.encounter;
  assert.equal(g.encounter.index,index);assert.equal(boss.x,3);assert.equal(boss.y,3);assert.ok(Math.abs(Math.hypot(boss.dx,boss.dy)-1)<1e-12);
  headings.add(`${boss.dx.toFixed(5)},${boss.dy.toFixed(5)}`);
  const red=g.orbs.filter(o=>o.color==='red'),blue=g.orbs.filter(o=>o.color==='blue');
  assert.equal(red.length,index===2?1:2);assert.equal(blue.length,4);assert.equal(g.orbs.length,index===2?5:6);
  assert.equal(new Set(g.orbs.map(o=>o.actor)).size,g.orbs.length);
  for(const o of g.orbs){assert.ok(Number.isFinite(o.x)&&Number.isFinite(o.y));assert.equal(o.collected,false);assert.equal(o.missed,false);assert.ok(dist(o,boss)>0);}
  const front=red.filter(o=>(o.x-boss.x)*boss.dx+(o.y-boss.y)*boss.dy>0);
  assert.equal(front.length,1);
  if(index<2)assert.equal(red.filter(o=>(o.x-boss.x)*boss.dx+(o.y-boss.y)*boss.dy<0).length,1);
  for(const o of red)assert.ok(Math.abs((o.x-boss.x)*boss.dy-(o.y-boss.y)*boss.dx)<1e-10,'red lies on boss front/back axis');
 }
 assert.ok(headings.size>1,'seeds/waves must vary boss facing');
});

test('checker orbs: wave geometry and outcomes are deterministic for the same seed',()=>{
 for(const seed of seeds)for(const index of [0,1,2]){
  const a=fixture(index,seed),b=fixture(index,seed);assert.deepEqual(a.encounter,b.encounter);assert.deepEqual(a.orbs,b.orbs);
 }
 const a=finish(1),b=finish(1);assert.deepEqual(a.g,b.g);assert.deepEqual([...a.caught],[...b.caught]);
});

test('checker orbs: proximity and guard do not collect early; grounded red block collects exactly at impact once',()=>{
 let g=atImpact();const o=g.orbs.find(o=>o.actor===0);assert.equal(o.color,'red');Object.assign(g.actors[0],{x:o.x,y:o.y});g.stageTick--;
 g=advance(g,{0:{block:true}});assert.equal(g.orbs[0].collected,false);assert.equal(g.actors[0].catches,0);
 g=advance(g,{0:{block:true}});assert.equal(g.orbs[0].collected,true);assert.equal(g.orbs[0].missed,false);assert.equal(g.actors[0].catches,1);
 g=advance(g,{0:{block:true}});assert.equal(g.actors[0].catches,1);
});

test('checker orbs: red requires a grounded block, not jumping, dodging or merely standing at the target',()=>{
 for(const input of [{},{jump:true},{block:true,jump:true},{block:true,dodge:true}]){
  let g=atImpact();const o=g.orbs[0];Object.assign(g.actors[0],{x:o.x,y:o.y});g=advance(g,{0:input});
  assert.equal(g.orbs[0].collected,false);assert.equal(g.orbs[0].missed,true);assert.ok(g.actors[0].errors.some(e=>e.code==='block'));assert.equal(g.actors[0].catches,0);
 }
});

test('checker orbs: block at the wrong position cannot catch a red orb',()=>{
 let g=atImpact();Object.assign(g.actors[0],{x:3,y:3});g=advance(g,{0:{block:true}});assert.equal(g.orbs[0].collected,false);assert.equal(g.orbs[0].missed,true);assert.ok(g.actors[0].errors.some(e=>e.code==='orb'));
});

test('checker orbs: final-wave human blue orb requires a jump, not block',()=>{
 for(const jump of [false,true]){
  let g=atImpact(2);const o=g.orbs.find(o=>o.actor===1);assert.equal(o.color,'blue');Object.assign(g.actors[1],{x:o.x,y:o.y});g=advance(g,{1:{block:true,jump}});
  assert.equal(g.orbs.find(o=>o.actor===1).collected,jump);
  if(!jump)assert.ok(g.actors[1].errors.some(e=>e.code==='blue'));else assert.equal(g.actors[1].catches,1);
 }
});

test('checker orbs: two humans can legally catch all waves across varied seeds without combat errors',()=>{
 for(const seed of seeds){
  const {g,caught}=finish(seed);assert.deepEqual(g.results.map(r=>r.stage),[4]);
  assert.equal(caught.size,6,`both humans catch all three waves for seed ${seed}`);
  for(const a of g.actors.slice(0,2)){assert.equal(a.catches,3,`seed ${seed}, actor ${a.id}`);assert.deepEqual(a.errors,[],`seed ${seed}, actor ${a.id}`);}
 }
});

test('checker orbs: inaction produces deterministic misses, never a false successful drill',()=>{
 const a=finish(37,()=>({})).g,b=finish(37,()=>({})).g;assert.deepEqual(a,b);
 for(const player of a.actors.slice(0,2)){
  assert.equal(player.catches,0);assert.equal(player.errors.filter(e=>['orb','block','blue'].includes(e.code)).length,3);assert.ok(player.errors.length>=3);
 }
 assert.equal(a.results.length,1);assert.ok(a.results[0].actors[0].errors.length>0);
});
