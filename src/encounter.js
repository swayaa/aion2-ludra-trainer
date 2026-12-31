// Centiseconds. All distances and timings are original practice assumptions.
export const drill=Object.freeze({period:720,impact:560,turns:3,stormRadius:1.26,
 stormHit:.4,stormDamage:18,ringStart:195,ringRepeat:145,ringSpeed:2.4});
export const drillEnd=drill.period*drill.turns;
export function beginWave(g,index){
 const angle=((g.seed%8)+index*(1+((g.seed>>>4)%5)))*Math.PI/4;
 const dx=Math.cos(angle),dy=Math.sin(angle);
 const boss={x:3,y:3,dx,dy};
 const radius=2.15+((g.seed>>>(index*3+6))%5)*.11;
 const impact=drill.impact+(index===2?70:0)+((g.seed>>>(index*4+10))%7-3)*10;
 g.encounter={boss,index,age:0,impact,reverse:Boolean(g.seed&256)};
 const front=(g.seed&1)?1:0;
 const red=index===2?1:2;
 g.orbs=Array.from({length:red+4},(_,actor)=>{
  const isRed=actor<red;
  const side=index===2||actor===front?1:-1;
  const a=angle+Math.PI/4+(actor-red)*Math.PI/2;
  return {actor,color:isRed?'red':'blue',role:isRed?(side===1?'Kopf':'Schwanz'):'Flanke',
   x:3+(isRed?side*dx*radius:Math.cos(a)*2.92),
   y:3+(isRed?side*dy*radius:Math.sin(a)*2.92),collected:false,missed:false};
 });
 g.hazards=[];
}
export function weather({age,index,reverse}){
 const hazards=[];
 if(index===1)for(const side of [-1,1]){
  const angle=age*.012*(reverse?-1:1);
  hazards.push({type:'storm',id:side,x:3+side*Math.cos(angle)*drill.stormRadius,y:3+side*Math.sin(angle)*drill.stormRadius});
 }
 if(index===2)for(let i=0;i<2;i++){
  const radius=(age-drill.ringStart-i*drill.ringRepeat)*.01*drill.ringSpeed;
  if(radius>=0&&radius<=5.2)hazards.push({type:'ring',id:i,radius});
 }
 return hazards;
}
