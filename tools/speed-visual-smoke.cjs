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
 const sim=new Journey(),plan=RouteEdit.plan(sim,'journey'),g=RouteEdit.prepare(plan,false);
 const c=createCanvas(800,480),r=createFallbackRenderer(c);r.resize(800,480,1);
 const start=g.map((47-78)*1000),t0=2000,seconds=2,fps=15;
 for(const view of ['cab','chase']){
  for(const speed of [65,160]){
   const v=speed/3.6;let last=null;
   for(let i=0;i<fps*seconds;i++){
    const elapsed=i/fps,at=g.unmap(start+v*elapsed),x=Alignment.x(at),snap=sim.snapshot(),cue=RailMotion.cue(v),state={...snap,vb:{...snap.vb,s:at,v},gj:{...snap.gj},t:t0+elapsed,trafficTime:t0+elapsed};
    const eye=view==='cab'?[x-.48,2.66,-at+.75]:[x+3.9,6.55-1.35*cue,-at-23];
    const aim=view==='cab'?[eye[0],eye[1]-1.55-1.1*cue,eye[2]-15]:[x,1.55,-at+4];
    const f={state,active:'vb',view,eye,aim,fov:view==='cab'?58+6*cue:43+5*cue,weather:'clear',lite:true,traffic:[],light:1,pantograph:1};
    const visual=RouteEdit.visual(f,plan);r.render(visual);
    if(last!=null)assert(Math.abs((last-visual.eye[2])-v/fps)<.015);
    last=visual.eye[2];
    const b=c.toBuffer('image/png');assert(b.length>20000);
    fs.writeFileSync(path.join(output,view+'-'+speed+'-'+String(i).padStart(3,'0')+'.png'),b);
    if(i===0){const w=createWorld(createCanvas(800,480),true,g);w.resize(800,480,1);w.render(visual);w.dispose()}
   }
   console.log(view,speed,'km/h',fps*seconds,'frames, physical travel',v*seconds,'metres');
  }
 }
 r.dispose();console.log('finite 3D frames',worldFrames)
})().catch(e=>{console.error(e);process.exitCode=1});
