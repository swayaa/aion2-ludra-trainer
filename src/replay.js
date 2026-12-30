import {TICK} from './model.js';

/** Record by simulation time, independent of transport rate or training speed.
 * 4500 samples cover both 90-second profile sections plus all phase changes.
 */
export function recordFrame(frames,state){
 const last=frames.at(-1);
 if(last&&last.stage===state.stage&&last.phase===state.phase&&Math.floor(last.stageTick/5)===Math.floor(state.stageTick/5))return frames;
 return [...frames,state].slice(-4500);
}
/** Return the playhead and displayed frame after real wall time at a stated rate. */
export function playbackStep(frames,cursorTicks,wallSeconds,rate=.5){
 if(!frames.length)return{cursorTicks:0,index:0,ended:true};
 const end=frames.at(-1).stageTick,cursor=Math.min(end,Math.max(frames[0].stageTick,cursorTicks)+Math.max(0,wallSeconds)*rate/TICK);
 let lo=0,hi=frames.length-1;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(frames[mid].stageTick<=cursor)lo=mid;else hi=mid-1;}
 return{cursorTicks:cursor,index:lo,ended:cursor>=end};
}
