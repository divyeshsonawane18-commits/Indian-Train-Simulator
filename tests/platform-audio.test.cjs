'use strict';
// Exercise the mobile Web Audio path without loading a real audio device.
const assert=require('node:assert/strict');
global.window=global;
const requests=[],sources=[],filters=[],gains=[];
const parameter=()=>({setTargetAtTime(value,time,slew){
 assert(Number.isFinite(value)&&time===ctx.currentTime&&slew>0);
 this.value=value
},cancelScheduledValues(){}});
const node=()=>({connect(){},disconnect(){this.disconnected=true}});
const ctx={
 currentTime:0,state:'running',destination:node(),
 decodeAudioData:async bytes=>({duration:6,bytes}),
 createGain(){const gain={...node(),gain:parameter()};gains.push(gain);return gain},
 createBiquadFilter(){const filter={...node(),frequency:parameter(),Q:{}};filters.push(filter);return filter},
 createBufferSource(){
  const source={...node(),start(t,skip){this.started=true;this.skip=skip},stop(){this.stopped=true;this.onended()}};
  sources.push(source);return source
 }
};
global.CorridorSound={context:ctx};
global.fetch=async url=>{requests.push(url);return {ok:true,arrayBuffer:async()=>url}};
for(const file of ['route','local','platform-pa'])require('../dist/'+file+'.js');
let checks=0;
function ok(t,label){assert(t,label);checks++}
const s=new LocalJourney(),p=LocalLine.stops[1];
function play(x,view='cab'){
 s.vb.s=p.s+x;s.vb.v=16;PlatformPA.frame({state:s,active:'vb',view,eye:[0,3,-s.vb.s]},8);
}
PlatformPA.reset(s,false,true);play(-600);
setImmediate(()=>{
 ok(requests.length===4&&requests.every(u=>/^pa\/(pass|footbridge|line|arrive)\.mp3$/.test(u)),'load only exterior clips');
 ok(!sources.length,'silent outside platform limits');
 play(-515);const low=gains[0].gain.value;
 ok(sources[0].started&&sources[0].buffer.bytes==='pa/line.mp3','play decoded line announcement');
 play(-185);const high=gains[0].gain.value;
 ok(high>low&&high<=.28&&high>.18&&low>0,'smooth cab envelope');
 ok(filters[0].type==='lowpass'&&filters[0].frequency.value<2500,'muffled in cab');
 play(-174,'platform');
 ok(filters[0].frequency.value>2600&&gains[0].gain.value>high,'closer to a platform speaker outdoors');
 ctx.currentTime+=5.9;play(-170,'platform');
 ok(gains[0].gain.value<high*.10,'fade before the recording ends');
 play(-155,'passenger');
 ok(sources[0].stopped&&sources[0].disconnected&&!PlatformPA.speaking,'no PA in seats');
 PlatformPA.reset(s,true,true);play(-223,'track');
 PlatformPA.enable(false);
 ok(sources[1].stopped&&gains[1].gain.value===0,'mute live gain and stop source');
 ok(requests.length===4,'decoded buffers retained across restarts');
 console.log({checks})
});
