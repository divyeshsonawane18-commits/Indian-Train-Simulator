'use strict';
(()=>{
 const smooth=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)};
 // Metres north along the alignment. The UP line bends around the island.
 window.upX=s=>5.6+6.8*smooth((s+300)/300)*smooth((1400-s)/300);
 // Local traffic uses the Western Line calling patterns of 90097 (all
 // stations from Mumbai Central to Virar) and 90056 (semi-fast to Churchgate).
 // Times rounded to the minute in the published tables anchor the two examples.
 // Sub-minute timing, additional workings, turnbacks and headways are simulated.
 // Direct evaluation of elapsed time preserves all positions across replays.
 const localStops=Route.places.filter(q=>q.km<=56);
 const slowMinutes=[6,9,12,15,18,21,24,27,29,31,34,38,41,43,46,51,54,57,59,63,66,73,78,83,88,94,99,104,110];
 const fastMinutes={VR:-75,NSP:-69,BSR:-63,NIG:-59,BYR:-53,MIRA:-48,DIC:-44,
   BVI:-39,ADH:-22,BA:-12,DDR:-6,MMCT:1,CCG:13};
 function service(id,x,dir,depart,interval,options={}){
   const acc=.79,dec=.87,inverse=.5/acc+.5/dec,span=264;
   const calls=localStops.map((p,i)=>({
     name:p.name,s:p.s+(id==="expressUp"?20:dir===1?-20:-336),dep:depart(p,i)*60
   })).filter(q=>Number.isFinite(q.dep));
   if(dir<0)calls.reverse();
   // Separate traction, cruise and braking phases. Solve for the peak
   // speed which covers this particular inter-station distance on time.
   for(let i=0;i<calls.length;i++){
     const a=calls[i],b=calls[i+1];a.arr=a.dep-24;
     if(!b)continue;
     const duration=b.dep-24-a.dep,d=Math.abs(b.s-a.s);
     const v=2*d/(duration+Math.sqrt(duration*duration-4*inverse*d));
     a.v=v;a.power=v/acc;a.brake=v/dec
   }
   const first=calls[0],last=calls[calls.length-1];
   function position(t){
     if(id==="expressUp"&&t>last.dep)return {s:last.s-dir*0,v:0,at:last.name};
     if(t<first.arr||t>last.dep){
       // Leads into the terminal sidings / adjoining line. No respawns in sight.
       const entry=t<first.arr,q=entry?first:last,a=entry?dec:acc;
       const elapsed=Math.abs(t-(entry?first.arr:last.dep)),v=Math.min(24.4,a*elapsed);
       return {s:q.s+dir*(entry?-1:1)*v*(elapsed-.5*v/a),v,next:entry?q.name:null};
     }
     let i=0;while(t>calls[i].dep)i++;
     const b=calls[i];
     if(t>=b.arr)return {s:b.s,v:0,at:b.name,next:calls[i+1]?.name};
     const a=calls[i-1],dt=t-a.dep,left=b.arr-t;
     if(dt<a.power)return {s:a.s+dir*acc*dt*dt*.5,v:acc*dt,next:b.name};
     if(left<a.brake)return {s:b.s-dir*dec*left*left*.5,v:dec*left,next:b.name};
     return {s:a.s+dir*a.v*(dt-a.power*.5),v:a.v,next:b.name}
   }
   return (at,time)=>{
     // At most one visible consist per rail. Pick the nearest centre, not
     // the nearest departure time, so a stopped train never swaps underneath us.
     const target=at+dir*span*.5;
     let lo=Math.floor((time-last.dep-13000)/interval),hi=Math.ceil((time-first.arr+13000)/interval);
     while(hi-lo>1){
       const mid=Math.floor((lo+hi)/2);
       if(dir*(position(time-mid*interval).s-target)<0)hi=mid;else lo=mid
     }
     const p=position(time-lo*interval),q=position(time-hi*interval);
     const n=Math.abs(p.s-target)<Math.abs(q.s-target)?lo:hi,r=n===lo?p:q;
     // Later north-originating services on the UP fast pair are intercity trains.
     const express=id==='expressDown'||id==='expressUp'||!options.local&&id==='up'&&(n>=17||n%4===1),count=express?19:12;
     const family=express?'express':id==='up'||id==='fastDown'?'fast':'slow';
     return {...r,kind:express?'gj':'emu',id,dir,family,x:x??upX(r.s),count,length:express?453:span,
       working:n,destination:express?(dir===1?'Surat':'Mumbai Central'):dir===1?'Virar':'Churchgate'}
   }
 }
 const downLocal=service('dfcDown',-22,1,(_,i)=>slowMinutes[i],540);
 const upLocal=service('dfcUp',-15.6,-1,(_,i)=>25-slowMinutes[i],540);
 const limitedDown=service('dfcDown',-22,1,p=>21-fastMinutes[p.code],540);
 const limitedUp=service('dfcUp',-15.6,-1,p=>fastMinutes[p.code],540);
 const upFast=service('up',null,-1,p=>fastMinutes[p.code],550);
 const suburbanUp=service('up',null,-1,p=>fastMinutes[p.code],550,{local:true});
 const intercityUp=service('expressUp',null,-1,p=>({VR:-75,BVI:-39,MMCT:1})[p.code],2200);
 // A fast working and a through express pass the local at different times.
 // These departures are simulated. Through workings use long express stops,
 // and no extra train is spawned on a route already occupied by the player.
 const downFast=service('fastDown',0,1,p=>21-fastMinutes[p.code],1100);
 const expressDown=service('expressDown',0,1,p=>({MMCT:21.5,BVI:47,VR:81})[p.code],2200);
 // Select the path at each bogie, not only at the leading cab. Keep raised
 // suburban tracks separate from the ground-level fast and main lines.
 window.runningPath=a=>{
   if(a.family==='slow'&&window.Alignment)return a.dir>0?Alignment.slowDown:Alignment.slowUp;
   if(a.family==='express'&&window.Alignment){
     if(a.dir>0)return Alignment.x;
     if(Alignment.sixLine||a.shared)return s=>s< -60000?Alignment.upExpress(s):upX(s)
   }
   if(a.id==='fastDown')return ()=>0;
   return upX
 };
 function routeActor(a,shared=false){
   if(!window.Alignment)return a;
   if(a.family==='express'&&a.dir<0)a.shared=shared;
   a.line=Alignment.lineAt(a.s,a.family,a.dir);
   if(a.family==='express'&&a.dir<0&&!Alignment.sixLine&&!shared)a.line=4;
   a.x=runningPath(a)(a.s);
   return a
 }
 // During a player-driven intercity run, reserve the UP fast crossing
 // before the player reaches it. An UP train already inside the block
 // has over 150 seconds to clear. A later one eases to a stop north
 // of the points. Retiming its whole service keeps every coach on the
 // timetable path, including a station call just beyond the turnout.
 window.dispatchOpposing=(journey,dt)=>{
   if(!window.Alignment)return;
   const {vb}=journey,t=journey.trafficTime??journey.t;
   if(journey.upHold!==null&&vb.s-vb.length>journey.upHold+20)journey.upHold=null;
   if(journey.upHold===null&&vb.s> -76000&&vb.s< -46000){
     for(let i=0;i<3;i++){
       const m=Alignment.moves[i];
       if(vb.s<m.from-5700||vb.s-vb.length>m.to+20)continue;
       const train=upFast(m.to,t-journey.upDelay),distance=train.s-m.to;
       if(distance>=360&&distance<=410){
         journey.upHold=m.to;
         break
       }
     }
   }
   const rate=journey.upRate+(journey.upHold===null?dt:-dt)/30;
   journey.upRate=Math.max(0,Math.min(1,rate));
   journey.upDelay+=dt*(1-journey.upRate)
 };
 window.trafficAt=(S,fixed=false)=>{
   if(S.journey){
     const at=S.vb.s,time=S.trafficTime??S.t,out=[];
     const approaching=(fixed?suburbanUp:upFast)(at,time-(S.upDelay||0));
     if(fixed&&at< -19000){const e=intercityUp(at,time-(S.upDelay||0));if(e.s>=Route.stops[0].s&&e.s< -19000)out.push(routeActor(e));}
     approaching.v*=S.upRate??1;
     const express=S.local?expressDown(at,time):null;
     // On the single southern STA road, only reserve a southbound working
     // when the northbound train is clear of the full section. Reserve the
     // ordinary up fast road for the remainder of the conflicting slot.
     const shared=S.local&&approaching.family==='express'&&
       approaching.working%4===1;
     if(approaching.s>=-82800&&approaching.s<186700)out.push(routeActor(approaching,shared));
     // Local tracks end in the Virar area. The independent freight tracks
     // come alongside farther north. Leave a sight buffer in between.
     if(at< -19000){
       const fast=downFast(at,time);
       // Fast and express paths alternate after the junction. Do not
       // dispatch either from behind a user-driven express on track 3.
       if(S.local){
         if(express.s>-82800&&express.s< -20000)out.push(routeActor(express));
         if(fast.s>-82800&&fast.s< -20000)
           out.push(routeActor(fast))
       }
       for(const get of (fixed?(S.local?[limitedUp]:[limitedDown,limitedUp]):S.local?[upLocal]:[downLocal,upLocal])){
         const a=get(at,time);
         if(a.s>-82800&&a.s< -20000&&(!window.Alignment||Alignment.outer(a.s)==='local'))out.push(routeActor(a))
       }
     }else{
       function goods(id,x,dir,v,start,interval){
         const head=start+dir*time*v,n=Math.round((at-head)/interval),s=head+n*interval;
         if(s> -18300&&s<186700&&(!window.Alignment||Alignment.outer(s)==='freight'))out.push({kind:'freight',id,s,dir,x,v,count:33,length:504})
       }
       goods('dfcDown',22,1,21.8,-74000,9340);
       goods('dfcUp',28.4,-1,22.6,-77300,12900)
     }
     return out
   }
   const t=S.t-(S.long?390:0);
   const repeat=s=>s+14500*Math.round(((S.gj.s+S.vb.s)/2-s)/14500);
   const local=repeat(-1000-23.8*t);
   return [
    {kind:'emu',id:'up',s:local,dir:-1,x:upX(local),v:23.8,count:12,length:264},
    {kind:'freight',id:'dfcDown',s:-710+23.6*t,dir:1,x:22,v:23.6,count:33,length:504},
    {kind:'freight',id:'dfcUp',s:repeat(1130-20.5*t),dir:-1,x:28.4,v:20.5,count:33,length:504}
   ]
 };
 window.scenery={trees:[],people:[]};
 // The same people occupy the same spots in both renderers, even on replay.
 window.platformPeople=[];
 const groups=[
   [3.68,423,[1,5]],[8.7,484,[3]],[3.66,514,[0,2]],[8.71,556,[4,1,3]],
   [-9.17,606,[3,4]],[3.8,615,[5,1,0]],[8.8,634,[2]],
   [-9.17,652,[2,5,1]],[3.62,663,[3,4]],[8.78,692,[5,0]],
   [-9.17,713,[0]],[3.76,733,[2]],[8.82,753,[1,4]],
   [-9.17,785,[4,3]],[3.74,802,[5,0]],[8.82,826,[3]],
   [3.83,871,[1,2]],[8.79,882,[4]]
 ];
 for(const [x,s,people] of groups)people.forEach((index,i)=>{
   window.platformPeople.push({x:x+[0,.29,-.15][i],s:s+i*1.34,h:[1.73,1.59,1.78,1.63,1.75,1.72][index],index})
 });
 
 const image=src=>new Promise(resolve=>{
   const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src
 });
 window.sceneryReady=Promise.all(['sky.webp','ground.webp','trees.webp','commuters.webp','skyline.webp','mumbai-housing.webp'].map(image)).then(([sky,ground,sheet,people,skyline,housing])=>{
   // The orthographic material contains twelve storeys per elevation.
   window.scenery.homes=[];
   if(housing)for(let n=0;n<3;n++){
     const c=document.createElement('canvas');c.width=508;c.height=1024;
     c.getContext('2d').drawImage(housing,n*512+2,0,508,1024,0,0,508,1024);
     window.scenery.homes.push(c)
   }
   window.scenery.skyline=skyline;
   window.scenery.sky=sky;window.scenery.ground=ground;
   if(people)for(const rect of [[16,29,266,763],[368,69,227,724],[609,22,332,772],[1014,58,247,731],[1293,42,286,750],[1589,24,317,772]]){
     const c=document.createElement('canvas');c.width=Math.round(rect[2]*.55);c.height=Math.round(rect[3]*.55);
     c.getContext('2d').drawImage(people,...rect,0,0,c.width,c.height);window.scenery.people.push(c)
   }
   if(!sheet)return;
   for(const rect of [[0,20,666,530],[672,0,582,571],[0,592,640,656],[640,576,614,672]]){
     const c=document.createElement('canvas');c.width=512;c.height=512;
     c.getContext('2d').drawImage(sheet,...rect,0,0,512,512);window.scenery.trees.push(c)
   }
 });
})();
