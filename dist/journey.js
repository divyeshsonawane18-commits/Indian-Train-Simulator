/*
 * RailPilot India | continuous 20901 run.
 * Track positions and speed boards are game approximations. Simulation time
 * is in seconds after 06:00 IST, and is independent of display fast-forward.
 */
(() => {
 'use strict';
 const HZ=60,DT=1/HZ;
 const VB={length:384,line:140/3.6,manualTop:160/3.6,traction:.86,service:.75,brake:1.02,jerk:.66,lag:1.6};
 const GJ={length:453,line:95/3.6,traction:.45,service:.45,brake:.78,jerk:.43,lag:1.8};
 const events=['clearTime','entryTime','alongsideTime','passTime','releaseTime'];
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 // Speed boards (km from MMCT, line speed, scheduled cruise speed in km/h).
 // These are deliberately stepped through the urban throats, bridges and
 // station approaches. The controller looks ahead to lower speed boards.
 // Segment pacing calibrated by running the 60 Hz controller to the five
 // timetable calls, accounting for acceleration, braking and speed boards.
 // The Kelve approach is left at line speed for the original encounter.
 const scheduleFactor=km=>km<30?0.9811478:km<73?0.9698124:km<81?1:km<170?0.9830232:
    km<194?0.9414475:km<233?0.9780495:0.9749498;
 const sections=[
  [0,40,40],[1.2,65,65],[4.5,90,86],[10,100,92],[20,110,90],[27.5,90,85],[29.255,75,74],[29.6,55,55],
  [30.75,85,78],[33,105,93],[40,110,96],[48,110,92],[53,100,90],[59,115,96],
  [66,140,95],[73,140,130],[81,140,98],[89,110,95],[99,140,102],[117,120,93],
  [124,140,106],[140,120,96],[151,140,105],[165,110,93],[168.8,80,70],[169.25,70,69],[169.75,50,50],
  [170.75,95,70],[176,110,72],[184,105,68],[190,90,62],[192.7,65,60],[193.25,60,60],[193.75,45,45],
  [194.75,100,93],[196.5,140,117],[206,125,108],[216,140,119],[226,115,108],
  [230.6,95,90],[232.25,75,74],[232.55,60,60],[233.75,100,91],[235,140,111],[243,115,104],
  [251,110,101],[257,95,85],[260.9,70,62],[262.6,45,42]
 ].map(([km,limit,pace])=>({s:Math.round((km-78)*1000),limit:limit/3.6,pace:pace/3.6*scheduleFactor(km)}));
 const approach=(distance,final)=>Math.max(final,Math.sqrt(final*final+1.27*Math.max(0,distance))-1.02);
 // A dispatcher check short of Dadar. A change of pace or a replay cannot
 // release it. Count the wait only when the train has stopped at the marker.
 const gate=-72225; // km 5.775. The mast is 25 metres further up the line.
 const firstPass=-1240, endPass=2250;
 const speedKeys=['s','v','a','power','limit','target'];
 const signals=['green','yellow','red'];
 function pack(car){
   return [...speedKeys.map(k=>car[k]),+car.auto,+car.protected,signals.indexOf(car.signal)];
 }
 function unpack(array,length){
   const car={length,auto:!!array[6],protected:!!array[7],signal:signals[array[8]]};
   speedKeys.forEach((k,i)=>car[k]=array[i]);
   return car;
 }
 class Journey extends Sim {
   constructor({delayed=false,checked=false}={}){
     super({active:'vb',long:false,delayed});
     this.journey=true;
     this.upDelay=0;this.upRate=1;this.upHold=null;
     this.next=1;
     this.checked=!!checked;
     this.ddrRelease=0;
     this.arrivals=Route.stops.map((_,i)=>i===0?0:null);
     this._hold=0;
     this._board=0;
     this._history=[];
     this._phase=0;
     this._entered=null;
     this._exit=null;
     this._pace=1;
     this._tape=[];
     this._tapeEvery=12;
     this._tapeNext=0;
     Object.assign(this.vb,{s:Route.stops[0].s,v:0,a:0,power:0});
     this._boardRoute();
   }
   get dwell(){return Math.max(0,this._hold-this.t)}
   get atCheck(){return this.checked&&(!this.ddrRelease||this.t<this.ddrRelease)&&this.vb.s<=gate+.01}
   get canSwitch(){return this._phase===1}
   get canJump(){
     return !this.done&&!this.brakeHeld&&!this.needsPower&&!this.canSwitch&&!this.dwell&&this._jumpTarget()>this.vb.s+3;
   }
   _jumpTarget(){
     if(this.atCheck)return -74350;
     return this.next===2&&!this._phase?-1400:Route.stops[this.next].s-4000;
   }
   jump(){
     if(!this.canJump)return this.snapshot();
     this.assist();
     const goal=this._jumpTarget(),timeout=this.t+7500;
     while(this.vb.s<goal&&!this.done&&!this.canSwitch&&!this.dwell&&this.t<timeout)this._tick();
     return this.snapshot();
   }
   select(id){
     if(this.canSwitch)super.select(id);
   }
   drive(power){
     return (!this.dwell||power===0)&&super.drive(power);
   }
   // Interactive manual dispatch may leave ahead of the timetable.
   // This does not advance the clock or bypass a signal/door/brake interlock.
   releaseStationHold(index){
     if(this.done||this.brakeHeld||this.vb.v>.001||!Number.isInteger(index))return false;
     const stop=Route.stops[index];
     if(!stop||Math.abs(this.vb.s-stop.s)>.02||!Number.isFinite(this.arrivals[index]))return false;
     if(index===this.next&&this._hold){this._depart();this._boardRoute();return true}
     return index===this.next-1;
   }
   _boardRoute(){
     const v=this.vb,x=v.s,n=this.next,stop=Route.stops[n];
     while(this._board+1<sections.length&&x>=sections[this._board+1].s)this._board++;
     const board=sections[this._board];
     v.limit=board.limit;
     if(this.done||this.dwell){
       v.signal='red';
       v.target=this.cruise=v.a=v.v=0;
       if(!this.brakeHeld)v.power=0;
       v.protected=false;
       return;
     }
     this.cruise=Math.min(board.limit,board.pace*this._pace);
     const left=(this.atCheck?gate:stop.s)-x;
     let target=Math.min(v.auto?this.cruise:v.limit,approach(left,0));
     for(let i=this._board+1;i<sections.length;i++){
       const next=sections[i],dist=next.s-x;
       if(dist>1450||dist>left)break;
       const pace=v.auto?Math.min(next.limit,next.pace*this._pace):next.limit;
       // The speed controller lags its target by up to 0.28 m/s at a
       // falling board. Aim slightly below the board until the nose passes
       // it so the brake can ease off without a one-tick speed correction.
       // This also covers late assisted trains running above timetable pace.
       const entry=next.limit<board.limit?Math.min(pace,next.limit-.35):pace;
       if(entry<target)target=Math.min(target,approach(dist-15,entry));
     }
     v.target=target;
     v.signal=left<300?'red':left<1600?'yellow':'green';
     // The posted board must never instantaneously change manual speed.
   }
   _arrive(stop){
     this.arrivals[this.next]=this.t;
     this.done=this.next===Route.stops.length-1;
     if(this.done)this._carry=0;
     // Dwell until the timetable departure. Late drivers still need a
     // minimum platform call. No power can move the train with doors open.
     if(!this.done)this._hold=Math.max(this.t+60,stop.dep);
     if(!this.brakeHeld)this.vb.power=0;
   }
   _depart(){
     this._hold=0;
     this.next++;
     const goal=Route.stops[this.next],interval=goal.arr-Route.stops[this.next-1].dep;
     this._pace=clamp(interval/Math.max(1,goal.arr-this.t),1,1.12);
   }
   _tick(){
     this.t=++this._ticks/HZ;
     if(!this._externalTrafficClock)this.trafficTime=this.t;
     globalThis.dispatchOpposing?.(this,DT);
     if(this._phase===1){
       this._passTick();
       return;
     }
     if(this._hold){
       if(this.dwell)return;
       this._depart();
       this._boardRoute();
     }
     const vb=this.vb,stop=Route.stops[this.next];
     if(this._phase===2&&vb.s-this.gj.s<2500)this._follow();
     if(this.atCheck){
       this._move(vb,VB,gate);
       if(vb.s>=gate||gate-vb.s<1&&vb.v<.018&&vb.target<.02){
         vb.s=gate;vb.v=vb.a=0;
         if(!this.ddrRelease){this.ddrRelease=this.t+12;if(!vb.auto&&!this.brakeHeld){vb.power=0;delete vb.manualSpeed}}
       }
       this._boardRoute();
       return;
     }
     this._move(vb,VB,stop.s);
     if(vb.s>=stop.s||stop.s-vb.s<1&&vb.v<.018&&vb.target<.02){
       vb.s=stop.s;
       delete vb.manualSpeed;this._arrive(stop);
     }
     // Transition to the original passing-loop interlocking with the
     // actual approach speed and controls, without teleporting the player.
     if(this._phase===0&&vb.s>=firstPass-(this.delayed?130:0)){
       this._phase=1;
       this._entered=this.t;
       this.cruise=VB.line;
       this._routes();
       this._record();
     }else this._boardRoute();
   }
   // After release the express must still protect the rear of the train
   // in front, even if the player applies the brake just beyond the loop.
   _follow(){
     const gj=this.gj,block=this.vb.s-this.vb.length-120,room=Math.max(0,block-gj.s);
     const safe=Math.max(0,Math.sqrt(.9*room)-.81);
     gj.limit=gj.s-gj.length>1110?GJ.line:45/3.6;
     gj.target=Math.min(gj.limit,safe);
     gj.signal=room<90?'red':room<240?'yellow':'green';
     this._move(gj,GJ,block);
   }
   _passTick(){
     const vb=this.vb,gj=this.gj;
     if(this.releaseTime===null)this._move(gj,GJ,845);
     else this._follow();
     this._move(vb,VB,this.clearTime===null?this._stop:Infinity);
     if(this.clearTime===null&&gj.s-gj.length>=136)this.clearTime=this.t;
     if(this.entryTime===null&&vb.s>=gj.s-gj.length)this.entryTime=this.t;
     if(this.alongsideTime===null&&vb.s>=gj.s)this.alongsideTime=this.t;
     if(this.passTime===null&&vb.s-vb.length>=gj.s)this.passTime=this.t;
     if(this.releaseTime===null&&vb.s-vb.length>=1110)this.releaseTime=this.t;
     this._routes();
     this._record();
     if(vb.s>=endPass&&this.releaseTime!==null){
       // A mandatory return to the leading cab must not release a brake
       // the driver left applied on the trailing train.
       if(this.active==='gj'){
         if(this.brakeHeld||this.needsPower)this.active='vb';
         else this.select('vb');
       }
       this._phase=2;
       this._exit=this.t;
       this._boardRoute();
     }
   }
   // 5 Hz samples bound to the overtaking manoeuvre. If a manual driver
   // waits for minutes during the pass, decimate rather than growing forever.
   _record(){
     if(this.passTime!==null&&this.t>this.passTime+6)return;
     if(this._ticks<this._tapeNext)return;
     this._tapeNext=this._ticks+this._tapeEvery;
     const tape=this._tape;
     tape.push([this.t,pack(this.vb),pack(this.gj),this.active==='vb'?0:1]);
     if(this.entryTime===null&&tape.length>70)tape.shift();
     if(tape.length>=640){
       this._tape=tape.filter((_,i)=>i%2===0);
       this._tapeEvery*=2;
     }
   }
   snapshot(){
     const state=super.snapshot();
     if(!this.arrivals)return state;
     return {...state,journey:true,trafficTime:this.trafficTime??this.t,upDelay:this.upDelay,upRate:this.upRate,upHold:this.upHold,checked:this.checked,ddrRelease:this.ddrRelease,gate:this.atCheck?gate:null,next:this.next,dwell:this.dwell,arrivals:this.arrivals.slice(),
       canSwitch:this.canSwitch,canJump:this.canJump,cruise:this.cruise,encounterStart:this._entered};
   }
   seekReplay(seconds){
     const view=this.snapshot(),tape=this._tape;
     if(!tape.length)return view;
     const t=clamp(Number.isFinite(seconds)?seconds:tape[0][0],tape[0][0],tape[tape.length-1][0]);
     let j=0;
     while(j+1<tape.length&&tape[j+1][0]<=t)j++;
     const a=tape[j],b=tape[j+1]||a,mix=(t-a[0])/(b[0]-a[0]||1);
     Object.assign(view,{t,trafficTime:t,active:a[3]?'gj':'vb',done:false,canSwitch:true,canJump:false,
       dwell:0,next:2,cruise:VB.line,arrivals:this.arrivals.map((d,i)=>i>=2?null:d)});
     for(const [id,i,length] of [['vb',1,VB.length],['gj',2,GJ.length]]){
       const car=view[id]=unpack(a[i],length);
       speedKeys.forEach((k,n)=>car[k]+=(b[i][n]-car[k])*mix);
     }
     for(const key of events)if(view[key]!==null&&view[key]>t)view[key]=null;
     view.cleared=view.clearTime!==null;
     view.passed=view.passTime!==null;
     view.released=view.releaseTime!==null;
     if(view.cleared)view.vb.signal='green';
     if(view.released)view.gj.signal='green';
     return view;
   }
   serialize(){
     const point=this.snapshot();
     return {version:1,point,ticks:this._ticks,carry:this._carry,hold:this._hold,
       phase:this._phase,exit:this._exit,pace:this._pace,safety:this._safety,comfort:this._comfort,
       delay:this._delay,tape:this._tape.slice(),every:this._tapeEvery,nextSample:this._tapeNext};
   }
   static restore(data){
     const p=data?.point,stops=Route.stops;
     const validCar=(c,model)=>c&&speedKeys.every(k=>Number.isFinite(c[k]))&&signals.includes(c.signal)&&
        c.v>=0&&c.v<=(model.manualTop||model.line)+.001&&Math.abs(c.a)<2&&Math.abs(c.power)<=1;
     const numeric=['ticks','carry','hold','phase','pace','safety','comfort','delay','every','nextSample'];
     if(data?.version!==1||!p||!numeric.every(k=>Number.isFinite(data[k]))||
        !Number.isSafeInteger(data.ticks)||data.ticks<0||data.ticks/HZ!==p.t||
        Math.abs(data.carry)>=1||![0,1,2].includes(data.phase)||
        !Number.isInteger(p.next)||p.next<1||p.next>=stops.length||
        !Array.isArray(p.arrivals)||p.arrivals.length!==stops.length||
        !validCar(p.vb,VB)||!validCar(p.gj,GJ)||p.vb.s<stops[p.next-1].s||p.vb.s>stops[p.next].s||
        !Array.isArray(data.tape)||data.tape.length>640||data.tape.some(a=>!Array.isArray(a)||
        !Number.isFinite(a[0])||![a[1],a[2]].every(c=>Array.isArray(c)&&c.length===9&&c.every(Number.isFinite)))){
       throw new Error('Invalid journey checkpoint');
     }
     const sim=new Journey({delayed:p.delayed,checked:p.checked});
     // Accept checkpoints created before UP crossing reservations.
     if(Number.isFinite(p.upDelay)&&p.upDelay>=0&&p.upDelay<=Math.max(p.t,Number.isFinite(p.trafficTime)?p.trafficTime:0)+.01&&
        Number.isFinite(p.upRate)&&p.upRate>=0&&p.upRate<=1){
       sim.upDelay=p.upDelay;sim.upRate=p.upRate;
       sim.upHold=Number.isFinite(p.upHold)?p.upHold:null
     }
     sim.ddrRelease=Number.isFinite(p.ddrRelease)?p.ddrRelease:0;
     sim.t=p.t;sim.trafficTime=Number.isFinite(p.trafficTime)&&p.trafficTime>=0?p.trafficTime:p.t;sim._ticks=data.ticks;sim._carry=data.carry;
     sim.vb=unpack(pack(p.vb),VB.length);sim.gj=unpack(pack(p.gj),GJ.length);
     // Replay samples intentionally omit control locks. Restore them from
     // the live checkpoint and default older manual-neutral saves to safe.
     for(const id of ['vb','gj']){
       const car=sim[id];
       if(!car.auto&&car.power>=0&&Number.isFinite(p[id].manualSpeed))car.manualSpeed=clamp(p[id].manualSpeed,0,id==='vb'?160:95);
       if(!car.auto&&car.power===0){
         car.needsPower=p[id].needsPower!==false;
         car.a=Math.min(0,car.a)
       }
     }
     sim._phase=data.phase;sim._hold=data.hold;sim._entered=p.encounterStart;
     sim._exit=data.exit;sim._pace=data.pace;sim._safety=data.safety;
     sim._comfort=data.comfort;sim._delay=data.delay;
     sim.next=p.next;sim.arrivals=p.arrivals.slice();sim.done=!!p.done;
     sim.active=sim.canSwitch&&p.active==='gj'?'gj':'vb';
     sim._tape=data.tape.slice();sim._tapeEvery=data.every;sim._tapeNext=data.nextSample;
     for(const key of events)sim[key]=p[key];
     if(sim.canSwitch){sim._routes();sim.cruise=VB.line}
     else sim._boardRoute();
     return sim;
   }
 }
 Journey.boards=sections;
 globalThis.Journey=Journey;
})();
