import {drill} from "../src/encounter.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,createGame} from '../src/model.js';
test('Training rotates roles, records all three catches and rewards a timed guard',()=>{
 for(const seed of [1,8]){
 let g=createGame({selection:'orbs',seed});assert.ok(g.encounter);
 assert.equal(g.orbs[0].role,seed===1?'Schwanz':'Kopf');
 while(!g.finished){
 const o=g.orbs[0],{age,index}=g.encounter;
 const jump=index===2&&[255,400].includes(age);
 g=advance(g,{0:{target:o,block:true,jump}});
 }
 assert.equal(g.actors[0].catches,3);
 assert.deepEqual(g.actors[0].errors.filter(e=>e.code==='block'||e.code==='orb'),[]);
 }
});
test('the last blue orb allows recovery after a jump right at the second ring',()=>{
 const g=createGame({selection:'orbs',seed:42,humanCount:2});
 let s=g;
 while(s.encounter.index!==2)s=advance(s);
 const o=s.orbs[1],distance=Math.hypot(o.x-3,o.y-3);
 const second=drill.ringStart+drill.ringRepeat+100*distance/drill.ringSpeed;
 assert.ok(s.encounter.impact-second>100*s.profile.jumpCooldown+25);
});
