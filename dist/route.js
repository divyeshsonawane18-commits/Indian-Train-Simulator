/* The published 20901 calls use kilometre posts rounded to kilometres.
   Intermediate scenery, crossings, traffic and section speeds are illustrative. */
'use strict';
window.Route=(()=>{
 const metre=k=>(k-78)*1000, km=s=>78+s/1000;
 const stops=[],places=[];
 function place(k,code,name,local,hi,arr,dep){
   const q={s:metre(k),km:k,code,name,local,hi:hi||local,stop:arr!=null,arr:arr==null?null:arr*60,dep:dep==null?null:dep*60};
   places.push(q);if(q.stop)stops.push(q)
 }
 // Southern extension: WR division map, approximate offsets from MMCT.
 place(-4.48,'CCG','Churchgate','चर्चगेट');
 place(-3.18,'MEL','Marine Lines','मरीन लाइन्स');
 place(-2.27,'CYR','Charni Road','चर्नी रोड');
 place(-.89,'GTR','Grant Road','ग्रँट रोड');
 place(0,'MMCT','Mumbai Central','मुंबई सेंट्रल',null,0,0);
 place(1.7,'MX','Mahalaxmi','महालक्ष्मी');
 place(3.5,'PL','Lower Parel','लोअर परळ','लोअर परेल');
 place(4.9,'PBHD','Prabhadevi','प्रभादेवी');
 place(6,'DDR','Dadar','दादर');
 place(7.4,'MRU','Matunga Road','माटुंगा रोड');
 place(9,'MM','Mahim','माहीम');
 place(11,'BA','Bandra','वांद्रे','बांद्रा');
 place(12.6,'KHAR','Khar Road','खार रोड');
 place(14,'STC','Santacruz','सांताक्रूझ','सांताक्रुज़');
 place(16,'VLP','Vile Parle','विले पार्ले');
 place(18,'ADH','Andheri','अंधेरी');
 place(20.2,'JOS','Jogeshwari','जोगेश्वरी');
 place(22,'RMAR','Ram Mandir','राम मंदिर');
 place(23.5,'GMN','Goregaon','गोरेगाव','गोरेगांव');
 place(25.9,'MDD','Malad','मालाड');
 place(28,'KILE','Kandivali','कांदिवली');
 place(30,'BVI','Borivali','बोरिवली','बोरीवली',23,25);
 place(33,'DIC','Dahisar','दहिसर');
 place(36,'MIRA','Mira Road','मीरा रोड');
 place(39,'BYR','Bhayandar','भाईंदर');
 place(44,'NIG','Naigaon','नायगाव','नायगांव');
 place(48,'BSR','Vasai Road','वसई रोड');
 place(52,'NSP','Nalasopara','नालासोपारा');
 place(56,'VR','Virar','विरार');
 place(64,'VTN','Vaitarna','वैतरणा');
 place(72,'SAH','Saphale','सफाळे','सफाले');
 const kelve={s:710,km:78.71,name:'Kelve Road',code:'KLV',local:'केळवे रोड',hi:'केलवे रोड',stop:false};
 places.push(kelve);
 place(86,'PLG','Palghar','पालघर');
 place(92,'UOI','Umroli','उमरोळी','उमरोली');
 place(98,'BOR','Boisar','बोईसर');
 place(107,'VGN','Vangaon','वाणगाव','वानगांव');
 place(119,'DRD','Dahanu Road','डहाणू रोड','दहानु रोड');
 place(130,'GVD','Gholvad','घोलवड','घोलवड़');
 place(136,'BRRD','Bordi Road','बोर्डी रोड');
 place(140,'UBR','Umargam Road','ઉમરગામ રોડ','उमरगाम रोड');
 place(145,'SJN','Sanjan','સંજાણ','संजान');
 place(156,'BLD','Bhilad','ભીલાડ','भिलाड');
 place(163,'KEB','Karambeli','કરમબેલી','करमबेली');
 place(170,'VAPI','Vapi','વાપી','वापी',113,115);
 place(176,'BAGD','Bagwada','બગવાડા','बगवाड़ा');
 place(180,'UVD','Udvada','ઉદવાડા','उदवाड़ा');
 place(185,'PAD','Pardi','પારડી','पारडी');
 place(189,'ATUL','Atul','અતુલ','अतुल');
 place(194,'BL','Valsad','વલસાડ','वलसाड',138,140);
 place(203,'DGI','Dungri','ડુંગરી','डूंगरी');
 place(208,'JRS','Joravasan','જોરાવાસણ','जोरावासन');
 place(213,'BIM','Bilimora Jn','બીલીમોરા','बिलीमोरा');
 place(218,'AML','Amalsad','અમલસાડ','अमलसाड');
 place(224,'ACL','Ancheli','અંચેલી','अंचेली');
 place(228,'VDH','Vedchha','વેડછા','वेडछा');
 place(233,'NVS','Navsari','નવસારી','नवसारी',163,165);
 place(237,'MRL','Maroli','મરોલી','मरोली');
 place(247,'SCH','Sachin','સચિન','सचिन');
 place(253,'BHET','Bhestan','ભેસ્તાન','भेस्तान');
 place(259,'UDN','Udhna Jn','ઉધના','उधना');
 place(263,'ST','Surat','સુરત','सूरत',185,185);
 // JICA, Data Collection Survey on Road/Railway Bridge Sector,
 // final report pp. 3-50/51, table and inspection notes for Nos. 73/75.
 // https://openjicareport.jica.go.jp/pdf/12288031_01.pdf
 // Span counts, lengths and superstructure follow the surveyed bridges.
 // The positions of their abutments along this simulated route are estimates.
 const bridges=[
   ['Mahim–Bandra bridge',9.88,10.04],['Vasai Creek',40.2,41.65,73,29],['Vasai Creek · Panju north channel',42.22,42.77,75,11],['South Vaitarna',64.56,64.912],['North Vaitarna',65.84,66.242],
   ['Daman Ganga',167.74,168.24],['Par River',186.22,186.66],['Auranga River',195.54,195.94],
   ['Ambika River',214.2,214.64],['Purna River',234.16,234.55]
 ].map(([name,a,b,number,spans])=>{
   const start=Math.round(metre(a)),end=Math.round(metre(b));
   return spans?{name,start,end,number,spans,pitch:(end-start)/spans,boxGirder:true}:{name,start,end}
 });
 function nearest(s){
   let l=0,h=places.length-1;
   while(l<h){let m=(l+h)>>1;if(places[m].s<s)l=m+1;else h=m}
   return l&&Math.abs(s-places[l-1].s)<Math.abs(places[l].s-s)?places[l-1]:places[l]
 }
 function station(s){const p=nearest(s);return p!==kelve&&Math.abs(p.s-s)<700?p:null}
 function bridge(s){for(const b of bridges)if(s>=b.start&&s<=b.end)return b;return null}
 function area(s){
   const k=km(s);
   if(k>=9.65&&k<10.19)return 'creek';
   if(k>=2.7&&k<4.1)return 'industrial';
   if(k<20||k>=257)return 'metro';
   if(k>=9.65&&k<10.19||k>=37.1&&k<43.3||k>=62.6&&k<69.6)return 'creek';
   if(k<56.8||k>250)return 'suburb';
   if(k>=94&&k<102||k>=160&&k<168||k>=171&&k<=175||k>243&&k<=250)return 'industrial';
   if(Math.abs(nearest(s).s-s)<1350&&Math.abs(s-700)>1700)return 'town';
   return 'rural'
 }
 return {stops,places,km,station,bridge,bridges,area,nearest,dfc:s=>km(s)>=59}
})();

// Approach and departure posts share the authority used by the train.
// The Kelve running lines are handled by the dedicated loop interlocking.
(()=>{
 const stops=Route.stops;
 const posts=[-77957,-72200,...stops.slice(1).map(p=>p.s+43),-1035,-50,934];
 for(const p of posts.slice()){
   if(p===-77957||p===-1035||p===-50||p===934)continue;
   posts.push(p-1000,p-2000)
 }
 posts.sort((a,b)=>a-b);
 const lines=[];
 for(const p of posts){
   const prev=lines.at(-1);
   if(prev!==undefined&&p-prev>1680){
     const n=Math.round((p-prev)/1190);
     for(let i=1;i<n;i++)lines.push(Math.round(prev+(p-prev)*i/n))
   }
   lines.push(p)
 }
 function indexAt(s){
   let a=0,b=lines.length;
   while(a<b){const i=(a+b)>>1;if(lines[i]<s)a=i+1;else b=i}
   return a
 }
 Route.signalling=(r,id)=>{
   const train=r[id],x=train.s;
   if(!r.journey||r.canSwitch){
     if(id==='gj')return x<852?{s:852,aspect:r.released?'green':'red'}:null;
     if(x< -1035)return {s:-1035,aspect:r.cleared?'green':'yellow'};
     if(x< -50)return {s:-50,aspect:r.cleared?'green':'red'};
     return x<934?{s:934,aspect:'green'}:null
   }
   const locked=r.gate!=null?r.gate+25:stops[r.next].s+43;
   const first=indexAt(x),start=indexAt(x-1250);
   const aspects=pos=>{
     if(pos===-1035)return r.cleared?'green':'yellow';
     if(pos===-50)return r.cleared?'green':'red';
     if(pos<x&&pos>x-train.length-400)return 'red';
     return pos===locked?'red':pos===locked-1000?'yellow':pos===locked-2000?'double':'green'
   };
   r.posts=[];
   for(let i=start;i<lines.length&&lines[i]<=x+1250;i++){
     const s=lines[i];if(s===-1035||s===-50||s===934)continue;
     r.posts.push({s,aspect:aspects(s)})
   }
   if(first>=lines.length)return null;
   const s=lines[first];
   return {s,aspect:aspects(s)}
 };
})();

// Non-periodic track-fixed reference details. Use absolute sleeper indices
// in both renderers: a passing mark does not follow or reset with the camera.
window.RailMotion=(()=>{
 const hash=i=>{i=Math.imul(i|0,0x45d9f3b);i=Math.imul(i^(i>>>16),0x45d9f3b);return (i^(i>>>16))>>>0};
 const mark=i=>{const h=hash(i+4311);return h%17===0?2:h%7===0?1:0};
 const tone=i=>hash(i+18671)%5;
 // Ground-only shutter response. Gradually suppress the fine repetitive
 // sleeper frequencies while nonperiodic markings remain legible.
 const exposure=v=>Math.min(.88,Math.max(0,(v-9)/39));
 const cue=v=>Math.min(1,Math.max(0,(v-8)/(160/3.6-8)));
 // Low maintenance markers at irregular, metre-scale intervals. The
 // callers provide the actual running roads and reject platforms/bridges.
 const markers=(from,to,path,roads,excluded,emit)=>{
   for(let i=Math.floor(from/9)-1;i<=Math.ceil(to/9);i++){
     const h=hash(i+8711),s=9*i+1+h%7;
     if(s<from||s>=to||excluded(s))continue;
     const center=path(s),preferred=h&1?1:-1;
     for(const dir of [preferred,-preferred]){
       const x=center+dir*2.36;
       if(roads(s).some(r=>Math.abs(x-r)<2.12))continue;
       emit(x,s,h%4===0);break;
     }
   }
 };
 return {mark,tone,exposure,cue,markers};
})();
