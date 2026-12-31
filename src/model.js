import {drill,drillEnd,beginWave,weather} from './encounter.js';
import {wallGoal,wallAt,movingRows,walls,wallEnd,orbAt} from './zikel.js';
/** Pure, deterministic simulation. Time is represented by integer 10 ms ticks. */
export const TICK = 0.01;
export const normalProfile = Object.freeze({
 id:'normal-1', version:1, estimated:true, interval:3.76, protect:0.31,
 countdown:3, lock:1.75, impact:2.60, stageDuration:24, judgement:1,
 intermission:3, speed:3.2, markerRadius:0.38, health:100,
 dangerPeriod:0.5, dangerDamage:5, impactDamage:20,
 jumpDuration:0.9, jumpCooldown:1.05, dodgeDuration:0.45, dodgeCooldown:1.4,
 dodgeSpeed:5.5, orbSpawnI:4, orbSpawnII:1.5, orbDeadline:21.5,
 orbRadius:0.58, orbDamage:20, beamTimes:[8.5,17], beamWarning:1.5,
 beamDuration:0.55, beamWidth:0.32, beamDamage:25,
 ringTimes:[7,7.95,13,13.95], ringSpeed:1.8, ringWidth:0.12, ringDamage:20
});
export const hardProfile=Object.freeze({id:'hard-1',version:1,available:false,values:null,note:'TODO: Hardmode anhand passender Primärbelege definieren.'});
export const ticks = value => Math.round(value/TICK);
export const positionOf = cell => ({x:cell%6+0.5,y:Math.floor(cell/6)+0.5});
export const tileAt = (x,y) => x>=0&&x<6&&y>=0&&y<6?Math.floor(y)*6+Math.floor(x):null;
export const labelOf = cell => cell==null?'Rand':String.fromCharCode(65+cell%6)+(1+Math.floor(cell/6));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const random = seed => {let x=seed>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)||1;};

export function validateProfile(p){
 for(const [key,value] of Object.entries(normalProfile)){
  if(typeof value==='number'&&(!Number.isFinite(p[key])||p[key]<=0))throw Error('Ungültiger Profilwert: '+key);
 }
 if(p.lock>=p.impact||p.impact>=p.interval)throw Error('Lock < Einschlag < Ablageintervall erforderlich.');
 if(p.interval<1||p.interval>10||p.protect>3||p.speed>8||p.health>1000)throw Error('Profil außerhalb des Trainingsbereichs.');
 if(p.stageDuration<4*p.interval+2||p.stageDuration>90||p.orbDeadline>=p.stageDuration||p.orbDeadline<=Math.max(p.orbSpawnI,p.orbSpawnII)+2)throw Error('Zu wenig Zeit für Suche oder Orbs.');
 for(const key of ['beamTimes','ringTimes'])if(!Array.isArray(p[key])||p[key].some(t=>!Number.isFinite(t)||t<0||t>p.stageDuration))throw Error('Ungültige Gefahrenzeiten.');
 return structuredClone(p);
}

/** An original serpentine partition; rotations change assignments, never coverage. */
export function routesFor(stage,seed=1){
 const snake=Array.from({length:36},(_,i)=>{const y=Math.floor(i/6),x=y%2?5-i%6:i%6;return y*6+x;});
 const turn=(seed+stage)%4;
 const rotated=snake.map(cell=>{let{x,y}=positionOf(cell);for(let n=0;n<turn;n++)[x,y]=[6-y,x];return tileAt(x,y);});
 const routes=[];let offset=0;
 for(let i=0;i<10;i++){let route=rotated.slice(offset,offset+(i<6?4:3));offset+=route.length;if(stage===2)route=route.toReversed();routes.push(route);}
 return routes;
}

function prepare(g){
 delete g.wall;g.stageTick=0;g.phaseTick=0;g.phase='countdown';g.cells=Array.from({length:36},()=>({revealed:false,at:null}));
 g.routes=routesFor(g.stage,g.seed);g.safe=random(g.seed+g.stage*7919)%36;g.found=false;g.foundAt=null;g.markers=[];g.round=0;g.hazards=[];
 g.orbs=[{actor:0,x:-.35,y:1.5},{actor:1,x:6.35,y:4.5},...(g.stage===2?[{actor:2,x:1.5,y:-.35},{actor:3,x:4.5,y:6.35}]:[])].map(o=>({...o,collected:false,missed:false}));
 for(const a of g.actors){Object.assign(a,positionOf(g.routes[a.id][0]),{nav:null,navKey:null,hp:g.profile.health,safeTicks:0,protected:false,jumpUntil:0,dodgeUntil:0,jumpReady:0,dodgeReady:0,target:null,visitedRound:-1,hitRings:[],hitBeams:[],stageErrors:[],damageTicks:0});}
 if(g.stage===4){
  g.safe=null;beginWave(g,0);
  for(const a of g.actors){
   const angle=(a.id*2*Math.PI/10);
   Object.assign(a,{x:3+1.65*Math.cos(angle),y:3+1.65*Math.sin(angle),blocking:false,catches:0});
  }
 }
 if(g.stage===3){
  g.safe=null;g.wall=wallAt(0,g.seed);
  g.orbs=g.actors.map(a=>({actor:a.id,x:3,y:a.id%2?1:5,collected:false,missed:false}));
  for(const a of g.actors)Object.assign(a,{x:3,y:3+(a.id%5-2)*.13});
 }

}
export function createGame({seed=Date.now()>>>0,humanCount=1,selection='both',mode='guided',profile=normalProfile}={}){
 const g={seed:seed>>>0,profile:validateProfile(profile),tick:0,stage:selection==='orbs'?4:selection==='zikel'?3:selection==='II'?2:1,selection,mode,phase:'countdown',paused:false,phaseTick:0,stageTick:0,finished:false,results:[],events:[],actors:Array.from({length:10},(_,id)=>({id,bot:id>=humanCount,connected:id<humanCount,name:id<humanCount?'Du':'Echo '+(id+1),errors:[]}))};
 prepare(g);return g;
}
function event(g,kind,actor,details={}){g.events.push({kind,actor,tick:g.tick,time:Number((g.stageTick*TICK).toFixed(2)),stage:g.stage,...details});}
function error(g,a,code,message,key=code){
 if(a.stageErrors.includes(key))return;
 a.stageErrors.push(key);const e={code,message,key,stage:g.stage,tick:g.tick,time:Number((g.stageTick*TICK).toFixed(2))};a.errors.push(e);event(g,'error',a.id,e);
}
function hurt(g,a,damage,code,message,key){if(a.dodgeUntil>g.stageTick)return;a.hp=Math.max(0,a.hp-damage);error(g,a,code,message,key);}
export function orbFor(g,id){return g.orbs.find(o=>o.actor===id&&!o.collected&&!o.missed);}
export function currentGoal(g,a){
 if(g.encounter)return g.orbs[a.id]||{x:a.x,y:a.y};
 if(g.wall)return wallGoal(g,a);
 const orb=orbFor(g,a.id),p=g.profile;
 if(orb&&g.stageTick>=ticks(g.stage===1?p.orbSpawnI:p.orbSpawnII)&&(g.found||g.stageTick>ticks(p.orbDeadline-5)))return{x:orb.x,y:orb.y,kind:'orb'};
 if(g.found)return{...positionOf(g.safe),kind:'safe'};
 const inRound=g.stageTick%ticks(p.interval),next=g.round+(inRound>=ticks(p.lock)?1:0),cell=g.routes[a.id][next];
 if(cell!=null)return{...positionOf(cell),kind:'route',cell};
 return{x:-.35,y:3,kind:'wait'};
}
function steer(g,a,input){
 const p=g.profile,t=g.stageTick;
 if(input.jump&&t>=a.jumpReady){a.jumpUntil=t+ticks(p.jumpDuration);a.jumpReady=t+ticks(p.jumpCooldown);event(g,'jump',a.id);}
 if(input.dodge&&t>=a.dodgeReady){a.dodgeUntil=t+ticks(p.dodgeDuration);a.dodgeReady=t+ticks(p.dodgeCooldown);event(g,'dodge',a.id);}
 let dx=Number(input.x)||0,dy=Number(input.y)||0;
 if(input.target&&Number.isFinite(input.target.x)&&Number.isFinite(input.target.y)&&!dx&&!dy){const target=g.wall||g.encounter?input.target:waypoint(g,a,input.target);dx=clamp(target.x,-.55,6.55)-a.x;dy=clamp(target.y,-.55,6.55)-a.y;}
 const norm=Math.hypot(dx,dy),step=(a.dodgeUntil>t?p.dodgeSpeed:p.speed)*TICK;
 if(norm){a.x=clamp(a.x+dx/norm*Math.min(step,norm),-.55,6.55);a.y=clamp(a.y+dy/norm*Math.min(step,norm),-.55,6.55);}
}
/** Tap movement and echoes take known safe detours; stick/keyboard remain direct. */
function waypoint(g,a,target){
 const index=p=>(clamp(Math.floor(p.y),-1,6)+1)*8+clamp(Math.floor(p.x),-1,6)+1;
 const point=i=>({x:i%8-.5,y:Math.floor(i/8)-.5});
 const from=index(a),to=index(target),key=to+':'+g.cells.map(c=>c.revealed?1:0).join('');
 if(a.navKey!==key||!a.nav?.length){
  const costs=Array(64).fill(Infinity),parents=Array(64).fill(-1),open=new Set([from]);costs[from]=0;
  while(open.size){let cur=-1;for(const n of open)if(cur<0||costs[n]<costs[cur])cur=n;open.delete(cur);if(cur===to)break;
   const x=cur%8,y=Math.floor(cur/8);
   for(const [nx,ny]of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){if(nx<0||nx>7||ny<0||ny>7)continue;const n=ny*8+nx,cell=tileAt(nx-.5,ny-.5),danger=cell!=null&&g.cells[cell].revealed&&cell!==g.safe,cost=costs[cur]+(danger?35:1);if(cost<costs[n]){costs[n]=cost;parents[n]=cur;open.add(n);}}
  }
  const route=[];for(let n=to;n!==from&&n>=0;n=parents[n])route.unshift(point(n));a.nav=route;a.navKey=key;
 }
 while(a.nav.length&&distance(a,a.nav[0])<.06)a.nav.shift();
 return a.nav[0]||target;
}
function botInput(g,a){
 const goal=currentGoal(g,a),p=g.profile;
 // Different reaction delays and sub-tile offsets; no teleports or privileged route reveals.
 const offset=((random(g.seed+a.id*97)%19)-9)*.009;
 const input={target:{x:goal.x+offset,y:goal.y-offset}};
 const time=g.stageTick*TICK;
 input.jump=goal.kind==='orb'&&distance(a,goal)<p.orbRadius;
 if(g.wall)return input;
 if(g.stage===2)for(const at of p.ringTimes){const r=(time-at)*p.ringSpeed,dist=distance(a,{x:3,y:3});if(r>=-.4&&Math.abs(dist-r)<.5)input.jump=true;}
 if(g.stage===1)for(let i=0;i<p.beamTimes.length;i++)if(time>p.beamTimes[i]-.2&&time<p.beamTimes[i]+p.beamDuration)input.dodge=true;
 return input;
}
function stageResult(g){
 const p=g.profile;
 for(const a of g.actors){
  const missing=g.orbs.some(o=>o.actor===a.id&&!o.collected);
  if(missing)error(g,a,'orb','Orbe verpasst: zum Kreis gehen und rechtzeitig springen.');
  if(!g.wall&&!a.protected)error(g,a,'late_shield',`Schutz zu spät: mindestens ${p.protect.toFixed(2)} s ohne Unterbrechung im sicheren Feld bleiben.`);
 }
 g.results.push({stage:g.stage,safe:g.safe,actors:g.actors.map(a=>({id:a.id,hp:a.hp,errors:a.errors.filter(e=>e.stage===g.stage),protected:a.protected})),found:g.found});
 event(g,'judgement',null,{safe:g.safe});g.phase='judgement';g.phaseTick=0;
}

/** No wall-clock, IO, DOM, or randomness outside the seeded state. */
export function advance(previous,inputs={}){
 if(previous.paused||previous.finished||previous.phase==='aborted')return previous;
 const g=structuredClone(previous),p=g.profile;g.tick++;g.phaseTick++;
 if(g.phase==='countdown'){if(g.phaseTick>=ticks(p.countdown)){g.phase=g.encounter?'orbs':g.wall?'walls':'search';g.phaseTick=0;event(g,g.phase,null);}return g;}
 if(g.phase==='judgement'){
  if(g.phaseTick>=ticks(p.judgement)){
   if((g.stage===1&&g.selection==='both')||(g.stage!==2&&g.selection==='progression')){g.phase='intermission';g.phaseTick=0;}
   else{g.finished=true;g.phase='result';event(g,'result',null);}
  }return g;
 }
 if(g.phase==='intermission'){if(g.phaseTick>=ticks(p.intermission)){g.stage=g.stage===1&&g.selection==='progression'?3:2;prepare(g);}return g;}
 g.stageTick++;const t=g.stageTick,time=t*TICK;
 if(g.encounter)return advanceEncounter(g,inputs);
 if(g.wall)return advanceWall(g,inputs);
 g.round=Math.min(3,Math.floor(t/ticks(p.interval)));
 for(const a of g.actors){
  const input=a.bot||!a.connected?botInput(g,a):(inputs[a.id]||{});steer(g,a,input);
  const tile=tileAt(a.x,a.y),expected=g.routes[a.id][g.round];
  if(tile===expected)a.visitedRound=g.round;
  a.safeTicks=g.found&&tile===g.safe?a.safeTicks+1:0;
  a.protected=a.safeTicks>=ticks(p.protect);
 }
 const roundTick=t%ticks(p.interval);
 if(!g.found&&t<ticks(p.interval)*4&&roundTick===ticks(p.lock)){
  for(const a of g.actors){
   const expected=g.routes[a.id][g.round];if(expected==null)continue;
   const tile=tileAt(a.x,a.y);g.markers.push({actor:a.id,x:a.x,y:a.y,round:g.round,hitTick:t+ticks(p.impact-p.lock),done:false});
   event(g,'lock',a.id,{x:a.x,y:a.y,round:g.round});
   if(tile!==expected){const early=a.visitedRound===g.round;error(g,a,early?'early_move':'wrong_field',early?'Zu früh gewechselt: bis zur Sperre auf deinem Suchfeld bleiben.':`Falsches Feld: für Ablage ${g.round+1} war ${labelOf(expected)} vorgesehen.`,'route-'+g.round);}
  }
 }
 // Resolve every simultaneous impact before evaluating the found state.
 for(const marker of g.markers){if(marker.done||t<marker.hitTick)continue;marker.done=true;
  const cell=tileAt(marker.x,marker.y);if(cell!=null){g.cells[cell]={revealed:true,at:t};if(cell===g.safe&&!g.found){g.found=true;g.foundAt=t;g.phase='found';g.phaseTick=0;event(g,'found',marker.actor,{cell});}}
  for(const a of g.actors)if(distance(a,marker)<p.markerRadius&&!a.protected)hurt(g,a,p.impactDamage,'late_move','Zu spät gewechselt: nach der Sperre vor dem Einschlag aus dem Marker gehen.','impact-'+marker.round);
 }
 for(const a of g.actors){const cell=tileAt(a.x,a.y);
  if(cell!=null&&g.cells[cell].revealed&&cell!==g.safe){a.damageTicks++;if(a.damageTicks>=ticks(p.dangerPeriod)){a.damageTicks=0;hurt(g,a,p.dangerDamage,'danger','Gefährliches Feld: den markierten Boden verlassen.','danger-'+Math.floor(time/4));}}else a.damageTicks=0;
 }
 const spawn=ticks(g.stage===1?p.orbSpawnI:p.orbSpawnII);
 if(t>=spawn)for(const o of g.orbs){if(o.collected||o.missed)continue;const a=g.actors[o.actor];
  if(distance(a,o)<=p.orbRadius&&a.jumpUntil>t){o.collected=true;event(g,'orb',a.id);}
  else if(t>=ticks(p.orbDeadline)){o.missed=true;hurt(g,a,p.orbDamage,'orb','Orbe verpasst: vor Ablauf zum Kreis gehen und springen.');}
 }
 g.hazards=[];
 if(g.stage===1)for(const [i,at]of p.beamTimes.entries()){
  if(time>=at-p.beamWarning&&time<=at+p.beamDuration){const active=time>=at;g.hazards.push({type:'beam',index:i,active,progress:(time-at+p.beamWarning)/(p.beamWarning+p.beamDuration)});
   if(active)for(const a of g.actors)if(!a.protected&&!a.hitBeams.includes(i)&&Math.abs(i%2?a.x+a.y-6:a.x-a.y)<p.beamWidth){a.hitBeams.push(i);hurt(g,a,p.beamDamage,'beam','Impuls getroffen: Linie verlassen oder im richtigen Moment ausweichen.','beam-'+i);}
  }
 }
 if(g.stage===2)for(const [i,at]of p.ringTimes.entries()){
  const r=(time-at)*p.ringSpeed;if(r>=-.6&&r<=5){g.hazards.push({type:'ring',index:i,radius:Math.max(0,r),active:r>=0});
   if(r>=0)for(const a of g.actors)if(!a.protected&&!a.hitRings.includes(i)&&Math.abs(distance(a,{x:3,y:3})-r)<=p.ringWidth){a.hitRings.push(i);if(a.jumpUntil<=t)hurt(g,a,p.ringDamage,'ring','Ring getroffen: springen, wenn der Ring deine Position erreicht.','ring-'+i);}
  }
 }
 if(g.foundAt!=null){const since=t-g.foundAt;if(since>=160&&g.phase!=='orbs'){g.phase='orbs';g.phaseTick=0;}else if(since>=60&&since<160&&g.phase!=='transfer'){g.phase='transfer';g.phaseTick=0;}}
 if(t>=ticks(p.stageDuration))stageResult(g);
 g.markers=g.markers.filter(m=>!m.done||t-m.hitTick<70);
 return g;
}

export function publicState(g){
 // Never expose the unrevealed safe tile to clients.
 const state=structuredClone(g);if(!state.found&&!state.finished&&!['judgement','intermission'].includes(state.phase))state.safe=null;
 return state;
}

function advanceWall(g,inputs){
 const t=g.stageTick,w=g.wall=wallAt(t,g.seed);
 g.hazards=movingRows(t);
 if(t===orbAt){g.phase='orbs';g.phaseTick=0;}
 for(const a of g.actors){
  steer(g,a,a.bot||!a.connected?botInput(g,a):inputs[a.id]||{});
  const inside=Math.abs((w.vertical?a.x:a.y)-w.lane)<=walls.laneHalf;
  if(w.age===walls.strike&&inside){
   a.hp=0;error(g,a,'early_lane','Blitztreffer. Warte neben Orange, bis die Bahn violett wird.','strike-'+w.index);
  }
  if(w.age===walls.burst&&!inside){
   a.hp=0;error(g,a,'outside','Außerhalb der Bahn. Bleib bis zum Ende des violetten Pulses darin.','burst-'+w.index);
  }
  for(const row of g.hazards){
   const along=row.vertical?a.y:a.x,cross=row.vertical?a.x:a.y;
   if(Math.abs(along-row.at)>.18||Math.abs(cross-2*Math.round(cross/2))>walls.laserHalf||a.hitBeams.includes(row.index))continue;
   a.hitBeams.push(row.index);a.hp=Math.max(0,a.hp-walls.laserDamage);
   error(g,a,'laser','Laser getroffen. Richte dich in einer Lücke zwischen zwei Strahlen aus.','row-'+row.index);
  }
  const o=g.orbs[a.id];
  if(t>=orbAt&&!o.collected&&distance(a,o)<=g.profile.orbRadius&&a.jumpUntil>t){
   o.collected=true;event(g,'orb',a.id);
  }
 }
 if(t>=wallEnd)stageResult(g);
 return g;
}

function advanceEncounter(g,inputs){
 const t=g.stageTick,index=Math.floor((t-1)/drill.period);
 if(index!==g.encounter.index)beginWave(g,index);
 const w=g.encounter;
 w.age=t-index*drill.period;
 g.hazards=weather(w);
 for(const a of g.actors){
  const o=g.orbs[a.id],auto=a.bot||!a.connected;
  const radius=distance(a,w.boss);
  const input=auto?{
   target:o,block:o?.color==='red',
   jump:(o?.color==='blue'&&w.impact-w.age===22)||g.hazards.some(h=>h.type==='ring'&&radius-h.radius>0&&radius-h.radius<.63)
  }:inputs[a.id]||{};
  const {x,y}=a;
  steer(g,a,input);
  const edge=distance(a,w.boss);
  if(edge>3.74){
   a.x=3+(a.x-3)*3.74/edge;
   a.y=3+(a.y-3)*3.74/edge;
  }
  if(distance(a,{x,y})>.001)a.facing=Math.atan2(a.y-y,a.x-x);
  a.walking=distance(a,{x,y})>.001;
  a.blocking=!!input.block&&a.jumpUntil<=t&&a.dodgeUntil<=t;
  for(const h of g.hazards){
   if(h.type==='ring'&&Math.abs(distance(a,w.boss)-h.radius)<=g.profile.ringWidth&&!a.hitRings.includes(h.id)){
    a.hitRings.push(h.id);
    if(a.jumpUntil<=t)hurt(g,a,g.profile.ringDamage,'ring','Schockwelle getroffen. Über den Ring springen, dann wieder blocken.','wave-'+h.id);
   }
   if(h.type==='storm'&&distance(a,h)<drill.stormHit&&!a.hitBeams.includes(h.id)&&a.dodgeUntil<=t){
    a.hitBeams.push(h.id);hurt(g,a,drill.stormDamage,'storm','Wirbel getroffen. Außen vorbeilaufen oder ausweichen.','wind-'+h.id);
   }
  }
  if(!o||w.age!==w.impact)continue;
  const inside=distance(a,o)<=g.profile.orbRadius;
  o.collected=inside&&(o.color==='red'?a.blocking:a.jumpUntil>t);
  o.missed=!o.collected;
  if(o.collected){a.catches++;event(g,'orb',a.id);continue;}
  a.hp=Math.max(0,a.hp-g.profile.orbDamage);
  const red=o.color==='red';
  error(g,a,!inside?'orb':red?'block':'blue',!inside?'Orb verpasst. Beim Aufprall im eigenen Zielkreis stehen.':red?'Block fehlt. Am Boden bleiben und den Block bis zum Aufprall halten.':'Blau verpasst. Beim Aufprall im Zielkreis in der Luft sein.','orb-'+index);
 }
 if(t>=drillEnd){
  g.results.push({stage:4,actors:g.actors.map(({id,hp,errors,catches})=>({id,hp,errors,catches}))});
  g.phase='judgement';g.phaseTick=0;event(g,'judgement',null);
 }
 return g;
}
