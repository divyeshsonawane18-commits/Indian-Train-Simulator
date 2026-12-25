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
window.DrivingGuide={next,limits,localSignal};
})();
