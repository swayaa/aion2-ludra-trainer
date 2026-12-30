/** Estimate radial closing speed from two authoritative frames. No effect on collision timing. */
export function ringWarning(g,previous,id){
 const actor=g.actors[id],distance=a=>Math.hypot(a.x-3,a.y-3);
 const radius=distance(actor),dt=(g.stageTick-previous?.stageTick)*.01;
 const inward=previous?.stage===g.stage&&dt>0&&dt<=.2?
  Math.max(0,(distance(previous.actors[id])-radius)/dt):0;
 return g.hazards.some(h=>{
  if(h.type!=='ring'||actor.hitRings.includes(h.index))return false;
  const gap=radius-h.radius-g.profile.ringWidth;
  return gap>=-2*g.profile.ringWidth&&gap<=(g.profile.ringSpeed+inward)*.31;
 });
}
