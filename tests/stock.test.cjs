// Exercise the actual three.js buffers. The optional system canvas runs a
// pixel check in addition to the portable geometry checks on regular Node.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
let canvas;
try{canvas=require('@napi-rs/canvas')}catch{}
global.window=global;global.THREE=require('../dist/three.min.js');
const noop=()=>{},gradient={addColorStop:noop};
function fallback(){
 const g=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(a,b)=>a[b]??noop});
 return {getContext:()=>g}
}
global.document={createElement:()=>canvas?canvas.createCanvas(64,64):fallback()};
global.Image=class{
 constructor(){if(canvas)return new Native()}
 set src(src){this.width=1;this.height=1;this.onload()}
};
class Native extends (canvas?.Image||class{}){
 set src(src){super.src=fs.readFileSync(path.join(root,src))}
}
let checks=0;
function check(v,why){assert(v,why);checks++}
require('../dist/trains.js');
(async()=>{
 await rollingStockReady;
 check(WRStock.front&&WRStock.body,'load both plates');
 for(const name of ['wr-cab.webp','wr-coach.webp']){
   const data=fs.readFileSync(path.join(root,name));
   check(data.subarray(8,12).toString()==='WEBP'&&data.length>50000,'WebP stock asset');
 }
 const atlas=railTrainAtlas('emu');
 check(atlas.width===2048&&atlas.height===512,'high-detail canvas side');
 if(canvas){
   const g=atlas.getContext('2d'),pixel=(x,y)=>g.getImageData(x,y,1,1).data;
   for(const at of WRStock.doors){
     const x=WRStock.toUV(at);
     assert(pixel(x-28,137)[0]<100&&pixel(x+26,138)[0]<100,'open door interior');
     assert(pixel(x+62,74)[0]<115,'door edge recessed');
   }
   assert(pixel(1430,415)[0]>pixel(1430,415)[1]*1.65,'sliding leaf is magenta');
   const end=canvas.createCanvas(336,386),ctx=end.getContext('2d');
   WRStock.face(ctx,336,386,false,true,true);
   assert(ctx.getImageData(0,0,1,1).data[3]===0,'transparent cab corners');
   assert(ctx.getImageData(170,180,1,1).data[0]>180,'yellow front');
 }
 for(const lite of [true,false]){
   const t=createTrain('emu',12,lite,true),cars=t.group.children.slice(0,12);
   check(t.length===264,'local length');
   const moving=cars.map((car,i)=>car.children.find(m=>m.isMesh&&m.geometry.attributes.position.count===24&&m.geometry.attributes.position.getX(0)*(i===11?1:-1)>1.6));
   check(moving.every(Boolean),'platform side reversed at trailing cab');
   check(moving.every(m=>m.geometry.attributes.color.array.every(v=>v===1)),'neutral paint base');
   for(const open of [0,.25,.75,1,0]){
     t.setDoors(open);t.setPantograph(open);
     t.update(-78000+open*200,x=>22+.9*Math.sin(x*.0029),false,-78000,1,.42,18);
     check(moving.every(m=>m.visible===(open<.995)),'open leaves retract');
     check(moving.every(m=>{
       const p=m.geometry.attributes.position,u=m.geometry.attributes.uv;
       for(let j=0;j<6;j++){
         const p0=p.getZ(j*4),p1=p.getZ(j*4+1);
         if(Math.abs(Math.abs(p0-p1)-.86*(1-open))>1e-5)return false;
         if(Math.abs(Math.abs(u.getX(j*4)-u.getX(j*4+1))-86*(1-open)/2048)>1e-6)return false;
       }
       return true
     }),'steel leaves retract without distorting their paint');
   }
   const inspected=new Set();
   t.group.traverse(m=>{
      if(!m.geometry||inspected.has(m.geometry))return;
      inspected.add(m.geometry);
      for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite),'finite mesh coordinates');
      if(m.geometry.index)assert(m.geometry.index.array.every(v=>v<m.geometry.attributes.position.count),'valid triangles');
   });
   check(inspected.size>=8,'near/far coaches and cab faces');
   const incoming=createTrain('emu',12,lite,false,{id:'up',dir:-1});
   incoming.update(-76400,()=>28.4,false,-76300,-1,.42,20);
   check(incoming.group.children[0].children[0].material!==cars[0].children[0].material,'incoming service sign independent');
 }
 console.log({checks,render:!!canvas})
})().catch(e=>{console.error(e);process.exitCode=1})
