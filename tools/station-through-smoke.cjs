'use strict';
const fs=require('fs'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),output=process.argv[2]||'/tmp/railpilot-speed-qa';
fs.mkdirSync(output,{recursive:true});
global.window=global;global.document={createElement:()=>createCanvas(1,1)};global.Image=class extends Image{set src(name){try{super.src=fs.readFileSync(path.join(root,name))}catch(e){this.onerror?.(e)}}};
global.loopX=s=>{const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};return -5.6*smooth(s/130)*smooth((1100-s)/130)};
global.THREE=require(root+'/three.min.js');
let worldFrames=0;
THREE.WebGLRenderer=class {render(scene,camera){scene.updateMatrixWorld(true);assert(camera.position.toArray().every(Number.isFinite));scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));worldFrames++}setPixelRatio(){}setSize(){}dispose(){}};
for(const f of ['route','station-layouts','station-finish','power-prep','alignment','sim','journey','blender-mumbai-data','blender-mumbai','meshy/kiosk-data','meshy-kiosk','trains','world','fallback','corridor','local','station-ops','station-art','route-edit'])require(root+'/'+f+'.js');
(async()=>{LocalLine.useLimited();await Promise.all([sceneryReady,rollingStockReady,stationArtReady,meshyKioskReady]);
 for(const local of [false,true]){
 const sim=local?new LocalJourney():new Journey(),plan=RouteEdit.plan(sim,'journey'),g=RouteEdit.prepare(plan,local);
 const c=createCanvas(960,600),r=createFallbackRenderer(c);r.resize(960,600,1);
 const w=createWorld(createCanvas(960,600),true,g);w.resize(960,600,1);
 for(const code of ['DDR','BA','ADH']){
 const st=g.compact.find(p=>p.code===code);
 for(const d of [-220,-140,-50,10]){
 const at=g.unmap(st.s+d),x=local?LocalLine.road(at):Alignment.x(at),v=84/3.6,snap=sim.snapshot();
 const state={...snap,vb:{...snap.vb,s:at,v},t:500,trafficTime:500};
 const f={state,active:'vb',view:'cab',eye:[x-.48,local?3.08:2.66,-at+.75],aim:[x-.48,-.65,-at-15],fov:66,weather:'clear',lite:true,traffic:[],light:1,pantograph:1};
 const visual=RouteEdit.visual(f,plan);r.render(visual);w.render(visual);
 const b=c.toBuffer('image/png');assert(b.length>20000);fs.writeFileSync(path.join(output,(local?'local':'vb')+'-'+code+'-'+d+'.png'),b);
 console.log(local?'local':'VB',code,d,b.length);
 }}
 r.dispose();w.dispose();
 }console.log('finite 3D frames',worldFrames)
})().catch(e=>{console.error(e);process.exitCode=1});
