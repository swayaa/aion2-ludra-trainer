import test from 'node:test';
import assert from 'node:assert/strict';
import {recordFrame,playbackStep} from '../src/replay.js';
test('slow-training transport samples retain all early frames across two maximum-length sections',()=>{
 let frames=[];
 // At .25x the server can send four snapshots for each five simulation ticks.
 for(const stage of [1,2])for(let tick=0;tick<=9000;tick++){
  frames=recordFrame(frames,{stage,stageTick:tick,phase:tick<260?'search':'orbs'});
  frames=recordFrame(frames,{stage,stageTick:tick,phase:tick<260?'search':'orbs'});
 }
 assert.ok(frames.length<4500);assert.equal(frames[0].stage,1);assert.equal(frames[0].stageTick,0);assert.equal(frames.at(-1).stage,2);assert.equal(frames.at(-1).stageTick,9000);
 assert.ok(frames.some(s=>s.stage===1&&s.stageTick===175));
});
test('0.5x replay advances by half a simulation second per real second, regardless of snapshot density',()=>{
 for(const stride of [1,2,5,10,20]){
  const frames=Array.from({length:Math.floor(400/stride)+1},(_,i)=>({stageTick:i*stride}));
  const p=playbackStep(frames,0,1,.5);assert.equal(p.cursorTicks,50);assert.equal(frames[p.index].stageTick<=50,true);assert.ok(50-frames[p.index].stageTick<stride);
 }
});
test('playback clamps at the last frame and supports an explicit seek position',()=>{
 const frames=[{stageTick:100},{stageTick:200}];assert.deepEqual(playbackStep(frames,100,10),{cursorTicks:200,index:1,ended:true});assert.equal(playbackStep(frames,175,.2).cursorTicks,185);
});
