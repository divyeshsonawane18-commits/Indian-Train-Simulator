/* Cold start for full-route drives; short overtake remains a rolling scenario. */
'use strict';
window.PowerPrep=class PowerPrep{
 constructor(data=null,required=true){this.phase=required?'brake':'ready';this.elapsed=0;if(data&&['brake','down','raising','breaker','ready'].includes(data.phase)){this.phase=data.phase;this.elapsed=Math.max(0,Math.min(2,Number(data.elapsed)||0))}}
 get ready(){return this.phase==='ready'}
 get amount(){return ['brake','down'].includes(this.phase)?0:this.phase==='raising'?Math.min(1,this.elapsed/2):1}
 releaseBrake(){if(this.phase!=='brake')return false;this.phase='down';return true}
 raise(){if(this.phase!=='down')return false;this.phase='raising';this.elapsed=0;return true}
 tick(dt){if(this.phase==='raising'){this.elapsed+=Math.max(0,Math.min(dt,1));if(this.elapsed>=2){this.phase='breaker';this.elapsed=2}}}
 closeBreaker(){if(this.phase!=='breaker')return false;this.phase='ready';return true}
 serialize(){return {phase:this.phase,elapsed:this.elapsed}}
};
