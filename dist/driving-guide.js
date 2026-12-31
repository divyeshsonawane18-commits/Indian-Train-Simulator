// Shared advisory for the optional cab monitor. All distances are game metres.
// Use the same chainage and braking parameters as the train in motion.
(function(){
'use strict';
const limits={clear:'Clear',haze:'Haze',rain:'Monsoon'};
function next(s){
  if(!s.journey||s.canSwitch||s.done||s.dwell)return null;
  const car=s.vb;
  const stop=(s.local?LocalLine.stops:Route.stops)[s.next];
  const gate=Number.isFinite(s.gate)&&s.gate<=stop.s;
  const end=gate?s.gate:stop.s;
  const boards=(s.local?LocalLine:Journey).boards;
  let nextBoard=boards.find(b=>b.s>car.s+.01&&b.s<end&&Math.abs(b.limit-car.limit)>.015);
  const full=s.local?s.brakeDistance:car.v*1.6+car.v*car.v/(2*.635);
  const b=s.local?s.serviceBrake:.635;
  const target=nextBoard?.limit||0;
  const remaining=Math.max(0,end-car.s);
  const reduction=nextBoard&&target<car.limit;
  const toLimit=reduction&&car.v>target?Math.max(0,full-target*target/(2*b))+35:0;
  // A more distant stop can require earlier braking than a speed board.
  const boardFirst=!!nextBoard&&remaining-full>nextBoard.s-car.s-toLimit;
  const distance=boardFirst?nextBoard.s-car.s:remaining;
  const brake=boardFirst?toLimit:full;
  const action=boardFirst?(reduction?'Reduce to':'Next limit'):gate?'Red signal':'Stop marker';
  const relevant=car.v>.5&&(!boardFirst||toLimit>0);
  const near=relevant&&(distance-brake<Math.max(5,car.v*5));
  const demand=relevant&&distance-brake<Math.max(1,car.v*1.6);
  const name=boardFirst?Math.round(target*3.6)+' km/h':gate?'Dadar':stop.name;
  const label=car.protected?'Protection':car.needsPower&&car.v<.05&&car.target>.1?'Tap Power +':!car.auto&&car.power<0?(car.v<.05?'Brake held':'Braking'):car.a<-.07?'Braking':demand?'Brake now':near?'Prepare to brake':car.a>.01?'Accelerating':car.power>.04?'Holding speed':'Coasting';
  let previous=boards[0];
  for(const b of boards){if(b.s>car.s+.01)break;previous=b}
  const approach=boardFirst&&!reduction?(car.s-previous.s)/(nextBoard.s-previous.s):brake/Math.max(1,distance);
  return {action,name,distance,brake,approach,near,demand,label,full,boardFirst,limit:target};
}
function localSignal(s){
 const last=LocalLine.stops[s.next-1].s+43;
 return s.vb.s<=last&&!s.dwell&&!s.done?{s:last,aspect:'green'}:
   {s:LocalLine.stops[s.next].s+43,aspect:s.vb.signal};
}
function localApproach(s){
 if(!s.journey||s.done||s.dwell||s.canSwitch)return null;
 const v=s.vb,station=(s.local?LocalLine.stops:Route.stops)[s.next];
 const stop=Number.isFinite(s.gate)&&s.gate<station.s?{s:s.gate,name:'Dadar red signal'}:station;
 const gap=Math.max(0,stop.s-v.s),boards=(s.local?LocalLine:Journey).boards;
 const board=boards.find(b=>b.s>v.s+.01&&Math.abs(b.limit-v.limit)>.015);
 const service=s.local?s.serviceBrake:.635,braking=s.local?s.brakeDistance:v.v*1.6+v.v*v.v/(2*service);
 const safe=Math.max(0,Math.sqrt(Math.max(0,2*service*(gap-2)))-(s.local?0:1.02));
 const stopWarning=gap<Math.max(90,braking+v.v*5);
 const reduction=board&&board.limit<v.limit;
 const zoneBrake=reduction?Math.max(0,braking-board.limit**2/(2*service))+35:0;
 const zoneWarning=reduction&&board.s-v.s<=zoneBrake+Math.max(90,v.v*5);
 return {stop:stop.name,s:stop.s,gap,target:Math.round(Math.min(v.limit,safe)*3.6),stopWarning,
  board:board?{gap:board.s-v.s,limit:Math.round(board.limit*3.6),warning:!!zoneWarning}:null};
}
// A world-space stop marker anchored to the same front-of-train chainage as physics.
function projectStop(f,s,w,h){
 if(f.view!=='cab'||f.look>.22)return null;
 const local=f.state?.local??true;
 const g=f.compressed,chain=g?g.map(s):s;
 const path=local?(g?.local||LocalLine).road:(g?.align||Alignment).x;
 const p=[path(chain),local?.49:.07,-chain],eye=f.eye;
 const normal=a=>{const len=Math.hypot(...a);return a.map(x=>x/len)};
 const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const forward=normal(f.aim.map((x,i)=>x-eye[i])),right=normal(cross(forward,[0,1,0])),up=cross(right,forward);
 const delta=p.map((x,i)=>x-eye[i]),z=dot(delta,forward);
 if(z<3)return null;
 const scale=h/2/Math.tan(f.fov*Math.PI/360),x=w/2+dot(delta,right)*scale/z,y=h/2-dot(delta,up)*scale/z;
 return x>20&&x<w-20&&y>90&&y<h*.82?{x,y}:null;
}
window.DrivingGuide={next,limits,localSignal,localApproach,journeyApproach:localApproach,projectStop};
})();
