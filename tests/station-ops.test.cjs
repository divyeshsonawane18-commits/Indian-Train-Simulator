const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
global.window=global;for(const f of ['route','alignment','sim','journey','pacing','station-ops'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../dist/',f+'.js'),'utf8'),{filename:f});
let sim=new Journey(),ops=new StationOps(),visits=[],check=0;
function ok(v,msg){assert(v,msg);check++}
ok(Route.places.length===57,'places');ok(Route.bridges.length===10,'bridges');ok(Alignment.moves.length===9,'moves');
function operate(){
 const c=ops.call,at=sim.vb.s,time=sim.t;
 ok(sim.vb.v===0,'stopped');ok(ops.close()===false,'close before open locked');ok(ops.dispatch()===false,'dispatch before door locked');
 ok(ops.open(),'open');ops.tick(.5);ok(ops.call.door>0&&ops.call.door<1,'sliding door');
 const re=new StationOps(ops.serialize());ok(re.call.phase===ops.call.phase&&re.call.door===ops.call.door,'restore partial');
 for(let i=0;i<2;i++)ops.tick(1);
 ok(ops.phase==='boarding','boarding phase');ok(ops.close()===false,'cannot close early');
 ops.tick(1);const actors=boardingActors(ops.snapshot(),at,Alignment.x);ok(actors.length>0,'alighting actors');
 for(let i=0;i<6;i++)ops.tick(1);const middle=boardingActors(ops.snapshot(),at,Alignment.x);
 ok(middle.length>0&&middle.some((a,j)=>a.x!==actors[j]?.x||a.s!==actors[j]?.s),'moving passengers');
 for(let i=0;i<12;i++)ops.tick(1);ok(ops.phase==='ready','boarding complete');
 ok(sim.t===time&&sim.vb.s===at,'engine held while open');
 ok(ops.close(),'close');ops.tick(.5);ok(ops.dispatch()===false,'cannot depart while closing');
 for(let i=0;i<2;i++)ops.tick(1);ok(ops.call.door===0&&ops.phase==='dispatch','doors locked');
 visits.push(Route.stops[c.index].code);
 if(!ops.final){ok(!ops.dispatch(),"brake interlock");ok(ops.release(),"release brake");const dwell=sim.dwell;sim.drive(0);if(dwell>0)sim.step(dwell+.05);sim.drive(.1);ok(ops.dispatch(),'dispatch');ok(sim.vb.power===.1&&!sim.vb.auto,'manual traction');sim.step(2);ok(sim.vb.s>at&&sim.vb.v>0,'accelerates after power');sim.assist()}
 else ok(ops.dispatch(),'finish arrival');
}
ok(ops.detect(sim.snapshot()),'initial platform call');operate();
while(!sim.done&&sim.t<12000){sim.step(1);if(ops.detect(sim.snapshot()))operate()}
ok(sim.done,'full interactive journey complete');ok(visits.join(',')==='MMCT,BVI,VAPI,BL,NVS,ST','all six stations');ok(sim.passTime!==null,'overtake preserved');
let old=new Journey();while(!old.done&&old.t<12000)old.step(10);ok(old.done&&Math.abs(old.t-11100)<2,'automatic timetable unaffected');
let pass=new Sim();while(!pass.done&&pass.t<900)pass.step(1);ok(pass.done&&pass.releaseTime>pass.alongsideTime,'overtake works');
let signal=new Journey({checked:true}),red=false;
while(signal.vb.s<-72000&&signal.t<4000){signal.step(.5);if(signal.ddrRelease&&signal.vb.v===0)red=true}
ok(red,'Dadar red halt preserved');console.log(JSON.stringify({checks:check,visits,arrival:sim.t,automaticArrival:old.t,pass:pass.alongsideTime,signalCheck:red},null,2))
