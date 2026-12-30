import test from 'node:test';
import assert from 'node:assert/strict';
import {routesFor, createGame, advance, tileAt, normalProfile, hardProfile, validateProfile, positionOf, TICK} from '../src/model.js';

test('all route variants: ten positions, <=4 drops, exactly 36 distinct cells, every reveal 1–4',()=>{
  for(let stage=1;stage<=2;stage++) for(let seed=1;seed<=36;seed++){
    const routes=routesFor(stage,seed);
    assert.equal(routes.length,10);
    assert.ok(routes.every(r=>r.length<=4&&r.length>=1));
    const cells=routes.flat();assert.equal(cells.length,36);assert.equal(new Set(cells).size,36);
    for(let cell=0;cell<36;cell++) assert.ok(routes.some(r=>r.indexOf(cell)>=0&&r.indexOf(cell)<4));
  }
});
test('exact interval 3.76 seconds and protection .31 seconds are profile values',()=>{
  assert.equal(normalProfile.interval,3.76);assert.equal(normalProfile.protect,0.31);
  assert.equal(Math.round(normalProfile.interval/TICK),376);assert.equal(Math.round(normalProfile.protect/TICK),31);
});
test('model is deterministic and does not mutate prior state',()=>{
 const a=createGame({seed:42});const copy=structuredClone(a);
 assert.deepEqual(advance(a),advance(a));assert.deepEqual(a,copy);
});
test('hard profile unavailable; invalid timings rejected',()=>{
 assert.equal(hardProfile.available,false);assert.equal(hardProfile.values,null);
 assert.throws(()=>validateProfile({...normalProfile,interval:0}));
 assert.throws(()=>validateProfile({...normalProfile,protect:-1}));
});
function search(){let g=createGame({seed:91});g.phase='search';g.phaseTick=0;g.stageTick=0;g.actors[0].x=0.5;g.actors[0].y=0.5;for(const a of g.actors.slice(1)){a.bot=false;a.connected=true;a.x=-.5;a.y=-.5;}return g;}
test('marker locks position; later movement cannot move impact',()=>{
 let g=search();g.profile={...g.profile,lock:0.02,impact:0.05};
 g=advance(g);g=advance(g);const locked={...g.markers[0]};
 g.actors[0].x=5.5;g.actors[0].y=5.5;
 for(let i=0;i<3;i++)g=advance(g);
 assert.equal(g.cells[tileAt(locked.x,locked.y)].revealed,true);
 assert.equal(g.cells[35].revealed,false);
});
test('real marker lock intervals occur every 376 fixed ticks',()=>{
 let g=search();g.safe=35;let stamps=[];
 for(let i=0;i<1400;i++){g=advance(g);stamps=g.events.filter(e=>e.kind==='lock'&&e.actor===0).map(e=>e.tick);}
 assert.ok(stamps.length>=3);assert.equal(stamps[1]-stamps[0],376);assert.equal(stamps[2]-stamps[1],376);
});
test('shield is earned after 31 continuous ticks and resets after leaving',()=>{
 let g=search();g.found=true;g.safe=0;g.cells[0].revealed=true;
 for(let i=0;i<30;i++)g=advance(g);
 assert.equal(g.actors[0].protected,false);
 g=advance(g);assert.equal(g.actors[0].protected,true);
 g.actors[0].x=1.5;g=advance(g);assert.equal(g.actors[0].protected,false);assert.equal(g.actors[0].safeTicks,0);
});
test('safe field is always on board and point conversion is reversible',()=>{
 for(let seed=1;seed<100;seed++){const g=createGame({seed});assert.ok(g.safe>=0&&g.safe<36);}
 for(let cell=0;cell<36;cell++){const p=positionOf(cell);assert.equal(tileAt(p.x,p.y),cell);}
 assert.equal(tileAt(-.1,0),null);assert.equal(tileAt(6,0),null);
});
