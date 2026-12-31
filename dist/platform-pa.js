// Stationary platform PA: use the rendered station footprint, not compressed clock time.
window.PlatformPA=(()=>{
 'use strict';
 const clips=['line','footbridge','pass','arrive'],played=new Set(),samples=new Map();
 let enabled=false,active=null,ctx=null;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const file=code=>'pa/'+code+'.mp3';
 function prepare(){
   const bus=window.CorridorSound?.context;
   if(!bus||ctx||!bus.decodeAudioData||typeof fetch!=='function')return;
   ctx=bus;
   for(const code of clips)fetch(file(code)).then(r=>{if(!r.ok)throw Error('PA sample missing');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>samples.set(code,b)).catch(()=>{});
 }
 function stop(){
   if(!active)return;
   const old=active;active=null;
   if(old.source){old.gain.gain.cancelScheduledValues(ctx.currentTime);old.gain.gain.value=0;try{old.source.stop()}catch{}}
   else old.audio.pause();
 }
 function enable(on){enabled=!!on;if(!enabled)stop()}
 function reset(sim,resume,on){stop();played.clear();enable(sim.journey&&on)}
 function start(p,code){
   const call={p},buffer=samples.get(code);active=call;
   const finish=()=>{if(active===call)active=null};
   if(buffer&&ctx.state==='running'){
     const source=call.source=ctx.createBufferSource(),gain=call.gain=ctx.createGain(),filter=call.filter=ctx.createBiquadFilter();
     filter.type='lowpass';filter.Q.value=.3;gain.gain.value=0;source.buffer=buffer;
     source.connect(filter);filter.connect(gain);
     if(ctx.createStereoPanner){call.pan=ctx.createStereoPanner();gain.connect(call.pan);call.pan.connect(ctx.destination)}else gain.connect(ctx.destination);
     source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();call.pan?.disconnect();finish()};
     call.end=ctx.currentTime+buffer.duration;
     source.start(0,0);played.add(p.code);
   }else{
     const audio=call.audio=new Audio();audio.src=file(code);audio.playbackRate=1;audio.volume=.08;
     if(audio.volume!==.08){finish();return}
     audio.onended=finish;
     played.add(p.code);audio.play().catch(()=>{played.delete(p.code);finish()});
   }
 }
 const footprint=(p)=>[p.from??p.s-425,p.to??p.s+50];
 const distance=(p,z)=>{const [a,b]=footprint(p);return Math.max(a-z,z-b,0)};
 function frame(f){
   const {state:s,view}=f,car=s[f.active||'vb'];
   if(!enabled||!s.journey)return stop();
   prepare();
   if(f.inside||view==='passenger'||view==='interior'||!car)return stop();
   const z=Number.isFinite(-f.eye?.[2])?-f.eye[2]:car.s;
   const places=f.compressed?.compact??(s.local?LocalLine.stops:Route.places);
   let p=null,nearest=Infinity;
   for(const q of places){const d=distance(q,z);if(d<nearest){nearest=d;p=q}}
   if(!p||nearest>=115||Math.abs(z-car.s)>650)return stop();
   if(active&&active.p.code!==p.code)stop();
   if(!active){
     if(played.has(p.code)||z>footprint(p)[1]+8)return;
     const i=places.indexOf(p),code=!s.local&&!p.stop?'pass':i%3===0?'arrive':i%3===1?'line':'footbridge';
     start(p,code);if(!active)return;
   }
   const cab=view==='cab',peak=cab?.28:view==='platform'?.55:.40;
   const [a,b]=footprint(p),centre=(a+b)/2;
   const along=1-.25*Math.min(1,Math.abs(z-centre)/Math.max(30,(b-a)/2));
   const remain=active.source?active.end-ctx.currentTime:active.audio.duration-active.audio.currentTime;
   const volume=peak*ease(1-nearest/115)*along*(Number.isFinite(remain)?ease(remain/0.8):1);
   if(active.gain){
     active.filter.frequency.setTargetAtTime(cab?2300:4200,ctx.currentTime,.06);
     active.gain.gain.setTargetAtTime(volume,ctx.currentTime,.045);
     if(active.pan&&f.eye&&p.faces?.length){const face=p.faces.reduce((best,q)=>Math.abs(q[0]-f.eye[0])<Math.abs(best[0]-f.eye[0])?q:best);active.pan.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,(face[0]-f.eye[0])/22)),ctx.currentTime,.12)}
   }else active.audio.volume=volume;
 }
 return {reset,enable,frame,get speaking(){return enabled&&!!active},get station(){return active?.p.code??null}}
})();
