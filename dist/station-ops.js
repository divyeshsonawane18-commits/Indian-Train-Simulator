/* Player-operated platform calls. The timetable and fixed-step train engine remain
   unchanged: the interaction holds simulation time at the platform until dispatch. */
(function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const BOARD_SECONDS=12,OPEN_SECONDS=1.2,CLOSE_SECONDS=1.2;
class StationOps {
 constructor(data=null,lastIndex=5){
  this.lastIndex=lastIndex;this.call=null;this.completed=[];
  if(!data||!Array.isArray(data.completed))return;
  this.completed=data.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<=lastIndex);
  const c=data.call;
  if(c&&Number.isInteger(c.index)&&c.index>=0&&c.index<=lastIndex&&['locked','opening','boarding','ready','closing','dispatch'].includes(c.phase)){
   this.call={index:c.index,phase:c.phase,elapsed:clamp(Number(c.elapsed)||0,0,BOARD_SECONDS),door:clamp(Number(c.door)||0,0,1),
    released:c.released===true&&(c.index===0||c.phase==='dispatch'&&c.door===0)};
  }
 }
 detect(s,automatic=false){if(!s.journey||s.canSwitch||s.vb.v>.08||this.call)return false;
   const stops=s.local?LocalLine.stops:Route.stops;this.lastIndex=stops.length-1;
   // With automatic doors the timetable handles boarding. Only expose the
   // release and power controls once that dwell has ended.
   if(automatic&&(s.done||s.dwell>0||s.vb.v!==0))return false;
   const i=automatic?(Math.abs(s.vb.s-stops[s.next-1].s)<.01?s.next-1:-1):
    s.done?this.lastIndex:s.dwell>0?s.next:s.next===1&&Math.abs(s.vb.s-stops[0].s)<.1?0:-1;
   if(i<0||this.completed.includes(i))return false;
   this.call={index:i,phase:automatic?'dispatch':'locked',elapsed:0,door:0,released:false};return true
 }
 get active(){return !!this.call}
 get final(){return this.call?.index===this.lastIndex}
 get phase(){return this.call?.phase||'running'}
 get progress(){return this.call?clamp(this.call.elapsed/BOARD_SECONDS,0,1):0}
 open(){if(this.phase!=='locked')return false;this.call.phase='opening';this.call.elapsed=0;return true}
 close(){if(this.phase!=='ready')return false;this.call.phase='closing';this.call.elapsed=0;return true}
 tick(dt){const c=this.call;if(!c)return;dt=clamp(dt,0,1);
  if(c.phase==='opening'){c.elapsed+=dt;c.door=clamp(c.elapsed/OPEN_SECONDS,0,1);if(c.door===1){c.phase='boarding';c.elapsed=0}}
  else if(c.phase==='boarding'){c.elapsed=Math.min(BOARD_SECONDS,c.elapsed+dt);if(c.elapsed>=BOARD_SECONDS)c.phase='ready'}
  else if(c.phase==='closing'){c.elapsed+=dt;c.door=1-clamp(c.elapsed/CLOSE_SECONDS,0,1);if(c.door===0){c.phase='dispatch';c.elapsed=0}}
 }
 releaseForPreparation(){if(this.call?.index!==0||this.phase!=='locked')return false;this.call.released=true;return true}
 get brakeHeld(){return this.active&&!this.final&&!this.call.released}
 release(){
  if(this.phase!=='dispatch'||this.call.door!==0||!this.brakeHeld)return false;
  this.call.released=true;return true
 }
 // The actual manual departure handler shared by the UI and tests.
 // The door cycle and explicit release are mandatory; timetable hold is
 // optional once the player has completed those steps.
 departManual(sim,power){
  if(this.phase!=='dispatch'||this.final||this.brakeHeld||sim.brakeHeld||this.call.door!==0||!Number.isFinite(power)||power<=0)return false;
  if(!sim.releaseStationHold(this.call.index)||!sim.drive(power))return false;
  return this.dispatch()
 }
 dispatch(){
  if(this.phase!=='dispatch'||this.call.door!==0||this.brakeHeld)return false;
  this.completed.push(this.call.index);this.call=null;return true
 }
 snapshot(){return this.call?{...this.call,progress:this.phase==='ready'||this.phase==='closing'||this.phase==='dispatch'?1:this.progress}:null}
 serialize(){return {call:this.call?{...this.call}:null,completed:this.completed.slice()}}
}
globalThis.StationOps=StationOps;
// Alighting first, boarding second. Figures walk in both directions and are hidden
// after crossing the sill. Coordinates are world metres, not screen animations.
globalThis.boardingActors=(op,front,road,side=-1,local=false)=>{
 if(!op||!['boarding','ready','closing'].includes(op.phase))return [];
 const p=op.progress,people=[];
 if(local){
  const busy=[0,4,8,11,15,21,24,26,28].includes(op.index),count=busy?42:30;
  for(let j=0;j<count;j++){const coach=1+Math.floor(j/6),slot=j%6,door=front-coach*22-[5.08,11.03,16.99][slot%3],out=slot<2,delay=(j%5)*.026;
   const start=out?.025+delay:.36+delay+(slot>3?.11:0),end=start+(out?.31:.30);
   if(out&&(p<start||p>end+.13)||!out&&p>end)continue;
   const u=clamp((p-start)/(end-start),0,1),walk=out?u:1-u,after=out?clamp((p-end)/.13,0,1):0;
   const cross=walk*walk*(3-2*walk),lane=(slot%2?1:-1)*.52,waiting=!out&&p<start;
   const x=road(door)+side*(1.69+cross*2.65),s=door+lane+side*(cross*(1.1+slot*.18)+after*3.75);
   // One gait cycle per full stride. Align steps to the eased walk
   // across the sill, then turn onto the platform after alighting.
   const gait=((out?cross:1-cross)*Math.hypot(2.65,1.1+slot*.18)+after*3.75)*5.2;
   const heading=out?-Math.PI/2*(1-clamp(after/.18,0,1)):Math.PI/2;
   people.push({x,s,index:j%6,h:1.57+(j%5)*.045,base:.42+Math.max(0,.32*(1-cross))+(waiting?0:.028*Math.abs(Math.sin(gait))),walking:true,gait,direction:out?1:-1,heading,waiting});
  }return people
 }
 for(let j=0;j<(local?32:15);j++){
   const coach=1+Math.floor(j/(local?4:3)),doorS=front-coach*(local?22:24)-(local?[5.08,11.03,16.99][j%3]:1.36);
   const out=j%3===0,start=out?(j%5)*.035:.27+(j%5)*.085,duration=out?.39:.45;
   const u=clamp((p-start)/duration,0,1);
   if(p<start||p>start+duration)continue;
   const cross=out?u:1-u;
   const x=road(doorS)+side*(1.72+cross*(local?2.8:3.65));
   const s=doorS+(j%3-1)*(.16+.56*cross)+side*cross*2.15;
   people.push({x,s,index:j%6,h:1.64+(j%4)*.035,base:(local?.42:0)+Math.max(0,.34*(1-cross))+.027*Math.abs(Math.sin(u*22)),walking:true,gait:u*22,direction:out?1:-1})
 }
 return people
};
})();
