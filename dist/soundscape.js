/*
 * Media playback mixer. All sounds here are local pre-rendered effects.
 * The listener is at the chosen camera. A passing train is a moving line
 * between its nose and tail, with separate edge transients and axle groups.
 */
(function(){
 'use strict';
 const rain=new Audio('monsoon.mp3');rain.loop=true;rain.volume=0;
 const wheels=new Audio('wheels.mp3'),wake=new Audio('wake.mp3'),wave=new Audio('envelope.mp3');
 const joints=[new Audio('frog.mp3'),new Audio('frog.mp3')];
 const distant=new Audio('airhorn-high.mp3');
 const oneShots=[wake,wave,distant,...joints],all=[wheels,rain,...oneShots];
 wheels.loop=true;wheels.volume=0;
 all.forEach(a=>{a.preload='auto';a.preservesPitch=false});
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),ramp=x=>Math.min(1,Math.max(0,x));
 const voices=new Map(),hist=new Map();
 let ctx,opened=false,past=-1,lastKey='',lastTravel=0,lastEye=0,deck=0,dragging=false;
 // Plain media playback still works without Web Audio routing.
 function connect(audio,bus,filter){
   const source=ctx.createMediaElementSource(audio);
   const pan=ctx.createStereoPanner(),gain=ctx.createGain();
   const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=filter;low.Q.value=.2;
   source.connect(low);low.connect(pan);pan.connect(gain);gain.connect(bus);
   voices.set(audio,{pan:pan.pan,level:gain.gain,low:low.frequency})
 }
 function start(sources){
   if(!opened){
     opened=true;
     try{
       const AC=window.AudioContext||window.webkitAudioContext;
       if(AC){
         ctx=new AC();
         if(ctx.createStereoPanner){
           const master=ctx.createDynamicsCompressor();
           master.threshold.value=-12;master.knee.value=11;master.ratio.value=4;master.attack.value=.008;master.release.value=.19;
           master.connect(ctx.destination);
           for(const musicless of [...all,...sources])connect(musicless,master,15500)
         }
       }
     }catch(e){/* use the direct audio element path */}
   }
   if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
   wheels.play().catch(()=>{});
   if(typeof opts!=='undefined'&&opts.weather==='rain')rain.play().catch(()=>{});
   else rain.pause()
 }
 function stop(){for(const audio of all)audio.pause();hist.clear();past=-1;wheels.volume=0}
 function pan(audio,amount,cut=15000){
   const v=voices.get(audio);if(!v)return;
   v.pan.setTargetAtTime(clamp(amount,-1,1),ctx.currentTime,.045);
   v.low.setTargetAtTime(cut,ctx.currentTime,.06)
 }
 function hit(audio,volume,rate,offset,cut,seek=0){
   if(volume<.02)return;
   audio.volume=clamp(volume,0,.94);audio.playbackRate=clamp(rate,.55,2.4);
   pan(audio,offset,cut);
   audio.currentTime=Math.max(0,seek);
   audio.play().catch(()=>{})
 }
 function reset(){hist.clear();past=-1;lastKey='';deck=0;lastEye=0;dragging=false}
 function frame(f,rolling,passage,platform,brake,ratio,visual=f){
   const {state:s,eye,aim,view,active}=f,car=s[active],cab=view==='cab'||view==='passenger'||view==='interior';
   rain.volume=f.weather==='rain'?(view==='cab'?.58:cab?.69:.87):0;
   if(f.weather==='rain')pan(rain,0,view==='cab'?5100:cab?7600:15500);
   const pos=-eye[2],px=eye[0],align=s.journey&&window.Alignment;
   const front=eye[2]-aim[2],right=aim[0]-px,len=Math.hypot(front,right)||1;
   const side=(x,z,d)=>clamp((x*front-z*right)/len/d,-1,1);
   const own=s.local?LocalLine.road(car.s):active==='vb'?(align?align.x(car.s):0):window.loopX(car.s);
   const key=active+':'+view;
   let dt=s.t-past,resetFrame=dt<0||dt>5||past<0||key!==lastKey||Math.abs(car.s-lastTravel)>215||Math.abs(pos-lastEye)>215;
   if(resetFrame){
     for(const a of oneShots)a.pause();
     hist.clear();deck=0;dragging=car.a<-.25;
   }
   const speed=car.v,trackside=view==='track'||view==='platform',velocity=trackside?0:speed;
   const services=f.traffic.slice();
   if(!s.journey||s.canSwitch){
     const id=active==='vb'?'gj':'vb',c=s[id];
     services.push({...c,id,kind:id,x:id==='gj'?window.loopX(c.s):0,dir:1})
   }
   if(trackside)services.push({...car,id:'own',kind:s.local?'emu':active,x:own,dir:1});
   let total=0,xpan=0,noiseSpeed=0,peak=0,group=0,guard=0;
   const rate=clamp(ratio,.18,6),cut=cab?5200:15500;
   for(const c of services){
     const delta=c.s-pos,dir=c.dir,span=c.length;
     // Use the nearest coach for lateral sound, even if the lead cab has
     // already left the platform fan or passed a switch.
     const at=c.s-dir*clamp(dir*delta,0,span);
     const x=align&&c.family?window.runningPath(c)(at):
       c.id==='own'&&s.local?LocalLine.road(at):c.id==='own'&&align&&active==='vb'?align.x(at):
       c.x+(align&&c.kind==='freight'&&c.id?.startsWith('dfc')?align.outerShift(at):0);
     const dx=x-px;
     const far=delta-span*dir;
     const id=c.id+':'+c.kind,old=hist.get(id);
     const lead=delta*dir,rel=c.v-dir*velocity;
     const z=lead<0?delta:lead>span?far:0;
     const cross=Math.max(3.6,Math.hypot(dx,eye[1]-2.2)),dist=Math.hypot(cross,z);
     const localpan=side(dx,z,dist)*.86;
     if(dist>280){hist.delete(id);continue}
     const magnitude=ramp((c.v+.62*Math.abs(rel))/39);
     const energy=Math.pow(6.1/Math.max(5.1,dist),.69)*magnitude;
     const step=c.kind==='freight'?15.28:c.kind==='emu'?22:c.kind==='vb'?24:23.84;
     const lateral=side(dx,0,cross)*.85;
     const leading=lead<0?1:lead>span?-1:0;
     // Fade each end by distance, then vary the passing sound by coach and
     // bogie spacing. A stationary coach does not produce traction noise.
     const run=(lead+step*2)/step;
     const gap=Math.abs(run-Math.round(run));
     const cluster=Math.max(0,1-Math.abs(gap-.12)*8);
     const weight=energy*(.8+.2*cluster);
     total+=weight*weight;
     if(weight>peak){
       peak=weight;xpan=localpan;group=cluster;
       noiseSpeed=(.68+.0095*Math.abs(rel))*(343/(343-leading*clamp(rel,-66,66)));
       guard=c.kind==='freight'?.7:1
     }
     const speedZ=Math.abs(rel)*rate;
     if(old&&speedZ>6&&Math.abs(lead-old.lead)<220){
       const ahead=rel>0?-lead:lead-span;
       const lastAhead=rel>0?-old.lead:old.lead-span;
       const t=ahead/speedZ,prev=lastAhead/speedZ;
       const power=Math.min(.93,1.08*magnitude*Math.pow(5.8/Math.max(cross,5.8),.85));
       // The loudest wheel impact is 2.24 s into the pass recording.
       const shift=clamp(Math.max(.78,speedZ/35),.78,1.68);
       if(t<=2.24/shift&&prev>2.24/shift&&power>.22){
         hit(wake,power*(cab?.72:.88),shift,lateral,cut,Math.max(0,2.24-t*shift))
       }
       if(t<=.51/shift&&prev>.51/shift&&power>.14){
         hit(wave,power,shift,lateral,cut,Math.max(0,.51-t*shift))
       }
       // The approaching Vande Bharat sounds across the platform before
       // its wheels are audible. This voice never steals the player's horn.
       if(c.kind==='vb'&&lead>=-209&&old.lead< -209&&rel>12&&(trackside?Math.abs(pos-870)<1:active==='gj')){
         hit(distant,cab?.29:.5,1.065,localpan,cab?1880:3150)
       }
       const end=t+span/speedZ;
       if(end<.49&&prev+span/speedZ>=.49&&power>.22)hit(wave,power*.64,.89,lateral,cut,.08)
     }
     hist.set(id,{lead})
   }
   // Ease changes between visible consists. No ramp through a seek or jump.
   const target=Math.min(1,Math.sqrt(total));
   deck=resetFrame?target:deck+(target-deck)*Math.min(1,Math.abs(dt)/(rate*.092));
   const roll=ramp(speed/45),near=trackside?0:view==='corridor'?.52:1;
   const river=window.Route.bridge(car.s);
   const fast=ramp((speed-20)/24.45);
   rolling.volume=s.local?Math.min(.72,near*(.54*roll+(river?.12*roll:0))):Math.min(.78,near*(.045+.48*roll+.20*fast*fast+(river?.11*roll:0)));
   rolling.playbackRate=clamp(.60+speed*.028+.24*fast,.60,2.1);
   passage.volume=Math.min(.77,deck*(cab?.62:.75));
   passage.playbackRate=clamp(noiseSpeed||1,.63,1.64);
   wheels.volume=Math.min(.85,(s.local?.11:.19)*near*roll+deck*(.42+.13*group));
   wheels.playbackRate=clamp(peak>.14?noiseSpeed*guard:.58+.027*speed,.55,1.82);
   pan(wheels,xpan*.86,cut);pan(passage,xpan,cut);pan(rolling,0,cab?(s.local?4500:2400+speed*85+fast*1800):9200);
   const vz=-visual.eye[2],places=visual.compressed?.compact??(s.local?LocalLine.stops:Route.places);
   let stationDistance=Infinity;for(const p of places)stationDistance=Math.min(stationDistance,Math.max((p.from??p.s-425)-vz,vz-(p.to??p.s+50),0));
   platform.volume=(f.inside||view==="passenger"||view==="interior"?0:cab?.26:.55)*ramp(1-stationDistance/115);
   pan(platform,0,cab?2600:7800);
   if(!resetFrame&&car.auto&&!dragging&&car.a<-.30&&speed>1.5)hit(brake,.24,.94,0,6600);
   if(car.a<-.3)dragging=true;if(car.a>-.05)dragging=false;
   if(!resetFrame&&speed>.8&&near>.1){
     const moves=s.local?[]:active==='gj'?[{from:0,to:130},{from:970,to:1100}]:(align?align.moves:[]);
     if(s.local){
       // Front and rear bogies resonate over expansion joints at each bridge.
       for(const b of Route.bridges){
         if(car.s<b.start||lastTravel>b.end+20)continue;
         for(const j of [b.start,b.end]){
           for(const [i,axle] of [2.6,19.4].entries()){
             if(lastTravel<j+axle&&car.s>=j+axle)hit(joints[i],i?.35:.51,.76+.013*speed,i?.14:-.15,4900,.07)
           }
         }
       }
     }
     for(const m of moves){
       const frog=m.from+(m.to-m.from)*(m.entering?.31:.69);
       for(const [i,axle] of [3,19].entries()){
         const p=frog+axle;
         if(lastTravel<p&&car.s>=p)hit(joints[i],i?.47:.68,.82+.012*speed,i?.22:-.2,6900,.08)
       }
     }
   }
   lastKey=key;past=s.t;lastTravel=car.s;lastEye=pos;
 }
 window.CorridorSound={start,stop,reset,frame,get context(){return ctx}}
})();
