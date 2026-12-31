import {worldPoint} from './render.js';
export function setupInput({canvas,send,pause}){
 const guard=document.querySelector('#block');let held=false;
 const keys=new Set();let stick={x:0,y:0},target=null,enabled=false;
 const knob=document.querySelector('#stick-knob'),pad=document.querySelector('#stick');
 function state(){let x=stick.x,y=stick.y;x+=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);y+=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);if(x||y)target=null;return{x,y,target,block:held||keys.has('f')};}
 function emit(extra={}){if(enabled)send({...state(),...extra});}
 function reset(){held=false;keys.clear();stick={x:0,y:0};target=null;knob.style.transform='';emit();}
 document.addEventListener('keydown',e=>{if(!enabled||document.querySelector('dialog[open]')||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;const key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','p','f'].includes(key)){e.preventDefault();if(e.repeat)return;if(key==='p'){pause();return;}keys.add(key);emit({jump:key===' ',dodge:key==='shift'});}});
 document.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());emit();});
 window.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 canvas.addEventListener('pointerdown',e=>{if(!enabled)return;e.preventDefault();target=worldPoint(canvas,e);emit();});
 function move(e){const r=pad.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/38,dy=(e.clientY-r.top-r.height/2)/38,n=Math.max(1,Math.hypot(dx,dy));stick={x:dx/n,y:dy/n};knob.style.transform=`translate(${stick.x*28}px,${stick.y*28}px)`;emit();}
 pad.addEventListener('pointerdown',e=>{if(!enabled)return;e.preventDefault();pad.setPointerCapture(e.pointerId);move(e);});
 pad.addEventListener('pointermove',e=>{if(pad.hasPointerCapture(e.pointerId))move(e);});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,()=>{stick={x:0,y:0};knob.style.transform='';emit();});
 for(const id of ['jump','dodge']){const el=document.querySelector('#'+id);el.addEventListener('pointerdown',e=>{if(!enabled)return;e.preventDefault();el.classList.add('active');emit({[id]:true});});for(const name of ['pointerup','pointerleave','pointercancel'])el.addEventListener(name,()=>el.classList.remove('active'));}
 for(const id of ['jump','dodge'])document.querySelector('#'+id).addEventListener('click',e=>{if(e.detail===0)emit({[id]:true});});
 guard.addEventListener('pointerdown',e=>{
  if(!enabled)return;e.preventDefault();guard.setPointerCapture(e.pointerId);held=true;emit();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])guard.addEventListener(type,()=>{held=false;emit();});
 setInterval(()=>emit(),80);
 return{enable(value){if(enabled&&!value)reset();enabled=value;},reset,get target(){return target;},get vector(){return state();},go(p){if(enabled){target=p;emit();}}};
}
