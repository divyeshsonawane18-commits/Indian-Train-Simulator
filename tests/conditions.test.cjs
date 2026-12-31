'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const f of ['route','alignment','sim','journey','local','station-ops','driving-guide','world'])require('../dist/'+f+'.js');
let checks=0;
function ok(v,why){assert(v,why);checks++}
const local=new LocalJourney({manual:true}),start=local.snapshot();
const {localSignal,next}=DrivingGuide;
ok(localSignal(start).s-start.vb.s===43,'Mumbai Central departure signal');
ok(localSignal(start).aspect==='green','clear signal aspect');
const advice=next(start);
ok(advice.distance===480&&advice.name==='60 km/h'&&!advice.demand,'local advance notice');
local.vb.s+=240;
ok(next(local.snapshot()).approach===.5,'progress towards faster section');
ok(localSignal(local.snapshot()).s===LocalLine.stops[1].s+43,'next post after departure');
const stop=LocalLine.stops[1];
Object.assign(local.vb,{s:stop.s-125,v:15,limit:65/3.6});
const braking=next(local.snapshot());
ok(braking.demand&&braking.name===stop.name&&braking.action==='Stop marker','brake demand into Mahalaxmi');
local.weather='rain';
ok(next(local.snapshot()).brake>braking.brake,'monitor accounts for rain');
Object.assign(local.vb,{s:stop.s,v:0,signal:'red'});
local.dwell=12;
ok(next(local.snapshot())===null&&localSignal(local.snapshot()).aspect==='red','red signal and no guide during dwell');
local.dwell=0;local.next=LocalLine.stops.length-1;
Object.assign(local.vb,{s:-23300,v:25,limit:25,signal:'green'});
const approach=next(local.snapshot());
ok(approach.demand&&approach.action==='Reduce to'&&approach.name==='65 km/h'&&approach.distance===200,'Virar advance reduction');
ok(!next({...start,done:true})&&!next({...start,canSwitch:true})&&!next({...start,journey:false}),'no false guidance');
const vb=new Journey().snapshot();
ok(next(vb).name==='65 km/h'&&next(vb).distance===1200,'intercity board');
ok(next({...vb,gate:vb.vb.s+86}).action==='Red signal','Dadar gate precedence');
for(const isLocal of [true,false]){
 const stops=isLocal?LocalLine.stops:Route.stops,boards=(isLocal?LocalLine:Journey).boards;
 const lo=stops[0].s,hi=stops.at(-1).s+1;
 const list=(a,b)=>{const marks=[];RailFurniture.visit(isLocal,a,b,(...args)=>marks.push(args));return marks};
 const marks=list(lo,hi);
 const speed=marks.filter(p=>p[0]==='speed'),plate=marks.filter(p=>p[0]==='stop');
 const changes=boards.filter((b,i)=>!i||boards[i-1].limit!==b.limit);
 ok(speed.length===changes.length&&speed.every((p,i)=>p[3]===changes[i].s+(i?0:18)&&p[4]===Math.round(changes[i].limit*3.6)),'speed signs agree with controller');
 ok(plate.length===stops.length-1&&plate.every((p,i)=>p[3]===stops[i+1].s&&p[4]===(isLocal?12:16)),'formation stop markers');
 ok(marks.every(p=>p.slice(1).every(Number.isFinite)),'finite world coordinates');
 const split=changes[3].s;
 ok(list(lo,split).concat(list(split,hi)).length===marks.length,'streamed chunks preserve marker count');
}
for(const index of [0,1]){
 const frames=Array.from({length:101},(_,i)=>boardingActors({phase:'boarding',progress:i/100,index},-78000,LocalLine.road,-1,true));
 ok(frames.flat().every(a=>Number.isFinite(a.gait+a.heading)&&a.gait>=0&&(!a.waiting||a.gait===0)),'walking and waiting poses');
 ok(frames[100].length===0&&frames.some(f=>f.some(a=>a.direction>0&&a.heading===0)),'turn onto platform and clear door');
}
console.log({checks});
