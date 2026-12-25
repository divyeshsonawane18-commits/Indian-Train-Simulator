// The PA is a stationary source outside the train. No journey messages,
// station names, dispatch calls or voices in the seat and aisle cameras.
window.PlatformPA=(()=>{
 'use strict';
 const clips=['line','footbridge','pass','arrive'];
 const played=new Set(),samples=new Map();
 let enabled=false,active=null,ctx=null;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const file=code=>'pa/'+code+'.mp3';

 // Use the engine's gesture-unlocked context, including on phones where
 // volume on HTMLAudioElement can be read-only. Decode these short clips
 // just once. The simulation rate never changes their pitch or duration.
 function prepare(){
   const bus=window.CorridorSound?.context;
   if(!bus||ctx||!bus.decodeAudioData||typeof fetch!=='function')return;
   ctx=bus;
   for(const code of clips){
     fetch(file(code)).then(res=>{
       if(!res.ok)throw Error('PA sample missing');
       return res.arrayBuffer()
     }).then(bytes=>ctx.decodeAudioData(bytes))
       .then(buffer=>samples.set(code,buffer)).catch(()=>{ /* use media fallback */ })
   }
 }
 function stop(){
   if(!active)return;
   const old=active;active=null;
   if(old.source){
     old.gain.gain.cancelScheduledValues(ctx.currentTime);
     old.gain.gain.value=0;
     old.source.stop()
   }else old.audio.pause()
 }
 function enable(on){
   enabled=!!on;
   if(!enabled)stop()
 }
 function reset(sim,resume,on){
   stop();played.clear();enable(sim.journey&&on)
 }
 function start(p,code,radius){
   const call={p,radius},buffer=samples.get(code);
   const finish=()=>{if(active===call)active=null};
   active=call;played.add(p.code);
   if(buffer&&ctx.state==='running'){
     const source=call.source=ctx.createBufferSource(),gain=call.gain=ctx.createGain();
     const filter=call.filter=ctx.createBiquadFilter();
     filter.type='lowpass';filter.Q.value=.3;
     gain.gain.value=0;source.buffer=buffer;
     source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);
     source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();finish()};
     const skip=code==='footbridge' ? .6 : 0;
     call.end=ctx.currentTime+buffer.duration-skip;
     source.start(0,skip)
   }else{
     const audio=call.audio=new Audio();
     audio.src=file(code);audio.playbackRate=1;audio.volume=0;
     // Never fall back to a full-volume announcement.
     if(audio.volume!==0){finish();return}
     audio.onended=finish;audio.play().catch(finish)
   }
 }
 function frame(f,rate=1){
   const {state:s,view}=f,car=s[f.active||'vb'];
   if(!enabled||!s.journey)return stop();
   prepare();
   if(f.inside||view==='passenger'||view==='interior'||f.stationOps||
      s.dwell||s.done||!car||!Number.isFinite(car.s)||car.v<.4)return stop();

   // In the route model each platform spans -425 to +50 m from its marker.
   // Listen near its middle. A static camera on a distant platform must
   // never receive messages from a station the train passes elsewhere.
   const p=Route.nearest(car.s+185),offset=car.s-p.s+185;
   const observer=-f.eye?.[2];
   const listener=Number.isFinite(observer)?observer:car.s;
   const distance=Math.abs(listener-p.s+185);
   if(active&&active.p!==p)stop();
   if(p.code==='MMCT'||distance>=360)return stop();
   if(!active){
     if(played.has(p.code)||offset>0)return;
     // Allow for compressed travel but keep the source at this platform.
     const radius=Math.max(10,Math.min(235,car.v*rate*3.35));
     if(offset<=-radius)return;
     const i=Route.places.indexOf(p);
     let code=i%2?'line':'footbridge';
     if(!s.local&&!p.stop&&i%3===1)code='pass';
     if(s.local&&p.code!=='VR'&&i%3===0)code='arrive';
     start(p,code,radius);
     if(!active)return
   }
   const stopping=s.local||p.stop;
   const reach=stopping&&offset>0?Math.min(active.radius,172):active.radius;
   const d=Math.abs(offset)/reach;
   if(d>=1)return stop();
   const cab=view==='cab',peak=cab ? .059 : view==='platform' ? .108 : .086;
   const remain=active.source?active.end-ctx.currentTime:active.audio.duration-active.audio.currentTime;
   const clipTail=Number.isFinite(remain)?ease(remain/1.2):1;
   const volume=peak*clipTail*ease((1-d)*1.45)*ease((360-distance)/190)*ease(car.v/4);
   if(active.gain){
     active.filter.frequency.setTargetAtTime(cab?1750:3100,ctx.currentTime,.06);
     active.gain.gain.setTargetAtTime(volume,ctx.currentTime,.045)
   }else active.audio.volume=volume
 }
 return {reset,enable,frame,get speaking(){return enabled&&!!active}}
})();
