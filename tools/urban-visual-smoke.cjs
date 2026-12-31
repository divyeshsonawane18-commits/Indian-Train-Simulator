const fs=require('fs'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),output=process.argv[2]||'/tmp/railpilot-compressed';
fs.mkdirSync(output,{recursive:true});
global.window=global;global.document={createElement:()=>createCanvas(1,1)};global.Image=class extends Image{set src(name){try{super.src=fs.readFileSync(path.join(root,name))}catch(e){this.onerror?.(e)}}};
global.loopX=s=>{const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};return -5.6*smooth(s/130)*smooth((1100-s)/130)};
global.THREE=require(root+'/three.min.js');
for(const f of ['route','station-layouts','station-finish','power-prep','alignment','sim','journey','blender-mumbai-data','blender-mumbai','meshy/kiosk-data','meshy-kiosk','trains','world','fallback','corridor','local','station-ops','station-art','route-edit'])require(root+'/'+f+'.js');
(async()=>{LocalLine.useLimited();
 await Promise.all([sceneryReady,rollingStockReady,stationArtReady,meshyKioskReady]);
 const c=createCanvas(1536,954),r=createFallbackRenderer(c);r.resize(1536,954,1);
 for(const local of [false,true])for(const rate of (process.env.QA_FIXED?[local?4.5:8]:process.env.QA_QUICK?[8]:[4,8,16,32])){
   const sim=local?new LocalJourney():new Journey(),snap=sim.snapshot();
   for(const [km,t] of (process.env.QA_FIXED?(local?[[-4.48,360],[-2.2,440],[0,1080],[3,1250],[6,1500],[11,1860],[30,3480],[56,5640]]:[[0,0],[3,240],[6,394],[9,550],[11,600],[30,1380],[78.71,3400],[170,6780],[263,11100]]):[[2,183],[3,234],[3.6,260],[6,394],[9.2,550],[10,572],[11.1,600]])){
     const s=(km-78)*1000,x=local?LocalLine.road(s):Alignment.x(s),v=84/3.6;
     const state={...snap,t,trafficTime:t,vb:{...snap.vb,s,v},gj:{...snap.gj}};
     const f={state,active:'vb',view:'cab',eye:[x-.48,local?3.08:2.66,-s+1.65],aim:[x-.48,local?-.7:-1.1,-s-32],fov:66,weather:'clear',lite:true,traffic:trafficAt(state,!!process.env.QA_FIXED),light:1,pantograph:1};
     const visual=RouteEdit.visual(f,process.env.QA_FIXED?RouteEdit.plan(f.state,"journey"):{rate});r.render(visual);
     const b=c.toBuffer('image/png');assert(b.length>20000);
     fs.writeFileSync(path.join(output,(local?'local':'vb')+'-'+rate+'-'+km+'.png'),b);
     console.log(local?'local':'VB',rate,km,b.length);
   }
 }
 r.dispose()
})().catch(e=>{console.error(e);process.exitCode=1});
