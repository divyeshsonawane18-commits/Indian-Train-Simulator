// Check each 60 Hz physics tick. Sampling once per second can hide an
// instantaneous drop when the nose passes a speed restriction.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['route','sim','journey'])require('../dist/'+name+'.js');
let checks=0;
function check(value,description){assert(value,description);checks++}
const falling=Journey.boards.filter((b,i)=>i&&b.limit<Journey.boards[i-1].limit).length;
for(const mode of ['manual','assisted','recovery','mixed']){
 const sim=new Journey({checked:true,delayed:true});
 let passed=0,peak=0,peakGujarat=0,smallestMargin=Infinity;
 for(let tick=0;tick<60*13000&&!sim.done;tick++){
  if(mode==='manual'&&!sim.dwell&&sim.vb.power!==1)sim.drive(1);
  if(mode==='recovery')sim._pace=1.12; // maximum catch-up in _depart()
  if(mode==='mixed'&&tick%900===0&&!sim.dwell){
   if(sim.vb.auto)sim.drive(1);else sim.assist();
  }
  const vb=sim.vb.v,gj=sim.gj.v,limit=sim.vb.limit;
  sim._tick();
  // The last few cm/s are rounded to zero at the stop marker.
  if(vb>.05)peak=Math.max(peak,Math.abs(vb-sim.vb.v)*60);
  if(gj>.05)peakGujarat=Math.max(peakGujarat,Math.abs(gj-sim.gj.v)*60);
  if(sim.vb.limit<limit){
   passed++;
   smallestMargin=Math.min(smallestMargin,sim.vb.limit-sim.vb.v);
  }
 }
 check(sim.done&&passed===falling,mode+' covered all lower boards through Surat');
 check(['manual','mixed'].includes(mode)?smallestMargin<0:smallestMargin>0,mode+' manual freedom / automatic limit compliance');
 check(peak<=1.02001,mode+' Vande Bharat peak acceleration or braking '+peak);
 check(peakGujarat<=.78001,mode+' Gujarat Express peak acceleration or braking '+peakGujarat);
 check(sim.releaseTime>sim.alongsideTime&&sim.alongsideTime>0,mode+' Kelve pass retained');
}
console.log({checks});
