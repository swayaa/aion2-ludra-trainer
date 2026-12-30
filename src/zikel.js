// Centiseconds. Independent training geometry, not live encounter data.
export const walls = Object.freeze({
 cast:470, period:400, warning:55, strike:100, burst:265, sweep:325,
 crossing:145, laneHalf:.49, laserHalf:.32, orbWindow:340, laserDamage:30
});
export const orbAt=walls.cast+3*walls.period+walls.sweep;
export const wallEnd=orbAt+walls.orbWindow;
export function wallAt(t,seed){
 const index=Math.max(0,Math.min(3,Math.floor((t-walls.cast)/walls.period)));
 const age=t-walls.cast-index*walls.period;
 const direction='SWON'[index],vertical=index===0||index===3;
 const phase=age<0?'cast':age<walls.warning?'orange':age<walls.strike?'memory':
  age<walls.burst?'violet':age<walls.sweep?'gap':index===3?'orb':'sweep';
 const until={cast:0,orange:walls.warning,memory:walls.strike,violet:walls.burst,
  gap:walls.sweep,sweep:walls.period,orb:walls.sweep+walls.orbWindow}[phase]-age;
 // The opening lane is always one step from the central waiting point.
 const lane=((seed>>>index)&1)?4:2;
 const start={cast:-walls.cast,orange:0,memory:walls.warning,violet:walls.strike,
  gap:walls.burst,sweep:walls.sweep,orb:walls.sweep}[phase];
 return {index,vertical,direction,age,phase,until,lane,duration:until+age-start};
}
export function movingRows(t){
 const rows=[];
 for(let i=0;i<4;i++){
  const elapsed=t-walls.cast-i*walls.period-walls.sweep;
  if(elapsed<0||elapsed>walls.crossing)continue;
  const u=elapsed/walls.crossing*7.5-.75;
  rows.push({index:i,vertical:i===0||i===3,at:i===0||i===2?6-u:u});
 }
 return rows;
}
export function wallGoal(g,a){
 const {phase,vertical,lane}=g.wall;
 const orb=g.orbs[a.id];
 if(phase==='orb'&&!orb.collected)return {...orb,kind:'orb'};
 const cross=phase==='violet'?lane:3;
 const along=3+(a.id%5-2)*.13;
 return {kind:phase, x:vertical?cross:along,y:vertical?along:cross};
}
