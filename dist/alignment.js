/*
 * Mumbai Central (MMCT) to Surat (ST) | schematic northbound road.
 * Linear referencing stays in Route's metres so saved journeys remain valid.
 * The timetable stations are anchors. Offset geometry, sidings and selected
 * paths are for the simulation and are not a railway signalling plan.
 *
 * References, 24 Dec 2026
 *  MRVC, Virar–Dahanu Rd pre-feasibility, ch.3 (February 2013)
 *   https://mrvc.indianrailways.gov.in/works/uploads/File/03.%20CHAPTER%203%20ALIGNMENT%20PLANNING.pdf
 *   Tables 3.2/3.7 and §3.14, EXISTING Western Railway lines only.
 *  DFCCIL, WDFC Phase 2 final ESIA, §2.6, Dahanu and Surat detours
 *   https://dfccil.com/upload/DFC2_Final%20ESIA_Main.pdf
 *  Published calls and indicative working platforms
 *   https://etrain.info/train/Vande-Bharat-Exp-20901/schedule
 *   https://erail.in/train-enquiry/20901 (BL and NVS)
 *   https://vandebharatexpress.info/trains/20901/ (BL and NVS)
 *  Approximate station anchors from public railway station entries on
 *   en.wikipedia.org, GeoNames 11858452 / 11858181 (CC BY), Nalasopara
 *   station entrance from the local map. Bearings are derived from these
 *   anchors outside the MRVC section, not traced survey centreline points.
 */
'use strict';
window.Alignment=(()=>{
 const R=window.Route;
 const catalogue={
   CCG: [18.934886,72.827164,4],
   MEL: [18.944,72.823,4],
   CYR: [18.951,72.818,4],
   GTR: [18.963,72.815,4],
   MMCT: [18.9697,72.8194,9],
   MX: [18.9825,72.82417,5],
   PL: [18.99528,72.83,5],
   PBHD: [19.008085,72.836527,7],
   DDR: [19.018335,72.843214,7],
   MRU: [19.02806,72.84694,5],
   MM: [19.04056,72.84694,6],
   BA: [19.054444,72.840556,8],
   KHAR: [19.068598,72.840042,6],
   STC: [19.081667,72.841389,8],
   VLP: [19.099532,72.843964,7],
   ADH: [19.119167,72.846944,9],
   JOS: [19.1365,72.849,7],
   RMAR: [19.151006,72.850144,7],
   GMN: [19.1644028,72.8494806,8],
   MDD: [19.187,72.8489,5],
   KILE: [19.2045,72.852,4],
   BVI: [19.229427,72.856994,9],
   DIC: [19.2501,72.8593,4],
   MIRA: [19.2799,72.8561,4],
   BYR: [19.311448,72.852651,6],
   NIG: [19.351467,72.846343,4],
   BSR: [19.38238,72.83216,9],
   NSP: [19.41817,72.818644,4],
   VR: [19.4553,72.812,9],
   VTN: [19.518654,72.850008,2],
   SAH: [19.577778,72.819167,2],
   KLV: [19.625437,72.790987,4],
   PLG: [19.7,72.77,5],
   UOI: [19.75515,72.760566,2],
   BOR: [19.7984,72.7615,6],
   VGN: [19.866667,72.75,4],
   DRD: [19.991528,72.743556,6],
   GVD: [20.08688,72.73799,4],
   BRRD: [20.12242,72.76614,2],
   UBR: [20.1536,72.7905,4],
   SJN: [20.192127,72.821263,4],
   BLD: [20.275092,72.88738,3],
   KEB: [20.316409,72.901253,2],
   VAPI: [20.373422,72.908677,7],
   BAGD: [20.433848,72.916235,2],
   UVD: [20.462085,72.919174,3],
   PAD: [20.513843,72.924512,3],
   ATUL: [20.547472,72.927806,3],
   BL: [20.607434,72.931341,9],
   DGI: [20.687779,72.949204,3],
   JRS: [20.730645,72.966221,2],
   BIM: [20.7667,72.969981,8],
   AML: [20.81139,72.95584,3],
   ACL: [20.845054,72.945317,2],
   VDH: [20.874429,72.936337,6],
   NVS: [20.9482,72.9132,3],
   MRL: [21.020536,72.890379,3],
   SCH: [21.077865,72.874462,4],
   BHET: [21.122507,72.863239,4],
   UDN: [21.170452,72.851543,7],
   ST: [21.205538,72.840954,6]
 };
 // Third field above is a yard-density hint for including extra roads.
 // It excludes the dedicated freight pair and is not a count of platforms.
 const numbers={MMCT:'5',BVI:'6',VAPI:'1',BL:'2',NVS:'1',ST:'1'};
 const through={VR:'3',VTN:'1',SAH:'1',KLV:'2',PLG:'1',UOI:'1',BOR:'2',VGN:'1',DRD:'1'};
 const junction=new Set(['DDR','MM','BA','ADH','BSR','BIM','UDN']);
 const suburbanHub=new Set(['GMN','BVI','BYR','VR','DRD']);
 const hubs=new Set(['VAPI','BL','NVS','ST']);
 const calls={MMCT:[0,40],BVI:[75,55],VAPI:[70,50],BL:[60,45],NVS:[75,60]};
 const westRoad=new Set(['MX','DDR','BA','STC','ADH','GMN','BYR','BSR','VR','BOR','GVD','UBR','SJN','BLD','UVD','PAD','BIM','AML','VDH','MRL','SCH','UDN']);
 const moves=[],turnouts=[],byCode={};
 const stations=R.places.map(p=>{
   const code=p.code,[lat,lon,tracks]=catalogue[code],selected=!!calls[code];
   const platform=numbers[code]||through[code]||'';
   const kind=['CCG','MMCT'].includes(code)?'terminal':junction.has(code)?'junction':suburbanHub.has(code)?'suburban hub':hubs.has(code)?'intercity':p.km<=56?'suburban':tracks>2?'wayside':'rural';
   const branch=selected||westRoad.has(code);
   const role=code==='MMCT'?'Terminal departure':selected?'Platform road':code==='ST'?'Down main arrival':code==='KLV'?'Down main · Common loop':branch?'Through road':p.km<56?'Fast line':'Down main';
   const a=byCode[code]={...p,lat,lon,tracks,platform,kind,role,selected,branch};
   if(branch&&p.km>30){
     for(const [i,from,to] of [[0,p.s-725,p.s-485],[1,p.s+120,p.s+360]]){
       const limit=calls[code]?.[i]||0;
       // MMCT enters simulation already standing on the terminal road.
       if(code==='MMCT'&&!i) continue;
       const label=i?p.name+' · Join down main':p.name+(platform?' · Platform '+platform:' · Platform road');
       const turn={code,from,to,limit,label,selected,entering:!i};
       turnouts.push(turn);
       if(selected)moves.push(turn)
     }
   }
   return a
 });
 const profile=s=>byCode[R.nearest(s).code];
 // Pick the nearest western loop beyond the suburban section.
 const westAt=s=>profile(s+180);
 const smooth=t=>t<=0?0:t>=1?1:t*t*t*(10+t*(-15+6*t));
 // Matched zero slope and acceleration on entry and exit to both straight
 // roads. Every coach, the camera, signal heads and the rail use this datum.
 function shift(p,s){
   const d=s-p.s;
   return -5.6*(d<=-485&&p.code!=='MMCT'?smooth((d+725)/240):smooth((360-d)/240))
 }
 // Operating pattern and physical tracks are separate. The interactive
 // six-line scenario extends the 5/6 pair to MMCT. Infrastructure mode
 // leaves the Mahim–Khar gap and uses the southern fifth line in turn.
 // Ministry of Railways, PIB release 2353801, 23 December 2026, items 2/5
 // https://www.pib.gov.in/PressReleasePage.aspx?PRID=2353801&lang=1&reg=1
 // Mahim–Khar fifth-line gap, Times of India, 14 May 2025, article 121146189.
 // Numbering, lateral offsets, individual movements and points are simulated.
 const BA=byCode.BA.s,MM=byCode.MM.s,K=byCode.KHAR.s,B=byCode.BVI.s;
 const fifth=11.4,sixth=17.2,yards=new Map();
 const ease=(s,a,b)=>smooth((s-a)/(b-a));
 let sixLine=true;
 const down={code:'BA',from:BA+590,to:BA+1130,limit:100,label:'Bandra · Line 5 to 3',entering:false};
 const shared={code:'MM',from:MM+120,to:MM+660,limit:90,label:'Mahim · Line 5 to 3',entering:false};
 const opp={code:'BA',from:BA+1170,to:BA+1670,label:'Bandra · Line 4 to 6'};
 const borivali={code:'BVI',from:B-1220,to:B-490,limit:75,label:'Borivali · Platform 6',entering:true};
 const release={code:'BVI',from:B+360,to:B+790,limit:55,label:'Borivali · Join down main',entering:false};
 moves.unshift(down,borivali,release);
 turnouts.unshift(down,opp,borivali,release);
 function setSixLine(value){
   sixLine=!!value;yards.clear();
   moves[0]=turnouts[0]=sixLine?down:shared;
   turnouts[1]=sixLine?opp:{code:'KHAR',from:K-1060,to:K-480,label:'Khar · Additional running lines'};
 }
 function runningCount(s){
   if(s<byCode.MMCT.s-500)return 4;
   if(s>byCode.VR.s+1800)return 2;
   if(s>=B+790)return 4;
   if(s>=B+360)return 5;
   if(sixLine||s>K-810)return 6;
   return s<=MM+660||s>=K-1060?5:4
 }
 function lineAt(s,kind='express',dir=1){
   const up=dir<0;
   if(kind==='slow')return up?2:1;
   if(kind==='fast')return up?4:3;
   if(!up&&s>=borivali.from&&s<release.to)return x(s)>5.6?5:3;
   if(!sixLine&&s<=(shared.from+shared.to)*.5)return 5;
   if(sixLine&&s<=(up?(opp.from+opp.to):(down.from+down.to))*.5)return up?6:5;
   return up?4:3
 }
 // Look north. The slow roads are on the west, the express pair to the
 // east. Keep the fast lines as the common datum through the suburbs.
 const suburban=s=>s< -20200;
 const fan=s=>10.6*(s<BA?1-ease(s,byCode.MMCT.s+80,byCode.MMCT.s+500):
   ease(s,B-1120,B-485)*(1-ease(s,B+80,B+460)));
 function loop(s){
   if(suburban(s)){
     if(!sixLine&&s<K-480){
       if(s<=shared.to)return (fifth+fan(s))*(1-ease(s,shared.from,shared.to));
       return fifth*ease(s,K-1060,K-480)
     }
     return (fifth+fan(s))*(1-ease(s,release.from,release.to))
   }
   const p=westAt(s);return p.km>30&&p.branch?shift(p,s):0
 }
 function six(s){
   if(s>=B+360||!sixLine&&s<=K-810)return 0;
   const south=sixLine?1:ease(s,K-810,K-470);
   return 5.6+(sixth-5.6+fan(s))*south*(1-ease(s,B+40,B+360))
 }
 const fastDown=()=>0,upRoad=s=>six(s)||5.6,east=s=>Math.max(5.6,loop(s),six(s));
 function x(s){
   if(suburban(s)){
     const junction=moves[0];
     if(s<junction.to)return sixLine?loop(s)*(1-ease(s,junction.from,junction.to)):loop(s);
     if(s<=borivali.from)return 0;
     if(s<borivali.to)return 22*ease(s,borivali.from,borivali.to);
     return loop(s)
   }
   const p=westAt(s);return p.km>30&&p.selected?shift(p,s):0
 }
 function upExpress(s){
   if(sixLine)return s>=opp.to?5.6:5.6+(upRoad(s)-5.6)*(1-ease(s,opp.from,opp.to));
   return s>=shared.to?5.6:Math.max(5.6,loop(s))
 }
 function link(s){
   return sixLine&&s>down.from&&s<down.to||s>borivali.from&&s<borivali.to
 }
 function upLink(s){
   const m=sixLine?opp:shared;
   return s>m.from&&s<m.to
 }
 function beside(s,gap){
   const a=x(s),paths=[0,5.6,slowUp(s),loop(s),upRoad(s),upExpress(s),a];
   for(const pos of [a-gap,a+gap,-2.73,east(s)+2.7])
     if(paths.every(p=>Math.abs(p-pos)>2.18))return pos
 }
 function markerX(s){
   if(suburban(s))return beside(s,2.74);
   return x(s)===0?2.8:loop(s)-2.8
 }
 function postX(s){
   if(suburban(s))return beside(s,2.53);
   if(x(s)===0)return loop(s)<-.15?2.24:-2.26;
   return loop(s)-2.34
 }
 // Sidings open off the outermost road, sharing one datum across both
 // renderers. Keep them distinct from numbered running lines.
 function yardAt(s){
   const stop=profile(s+155);
   if(stop.km>56||s<stop.s-695&&stop.code!=='MMCT'||s>stop.s+380)return null;
   if(!yards.has(stop.code)){
     const count=Math.min(4,Math.max(0,stop.tracks-runningCount(stop.s))),paths=[];
     const width=[0,12.89,18.49,31.38,36.98];
     for(let i=1;i<=count;i++){
       const path=z=>east(z)+width[i]*((stop.code==='MMCT'?1:ease(z,stop.s-695,stop.s-444))*(1-ease(z,stop.s+75,stop.s+380)));
       path.base=paths.at(-1)||east;paths.push(path)
     }
     yards.set(stop.code,count?{stop,paths,width:width[count]}:null)
   }
   return yards.get(stop.code)
 }
 function platforms(s){
   const st=profile(s),wide=st.code==='MMCT'||st.code==='BVI';
   const faces=[[-24.105,-1,6.8,.42,1],[-13.495,1,6.8,.42,2],[-2.105,-1,4.5,0,3]];
   if(wide||runningCount(st.s)===4)faces.push([7.705,1,6.8,0,4]);
   if(wide)faces.push([19.895,-1,5.44,0,st.code==='MMCT'?5:6]);
   return faces
 }
 // Solve DFCCIL detours in the same station-referenced coordinate system.
 // The point at which a distant alignment becomes invisible is approximate.
 function outer(s){
   return s< -20200?'local':(s>=-16100&&s<35500||s>=47500&&s<176000)?'freight':'none'
 }
 // Each island and bridge fixes a straight section. Outside those limits
 // ease both slow lines towards the fast pair as one, with zero curvature
 // at each join. Never put a full turnout into a short gap between decks.
 const fixed=[
   ...stations.filter(p=>p.km<=56).map(p=>[p.s-450,p.s+80]),
   ...R.bridges.filter(p=>p.start<byCode.VR.s).map(p=>[p.start-65,p.end+65])
 ].sort((a,b)=>a[0]-b[0]);
 const spread=[];
 let end=fixed[0][1];
 for(const [from,to] of fixed.slice(1)){
   const room=from-end;
   if(room>180){
     const run=Math.min(385,room*.49);
     spread.push({lo:end,hi:from,run,shift:-9.75*Math.min(1,(run/294)**2)})
   }
   end=Math.max(end,to)
 }
 function localShift(s){
   let l=0,h=spread.length;
   while(l<h){const m=(l+h)>>1;if(spread[m].hi<s)l=m+1;else h=m}
   const a=spread[l];
   return !a||s<=a.lo?0:a.shift*smooth(Math.min(s-a.lo,a.hi-s)/a.run)
 }
 const slowDown=s=>-22-outerShift(s),slowUp=s=>-15.6-outerShift(s);
 function outerShift(s){
   if(s<=byCode.VR.s+80)return localShift(s);
   const d=s< -18150?-20200-s:s<41500?Math.min(s+16100,35500-s):Math.min(s-47500,176000-s);
   return d>=800?0:d<=0?66:66*smooth((800-d)/800)
 }
 // Lateral coefficient in the instantaneous camera tangent frame, metres^-1.
 // Renderers apply this to the whole world as x += bend * distance^2.
 // Table 3.7 lists 14 DOWN-line curves. Its km/post references are
 // not decimal kilometres. Place each arc approximately, retaining signed
 // radius, length and transition. Map Churchgate chainage to the timetable
 // markers piecewise, avoiding an accumulated offset at the Kelve loop.
 const reference=[59.98,68.42,76.74,82.55,90.92,97.15,102.86,111.58,123.78];
 const corridor='VR VTN SAH KLV PLG UOI BOR VGN DRD'.split(' ').map(c=>byCode[c].s);
 const project=k=>{
   let i=1;while(i<reference.length-1&&k>reference[i])i++;
   return corridor[i-1]+(k-reference[i-1])/(reference[i]-reference[i-1])*(corridor[i]-corridor[i-1])
 };
 const curves=[
   // CCG km (estimated), length (m), R (right positive), transition (m)
   [60.700,1830,3475,80],[66.560,2050,-3109,80],[70.820,2110,-2286,50],
   [77.680,3250,5425,60],[81.450,180,3500,80],[81.690,180,-3500,80],
   [83.120,130,3500,40],[83.370,130,-3500,40],[95.300,1530,5425,60],
   [101.130,160,3500,40],[101.290,160,-3500,40],[102.620,160,-3500,40],
   [102.780,160,3500,40],[114.850,1075,-3493,30]
 ].map(([k,len,radius,ramp])=>{
   const start=project(k),end=project(k+len*.001);
   return {start,end,radius,ramp:ramp*(end-start)/len}
 });
 // Station-to-station bearings set the direction elsewhere. Smooth
 // curvature belongs between platforms rather than sharp vertices at them.
 const rad=Math.PI/180;
 const direction=(a,b)=>Math.atan2((b.lon-a.lon)*Math.cos(rad*(a.lat+b.lat)/2),b.lat-a.lat);
 const chain=stations.slice(1).map((b,j)=>direction(stations[j],b));
 const legs=[];
 stations.forEach((p,j)=>{
   const back=chain[j-1]??chain[0],ahead=chain[j]??back;
   p.heading=(back+ahead)/2;
   p.bearing=(360+p.heading/rad)%360;
   if(!j)return;
   const a=stations[j-1];
   if(a.s>=byCode.VR.s&&p.s<=byCode.DRD.s)return;
   const start=a.s+120,end=p.s-460;
   // Hermite change of bearing on a rescaled track interval. Retain bends
   // in reversing sections where the average directions would cancel.
   const mid=(start+end)/2;
   for(const [lo,hi,u,v] of [[start,mid,a.heading,back],[mid,end,back,p.heading]]){
     const scale=3*(v-u)/(hi-lo);
     legs.push({lo,hi,scale})
   }
 });
 function bend(s){
   let coefficient=0;
   if(s>=corridor[0]&&s<=corridor[corridor.length-1]){
     // Blend the short, opposing yard easements in a moving local frame.
     // This prevents sudden scenery swings when looking far ahead at 8×.
     for(const c of curves)if(s>c.start-100&&s<c.end+100){
       const width=c.ramp+200;
       coefficient+=.5/c.radius*smooth((s-c.start+100)/width)*smooth((c.end+100-s)/width)
     }
   }else{
     for(const a of legs){
       if(s<a.lo)break;
       if(s<a.hi){
         const t=(s-a.lo)/(a.hi-a.lo);
         coefficient=a.scale*t*(1-t);
         break
       }
     }
   }
   // Keep the visible bridge deck straight even for coarsely located rivers.
   for(const b of R.bridges)if(s>=b.start-210&&s<=b.end+210)
     coefficient*=smooth(Math.max(b.start-s,s-b.end)/210);
   return Math.max(-.00032,Math.min(.00032,coefficient))
 }
 return {x,loop,profile,bend,moves,stations,turnouts,curves,outer,outerShift,slowDown,slowUp,suburban,upRoad,east,yardAt,platforms,
   setSixLine,get sixLine(){return sixLine},lineAt,runningCount,six,fastDown,upExpress,link,upLink,markerX,postX}
})();
