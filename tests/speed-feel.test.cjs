'use strict';
const assert=require('node:assert/strict');global.window=global;
for(const f of ['route','alignment','sim','journey','local','route-edit'])require('../dist/'+f+'.js');
const journey=new Journey();journey.drive(1);
let top=0,under40=0;
for(let i=0;i<60000&&!journey.done;i++){
 if(!journey.dwell&&journey.vb.power!==1)journey.drive(1);
 journey._tick();
 top=Math.max(top,journey.vb.v*3.6);
 if(journey.vb.limit*3.6===40)under40=Math.max(under40,journey.vb.v*3.6);
}
assert(top>=159.99&&top<=160.001);assert(under40>=80);
console.log('manual Vande Bharat peak',top,'km/h; within first 40 zone',under40.toFixed(1),'km/h');
for(const [local,at] of [[true,-70000],[false,-70000],[false,-22500],[false,60000]]){
 const p=RouteEdit.plan({local},'journey'),g=RouteEdit.prepare(p,local);
 for(const kmh of [65,80,100,140,160]){
  const speed=kmh/3.6;
  const sim={local,vb:{s:at,v:speed},gj:{s:at+200,v:0},t:0,done:false,step(dt){this.vb.s+=speed*dt;this.t+=dt;return this.snapshot()},snapshot(){return this}};
  const frame=(view)=>({state:{...sim,journey:true},active:'vb',view,eye:[0,3,-sim.vb.s],aim:[0,1,-sim.vb.s-30],traffic:[]});
  const start=g.map(at),cab=RouteEdit.visual(frame('cab'),p),chase=RouteEdit.visual(frame('chase'),p);
  for(let i=0;i<60;i++)RouteEdit.step(sim,null,null,p,1/60,false,()=>{});
  assert(Math.abs(g.map(sim.vb.s)-start-speed)<.015,'physical metre per second');
  for(const [view,before] of [['cab',cab],['chase',chase]]){
   const after=RouteEdit.visual(frame(view),p);
   assert(Math.abs(before.eye[2]-after.eye[2]-speed)<.015,view+' follows rendered metres');
  }
  console.log(local?'Local':'VB',at,kmh,'km/h =>', (g.map(sim.vb.s)-start).toFixed(2),'rendered m/s');
 }
}

assert.equal(Math.max(...Journey.boards.map(b=>b.limit*3.6)),140);
assert(RailMotion.exposure(140/3.6)>RailMotion.exposure(65/3.6));
assert(RailMotion.cue(160/3.6)>RailMotion.cue(140/3.6));
const marks=Array.from({length:512},(_,i)=>RailMotion.mark(i));
assert(marks.includes(1)&&marks.includes(2));
for(const period of [1,2,16])assert(marks.some((m,i)=>i>=period&&m!==marks[i-period]),'not periodic at sleeper alias frequency');
const saved=new Journey();saved.drive(1);
while(saved.vb.v<159.5/3.6&&saved.t<900)saved._tick();
assert(saved.vb.v>=159.5/3.6);
const restored=Journey.restore(saved.serialize());
assert.equal(restored.vb.v,saved.vb.v);
