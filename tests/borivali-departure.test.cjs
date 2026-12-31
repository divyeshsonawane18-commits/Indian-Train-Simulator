'use strict';
const assert=require('node:assert/strict');
global.window=global;global.Image=class{set src(x){this.onerror?.()}};
for(const f of ['route','alignment','sim','journey','local','station-ops','power-prep','auto-drive','route-edit'])require('../dist/'+f+'.js');
LocalLine.useLimited();
function run(local,auto,resume){
 let sim=local?new LocalJourney({manual:true}):new Journey(),stops=local?LocalLine.stops:Route.stops;
 const index=stops.findIndex(p=>p.code==='BVI'),stop=stops[index];
 sim.next=index;sim.vb.s=stop.s-850;
 sim.t=local?stop.arr-400:900;
 if(!local){sim._ticks=sim.t*60;sim._boardRoute()}
 sim.drive(1);sim.vb.manualSpeed=local?110:160;sim.vb.v=local?27:35;
 let op=new StationOps(null,stops.length-1),prep=new PowerPrep({phase:'ready'}),plan=RouteEdit.plan(sim,'journey'),dispatches=0;
 const sync=s=>{op.detect(s);if(!s.done&&(s.dwell||op.active)&&!sim.brakeHeld&&(sim.vb.auto||sim.vb.power!==0||!sim.needsPower))sim.drive(0)};
 const drive=(dt)=>RouteEdit.step(sim,op,prep,plan,dt,auto,sync,()=>dispatches++);
 let steps=0;
 while(!op.active&&steps++<10000)drive(.12);
 assert(op.active,'arrived at Borivali');assert.equal(op.call.index,index);assert.equal(sim.vb.s,stop.s);assert.equal(sim.vb.v,0);
 assert.equal(op.departManual(sim,.1),false,'doors must open then close');
 if(!auto){
  assert(op.open());while(op.phase!=='ready')drive(.15);
  assert(op.close());while(op.phase!=='dispatch')drive(.15);
  assert.equal(op.departManual(sim,.1),false,'brake interlock');
  assert(op.release());assert(sim.drive(0));assert(sim.dwell>0,'early hold reproduced');
  const before=sim.t;
  if(resume){
   sim=(local?LocalJourney:Journey).restore(sim.serialize());op=new StationOps(op.serialize(),stops.length-1);
   assert.equal(op.phase,'dispatch');assert(!op.brakeHeld);assert(sim.dwell>0);
  }
  assert(op.departManual(sim,.13),'first Power + departs even with a hold');
  assert.equal(sim.t,before,'no timetable clock jump');assert.equal(sim.next,index+1);assert.equal(sim.dwell,0);
  sim.vb.manualSpeed=20;
 }else{
  // Complete the actual RouteEdit automatic station pipeline, rather than
  // calling the engine alone. Confirm no premature movement during dwell.
  let waited=0;
  while(op.active&&waited++<15000){drive(.15);if(op.active)assert.equal(sim.vb.s,stop.s)}
  assert(!op.active,'auto dispatched');assert.equal(dispatches,1);assert.equal(sim.next,index+1);assert(sim.vb.auto);
 }
 for(let i=0;i<60;i++)drive(.15);
 assert(sim.vb.s>stop.s+10);assert(sim.vb.v>0);assert(!op.active);
 assert(op.completed.includes(index));console.log(local?'Local':'Vande Bharat',auto?'auto':'manual',resume?'restored':'fresh','departed',Math.round(sim.vb.s-stop.s),'canonical metres');
}
for(const local of [false,true]){run(local,false,false);run(local,false,true);run(local,true,false)}
