'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;
let speaker,checks=0,calls=[];
function ok(test,name){assert(test,name);checks++}
global.Audio=class{
 play(){speaker=this;this.paused=this.ended=false;calls.push(this.src);return Promise.resolve()}
 pause(){this.paused=true}
 finish(){this.ended=true;this.onended?.()}
};
for(const file of ['route','alignment','sim','journey','local','pacing','platform-pa'])require('../dist/'+file+'.js');
for(const weather of ['clear','rain']){
 const train=new LocalJourney({weather,manual:true});
 train.drive(1);
 while(train.vb.v*3.6<40&&train.t<1140)train.step(1/30);
 ok(Math.abs((train.t-1080)-(weather==='clear'?20.53:25.77))<.12,weather+' time to 40');
 const before=train.snapshot();
 train.drive(-.8);
 for(let i=0;i<1200&&train.vb.v>0;i++)train.step(1/30);
 ok(train.vb.v===0,weather+' full service stop');
 ok(Math.abs(train.vb.s-before.vb.s-before.brakeDistance)<.5,weather+' brake curve predicts measured stop');
}
const local=new LocalJourney(),express=new Journey();
ok(Pacing.factor(express,'standard')===8&&Pacing.factor(express,'real')===1,'standard and real pace');
ok(Pacing.factor({canSwitch:true},'standard')===1,'retain Kelve switch timing');
const frame=(s,view='cab',stationOps=null,observer=s.vb.s)=>PlatformPA.frame({state:s,active:'vb',view,stationOps,eye:[0,0,-observer],inside:['passenger','interior'].includes(view)},8);
PlatformPA.reset(local,false,true);
frame(local);frame(local,'platform',{phase:'boarding',progress:.25,index:0});
ok(!PlatformPA.speaking&&!calls.length,'no origin or boarding voice');
const test=new LocalJourney(),station=LocalLine.stops[1].s;
test.vb.v=14;
const at=(m,view='cab')=>{test.vb.s=station+m;frame(test,view)};
at(-610);at(-350,'passenger');at(-300,'interior');
ok(!calls.length,'no upcoming station call or onboard audio');
at(-409);const incoming=speaker.volume;
at(-185);const peak=speaker.volume;
at(-50);
ok(incoming>0&&incoming<peak&&peak<=.07&&speaker.volume<peak,'quiet exterior sound rises and falls');
ok(speaker.playbackRate===1&&calls.length===1,'one natural-speed speaker sample at 8x');
at(-43,'interior');
ok(speaker.paused&&!PlatformPA.speaking,'inside view cuts active speaker immediately');
at(-40,'platform');ok(calls.length===1,'camera switches cannot repeat announcement');
PlatformPA.reset(test,true,true);
at(-200,'platform');ok(speaker.volume>peak&&speaker.volume<.12,'station observer hears the speaker softly');
PlatformPA.enable(false);
ok(!PlatformPA.speaking&&speaker.paused,'muting stops playback');
PlatformPA.enable(true);at(-100);
ok(!PlatformPA.speaking,'unmute never repeats a previous call');
PlatformPA.reset(test,true,true);
at(-192,'side');at(3,'side');
ok(!PlatformPA.speaking&&speaker.paused,'no voice after platform exit');
PlatformPA.reset(test,false,true);test.vb.s=station-130;
frame(test,'platform',null,station+2150);
ok(!PlatformPA.speaking,'distant observer hears no spill');
frame(test,'cab');test.vb.v=0;frame(test,'cab');
ok(!PlatformPA.speaking&&speaker.paused,'standstill silences platform speakers');
calls=[];PlatformPA.reset(local,false,true);
for(let i=0;i<3500&&!local.done;i++){
 const s=local.step(2);frame(s,'interior');frame(s,'passenger');
}
ok(local.done,'arrive Virar');
ok(!calls.length,'quiet passenger and aisle cameras for the entire local route');
const second=new LocalJourney();
PlatformPA.reset(second,false,true);
for(let i=0;i<3500&&!second.done;i++){
 speaker?.finish();frame(second.step(2),'cab');
}
ok(calls.length===24,'one passing speaker at each of 24 local approaches');
ok(calls.every(c=>/^pa\/(arrive|footbridge|line)\.mp3$/.test(c)),'local has no onboard or fast-train call');
calls=[];PlatformPA.reset(express,false,true);
for(let i=0;i<8000&&!express.done;i++){
 speaker?.finish();frame(express.step(2),'platform');
}
ok(express.done,'arrive Surat');
ok(calls.includes('pa/pass.mp3')&&calls.includes('pa/line.mp3')&&calls.includes('pa/footbridge.mp3'),'passing train announcements');
ok(calls.every(c=>/^pa\/(pass|footbridge|line)\.mp3$/.test(c)),'no onboard or local messages on the express');
ok(calls.every(c=>fs.statSync(path.join(__dirname,'../dist',c)).size>1500),'all express files present');
calls=[];PlatformPA.reset(test,false,false);test.vb.v=14;at(-150);ok(calls.length===0,'silent when disabled');
const elements={};
global.document={getElementById(id){return elements[id]??={firstChild:{},lastElementChild:{},dataset:{},hidden:true,classList:{toggle(){}}}}};
require('../dist/drive-hud.js');
DriveHUD.reset();
const f={state:new LocalJourney(),active:'vb'};
const tick=()=>DriveHUD.frame(f,false,false);
tick();
ok(!elements.compactDrive.hidden,'compact journey default even when stopped');
f.state.vb.v=5;tick();
ok(!elements.compactDrive.hidden&&elements.runSpeed.firstChild.nodeValue==='18 / 45','driving strip');
DriveHUD.toggle();tick();
ok(elements.compactDrive.hidden&&!elements.fold.hidden,'respect manual expansion');
f.state.vb.v=0;f.stationOps={phase:'locked',released:false};tick();
ok(!elements.compactDrive.hidden&&elements.fold.hidden,'next station resets focus');
f.stationOps={phase:'dispatch',released:true};tick();
ok(!elements.compactDrive.hidden,'power controls available at dispatch');
f.stationOps=null;f.state.vb.v=2;tick();
ok(!elements.compactDrive.hidden,'next departure remains compact');
f.state.canSwitch=true;tick();ok(elements.compactDrive.hidden,'Kelve switch restores controls');
console.log({checks});
