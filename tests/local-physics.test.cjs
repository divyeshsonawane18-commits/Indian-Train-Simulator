const assert=require('node:assert/strict');
global.window=global;
require('../dist/route.js');
require('../dist/local.js');
let checks=0;
function check(condition,why){assert(condition,why);checks++}
check(LocalLine.boards.length>10,'variable speed boards');
check(LocalLine.boards.every((p,i)=>p.limit>0&&(!i||p.s>LocalLine.boards[i-1].s)),'ordered positive limits');
const dry=new LocalJourney({manual:true}),wet=new LocalJourney({manual:true,weather:'rain'});
for(const train of [dry,wet])train.drive(1);
dry.step(.1);wet.step(.1);
check(dry.vb.a>0&&dry.vb.a<.1,'traction ramps up');
dry.step(10);wet.step(10);
check(wet.vb.v<dry.vb.v,'wet traction is reduced');
const coasting=new LocalJourney({manual:true});
coasting.vb.v=12;
const clearGuide=coasting.snapshot();
coasting.weather='rain';
const wetGuide=coasting.snapshot();
check(wetGuide.brakeDistance>clearGuide.brakeDistance,'longer stopping distance in rain');
check(wetGuide.serviceBrake<clearGuide.serviceBrake,'wet service effort');
check(coasting.step(2).vb.v<12,'resistance while coasting');
const saved=JSON.parse(JSON.stringify(wet.serialize()));
const restored=LocalJourney.restore(saved);
check(restored.step(3).vb.v===wet.step(3).vb.v&&restored.vb.s===wet.vb.s,'deterministic checkpoint restoration');
check(restored.weather==='rain','weather retained');
for(const key of ['weather','_board','_pace','comfort','interventions','_strain','_lastIntervention']) delete saved.point[key];
const migrated=LocalJourney.restore(saved).step(.1);
check(Number.isFinite(migrated.vb.v)&&migrated.comfort===100&&migrated.interventions===0,'legacy checkpoint can drive');
const initialA=dry.vb.a;
dry.drive(-1);dry.step(.1);
check(dry.vb.a<initialA&&dry.vb.a>0,'brake demand cuts power progressively');
dry.step(20);
check(dry.vb.v===0&&dry.vb.a===0,'emergency brake holds train');
check(dry.score<100&&dry.comfort<100,'harsh braking affects score and comfort');
for(const weather of ['clear','rain'])for(const manual of [false,true]){
 const train=new LocalJourney({manual,weather});
 let peakExcess=0,peakChange=0,peakFinal=0,calls=0,stopError=0,backwards=false;
 // Stress the safety envelope with the controller left at full power
 // between calls. No single tick may snap down to a new limit.
 for(let tick=0;tick<240000&&!train.done;tick++){
  if(manual&&!train.dwell)train.drive(1);
  const {s,v}=train.vb,waiting=train.dwell>0;
  train.step(1/30);
  peakExcess=Math.max(peakExcess,train.vb.v-train.vb.limit);
  peakChange=Math.max(peakChange,Math.abs(v-train.vb.v));
  if(train.vb.s<s)backwards=true;
  if(!waiting&&(train.dwell>0||train.done)){
   calls++;peakFinal=Math.max(peakFinal,v);
   stopError=Math.max(stopError,Math.abs(train.vb.s-LocalLine.stops[train.next].s));
  }
 }
 const label=weather+(manual?' supervised':' assisted');
 check(train.done&&calls===28,label+' all 28 arrivals');
 check(peakFinal<.04&&stopError<.02,label+' smooth marker stop');
 check(!backwards&&peakChange<.032,label+' continuous speed');
 check(manual?peakExcess>5:peakExcess<.005,label+' manual freedom / auto speed envelope '+peakExcess);
 check(train.snapshot().brakeDistance===0,label+' stopped guide');
 if(manual){
  check(train.interventions>0&&train.score<100,label+' safety intervention counted');
 }else{
  check(train.score===100&&train.interventions===0,label+' assisted comfort');
  check(Math.abs(train.t-LocalLine.stops.at(-1).arr)<15,label+' arrival near timetable');
 }
}
console.log({checks});
