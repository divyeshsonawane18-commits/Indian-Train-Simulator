// Explicit opt-in: automate the existing interlocks, never bypass them.
'use strict';
window.AutoDrive=(()=>{
 let enabled=false;
 const set=on=>{enabled=!!on};
 function engage(sim){
   if(sim.done||sim.brakeHeld||sim.dwell||sim.active!=='vb')return false;
   if(sim.vb.auto)return true;
   return sim.drive(.1)&&sim.assist();
 }
 function prepare(prep,dt){
   if(prep.phase==='brake')prep.releaseBrake();
   else if(prep.phase==='down')prep.raise();
   else if(prep.phase==='breaker')prep.closeBreaker();
   else prep.tick(dt);
 }
 function station(sim,op,dt){
   if(!op.active)return false;
   if(op.phase==='locked')op.open();
   else if(op.phase==='ready')op.close();
   else if(op.phase==='dispatch'){
     if(op.final)return op.dispatch();
     // A manually applied brake remains latched until the driver releases it.
     if(sim.brakeHeld)return false;
     if(op.brakeHeld&&!op.release())return false;
     if(sim.dwell>0)sim.step(sim.dwell+.05);
     if(!engage(sim))return false;
     return op.dispatch();
   }else op.tick(dt);
   return false;
 }
 return {get enabled(){return enabled},set,engage,prepare,station}
})();
