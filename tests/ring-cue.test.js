import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ringWarning} from '../public/ring-cue.js';
const frame=(x,t=730)=>({stage:2,stageTick:t,profile:{ringSpeed:1.8,ringWidth:.12},actors:[{x,y:3,hitRings:[]}],hazards:[{index:0,type:'ring',radius:1}]});
test('warn earlier on approach and ignore a ring after passing through it',()=>{
 assert.ok(ringWarning(frame(5),frame(5.16,725),0));
 assert.ok(!ringWarning(frame(5),frame(5,725),0));
 assert.ok(!ringWarning(frame(3.75),frame(3.91,725),0));
 assert.ok(ringWarning(frame(4.5),null,0));
 const hit=frame(4.2);hit.actors[0].hitRings.push(0);
 assert.ok(!ringWarning(hit,null,0));
});
