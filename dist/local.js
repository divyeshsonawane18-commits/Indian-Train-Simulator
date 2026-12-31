/* Original playable suburban service, independent of the intercity save.
   Distances and signalling are illustrative; the station order is real. */
'use strict';
window.LocalLine=(()=>{
 const minutes=[6,9,12,15,18,21,24,27,29,31,34,38,41,43,46,51,54,57,59,63,66,73,78,83,88,94,99,104,110];
 const stops=Route.places.filter(p=>p.km<=56).map((p,i)=>({...p,stop:true,arr:minutes[i]*60-(i?30:0),dep:minutes[i]*60}));
 const road=s=>window.Alignment?.slowDown(s)??-22;
 const districts={CCG:'Churchgate · Southern terminus',MEL:'Marine Lines · Marine Drive district',CYR:'Charni Road · Girgaon',GTR:'Grant Road · South Mumbai',MMCT:'Mumbai Central · Suburban platforms',MX:'Mahalaxmi · Racecourse district',PL:'Lower Parel · Mill district',PBHD:'Prabhadevi · Dense city',DDR:'Dadar · Interchange',MRU:'Matunga Road · Urban neighbourhood',MM:'Mahim · Mithi estuary approach',BA:'Bandra · Heritage station',KHAR:'Khar Road · Residential district',STC:'Santacruz · Urban neighbourhood',VLP:'Vile Parle · Airport district',ADH:'Andheri · Major interchange',JOS:'Jogeshwari · Suburban junction',RMAR:'Ram Mandir · Oshiwara district',GMN:'Goregaon · Harbour line connection',MDD:'Malad · Suburban towers',KILE:'Kandivali · Dense residential district',BVI:'Borivali · Major suburban hub',DIC:'Dahisar · Creek approach',MIRA:'Mira Road · Salt-pan lowlands',BYR:'Bhayandar · Tidal flats',NIG:'Naigaon · Mainland wetlands',BSR:'Vasai Road · Junction',NSP:'Nalasopara · Residential growth',VR:'Virar · Suburban terminus'};
 // Illustrative speed changes at terminal approaches, busy junctions and
 // creek crossings. These are gameplay limits, not railway operating data.
 const boards=[
   [-4.48,45],[-4.0,60],[-3.35,50],[-2.8,65],[-1.1,45],[.45,65],[2,75],[5.44,55],[6.35,75],[9.63,60],[10.32,75],
   [17.39,55],[18.41,80],[22.96,65],[23.95,80],[29.29,50],[30.56,85],
   [38.31,65],[39.46,80],[40.18,70],[42.92,85],[47.3,55],[48.61,90],
   [54.9,65],[55.5,45]
 ].map(([km,kph])=>({s:Math.round((km-78)*1000),limit:kph/3.6}));
 // A limited-stop suburban service, based on the existing semi-fast pattern.
 // Retain the original slow timetable for legacy test and replay callers.
 const fastCodes=['CCG','MMCT','DDR','BA','ADH','BVI','DIC','MIRA','BYR','NIG','BSR','NSP','VR'];
 const times=[6,18,25,31,41,58,63,67,72,78,82,88,94];
 const fastStops=fastCodes.map((code,i)=>({...stops.find(p=>p.code===code),arr:times[i]*60-(i?30:0),dep:times[i]*60}));
 const line={stops,fastStops,road,districts,boards,limited:false,useLimited(){this.stops=fastStops;this.limited=true}};
 return line
})();

(()=>{
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Loaded Mumbai EMU, level tangent. AITD, Latest Developments in EMUs
// (Mumbai), p.36. Dry target 0.54 m/s² average to 40 km/h, jerk 0.75.
// The full-service brake below 50 km/h is stronger than at high speed.
// Wet grip and aerodynamic resistance are game approximations.
const dry={traction:.635,service:.92,high:.83,maximum:1.13,jerk:.81};
const wet={traction:.505,service:.70,high:.64,maximum:.88,jerk:.60};
const knee=50/3.6;
function serviceAt(v,model){
 return model.service+(model.high-model.service)*clamp((v-knee+1)/2,0,1)
}
function stoppingRun(v,{service,high}){
 return Math.min(v,knee)**2/(2*service)+Math.max(0,v*v-knee*knee)/(2*high)
}
const grip=weather=>weather==='rain'?wet:dry;
// Distance from requesting a service stop to standstill. First blend from
// current acceleration to service brake effort, then brake at steady effort.
function brakeDistance(v,a,model){
 const {jerk}=model,service=serviceAt(v,model);
 if(v<=0)return 0;
 if(a<=-service)return stoppingRun(v,model);
 const ramp=Math.min((a+service)/jerk,(a+Math.sqrt(a*a+2*jerk*v))/jerk);
 const after=Math.max(0,v+a*ramp-jerk*ramp*ramp/2);
 return v*ramp+a*ramp*ramp/2-jerk*ramp*ramp*ramp/6+stoppingRun(after,model)
}
// Estimate the cruise needed for the next timetable call, allowing time
// to build traction and settle into the platform. Manual driving has no
// timetable governor. Even on a late departure all speed limits still apply.
function cruise(gap,seconds,model){
 const t=seconds-6,k=.5/(model.traction-.04)+.5/model.service;
 return t>0&&t*t>=4*k*gap?clamp(2*gap/(t+Math.sqrt(t*t-4*k*gap)),9,25):25
}
window.LocalJourney=class LocalJourney {
 constructor(opts={}){
  this.local=true;this.routeRevision=LocalLine.limited?3:2;this.journey=true;this.active='vb';this.next=1;this.t=LocalLine.stops[0].dep;this.dwell=0;this.done=false;this.canSwitch=false;this.canJump=false;this.arrivals={0:this.t};this.score=100;this.alongsideTime=null;
  this.vb={s:LocalLine.stops[0].s,v:0,a:0,length:264,power:0,auto:!opts.manual,signal:'green',target:12.5,limit:12.5,protected:false};
  this.gj={s:-1000000,v:0,a:0,length:453,power:0};
  this.weather=opts.weather||'clear';this.comfort=100;this.interventions=0;
  this._board=0;this._pace=0;this._strain=0;this._lastIntervention=-100;
 }
 get brakeHeld(){return !this.vb.auto&&this.vb.power<0}
 get needsPower(){return !!this.vb.needsPower}
 drive(p){
  if(!Number.isFinite(p)||this.done||this.dwell&&p!==0||this.brakeHeld&&p>0)return false;
  const v=this.vb;
  delete v.manualSpeed;
  if(p===0){
   v.needsPower=!!v.needsPower||v.power<0||v.v===0;
   v.a=Math.min(0,v.a)
  }else v.needsPower=false;
  v.auto=false;v.power=clamp(p,-1,1);return true
 }
 releaseStationHold(index){
  if(this.done||this.brakeHeld||this.vb.v>.001||!Number.isInteger(index))return false;
  const stop=LocalLine.stops[index];
  if(!stop||Math.abs(this.vb.s-stop.s)>.02||!Number.isFinite(this.arrivals[index]))return false;
  if(index===this.next&&this.dwell>0){this.dwell=0;this.next++;this._pace=0;this.vb.signal='green';this.vb.target=this.vb.limit;return true}
  return index===this.next-1;
 }
 assist(){if(this.brakeHeld||this.needsPower)return false;this.vb.auto=true;delete this.vb.manualSpeed;this.vb.protected=false;this._pace=0;return true}
 select(){}
 _move(h,model){
  const v=this.vb,stop=LocalLine.stops[this.next],gap=Math.max(0,stop.s-v.s);
  const {boards}=LocalLine,{maximum,jerk}=model,service=serviceAt(v.v,model);
  if(!this._pace)this._pace=cruise(gap,stop.arr-this.t,model);
  while(this._board+1<boards.length&&v.s>=boards[this._board+1].s)this._board++;
  v.limit=boards[this._board].limit;
  v.signal=gap<180?'red':gap<850?'yellow':gap<1450?'double':'green';

  // Follow a braking curve that progressively releases the brake near
  // standstill. Feed-forward follows its slope as the marker approaches.
  const settle=service*1.05,curve=Math.sqrt(2*service*gap+settle*settle);
  const markerSpeed=curve-settle;
  let target=Math.min(v.limit,markerSpeed);
  const response=1.25;
  const stopCeiling=(markerSpeed-v.v)/response-service*v.v/curve;
  let ceiling=Math.min((v.limit-v.v)/response,stopCeiling);
  for(let i=this._board+1;i<boards.length;i++){
   const board=boards[i],distance=board.s-v.s;
   if(distance>gap||distance>1100)break;
   if(board.limit>=target)continue;
   // Build up the brake and settle to the lower limit before its board.
   const boardSpeed=Math.max(board.limit-.12,Math.sqrt(board.limit**2+2*service*Math.max(0,distance-35))-service*1.85);
   target=Math.min(target,boardSpeed);
   ceiling=Math.min(ceiling,(boardSpeed-v.v)/response);
  }
  v.target=target;
  const drag=.018+.000054*v.v*v.v;
  const traction=model.traction/Math.max(1,v.v/14);
  // A service brake notch requests a net deceleration. Full forward
  // demand transitions into the constant-power region above 50 km/h.
  // Eight service notches, one enhanced brake notch, then emergency.
  const brake=-v.power;
  const effort=brake<=.8?brake*service/.8:service+(maximum-service)*(brake-.8)/.2;
  const selected=Number.isFinite(v.manualSpeed)&&v.power>=0;
  const manual=selected?clamp((v.manualSpeed/3.6-v.v)/response,-service,traction-drag):brake>0?-effort:v.power*traction-drag;
  const request=v.auto?Math.min(traction-drag,(this._pace-v.v)/response):manual;
  const allowed=v.auto?ceiling:Math.min(stopCeiling,(110/3.6-v.v)/response);
  const demand=clamp(Math.min(allowed,request),-maximum,traction-drag);
  const overriding=!v.auto&&request>stopCeiling+.04&&v.v>.3;
  if(overriding&&!v.protected&&this.t-this._lastIntervention>4){
   this.interventions++;this._lastIntervention=this.t
  }
  v.protected=overriding;
  // The cab lever is a demand. Effort changes progressively as traction
  // cuts off and brakes build. Emergency braking responds more quickly.
  const emergency=!v.auto&&v.power<=-.99;
  const slew=emergency?1.12:jerk;
  // Older saves can contain residual positive effort in neutral.
  if(!v.auto&&v.power===0&&!selected)v.a=Math.min(0,v.a);
  const nextA=v.a+clamp(demand-v.a,-slew*h,slew*h);
  let speed=Math.max(0,v.v+nextA*h);if(selected&&v.manualSpeed===0&&speed<.04)speed=0;
  const travel=(v.v+speed)*h/2;
  if(!v.auto&&v.v>.1){
   this._strain+=h*(Math.max(0,-nextA-.8)*1.1+Math.max(0,Math.abs(nextA-v.a)/h-.65)*1.8);
   this.comfort=Math.max(0,Math.round(100-this._strain));
   this.score=Math.max(0,this.comfort-this.interventions*2)
  }
  v.a=speed>0?nextA:0;v.v=speed;
  if(v.auto)v.power=clamp((v.a+drag)/(v.a+drag>=0?traction:maximum),-1,1);
  if(travel>=gap||gap<.018&&speed<.04){
   v.s=stop.s;v.v=v.a=v.target=0;if(!this.brakeHeld)v.power=0;delete v.manualSpeed;v.signal='red';v.protected=false;
   this.arrivals[this.next]=this.t;this._pace=0;
   if(this.next===LocalLine.stops.length-1)this.done=true;else this.dwell=30;
  }else v.s+=travel
 }
 step(dt){
  let remaining=Math.max(0,Math.min(dt,120));
  const model=grip(this.weather);
  while(remaining>1e-8&&!this.done){
   const h=Math.min(remaining,1/30);remaining-=h;this.t+=h;
   if(this.dwell>0){
    this.dwell=Math.max(0,this.dwell-h);
    if(this.dwell<1e-8){this.dwell=0;this.next++;this.vb.signal='green';this.vb.target=this.vb.limit}
   }else this._move(h,model)
  }
  return this.snapshot()
 }
 snapshot(){
  const model=grip(this.weather);
  return {...this,vb:{...this.vb},gj:{...this.gj},arrivals:{...this.arrivals},
    brakeDistance:brakeDistance(this.vb.v,this.vb.a,model),serviceBrake:serviceAt(this.vb.v,model)}
 }
 serialize(){return {point:this.snapshot()}}
 static restore(data){
  const p=data?.point;
  if(!p?.local||p.routeRevision!==(LocalLine.limited?3:2)||!Number.isFinite(p.vb?.s)||!Number.isInteger(p.next)||p.next<1||p.next>=LocalLine.stops.length)throw Error('Invalid local checkpoint');
  const sim=Object.assign(new LocalJourney(),p,{vb:{...p.vb},gj:{...p.gj},arrivals:{...p.arrivals}});
  if(!sim.vb.auto&&sim.vb.power===0){
   sim.vb.a=Math.min(0,sim.vb.a);
   sim.vb.needsPower=sim.vb.needsPower!==false
  }
  // Beta 05 saves predate the varying speed boards. Derive the active
  // section from the saved position, keeping the current speed continuous.
  sim._board=0;
  while(sim._board+1<LocalLine.boards.length&&sim.vb.s>=LocalLine.boards[sim._board+1].s)sim._board++;
  sim.vb.limit=LocalLine.boards[sim._board].limit;
  return sim
 }
};
})();
