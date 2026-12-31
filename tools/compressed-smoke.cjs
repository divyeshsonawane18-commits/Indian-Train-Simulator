const fs=require('fs'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),output=process.argv[2]||'/tmp/railpilot-compressed';
fs.mkdirSync(output,{recursive:true});
global.window=global;global.document={createElement:()=>createCanvas(1,1)};global.Image=class extends Image{set src(name){try{super.src=fs.readFileSync(path.join(root,name))}catch(e){this.onerror?.(e)}}};
global.loopX=s=>{const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};return -5.6*smooth(s/130)*smooth((1100-s)/130)};
global.THREE=require(root+'/three.min.js');
for(const f of ['route','station-layouts','station-finish','power-prep','alignment','sim','journey','blender-mumbai-data','blender-mumbai','meshy/kiosk-data','meshy-kiosk','trains','world','fallback','corridor','local','station-ops','station-art','route-edit'])require(root+'/'+f+'.js');
(async()=>{
 await Promise.all([sceneryReady,rollingStockReady,stationArtReady,meshyKioskReady]);
 const c=createCanvas(1100,760),r=createFallbackRenderer(c);r.resize(1100,760,1);
 for(const local of [true,false]){
   const sim=local?new LocalJourney():new Journey(),stops=local?LocalLine.stops:Route.stops;
   for(const rate of (process.env.QA_QUICK?[32]:[4,8,16,32])){
     for(const [label,s] of [['origin',stops[0].s],['moving',(stops[0].s+stops[1].s)/2],['first',stops[1].s],['destination',stops.at(-1).s]]){
       const snap=sim.snapshot(),state={...snap,vb:{...snap.vb,s,v:label==='moving'?15:0},gj:{...snap.gj}},x=local?LocalLine.road(s):Alignment.x(s);
       const f={state,active:'vb',view:'cab',eye:[x-.48,local?3.08:2.66,-s+1.65],aim:[x-.48,local?.42:0,-s-32],fov:66,weather:'clear',lite:true,traffic:trafficAt(state),light:1,pantograph:1};
       const visual=RouteEdit.visual(f,{rate});assert.equal(visual.state.vb.s,s/rate);assert(Math.abs((visual.eye[2]-visual.aim[2])-(f.eye[2]-f.aim[2]))<1e-8);r.render(visual);
       const b=c.toBuffer('image/png');assert(b.length>20000);
       if(rate>=16)fs.writeFileSync(path.join(output,(local?'local':'vb')+'-'+rate+'-'+label+'.png'),b);
       console.log(local?'local':'VB',rate,label,b.length);
       if(label==='origin'){
         const platform=RouteEdit.visual({...f,view:'platform',platformStation:stops[0],eye:[x-4.6,2.72,-s+39],aim:[x,2,-s+16],pantograph:0},{rate});
         assert(Math.abs(-platform.eye[2]-platform.state.vb.s)<80,'platform camera anchored to player');assert.equal(platform.compressed.route.nearest(platform.state.vb.s).code,stops[0].code);r.render(platform);const png=c.toBuffer('image/png');assert(png.length>20000);
         fs.writeFileSync(path.join(output,(local?'local':'vb')+'-'+rate+'-platform.png'),png);
       }
     }
   }
 }
 r.dispose()
})().catch(e=>{console.error(e);process.exitCode=1});
