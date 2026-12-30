import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedClock} from '../src/time.js';
test('fixed steps retain the same 100 ticks at 1x, .5x, .25x',()=>{
 for(const speed of [1,.5,.25]){const c=new FixedClock();let steps=0;for(let i=0;i<100/speed;i++)steps+=c.update(.01,speed);assert.equal(steps,100);}
});
test('pause consumes no simulation time or queued catchup',()=>{const c=new FixedClock();assert.equal(c.update(.1,1,true),0);assert.equal(c.update(.01),1);});
