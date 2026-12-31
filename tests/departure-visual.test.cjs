'use strict';
// This is a visual-coordinate regression, not merely a timetable test.
const assert=require('node:assert/strict');
global.window=global;global.Image=class{set src(v){this.onerror?.()}};
for(const f of ['route','alignment','sim','journey','local','corridor','station-ops','power-prep','auto-drive','route-edit'])require('../dist/'+f+'.js');
let cameras=0,clearance=Infinity,curves=0;
for(const six of [true,false]){
 Alignment.setSixLine(six);
 for(const Type of [Journey,LocalJourney]){
  const sim=new Type(),state=sim.snapshot(),st=(sim.local?LocalLine.stops:Route.stops)[0],x=sim.local?LocalLine.road(st.s):Alignment.x(st.s);
  for(const rate of [4,8,16,32]){
   const f={state,active:'vb',view:'platform',platformStation:st,eye:[x-4.6,2.72,-st.s+39],aim:[x,2,-st.s+16],traffic:trafficAt(state)};
   const v=RouteEdit.visual(f,{rate}),g=v.compressed,at=-v.eye[2];
   assert.equal(g.compact[0].code,st.code);assert.equal(g.route.nearest(at).code,st.code);
   assert(Math.abs(at-v.state.vb.s)<80,'camera must be within one coach group of the player');
   const face=g.compact[0].faces.find(([edge,side,width,base,num,from,to])=>at>=from&&at<=to&&(v.eye[0]-edge)*side>0&&(v.eye[0]-edge)*side<width);
   assert(face,'camera must be on the actual platform deck');
   const served=g.compact[0].faces.find(([edge,side,width,base,num])=>Math.abs(edge-(sim.local?g.local.road(g.terminal):g.align.x(g.terminal)))<2.3);
   assert(served&&served[5]<=g.terminal-state.vb.length,'full physical consist fits behind departure marker');
   if(!sim.local)assert(!g.compact.some(p=>['GTR','CYR','MEL','CCG'].includes(p.code)),'no southbound stations in VB departure scene');
   if(!sim.local)for(const halt of g.compact.filter(p=>p.stop)){
     const x=g.align.x(halt.s);
     assert(halt.faces.some(f=>Math.abs(Math.abs(x-f[0])-2.16)<.28),'served VB platform must touch the selected road: '+halt.code);
   }
   cameras++;
   const north=g.map(Route.places.find(p=>p.code==='VR').s)+89;
   for(let z=g.terminal-state.vb.length;z<north;z+=.5){
     const down=g.align.x(z),up=g.align.upExpress(z);
     clearance=Math.min(clearance,Math.abs(down-up));
     assert(Math.abs(down-up)>=5.59,'opposing display rails must remain separated');
     assert(Math.abs(g.local.road(z)-g.align.slowUp(z))>=6.39,'local pair clearance');
   }
   for(let z=g.terminal+10;z<north-60;z+=10){
     const d=g.curve(z,z+60);assert(Number.isFinite(d));
     if(Math.abs(d)>.2)curves++;
   }
  }
  const op=new StationOps(null,sim.local?28:5),prep=new PowerPrep(null,true);
  op.detect(sim.snapshot());assert(op.active&&op.phase==='locked');
  assert(!prep.raise()&&!prep.closeBreaker());assert(prep.releaseBrake());assert(op.releaseForPreparation());
  assert(prep.raise());prep.tick(1);prep.tick(1);assert(prep.closeBreaker());assert(!op.dispatch());
  assert(op.open());for(let i=0;i<15;i++)op.tick(1);assert(op.close());assert(!op.dispatch());
  for(let i=0;i<2;i++)op.tick(1);assert(op.phase==='dispatch'&&!op.brakeHeld&&op.call.door===0);
  assert.equal(sim.snapshot().vb.s,st.s);assert.equal(sim.snapshot().vb.v,0);
  assert(sim.drive(.1)&&op.dispatch());
 }
}
assert(curves>100,'measurable curvature between stations');
console.log({cameras,minimumOpposingRailSeparation:clearance,curveSamples:curves});
