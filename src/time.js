/** Integer fixed ticks; speed changes wall-time consumption, never rule values. */
export class FixedClock {
 constructor(stepSeconds=.01){this.stepSeconds=stepSeconds;this.accumulator=0;}
 update(seconds,speed=1,paused=false){
  if(paused){this.accumulator=0;return 0;}
  this.accumulator+=Math.max(0,Math.min(seconds,.25))*speed;
  const steps=Math.floor((this.accumulator+1e-10)/this.stepSeconds);
  this.accumulator-=steps*this.stepSeconds;return steps;
 }
}
