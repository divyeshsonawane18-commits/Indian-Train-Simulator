/* Continuous distance-compressed presentation. The canonical route and fixed
   step physics retain their original chainage, time, limits and interlocks.
   Playable metres = canonical metres / rate; matching clock conversion keeps
   scenery velocity equal to the indicated train velocity, without cuts. */
'use strict';
window.RouteEdit=(()=>{
 const EXPRESS_PLACES=new Set(['MMCT','DDR','BA','ADH','BVI','DIC','MIRA','BYR','NIG','BSR','NSP','VR','VTN','SAH','KLV','PLG','BOR','DRD','UBR','SJN','VAPI','BL','BIM','NVS','ST']);
 const RATE={real:1,four:4,standard:8,sixteen:16,thirtytwo:32,tour:8};
 function selectedPlaces(local){return Route.places.filter(p=>local?LocalLine.stops.some(q=>q.code===p.code):p.s>=Route.stops[0].s&&(EXPRESS_PLACES.has(p.code)||p.stop))}
 function plan(sim,pace){
   const fixed=pace==='journey',rate=fixed?(sim.local?2.7:6.5):(RATE[pace]||8),base=sim.local?(LocalLine.limited?5280:6240):11100;
   const target=fixed&&!sim.local?2179:base/rate;
   return Object.freeze({rate,fixed,local:!!sim.local,target,estimated:target,cuts:Object.freeze([])});
 }
 // Give the densely spaced Mumbai stations breathing room; recover the
 // time in long intercity stretches, with a gradual change north of Virar.
 // Map derivative and clock factor are reciprocals at every location.
 function spacing(rate,local,fixed){
   if(!fixed||local)return {map:s=>s/rate,unmap:s=>s*rate,rateAt:()=>rate};
   const lo=-26000,hi=-18000,a=1/3,b=1/6.5,k=(a-b)/(hi-lo),mh=hi*b,ml=mh+b*(lo-hi)-k*(hi-lo)**2/2;
   const map=s=>s<=lo?ml+(s-lo)*a:s>=hi?s*b:mh+b*(s-hi)-k*(hi-s)**2/2;
   const unmap=m=>m<=ml?lo+(m-ml)/a:m>=mh?m/b:hi-2*(mh-m)/(b+Math.sqrt(b*b+2*k*(mh-m)));
   const rateAt=s=>1/(s<=lo?a:s>=hi?b:b+k*(hi-s));
   return {map,unmap,rateAt};
 }
 function step(sim,op,prep,plan,dt,auto,sync,onDispatch=()=>{}){
   const introduction=op?.call?.index===0&&op.phase!=='dispatch';
   const {rateAt}=spacing(plan.rate,plan.local,plan.fixed);
   let remaining=dt;
   if(!sim.local)sim._externalTrafficClock=true;
   // A bounded simulation increment visits every station and every signal.
   // Door transitions, braking and timetable waits are never jumped.
   while(remaining>1e-8){
     const rate=rateAt(sim.vb.s),effective=introduction?Math.min(rate,4):rate;
     const h=Math.min(remaining*effective,.1); remaining-=h/effective;
     // Parallel services have a continuously advancing clock, even when
     // player preparation or platform interlocks hold the journey clock.
     if(!sim.done)sim.trafficTime=(sim.trafficTime??sim.t)+h*rate/effective;
     if(prep&&!prep.ready){if(!sim.local)globalThis.dispatchOpposing?.(sim,h);if(auto){const before=prep.phase;AutoDrive.prepare(prep,h);if(before==='brake'&&prep.phase==='down')op?.releaseForPreparation()}else prep.tick(h);continue}
     if(op?.active){
       const before=op.phase;
       if(sim.dwell>0){const moving=Math.min(h,sim.dwell);sim.step(!sim.local&&sim.dwell<1/60?1/60:moving);if(!sim.local&&h>moving)globalThis.dispatchOpposing?.(sim,h-moving)}
       else if(!sim.local&&!sim.done)globalThis.dispatchOpposing?.(sim,h);
       if(auto){
         if(!(op.phase==='dispatch'&&sim.dwell>0)&&AutoDrive.station(sim,op,h))onDispatch();
       }else op.tick(h);
       if(before!==op.phase)sync(sim.snapshot());
       continue;
     }
     if(sim.done)break;
     const s=sim.step(h);
     if(op)sync(s);
   }
   return sim.snapshot();
 }
 function geometry(rate,isLocal=false,fixed=false){
   const {map,unmap,rateAt}=spacing(rate,isLocal,fixed);
   const feature=p=>p&&({...p,s:map(p.s)});
   const bridge=b=>b&&({...b,start:map(b.start),end:map(b.end),pitch:b.pitch?(map(b.end)-map(b.start))/b.spans:undefined});
   const R=window.Route,A=window.Alignment,L=window.LocalLine;
   const origin=(isLocal?L.stops:R.stops)[0].s,terminal=map(origin);
   const selected=fixed?selectedPlaces(isLocal):R.places.filter(p=>p.s>=origin);
   const places=selected.map(feature),stops=R.stops.map(feature);
   const nearest=s=>places.reduce((a,b)=>Math.abs(a.s-s)<=Math.abs(b.s-s)?a:b);
   const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
   const route={...R,places,stops,bridges:R.bridges.map(bridge),km:s=>R.km(unmap(s)),area:s=>R.area(unmap(s)),dfc:s=>R.dfc(unmap(s)),nearest,station:s=>nearest(s),bridge:s=>bridge(R.bridge(unmap(s)))};
   const align={...A};
   for(const key of ['x','loop','outer','outerShift','slowDown','slowUp','suburban','upRoad','east','platforms','runningCount','fastDown','upExpress','link','upLink','markerX','postX','lineAt','six'])if(typeof A[key]==='function')align[key]=(s,...args)=>A[key](unmap(s),...args);
   // At high compression real-sized consists need their own continuous
   // running roads. Retain the original operating alignment in the engine,
   // but use distinct paired visual roads in the suburban display.
   const north=map(R.places.find(p=>p.code==='VR').s);
   const expressTerminal=map(R.stops[0].s);
   const terminalDown=s=>14.2+7.8*(1-smooth((s-expressTerminal-18)/110));
   const merge=s=>smooth((s-(north-55))/145);
   const originalX=align.x,originalLoop=align.loop,originalUp=align.upRoad,originalOpp=align.upExpress;
   align.x=s=>s<north+90?terminalDown(s)*(1-merge(s)):originalX(s);
   align.loop=s=>s<north+90?align.x(s):originalLoop(s);
   align.upRoad=s=>s<north+90?align.x(s)+5.6:originalUp(s);
   align.upExpress=s=>s<north+90?align.upRoad(s):originalOpp(s);
   align.east=s=>Math.max(5.6,align.x(s),align.upRoad(s));
   const oldSuburban=align.suburban;align.suburban=s=>s<north+90||oldSuburban(s);
   const oldLink=align.link,oldUpLink=align.upLink;
   align.link=s=>s>=north+90&&oldLink(s);align.upLink=s=>s>=north+90&&oldUpLink(s);
   // Common centreline bends all rails, trains and platform surfaces alike.
   // Small, smooth arcs between station anchors rather than a straight vanishing line.
   align.bend=s=>Math.max(-.0011,Math.min(.0011,A.bend(unmap(s))*Math.sqrt(rateAt(unmap(s)))));
   const arcStep=2,arcOrigin=terminal-500,arcEnd=map(R.stops.at(-1).s)+700;
   const offsets=[],slopes=[];let displacement=0,slope=0;
   for(let z=arcOrigin;z<=arcEnd+arcStep;z+=arcStep){
     offsets.push(displacement);slopes.push(slope);
     const k=2*align.bend(z+arcStep/2);displacement+=slope*arcStep+.5*k*arcStep*arcStep;slope+=k*arcStep;
   }
   function arc(s){const u=(s-arcOrigin)/arcStep,i=Math.max(0,Math.min(offsets.length-2,Math.floor(u))),d=s-(arcOrigin+i*arcStep);
     const k=(slopes[i+1]-slopes[i])/arcStep;return [offsets[i]+slopes[i]*d+.5*k*d*d,slopes[i]+k*d]}
   const curve=(at,s)=>{const [x,k]=arc(at);return arc(s)[0]-x-k*(s-at)};
   align.slowDown=s=>-22;align.slowUp=s=>-15.6;
   align.outerShift=s=>A.suburban(unmap(s))?0:A.outerShift(unmap(s));
   align.profile=s=>feature(A.profile(unmap(Math.max(terminal,s))));
   align.yardAt=s=>{const yd=A.yardAt(unmap(s));return yd&&{...yd,stop:feature(yd.stop),paths:yd.paths.map(p=>Object.assign(z=>p(unmap(z)),{base:z=>p.base(unmap(z))}))}};
   const local={...L,stops:L.stops.map(feature),road:s=>align.slowDown(s)};
   const compact=places.map((p,i)=>{
     const next=places[i+1],prev=places[i-1],before=prev?p.s-prev.s:Infinity,after=next?next.s-p.s:Infinity;
     // Strict disjoint station footprints. No minimum platform can force
     // overlap on short adjacent legs, even at 32×.
     let span=fixed?Math.min(isLocal?310:p.stop?425:270,before*.62):Math.min(425,before*.66),
         ahead=fixed?Math.min(36,after*.10):Math.min(50,after*.18);
     if(fixed&&p.code==='MMCT'&&!isLocal)span=425;
     if(!prev)span=isLocal?310:425;
     for(const b of route.bridges){
       if(b.end<=p.s&&b.end>p.s-span)span=Math.max(.5,p.s-b.end-.5);
       if(b.start>=p.s&&b.start<p.s+ahead)ahead=Math.max(.5,b.start-p.s-.5);
     }
     return {...p,span,ahead,from:p.s-span,to:p.s+ahead};
   });
   // Plan a contiguous deck only where there is railway clearance. The
   // same face envelope drives slabs, walls, shelters and station signs.
   // Additional station roads are static yard tracks, never assigned to moving
   // traffic. Full-length shared track geometry keeps all platform edges safe.
   const multi={DDR:1,BA:2,ADH:2};
   const stationRoads=compact.filter(st=>multi[st.code]).map(st=>{
     const from=st.from-105,to=st.to+105;
     const paths=Array.from({length:multi[st.code]},(_,i)=>{
       const path=z=>align.upRoad(z)+ (12.9+6.4*i)*smooth((z-from)/100)*smooth((to-z)/100);
       path.base=align.upRoad;path.on=z=>z>from&&z<to;return path;
     });
     return {from,to,paths,st};
   });
   const extraRoads=s=>stationRoads.find(y=>s>=y.from&&s<=y.to)?.paths||[];
   const oldYard=align.yardAt;
   align.yardAt=s=>{const roads=extraRoads(s);return roads.length?{stop:route.nearest(s),paths:roads,width:roads.at(-1)(s)-align.upRoad(s)}:oldYard(s)};
   const lanes=s=>{
     const list=[0,5.6,align.x(s),align.loop(s),align.upRoad(s),align.upExpress(s)];
     if(typeof window.upX==='function')list.push(window.upX(unmap(s)));
     if(align.suburban(s))list.push(align.slowDown(s),align.slowUp(s));
     else if(align.outer(s)==='freight')list.push(22+align.outerShift(s),28.4+align.outerShift(s));
     list.push(...extraRoads(s).map(p=>p(s)));
     return list.filter(Number.isFinite);
   };
   function widthAt(s,edge,side,w){
     for(const x of lanes(s)){
       const d=(x-edge)*side;
       if(Math.abs(x-edge)<2.045)return 0;
       if(d>0)w=Math.min(w,d-2.045);
     }
     return Math.max(0,w);
   }
   for(const st of compact){
     const suburban=route.km(st.s)<=56.01,road=align.x(st.s);
     const candidates=suburban?align.platforms(st.s).map(f=>f.slice()):[[road-2.16,-1,7.8,0,1],[5.6+2.16,1,7.8,0,2]];
     if(multi[st.code]){
       // West to east: home, two island halves, fast/express island halves,
       // then outer island. Each half has a unique numbered platform face.
       const up=align.upRoad(st.s),yard=extraRoads(st.s)[0](st.s);
       candidates.splice(0,candidates.length,
         [-24.16,-1,6.8,.42,1],[-13.44,1,6.72,.42,2],[-2.16,-1,6.70,0,3],
         [7.76,1,(road-2.16-7.76)/2,0,4],[road-2.16,-1,(road-2.16-7.76)/2,0,5],
         [up+2.16,1,(yard-up-4.32)/2,0,6],[yard-2.16,-1,(yard-up-4.32)/2,0,7]);
       if(st.code==='ADH')candidates.push([yard+2.16,1,2.0,0,8]);
       // P2/3 share one broad island but remain distinct surfaces.
       candidates[1][2]=(-2.16+13.44)/2;candidates[2][2]=candidates[1][2];
       st.trackCount=6+multi[st.code];st.platformCount=candidates.length;
     }else if(suburban&&st.code!=='MMCT'&&!candidates.some(f=>Math.abs(Math.abs(f[0]-road)-2.1)<.2)){
       candidates.push([road-2.16,-1,Math.min(4.1,Math.max(1.8,(road-5.6-4.32))),0,st.code==="BVI"?6:5]);
     }
     // At express halts where the selected track is not next to an existing
     // candidate, add the safe outer face adjacent to the chosen running line.
     if(st.stop&&!isLocal&&!candidates.some(f=>Math.abs(Math.abs(f[0]-road)-2.1)<.2))candidates.push([road-2.16,-1,6.5,0,5]);
     if(st.code==='MMCT'){
       // Separate the western suburban through platforms and east intercity terminal.
       // Both journeys use the identical physical platform layout.
       candidates.splice(0,candidates.length,
         [-24.16,-1,6.8,.42,1],[-13.44,1,6.8,.42,2],
         [-2.16,-1,4.5,0,3],[7.76,1,5.2,0,4],
         [road-2.16,-1,5.44,0,5],[align.upRoad(st.s)+2.16,1,6.8,0,6]);
     }
     // Split opposite faces of an island at the centre; no double slabs.
     for(const a of candidates)for(const b of candidates)if(a!==b&&a[1]===1&&b[1]===-1&&a[0]<b[0]&&a[0]+a[2]>b[0]-b[2]){
       const mid=(a[0]+b[0])/2;a[2]=Math.min(a[2],mid-a[0]);b[2]=Math.min(b[2],b[0]-mid);
     }
     st.faces=[];
     for(const [edge,side,maxWidth,base,num] of candidates){
       let w=widthAt(st.s,edge,side,maxWidth),from=st.s,to=st.s;
       if(w<1.6)continue;
       // Grow toward the two footprint ends, stopping before any crossover
       // or railway clearance violation. Width never exceeds any sampled gap.
       const delta=.5;
       for(let z=st.s-delta;z>=st.from;z-=delta){const next=widthAt(z,edge,side,w);if(next<1.6)break;w=next;from=z}
       for(let z=st.s+delta;z<=st.to;z+=delta){const next=widthAt(z,edge,side,w);if(next<1.6)break;w=next;to=z}
       if(to-from>=4&&!st.faces.some(f=>Math.abs(f[0]-edge)<.08&&f[1]===side))st.faces.push([edge,side,w,base,num,from,to]);
     }
   }
   // One authoritative, deterministic passenger envelope for both renderers.
   // The footprint includes a generous allowance for the silhouette and gait.
   function support(person,station=null){
     const {x,s}=person,margin=person.walking?.55:.70;
     if(!Number.isFinite(x)||!Number.isFinite(s))return null;
     const st=station||compact.find(p=>s>=p.from&&s<=p.to);
     if(!st)return null;
     const face=st.faces.find(([edge,side,width,base,num,from,to])=>{
       const depth=(x-edge)*side;
       return s>=from+margin&&s<=to-margin&&depth>=margin&&depth<=width-margin;
     });
     if(!face||lanes(s).some(l=>Math.abs(l-x)<2.05+margin))return null;
     return {...person,base:face[3],platform:face[4],station:st.code};
   }
   const people=new Map();
   for(const st of compact){
     const list=[];
     for(const [edge,side,width,base,num,from,to] of st.faces){
       if(width<2.2)continue;
       for(let z=from+4,i=0;z<to-3;z+=st.stop?9:13,i++){
         const h=1.60+((i*7+num*3)%9)*.023;
         const x=edge+side*Math.min(width-.8,1.25+((i*13+num)%7)*.19);
         const person=support({x,s:z,index:(i+num)%6,h,base},st);
         if(person)list.push(person);
       }
     }
     people.set(st.code,list);
   }
   const boarding=(op,front,road,local)=>{const st=compact.find(p=>p.code===(local?L.stops:R.stops)[op?.index]?.code);return st?(window.boardingActors?.(op,front,road,-1,local)||[]).map(p=>support(p,st)).filter(Boolean):[]};
   return {map,unmap,rateAt,route,align,local,compact,rate,curve,isLocal,terminal,fixed,support,people,boarding,extraRoads,lanes};
 }
 const cache=new Map();
 function prepare(plan,isLocal=plan?.local||false){const rate=plan?.rate||1;if(rate===1)return null;const key=rate+':'+window.Alignment.sixLine+':'+isLocal+':'+!!plan?.fixed+':'+!!window.LocalLine.limited;if(!cache.has(key))cache.set(key,geometry(rate,isLocal,!!plan?.fixed));return cache.get(key)}
 function visual(F,plan){
   const rate=plan?.rate||1;if(rate===1||!F.state.journey)return F;
   const g=prepare(plan,!!F.state.local),{map}=g,s=F.state,lead=s[F.active],origin=lead.s;
   const train=v=>({...v,s:map(v.s)});
   const traffic=F.traffic.filter(a=>!g.fixed||a.family!=='express'||a.s>=Route.stops[0].s).map(train);
   const state={...s,vb:train(s.vb),gj:train(s.gj),posts:s.posts?.map(p=>({...p,s:map(p.s)}))};
   // Keep the camera and rolling stock normal sized. The eye/aim vector is
   // not scaled, so the lens, cab and third-person framing stay unchanged.
   let shift=origin-map(origin);
   let lateral=s.local?g.local.road(map(origin))-LocalLine.road(origin):F.active==='gj'?0:g.align.x(map(origin))-Alignment.x(origin);
   if(F.view==='platform'&&F.platformStation){
     const st=F.platformStation;shift=st.s-map(st.s);
     const display=g.compact.find(p=>p.code===st.code);
     if(display){
       const path=s.local?g.local.road:g.align.x,centre=path(map(st.s));
       const face=display.faces.filter(a=>Math.abs(Math.abs(a[0]-centre)-2.16)<.28).sort((a,b)=>b[4]-a[4])[0];
       if(face){
         const [edge,side,width,base,num,from,to]=face,terminal=st.code===g.compact[0].code,anchor=Math.max(from+1,Math.min(to-1,map(st.s)-(terminal?39:s.local?26:32)));
         const eye=[edge+side*Math.min(terminal?3.0:2.1,width*.65),base+2.5,-anchor];
         const target=-Math.min(map(st.s)-5,anchor+(terminal?20:3.5)),dx=centre-eye[0],dz=target-eye[2],len=Math.hypot(dx,dz);
         const yaw=Math.atan2(dx,-dz)+(F.platformYaw||0);
         const aim=[eye[0]+Math.sin(yaw)*len,base+1.95+(F.platformTilt||0)*len,eye[2]-Math.cos(yaw)*len];
         return {...F,state,eye,aim,traffic,compressed:g};
       }
     }
   }else if(F.view==='track'){
     const anchor=-F.eye[2];shift=anchor-map(anchor);
     lateral=s.local?g.local.road(map(anchor))-LocalLine.road(anchor):g.align.x(map(anchor))-Alignment.x(anchor);
   }
   const pos=p=>[p[0]+lateral,p[1],p[2]+shift];
   return {...F,state,eye:pos(F.eye),aim:pos(F.aim),traffic,compressed:g};
 }
 return {plan,step,visual,geometry,prepare,spacing,RATE,selectedPlaces};
})();
