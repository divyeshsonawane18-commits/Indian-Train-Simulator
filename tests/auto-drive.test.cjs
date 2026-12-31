'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const f of ['route','alignment','sim','journey','local','station-ops','power-prep','pacing','driving-guide','auto-drive'])require('../dist/'+f+'.js');
for(const weather of ['clear','rain']){
 const sim=new LocalJourney({weather,manual:true}),op=new StationOps(null,LocalLine.stops.length-1),prep=new PowerPrep();
 AutoDrive.set(true);
 for(let i=0;!prep.ready&&i<20;i++){AutoDrive.prepare(prep,.25);assert.equal(sim.vb.v,0)}
 assert(prep.ready);
 const sync=()=>{op.detect(sim.snapshot());if(op.active&&!sim.done&&!sim.brakeHeld&&(sim.vb.auto||sim.vb.power!==0||!sim.needsPower))sim.drive(0)};
 sync();let n=0,maxOver=0,limitSet=new Set(),maxError=0;
 while((!sim.done||op.active)&&n++<120000){
   if(op.active){
     const s=sim.vb.s;maxError=Math.max(maxError,Math.abs(s-LocalLine.stops[op.call.index].s));
     AutoDrive.station(sim,op,.25);
     assert.equal(sim.vb.s,s);assert.equal(sim.vb.v,0);
   }else{
     const state=sim.step(.25*Pacing.localFactor(sim,'standard'));sync();
     maxOver=Math.max(maxOver,(state.vb.v-state.vb.limit)*3.6);
     limitSet.add(Math.round(state.vb.limit*3.6));
   }
 }
 assert(sim.done);assert.equal(op.completed.length,29);assert(maxError<.05);assert(maxOver<.3);assert(limitSet.size>=7);
 console.log({weather,stations:op.completed.length,maxError,maxOver,limitSet:[...limitSet],interventions:sim.interventions});
}
const sim=new LocalJourney({manual:true});
sim.drive(-1);assert.equal(AutoDrive.engage(sim),false);assert(sim.brakeHeld);
sim.drive(0);assert(AutoDrive.engage(sim));assert(sim.vb.auto);
const s=sim.snapshot();assert.equal(Pacing.localFactor(sim,'real'),1);assert.equal(Pacing.localFactor(sim,'standard'),1);
s.vb.s=LocalLine.stops[1].s-50;s.vb.v=15;
const a=DrivingGuide.localApproach(s);assert.equal(a.gap,50);assert(a.stopWarning);assert(a.target<45);
const f={view:'cab',look:0,eye:[LocalLine.road(a.s),3,-a.s+50],aim:[LocalLine.road(a.s),2,-a.s],fov:60};
assert(DrivingGuide.projectStop(f,a.s,1000,700));assert.equal(DrivingGuide.projectStop({...f,look:1},a.s,1000,700),null);
// Vande Bharat: all six calls, optional Dadar signal check, Kelve overtaking
// and all four selectable journey paces.
for(const selected of ['real','four','standard','sixteen']){
 const express=new Journey({checked:true,delayed:selected==='sixteen'});
 const op=new StationOps(null,Route.stops.length-1);express.drive(0);AutoDrive.set(true);
 const sync=()=>{const state=express.snapshot();op.detect(state);if(op.active&&!express.done&&!express.brakeHeld&&(express.vb.auto||express.vb.power!==0||!express.needsPower))express.drive(0)};
 sync();let steps=0,maxOver=0,maxFactor=0,redHold=false,pass=false,error=0;
 while((!express.done||op.active)&&steps++<150000){
   if(op.active){const at=express.vb.s;error=Math.max(error,Math.abs(at-Route.stops[op.call.index].s));AutoDrive.station(express,op,.5);assert.equal(express.vb.s,at);assert.equal(express.vb.v,0)}
   else{
     const pace=Pacing.journeyFactor(express,selected);maxFactor=Math.max(maxFactor,pace);
     assert(pace>=1&&pace<=Pacing.maximum(selected)+1e-8);
     express.step(.5*pace);sync();
     maxOver=Math.max(maxOver,(express.vb.v-express.vb.limit)*3.6);
     if(express.ddrRelease&&express.t<express.ddrRelease&&express.vb.v===0)redHold=true;
     if(express.canSwitch)pass=true;
   }
 }
 assert(express.done,selected+' reached Surat');
 assert.equal(op.completed.length,Route.stops.length);assert(error<.05);
 assert(maxOver<.3);assert(redHold);assert(pass);assert(express.releaseTime>express.alongsideTime);
 assert.equal(maxFactor,Pacing.maximum(selected));
 console.log({selected,stations:op.completed.length,maxOver,error,redHold,pass,steps});
}
const e=new Journey({checked:true}),state=e.snapshot();
state.vb.s=state.gate-75;state.vb.v=15;
const guidance=DrivingGuide.journeyApproach(state);
assert.equal(guidance.stop,'Dadar red signal');assert.equal(guidance.gap,75);assert(guidance.stopWarning);
const ef={state,view:'cab',look:0,eye:[Alignment.x(guidance.s),3,-guidance.s+75],aim:[Alignment.x(guidance.s),2,-guidance.s],fov:60};
assert(DrivingGuide.projectStop(ef,guidance.s,1000,700));
const braking=new LocalJourney();braking.vb.v=15;braking.vb.s=LocalLine.stops[1].s-90;
assert.equal(Pacing.journeyFactor(braking,'real'),1);
assert(Pacing.journeyFactor(braking,'standard')>1.5,'accelerated braking consumes less player time');
assert(Pacing.journeyFactor(braking,'sixteen')<=16);
braking.vb.s=LocalLine.stops[1].s-1;
assert(Pacing.journeyFactor(braking,'standard')<1.1,'precise last metre remains slow');
