// Orthographic software 3D. World axes x (right), y (south), z (up).
// All mesh faces project through the same camera as the touch ray/ground intersection.
const cos=Math.cos,sin=Math.sin,pi=Math.PI,TAU=2*pi;
const pitch=.735,up=Math.sqrt(1-pitch*pitch),scale=8.35,center=.54;
const project=([x,y,z=0])=>[.5+(x-3)/scale,center+((y-3)*pitch-z*up)/scale];
export const ground=(u,v)=>({x:3+(u-.5)*scale,y:3+(v-center)*scale/pitch});
export const screen=(x,y)=>project([x,y,0]);
const gold=['#89543a','#c1884b','#fae2ad','#ffe6ab'],stone=['#141730','#24294a','#535981','#777aa0'];
const ice=['#164168','#138eb8','#60eeff','#c1ffff'],ember=['#731e3a','#cf3653','#ff6363','#ffe8cb'];
const amethyst=['#35205d','#623c98','#a47df2','#f8caff'];
const backdrops=new WeakMap();
function painter(c,size){
 const facets=[];
 function face(points,fill){
  c.beginPath();for(const p of points){const [x,y]=project(p);c.lineTo(x*size,y*size);}
  c.closePath();c.fillStyle=fill;c.fill();
 }
 function mesh(points,fill){
  const depth=points.reduce((d,p)=>d+p[1]*up+p[2]*pitch,0)/points.length;
  facets.push({points,fill,depth});
 }
 function flush(){
  facets.sort((a,b)=>a.depth-b.depth);
  for(const f of facets)face(f.points,f.fill);
  facets.length=0;
 }
 function solid(x,y,z,r,top,height,palette,n=6,angle=0){
  const point=(i,r,z)=>[x+r*cos(angle+i*TAU/n),y+r*sin(angle+i*TAU/n),z];
  const lid=[];
  for(let i=0;i<n;i++){
   const a=point(i,r,z),b=point(i+1,r,z),d=point(i,top,z+height),e=point(i+1,top,z+height);
   if(sin(angle+(i+.5)*TAU/n)>-.01||r>top)
    mesh([a,b,e,d],palette[cos(angle+(i+.5)*TAU/n)>.3?0:cos(angle+(i+.5)*TAU/n)<-.3?2:1]);
   lid.push(d);
  }
  if(top)mesh(lid,palette[3]);
 }
 function ring(x,y,r,z,color,weight=1,fill=null){
  const [u,v]=project([x,y,z]);
  c.beginPath();c.ellipse(u*size,v*size,r*size/scale,r*size/scale*pitch,0,0,TAU);
  if(fill){c.fillStyle=fill;c.fill();}
  if(color){c.strokeStyle=color;c.lineWidth=weight;c.stroke();}
 }
 return {face,mesh,solid,flush,ring};
}
function landscape(size){
 const surface=document.createElement('canvas');surface.width=surface.height=size;
 const c=surface.getContext('2d'),{solid,flush,ring,face}=painter(c,size);
 const sky=c.createLinearGradient(0,0,0,size);
 ['#080921','#564194','#ec9297','#483476','#070d22'].forEach((color,i)=>sky.addColorStop([0,.17,.31,.52,1][i],color));
 c.fillStyle=sky;c.fillRect(0,0,size,size);
 for(let i=0;i<210;i++){
  const x=(i*127%211)/211,y=(i*31%97)/97;
  c.fillStyle='#ffebca99';c.fillRect(x*size,y*size,i%3+1,1);
 }
 for(let i=0;i<20;i++){
  const x=-1.4+i*.47,y=-1.52+cos(i)*.45,h=.48+sin(i*4)*.78;
  solid(x,y,-2.8,.12,.19,h+2.8,stone);
  solid(x,y,h,.19,.01,.57,amethyst);
 }
 c.globalAlpha=.6;flush();c.globalAlpha=1;
 solid(3,3,-2,3.55,4,.8,stone,32);
 solid(3,3,-1.2,4,4,.09,gold,32);
 solid(3,3,-1.11,4,4.01,1.08,stone,32);
 flush();
 const at=(a,r)=>[3+r*cos(a),3+r*sin(a),0];
 for(let i=0;i<48;i++){
  const a=i*TAU/48,b=a+TAU/48;
  for(let j=0;j<4;j++)face([at(a,j),at(b,j),at(b,j+1),at(a,j+1)],['#232246','#2a2951','#29294e','#252648'][(i+j)%4]);
  face([at(a,3.54),at(a+.018,3.69),at(a,3.83),at(a-.018,3.69)],i%3?'#ae85d1':'#ffda88');
 }
 for(const r of [.88,1.04,1.12,2,3,3.48,3.53,3.88,3.96])ring(3,3,r,0,r>3.5?'#e1ac68':'#8479bb9a',size/540);
 for(let i=0;i<8;i++){
  const a=i*pi/4;
  face([at(a,.98),at(a+.08,1.3),at(a,3.43),at(a-.08,1.3)],'#8073ad60');
  face([at(a,1.04),at(a+.04,1.3),at(a,3.1),at(a-.04,1.3)],'#242346');
 }
 for(let i=0;i<12;i++){
  const a=i*TAU/12+pi/12,[x,y]=at(a,3.92),h=y<3?1.18:.25;
  solid(x,y,0,.24,.21,.17,gold);
  solid(x,y,.17,.17,.13,h,stone);
  solid(x,y,.17+h,.2,.17,.09,gold);
  solid(x,y,.27+h,.04,.12,.17,ice,5);
  solid(x,y,.44+h,.12,0,.28,ice,5);
 }
 flush();return surface;
}
function sentinel(p,a,pos,g,me){
 const mine=me===a.id;
 const {x,y}=pos,t=g.stageTick*.01;
 const armor=mine?ice:a.bot?stone:gold;
 const jump=Math.max(0,(a.jumpUntil-g.stageTick)*.01);
 const z=jump>0?.54*sin(pi*jump/g.profile.jumpDuration):0;
 const stride=a.walking?.084*sin(t*16):0;
 const f=a.facing??pi/2;
 const part=(side,forward,h,r,r2,d,shade)=>p.solid(x-sin(f)*side+cos(f)*forward,y+cos(f)*side+sin(f)*forward,z+h,r,r2,d,shade,5,f);
 p.ring(x,y,.215,0,null,0,'#06071ba0');
 if(mine||a.blocking)p.ring(x,y,a.blocking?.4:.27,.02,a.blocking?'#ffde87':'#65fff8',2,'#83ffff17');
 for(const s of [-1,1]){
  part(.065*s,s*stride,0,.059,.047,.18,stone);
  part(.155*s,0,.21,.05,.083,.15,armor);
  part(.16*s,0,.36,.094,.042,.08,mine?gold:armor);
 }
 part(0,-.045,.105,.17,.095,.2,armor);
 part(0,0,.19,.09,.16,.19,armor);
 part(0,0,.39,.108,.09,.15,mine?gold:armor);
 part(0,.077,.41,.057,.055,.063,stone);
 part(0,-.025,.535,.069,.009,.13,armor);
 if(a.blocking)part(-.1,.16,.1,.132,.13,.32,gold);
}
function dragon(p,b,t){
 const {x,y,dx,dy}=b,lift=.04*sin(t*3);
 const at=(f,s,z)=>[x+dx*f-dy*s,y+dy*f+dx*s,z+lift];
 const plate=(f,s,h,r,r2,height,color)=>p.solid(...at(f,s,h),r,r2,height,color,6,t*.03);
 p.ring(x,y,.9,0,null,0,'#09051f99');
 for(let i=0;i<6;i++)plate(-.42-i*.16,.13*sin(i*.65+t*2),.15,.22-i*.03,.135-i*.02,.25-i*.03,amethyst);
 for(const side of [-1,1]){
  const root=at(0,.18*side,.6),joint=at(.15,side*.7,1+.12*sin(t*3));
  const tip=at(.42,side*1.3,.96+.23*sin(t*3));
  const edge=[tip,at(-.16,side*1.04,.63),at(-.7,side*1.1,.42),at(-.62,side*.64,.48),root];
  for(let i=0;i<4;i++)p.mesh([joint,edge[i],edge[i+1]],['#dfa2fa','#9553c9','#51307d','#b376de'][i]);
  p.mesh([joint,tip,at(.22,side*.78,1.09+.12*sin(t*3))],gold[2]);
  for(const leg of [-.35,.35])plate(leg,side*.29,.04,.14,.12,.32,amethyst);
  plate(.73,.18*side,.88,.086,0,.35,gold);
  plate(.98,.11*side,.77,.053,.04,.07,ember);
 }
 plate(0,0,.2,.52,.33,.52,amethyst);
 plate(.49,0,.35,.3,.2,.5,amethyst);
 plate(.78,0,.62,.27,.21,.34,amethyst);
 plate(1,0,.56,.165,.14,.19,gold);
 p.face([at(1.82,0,.01),at(1.38,.2,.01),at(1.46,0,.01),at(1.38,-.2,.01)],'#fff0b0');
}
export function drawTemple(c,g,me,size,positions,hints,target){
 let bg=backdrops.get(c);
 if(!bg||bg.width!==c.canvas.width){bg=landscape(c.canvas.width);backdrops.set(c,bg);}
 c.drawImage(bg,0,0,size,size);
 const p=painter(c,size),w=g.encounter,t=g.stageTick*.01;
 for(const h of g.hazards){
  if(h.type==='ring'){p.ring(3,3,h.radius,0,'#ffb55e77',size*g.profile.ringWidth*2/scale);p.ring(3,3,h.radius,0,'#ffedbc',2);}
  else for(let j=0;j<7;j++)p.ring(h.x+.08*sin(t*9+j),h.y,.16+j*.05,j*.11,'#cc9aff',1.5,'#8e51ff55');
 }
 if(target)p.ring(target.x,target.y,.11,.015,'#ceffea',1.5);
 for(const o of g.orbs){
  if(o.collected||o.missed)continue;
  const mine=o.actor===me,pal=o.color==='red'?ember:ice;
  const h=.14+1.3*(w.impact-w.age)/w.impact;
  p.ring(o.x,o.y,g.profile.orbRadius,.01,pal[2],mine?3:1,pal[1]+'55');
  if(mine)p.ring(o.x,o.y,.46,.012,'#fff6bb',2);
  const a=project([o.x,o.y,h]),b=screen(o.x,o.y);
  c.beginPath();c.moveTo(a[0]*size,a[1]*size);c.lineTo(b[0]*size,b[1]*size);c.strokeStyle=pal[2];c.lineWidth=2;c.stroke();
  p.solid(o.x,o.y,h,.01,.195,.2,pal,6,t);p.solid(o.x,o.y,h+.2,.195,0,.24,pal,6,t);
  if(mine){
   c.fillStyle='#fff';c.font='bold '+Math.max(11,size*.029)+'px system-ui';c.textAlign='center';c.shadowColor='#080012';c.shadowBlur=4;
   c.fillText(hints?(o.color==='red'?'BLOCK':'SPRUNG'):'◆',a[0]*size,Math.max(15,a[1]*size-size*.05));c.shadowBlur=0;
  }
 }
 dragon(p,w.boss,t);
 for(const actor of g.actors)if(actor.id!==me)sentinel(p,actor,positions?.[actor.id]||actor,g,me);
 p.flush();
 const hero=g.actors[me],pos=positions?.[me]||hero;
 sentinel(p,hero,pos,g,me);p.flush();
 const [u,v]=project([pos.x,pos.y,hero.jumpUntil>g.stageTick?1.5:.92]);
 c.textAlign='center';c.font='bold '+Math.max(11,size*.025)+'px system-ui';c.fillStyle='#8efff3';c.shadowBlur=5;c.shadowColor='black';
 c.fillText(hero.blocking?'BLOCK AKTIV':'DU',u*size,v*size);c.shadowBlur=0;
}
