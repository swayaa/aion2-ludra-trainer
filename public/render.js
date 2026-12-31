import {drawTemple,screen,ground} from './temple.js';
import {paintWall,orbAt} from './walls.js';
import {labelOf,positionOf,tileAt,TICK} from '/core/model.js';
const colors={bg:'#0c1125',tile:'#1d2542',line:'#45527b',mint:'#67ffea',amber:'#ffbf62',red:'#f0a797',ink:'#f0f3e7'};
export function canvasPoint(canvas,world){const r=canvas.getBoundingClientRect();if(canvas.dataset.view==='temple'){const [x,y]=screen(world.x,world.y);return{x:r.left+x*r.width,y:r.top+y*r.height};}return{x:r.left+(world.x+.75)/7.5*r.width,y:r.top+(world.y+.75)/7.5*r.height};}
export function worldPoint(canvas,event){const r=canvas.getBoundingClientRect();if(canvas.dataset.view==='temple')return ground((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);
 return{x:(event.clientX-r.left)/r.width*7.5-.75,y:(event.clientY-r.top)/r.height*7.5-.75};}
export function draw(canvas,g,{me=0,hints=true,target=null,positions=null}={}){
 const width=Math.max(1,canvas.clientWidth),dpr=Math.min(devicePixelRatio||1,2),size=Math.round(width*dpr);
 if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size;}
 const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,width);c.fillStyle=colors.bg;c.fillRect(0,0,width,width);
 if(g?.encounter){
  if(canvas.dataset.view!=='temple'){canvas.dataset.view='temple';canvas.setAttribute('aria-label','3D-Arena · Zielkreis auf dem Boden antippen');}
  drawTemple(c,g,me,width,positions,hints,target);return;
 }
 if(canvas.dataset.view)delete canvas.dataset.view;
 const unit=width/7.5,xy=v=>(v+.75)*unit;
 const circle=(x,y,r,fill,stroke,line=1)=>{c.beginPath();c.arc(xy(x),xy(y),r*unit,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke();}};
 c.textAlign='center';c.textBaseline='middle';
 const glow=c.createRadialGradient(width/2,width/2,0,width/2,width/2,width*.7);
 glow.addColorStop(0,'#343467');glow.addColorStop(1,'#080e20');c.fillStyle=glow;c.fillRect(0,0,width,width);
 if(g?.wall)paintWall(c,g,me,unit,xy,hints);
 else {
 const cells=g?.cells||Array.from({length:36},()=>({revealed:false}));
 for(let cell=0;cell<36;cell++){
  const{x,y}=positionOf(cell),safe=g?.found&&cell===g.safe;
  c.fillStyle=safe?'#28594e':cells[cell].revealed?'#503b3c':colors.tile;
  c.beginPath();c.roundRect(xy(x-.48),xy(y-.48),unit*.96,unit*.96,unit*.09);c.fill();
  c.strokeStyle=safe?colors.mint:cells[cell].revealed?'#936358':colors.line;c.lineWidth=safe?2:1;c.stroke();
  if(cells[cell].revealed&&!safe){c.strokeStyle='#a6746560';c.lineWidth=1;for(let i=0;i<3;i++){c.beginPath();c.moveTo(xy(x-.34+i*.2),xy(y-.36));c.lineTo(xy(x-.14+i*.2),xy(y+.36));c.stroke();}}
  if(safe){c.strokeStyle=colors.mint;c.lineWidth=2;c.beginPath();c.moveTo(xy(x),xy(y-.34));c.lineTo(xy(x+.34),xy(y));c.lineTo(xy(x),xy(y+.34));c.lineTo(xy(x-.34),xy(y));c.closePath();c.stroke();}
 }
 c.fillStyle='#98afb2';c.font=`${Math.max(9,unit*.21)}px system-ui`;
 for(let i=0;i<6;i++){c.fillText(String.fromCharCode(65+i),xy(i+.5),xy(-.42));c.fillText(String(i+1),xy(-.46),xy(i+.5));}
 if(!g){circle(2.5,2.5,.15,colors.mint);return;}
 if(hints&&!g.found){
  const route=g.routes[me]||[];c.strokeStyle='#67ffea7a';c.lineWidth=2;c.setLineDash([4,5]);c.beginPath();route.forEach((cell,i)=>{const p=positionOf(cell);if(i)c.lineTo(xy(p.x),xy(p.y));else c.moveTo(xy(p.x),xy(p.y));});c.stroke();c.setLineDash([]);
  route.forEach((cell,i)=>{const p=positionOf(cell);c.fillStyle='#67ffeab0';c.font=`${unit*.21}px system-ui`;c.fillText(String(i+1),xy(p.x+.3),xy(p.y-.3));});
 }
 for(const h of g.hazards||[]){
  if(h.type==='beam'){c.save();c.lineWidth=unit*g.profile.beamWidth*2;c.strokeStyle=h.active?'#f0a797ab':'#ffbf6236';if(!h.active)c.setLineDash([9,7]);c.beginPath();c.moveTo(xy(0),xy(h.index%2?6:0));c.lineTo(xy(6),xy(h.index%2?0:6));c.stroke();c.restore();}
  else{circle(3,3,h.radius,null,h.active?'#ffbf62d0':'#ffbf6250',h.active?3:2);if(!h.active){c.fillStyle=colors.amber;c.font=`${unit*.23}px system-ui`;c.fillText('↑',xy(3),xy(3));}}
 }
 if(hints&&!g.found){
  const next=g.round+Number(g.stageTick%Math.round(g.profile.interval/TICK)>=Math.round(g.profile.lock/TICK));
  const cell=g.routes[me][next];
  if(cell!=null){const p=positionOf(cell);c.strokeStyle=colors.mint;c.lineWidth=2;c.strokeRect(xy(p.x-.45),xy(p.y-.45),.9*unit,.9*unit);}
 }
 const phaseActive=!['countdown','intermission','result','aborted','judgement'].includes(g.phase);
 const roundTick=g.stageTick%Math.round(g.profile.interval/TICK);
 if(phaseActive&&!g.found&&roundTick<Math.round(g.profile.lock/TICK))for(const a of g.actors){if(g.routes[a.id][g.round]!=null)circle(a.x,a.y,g.profile.markerRadius,a.id===me?'#67ffea12':null,a.id===me?'#67ffeab0':'#6c8c9144',1.5);}
 for(const mark of g.markers){
  const locked=!mark.done;circle(mark.x,mark.y,g.profile.markerRadius,locked?'#ffbf6217':'#f0a79740',locked?colors.amber:colors.red,locked?2:1);
  if(locked){c.fillStyle=colors.amber;c.font=`bold ${unit*.24}px system-ui`;c.fillText('⊠',xy(mark.x),xy(mark.y-.48));}
 }
 }
 const spawned=g.wall?g.stageTick>=orbAt:g.stageTick*TICK>=(g.stage===1?g.profile.orbSpawnI:g.profile.orbSpawnII);
 for(const orb of g.orbs){if(!spawned||orb.collected||orb.missed)continue;const mine=orb.actor===me;if(g.wall&&!mine)continue;circle(orb.x,orb.y,.25,'#263b3d',mine?colors.amber:'#6c8185',mine?2:1);c.fillStyle=mine?colors.amber:'#a3b6b8';c.font=`bold ${unit*.24}px system-ui`;c.fillText('↑',xy(orb.x),xy(orb.y));}
 if(target){c.strokeStyle=colors.mint;c.lineWidth=1.5;const gap=.12;for(const dx of [-1,1]){c.beginPath();c.moveTo(xy(target.x+dx*gap),xy(target.y));c.lineTo(xy(target.x+dx*.23),xy(target.y));c.stroke();}circle(target.x,target.y,.07,null,colors.mint);}
 for(const a of [...g.actors.filter(a=>a.id!==me),g.actors[me]]){
  const pos=positions?.[a.id]||a,jumping=a.jumpUntil>g.stageTick,dodging=a.dodgeUntil>g.stageTick,r=a.id===me?.15:.12;
  if(g.wall&&a.bot)c.globalAlpha=.35;
  if(a.id===me){c.shadowBlur=12;c.shadowColor=colors.mint;}
  circle(pos.x,pos.y+.08,r*1.1,'#0004');
  if(a.protected)circle(pos.x,pos.y,r+.11,null,'#67ffea80',2);
  if(a.bot)circle(pos.x,pos.y-(jumping?.16:0),r,'#7787ac','#bec5ed',1);
  else{
   // Winged cloak, central gem and bright body outline keep the hit centre visible.
   const tint=a.id===me?colors.mint:colors.amber;
   c.save();c.translate(xy(pos.x),xy(pos.y-(jumping?.16:0)));c.scale(unit,unit);
   for(const side of [-1,1]){
    c.save();c.scale(side,1);c.beginPath();c.moveTo(.04,-.05);
    c.lineTo(.29,-.15);c.lineTo(.21,.02);c.lineTo(.13,.04);c.lineTo(.19,.18);c.lineTo(.02,.11);
    c.fillStyle=tint;c.fill();c.restore();
   }
   c.restore();circle(pos.x,pos.y-(jumping?.16:0),r,'#132041',tint,2);
   circle(pos.x,pos.y-(jumping?.16:0),.074,colors.ink);
  }
  if(dodging)circle(pos.x,pos.y,r+.07,null,colors.mint,1);
  c.globalAlpha=1;c.shadowBlur=0;if(a.id===me||!a.bot){c.fillStyle=colors.ink;c.font=`bold ${unit*.19}px system-ui`;c.fillText(a.id===me?'DU':String(a.id+1),xy(pos.x),xy(pos.y-.33-(jumping?.16:0)));}
 }
 const own=g.actors[me],description=g.wall?`Zikel · Welle ${g.wall.index+1} · ${g.wall.phase}`:`Raster: Abschnitt ${g.stage}, Position ${labelOf(tileAt(own.x,own.y))}. ${g.found?'Schutzfeld '+labelOf(g.safe):'Suche läuft'}.`;
 if(canvas.getAttribute('aria-label')!==description)canvas.setAttribute('aria-label',description);
}
