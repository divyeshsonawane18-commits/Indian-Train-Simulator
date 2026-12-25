// Accelerate the open sections, keeping the entire Kelve manoeuvre at 1×.
// The optional short tour advances the same engine between selected scenes.
'use strict';
window.Pacing=(()=>{
 const tour=[
 [0.64,28.55,'Borivali approach'],[30.64,39.98,'Vasai Creek'],[41.85,64.32,'Vaitarna River'],
 [66.43,76.35,'Kelve Road'],[80.56,167.52,'Daman Ganga'],[170.68,192.65,'Valsad approach'],
 [194.6,231.5,'Navsari approach'],[234.69,261.35,'Surat approach']
 ].map(([a,b,name])=>({a:(a-78)*1000,b:(b-78)*1000,name}));
 function factor(sim,pace){
   if(sim.canSwitch||sim.ddrRelease&&sim.t<sim.ddrRelease+5||pace==='real')return 1;
   if(pace==='standard')return 8;
   const x=sim.vb.s,t=Route.stops[sim.next],last=Route.stops[sim.next-1];
   if(sim.dwell>0)return 12;
   if(x-last.s<65||t.s-x<105)return 2;
   return 5
 }
 function skip(sim){
   // Keep the green aspect and the initial departure visible on the tour.
   if(sim.ddrRelease&&sim.t<sim.ddrRelease+13)return null;
   if(!sim.vb.auto||sim.canSwitch||sim.done||sim.dwell)return null;
   const segment=tour.find(p=>sim.vb.s>=p.a&&sim.vb.s<p.b-5);
   if(!segment)return null;
   const dadar=sim.atCheck&&segment===tour[0];
   const endpoint=dadar?-74350:segment.b;
   if(sim.vb.s>=endpoint-5)return null;
   const limit=sim.t+6500;
   while(sim.vb.s<endpoint&&sim.t<limit&&!sim.canSwitch&&!sim.dwell&&!sim.done)sim.step(.75);
   return dadar?'Dadar signal check':segment.name
 }
 return {factor,skip,tour}
})();
