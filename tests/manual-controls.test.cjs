'use strict';
// Run the same handlers used by the cab, compact strip, range and keyboard.
// Keep real station sessions and train engines, but replace DOM and audio.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
for(const name of ['route','sim','journey','local','station-ops','pacing','route-edit'])require('../dist/'+name+'.js');
const controls={},get=id=>controls[id]??={click(){this.onclick()},value:0};
const ctx={
 document:{getElementById:get},$:get,active:'vb',replay:null,scene:'drive',paused:false,
 Pacing,RouteEdit,routePlan:null,stationMode:true,pace:'standard',playerSeconds:0,lastSave:0,tempTo:0,
 powerPrep:{ready:true},stationSession:null,clip:(v,l,h)=>Math.max(l,Math.min(h,v)),
 playEffect(){},saveTrip(){},notice(){},hiss:{},clack:{},dirty:false,hold:false,
 view:'cab',other:id=>id==='vb'?'gj':'vb',dia:{open:false},
 addEventListener(type,callback){ctx[type]=callback}
};
ctx.window=ctx;
vm.createContext(ctx);
function source(file){return fs.readFileSync(path.join(__dirname,'../dist/',file+'.js'),'utf8')}
function run(file,start,end){
 const js=source(file),a=js.indexOf(start),b=js.indexOf(end,a);
 assert(a>=0&&b>a,'source boundaries in '+file);
 vm.runInContext(js.slice(a,b),ctx,{filename:file+'.js'});
}
run('app','function switchTrain()','function changeRate()');
run('app',"addEventListener('keydown'","document.addEventListener('visibilitychange'");
run('beta','function syncStation(','function showHome(');
run('beta',"$('opsDoor').onclick",'function routeCue(');
vm.runInContext(source('drive-hud'),ctx);
const tap=id=>get(id).click(),key=(key,repeat=false)=>ctx.keydown({key,repeat,preventDefault(){}});
const slide=value=>{const slider=get('power');slider.value=value;slider.oninput({target:slider})};
let checks=0;
function ok(b,m){assert(b,m);checks++}
for(const Type of [LocalJourney,Journey,Sim]){
 const sim=ctx.sim=new Type(),label=Type.name+' ';
 const car=sim.vb;car.v=0;const initial=car.v,max=sim.local?110:160;
 for(let i=1;i<=Math.ceil(max/20);i++){
  if(i%3===0)key('ArrowUp');else tap(i%2?'throttle':'moreDrive');
  ok(car.manualSpeed===Math.min(max,i*20)&&car.v===initial,label+'target step '+i);
 }
 tap('throttle');ok(car.manualSpeed===max,label+'target saturated');
 tap('ease');ok(car.manualSpeed===Math.ceil(max/20)*20-20,label+'ease target');
 tap('downDrive');ok(car.manualSpeed===Math.ceil(max/20)*20-40,label+'explicit target down');tap('moreDrive');ok(car.manualSpeed===Math.ceil(max/20)*20-20,label+'explicit target up');
 key('ArrowUp',true);ok(car.manualSpeed===Math.ceil(max/20)*20-20,label+'no autorepeat burst');
 for(let i=1;i<=10;i++){
  if(i%3===0)key('b');else tap(i%2?'lessDrive':'brake');
  ok(car.power===-i/10&&car.v===initial&&!Number.isFinite(car.manualSpeed),label+'brake step '+i)
 }
 tap('downDrive');ok(car.power===-1&&sim.brakeHeld,label+'power down cannot release brake');
 for(const action of [()=>tap('throttle'),()=>tap('moreDrive'),()=>key('W'),()=>slide(0),()=>slide(6),()=>key('a'),()=>sim.drive(1),()=>sim.assist()]){
  action();ok(sim.brakeHeld&&car.power===-1&&!car.auto,label+'release required')
 }
 if(Type===Sim){key('t');ok(ctx.active==='vb'&&sim.active==='vb',label+'cab transfer interlock')}
 if(Type===Journey)ok(!sim.canJump&&sim.jump().t===0,label+'jump interlock');
 if(Type!==Sim){
  const saved=Type.restore(JSON.parse(JSON.stringify(sim.serialize())));
  ok(saved.brakeHeld&&!saved.drive(.1)&&!saved.assist(),label+'restore latch')
 }
 tap('neutralDrive');ok(!sim.brakeHeld&&car.power===0,label+'compact release');
 tap('moreDrive');ok(car.manualSpeed===20,label+'first target after release');
 tap('urgent');ok(car.power===-1,label+'emergency');
 key('0');key('w');ok(car.manualSpeed===20,label+'keyboard release');
 tap('brake');tap('ease');ok(car.power===-.1,label+'ease never auto releases');
 tap('coast');tap('assist');ok(!car.auto&&sim.needsPower,label+'assist waits for traction');
 tap('throttle');tap('assist');ok(car.auto&&!Number.isFinite(car.manualSpeed),label+'resume assist after a power input');
}
for(const weather of ['clear','rain']){
 let prior=0;
 for(let i=1;i<=10;i++){
  const sim=new LocalJourney({weather});
  sim.vb.v=9;sim.drive(-i/10);
  sim.step(2);
  ok(-sim.vb.a>prior,weather+' brake level '+i);prior=-sim.vb.a;
 }
}
for(const sim of [new LocalJourney(),new LocalJourney({weather:'rain'}),new Journey()]){
 ctx.sim=sim;
 const label=(sim.local?sim.weather:'intercity')+' ';
 const op=ctx.stationSession=new StationOps();
 op.detect(sim.snapshot());
 ok(!op.release(),label+'no release before boarding');
 op.open();for(let i=0;i<15;i++)op.tick(1);op.close();op.tick(1);op.tick(1);
 const before=JSON.parse(JSON.stringify(op.serialize()));
 ok(new StationOps(before).brakeHeld,label+'held across resume');
 delete before.call.released;
 ok(new StationOps(before).brakeHeld,label+'older saves default to brake held');
 tap('throttle');slide(7);tap('assist');
 ok(op.active&&op.brakeHeld&&sim.vb.power===0,label+'station power blocked');
 tap('opsDoor');ok(!op.brakeHeld&&op.active&&sim.vb.power===0,label+'station release');
 ok(!new StationOps(op.serialize()).brakeHeld,label+'release retained on resume');
 tap('urgent');ok(op.brakeHeld,label+'station brake can be applied again');
 key('0');tap('opsDoor');tap('opsDoor');tap('assist');
 const at=sim.vb.s;ctx.tickTrip(.5);
 ok(op.active&&!op.brakeHeld&&!sim.vb.auto&&sim.vb.power===0&&sim.vb.s===at,label+'repeated release cannot dispatch');
 tap('throttle');
 ok(!op.active&&sim.vb.manualSpeed===20&&!sim.vb.auto,label+'depart at 20 target');
 sim.step(2);
 ok(sim.vb.v>0&&sim.vb.v<2,label+'smooth first target');
}
for(const Type of [LocalJourney,Journey]){
 const train=new Type();
 const stop=(train.local?LocalLine:Route).stops[1];
 train.vb.s=stop.s-.01;train.vb.v=.01;
 train.drive(-.5);train.step(.5);
 const restored=Type.restore(JSON.parse(JSON.stringify(train.serialize())));
 ok(restored.dwell>0&&restored.brakeHeld,Type.name+' brake retained at station');
 restored.drive(0);
 while(restored.dwell>0)restored.step(Math.min(60,restored.dwell+.05));
 ok(restored.vb.v===0&&restored.drive(.1),Type.name+' ready to depart after release');
}
const red=new Journey({checked:true});
red.vb.s=red.snapshot().gate-.005;red.vb.v=.01;
red.drive(-.4);red.step(14);
ok(red.ddrRelease<red.t&&red.brakeHeld&&!red.drive(.1),'Dadar green does not release the manual brake');
ok(red.drive(0)&&red.drive(.1),'manual restart at Dadar');
// Residual effort used to keep accelerating the train at zero power after
// a quick tap of the brake. Measure every tick, including after save/restore.
ctx.stationSession=null;
for(const [sim,id] of [[new LocalJourney(),'vb'],[new LocalJourney({weather:'rain'}),'vb'],[new Journey(),'vb'],[new Sim({long:true}),'vb'],[new Sim({active:'gj',long:true}),'gj']]){
 ctx.sim=sim;ctx.active=id;
 const car=sim[id],label=sim.constructor.name+' '+id+' ';
 car.v=5;tap('throttle');slide(8);sim.step(4);
 tap('brake');sim.step(.10);
 ok(car.a>0,label+'reproduced positive acceleration left from previous traction');
 const speed=car.v,position=car.s;
 tap('neutralDrive');key('0');tap('assist');
 ok(car.v===speed&&car.s===position&&car.a===0&&car.power===0&&sim.needsPower&&!car.auto,label+'release cuts traction without stepping speed');
 if(!sim.journey){key('t');ok(ctx.active===id&&sim.active===id,label+'no automatic traction from cab transfer')}
 if(sim instanceof Journey)ok(!sim.canJump&&sim.jump().vb.v===speed,label+'no jump bypass');
 const engines=[sim];
 if(sim.journey){
   const data=JSON.parse(JSON.stringify(sim.serialize()));
   engines.push(sim.constructor.restore(data));
   delete data.point.vb.needsPower;data.point.vb.a=.2;
   engines.push(sim.constructor.restore(data));
 }
 for(const engine of engines){
   const train=engine[id];let prev=train.v;
   ok(!engine.assist()&&!train.auto,label+'assist blocked until power');
   for(let t=0;t<120;t++){
     engine.step(1/30);
     assert(train.v<=prev&&train.a<=0&&train.power===0,label+'no gain at zero power');
     prev=train.v
   }
   ok(prev<speed&&prev>0,label+'coasting retains momentum with natural drag');
   ok(engine.drive(.1)&&train.v===prev&&!engine.needsPower,label+'10% fresh traction');
   engine.step(2);ok(train.v>prev,label+'accelerates after power')
 }
}
// Automatic boarding must stop at the same release/power gate, even
// following an assisted leg. Test the origin and first intermediate stop.
ctx.active='vb';ctx.stationMode=false;
for(const sim of [new LocalJourney(),new Journey()]){
 ctx.sim=sim;
 const op=ctx.stationSession=new StationOps();
 ctx.syncStation(sim.snapshot());
 // Fresh origin now always requires the full door workflow, even when later stops use automatic boarding.
 ok(op.phase==='locked','origin doors explicitly locked');op.open();for(let n=0;n<20;n++)op.tick(1);op.close();for(let n=0;n<3;n++)op.tick(1);
 for(const idx of [0,1]){
   const at=sim.vb.s,label=sim.constructor.name+' automatic stop '+idx+' ';
   ok(op.call?.index===idx&&op.phase==='dispatch'&&op.brakeHeld,label+'await release');
   tap('throttle');ctx.tickTrip(.1);ok(sim.vb.s===at&&sim.vb.power===0,label+'cannot preselect power');
   tap('opsDoor');tap('opsDoor');key('a');
   for(let i=0;i<60;i++)ctx.tickTrip(.1);
   ok(!op.brakeHeld&&op.active&&!sim.vb.auto&&sim.vb.v===0&&sim.vb.s===at&&sim.vb.power===0,label+'no automatic departure');
   if(idx)slide(1);else key('w');
   ok(!op.active&&!sim.needsPower&&sim.vb.manualSpeed===20&&sim.vb.v===0,label+'power selected');
   ctx.tickTrip(.1);ok(sim.vb.v>0,label+'train now moving');
   if(!idx){
     tap('assist');ok(sim.vb.auto,label+'assistance still available after power');
     for(let t=0;t<6000&&!op.active;t++)ctx.tickTrip(.1)
   }
 }
}
console.log({checks});
