// Exercise the real 3D mesh build/streaming without needing a GPU in CI.
// The renderer stub verifies finite world transforms and generated geometry.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist');
global.window=global;global.document={createElement:()=>createCanvas(1,1)};global.Image=class extends Image{set src(name){try{super.src=fs.readFileSync(path.join(root,name))}catch(e){this.onerror?.(e)}}};
global.loopX=s=>{const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};return -5.6*smooth(s/130)*smooth((1100-s)/130)};
global.THREE=require(root+'/three.min.js');
let frames=0;
THREE.WebGLRenderer=class {render(scene,camera){scene.updateMatrixWorld(true);assert(camera.position.toArray().every(Number.isFinite));let meshes=0;scene.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite),'finite matrix');if(o.isMesh){meshes++;const a=o.geometry.attributes.position;assert(a&&a.count>0)}});assert(meshes>30);frames++;}setPixelRatio(){} setSize(){} dispose(){}};
for(const f of ['route','station-layouts','station-finish','power-prep','alignment','sim','journey','blender-mumbai-data','blender-mumbai','meshy/kiosk-data','meshy-kiosk','trains','world','fallback','corridor','local','station-ops','station-art','route-edit'])require(root+'/'+f+'.js');
(async()=>{LocalLine.useLimited();await Promise.all([sceneryReady,rollingStockReady,stationArtReady,meshyKioskReady]);for(const local of [false,true]){
 const sim=local?new LocalJourney():new Journey(),plan=RouteEdit.plan(sim,'journey'),g=RouteEdit.prepare(plan,local),r=createWorld(createCanvas(1000,640),true,g);
 r.resize(1000,640,1);const locations=g.compact.flatMap((p,i)=>[g.route.km(p.s),...(i?[g.route.km((p.from+g.compact[i-1].to)/2)]:[])]);
 for(const km of locations){let s=(km-78)*1000,x=local?LocalLine.road(s):Alignment.x(s),state=sim.snapshot();state.vb={...state.vb,s,v:20};state.t=(km+5)*60;state.trafficTime=state.t;let f={state,active:'vb',view:'cab',eye:[x-.48,local?3.08:2.66,-s+1.65],aim:[x-.48,-1.1,-s-32],fov:66,weather:'clear',traffic:trafficAt(state,true),light:1,pantograph:1};r.render(RouteEdit.visual(f,plan));console.log(local?'local':'VB',km)}
 r.dispose();
 }console.log('3D streamed scene builds',frames)
})().catch(e=>{console.error(e);process.exitCode=1});
