import test from 'node:test';
import assert from 'node:assert/strict';
import {recordFrame,playbackStep} from '../src/replay.js';

test('checker: .25x-style duplicate transport does not evict an early error in a maximum-length two-section replay',()=>{
 let frames=[];
 for(const stage of [1,2]){
  frames=recordFrame(frames,{stage,stageTick:0,phase:'countdown'});
  for(let stageTick=0;stageTick<=9000;stageTick++){
   const state={stage,stageTick,phase:stageTick<260?'search':stageTick<320?'found':stageTick<420?'transfer':stageTick<9000?'orbs':'judgement'};
   for(let transportDuplicate=0;transportDuplicate<4;transportDuplicate++)frames=recordFrame(frames,state);
  }
 }
 assert.ok(frames.length<4500);assert.equal(frames[0].stage,1);
 const firstErrorWindow=frames.filter(f=>f.stage===1&&f.stageTick>=60&&f.stageTick<=460);
 assert.ok(firstErrorWindow.length>=80);assert.ok(firstErrorWindow.some(f=>f.stageTick===175));assert.ok(firstErrorWindow.some(f=>f.stageTick===260));
 assert.equal(frames.at(-1).stage,2);assert.equal(frames.at(-1).stageTick,9000);
});
test('checker: replay .5x advances exactly 100 simulation ticks over two wall seconds independent of frame spacing',()=>{
 for(const spacing of [1,5,10,37]){
  const frames=Array.from({length:Math.floor(400/spacing)+1},(_,i)=>({stageTick:i*spacing}));let cursor=0,last;
  for(let i=0;i<120;i++){last=playbackStep(frames,cursor,1/60,.5);cursor=last.cursorTicks;}
  assert.ok(Math.abs(cursor-100)<1e-8);assert.ok(frames[last.index].stageTick<=100+1e-8);assert.ok(100-frames[last.index].stageTick<spacing+1e-8);
 }
});
test('checker: replay seek, backward wall time, end and empty frame windows stay bounded',()=>{
 const frames=[{stageTick:100},{stageTick:105},{stageTick:200}];
 assert.equal(playbackStep(frames,50,-1).cursorTicks,100);assert.equal(playbackStep(frames,175,.1).cursorTicks,180);assert.equal(playbackStep(frames,199,1).ended,true);assert.equal(playbackStep([],100,1).ended,true);
});
