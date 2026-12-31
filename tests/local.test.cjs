const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
global.window=global;global.Image=class{set src(v){this.onerror?.()}};
for(const f of ['route','alignment','local','station-ops','corridor'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../dist/',f+'.js'),'utf8'),{filename:f});
let sim=new LocalJourney({manual:true}),op=new StationOps(null,LocalLine.stops.length-1),calls=[],checks=0;
function ok(v,m){assert(v,m);checks++}
ok(LocalLine.stops.slice(0,5).map(s=>s.code).join(',')==='CCG,MEL,CYR,GTR,MMCT','southern extension');
ok(sim.vb.s===Route.places[0].s,'Churchgate origin');
ok(LocalLine.stops.length===29,'29 stations');ok(LocalLine.stops.at(-1).code==='VR','destination');
function operate(){const idx=op.call.index,time=sim.t,pos=sim.vb.s;
 ok(!op.dispatch()&&!op.close(),'door interlock');ok(op.open(),'open');
 for(let i=0;i<4;i++)op.tick(1);
 ok(boardingActors(op.snapshot(),pos,LocalLine.road,-1,true).some(p=>p.walking&&p.base>=.42),'animated local boarding');
 for(let i=0;i<11;i++)op.tick(1);
 ok(op.close(),'boarding complete');op.tick(.5);ok(!op.dispatch(),'closing interlock');op.tick(1);ok(op.phase==='dispatch','locked');
 ok(sim.t===time&&sim.vb.s===pos,'held train');calls.push(LocalLine.stops[idx].code);
 if(!op.final){ok(!op.dispatch(),"brake interlock");ok(op.release(),"release brake");sim.drive(0);if(sim.dwell)sim.step(sim.dwell+.05);sim.drive(.1);ok(op.dispatch(),'departure');sim.step(2);ok(sim.vb.v>0&&sim.vb.s>pos,'manual acceleration');sim.assist()}else ok(op.dispatch(),'final');
}
ok(op.detect(sim.snapshot()),'origin call');operate();
while(!sim.done&&sim.t<18000){sim.step(1);if(op.detect(sim.snapshot()))operate()}
ok(sim.done,'reached Virar');ok(calls.length===29,'all stops');ok(calls.join()===LocalLine.stops.map(p=>p.code).join(),'order');ok(Object.keys(sim.arrivals).length===29,'all arrivals');
ok(LocalJourney.restore(sim.serialize()).vb.s===sim.vb.s,'save and restore');ok(!trafficAt(sim.snapshot()).some(x=>x.id==='dfcDown'),'no overlapping same track traffic');
console.log({checks,calls,arrival:sim.t});
