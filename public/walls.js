import {walls,orbAt} from '/core/zikel.js';
export function wallCue(g,a,hints){
 const w=g.wall,secs=(w.until/100).toFixed(1)+' s';
 const from={S:'Süden',N:'Norden',W:'Westen',O:'Osten'}[w.direction];
 const messages={
 cast:['In der Mitte warten','Orange merken. Erst bei Violett in die Bahn.'],
 orange:['Orange · draußen bleiben','Merke dir die Bahn. Der Blitz trifft zuerst innen.'],
 memory:['Blitz abwarten','Noch nicht in die Bahn gehen.'],
 violet:['Jetzt ins Violett','Bis zum Puls in der hellen Bahn bleiben.'],
 gap:['Zur Lücke wechseln','Laser aus '+from+' · die Mitte ist frei.'],
 sweep:['Lücke halten','Laser aus '+from+' · zwischen den Strahlen bleiben.'],
 orb:g.orbs[a.id].collected?['Orb gesichert','Halte die Lücke bis zum Ende.']:['Zum Orb '+(a.id?'oben':'unten'),'In der mittleren Lücke bleiben und am Orb springen.']
 };
 const [title,detail]=messages[w.phase];
 return hints?{title:title+' · '+secs,detail}:{title:'Welle '+(w.index+1)+' / 4',detail:'Zikel · Laserwände'};
}
export function paintWall(c,g,me,unit,xy,hints){
 const w=g.wall,v=w.vertical;
 c.save();
 c.translate(xy(3),xy(3));c.scale(unit,unit);
 const ring=(r,color)=>{c.strokeStyle=color;c.lineWidth=.016;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();};
 ring(3.55,'#c7ae8066');ring(3.47,'#c7ae8033');ring(2.42,'#a8a4ff42');ring(.55,'#d0b67988');
 for(let i=0;i<48;i++){c.fillStyle=i%6?'#cbc1ff55':'#f3d9a1';c.fillRect(-.013,-3.47,.026,i%6?.08:.18);c.rotate(Math.PI/24);}
 c.save();if(!v)c.rotate(Math.PI/2);
 if(['orange','violet'].includes(w.phase)){
  const danger=w.phase==='orange',x=w.lane-3,r=walls.laneHalf;
  const color=danger?'#ff8b38':'#bf8aff';
  if(!danger){c.fillStyle='#ff385524';c.fillRect(-3.75,-3.75,7.5,7.5);}
  c.fillStyle=danger?'#ff721977':'#9750faaa';c.fillRect(x-r,-3.75,r*2,7.5);
  c.fillStyle=color;c.shadowColor=color;c.shadowBlur=14;
  for(const s of [-1,1])c.fillRect(x+s*r-.025,-3.75,.05,7.5);
  c.shadowBlur=0;c.fillStyle='#fff3db';c.font='bold .32px system-ui';
  for(let i=-3;i<=3;i++)c.fillText(danger?'×':'◇',x,i);
 }
 c.restore();
 if(w.phase==='gap'||w.phase==='violet'){
  c.save();c.rotate([0,Math.PI/2,-Math.PI/2,Math.PI][w.index]);
  for(let i=-3;i<=3;i+=2){
   c.fillStyle='#ff536b';c.beginPath();c.moveTo(i-.18,3.54);c.lineTo(i,3.19);c.lineTo(i+.18,3.54);c.fill();
   c.fillStyle='#ff547224';c.fillRect(i-walls.laserHalf,-3.75,2*walls.laserHalf,7.5);
  }
  c.restore();
 }
 for(const row of g.hazards)for(let i=-3;i<=3;i+=2){
  c.save();c.translate(row.vertical?i:row.at-3,row.vertical?row.at-3:i);
  if(!row.vertical)c.rotate(Math.PI/2);
  c.shadowBlur=14;c.shadowColor='#ff165a';c.fillStyle='#ff2959';c.fillRect(-walls.laserHalf,-.18,2*walls.laserHalf,.36);
  c.fillStyle='white';c.fillRect(-walls.laserHalf,-.04,2*walls.laserHalf,.08);c.restore();
 }
 if(hints&&w.phase!=='memory'){
  const pos=w.phase==='orb'?g.orbs[me]:w.phase==='violet'?(v?{x:w.lane,y:3}:{x:3,y:w.lane}):{x:3,y:3};
  c.translate(pos.x-3,pos.y-3);ring(.32,'#6dffed');ring(.36,'#6dffed77');
 }
 c.restore();
}
export {orbAt};
