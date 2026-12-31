'use strict';
// Exercise the production camera and event handlers with a small DOM model.
// Frames use the same field-of-view projection in WebGL and on canvas.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
global.window=global;
global.Image=class {set src(s){this.onerror?.()}};
for(const file of ['route','alignment','sim','journey','local','corridor','driving-guide'])require('../dist/'+file+'.js');
const source=fs.readFileSync(path.resolve(__dirname,'../dist/app.js'),'utf8');
const html=fs.readFileSync(path.resolve(__dirname,'../dist/index.html'),'utf8');
const controls={};
const get=id=>controls[id]??={classList:{toggle(){},contains(){return false}},lastElementChild:{},setPointerCapture(){},setAttribute(name,value){this[name]=value}};
const buttons=Array.from(html.matchAll(/data-view="(\w+)"/g),([,view])=>Object.assign(get(view),{dataset:{view}}));
const ctx={window,Route,RailMotion,LocalLine,DrivingGuide,trafficAt,opts:{weather:'clear',cabin:'desk'},replay:null,routePlan:null,
  powerPrep:{ready:true},stationSession:null,lite:true,active:'vb',view:'cab',scene:'drive',paused:false,dirty:false,
  $:get,$$:()=>buttons,txt(){},notice(){},resize(){},dia:{open:false}};
ctx.addEventListener=(name,fn)=>ctx[name]=fn;
vm.createContext(ctx);
function run(a,b){
 const i=source.indexOf(a),j=source.indexOf(b,i);
 assert(i>=0&&j>i);
 vm.runInContext(source.slice(i,j),ctx,{filename:'app.js'})
}
run('const names=','const dia=');
run('const clip=','const other=');
ctx.loopX=window.loopX;
run('function setView(','function switchTrain(');
run('function camera(','function cue(');
run("addEventListener('keydown'","document.addEventListener('visibilitychange'");
let checks=0;
const check=(condition,label)=>{assert(condition,label);checks++};
const key=key=>ctx.keydown({key,preventDefault(){}});
const local=new LocalJourney().snapshot(),intercity=new Journey().snapshot(),kelve=new Sim().snapshot();
const portrait=get('portrait');
portrait.onclick();
check(ctx.view==='portrait'&&portrait['aria-pressed']==='true','menu selects portrait');
check(get('view').lastElementChild.textContent==='Train portrait','selected title');
const ratios=[[309,900],[412,915],[360,800],[768,1024],[900,500],[1440,900]];
for(const [width,height] of ratios){
 Object.assign(ctx,{innerWidth:width,innerHeight:height});
 for(const [state,id,km] of [[local,'vb',0],[local,'vb',.25],[local,'vb',10.7],[intercity,'vb',0],
   [intercity,'vb',11.85],[intercity,'vb',30],[intercity,'vb',163],[kelve,'gj',78.06],[kelve,'vb',78.7]]){
   ctx.active=id;
   const car=state[id];car.s=(km-78)*1000;
   const road=id==='gj'?loopX:state.local?LocalLine.road:state.journey?Alignment.x:()=>0;
   const x=road(car.s),elevation=state.local?.42:0;
   for(const hand of [-1,1]){
     get(hand===-1?'rotateLeft':'rotateRight').onclick();
     const {eye,aim,fov}=ctx.camera(state);
     check(Math.sign(eye[0]-x)===hand&&eye[2]<-car.s-6,'offset forward from selected train');
     const [dx,dy,dz]=aim.map((q,i)=>q-eye[i]);
     const d=Math.hypot(dx,dy,dz),horizontal=Math.hypot(dx,dz);
     const L=Math.tan(fov*Math.PI/360);
     for(const side of [-1,1])for(const y of [.11,4.22]){
       const a=x+1.65*side-eye[0],b=y+elevation-eye[1],c=-car.s-eye[2];
       const depth=(dx*a+dy*b+dz*c)/d;
       const u=(-dz*a+dx*c)/horizontal/(depth*L*width/height);
       const v=(horizontal*b-(dx*a+dz*c)*dy/horizontal)/d/(depth*L);
       check(depth>2&&Math.abs(u)<.97&&Math.abs(v)<.97,'nose inside frame '+[width,height,km,u,v]);
     }
   }
 }
}
const screen=get('viewport'),pointer={pointerId:1,button:0,clientX:120,clientY:190};
get('rotateLeft').onclick();
screen.onpointerdown(pointer);
screen.onpointermove({...pointer,clientX:560,clientY:250});
screen.onpointerup(pointer);
const moved=ctx.camera(kelve);
check(ctx.view==='portrait'&&moved.eye[0]>0&&moved.eye[1]>3.1,'drag side and height');
screen.onwheel({deltaY:-160,preventDefault(){}});
check(ctx.camera(kelve).fov<moved.fov,'scroll zoom');
key('4');check(ctx.view==='cab'&&portrait['aria-pressed']==='false','restore cab');
key('4');check(ctx.view==='portrait'&&ctx.camera(kelve).eye[0]<0,'keyboard resets portrait');
get('centerView').onclick();check(ctx.view==='cab','one tap to cab');
console.log({checks});
