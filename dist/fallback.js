/* RailPilot. Perspective canvas renderer for machines without WebGL.
 * Uses the same track, signal logic, rolling-stock atlases and camera pose.
 * Local coordinates are x across the line, y up and s = -z down the line.
 */
(() => {
'use strict';
const PI=Math.PI, sin=Math.sin, cos=Math.cos, abs=Math.abs, min=Math.min, max=Math.max;
const frac=x=>x-Math.floor(x);
const noise=i=>frac(sin(i*5.469+1.273)*2451.73);
const clamp=(x,a,b)=>min(b,max(a,x));
function surface(w,h,draw){
  const el=document.createElement('canvas'); el.width=w;el.height=h;
  draw(el.getContext('2d'),w,h);return el;
}
function gradient(g,y,h,...colors){
  const v=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));
  return v;
}
function oval(g,c,x,y,rx,ry=rx,a=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,PI*2);g.fill();
}
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
function text(g,c,t,x,y,size,font='Arial'){
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
  g.font='bold '+size+'px '+font+', sans-serif';g.fillText(t,x,y);
}
function ink(g,c,w,...p){
  g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();
}
function vegetation(seed,palm){
  return surface(312,368,(g,w,h)=>{
    let n=seed; const r=()=>noise(++n);
    const stem=135+r()*42;
    if(palm){
      for(let i=0;i<60;i++){
        let t=i/60;
        rect(g,i%4===0?'#746445':'#5c523b',156+(stem-156)*t*t-5+t*2,366-t*267,11-t*4,6);
      }
      for(let j=0;j<15;j++){
        const k=j%2?1:-1, d=k*(45+r()*100), lift=60+r()*130, drop=46+r()*64;
        const c=['#4d6b37','#38572f','#698339','#304f39','#91a742'][j%5];
        let a=stem,b=99;
        for(let i=1;i<30;i++){
          const t=i/29,x=stem+d*t,y=99-lift*t*(1-t)*1.7+drop*t*t;
          ink(g,c,3-t,a,b,x,y);
          const f=sin(t*PI)*26+2;
          ink(g,c,2.6,x,y,x+k*(7+f*.23),y+f*(1+r()*.9));
          ink(g,c,2.2,x,y,x+k*(4+f*.6),y-f*.29);
          a=x;b=y;
        }
      }
    } else {
      ink(g,'#544837',17,156,368,151,221,129,133);
      for(let i=0;i<14;i++){
        const x=62+r()*185,y=57+r()*135;
        ink(g,'#584c36',5,154,260,x,y);
      }
      const tone=[['#254e39','#476634','#577b3e','#799540','#9fac4f'],
                  ['#234e41','#386443','#45764a','#608c48','#88a452'],
                  ['#445f31','#587733','#738939','#99a242','#b1b653']][seed%3];
      for(let i=0;i<31;i++){
        const a=i*2.4,l=Math.sqrt(r()),x=156+cos(a)*l*106,y=142+sin(a)*l*87;
        const radius=25+r()*27;
        oval(g,tone[0],x,y,radius,radius*.88);
        for(let j=0;j<96;j++){
          const t=r()*2*PI,q=Math.sqrt(r())*radius;
          const u=cos(t)*q, v=sin(t)*q;
          const level=clamp(Math.floor(1.5+r()*1.9-(v+u*.6)/radius*1.9-y*.005),0,4);
          oval(g,tone[level],x+u,y+v*.88,2+r()*9,1+r()*8,t);
        }
      }
    }
  });
}
function backdrop(){
  return surface(1920,390,(g,w,h)=>{
    for(let i=0;i<18;i++){
      const x=118+noise(i)*(w-370),y=noise(i+8)*210+40;
      for(let j=0;j<11;j++){
        const n=i*11+j;
        oval(g,'rgba(255,255,249,.16)',x+noise(n)*145,y+noise(n+11)*11,noise(n+99)*82+18,noise(n+3)*16+4);
      }
    }
    ['#b7c3b5','#91afa4','#72998c','#638869'].forEach((c,i)=>{
      g.fillStyle=c;g.beginPath();g.moveTo(0,h);
      for(let x=0;x<=w;x+=3){
        const a=x*2*PI/w;
        const y=360-(1-i*.27)*(37+sin(a*3+i)*25+sin(6*a+i)*17+cos(a*19)*5+sin(29*a)*2)-noise(x+i)*(3+i);
        g.lineTo(x,y);
      }
      g.lineTo(w,h);g.fill();
    });
    for(let i=0;i<380;i++){
      let x=i*5.1;
      oval(g,i%2?'#52734a':'#678348',x,375,5+noise(i)*23,7+noise(i+3)*14);
    }
  });
}
function board(){
  return surface(640,284,g=>{
    rect(g,'#28251d',0,0,640,284);
    rect(g,'#ffcb32',6,6,628,272);
    text(g,'#261d0c','केळवे रोड',320,61,78);
    text(g,'#261d0c','केलवे रोड',320,143,70);
    text(g,'#211d19','KELVE ROAD',320,228,82);
  });
}
function endPanel(vb,tail,level=1){
  return surface(360,430,g=>{
    g.beginPath();g.roundRect(12,10,336,361,65);
    g.fillStyle=gradient(g,0,375,...(vb?['#afbccc','#fff','#e8eff7','#c2d3e8']:['#a29c87','#f8eed5','#e8e1cb','#b7aa92']));g.fill();
    g.save();g.clip();
    if(vb){
      g.beginPath();g.moveTo(7,50);g.lineTo(43,218);g.quadraticCurveTo(180,291,319,218);
      g.lineTo(353,50);g.lineTo(353,440);g.lineTo(7,440);g.fillStyle='#164897';g.fill();
      g.beginPath();g.roundRect(26,14,308,197,[79,79,45,45]);g.fillStyle='#112535';g.fill();
      g.beginPath();g.roundRect(39,52,282,135,[53,53,27,27]);g.fillStyle=gradient(g,52,135,'#2c4d66','#6d8ca2','#263f50');g.fill();
      text(g,'#ffce68','20901    GANDHINAGAR',180,37,14);
      ink(g,'#132637',4,62,179,194,110,242,109);
      ink(g,'#132637',4,143,179,264,113);
      rect(g,'#d9eafb',159,229,42,14);
      rect(g,'#fb762a',159,229,42,5);rect(g,'#229855',159,239,42,5);
      text(g,'#e0edff','वंदे भारत',180,271,20);text(g,'#e0edff','VANDE BHARAT',180,301,14);
      for(const x of [52,308]) {
        oval(g,'#0e2948',x,286,31,18);oval(g,tail?'#d83029':['#526273','#fff1bd','#fffffa'][level],x,286,23,9);
      }
    }else{
      rect(g,'#da4f23',0,217,360,32);rect(g,'#9d3929',0,333,360,40);
      for(const x of [27,187]){
        rect(g,'#342f29',x,58,145,130);
        rect(g,gradient(g,63,116,'#17354a','#648699','#214359'),x+5,63,135,116);
        for(let i=0;i<10;i++)rect(g,'#162635',x,65+12*i,145,2);
        ink(g,'#181e1d',4,x+15,169,x+105,95);
        rect(g,'#655947',x-9,261,44,29);
        oval(g,level?'#ffdca0':'#515762',x+13,275,12);
      }
      rect(g,'#201e1e',126,15,108,38);
      for(const x of [157,203])oval(g,['#55616a','#fff4c7','#ffffff'][level],x,34,15);
      rect(g,'#f6e7b8',115,208,130,44);text(g,'#271f1b','37826',180,232,32);
      text(g,'#372921','WAP 7',180,302,27);
    }
    g.restore();
    rect(g,'#273039',27,360,306,53);
    for(let x=47;x<327;x+=22)rect(g,'#535960',x,372,4,45);
    rect(g,'#101a1f',149,360,62,50);
    for(const x of [65,295])oval(g,'#182028',x,362,24);
  });
}


// Match cab glass and service indicators in both renderers. Keep the
// vector front available if the optional photograph does not load.
function trafficEnd(emu,tail,up=false,fast=false){
  if(emu&&window.WRStock?.front)return surface(496,565,(g,w,h)=>window.WRStock.face(g,w,h,tail,up,fast));
  return surface(320,420,(g,w,h)=>{
    const yellow=emu?'#ffcb37':'#2f668b',low=emu?'#794685':'#173f5c';
    g.beginPath();g.roundRect(6,12,308,347,[51,51,13,13]);
    g.fillStyle=gradient(g,8,351,'#c4ccca','#f3ecce',yellow,yellow,low);g.fill();
    g.save();g.clip();
    rect(g,yellow,3,73,314,236);rect(g,low,3,313,314,47);
    rect(g,emu?'#e7e3cc':'#ffce43',3,248,314,18);
    if(!emu)rect(g,'#d0e2dc',3,269,314,5);
    for(const x of [22,165]){
      g.beginPath();g.roundRect(x,82,132,134,13);g.fillStyle="#171e22";g.fill();
      const glass=gradient(g,91,114,'#0d2332','#55788f','#173142');
      rect(g,glass,x+7,90,118,114);
      rect(g,'#c2c19d',x+8,92,116,15);
      for(let i=0;i<10;i++)rect(g,'#152e35',x+6,113+i*10,120,2);
      ink(g,'#0b1625',5,x+9,208,x+75,124,x+96,124);
      rect(g,'#1c2931',x+27,273,77,29);
      for(const offset of [45,85]){
        oval(g,'#c3b995',x+offset,287,12);
        oval(g,tail?'#fc302e':'#fff6d2',x+offset,287,9);
      }
    }
    rect(g,'#111c22',74,35,172,36);
    text(g,'#ffbd48',emu?'MUMBAI':'INDIAN RAILWAYS',160,54,emu?20:14);
    rect(g,'#332d27',104,216,112,27);
    text(g,'#f4e9ce',emu?'6089':'WAG 12B',160,229,18);
    for(const x of [32,286]){
      rect(g,'#5f6b68',x-13,44,26,23);
      oval(g,tail?'#b62320':'#fff9d9',x,55,8);
    }
    for(let i=0;i<5;i++){
      rect(g,'rgba(70,51,33,.13)',5,308+i*7,310,2);
    }
    g.restore();
    rect(g,'#272d2e',11,348,298,53);
    for(let i=13;i<302;i+=13)rect(g,'#545961',i,367,2,40);
    for(const x of [57,260])oval(g,'#10191f',x,358,22);
    rect(g,'#3a3935',128,340,64,56);rect(g,'#121e23',135,344,50,39);
    rect(g,'#aca88a',47,346,18,4);
  });
}
const boxes=[
  ['#a84029','#2e5663'],['#bd6538','#48688f'],['#28827c','#c2c4bc'],['#304d76','#ac3a27'],
  ['#b6afa5','#9b542e'],['#963731','#e8b558'],['#344e63','#9e4545'],['#336a8a','#609689']
];
function cargoDoors(i){
  return surface(115,246,(g,w,h)=>{
    for(let k=0;k<2;k++){
      g.save();g.translate(0,k*123);
      rect(g,boxes[i][1-k],0,0,w,122);
      for(let x=4;x<109;x+=8){
        rect(g,'#151b1c55',x,5,3,110);rect(g,'#f9fae72e',x+3,5,2,110);
      }
      rect(g,'#18242b42',0,0,w,122);
      for(let x of [4,55,105])rect(g,'#19212784',x,1,5,122);
      for(let x of [16,41,72,96]){
        rect(g,'#413f37',x,6,4,111);rect(g,'#b9b3a1',x+2,7,2,109);
        for(let y of [10,41,88,102])rect(g,'#75736e',x-2,y,8,5);
      }
      rect(g,'#d9c881',74,73,19,14);
      rect(g,'#fff6d96b',3,4,w-6,2);rect(g,'#352c22a5',2,117,w-4,4);g.restore();
    }
  });
}
function railbed(src){
  const tile=surface(256,512,(g,w,h)=>{
    rect(g,'#756e62',0,0,w,h);
    if(src){
      for(let i=0;i<2;i++)g.drawImage(src,0,i*256,256,256);
      rect(g,'rgba(60,47,42,.20)',0,0,256,512);
    }else{
      const colors=['#5e5954','#887867','#9d9584','#574d48','#635850','#b5a492','#8e8172'];
      for(let i=0;i<27500;i++){
        const x=noise(i*3)*w,y=noise(i*3+1)*512,k=noise(i*3+2);
        rect(g,colors[i%7],x,y,1.1+k*3.4,.9+k*2.8);
        if(i%3===0)rect(g,'#4e474174',x-.74,y+.42,.84,1.41+k);
      }
    }
    const stain=g.createLinearGradient(0,0,w,0);
    for(const [k,c] of [[0,'#735c435c'],[.11,'#8771561a'],[.32,'#412a1c5c'],[.5,'#2a23265f'],[.68,'#412a1c5c'],[.89,'#8771561a'],[1,'#735c435c']])stain.addColorStop(k,c);
    rect(g,stain,0,0,w,h);
    for(let j=0;j<16;j++){
      const y=j*32+8;
      rect(g,'#352c25ad',51,y+2,147,15);
      rect(g,'#655746',55,y+1,146,13);
      rect(g,gradient(g,y,11,'#a89b86','#baab96','#968c7a'),55,y,146,11);
      rect(g,'#d4c1aa',56,y,144,1);
      rect(g,'#75695355',106,y,45,11);
      for(let x of [85,171]){
        rect(g,'#63503c',x-8,y-2,16,15);rect(g,'#3a322a',x-5,y-1,10,13);
        for(let u of [-8,5]){
          rect(g,'#75523f',x+u,y+1,3,9);rect(g,'#bf9271',x+u,y+2,2,5);
        }
      }
    }
    for(let x of [85,171]){
      rect(g,'#36282092',x-9,0,12,512);
      rect(g,'#44392e',x-3,0,6,512);
    }
    for(let j=0;j<1300;j++)rect(g,'#473f314c',54+noise(j)*149,noise(j+500)*h,noise(j+13)*2+.5,1.75);
  });
  const levels=[];
  for(const n of [256,128,64,32]){
    const source=n===256?tile:surface(n,2*n,g=>g.drawImage(tile,0,0,n,n*2));
    levels.push(new Uint32Array(source.getContext('2d').getImageData(0,0,n,n*2).data.buffer));
  }
  // Average across one sleeper period at oblique viewing angles. A normal
  // square mip alone aliases along the track and appears to bend the rails.
  for(let lod=0;lod<4;lod++){
    const n=256>>lod,src=levels[lod],avg=new Uint32Array(n*n*2);
    for(let q=0;q<n;q++){
      let rr=0,gg=0,bb=0;
      for(let j=0;j<n*2;j++){
        const col=src[j*n+q];rr+=col&255;gg+=col>>>8&255;bb+=col>>>16&255;
      }
      const color=0xff000000|(rr/(2*n)|0)|(gg/(2*n)<<8)|(bb/(2*n)<<16);
      for(let j=0;j<n*2;j++)avg[j*n+q]=color;
    }
    levels.push(avg);
  }
  return levels;
}

window.createFallbackRenderer=function(canvas){
  const g=canvas.getContext('2d',{alpha:false});
  const art=window.scenery||{},hasSky=!!(art.sky&&art.sky.width);
  let horizon=hasSky?art.sky:backdrop();
  const trees=Array.from({length:4},(_,i)=>art.trees&&art.trees[i]||vegetation(i*109+83,i>1));
  const doors=Array.from({length:8},(_,i)=>cargoDoors(i));
  const bed=railbed(art.ground&&art.ground.width?art.ground:null);
  // Independent ground-only mip chain (no repeated sleeper strips).
  const formation=art.ground?.width?[256,128,64,32].map(n=>{
    const tile=surface(n,n,ctx=>ctx.drawImage(art.ground,0,0,n,n));
    return new Uint32Array(tile.getContext('2d').getImageData(0,0,n,n).data.buffer);
  }):null;
  const rawUp=window.upX||((s)=>{const x=clamp((s+300)/300,0,1),y=clamp((1400-s)/300,0,1);return 5.6+6.8*x*x*(3-2*x)*y*y*(3-2*y);});
  let station=board();const ends=[endPanel(true,false),endPanel(true,true),endPanel(false,false),trafficEnd(true,false),trafficEnd(true,true),trafficEnd(false,false),
    endPanel(true,false,0),endPanel(false,false,0),endPanel(true,false,2),endPanel(false,false,2)];
  const wr=window.WRStock,wrBoards=new Map();
  function localEnd(tail,service){
    const up=service?.dir<0,fast=service?.id==='up'||/fast/i.test(service?.id||'');
    if(!up&&!fast)return ends[tail?4:3];
    const k=+up+2*(+fast)+4*(+tail);
    if(!wrBoards.has(k))wrBoards.set(k,trafficEnd(true,tail,up,fast));
    return wrBoards.get(k)
  }
  const sides={};
  for(const type of ['cab','vb','wap','gj','emu','local','wag',...Array.from({length:8},(_,i)=>'c'+i)]){
    try{ if(window.railTrainAtlas)sides[type]=window.railTrainAtlas(type); } catch(_){}
  }
  if(wr?.body&&window.railTrainAtlas)sides.first=window.railTrainAtlas('emu',false,true);
  // Immutable snapshots keep the browser from repeatedly synchronizing
  // source canvases for each perspective strip in a passing coach.
  let disposed=false;
  const bitmaps=[];
  if(typeof createImageBitmap==='function'){
    const freeze=(image,assign)=>{
      createImageBitmap(image).then(bitmap=>{
        if(disposed){bitmap.close();return;}
        if(atlas.has(image))atlas.set(bitmap,atlas.get(image));
        bitmaps.push(bitmap);assign(bitmap);
      }).catch(()=>{}); // Legacy browsers can still draw the source canvas.
    };
    freeze(horizon,b=>horizon=b);freeze(station,b=>station=b);
    for(const list of [trees,ends,sides,doors])for(const key in list)freeze(list[key],b=>list[key]=b);
  }
  let w=1,h=1,dpr=1,baseDpr=1;
  function resize(width,height,scale=1){
    w=max(1,width);h=max(1,height);baseDpr=dpr=scale;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  let ex,ey,es,fx,fy,fs,rx,rs,ux,uy,us,focus,halfW,halfH,tanH,near=.31,far,lite,loop;
  let viewMode,route,trip,nearStation,area,river,driver,lamps,orbitRange,stationActive,insideCoach=false,pantoAmount=1;
  // Track offsets use the same chainage as the simulation, including
  // every bogie behind the current cab. Never slide a whole consist sideways.
  let align=null,profile=null,west=0,roads=0,compact=null;
  const canonical=s=>compact?compact.unmap(s):s;
  const up=s=>rawUp(canonical(s));
  const localRoad=s=>compact?compact.local.road(s):LocalLine.road(s);
  const road=s=>align?align.x(s):0;
  const branch=s=>align&&abs(canonical(s))>1800?align.loop(s):window.loopX(canonical(s));
  const offsetEast=s=>align?.outerShift?align.outerShift(s):0;
  const outerAt=s=>align?align.outer(s):route&&!route.dfc(s)?'local':'freight';
  const suburban=s=>align&&align.suburban(s);
  const outerPath=(s,dir)=>suburban(s)?(dir>0?align.slowDown(s):align.slowUp(s)):(dir>0?22:28.4)+offsetEast(s);
  const westEdge=s=>suburban(s)?align.slowDown(s):branch(s)-yardOffset(s);
  const eastEdge=s=>suburban(s)?align.east(s)+yardOffset(s):outerAt(s)==='none'?12:28.4+offsetEast(s);
  const stationWest=s=>branch(s)-2.16;
  const signs=new Map(),facades=new Map();
  const isTown=zone=>zone==='metro'||zone==='suburb'||zone==='town';
  const outerTrack=service=>service&&(service.id==='dfcDown'||service.id==='dfcUp');
  const passengerPath=service=>outerTrack(service)?
    (s=>outerPath(s,service.id==='dfcDown'?1:-1)):compact?
      ((service.id==='up'||service.id==='expressUp')?(s=>suburban(s)&&service.family==='express'?align.upExpress(s):up(s)):
       service.id==='expressDown'?(s=>align.x(s)):service.id==='fastDown'?(()=>0):up):
      (window.runningPath?.(service)||up);
  const lineSix=s=>suburban(s)?align.upRoad(s):5.6;
  const downLink=s=>align?align.x(s):0;
  const upLink=s=>align?align.upExpress(s):0;
  const hasSix=s=>lineSix(s)>5.622;
  const hasDown=s=>align&&align.link(s);
  const hasUp=s=>align&&align.upLink(s);
  const platformAt=(s,stop=nearStation)=>compact?compact.compact.some(p=>s>=p.s-p.span&&s<=p.s+p.ahead):!!stop&&s>=stop.s-425&&s<=stop.s+50;
  // Display the first 200 m in a local tangent frame, with gradual easement
  // outside station throats. The railbed sampler uses the inverse displacement.
  let turn=0,curved=null;
  function bend(ds){
    if(curved){const q=clamp(ds+850,0,1699.999),i=Math.floor(q);return curved[i]+(curved[i+1]-curved[i])*(q-i)}
    return turn*ds*ds/(1+ds*ds/92000)
  }
  function routeContext(state){
    trip=state;route=state.journey&&(compact?.route||window.Route);
    align=route&&(compact?.align||window.Alignment);
    area=route?route.area(es):'rural';
    river=route?route.bridge(es):null;
    nearStation=route?(compact?compact.compact.find(p=>p.code===route.nearest(es).code):route.station(suburban(es)?es+155:es)):null;
    if(nearStation&&nearStation.code==='KLV'&&!compact)nearStation=null;
    profile=align&&nearStation?align.profile(nearStation.s):null;
    west=nearStation&&!localStation(nearStation)?branch(nearStation.s):0;
    const confirmed=nearStation&&window.StationLayouts?.get(nearStation.code)?.platforms;
    roads=profile&&localStation(nearStation)?(align.yardAt(nearStation.s)?.paths.length||0):profile?(nearStation.code!=='MMCT'&&confirmed?clamp(confirmed-4,0,4):clamp(profile.tracks-2-(west< -4?1:0)-(outerAt(nearStation.s)==='local'?2:0),0,4)):0;
    turn=0;curved=null;
    if(compact){curved=new Float64Array(1701);for(let i=0;i<curved.length;i++)curved[i]=compact.curve(es,es+i-850);turn=1;return}
    if(!route||abs(canonical(es))<2200||river)return;
    const measured=align?.bend(es);
    if(Number.isFinite(measured)){turn=measured;return;}
    const span=nearStation?clamp((abs(es-nearStation.s)-465)/235,0,1):1;
    let dry=1;
    for(const d of [65,150,220]){
      if(route.bridge(es-d)||route.bridge(es+d)){dry=(d-65)/220;break;}
    }
    turn=span*dry*clamp((abs(es)-2200)/600,0,1)*
      (.000215*sin(es*.00163)+.000069*sin(es*.00547));
  }
  // Transform into camera space before clipping, retaining precision on long runs.
  function v(x,y,s){
    x-=ex;y-=ey;s-=es;if(turn)x+=bend(s);
    return [x*rx+s*rs,x*ux+y*uy+s*us,x*fx+y*fy+s*fs];
  }
  function point(a){const f=focus/a[2];return [halfW+a[0]*f,halfH-a[1]*f];}
  function mix(a,b,t){return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];}
  function atNear(a,b){return mix(a,b,(near-a[2])/(b[2]-a[2]));}
  function visible(x,y,s,r){
    const p=v(x,y,s),f=p[2];
    return f+r>near&&f-r<far&&abs(p[0])<max(f,0)*tanH+r*(1+tanH)&&abs(p[1])<max(f,0)*halfH/focus+r*2;
  }
  function face(c,...pts){
    let outside=31;
    for(let i=0;i<pts.length&&outside;i++){
      const p=pts[i],z=p[2],u=z*tanH,f=z*halfH/focus;
      outside&=(z<near?1:0)|(p[0]<-u?2:0)|(p[0]>u?4:0)|(p[1]<-f?8:0)|(p[1]>f?16:0);
    }
    if(outside)return;
    let prev=pts[pts.length-1],count=0;
    g.beginPath();
    for(let i=0;i<pts.length;i++){
      let p=pts[i];
      if((p[2]<near)!==(prev[2]<near)){
        const q=point(atNear(prev,p));g.lineTo(q[0],q[1]);count++;
      }
      if(p[2]>=near){let q=point(p);g.lineTo(q[0],q[1]);count++;}
      prev=p;
    }
    if(count>=3){g.closePath();g.fillStyle=c;g.fill();}
  }
  function line(c,width,a,b,floor=.15,limit=1e3){
    if(a[2]<near&&b[2]<near)return;
    if(a[2]<near)a=atNear(a,b);if(b[2]<near)b=atNear(b,a);
    const d=focus*2/(a[2]+b[2]),u=point(a),q=point(b);
    if(max(u[0],q[0])<-8||min(u[0],q[0])>w+8||max(u[1],q[1])<-8||min(u[1],q[1])>h+8)return;
    ink(g,c,clamp(d*width,floor,limit),u[0],u[1],q[0],q[1]);
  }
  // A coach seen end-on from a neighbouring cab can cross the near plane.
  // Its unclipped quadrilateral may span thousands of pixels. For these faces
  // sample the atlas with an inverse homography, bounded by the viewport.
  const atlas=new WeakMap();
  for(const img of Object.values(sides)){
    if(!img)continue;
    const data=img.getContext('2d').getImageData(0,0,img.width,img.height).data;
    atlas.set(img,{pixels:new Uint32Array(data.buffer),stride:img.width});
  }
  // Exposure is along the coach side. Cache a short, longitudinally
  // integrated atlas for fast cross-passes instead of ghosting the whole
  // frame. No blur when two coaches run side-by-side at the same speed.
  const integrated=new WeakMap();
  function sliding(src){
    if(integrated.has(src))return integrated.get(src);
    const w=src.width,h=src.height;
    const shot=surface(w,h,c=>{
      c.globalCompositeOperation='lighter';
      for(let i=-4;i<=4;i++){
        c.globalAlpha=(5-abs(i))/25;
        c.drawImage(src,i,0);
      }
    });
    atlas.set(shot,{pixels:new Uint32Array(shot.getContext('2d').getImageData(0,0,w,h).data.buffer),stride:w});
    integrated.set(src,shot);
    return shot;
  }
  const TW=856,TH=616;
  const patch=surface(TW,TH,()=>{}),pg=patch.getContext('2d');
  const buffer=pg.createImageData(TW,TH),pixels=new Uint32Array(buffer.data.buffer);
  function cross3([x,y,z],[i,j,k]){return [y*k-z*j,z*i-x*k,x*j-y*i];}
  function blend(a,b,t){
    const rb=(((a&0xff00ff)*(256-t)+(b&0xff00ff)*t)>>>8)&0xff00ff;
    const gr=(((a&0xff00)*(256-t)+(b&0xff00)*t)>>>8)&0xff00;
    return 0xff000000|gr|rb;
  }
  function perspective(src,a,b,d,p,q,e,f,sx,sy,sw,sh){
    const left=max(0,Math.floor(min(p[0],q[0],e[0],f[0]))),right=min(w,Math.ceil(max(p[0],q[0],e[0],f[0])));
    if(right-left<2)return;
    const yAt=(u,v,x)=>u[1]+(v[1]-u[1])*clamp((x-u[0])/(v[0]-u[0]||1),0,1);
    const top=max(0,Math.floor(min(yAt(p,e,left),yAt(p,e,right))));
    const bottom=min(h,Math.ceil(max(yAt(q,f,left),yAt(q,f,right))));
    if(bottom-top<2)return;
    const dx=right-left,dy=bottom-top;
    const nx=min(TW,Math.ceil(dx*min(1.1,dpr))),ny=min(TH,Math.ceil(dy*min(1.1,dpr)));
    const U=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],V=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    const I=cross3(V,a),J=cross3(a,U),K=cross3(U,V);
    const ox=left-halfW+dx/(2*nx),oy=halfH-top-dy/(2*ny);
    const start=P=>P[0]*ox+P[1]*oy+P[2]*focus;
    const u0=start(I),v0=start(J),z0=start(K);
    const ux=I[0]*dx/nx,vx=J[0]*dx/nx,zx=K[0]*dx/nx;
    const uy=I[1]*dy/ny,vy=J[1]*dy/ny,zy=K[1]*dy/ny;
    const tex=src.pixels,stride=src.stride;
    for(let j=0;j<ny;j++){
      let u=u0-j*uy,v=v0-j*vy,z=z0-j*zy;
      for(let i=0,addr=j*TW;i<nx;i++,u+=ux,v+=vx,z+=zx,addr++){
        const inv=1/z,r=u*inv,t=v*inv;
        if(r<0||t<0||r>1||t>1){pixels[addr]=0;continue;}
        const x=sx-.5+r*sw,y=sy-.5+t*sh,x0=x|0,y0=y|0;
        const ix=((x-x0)*256)|0,iy=((y-y0)*256)|0;
        const k=y0*stride+x0;
        pixels[addr]=blend(blend(tex[k],tex[k+1],ix),blend(tex[k+stride],tex[k+stride+1],ix),iy);
      }
    }
    pg.putImageData(buffer,0,0,0,0,nx,ny);
    g.drawImage(patch,0,0,nx,ny,left,top,dx,dy);
  }
  // Map a vertical plane in short affine strips. Subdivide more near the eye.
  function panel(img,a,b,c,d,sx=0,sy=0,sw=img.width,sh=img.height,flat=false){
    const l=min(a[2],d[2]), r=min(b[2],c[2]);
    if(l<near&&r<near)return;
    if(l<near){const k=(near-l)/(r-l);a=mix(a,b,k);d=mix(d,c,k);sx+=sw*k;sw*=1-k;}
    if(r<near){const k=(near-r)/(l-r);b=mix(b,a,k);c=mix(c,d,k);sw*=1-k;}
    if(sw<.01)return;
    let p=point(a),q=point(d),e=point(b),f=point(c);
    if(min(p[0],q[0],e[0],f[0])>w||max(p[0],q[0],e[0],f[0])<0)return;
    const span=Math.hypot(p[0]-e[0],p[1]-e[1]);
    const slope=Math.abs(p[1]-e[1]-q[1]+f[1]);
    if(!flat&&atlas.has(img)&&span>68&&slope>9){
      perspective(atlas.get(img),a,b,d,p,q,e,f,sx,sy,sw,sh);return;
    }
    const count=clamp(Math.ceil(span/(lite?48:30)+slope/(lite?6:2.75)),1,lite?45:108);
    const za=(a[2]+d[2])*.5,zb=(b[2]+c[2])*.5;
    let t=0;
    for(let i=1;i<=count;i++){
      const k=i/count, next=k*za/(zb*(1-k)+k*za),u=point(mix(a,b,next)),z=point(mix(d,c,next));
      const xx=(u[0]-p[0]+z[0]-q[0])*.5,xy=(u[1]-p[1]+z[1]-q[1])*.5,
        yx=(q[0]-p[0]+z[0]-u[0])*.5,yy=(q[1]-p[1]+z[1]-u[1])*.5;
      const x0=(p[0]+q[0]-yx)*.5,y0=(p[1]+q[1]-yy)*.5;
      const pad=min(.14,(.8+.29*abs(z[0]-u[0]-q[0]+p[0]))/max(abs(xx),abs(xy),1));
      g.setTransform(dpr*xx,dpr*xy,dpr*yx,dpr*yy,dpr*x0,dpr*y0);
      g.drawImage(img,sx+t*sw,sy,sw*(next-t),sh,-pad,0,1+2*pad,1);
      t=next;p=u;q=z;
    }
    g.setTransform(dpr,0,0,dpr,0,0);
  }
  function billboard(img,x,y,s,width,height,crop=1){
    const a=v(x,y,s),b=v(x,y+height,s);
    if(a[2]<near||b[2]<near)return;
    const p=point(a),q=point(b),px=width*focus/((a[2]+b[2])*.5);
    if(p[0]+px<0||p[0]-px>w||q[1]>h||p[1]<0)return;
    g.drawImage(img,0,0,img.width,img.height*crop,(p[0]+q[0]-px)*.5,q[1],px,(p[1]-q[1])*crop);
  }
  let wet=false,mist=false;
  function cityPanorama(y,opacity){
    const img=art.skyline;if(!img||opacity<.01)return;
    const angle=Math.atan2(fx,fs),along=fs>=0?430:-430;
    const target=v(ex,0,es+along),center=target[2]>near?clamp(point(target)[0],w*.33,w*.67):halfW;
    // The low, distant city is behind the railway (not a nearby building).
    // Place separate taller photo banks on the shoulders; leave the actual
    // running-road sightline free of large silhouettes. No translucent
    // vertical masks are used, which would make towers look like ghosts.
    const H=focus*.12,W=max(img.width/img.height*H,w*.8);
    const shift=frac(angle/PI+es*.000025)*2*W;
    g.globalAlpha=opacity*.52;
    for(let i=-1;i<=4;i++){
      const left=halfW-shift+i*W;if(left>w||left+W<0)continue;
      g.save();if(i%2){g.translate(left+W,0);g.scale(-1,1)}
      g.drawImage(img,i%2?0:left,y-H-3,W+1,H);g.restore();
    }
    const gate=w*.10,bankH=focus*.40,sw=img.width*.45,sh=img.height;
    // Select a complete section of the panorama for each side. At this
    // distance the photo sits behind the closer opaque trackside models.
    const leftEnd=center-gate,rightStart=center+gate;
    const bankW=max(w*.52,sw/sh*bankH);
    const sxL=img.width*.04,sxR=img.width*.54;
    g.globalAlpha=opacity*.83;
    g.drawImage(img,sxL,0,sw,sh,leftEnd-bankW,y-bankH,bankW,bankH);
    g.drawImage(img,sxR,0,sw,sh,rightStart,y-bankH,bankW,bankH);
    g.globalAlpha=1;
  }
  function sky(){
    const y=halfH+focus*fy/uy;
    rect(g,gradient(g,y-h*.74,h*.74,'#4e99d9','#87c2ee','#dbeced','#faf3dc'),0,0,w,h);
    const urbanSky=compact&&(route.km(es)<56.1||isTown(area));
    if(urbanSky){
      // Use the original photograph's cloud and sky region, not its hills.
      // Preserve the subtle warm dawn light visible in the earlier version.
      rect(g,gradient(g,y-h*.74,h*.74,'#79b5dc','#aacfe0','#d4e0dd','#e7dfcb'),0,0,w,h);
      if(hasSky&&y>0){
        const sh=horizon.height*.61,hh=max(y,h*.68),ww=max(w,horizon.width/sh*hh);
        const shift=frac(Math.atan2(fx,fs)/PI+es*.000014)*ww;
        for(let i=-1;i<=2;i++){
          const left=-shift+i*ww;if(left>w||left+ww<0)continue;
          g.save();if(i%2){g.translate(left+ww,0);g.scale(-1,1)}
          g.drawImage(horizon,0,0,horizon.width,sh,i%2?0:left,y-hh,ww+.5,hh);g.restore();
        }
      }
    }else if(hasSky){
      const ratio=horizon.width/horizon.height;
      const hh=max(w/ratio,h*.84,focus*.86),ww=ratio*hh;
      const offset=frac(.25+Math.atan2(fx,fs)/PI)*ww*2;
      const top=y-.80*hh;
      for(let i=0;i<3;i++){
        const left=halfW-offset+i*ww;
        if(left>w||left+ww<0)continue;
        if(i%2){g.save();g.translate(left+ww,top);g.scale(-1,1);g.drawImage(horizon,0,0,ww+.65,hh);g.restore();}
        else g.drawImage(horizon,left,top,ww+.65,hh);
      }
      // Above a steep camera angle, the horizon can lie outside the viewport.
      if(halfW-offset>0){
        g.save();g.translate(halfW-offset,top);g.scale(-1,1);g.drawImage(horizon,0,0,ww+.65,hh);g.restore();
      }
    }else{
      const skyScale=max(w/1880,h/950,.6),tw=horizon.width*skyScale,left=frac(Math.atan2(fx,fs)*.5/PI*3)*tw;
      g.drawImage(horizon,-left,y-378*skyScale,tw,390*skyScale);
      g.drawImage(horizon,tw-left,y-378*skyScale,tw,390*skyScale);
    }
    if(wet||mist){
      const veil=gradient(g,y-h*.64,h*.66,...(wet?['#2a455ded','#516b83c9','#8299a9bd','#a8bdcaed']:['#afb7baa8','#ded8c7bb','#eee6d9dc','#f0eadceb']));
      rect(g,veil,0,0,w,h);
    }
    if(urbanSky){
      const weight=z=>z==='metro'?1:z==='suburb'?.82:z==='town'?.65:z==='industrial'?.75:z==='creek'?.65:.35;
      let city=0;for(let j=-6;j<=6;j++)city+=weight(route.area(es+j*32))*(7-abs(j))/49;
      cityPanorama(y,city*(wet?.48:mist?.35:1));
    }
    if(art.skyline&&route&&!compact){
      const img=art.skyline;
      // Fade the skyline before and after a district without changing scale.
      const weight=z=>z==='metro'?1:z==='suburb'?.68:z==='town'?.32:0;
      let city=0;
      for(let j=-6;j<=6;j++)city+=weight(route.area(es+j*64))*(7-abs(j))/49;
      const H=focus*.55,W=max(img.width/img.height*H,w*.91);
      const scroll=frac((Math.atan2(fx,fs)/PI*2+es*.000125)*.5)*2*W;
      g.globalAlpha=city*(wet?.35:mist?.22:.81);
      for(let i=-1;city>0&&i<=3;i++){
        const left=halfW-scroll+i*W;
        if(left>w||left+W<0)continue;
        g.save();
        if(i%2){g.translate(left+W,0);g.scale(-1,1);}
        g.drawImage(img,i%2?0:left,y-H*.96,W+1,H);g.restore();
      }
      g.globalAlpha=1;
    }
    const sun=v(ex+470,ey+155,es+720);
    if(sun[2]>0&&!wet&&!mist&&!urbanSky){
      const p=point(sun),r=.30*focus;
      const glow=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r);
      glow.addColorStop(0,'#ffffed');glow.addColorStop(.044,'#fffbd9');
      glow.addColorStop(.074,'#fff4bd8b');glow.addColorStop(.33,'#ffdc8541');glow.addColorStop(1,'#ffe1a200');
      rect(g,glow,p[0]-r,p[1]-r,r*2,r*2);
    }
    const fade=hasSky&&!urbanSky?h*.119:0;
    rect(g,urbanSky?gradient(g,y,h*.45,'#b8b3a97a','#b1a38b','#9b8b72','#8c806a'):gradient(g,y,h*.5,hasSky?'#86864c00':'#98a157','#8a914f','#a5995a','#808042'),0,y,w,h+max(0,-y));
    if(fade>0)rect(g,gradient(g,y,fade,'#93995600','#8e9555'),0,y+fade*.2,w,h+max(0,-y));
    if(river||area==='creek'||isTown(area)){
      const wet=river||area==='creek';
      rect(g,gradient(g,y,h*.31,wet?'#d2cbb100':'#88776000',wet?'#889a99':'#968573',wet?'#789291':'#847564'),0,y,w,h+max(0,-y));
      if(river?.boxGirder){
        // The creek continues beyond the nearby geometry. Avoid a grass
        // seam where the far tiles end in the elevated corridor camera.
        rect(g,gradient(g,y,max(8,focus*(ey+5.4)/far),'#cad0ba48','#a5b5aa','#839e94'),0,y,w,h+max(0,-y));
      }
    }
  }
  function slab(x0,x1,y,s0,s1,color,dx=0){
    face(color,v(x0,y,s0),v(x1,y,s0),v(x1+dx,y,s1),v(x0+dx,y,s1));
  }
  function wall(x,y0,y1,s0,s1,color,dx=0){
    face(color,v(x,y0,s0),v(x,y1,s0),v(x+dx,y1,s1),v(x+dx,y0,s1));
  }
  function cross(x0,x1,y0,y1,s,color){
    face(color,v(x0,y0,s),v(x1,y0,s),v(x1,y1,s),v(x0,y1,s));
  }
  // Multiple running roads, crossovers and loops. Resolve the visible ground
  // once per scan line. Higher mip levels keep sleepers stable at a distance.
  const GW=1032,GH=600;
  let groundExposure=0,motionBudget=1;
  const wear=new Uint8Array(8192);
  for(let i=0;i<wear.length;i++)wear[i]=[0,16,32,8,22][RailMotion.tone(i)];
  const wearColor=0xff544d42;
  const laneCanvas=surface(GW,GH,()=>{}),lg=laneCanvas.getContext('2d');
  const laneBuffer=lg.createImageData(GW,GH),lanePixels=new Uint32Array(laneBuffer.data.buffer);
  const offset=new Float32Array(1800),turnout=new Float32Array(1800),outerLane=new Float32Array(1800);
  const westFormation=new Float32Array(1800),eastFormation=new Float32Array(1800);
  const extraPath=i=>s=>compact?.extraRoads(s)[i]?.(s)??lineSix(s);
  const extraOn=i=>s=>!!compact?.extraRoads(s)[i]?.on(s);
  const expressBeds=[lineSix,downLink,upLink,branch,extraPath(0),extraPath(1)].map((path,i)=>({path,active:[hasSix,s=>!!compact||hasDown(s),hasUp,s=>abs(branch(s))>.01,extraOn(0),extraOn(1)][i],samples:new Float32Array(1800)}));
  const flecks=new Uint8Array(65536),dust=new Uint32Array(65536);
  for(let i=0;i<flecks.length;i++){
    const v=noise(i*21+418),m=noise(i+6281),q=noise((i>>10)*64+((i&255)>>2));
    flecks[i]=v*255;
    const a=(3+20*m+10*q)|0;
    dust[i]=(a<<24)|(v+q*.25<.66?0x0016252d:0x00a3d7e8);
  }
  function drawBeds(){
    const y0=clamp(Math.floor(halfH+fy*focus/uy+focus*(ey-.32)/775),0,h);
    if(y0>=h-1)return;
    const nx=max(80,min(GW,Math.ceil(w*dpr*motionBudget))),ny=max(40,min(GH,Math.ceil((h-y0)*dpr*motionBudget)));
    const sx=w/nx/focus, sy=(h-y0)/ny/focus,u=(.5*w/nx-halfW)/focus;
    const start=Math.floor(es)-900;
    // The settled express road can be offset from the main pair even
    // north of Mumbai. It must retain its ballast and sleepers after
    // the turnout (the old urban-only gate made that road look bare).
    const extra=align&&(!!compact||canonical(es)< -46300);
    if(extra)for(const {path,active,samples} of expressBeds){
      for(let i=0;i<1800;i+=5){
        const a=start+i,here=path(a),gradient=(path(a+5)-here)*.2;
        const used=active(a+2.5);
        for(let j=0;j<5;j++)samples[i+j]=used?here+gradient*j:150
      }
    }
    // 5 metre lookup samples cover the frustum. The same interpolation
    // tracks the sleepers under an eased junction and a curving freight pair.
    for(let i=0;i<1800;i+=5){
      const a=start+i,b=a+5;
      const lu=up(a),du=(up(b)-lu)*.2,lw=loop(a),dw=(loop(b)-lw)*.2;
      const le=outerAt(a)==='none'?1e4:outerPath(a,1),de=(outerPath(b,1)-le)*.2;
      for(let j=0;j<5;j++){
        offset[i+j]=lu+j*du;turnout[i+j]=lw+j*dw;
        outerLane[i+j]=le+j*de;
        if(trip.local){westFormation[i+j]=westEdge(a+j)-3.4;eastFormation[i+j]=eastEdge(a+j)+3.4;}
      }
    }
    const lift=(ey-.31)/(ey+.11);
    for(let j=0;j<ny;j++){
      const v=(halfH-y0)/focus-(j+.5)*sy;
      const dist=(ey+.11)/(-fy-v*uy),addr=j*GW;
      if(dist<=0||dist*lift>755){lanePixels.fill(0,addr,addr+nx);continue;}
      const fade=clamp(Math.round(255-(dist-far*.43)*.5),0,255)<<24;
      const scatter=clamp((155-dist)*.011,0,1);
      const stepX=dist*rx*sx,stepS=dist*rs*sx;
      const lod=dist>focus*.195?3:dist>focus*.088?2:dist>focus*.044?1:0;
      const n=256>>lod,k=n*.2,mask=n*2-1;
      const footprint=dist*dist*sy/(ey+.11);
      const blur=clamp(Math.max((footprint-.115)*3.9,groundExposure*.92*clamp((85-dist)/55,0,1)),0,1);
      const tex=bed[lod],avg=bed[lod+4];
      let x=ex+dist*(fx+rx*u+ux*v),s=es+dist*(fs+rs*u+us*v);
      for(let i=0;i<nx;i++,x+=stepX,s+=stepS){
        let t=s,dx=32,worldX=x;if(turn)x-=bend(s-es);
        if(x<15.4&&x>-15.3){
          if(x<2.5){
            dx=x;
            if(x<-.32){
              const key=s-start,a=key|0;
              if(a>=0&&a<1799){
                const local=x-turnout[a]-(key-a)*(turnout[a+1]-turnout[a]);
                if(abs(local)<abs(dx))dx=local;
              }
            }
          }else{
            const key=s-start,a=key|0;
            if(a>=0&&a<1799)dx=x-offset[a]-(key-a)*(offset[a+1]-offset[a]);
          }
        }
        if(extra&&x>-34&&x<48&&abs(dx)>.015){
          const f=s-start,u=f|0;
          if(u>=0&&u<1799)for(let j=0;j<expressBeds.length;j++){
            const data=expressBeds[j].samples;
            if(data[u]>80||data[u+1]>80)continue;
            const delta=x-data[u]-(f-u)*(data[u+1]-data[u]);
            if(abs(delta)<abs(dx))dx=delta
          }
        }
        if(abs(dx)>2.26){
          if(x< -2||ex<0||x>9||ex>12){
            const sf=es+(s-es)*lift,j=sf-start,ix=j|0;
            if(ix>=0&&ix<1799){
              const xf=ex+(x-ex)*lift-outerLane[ix]-(j-ix)*(outerLane[ix+1]-outerLane[ix]);
              const dfc=xf-(xf<3.2?0:6.4);
              if(abs(dfc)<abs(dx)){dx=dfc;t=sf;}
            }
          }
          if(abs(x)<abs(dx)){dx=x;t=s;}
          const key=((Math.floor(t*18)&255)<<8)|(Math.floor(x*18)&255);
          if(abs(dx)>2.24+flecks[key]*.00197){
            // Continue the ballast across the six-foot using a separate
            // ground-only atlas. Clip to the corridor and skip water.
            const fi=(s-start)|0;
            if(trip.local&&!river&&formation&&fi>=0&&fi<1800&&x>=westFormation[fi]&&x<=eastFormation[fi]){
              const mask2=n-1,scale=n/3.5;
              const sample=formation[lod][(Math.floor(t*scale)&mask2)*n+(Math.floor(x*scale)&mask2)];
              const opacity=Math.round((fade>>>24)*.88);
              lanePixels[addr+i]=((sample&0xffffff)|(opacity<<24))>>>0;
            }else if(abs(dx)<3.12&&dist<155){
              const edge=(flecks[key]+30)*(3.17-abs(dx))*scatter;
              lanePixels[addr+i]=(edge<<24)|(flecks[key]&1?0x00384653:0x00596b74);
            }else{
              const grain=dust[key];
              lanePixels[addr+i]=scatter===1?grain:scatter===0?0:((grain>>>24)*scatter<<24)|(grain&0xffffff);
            }
            x=worldX;continue;
          }
        }
        x=worldX;
        const ti=(Math.floor(t*k)&mask)*n+clamp((dx*k+n*.5)|0,0,n-1);
        const stone=blur<.01?tex[ti]:blur>.99?avg[ti]:blend(tex[ti],avg[ti],(blur*256)|0);
        // Absolute longitudinal variation: do not let every concrete sleeper
        // and ballast patch repeat at the same frequency as the frame rate.
        const shade=Math.min(70,wear[Math.floor(t*1.6)&8191]+wear[Math.floor(t*.29+dx*1.5)&8191]);
        lanePixels[addr+i]=((shade?blend(stone,wearColor,shade):stone)&0xffffff)|fade;
      }
    }
    lg.putImageData(laneBuffer,0,0,0,0,nx,ny);
    g.drawImage(laneCanvas,0,0,nx,ny,0,y0,w,h-y0);
  }
  const lines=[
    {offset:()=>0,height:0,sign:-1},
    {offset:s=>loop(s),height:0,sign:-1,branch:true},
    {offset:s=>up(s),height:0,sign:1},
    {offset:lineSix,height:0,sign:-1,on:hasSix},
    {offset:downLink,height:0,sign:-1,on:hasDown,points:true},
    {offset:upLink,height:0,sign:1,on:hasUp,points:true},
    {offset:s=>outerPath(s,1),height:.42,sign:-1,freight:true},
    {offset:s=>outerPath(s,-1),height:.42,sign:1,freight:true},
    ...[0,1].map(i=>({offset:extraPath(i),height:0,sign:1,on:extraOn(i)}))
  ];
  const jointColours=['#827262','#998772','#b0987e','#8d7c69'];
  function way(s,t,route){
    if(route.on&&!route.on((s+t)*.5))return;
    const x=route.offset(s),dx=route.offset(t)-x,y=route.height,dist=abs(s-es);
    if(route.freight&&outerAt((s+t)*.5)==='none')return;
    if(route.branch&&abs(x)+abs(x+dx)<.014)return;
    if(!visible(x+dx*.5,y,(s+t)*.5,5.8))return;
    // Distinct weathered sleeper ends and painted inspection marks. These
    // are fixed to the track, comfortably inside the ballast shoulder.
    if(dist<125&&(!route.branch&&!route.points||abs(x)>2.8)){
      for(let j=0;j<16;j++){
        const at=s+(j+.4)*.625,id=Math.floor(at/.625),kind=RailMotion.mark(id);
        if(!kind)continue;
        const cx=route.offset(at),clr=kind===2?'#d5c7a5':'#81736a';
        for(const side of [-1,1]){
          const edge=cx+side*1.22;
          slab(edge-.19,edge+.19,y-.052,at-.11,at+.11,clr,route.offset(at+.11)-cx);
        }
        if(kind===2){
          // Irregular, longer-lived ballast weathering beside selected ties.
          const side=id%2?1:-1,edge=cx+side*1.78;
          slab(edge-.23,edge+.23,y-.17,at-.43,at+.45,'#a89b84',route.offset(at+.45)-cx);
        }
      }
    }
    if((route.points||route.branch&&x>0&&abs(dx)>.01)&&dist<105){
      // Long junction bearers, crossing noses and check rails. Clear the
      // through route by selecting the nearest stock rail at each sleeper.
      const roads=[...(route.branch?[]:[loop((s+t)*.5)]),lineSix((s+t)*.5),0,5.6];
      for(let j=0;j<16;j++){
        const at=s+(j+.27)*.625,x0=x+dx*(j+.27)/16;
        let delta=4;
        for(const stock of roads)if(abs(x0-stock)<abs(delta))delta=x0-stock;
        if(abs(delta)>.04&&abs(delta)<2.86){
          slab(min(x0-delta,x0)-1.37,max(x0-delta,x0)+1.37,-.104,at,at+.207,'#8c847a');
          if(abs(delta)>1.1&&abs(delta)<2.24){
            const nose=x0-Math.sign(delta)*.69;
            line('#624b40',.103,v(nose,-.034,at),v(nose+dx*.0625,-.034,at+.625));
            line('#e6d6ba',.04,v(nose,.006,at),v(nose+dx*.0625,.006,at+.625))
          }
        }
      }
    }
    if(route.branch&&x>-4.18&&x<-.06&&dist<78){
      for(let i=0;i<16;i++){
        const ss=s+i*.625,a=x+dx*i/16;
        // Longer bearers tie the stock rails and the moving points together.
        slab(a-1.37,1.37,-.095,ss+.15,ss+.36,jointColours[i%4],dx*.021);
        for(const d of [-.84,.84]){
          slab(a+d-.12,a+d+.12,-.078,ss+.15,ss+.35,'#534334',dx*.021);
        }
      }
    }
    if(route.branch&&dist<112&&abs(dx)>.015){
      // Toe, stretcher bars, wing rail, V crossing and opposing check rail.
      const sx=(q)=>s+(q-x)*10/dx,enter=dx<0?1:-1;
      const contains=q=>sx(q)>=s&&sx(q)<t;
      if(contains(-.14)){
        const toe=sx(-.14);
        for(const q of [toe,toe+enter*1.47]){
          slab(-2.58,1.04,-.065,q-.11,q+.11,'#393a38');
          line('#91887a',.054,v(-2.61,-.04,q),v(.82,-.04,q));
        }
        const u=toe-1,z=toe+1;
        wall(-2.38,-.11,.26,u,z,'#4f524f');slab(-2.99,-2.38,.26,u,z,'#837c6b');
        for(const p of [u,z])cross(-2.99,-2.38,-.11,.26,p,'#5d5d56');
        slab(-2.87,-2.51,.265,u+.23,u+.38,road(toe)<-.05?'#fcce42':'#d2d1ca');
        for(const q of [-.838,.838]){
          const side=q<0?-1:1;
          const l=toe-2.1*enter,r=toe+11.4*enter;
          const ax=q-side*.046,bx=q+loop(r);
          line('#42382d',.132,v(ax,-.045,l),v(bx,-.045,r));
          line('#dbd0b7',.041,v(ax,.008,l),v(bx,.008,r));
        }
      }
      if(contains(-1.676)){
        const frog=sx(-1.676);
        for(const start of [.67,-.69]){
          const branchSide=start<0;
          for(let i=-4;i<4;i++){
            const p=frog+i*1.46,q=p+1.46;
            const a=start+(branchSide?loop(p):0)+(i===-4?-.16:0);
            const b=start+(branchSide?loop(q):0)+(i===3?-.16:0);
            line('#3e362d',.138,v(a,-.052,p),v(b,-.052,q));
            line('#c3b392',.077,v(a,-.008,p),v(b,-.008,q));
          }
        }
        const gap=-.838;
        face('#443b2d',v(gap-.187,-.033,frog-4),v(gap+.188,-.033,frog-4),
             v(gap+.188,-.033,frog+4),v(gap-.187,-.033,frog+4));
        for(const q of [-1,1]){
          const z=frog+q*4.3;
          line('#f1e1c1',.059,v(gap,.007,frog),v(gap,.007,z));
          line('#dbcbac',.059,v(gap,.007,frog),v(loop(z)+.838,.007,z));
        }
      }
    }
    if(route.freight){
      const edge=ex>x?2.42:-2.42;
      face('#776757',v(x+edge,y-.111,s),v(x+dx+edge,y-.111,t),v(x+dx+edge*1.24,-.23,t),v(x+edge*1.24,-.23,s));
    }
    for(const d of [-.838,.838]){
      const q=x+d,h=ex<q?-.036:.036;
      if(dist<62){
        wall(q+h,y-.14,y,s,t,'#593e2c',dx);
        slab(q-.074,q+.074,y-.102,s,t,'#684430',dx);
      }
      line('#463426',.089,v(q,y-.051,s),v(q+dx,y-.051,t),dist>55?1.49:.76);
      slab(q-.04,q+.04,y,s,t,wet?'#d3e6f3':'#c6bca8',dx);
      if(wet&&dist<65){
        line('#a7cde055',.118,v(q,y-.026,s),v(q+dx,y-.026,t),.4);
        const streak=noise(s+d)*.52;
        line('#effbffbb',.038,v(q+dx*streak,y,s+streak*(t-s)),v(q+dx*(streak+.22),y,s+(streak+.22)*(t-s)),.5);
      }
      line(ex>q?'#fff0cb':'#ece7d8',.026,v(q,y,s),v(q+dx,y,t),dist>55?.87:.66,2.3);
    }
    if(dist<24){
      for(let j=0;j<16;j++){
        const ss=s+j*.625+.16,a=x+dx*(j+.25)/16;
        if(!visible(a,y,ss,1.7))continue;
        for(let u of [-.838,.838]){
          slab(a+u-.125,a+u+.125,y-.098,ss,ss+.19,'#453228',dx*.019);
          line('#9e7555',.035,v(a+u-.105,y-.092,ss+.05),v(a+u-.105,y-.05,ss+.12));
          line('#856448',.035,v(a+u+.105,y-.089,ss+.08),v(a+u+.105,y-.052,ss+.14));
        }
      }
    }
  }
  function land(){
    const lo=Math.floor((es-far)/10)*10,hi=es+far;
    const boundaries=[];for(let s=lo;s<hi+10;s+=10)boundaries.push(s);
    if(compact&&route)for(const b of route.bridges)for(const q of [b.start,b.end])if(q>lo&&q<hi)boundaries.push(q);
    const edges=[...new Set(boundaries)].sort((a,b)=>a-b),tiles=edges.slice(0,-1).map((s,i)=>[s,edges[i+1]]);
    // Render the river before the elevated deck and the banks.
    if(route)for(const [s,t] of tiles)if(route.bridge((s+t)/2)&&visible(12,0,(s+t)/2,116))water(s,t);
    for(const [s,t] of tiles){
      if(!visible(12,0,s+5,116))continue;
      const k=Math.round(s/10),n=Math.floor(s/80);
      if(route&&route.bridge((s+t)/2))continue;
      const zone=route?route.area(s):'rural',urban=isTown(zone)||zone==='industrial';
      for(const side of [-1,1]){
        const x=side>0?eastEdge(s):westEdge(s);
        if(visible(x+side*26,0,s+5,39)){
          if(urban){
            slab(x+side*3.1,x+side*101,-.32,s,t,'#a99781');
            slab(x+side*14,x+side*22,-.31,s,t,'#837e75');
            slab(x+side*17.84,x+side*18,-.29,s,s+5,'#eee5d2');
            slab(x+side*10,x+side*14,-.31,s,t,'#afa393');
            slab(x+side*13,x+side*13.45,-.30,s,t,'#cdbca2');
            continue;
          }
          slab(x+side*8,x+side*100,-.32,s,t,['#8e984d','#a9a45a','#798b48','#a2a25b'][abs(n+side)%4]);
          slab(x+side*10,x+side*100,-.32,s,s+.32,'#778345');
          slab(x+side*10,x+side*11,-.31,s,t,'#a69966');
          slab(x+side*6,x+side*9.6,-.31,s,t,'#bfa67c');
          slab(x+side*3.3,x+side*6.3,-.31,s,t,'#999458');
        }
      }
      if(!visible(0,0,s+5,suburban(s)?70:40))continue;
      slab(-3.7+westEdge(s),eastEdge(s)+3.4,-.31,s,t,'#958769');
      if(up(s)>9.2&&(s<380||s>=904)){
        slab(3.18,up(s)-3.3,-.285,s,t,'#8d8559');
        slab(4.31,4.52,-.232,s,t,'#7e7361');
        slab(4.52,4.99,-.209,s,t,'#a99678');
        slab(5.23,5.42,-.26,s,t,'#7c725d');
        slab(5.55,6.64,-.258,s,t,'#b09f7e');
      }
      if(!suburban(s))slab(up(s)+2.39,18.7,-.294,s,t,urban?'#a69582':'#948d57');
      if(!suburban(s))slab(up(s)+2.7,up(s)+4.27,-.292,s,t,'#b7a178',up(t)-up(s));
      if(outerAt(s)!=='none')slab(outerPath(s,1)-3.35,outerPath(s,-1)+3.35,-.27,s,t,'#816f58',outerPath(t,1)-outerPath(s,1));
      if(suburban(s)&&!platformAt(s)){
        slab(-3.13,-2.75,-.23,s,t,'#73695b');

      }
      if(!platformAt(s)&&abs(s-es)<(lite?63:94)){
        for(let i=0;i<(lite?11:18);i++){
          const a=noise(k*37+i),ss=s+a*10,
            x=i%2?(suburban(ss)?eastEdge(ss):up(ss))+4.65+noise(k*72+i)*1.21:westEdge(ss)-2.5-noise(k*73+i+5)*4.4;
          const c=['#706434','#998543','#516135','#aa9958'][i%4];
          if(!visible(x,0,ss,.53))continue;
          for(let j=-2;j<=2;j++){
            const u=x+.058*j;
            face(c,v(u-.018,-.3,ss),v(u+.023,-.3,ss),v(x+j*.112,-.22+noise(k+i+j)*.23,ss+.11));
          }
        }
      }
    }
    if(route)for(const [s,t] of tiles)if(route.bridge((s+t)/2)&&visible(12,0,(s+t)/2,55))deck(s,t);
    drawBeds();
    // Draw the west-side maintenance drain after ballast so its concrete
    // cover remains visible; before platforms and rail furniture.
    if(trip.local)for(let s=lo;s<hi;s+=10){
      const t=s+10;
      if(!suburban(s)||platformAt(s)||platformAt(t)||route.bridge(s+5)||abs(s-es)>=115||!visible(westEdge(s)-3.31,0,s+5,8))continue;
      const a=westEdge(s)-3.31,b=westEdge(t)-3.31;
      slab(a-.32,a+.32,-.18,s,t,'#65665b',b-a);
      for(let at=Math.ceil((s-2)/4)*4+2;at<t;at+=4){
        const x=westEdge(at)-3.31;
        slab(x-.30,x+.30,-.125,max(s,at-.675),min(t,at+.675),wet?'#777d79':'#a2a093');
        slab(x-.23,x+.23,-.12,at+.10,min(t,at+.14),'#56584e');
      }
    }
    // Continue distant railheads beyond detailed scenery to the vanishing point.
    for(const sign of [-1,1]){
      if(fs*sign<-.2)continue;
      for(let s=sign>0?Math.ceil(hi/10)*10:lo;abs(s-es)<622;s+=sign*48){
        const t=s+sign*48;
        for(const route of lines){
          if(route.on&&!route.on((s+t)*.5)||route.branch&&abs(loop(s))<.15||route.freight&&outerAt(s)==='none')continue;
          const x=route.offset(s),end=route.offset(t);
          if(v(x,0,s)[2]<near)continue;
          for(let d of [-.84,.84])line('#eadac69c',.064,v(x+d,route.height,s),v(end+d,route.height,t),.4);
        }
      }
    }
    for(let s=lo;s<hi;s+=10){
      if(!visible(0,1,s+5,suburban(s)?34+abs(offsetEast(s)):39+offsetEast(s)))continue;
      for(const route of lines)way(s,s+10,route);
    }
    if(lamps&&trip[driver])headlight(trip[driver].s);
    if(compact)for(const st of compact.compact.filter(st=>abs(st.s-es)<far+st.span+30).sort((a,b)=>abs(b.s-es)-abs(a.s-es))){withCompactStation(st,()=>stationSurface(st))}else if(nearStation)stationSurface(nearStation);
    for(let s=max(380,lo);!compact&&s<min(904,hi);s+=10){
      if(!visible(-2,.2,s+5,17))continue;
      for(const side of [-1,1]){
        if(side<0&&(s<570||s>=860))continue;
        const x=side===1?2.15:-7.75,t=min(side===1?904:860,s+10);
        const out=side===1?min(10.25,up(s)-2.12):-13.75;
        // Only the walls facing the eye are visible. Otherwise the far edge
        // of the next tile would paint a triangle through the paving.
        const inside=(ex-x)*side<0,outside=(ex-out)*side>0;
        if(side<0&&s===570){
          if(es<576)cross(x,out,-.23,.82,576,'#846750');
          slab(-13.75,x,.82,576,580,'#b6a388');
          slab(-8.16,-8.02,.83,576,580,'#f5bc38');
          if(inside)wall(x,-.24,.82,576,580,'#795a46');
          if(outside)wall(out,-.19,.82,576,580,'#8c6247');
          continue;
        }
        if(es>t&&((side<0&&t===860)||(side>0&&t===904)))cross(x,out,-.24,.82,t,'#a78364');
        if(side>0&&s===380&&es<s)cross(x,out,-.24,.82,s,'#846750');
        if(inside){
          wall(x,-.24,.82,s,t,'#684d3e');
          wall(x,.63,.82,s,t,'#e0d7c5');
        }
        if(outside)wall(out,-.19,.82,s,t,'#8c6247');
        slab(x,out,.82,s,t,'#cabb9d');
        slab(x+side*.27,x+side*.41,.83,s,t,'#f5bc38');
        slab(x+side*.53,out-side*.53,.83,s,t,'#b6a388');
        slab(out-side*.41,out-side*.27,.83,s,t,'#f4c341');
        const close=abs(s-es)<(lite?88:140);
        for(let j=0;j<(close?Math.round((t-s)*.5):1);j++){
          slab(x+side*.005,x+side*.23,.835,s+2*j,s+2*j+1,'#b5462f');
          if(inside)wall(x,.64,.82,s+2*j,s+2*j+1,'#b14731');
          if(close){
            slab(out,out-side*.23,.835,s+2*j,s+2*j+1,'#ab4436');
            if(outside)wall(out,.64,.82,s+2*j,s+2*j+1,'#b14731');
            slab(x+side*.53,out-side*.53,.835,s+2*j,s+2*j+.027,'#806955');
          }
        }
        if(close){
          for(let d=1.5;d<abs(out-x)-1;d+=1.25)slab(x+side*d,x+side*(d+.018),.834,s,t,'#9b896f');
          if(s%20===0)slab(x+side*.6,x+side*.86,.84,s,s+.46,'#837661');
        }
      }
    }
  }
  const front=[],back=[];
  function item(x,y,s,r,fn,foreground=false,solid=false){
    if(!visible(x,y,s,r))return;
    const d=Math.hypot(x-ex,s-es);
    if(d<min(2,r*.25))return;
    let opacity=1;
    // In a close tracking shot, clear only near-field foreground
    // objects crossing the sightline to the nose.
    if(viewMode==='portrait'&&r<=10&&d<8.4&&abs((x-ex)*rx+(s-es)*rs)<min(r,3.6))return;
    if(viewMode==='orbit'&&r<10&&y>=2&&d<orbitRange){
      // Keep a catenary mast, bridge truss or nameboard beside the camera
      // from masking the cab at broadside angles.
      const across=abs((x-ex)*rx+(s-es)*rs);
      if(across<min(r,3.6)){
        if(r<7)return;
        opacity=.23;
      }
    }
    (foreground?front:back).push({d,fn,x,opacity,solid});
  }
  function flush(list){
    list.sort((a,b)=>b.d-a.d);
    for(const obj of list){
      const fade=clamp((obj.d-70)/(far-70),0,1);
      const clarity=wet?.0063:mist?.0095:0;
      g.globalAlpha=(obj.solid?1:1-fade*.81)*obj.opacity*(clarity?Math.exp(-((obj.d*clarity)**2)):1);obj.fn();
    }
    list.length=0;g.globalAlpha=1;
  }
  function building(x,s,a,b,hue){
    const side=x<0?-1:1;
    const colors=['#e5c290','#b3d2cc','#eed0aa','#ebdfbf','#cfabb0','#ccc5b6'];
    const height=3.1+3.05*Math.floor(noise(2*s)*3);
    const u=s-b*.5,z=s+b*.5,close=s<es?z:u;
    const x1=x+a*side;
    cross(x,x1,-.35,height,close,'#a78870');
    wall(x,-.35,height,u,z,colors[hue]);
    if(!lite||abs(es-s)<109)for(let j=0;j<height-.85;j+=3.05){
      for(let i=1;i<a;i+=2.8)cross(x+side*(i-.4),x+side*(i+.47),j+.93,j+2.12,close,'#415249');
      for(let i=1;i<b-1;i+=2.8){
        wall(x,j+.85,j+2.1,u+i-.55,u+i+.55,'#586557');
        wall(x,j+.94,j+2.02,u+i-.5,u+i+.44,'#2c4142');
        line('#e4d5af',.065,v(x,j+1.81,u+i-.53),v(x,j+1.81,u+i+.45));
      }
      wall(x,j+2.72,j+2.96,u,z,'#aa795e');
    }
    slab(x-.29,x1+.34,height,u-.4,z+.4,'#995139');
    line('#944c2e',.21,v(x,height,u),v(x,height,z));
    cross(x+side*1.1,x+side*2.42,height,height+1.1,s,'#3b4748');
  }
  function stationSign(x,s,st=null){
    const side=x<0?-1:1, x1=x+(st?5.27:4.65)*side;
    for(let u of [x,x1]){
      line('#574127',.129,v(u,.82,s),v(u,3.52,s),.9);
      line('#d3a332',.088,v(u-.015,.82,s),v(u-.015,3.52,s));
    }
    const l=min(x,x1),r=max(x,x1),a=fs<0?r:l,b=fs<0?l:r;
    panel(st?stationBoard(st):station,v(a,3.92,s),v(b,3.92,s),v(b,1.93,s),v(a,1.93,s));
  }
  const platformNumbers=Array.from({length:14},(_,n)=>n+1).map(n=>surface(96,96,c=>{
    rect(c,'#f2efe4',0,0,96,96);rect(c,'#143a6c',4,4,88,88);
    text(c,'#ffffff',String(n),48,53,n<10?66:54);
  }));
  // Platform signs refer to the selected road. Colour, shed coverage
  // and platform structures vary between the major halts and suburban stops.
  const paints={
    MMCT:['#8e4837','#ddbc8f','#6e4039'],BVI:['#25486a','#86c8dc','#4f8aae'],
    BL:['#484f45','#edde9d','#a47352'],VAPI:['#315567','#68b6bf','#477b81'],
    NVS:['#344c63','#edb45b','#9c5933'],ST:['#224156','#f48a4a','#39728f'],
    DDR:['#496379','#cad0cc','#6f8796'],BA:['#995a43','#b17b5b','#7d4e3d'],VR:['#45436e','#c9a3cf','#555188']
  };
  const plain=['#33485b','#86bbd3','#577993'];
  const paint=()=>paints[nearStation?.code]||plain;
  // Draw the same Blender-exported triangles in the Canvas fallback.
  // Budgeted to near-field views; draw only the visible half of rolling stock.
  const blenderColors=new Map();
  function meshShade(key,a){
    if(blenderColors.has(key))return blenderColors.get(key);
    const colors=[];
    for(let j=0;j<a.i.length;j+=3){
      const [i,k,l]=[a.i[j]*3,a.i[j+1]*3,a.i[j+2]*3],p=a.p;
      const ax=p[k]-p[i],ay=p[k+1]-p[i+1],az=p[k+2]-p[i+2],bx=p[l]-p[i],by=p[l+1]-p[i+1],bz=p[l+2]-p[i+2];
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,nn=Math.hypot(nx,ny,nz)||1;
      const shadow=.72+.28*clamp((.3*nx+.85*ny-.43*nz)/nn,0,1),color=a.c[i/3];
      colors.push('rgb('+[color>>16&255,color>>8&255,color&255].map(c=>Math.round(c*shadow)).join(',')+')');
    }
    blenderColors.set(key,colors);return colors;
  }
  function blenderDetail(key,project,accept=()=>true){
    const a=window.BlenderRailAssets?.data[key];if(!a)return;
    const points=[],tri=[],colors=meshShade(key,a);
    for(let j=0;j<a.p.length;j+=3)points.push(project(a.p[j],a.p[j+1],a.p[j+2]));
    for(let j=0;j<a.i.length;j+=3){
      const [i,k,l]=[a.i[j],a.i[j+1],a.i[j+2]],x=(a.p[i*3]+a.p[k*3]+a.p[l*3])/3,y=(a.p[i*3+1]+a.p[k*3+1]+a.p[l*3+1])/3,z=(a.p[i*3+2]+a.p[k*3+2]+a.p[l*3+2])/3;
      if(!accept(x,y,z))continue;
      const q=points[i],r=points[k],t=points[l],depth=(q[2]+r[2]+t[2])/3;
      if(depth<near||depth>far)continue;
      tri.push([depth,i,k,l,j/3]);
    }
    tri.sort((a,b)=>b[0]-a[0]);
    for(const [,i,k,l,j] of tri)face(colors[j],points[i],points[k],points[l]);
  }
  function shed(x,s,side,base=0,width=6){
    const z=s+23;
    slab(x+side*.5,x+(width-.4)*side,base+.85,s,z,'rgba(64,61,52,.37)');
    for(let j=0;j<=23;j+=5.75){
      const o=x+side*3.8;
      line('#535c60',.14,v(o,base+.82,s+j),v(o,base+4.6,s+j));
      line('#713b24',.21,v(o,base+.82,s+j),v(o,base+1.5,s+j));
      line('#39434a',.096,v(o,base+3.1,s+j),v(x+side,base+4.45,s+j));
      line('#39434a',.096,v(o,base+3.1,s+j),v(x+side*(width-.3),base+4.45,s+j));
      if(j>0&&(!lite||abs(s-es)<80)){
        const l=s+j-4.4;
        line('#b25e36',.16,v(o,base+1.19,l),v(o,base+1.19,l+2.24));
        line('#b25e36',.16,v(o,base+1.56,l),v(o,base+1.56,l+2.24));
        for(let k of [l+.15,l+2.1])line('#554735',.09,v(o,base+.82,k),v(o,base+1.56,k));
      }
    }
    if(nearStation&&localStation(nearStation)&&abs(es-s)<38&&ey<base+4.51){
      const assets=window.BlenderRailAssets;
      if(assets)for(const at of [s+5.75,s+17.25])
        blenderDetail(assets.name('truss',nearStation.code),(u,y,l)=>v(x+side*(width*.5+u*(width-.2)),base+3.79+y*.84,at-l));
    }
    slab(x+.4*side,x+width*side,base+4.51,s,z,paint()[ey>base+4.51?2:0]);
    if(abs(es-s)<70)groundMaterial(x+.4*side,x+width*side,base+4.51,s,z,true);
    if(ey>base+4.51&&abs(es-s)<140){
      for(let j=0;j<23;j+=.5){
        line('#8aa4b4',.057,v(x+.42*side,base+4.524,s+j),v(x+(width-.02)*side,base+4.524,s+j),.4);
      }
      line('#445762',.098,v(x+3.26*side,base+4.55,s),v(x+3.26*side,base+4.55,z),.6);
    }
    wall(x+.4*side,base+4.32,base+4.54,s,z,paint()[1]);
    line('#efebd3',.082,v(x+.4*side,base+4.34,s),v(x+.4*side,base+4.34,z));
    if(nearStation&&ey<base+4.51&&abs(es-s)<98){
      for(let j=0;j<3;j++){
        const u=x+side*1.65,t=s+3.2+j*8;
        line('#3f5357',.11,v(u,base+4.27,t),v(u,base+4.27,t+2.2));
        line('#fff9da',.059,v(u,base+4.22,t),v(u,base+4.22,t+2.2));
      }
      if(localStation(nearStation)||nearStation.stop||profile?.platform){
        const dx=fs<0?-.402:.402,x0=x+1.17*side,t=s+4.12;
        const n=+(profile?.platform||1);
        const number=localStation(nearStation)&&align.platforms(nearStation.s).find(p=>abs(p[0]-x)<.1)?.[4];
        const target=platformNumbers[number-1]||platformNumbers[(x<west-11?(n===3?4:3):x<0?n:x>30?4:n===2?1:2)-1]||platformNumbers[0];
        line('#4e585d',.05,v(x0,base+4.04,t),v(x0,base+4.4,t));
        panel(target,v(x0-dx,base+4.09,t),v(x0+dx,base+4.09,t),v(x0+dx,base+3.29,t),v(x0-dx,base+3.29,t));
      }
    }
  }
  function lamp(x,s){
    line('#6e7470',.11,v(x,.8,s),v(x,5.72,s),.72);
    line('#535a63',.116,v(x-.84,5.72,s),v(x+.84,5.72,s),.85);
    for(let d of [-.86,.86])
      line('#ffe9b6',.14,v(x+d-.28,5.67,s),v(x+d+.28,5.67,s),.7);
  }
  function shade(x,s,length,width=length*.46){
    if(!visible(x,-.3,s,length)||abs(es-s)>110)return;
    const points=[];
    for(let i=0;i<9;i++){
      const a=i*2*PI/9;
      points.push(v(x+length*cos(a),-.29,s+width*sin(a)+length*.45*cos(a)));
    }
    face('rgba(28,45,29,.25)',...points);
  }
  function passengers(layout=window.platformPeople||[]){
    const people=art.people||[];
    if(!people.length||!layout.length)return;
    for(const person of layout){
      if(compact&&!compact.support(person))continue;
      const {x,s,index}=person,img=people[index],height=person.h||1.72;
      if(!img||!img.width||!img.height||!visible(x,1.7,s,1.53))continue;
      const width=height*img.width/img.height,base=person.base||0;
      item(x,1.68,s,1.55,()=>{
        const feet=v(x,.845+base,s);
        if(feet[2]<=near)return;
        const p=point(feet),k=focus/feet[2];
        line('#2927203d',.29,feet,v(x-.73,.846+base,s-.45),.58);
        oval(g,'rgba(35,30,24,.36)',p[0],p[1],k*.213,max(.46,k*.049));
        const yy=.842+base;
        if(!person.walking||person.waiting||k<15){billboard(img,x,yy,s,width,height);return}
        // Keep the photographed torso rigid. Feet swing in the direction
        // of travel with a bent knee on the return stroke.
        const direction=person.heading??(-person.direction*PI/2),dx=sin(direction),dz=-cos(direction);
        const trousers=['#4c4b4e','#a3471a','#4b5666','#692b56','#363c53','#4b3f39'][index];
        const hem=[.53,.93,.60,.737,.52,.575][index],scale=height/1.72;
        for(const sign of [-1,1]){
          const phase=person.gait+(sign>0?0:PI),fwd=.29*sin(phase),lift=max(0,cos(phase));
          const joint=(z,y)=>v(x+scale*(dx*z+dz*.088*sign),yy+y*scale,s+scale*(dz*z-dx*.088*sign));
          const ankle=joint(fwd,.072+.123*lift),heel=joint(fwd-.065,.038+.148*lift);
          const knee=joint(fwd*.5+.12*lift,.423+.078*lift);
          if(index!==1){
            line(trousers,.156,joint(0,.86),knee,.75);
            line(trousers,.13,knee,ankle,.75);
            line('#e2e0df25',.026,knee,ankle,.4)
          }
          line('#292624',.098,ankle,heel,.7);
          line('#2a2625',.085,heel,joint(fwd+.158,.038+.08*lift),.7);
        }
        billboard(img,x,yy,s,width,height,hem);
      });
    }
  }
  // One reusable multilingual sign per station, with bounded memory use.
  function stationBoard(st){
    if(!signs.has(st.code)){
      if(signs.size>=5)signs.delete(signs.keys().next().value);
      signs.set(st.code,surface(768,292,(ctx,w,h)=>{
        rect(ctx,'#39271a',0,0,w,h);
        rect(ctx,gradient(ctx,0,h,'#ffdb51','#ffca22','#e9ad14'),6,6,w-12,h-12);
        const rows=[st.local||st.hi||st.name,st.hi||st.local||st.name,st.name.toUpperCase()];
        ctx.textAlign='center';ctx.textBaseline='middle';
        rows.forEach((label,i)=>{
          ctx.fillStyle='#201910';ctx.font='bold '+[78,69,80][i]+'px Arial, sans-serif';
          ctx.fillText(label,w*.5,[65,151,235][i],w-40);
        });
        for(let x of [15,w-15])for(let y of [15,h-15])oval(ctx,'#64512e',x,y,3);
      }));
    }
    return signs.get(st.code);
  }
  // The stop target is the cab nose. Keep a readable departure board ahead of
  // the driver at the end of each 475 m platform.
  function localStation(st){return route.km(st.s)<=56.01;}
  const yardLine=j=>west-12.89-j*5.6-Math.floor(j/2)*7.29;
  const yardOffset=s=>suburban(s)?(align.yardAt(s)?.paths.at(-1)?.(s)??align.east(s))-align.east(s):roads&&Math.abs(s-nearStation.s+185)<305?-yardLine(roads-1)+west:0;
  function yard(st){
    if(localStation(st)){
      const yd=align.yardAt(st.s);
      if(!yd)return;
      for(const path of yd.paths)for(let s=st.s-695;s<st.s+380;s+=10){
        const x=path(s),t=s+10,dx=path(t)-x;
        if(abs(x-path.base(s))<.09||!visible(x,1,s+5,9))continue;
        if(x-path.base(s)>4.85)slab(x-2.7,x+2.7,-.17,s,t,'#6e5e51',dx);
        if(abs(s-es)<110)for(let j=0;j<16;j++){
          const u=x+j*dx/16,z=s+j*.625;
          slab(u-1.39,u+1.39,-.104,z,z+.225,'#9f9589',dx*.0225)
        }
        for(const d of [-.838,.838]){
          line('#493b32',.128,v(x+d,-.064,s),v(x+dx+d,-.064,t),1.7);
          line('#c4bdae',.057,v(x+d,0,s),v(x+dx+d,0,t),.74)
        }
      }
      return
    }
    const start=st.s-453,finish=st.s+87;
    for(let i=0;i<roads;i++){
      const x=yardLine(i);
      for(let s=start;s<finish;s+=15){
        if(!visible(x,1,s+7.5,10))continue;
        slab(x-2.8,x+2.8,-.16,s,s+15,'#635548');
        if(abs(s-es)<98){
          for(let j=0;j<24;j++)slab(x-1.39,x+1.39,-.104,s+j*.625,s+j*.625+.23,'#aca08e');
        }
        for(const side of [-.838,.838]){
          line('#3b332b',.126,v(x+side,-.064,s),v(x+side,-.064,s+15),1.8);
          line('#c4bdae',.057,v(x+side,0,s),v(x+side,0,s+15),.74);
        }
        if(!((s-start)%45))line('#464747',.026,v(x,5.5,s),v(x,5.5,s+45),.55);
      }
      // Low buffers cap the stabling roads. They are never on the player road.
      for(const s of [start,finish]){
        if(!visible(x,.87,s,2))continue;
        for(const d of [-.84,.84]){
          line('#422f26',.175,v(x+d,0,s),v(x+d,1.08,s));
          line('#363432',.17,v(x+d,1,s),v(x+d,0,s+(s===start?-2:2)));
        }
        cross(x-1.31,x+1.31,.72,1.2,s,'#8d3628');
        cross(x-.37,x+.37,.72,1.2,s,'#f4deb4');
      }
    }
  }
  // Project world-locked station materials across the platform, including
  // pixels close to the observer where an affine quad visibly stretches.
  const floorPixels=(art.paving||[]).map(im=>new Uint32Array(im.getContext('2d').getImageData(0,0,512,512).data.buffer));
  function groundMaterial(x,out,y,from,to,roof=false){
    if(!floorPixels.length||Math.abs(ex-x)>34||Math.abs(ey-y)<.03)return;
    const left=min(x,out),right=max(x,out),a=max(from,es-67),b=min(to,es+67);
    if(b<=a)return;
    const quad=[v(x,y,a),v(out,y,a),v(out,y,b),v(x,y,b)];
    const visible=[];
    for(let k=0;k<4;k++){
      const q=quad[k],z=quad[(k+1)%4];
      if(q[2]>=near)visible.push(point(q));
      if((q[2]>=near)!==(z[2]>=near))visible.push(point(atNear(q,z)));
    }
    if(visible.length<3)return;
    const x0=max(0,Math.floor(min(...visible.map(p=>p[0])))),x1=min(w,Math.ceil(max(...visible.map(p=>p[0]))));
    const y0=max(0,Math.floor(min(...visible.map(p=>p[1])))),y1=min(h,Math.ceil(max(...visible.map(p=>p[1]))));
    const dx=x1-x0,dy=y1-y0;
    if(dx<3||dy<2)return;
    const nx=min(TW,Math.ceil(dx*.84)),ny=min(TH,Math.ceil(dy*.84));
    for(let j=0;j<ny;j++){
      const v=halfH-y0-dy*(j+.5)/ny;
      const ray=(y-ey)/(fy*focus+uy*v);
      const reach=focus*ray;
      const start=x0-halfW+dx*.5/nx;
      let xx=ex+ray*(focus*fx+start*rx+v*ux),ss=es+ray*(focus*fs+start*rs+v*us);
      const stepX=ray*rx*dx/nx,stepS=ray*rs*dx/nx;
      for(let k=0,index=j*TW;k<nx;k++,index++,xx+=stepX,ss+=stepS){
        const worldX=xx-(turn?bend(ss-es):0);
        if(reach<near||ss<a||ss>b||worldX<left||worldX>right){pixels[index]=0;continue}
        const d=abs(worldX-x),strip=!roof&&d>.59&&d<1.01;
        const u=strip?d*605:d*111,z=strip?ss*605:ss*111;
        const color=floorPixels[roof?2:strip?1:0][((z|0)&511)*512+((u|0)&511)];
        pixels[index]=blend(color,wet?0xff8b765f:0xffacacae,min(193,(wet?88:16)+(reach*2.1|0)));
      }
    }
    pg.putImageData(buffer,0,0,0,0,nx,ny);
    g.save();g.beginPath();visible.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
    g.drawImage(patch,0,0,nx,ny,x0,y0,dx,dy);g.restore();
  }
  function stationSurface(st){
    const from=st.s-(st.span||425),to=st.s+(st.ahead||50),local=localStation(st);
    if(roads&&!compact)yard(st);
    const platforms=compact?st.faces.slice().sort((a,b)=>abs(b[0]-ex)-abs(a[0]-ex)):local?align.platforms(st.s):[[west-2.16,-1,7.8,0],[7.76,1,7.8,0]];
    if(!local){
      for(let j=1;j<roads;j+=2)platforms.push([yardLine(j)-2.16,-1,7.63,0]);
      if(roads%2)platforms.push([yardLine(roads-1)-2.16,-1,4.9,0])
    }
    for(const [x,side,span,base,num,faceFrom,faceTo] of platforms){
      const start=faceFrom??from,end=faceTo??to;
      const out=x+side*span,top=base+.82;
      const inside=side*(ex-x)<0,outside=side*(ex-out)>0;
      const tiles=[];for(let z=start;z<end;z+=10)tiles.push([z,min(end,z+10)]);
      if(compact)tiles.sort((a,b)=>abs((b[0]+b[1])*.5-es)-abs((a[0]+a[1])*.5-es));
      for(const [s,t] of tiles){
        if(!visible(x+side*span*.5,1,s+5,8))continue;
        if(s===start&&es<start){cross(x,out,-.3,top,start,'#847460');if(art.paving&&abs(start-es)<75)panel(art.paving[3],v(x,top,start),v(out,top,start),v(out,-.3,start),v(x,-.3,start))}
        if(t===end&&es>end){cross(x,out,-.3,top,end,'#85735f');if(art.paving&&abs(end-es)<75)panel(art.paving[3],v(x,top,end),v(out,top,end),v(out,-.3,end),v(x,-.3,end))}
        if(inside){
          wall(x,-.3,top,s,t,'#715749');
          if(art.paving&&abs(s-es)<75)panel(art.paving[3],v(x,top,s),v(x,top,t),v(x,-.3,t),v(x,-.3,s))
          if(trip.local){
            wall(x,-.3,base+.10,s,t,'#4d493e99');
            slab(x-side*.20,x,base-.17,s,t,'#443b3270');
          }
        }
        if(outside)wall(out,-.3,top,s,t,'#735949');
        slab(x,out,top+.006,s,t,wet?'#898d8e':'#bfaf98');
        if(abs(s-es)<77)groundMaterial(x,out,top+.007,s,t);
        if(wet&&abs(s-es)<95){
          // Broken specular patches on paving, fixed to the surface.
          for(let j=0;j<7;j++){
            const q=noise(s*23+j*17+x),u=s+q*8,len=(.25+noise(u+7)*1.6);
            const a=x+side*(.8+noise(s*3+j+x)*(span-1.6)),b=a+side*(.08+.33*q);
            slab(a,b,top+.008,u,min(t,u+len),'#d3e8f64a');
            slab(a,b,top+.009,u,min(t,u+.064),'#e1f1fc54')
          }
        }
        slab(x+side*.41,x+side*.58,top+.01,s,t,'#ffce2d');
        if(!floorPixels.length||abs(s-es)>65)slab(x+side*.59,x+side*.77,top+.01,s,t,'#b47b51');
        slab(out-side*.4,out,top+.01,s,t,'#9e8c75');
        if(abs(s-es)<(base?67:120)){
          for(let k=0;k<10&&s+k<t;k++){
            const c=k%2?'#ebe4d7':'#a84227';
            slab(x,x+side*.24,top+.018,s+k,min(t,s+k+1),c);
            if(inside)wall(x,top-.21,top,s+k,min(t,s+k+1),c);
            if(!(k%2))slab(x+side*.82,out,top+.015,s+k,min(t,s+k+.017),'#96826b');
          }
          for(let j=1.75;j<span;j+=1.25)slab(x+side*j,x+side*(j+.016),top+.018,s,t,'#958475');
        }else if(inside)wall(x,top-.2,top,s,t,'#d7b498');
      }
    }
  }
  function suburbanSign(st,x,s,along=false,base=0){
    const key=st.code+'-roundel';
    if(!signs.has(key)){
      if(signs.size>=5)signs.delete(signs.keys().next().value);
      signs.set(key,surface(384,344,(c,w,h)=>{
        c.beginPath();c.moveTo(192,2);c.lineTo(380,172);c.lineTo(192,342);
        c.lineTo(4,172);c.closePath();c.fillStyle='#f9f6ec';c.fill();
        c.strokeStyle='#534f4a';c.lineWidth=4;c.stroke();
        oval(c,'#be2633',192,172,116);oval(c,'#fffcef',192,172,92);
        rect(c,'#eeebdf',0,126,384,92);rect(c,'#173b79',2,130,380,84);
        c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffffff';
        c.font='bold 49px Arial, sans-serif';c.fillText(st.name.toUpperCase(),192,174,353);
        c.fillStyle='#162d58';c.font='bold 33px Arial, sans-serif';
        c.fillText(st.local||st.name,192,109,123);c.fillText(st.hi||st.name,192,239,123);
      }));
    }
    line('#3c4b5c',.146,v(x,base+.8,s),v(x,base+2.52,s));
    line('#eeeece',.066,v(x-.028,base+.99,s),v(x-.028,base+2.52,s));
    const dx=along?0:es>s?-1.16:1.16,ds=along?(ex>x?1.16:-1.16):0;
    panel(signs.get(key),v(x-dx,base+3.89,s-ds),v(x+dx,base+3.89,s+ds),
      v(x+dx,base+1.81,s+ds),v(x-dx,base+1.81,s-ds));
  }
  function footbridge(st,s){
    // Steel passenger bridge with mesh sides and a curved colour roof.
    const local=localStation(st),lo=local?-31.2:roads?yardLine(roads-1)-10.22:west-11.25,hi=local?Math.max(eastEdge(st.s)+4.3,15.1):16.85,z=s+(es<s?-1.6:1.6);
    slab(lo,hi,9.25,s-1.6,s+1.6,'#625e5a');
    const supports=local?align.platforms(st.s).map(([x,d,w])=>x+d*w*.69):[west-8.51,14.1];
    if(local)supports.push(hi-.4);
    if(!local&&roads>=2)supports.push(yardLine(1)-7.4);
    for(const x of supports){
      for(let i of [-1,1]){
        line('#534e48',.43,v(x,.84,s+i),v(x,9.6,s+i));
        line('#918577',.26,v(x+.075,.84,s+i),v(x+.075,9.3,s+i));
        line('#46505a',.3,v(x,7.18,s+i),v(x+2.42*i,9.33,s+i));
      }
    }
    cross(lo,hi,9.2,9.9,z,'#6c706e');
    cross(lo,hi,9.86,10.88,z,'#c2cbc5');
    cross(lo,hi,10.88,12.12,z,'#727c7c');
    for(let x=lo;x<hi-.6;x+=1.75){
      line('#293b42',.075,v(x,9.8,z),v(x,12.15,z));
      line('#c8c6b6',.09,v(x,9.8,z),v(x+1.75,11.96,z));
      line('#727b75',.08,v(x,10.28,z),v(x+1.75,10.28,z));
    }
    const paint=paints[st.code]?.[2]||'#2d6084';
    for(let j of [-1,1])face(paint,v(lo-.4,12.67,s),v(hi+.4,12.67,s),v(hi+.4,12.05,s+j*2.28),v(lo-.4,12.05,s+j*2.28));
    line('#e5e0cb',.15,v(lo-.4,12.04,z),v(hi+.4,12.04,z));
    if((local||st.stop)&&abs(es-s)<130){
      const c=bridgeName(st);
      const mid=local?trip.local?-22:road(st.s):west+1.17;let a=mid-4.71,b=mid+4.71;if(fs<0)[a,b]=[b,a];
      panel(c,v(a,11.4,z),v(b,11.4,z),v(b,9.79,z),v(a,9.79,z));
    }
  }
  function bridgeName(st){
    const key=st.code+'-bridge';
    if(!signs.has(key)){
      if(signs.size>=5)signs.delete(signs.keys().next().value);
      signs.set(key,surface(832,144,(c,w,h)=>{
        rect(c,'#d5d8d3',0,0,w,h);rect(c,'#193a5c',5,5,w-10,h-10);
        c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f5f3e7';
        c.font='bold 74px Arial, sans-serif';
        c.fillText(st.name.toUpperCase(),w*.5,74,w-58);
      }));
    }
    return signs.get(key);
  }
  // A through station gets a long booking hall, the terminal a
  // colonnaded concourse. The player road stays clear beneath the spans.
  function concourse(st,s){
    const isLocal=localStation(st),faces=isLocal?align.platforms(st.s):null;
    const x=isLocal&&faces?.length?Math.min(...faces.map(([e,d,w])=>Math.min(e,e+d*w))):roads?yardLine(roads-1)-12.25:west-10.89,terminal=['MMCT','CCG'].includes(st.code),heritage=st.code==='BA';
    const y=terminal?9.1:heritage?7.3:6.4,t=s+17;
    const finish=isLocal&&window.StationFinish,stone=finish?finish.palette(st.code)[0]:st.code==='ST'?'#dadbda':terminal?'#ccac84':'#e0cb9d';
    wall(x,.62,y,s,t,stone);
    if(finish&&abs(es-s)<88&&ex>x){
      const tex=finish.tile(st.code);
      for(let i=0;i<4;i++)panel(tex,v(x+.015,y,s+i*4.25),v(x+.015,y,s+(i+1)*4.25),v(x+.015,.62,s+(i+1)*4.25),v(x+.015,.62,s+i*4.25));
      wall(x+.04,.62,1.29,s,t,'#71685b');
      line('#948570',.12,v(x+.10,1.29,s),v(x+.10,1.29,t));
    }
    cross(x-7.2,x,.48,y,es<s?s:t,'#aa916f');
    if(heritage){
      const ridge=x-3.6;
      face('#9b5038',v(x+.65,y,s-.25),v(ridge,y+1.65,s-.25),v(ridge,y+1.65,t+.25),v(x+.65,y,t+.25));
      face('#713e31',v(x-7.7,y,s-.25),v(ridge,y+1.65,s-.25),v(ridge,y+1.65,t+.25),v(x-7.7,y,t+.25));
      if(abs(es-s)<72)for(let at=s;at<t;at+=.65)line('#6f3b2b',.035,v(x+.65,y+.015,at),v(ridge,y+1.66,at));
      line('#bc7354',.11,v(ridge,y+1.67,s),v(ridge,y+1.67,t));
    }else slab(x-7.7,x+.58,y+.06,s-.25,t+.25,paint()[2]);
    for(let i=0;i<4;i++){
      const z=s+i*4.25;
      wall(x+.07,.84,3.75,z+.34,z+3.91,'#343a38');
      wall(x+.1,.84,3.46,z+.42,z+2.12,'#525350');
      wall(x+.08,4.28,y-.78,z+.48,z+3.77,terminal?'#544a3d':'#446072');
      wall(x+.12,4.19,y-.64,z+2,z+2.18,'#dcc8b3');
      line('#eddbc2',.29,v(x+.36,.5,z),v(x+.36,y,z));
      const assets=window.BlenderRailAssets;
      if(assets&&localStation(st)&&abs(es-z)<34&&ex>x)
        blenderDetail(assets.name('facade',st.code),(u,h,l)=>v(x+.19+u,2.39+h*.91,z+2.12-l*1.43));
      if(terminal){
        for(let j=0;j<6;j++){
          const p=j*PI/6,q=p+PI/6;
          line('#e3d1b2',.235,v(x+.42,6.62+sin(p)*1.52,z+2.1+cos(p)*1.6),
            v(x+.42,6.62+sin(q)*1.52,z+2.1+cos(q)*1.6));
        }
        wall(x+.11,6.78,y-.74,z+.39,z+3.91,stone);
      }
    }
    for(const q of [3.92,y-.4])line('#7f6454',.16,v(x+.19,q,s),v(x+.19,q,t));
  }
  function destinationBoard(st,s,xOverride=null,suburban=trip.local){
    const key=st.code+'-led-'+(suburban?'local':'express');
    if(!signs.has(key)){
      if(signs.size>=6)signs.delete(signs.keys().next().value);
      signs.set(key,surface(520,117,(c,w,h)=>{
        rect(c,'#696f70',0,0,w,h);rect(c,'#121817',4,4,w-8,h-8);
        const arrival=st.code==='ST'||st.code==='VR',leave=suburban?(LocalLine.stops.find(p=>p.code===st.code)?.dep||360)/60:(arrival?st.arr:st.dep)/60;
        const time=String(Math.floor(leave/60)+6).padStart(2,'0')+':'+String(leave%60).padStart(2,'0');
        c.textAlign='left';c.textBaseline='middle';
        c.fillStyle='#ffc062';c.font='bold 43px monospace';c.fillText(suburban?window.LocalLine?.limited?'LIMITED STOP  ·  12 CAR':'SLOW LOCAL  ·  12 CAR':'20901  VANDE BHARAT',15,35,w-30);
        c.fillStyle='#e5e9cc';c.font='bold 33px monospace';c.fillText((suburban?'VIRAR   ':' '+(arrival?'SURAT   ARR  ':'GANDHINAGAR  '))+time,16,84,w-33);
      }));
    }
    const x=xOverride??((localStation(st)?road(st.s):west)-4.91),d=fs<0?-1.6:1.6;
    for(const dx of [-1.19,1.19])line('#22292c',.056,v(x+dx,4.48,s),v(x+dx,3.97,s));
    panel(signs.get(key),v(x-d,4.05,s),v(x+d,4.05,s),v(x+d,3.33,s),v(x-d,3.33,s));
  }
  function terminalCanopy(st,s){
   // Tall steel train shed, skylight strip, riveted column rhythm and trusses.
   const church=st.code==='CCG',a=church?-30.8:8.3,b=church?15.4:Math.max(31.4,eastEdge(st.s)+4.3),mid=(a+b)/2,t=s+12,top=church?10.9:11.45;
   const roofCol=ey<top?'#8d9698':'#6f7d85';
   face(roofCol,v(a,8.55,s),v(mid-.75,top,s),v(mid-.75,top,t),v(a,8.55,t));
   face(roofCol,v(mid+.75,top,s),v(b,8.55,s),v(b,8.55,t),v(mid+.75,top,t));
   slab(mid-.75,mid+.75,top+.01,s,t,'#b9d5d8b8');
   for(const x of [a,b]){
     line('#56676f',.26,v(x,.84,s),v(x,8.55,s));
     line('#893c33',.19,v(x,.85,s),v(x,2.4,s));
     line('#4b5a60',.14,v(x,8.55,s),v(mid,top,s));
     line('#435861',.12,v(x,8.15,s),v(mid,8.15,s));
     for(let i=1;i<=3;i++){const k=x+(mid-x)*i/4;line('#53636a',.075,v(k,8.15,s),v(k+(mid-x)/4,8.55+i*.35,s))}
     line('#56656a',.11,v(x,8.55,s),v(x,8.55,t))
   }
   if(abs(es-s)<70)blenderDetail('terminalTruss'+st.code,(x,y,z)=>v(mid+x*(b-a),8.1+y*(top-8.1),s-z));
   for(const x of [a+(b-a)*.27,b-(b-a)*.27]){
     line('#fff0bf',.13,v(x,8.05,s),v(x,8.05,t));
     line('#b1b7b4',.10,v(x,8.22,s),v(x,8.22,t));
   }
   for(let i=1;i<5;i++){
     const x=a+i*(mid-a)/5,y=8.55+(top-8.55)*i/5;
     line('#697c83',.07,v(x,y,s),v(x,y,t));
     line('#697c83',.07,v(b-(x-a),y,s),v(b-(x-a),y,t));
   }
 }

 function withCompactStation(st,draw){
   const old=[nearStation,profile,west,roads];
   nearStation=st;profile=align.profile(st.s);west=localStation(st)?0:branch(st.s);roads=0;
   try{draw()}finally{[nearStation,profile,west,roads]=old}
 }
 // Compact shelter meshes use the actual deck length, not an overhanging
 // 23 m standard module. A station can be short without a broken roof.
 function compactShed(edge,side,width,base,from,to){
   const span=to-from,roof=min(width-.12,5.9),x=edge+side*min(roof*.68,3.8);
   if(span<4||roof<1.4)return;
   const top=base+4.46;
   slab(edge+side*.35,edge+side*roof,top,from,to,paint()[ey>top?2:0]);
   if(abs(es-from)<85)groundMaterial(edge+side*.35,edge+side*roof,top,from,to,true);
   wall(edge+side*.35,top-.18,top,from,to,paint()[1]);
   line('#d8d8c5',.07,v(edge+side*.35,top-.12,from),v(edge+side*.35,top-.12,to));
   const n=Math.max(1,Math.ceil(span/5.75));
   for(let i=0;i<=n;i++){
     const z=from+.25+(span-.5)*i/n;
     line('#535c60',.15,v(x,base+.82,z),v(x,top,z));
     line('#713b24',.20,v(x,base+.82,z),v(x,base+1.5,z));
     line('#39434a',.09,v(x,base+3.15,z),v(edge+side*.43,top-.08,z));
     line('#39434a',.09,v(x,base+3.15,z),v(edge+side*(roof-.16),top-.08,z));
     if(i<n&&span>=6){
       const z2=min(to-.3,z+2.2);
       line('#b25e36',.17,v(x,base+1.19,z),v(x,base+1.19,z2));
       line('#b25e36',.13,v(x,base+1.56,z),v(x,base+1.56,z2));
     }
   }
 }
 function compactProps(st){
   const local=localStation(st),faces=st.faces;
   for(const [edge,side,width,base,num,from,to] of faces){
     const sign=clamp(st.s,from+1,to-1),mid=edge+side*width*.5;
     const signX=edge+side*min(1.8,width*.58);
     const mmct=st.code==='MMCT',expressFace=mmct&&num>=5,mainFace=mmct?(expressFace?num===5:num===1):edge===faces[0][0];
     const label=mmct?{...st,code:expressFace?'MMCT-express':'MMCT-local',name:'Mumbai Central'}:st;
     item(mid,2.5,sign,5,()=>withCompactStation(st,()=>suburbanSign(label,signX,sign,false,base)));
     if(st.trackCount)for(let z=from+28;z<to-16;z+=85){
       const at=z;item(mid,2.7,at,5,()=>withCompactStation(st,()=>suburbanSign(label,signX,at,false,base)));
     }
     const terminal=['MMCT','CCG'].includes(st.code);
     if(terminal&&mainFace)for(let z=sign-16;z>=from+5;z-=60){
       item(mid,2.5,z,5,()=>withCompactStation(st,()=>suburbanSign(label,signX,z,false,base)));
     }
     if(terminal&&mainFace&&(!mmct||expressFace))for(let z=from+1;z+12<=to-1;z+=12)item(st.code==='CCG'?-7.7:23.5,8.5,z+6,30,()=>withCompactStation(st,()=>terminalCanopy(st,z)));
     // Repeated number signs face approaching drivers; freestanding signs fit
     // entirely inside each platform rather than spanning a running line.
     for(let z=from+8;z<=to-5;z+=48){
       const x=edge+side*Math.min(width*.60,1.22),at=z;
       item(x,3.4,at,2,()=>{line('#4b5151',.085,v(x,base+.82,at),v(x,base+3.6,at));
         const d=fs<0?-1:1;panel(platformNumbers[num-1]||platformNumbers[0],v(x-.43*d,base+3.72,at),v(x+.43*d,base+3.72,at),v(x+.43*d,base+2.86,at),v(x-.43*d,base+2.86,at));});
     }
     const start=from+.65,end=to-.65;
     for(let z=start;z<end-4;z+=25){
       const finish=min(z+23,end);
       item(mid,3,(z+finish)/2,14,()=>withCompactStation(st,()=>compactShed(edge,side,width,base,z,finish)));
     }
     if(terminal&&mainFace&&width>=3.3){
       for(let z=sign-24;z>from+3;z-=60)item(mid,3.7,z,4,()=>withCompactStation(st,()=>destinationBoard(st,z,mid,mmct?!expressFace:trip.local)));
     }
     const at=(from+to)/2;
     if(width>2)item(mid,3,at,5,()=>lamp(mid,at));
   }
   if(st.trackCount){
     const lo=Math.min(...faces.map(([e,d,w])=>Math.min(e,e+d*w))),hi=Math.max(...faces.map(([e,d,w])=>Math.max(e,e+d*w)));
     for(const at of [st.from+38,st.s-48])item((lo+hi)/2,10,at,hi-lo,()=>{
       slab(lo,hi,9.1,at-1.6,at+1.6,'#777d80');
       slab(lo,hi,11.7,at-1.8,at+1.8,st.code==='BA'?'#9e5542':'#657d88');
       for(const z of [at-1.55,at+1.55]){
         wall(lo,9.1,9.30,z,z+.07,'#656968');
         line('#59646a',.12,v(lo,10.35,z),v(hi,10.35,z));
         for(let x=lo+.3;x<hi-.3;x+=2.2)line('#666c70',.066,v(x,9.1,z),v(x,11.7,z));
       }
       for(const face of [faces[0],faces.at(-1)]){
         const x=face[0]+face[1]*face[2]*.68;
         for(const z of [at-1.4,at+1.4])line('#53606a',.23,v(x,face[3]+.82,z),v(x,9.1,z));
       }
     });
   }
   passengers(compact.people.get(st.code)||[]);
 }
 function stationProps(st){
    const local=localStation(st),busy=local||!!st.stop||isTown(area);
    const crowd=[],peopleCount=art.people?.length||6,heights=[1.74,1.59,1.78,1.65,1.74,1.72,1.62,1.69,1.8,1.59,1.69,1.62,1.77,1.65];
    if(['MMCT','CCG'].includes(st.code))for(let j=-33;j<=2;j++){
       const s=st.s+j*12;
       if(abs(es-s)<far+30)item(st.code==='CCG'?-7.7:23.5,8.5,s+6,30,()=>terminalCanopy(st,s))
    }
    if(st.code==='CCG'){
      const end=st.s-310;
      item(-7,3,end,30,()=>{
        slab(-31,15,.86,end-8,end-2,'#a9a39b');
        cross(-31,15,.85,6.5,end-8,'#c6c7bb');
        for(const x of [-22,-15.6,0,5.6]){
          line('#364957',.4,v(x,.3,end),v(x,1.2,end));
          line('#a34336',.18,v(x-.68,1.2,end+.15),v(x+.68,1.2,end+.15));
        }
      });
    }
    if(st.stop||st.code==='CCG'||profile?.kind==='junction'){
      const x=localStation(st)?Math.min(...align.platforms(st.s).map(([e,d,w])=>Math.min(e,e+d*w))):roads?yardLine(roads-1)-12.25:west-10.89;
      for(let j=-19;j<0;j++){
        const s=st.s+j*17+13;
        if(abs(s-es)>215||ex<x+1&&abs(es-s)<30)continue;
        item(x-2,4,s+8,12,()=>concourse(st,s));
      }
      if(st.stop||st.code==='CCG'||trip.local)for(let j=-6;j<=0;j++){
        const s=st.s+j*60-24;
        if(abs(es-s)<119)item((local?road(st.s):west)-4.9,3.7,s,2,()=>destinationBoard(st,s));
      }
    }
    if(!local&&roads>=2){
      const x=yardLine(1)-2.16;
      for(let j=-15;j<=0;j++){
        const s=st.s+j*24-16;
        if(abs(es-s)<118)item(x-3.9,3,s+11,12,()=>shed(x,s,-1));
      }
    }
    if(local){
      const style=window.StationLayouts?.get(st.code),major=['terminal','junction','wide','depot','interchange'].includes(style?.kind);
      for(const [edge,side,width,base,num] of align.platforms(st.s)){
        const mid=edge+side*width*.5;
        for(let j=-16;j<=0;j++){
          const s=st.s+j*24-16;
          if(abs(es-s)>far+28)continue;
          if((j%4!==-1||major)&&!(st.code==='MMCT'&&num===5)&&!(viewMode==='track'&&abs(es-s)<29&&abs(mid-ex)<4))
            item(mid,2.8,s+11.5,14,()=>shed(edge,s,side,base,min(6,width-.05)));
          if(j%3===0){
            const x=edge+side*min(3.08,width*.56);
            item(x,2.5,s+14,4,()=>suburbanSign(st,x,s+14,false,base));
            if(s<st.s-15)item(x,2.5,s+29,4,()=>suburbanSign(st,x,s+29,true,base));
            item(mid,3,s+7,6,()=>lamp(edge+side*(width-.66),s+7));
          }
          if(abs(es-s)>154)continue;
          const count=(major?7:4)+(num===1?2:0);
          for(let i=0;i<count;i++){
            const seed=st.s+j*443+num*29+i*17,at=s+3+i*18/count+noise(seed)*1.6;
            if(stationActive&&num===(trip.local?1:+profile.platform)&&abs(at-st.s+(trip.local?63:39))<7)continue;
            const x=edge+side*(1.13+noise(seed+5)*min(2.24,width-2.05));
            const index=(Math.floor(noise(seed+25)*peopleCount)+i)%peopleCount;
            crowd.push({x,s:at,index,h:heights[index],base})
          }
        }
      }
      if(major)for(const off of [-310,-145,-25]){
        const at=st.s+off;
        item(-29,2.5,at,6,()=>{
          const color='#'+style.color.toString(16).padStart(6,'0');
          slab(-30.4,-28.2,1.26,at-2.8,at+2.8,'#35445a');
          for(const end of [-1,1]){
            cross(-30.4,-28.2,1.26,4.3,at+end*2.8,'#777d7e');
            for(let y=1.42;y<4.3;y+=.115)line('#4f565a',.026,v(-30.4,y,at+end*2.8),v(-28.2,y,at+end*2.8));
          }
          wall(-28.2,1.26,4.3,at-2.8,at+2.8,'#253e62');
          slab(-30.6,-28.1,4.34,at-3.1,at+3.1,'#253e62');
          if(art.chai)panel(art.chai,v(-28.15,4.25,at-2.73),v(-28.15,4.25,at+2.73),v(-28.15,1.26,at+2.73),v(-28.15,1.26,at-2.73))
        })
      }
    }else for(const side of [-1,1]){
      const x=side===1?7.76:stationWest(st.s);
      const widths=[-403,-269,-128,side===-1?21.5:26];
      for(let t of widths){
        const s=st.s+t;
        if(viewMode==='track'&&side*(ex-x)>0&&abs(s-es)<35)continue;
        item(x+side*3.5,2.6,s,5,()=>stationSign(x+side*1.09,s,st));
      }
      // Long roofs with shaded benches at the major halts.
      for(let k=-16;k<=0;k++){
        if(!busy&&k%3!==0)continue;
        const s=st.s+k*24-16;
        if(st.code==='MMCT'&&side===-1)continue;
        if(side*(ex-x)>0&&abs(s+11.5-es)<54&&viewMode!=='corridor'&&viewMode!=='platform')continue;
        if(abs(s+11-es)>far+13)continue;
        item(x+side*4.3,2.7,s+11.5,13,()=>shed(x,s,side));
      }
      for(let k=-10;k<=1;k++){
        const s=st.s+k*40+1;
        item(x+side*5.9,3,s,6,()=>lamp(x+side*5.9,s));
      }
      const spacing=busy?11:24;
      for(let k=-Math.floor(400/spacing);k<=2;k++){
        const s=st.s+k*spacing+6;
        if(s>st.s+46||abs(s-es)>148||abs(s-st.s-21.5)<6||abs(s-st.s-26)<2)continue;
        const seed=st.s*2+k*13+side;
        if(k&&noise(seed)<.31)continue;
        const size=1+Math.floor(noise(seed+4)*(busy?3:1.5));
        for(let j=0;j<size;j++){
          const i=(Math.floor(noise(seed+8)*peopleCount)+j*5)%peopleCount;
          crowd.push({x:x+side*(!k?3.62:1.33+noise(seed+j*7+200)*1.64),s:s+j*1.35,index:i,h:heights[i]});
        }
      }
    }
    passengers(crowd);
    const crossings=window.StationLayouts?.get(st.code)?.bridges||(st.code==='MMCT'?[-265,-115,38]:st.code==='BVI'?[-398,-243,-120,18]:
      st.code==='ST'?[-336,-123,-34]:st.code==='NVS'?[-298,-55]:
      busy?[-305,-101,38]:[-190]);
    for(let dist of crossings){
      const s=st.s+dist;
      if(viewMode==='chase'&&abs(s-es)<6)continue;
      item(3.9,10.4,s,local?35:21,()=>footbridge(st,s));
    }
  }
  // Use a small bounded cache for painted signs. Their location, legend,
  // and dimensions come from the same route model used for WebGL.
  const trackPlates=new Map();
  function trackFurniture(){
    const model=window.RailFurniture;
    if(!model)return;
    model.visit(!!trip.local,canonical(es-far),canonical(es+far),(kind,x,y,s,value)=>{
      if(compact){if(kind==='joint'||kind==='relay')return;s=compact.map(s)}
      const distance=abs(s-es);
      if(kind==='joint'){
        if(distance>(lite?48:80))return;
        item(x+1.7,y,s,1,()=>{
          slab(x+1.48,x+2,y-.09,s-.36,s+.36,'#3b3935');
          slab(x+1.5,x+1.98,y-.02,s-.33,s+.33,'#dea239');
          slab(x+1.51,x+1.97,y-.015,s-.06,s+.06,'#383831');
          for(const d of [-1,1])line('#393735',.05,v(x+.95,y-.086,s+d*.26),v(x+1.59,y-.095,s+d*.13));
        });
        return;
      }
      if(kind==='relay'){
        if(distance>(lite?120:180))return;
        item(x,.71,s,2.3,()=>{
          const count=value===1?2:1,side=ex>x?1:-1;
          const front=s+(es>s?1:-1)*.67*count;
          cross(x-.49,x+.49,-.45,.064,front,'#766859');
          slab(x-.49,x+.49,.065,s-.67*count,s+.67*count,'#9d9281');
          for(let n=0;n<count;n++){
            const i=es<s?count-1-n:n;
            const at=s+(i-(count-1)/2)*1.26,H=i?1.18:1.58;
            const nearSide=x+side*.36,edge=at+(es>s?.52:-.52);
            wall(nearSide,.065,H,at-.52,at+.52,'#737f7d');
            cross(x-.36,x+.36,.065,H,edge,'#939994');
            cross(x-.31,x+.31,H*.14,H*.96,edge,'#b8bdb4');
            cross(x-.18,x+.18,H*.59,H*.69,edge,'#303e42');
            cross(x-.13,x+.13,H*.62,H*.66,edge,'#f9d580');
            if(distance<55){
              line('#494e4d',.036,v(nearSide,H*.11,at),v(nearSide,H*.96,at));
              line('#42494a',.047,v(nearSide,H*.43,at+.1),v(nearSide,H*.56,at+.1));
              for(let k=0;k<3;k++)line('#4f5656',.022,v(x-.21,H*.23+k*.056,edge),v(x+.21,H*.23+k*.056,edge))
            }
            slab(x-.43,x+.43,H+.05,at-.59,at+.59,'#545d5c');
            line('#3b4142',.068,v(x-.43,H+.05,edge),v(x+.43,H+.05,edge));
          }
        });
        return;
      }
      if(kind==='post'){
        if(distance<128)item(x,y+.3,s,1,()=>{
          line('#dfd7c5',.21,v(x,y-.28,s),v(x,y+.61,s));
          line('#272729',.22,v(x,y+.52,s),v(x,y+.69,s));
          line('#d8a744',.22,v(x,y+.69,s),v(x,y+.82,s))
        });
        return
      }
      const [width,height,mid]=model.plates[kind];
      item(x,y+mid,s,2.1,()=>{
        const high=y+mid+height/2,low=high-height,dir=es>s?-1:1;
        const back=dir===-1&&kind!=='km',key=kind+(back?'back':value);
        if(!trackPlates.has(key)){
          if(trackPlates.size>=24)trackPlates.delete(trackPlates.keys().next().value);
          const res=kind==='km'?128:256;
          trackPlates.set(key,surface(res,res,(c,w,h)=>model.paint(c,w,h,kind,value,back)));
        }
        line('#8d8378',.41,v(x,y-.27,s),v(x,y+.15,s));
        line('#f1edd8',.114,v(x,y,s),v(x,low+.025,s),.85);
        if(kind!=='km'&&distance<110)for(let j=0;j<4;j++){
          const H=y+.18+j*.43;
          line('#25272a',.121,v(x,H,s),v(x,H+.21,s))
        }
        const dx=width*.5*dir;
        panel(trackPlates.get(key),v(x-dx,high,s),v(x+dx,high,s),v(x+dx,low,s),v(x-dx,low,s));
      });
    })
  }
  // A post must also clear the unused road through a crossover.
  function signalX(s){
    if(suburban(s))return align.postX(s);
    const selected=road(s);
    return selected===0&&loop(s)<-.15?2.18:selected-2.37;
  }
  function routeSignals(){
    if(trip.local){
      for(const index of [trip.next-1,trip.next]){
        const s=compact?compact.map(LocalLine.stops[index].s+43):LocalLine.stops[index].s+43;
        const aspect=index===trip.next?trip.vb.signal:trip.vb.s>s?'red':'green';
        const x=localRoad(s)-2.55;
        item(x,3,s,5,()=>signal(x,s,aspect==='green'?0:aspect==='yellow'?1:aspect==='double'?3:2,true),true)
      }
      return
    }
    if(Array.isArray(trip.posts)){
      for(const {s,aspect} of trip.posts){
        if(abs(s-es)>far+5||!compact&&(s===-1035||s===-50||s===852||s===934))continue;
        const x=signalX(s),code=aspect==='green'?0:aspect==='yellow'?1:aspect==='double'?3:2;
        item(x,3,s,5,()=>signal(x,s,code,true),true);
      }
      return;
    }
    const st=nearStation;
    if(st&&st.stop){
      let s=st.s+43,x=signalX(s);
      const aspect=(trip.done||trip.dwell>0&&abs(trip.vb.s-st.s)<2)?2:
        trip.vb.s<st.s+1&&trip.vb.signal==='red'?2:0;
      item(x,3,s,5,()=>signal(x,s,aspect),true);
    }
    const ss=Math.round((es-264)/950)*950+264;
    if(abs(ss)>1510&&!platformAt(ss)&&!route.bridge(ss)){
      const v=trip.vb.signal==='yellow'?1:0;
      const x=signalX(ss);item(x,3,ss,5,()=>signal(x,ss,v),true);
    }
  }
  // Building surfaces are drawn once. Near and far windows use the same
  // elevations, preventing randomly changing floors as the train moves.
  function towerSkin(style){
    if(facades.has(style))return facades.get(style);
    if(art.homes?.length){
      const src=art.homes[style%3],sheet=surface(360,48*32,(ctx,w,h)=>{
        if(style>=3){ctx.translate(w,0);ctx.scale(-1,1)}
        for(let j=0;j<h;j+=576)ctx.drawImage(src,0,j,w,576);
        if(style>=3)rect(ctx,['#72472b1e','#30475e22','#67352618'][style%3],0,0,w,h)
      });
      facades.set(style,sheet);return sheet
    }
    const c=surface(360,768,(ctx,w,h)=>{
      const paint=['#d9c8ab','#bac7c4','#ceaca0','#ddd9c7','#c6b9aa','#dcceb9'][style];
      rect(ctx,paint,0,0,w,h);
      for(let i=0;i<16;i++){
        const y=i*48;
        rect(ctx,'#5347393f',0,y,w,6);
        for(let j=0;j<6;j++){
          const x=j*60+11;
          const rand=noise(105*style+71*i+6*j);
          const color=rand<.13?'#f9d490':rand<.27?'#94877c':rand<.62?'#49565c':'#273b41';
          rect(ctx,'#655c52',x-2,y+9,41,30);
          rect(ctx,color,x,y+11,37,26);
          rect(ctx,'#bcc1b4',x+18,y+10,2,28);
          if(rand>.61){
            rect(ctx,'#dad2c5',x-2,y+27,29,12);
            rect(ctx,'#acada2',x+1,y+30,19,6);
          }
          if(j%3===style%3){
            rect(ctx,'#7d7871',x-11,y+32,62,13);
            rect(ctx,'#cfc5b1',x-11,y+34,62,10);
          }
        }
        rect(ctx,'#f9f0dd',0,y+41,360,5);
      }
      for(let i=0;i<7;i+=2){
        rect(ctx,'#403c332e',60*i-3,0,13,h);
        rect(ctx,paint,60*i-6,0,9,h);
      }
      rect(ctx,'#746855',0,h-22,w,22);
    });
    facades.set(style,c);return c;
  }
  function tower(x,s,side,floors,style){
    const depth=compact?8+noise(s*1.57+style)*7.9:13.5,half=compact?6.8+noise(s*.73+style)*4.5:9;
    const h=floors*3.1,a=x+side*depth,left=min(a,x),right=max(a,x),u=s-half,z=s+half,t=es<s?u:z;
    const img=towerSkin(style),height=min(img.height,floors*48);
    if(abs(es-s)>half){
      panel(img,v(left,h,t),v(right,h,t),v(right,-.32,t),v(left,-.32,t),0,0,360,height);
      cross(left,right,-.32,h,t,'#463b3c4d');
    }
    panel(img,v(x,h,u),v(x,h,z),v(x,-.32,z),v(x,-.32,u),0,0,360,height);
    if(side>0)wall(x,-.32,h,u,z,'#41434c48');
    if(compact){
      const haze=clamp((abs(s-es)-65)/345,0,.58);
      if(haze>0){const tone='rgba(195,202,198,'+haze+')';wall(x,-.32,h,u,z,tone);if(abs(es-s)>half)cross(left,right,-.32,h,t,tone)}
    }
    if(ey>h)slab(left,right,h,u,z,'#a59f94');
    line('#efdfce',.22,v(x,h,u),v(x,h,z),.5);
    const tank=x+side*6.3;
    cross(tank-1,tank+1,h,h+1.71,s,'#424743');
    if(style%2)line('#454643',.097,v(tank,h,s),v(tank,h+4.53,s));
  }
  function mill(x,s,side){
    const u=s-17,z=s+17,t=es<s?u:z;
    const x1=x+side*25,mid=(x+x1)*.5;
    wall(x,-.31,6.6,u,z,'#c5bfb2');
    wall(x,4.98,6.1,u,z,'#52606a');
    cross(x,x1,-.31,6.51,t,'#b8a99a');
    for(let i=0;i<4;i++){
      const a=u+2+7*i,b=u+6+7*i;
      wall(x,0,3.78,a,b,'#66747b');
      if(compact){
        wall(x,.04,3.74,a+.08,b-.08,'#484f50');
        for(let y=.3;y<3.7;y+=.28)line('#7e8889',.045,v(x,y,a+.1),v(x,y,b-.1),.25);
        wall(x,4.30,4.72,a+.2,b-.2,'#444e53');
        for(let k=0;k<5;k++)line('#828789',.035,v(x,4.34,a+.3+k*.66),v(x,4.7,a+.3+k*.66),.25);
      }
    }
    if(compact){
      wall(x,-.30,.17,u,z,'#777363');
      for(let a=u+1;a<z;a+=7)line('#e0d7c5',.15,v(x,.15,a),v(x,5.92,a),.4);
      line('#454c4e',.14,v(x,6.13,u),v(x,6.13,z),.4);
      const a=x+side*3,b=x+side*9;cross(a,b,-.3,3.3,t,'#687176');
      for(let y=.1;y<3.3;y+=.28)line('#939a96',.04,v(a,y,t),v(b,y,t),.26);
    }
    const paint=s%3?'#5d8095':'#ac5940';
    face(paint,v(x,6.51,u),v(x,6.51,z),v(mid,8.32,z),v(mid,8.32,u));
    face('#4c606b',v(mid,8.32,u),v(mid,8.32,z),v(x1,6.51,z),v(x1,6.51,u));
    face('#d9d1bc',v(x,6.49,t),v(mid,8.31,t),v(x1,6.49,t));
    if(noise(s+91)>.38){
      line('#745e53',1.46,v(mid,7.7,s),v(mid,27.03,s));
      for(let y=17;y<=26;y+=4)line('#e5dece',1.5,v(mid,y,s),v(mid,y+1.97,s));
    }
  }
  // A separate bridge deck for each double line, on reinforced piers.
  function water(s,t){
    const k=Math.round(s/10);
    const b=route?.bridge((s+t)/2);
    const c=b?.boxGirder?'#839e94':b?.name?.includes('Vaitarna')?'#7e9f96':b?.name==='Daman Ganga'?'#7b9da9':'#a2a692';
    slab(-215,212,-5.42,s,t+.33,c);
    if(b?.boxGirder){
      for(const x of [2.8,-18.8]){
        const shade=x-11.8;
        slab(shade,shade+14.41,-5.41,s,t,'#283c4539');
        slab(shade-1.11,shade+.08,-5.39,s,t,'#3948471d')
      }
      if(abs(s-es)<152){
        const time=trip.t*.48;
        for(let j=0;j<(lite?12:23);j++){
          const at=s+noise(k*151+j)*10;
          const x=ex-57+noise(k*91+j)*114,l=.45+noise(k*59+j)*2.05;
          const drift=.13*sin(at*5.3+time);
          line(j%3?'#dbe5d324':'#3b535733',.096,v(x,-5.39,at+drift),v(x+l,-5.38,at+drift*1.42),.34,1.3)
        }
      }
    }
    if(b&&(s-b.start<48||b.end-s<48)){
       for(const side of [-1,1])for(let i=0;i<5;i++){const a=side*(32+i*19);slab(a,a+side*13,-4.92,s,t,'#728465')}
    }
    if(abs(es-s)<166){
      const n=lite?17:30;
      for(let j=0;j<n;j++){
        const seed=k*51+j*3,dist=noise(seed),x=dist*191-79,z=s+noise(seed+1)*10;
        if(!visible(x,-5,z,5))continue;
        const c=dist>.53&&dist<.76?'#fae4b1a0':noise(j+seed)<.49?'#4e778258':'#d6dedb84';
        line(c,.05+noise(seed+2)*.06,v(x,-5.4,z),v(x+1.1+noise(seed+17)*5,-5.4,z+.07),.6,4);
      }
    }
  }
  // Compressed geometry has its own paired running roads; legacy deck
  // coordinates would put concrete strips and parapets into the six-foot.
  function compactDecks(s){
    const roads=lines.filter(l=>(!l.on||l.on(s))&&(!l.branch||abs(loop(s))>.014)&&(!l.freight||outerAt(s)!=='none')).map(l=>l.offset(s)).sort((a,b)=>a-b);
    if(route.bridge(s)?.name==='Mahim–Bandra bridge'&&roads.length)return [[roads[0]-2.65,roads.at(-1)+2.65]];
    const groups=[];
    for(const x of roads){
      const last=groups.at(-1);
      if(last&&x-last[1]<=7.2)last[1]=x;else groups.push([x,x]);
    }
    return groups.map(([l,r])=>[l-2.45,r+2.45]);
  }
  function deck(s,t){
    const k=Math.round(s/10),bridge=route.bridge((s+t)/2);
    if(compact){
      const a=max(s,bridge.start),b=min(t,bridge.end);if(b<=a)return;
      for(const [l,r] of compactDecks((a+b)/2)){
        slab(l,r,-.30,a,b,bridge.name==='Mahim–Bandra bridge'?'#958769':'#777773');
        for(const edge of [l,r]){
          slab(edge-.10,edge+.10,-.26,a,b,'#afa99b');
          if(abs(edge-ex)<50)wall(edge,-1.25,-.30,a,b,'#777471');
        }
      }
      return;
    }
    for(let lane=0;lane<(hasSix(s)?3:outerAt(s)==='none'?1:2);lane++){
      const l=lane===2?8.65:lane?outerPath(s,1)-3.43:-3.87,r=lane===2?20.8:lane?outerPath(s,-1)+3.71:9.47,y=lane===1?.18:-.23;
      const a=ex<l?l:r;
      if(bridge?.boxGirder){
        const mid=(l+r)/2;
        if(s>bridge.start&&(s-bridge.start)%bridge.pitch===0){
          for(const side of [-1,1]){
            const x=mid+3.2*side;
            cross(x-1.7,x+1.7,-5.42,-4.77,s,'#716d64');
            cross(x-1.19,x+1.19,-4.78,y-2.49,s,'#9b948b');
            wall(x-1.18,-4.78,y-2.49,s,s+2.42,'#777368');
          }
          cross(l+.9,r-.9,y-3.08,y-2.13,s,'#b2ac9d');
        }
        for(const side of [-1,1]){
          const x=mid+side*3.08;
          wall(x+(ex>x?2.08:-2.08),y-2.18,y-.41,s,t,'#8d897e');
          slab(x-2.15,x+2.15,y-2.18,s,t,'#5c5957')
        }
        wall(a,y-.74,y,s,t,'#bbb4a6');
      }else{
        if(k%3===0){
          cross(l+.91,r-.91,-5.38,y-.57,s,'#86817a');
          line('#5d5b58',1.17,v(l+1.5,-5.38,s),v(l+1.5,y-.57,s));
        }
        wall(a,y-1.55,y,s,t,'#665e55');
      }
      slab(l,r,y,s,t+.04,'#74736e');
      for(const edge of [l,r])slab(edge-.33,edge+.33,y+.09,s,t,'#c1b7a6');
    }
  }
  function riverwork(){
    let start=Math.floor((es-far)/12)*12;
    for(let s=start;s<es+far;s+=12){
      const bridge=route.bridge(s+6);
      if(!bridge)continue;
      const t=s+12;
      if(compact){
        const a=max(s,bridge.start),b=min(t,bridge.end);
        for(const [l,r] of compactDecks((a+b)/2))for(const x of [l,r]){
          item(x,.6,(a+b)/2,8,()=>{
            line('#646c68',.09,v(x,.48,a),v(x,.48,b));
            line('#89918d',.11,v(x,.95,a),v(x,.95,b));
            for(let z=a;z<=b;z+=3)line('#646c68',.09,v(x,-.22,z),v(x,.99,z));
          });
        }
        continue;
      }
      for(const side of [-1,1]){
        const x=side===1?(hasSix(s)?20.55:9.31):-3.67;
        item(x,3.74,s+6,8,()=>{
          const steel='#505e63',lit='#8a989c';
          line(steel,.36,v(x,.16,s),v(x,.16,t));
          line(lit,.09,v(x,.32,s),v(x,.32,t));
          line('#d0b067',.065,v(x,1.23,s),v(x,1.23,t),.65);
          for(let u of [s,s+3,s+6,s+9])line('#646c68',.064,v(x,.22,u),v(x,1.25,u),.55);
          const tall=!bridge.boxGirder&&bridge.end-bridge.start>198;
          if(tall){
            const l=s%24===0?8.91:.29,r=s%24===0?.29:8.91;
            line(steel,.31,v(x,.2,s),v(x,8.93,s),.78,85);
            line(steel,.21,v(x,l,s),v(x,r,t),.7,65);
            line(lit,.071,v(x-.13*side,l,s),v(x-.13*side,r,t),.53,28);
            line(steel,.43,v(x,8.97,s),v(x,8.97,t),1.1,91);
            line(lit,.078,v(x-side*.1,9.19,s),v(x-side*.1,9.19,t));
            if(abs(s-es)<68){
              for(let u of [s,s+6])line(lit,.045,v(x,.83,u),v(x,.83,u+6));
              cross(x-.22,x+.22,4.42,4.76,s,'#6b7675');
            }
          }
        });
        if(outerAt(s)==='none')continue;
        const o=side===1?outerPath(s,-1)+3.66:outerPath(s,1)-3.26;
        item(o,1,s+6,7,()=>{
          line('#8c8372',.32,v(o,.46,s),v(o,.46,t));
          line('#ae9c74',.09,v(o,1.51,s),v(o,1.51,t),.5);
          for(const u of [s,s+4,s+8])line('#9b978c',.08,v(o,.46,u),v(o,1.58,u),.45);
        });
      }
      if(!bridge.boxGirder&&bridge.end-bridge.start>198&&!(viewMode==='chase'&&abs(s-es)<9))item(2.8,9,s,8,()=>{
        line('#4d5c62',.39,v(-3.7,8.87,s),v(9.43,8.87,s),1,74);
        line('#6e7b7c',.095,v(-3.67,9.02,s),v(9.31,9.02,t),.65,26);
      });
    }
  }
  function districts(){
    const reach=compact?Math.max(far,340):far;
    for(let i=Math.floor((es-reach)/26);i*26<es+reach;i++){
      const s=i*26,zone=route.area(s),urban=isTown(zone);
      if((!urban&&zone!=='industrial')||route.bridge(s))continue;
      for(let side of [-1,1]){
        if(!suburban(s)&&side>0&&viewMode==='corridor')continue;
        const n=noise(i*23+side*37),outer=side>0?eastEdge(s):westEdge(s);
        const x=outer+side*(compact?18+24*n:20+14*n);
        if(side*(ex-outer)>12&&abs(s-es)<49)continue;
        if(urban){
          const floors=zone==='metro'?(compact?3+Math.floor(15*n*n):5+Math.floor(12*n)):zone==='suburb'?(compact?3:4)+Math.floor(n*8):3+Math.floor(n*5);
          const style=Math.floor(noise(i*13+side)*6);
          if(zone!=='town'||n>.33)item(x,floors*1.54,s,floors*1.64+9,()=>tower(x,s,side,floors,style),false,!!compact);
          if(zone==='metro'||zone==='suburb'&&n>.5){
            const high=compact?10+Math.floor(noise(i+side)*13):9+Math.floor(noise(i+side)*8);
            item(x+side*28,high*1.54,s+11,high*1.6+9,()=>tower(x+side*28,s+11,side,high,(style+2)%6),false,!!compact);
          }
        }else if(i%2===0)item(x,5,s,20,()=>mill(x,s,side));
      }
    }
  }
  function world(){
    if(!compact)passengers();
    if(route){
      if(compact){for(const st of compact.compact)if(abs(st.s-es)<far+st.span+30)withCompactStation(st,()=>compactProps(st))}else if(nearStation)stationProps(nearStation);
      districts();riverwork();
    }
    const lo=Math.floor((es-far)/8),hi=(es+far)/8;
    for(let i=lo;i<hi;i++){
      for(const side of [-1,1]){
        const k=i*2+(side===1?1:0),a=noise(k),s=i*8+noise(5+k)*5;
        if(route&&(route.bridge(s)||side>0&&platformAt(s)&&nearStation&&localStation(nearStation)||isTown(route.area(s))&&a<.68||route.area(s)==='industrial'&&a<.55))continue;
        const x0=side<0?westEdge(s):eastEdge(s);
        const x=x0+side*(route&&isTown(route.area(s))?11.7+a*2.43:12+a*14);
        const h=6.3+noise(k*4)*8.6;
        const kind=Math.floor(noise(k+31)*4);
        // Preserve an unobstructed tracking shot between camera and active cab.
        const keepClear=viewMode==='corridor'&&side>0||side*(ex-x0)>4.5&&abs(s-es)<(viewMode==='side'?88:43);
        if(keepClear)continue;
        if(abs(s-es)<(lite?71:99)){
          const u=x-h*.34,z=s-h*.21;
          shade(u,z,h*(kind>=2?.24:.32));
          line('rgba(34,45,34,.25)',.17,v(x,-.29,s),v(u,-.29,z));
        }
        if(!lite||i%2||abs(s-es)<90)
          item(x,h*.5,s,h,()=>billboard(trees[kind],x,-.34,s,h*.98,h),side*(ex-x)>0);
        if(!lite||i%2===0&&abs(s-es)<138){
          const z=s+2.7,u=x0+side*(29+a*12),size=11+a*9;
          item(u,size*.5,z,size,()=>billboard(trees[(kind+2)%4],u,-.32,z,size*.95,size));
        }
        if(a<.23&&(!route||!isTown(route.area(s)))){
          const m=x0+side*(19+noise(i)*17),n=s+1.2;
          item(m,3,n,13,()=>building(m,n,5.2+a*13,9.7,kind));
        }
        if(a>.43&&abs(s-es)<120&&!platformAt(s)&&!(side<0&&s>538&&s<893)){
          const b=x0+side*(12.8+noise(k*6)*4.5),size=1.25+noise(k+64)*1.87;
          shade(b-.26,s-.21,size*.59);
          item(b,.55,s,4,()=>billboard(trees[kind%2],b,-.29-size*.33,s,size*1.46,size),side*(ex-b)>0);
        }
      }
    }
    if(!compact)for(let side of [-1,1]){
      const x=side===1?2.15:-7.75;
      for(let s of side===1?[394,561,732,891]:[589,735,850])if(!(viewMode==='track'&&side*(ex-x)>0&&abs(s-es)<65))item(x+side*3,2,s,5,()=>stationSign(x+.91*side,s));
      for(let s of side===1?[429,453,477,636,660,684,771]:[613,637,661,778])
        if(!(side*(ex-x)>0&&abs(s+11.5-es)<65&&viewMode!=='corridor'))item(x+side*3,2,s+11.5,13,()=>shed(x,s,side));
      for(let s=side===1?409:605;s<(side===1?900:857);s+=40)item(x+side*3.85,3,s,4,()=>lamp(x+side*3.85,s));
    }
  }
  function pole(s,side,x,track,dfc){
    const a=x-side*.094,b=x+side*.094,pl=x<0?s>=576&&s<=860:s>=380&&s<=904&&x<11;
    const y0=pl||platformAt(s)&&x<14?.84:platformAt(s)&&nearStation&&localStation(nearStation)&&dfc?1.24:-.23,rise=dfc?(outerAt(s)==='local'?.24:2.24):-.18,top=rise+7.65;
    line('#464b45',.196,v(x,y0,s),v(x,top,s),.62);
    line('#a6aaa0',.069,v(a,y0,s),v(a,top,s),.4);
    line('#60574a',.32,v(x,y0,s),v(x,y0+.69,s));
    line('#dad7c6',.21,v(x,y0+.63,s),v(x,y0+.84,s));
    line('#36444a',.074,v(x,5.21+rise,s),v(track-side*.37,5.78+rise,s),.66);
    line('#464e52',.064,v(x,7.21+rise,s),v(track,6.72+rise,s),.54);
    line('#3a4242',.046,v(x,7.21+rise,s),v(track+side*.56,5.65+rise,s),.5);
    line('#45484c',.049,v(track,6.72+rise,s),v(track,5.63+rise,s),.38);
    if(abs(s-es)<106){
      for(let y of [5.3,7.18]){
        line('#20292a',.133,v(x-.16*side,y+rise,s),v(x-.6*side,y+rise,s));
        for(let k=1;k<6;k++)line('#5b5448',.044,v(x-(.13+.08*k)*side,y+rise-.09,s),v(x-(.13+.08*k)*side,y+rise+.09,s));
      }
      cross(a-side*.087,b+side*.087,3.63,4.03,s,'#213648');
      for(let j of [3.73,3.87])line('#fbc433',.038,v(x-.12,j,s),v(x+.12,j,s));
      if(abs(s-es)<48){
        line('#454a45',.047,v(x+.11,y0+.5,s),v(x+.11,top,s));
        for(let j=1;j<top-1;j+=.58)line('#61665b',.047,v(x-.09,j,s),v(x+.102,j+.31,s));
      }
    }
  }
  function portal(s){
    const left=suburban(s)?westEdge(s)-(platformAt(s)?7:4):min(-9.74,westEdge(s)-7.23),right=suburban(s)?eastEdge(s)+4:up(s)+3.67;
    for(const x of [left,right]){
      item(x,4,s,5.9,()=>{
        const y0=platformAt(s)&&(x>0||!roads)||x<0&&s>=576&&s<860?.82:-.29;
        line('#625749',.47,v(x,y0,s),v(x,y0+.7,s));
        line('#515b5b',.14,v(x,y0,s),v(x,8.17,s),.73);
        line('#747d76',.09,v(x-.21,y0,s),v(x-.21,8.17,s),.68);
        if(abs(s-es)<96){
          for(let j=0;j<12;j++)line('#444f52',.036,v(x-.21,1+j*.56,s),v(x,1.42+j*.56,s),.48);
          cross(x-.29,x+.16,2.69,3.09,s,'#dfb23d');
          line('#282923',.031,v(x-.27,2.92,s),v(x+.13,2.92,s),.7);
        }
      });
    }
    const shadowS=s-3.86;
    if(abs(s-es)<110){
      line('#20242436',.36,v(left-4.5,-.02,shadowS),v(right-4.5,-.02,shadowS));
      if(s>=380&&s<904)line('#20242423',.4,v(2.17,.86,shadowS),v(10.2,.86,shadowS));
      line('#252a253e',.19,v(right,-.22,s),v(right-4.5,-.22,shadowS));
    }
    if(viewMode==='chase'&&abs(s-es)<9)return;
    item((left+right)/2,7.6,s,(right-left)*.6+2,()=>{
      const span=right-left,steps=max(4,Math.round(span/.88));
      line('#3b4849',.145,v(left,7.8,s),v(right,7.8,s),.8);
      line('#586461',.075,v(left,8.2,s),v(right,8.2,s),.65);
      if(abs(s-es)<130)for(let i=0;i<steps;i++){
        const u=left+span*i/steps;
        line('#555e5c',.033,v(u,i%2?7.8:8.19,s),v(u+span/steps,i%2?8.19:7.8,s),.4);
      }
      const hooks=[0,up(s)];
      if(abs(loop(s))>1.7)hooks.push(loop(s));
      if(suburban(s))hooks.push(outerPath(s,1),outerPath(s,-1));
      if(hasSix(s))hooks.push(lineSix(s));
      if(hasDown(s))hooks.push(downLink(s));
      if(hasUp(s))hooks.push(upLink(s));
      if(suburban(s)){for(const p of align.yardAt(s)?.paths||[])if(p(s)-p.base(s)>.26)hooks.push(p(s))}
      else if(roads&&platformAt(s))for(let j=0;j<roads;j++)hooks.push(yardLine(j));
      for(const x of hooks){
        const arm=x+(x>1?2.14:-2.14),lift=suburban(s)&&x<-4?.42:0;
        line('#3d4646',.087,v(arm,7.8,s),v(arm,6.14,s),.55);
        line('#343f41',.058,v(arm,6.17,s),v(x,5.79,s),.48);
        line('#494f4b',.06,v(arm,6.34,s),v(x,6.66,s),.52);
        line('#343e3e',.042,v(x,6.66,s),v(x,5.52+lift,s),.48);
        line('#392f29',.157,v(arm,7.72,s),v(arm,7.18,s),.59);
      }
    });
  }
  function electric(){
    const k=Math.floor((es-far)/40)*40;
    for(let s=k;s<=es+far;s+=40){
      const fan=suburban(s)||s>=0&&s<=1080||platformAt(s)||loop(s)<-.06;
      if(fan&&visible(0,4,s,suburban(s)?40+yardOffset(s)+abs(offsetEast(s)):18+yardOffset(s)))portal(s);
      if(suburban(s))continue;
      for(const route of lines){
        if(route.on||route.branch||fan&&!route.freight||route.freight&&outerAt(s)==='none')continue;
        const u=route.offset(s),side=route.sign,dfc=route.freight;
        const x=u+side*3.67;
        if(!visible(x,4,s,6.5))continue;
        if(abs(s-es)<104){
          const pl=x<0?s>=576&&s<860:s>=380&&s<904&&x<11;
          const h=pl?.852:dfc?.37:-.052,dist=dfc?6.83:5.34;
          line('rgba(29,34,35,.32)',.192,v(x,h,s),v(x-dist,h,s-3.11));
          line('rgba(29,28,24,.24)',.07,v(x-dist+.4,h,s-2.85),v(u-dist+.79,h,s-2.72));
        }
        item(x,4,s,6,()=>pole(s,side,x,u,dfc),side*(ex-x)>.1);
      }
    }
    const near=Math.floor((es-136)/10)*10;
    for(let s=near;s<es+136;s+=10){
      if(platformAt(s)||route&&route.bridge(s))continue;
      const west=s>=-10&&s<=1090?-11.42:westEdge(s)-(suburban(s)?10:7.24);
      for(const u of [west,eastEdge(s)+6.12]){
        if((u<0&&s>=560&&s<880)||!visible(u,.4,s+5,6.3))continue;
        item(u,.5,s+5,6,()=>{
          line('#958068',.138,v(u,-.24,s),v(u,1.31,s),.75);
          if(abs(s-es)<79)line('#c8b899',.062,v(u-.057,-.16,s),v(u-.057,1.32,s),.46);
          for(const y of [.29,.89])line('#615f50',.035,v(u,y,s),v(u,y,s+10),.49);
        });
      }
      if(outerAt(s)!=='freight')continue;
      const x=17.35+offsetEast(s);
      if(!visible(x,1,s,9))continue;
      item(x,1,s+5,8,()=>{
        for(let y of [.12,.92,1.33])line('#6c6e5d',.034,v(x,y,s),v(x,y,s+10),.38);
        for(let t of [0,5])line('#9d9680',.122,v(x,-.16,s+t),v(x,1.53,s+t),.55);
        if(abs(s-es)<58){
          for(let j=0;j<10;j+=1.25){
            line('#43494477',.021,v(x,.1,s+j),v(x,1.32,s+j+1.25),.42);
            line('#43494477',.021,v(x,1.32,s+j),v(x,.1,s+j+1.25),.42);
          }
        }
      });
      if(s%50===0){
        const u=up(s)+3.66;
        item(u,.71,s,2,()=>{
          cross(u-.49,u+.49,-.21,1.27,s,'#949281');
          wall(u-.49,-.21,1.27,s,s+.72,'#626d69');
          slab(u-.52,u+.52,1.27,s-.04,s+.76,'#cec3ab');
          cross(u-.25,u+.25,.86,1.11,s,'#e5b749');
          line('#626050',.018,v(u,.06,s),v(u,1.2,s));
        });
      }
    }
  }
  function wires(){
    const k=Math.floor((es-far)/40)*40;
    for(let s=k;s<=(compact?Math.floor((es+far)/40)*40-40:es+far);s+=40){
      for(const route of lines){
        if(route.on&&!route.on(s+20)||route.branch&&abs(loop(s))+abs(loop(s+40))<.08||route.freight&&outerAt(s)==='none')continue;
        const x=route.offset(s),x1=route.offset(s+40),rise=route.freight?(outerAt(s)==='local'?.24:2.24):-.18;
        if(!visible((x+x1)/2,6.25+rise,s+20,24))continue;
        const c='#364245',a=v(x,5.68+rise,s),b=v(x1,5.68+rise,s+40);
        line(c,.024,a,b,.50,1.86);
        const u=v(x,6.72+rise,s),q=v(x1,6.72+rise,s+40),mid=v((x+x1)/2,6.22+rise,s+20);
        line(c,.018,u,mid,.37,1.4);line(c,.018,mid,q,.37,1.4);
        if(abs(s-es)<120){
          for(let j=1;j<6;j++){
            const x2=x+(x1-x)*j/6,d=s+40*j/6;
            line('#495256',.014,v(x2,5.68+rise,d),v(x2,6.22+rise+abs(j-3)*.167,d),.29,1);
          }
        }
      }
    }
  }
  function signal(x,s,aspect,four=false){
    const a=v(x,.16,s),b=v(x,5.05,s);
    if(b[2]<near||a[2]<near)return;
    const k=focus/b[2],q=point(b);
    line('#343835',.17,a,b,1.6);line('#ede7d4',.116,a,b,.88);
    line('#30332f',.18,v(x,1.2,s),v(x,2.11,s));
    const n=max(k*.171,1.6);
    rect(g,'#151c1e',q[0]-n*1.48,q[1]-n*1.33,n*2.96,n*(four?10.76:8.3));
    for(let j=0;j<(four?4:3);j++){
      const lens=four?j-1:j;
      const on=aspect===3?(lens===-1||lens===1):lens===aspect;
      const color=on?['#66ff92','#ffcb3a','#ff342c'][abs(lens)]:'#333832';
      if(on){
        oval(g,color+'55',q[0],q[1]+n*j*2.64,n*1.7);
      }
      oval(g,color,q[0],q[1]+n*j*2.64,n);
    }
  }


  // Project the beam on the same ground plane as the sleepers. Its axis is
  // tangent to the lead vehicle, not the camera or the rail around the bend.
  function headlight(s){
    const path=trip.local?localRoad:driver==='vb'?road:loop,x=path(s),slope=(path(s+9)-path(s-9))/18;
    const reach=lamps===2?96:42,centre=lamps===2?16:10;
    if(!visible(x,0,s+reach*.5,reach*.56))return;
    const n=lite?14:21,glow=lamps===2?.54:.215;
    // Overlapping elliptical isophotes provide a feathered, asymmetrical
    // pool of light and preserve the contrast in the ballast texture.
    for(let j=n;j>0;j--){
      const k=j/n,pts=[];
      for(let i=0;i<28;i++){
        const angle=i*PI/14,u=k*cos(angle);
        const d=centre+u*(u>0?reach-centre:centre-1.2);
        const r=k*sin(angle)*(1.68+d*.067);
        pts.push(v(x+slope*d+r,trip.local?.438:.018,s+d));
      }
      face('rgba(255,226,146,'+((.42+3.45*k*(1-k))*glow/n)+')',...pts);
    }
    for(const dx of [-.84,.84]){
      for(let i=1;i<9;i++){
        const a=s+i*reach*.072,b=s+(i+1)*reach*.072;
        const xa=path(a)+dx,xb=path(b)+dx;
        if(abs(xa-x-slope*(a-s))>2.75)break;
        line('rgba(255,247,204,'+glow*(1.75-i*.17)+')',.067,v(xa,.026,a),v(xb,.026,b),.46);
      }
    }
  }
  function lampBloom(p,radius){
    if(p[2]<near)return;
    const [x,y]=point(p),r=clamp(focus*radius/p[2],1.6,120);
    if(x+r<0||y+r<0||x-r>w||y-r>h)return;
    const c=g.createRadialGradient(x,y,0,x,y,r);
    c.addColorStop(0,'#fffffa');c.addColorStop(.18,'#fffedecc');
    c.addColorStop(.48,lamps===2?'#ffe59166':'#ffe59133');c.addColorStop(1,'#ffe49400');
    oval(g,c,x,y,r);
  }
  // The platform edge forms a plane through the camera. Clip the rolling
  // stock in screen space before painting wheels below the platform lip.
  // Projecting the plane analytically works even when the edge crosses
  // the near plane or the observer turns right around on the platform.
  function platformClip(edge,top){
    const dx=edge-ex,k=(ey-top)/dx;
    const slope=uy+k*ux;
    if(slope<=.025)return false;
    const y=x=>halfH+(focus*(fy+k*fx)+k*rx*(x-halfW))/slope;
    g.save();g.beginPath();g.moveTo(0,-h);g.lineTo(w,-h);
    g.lineTo(w,y(w));g.lineTo(0,y(0));g.closePath();g.clip();
    return true
  }
  // Cache the high-frequency metalwork. Draw only the rotating web through a
  // moving axle transform. The bearing, dashpot and suspension stay upright.
  function runningGear(){
    const steel=surface(152,152,c=>{
      const disc=(r,col)=>oval(c,col,76,76,r);
      disc(76,'#131718');
      disc(73,gradient(c,6,146,'#141719','#a19680','#363a3b','#6e736f','#282b2b'));
      disc(69,'#151918');
      disc(67,gradient(c,9,134,'#1d1f20','#464441','#696458','#262829'));
      disc(58,gradient(c,19,117,'#201f1c','#3f3a32','#2a2b2b'));
      disc(35,'#141614');disc(30,'#47443c');
      for(let k=0;k<10;k++){
        const u=76+47*cos(k*PI/5),v=76+47*sin(k*PI/5);
        oval(c,'#171815',u,v,4.3);oval(c,'#79705d',u,v,2.5);
      }
      ink(c,'#be9d65',3,76,10,76,23);
      for(let n=0;n<2300;n++){
        const x=noise(n)*152,y=noise(n+48)*152;
        if((x-76)**2+(y-76)**2<5041)rect(c,n%2?'#c0b1a423':'#0504022a',x,y,1.5,1.5)
      }
    });
    function bolster(step,radius,number,wagon){
      const width=(number-1)*step+.91,high=wagon?.887:1.098;
      const top=high-.034,bottom=.19,mid=(top-radius)*.62+radius;
      const axles=Array.from({length:number},(_,k)=>(width-(number-1)*step)*.5+k*step);
      const art=surface(Math.round(width*180),Math.round((high-bottom)*180),c=>{
        c.scale(180,180);c.translate(0,high);c.scale(1,-1);
        const bolt=(x,y,r)=>{
          oval(c,'#161613',x,y,r);
          oval(c,'#8f8b7c',x,y+.005,r*.72);oval(c,'#3a3b38',x,y,r*.59)
        };
        const field=(x,y,w,h,top,low)=>{
          rect(c,gradient(c,y,h,low,top),x,y,w,h);
          rect(c,'#9b998b85',x,y+h-.008,w,.008)
        };
        const coil=(x,a,b)=>{
          field(x-.108,a,.216,b-a,'#343732','#131612');
          const pitch=(b-a)/6;
          for(let j=0;j<6;j++){
            const y=a+pitch*(j+.5);
            ink(c,'#121412',pitch*.92,x-.08,y-.009,x+.08,y+.009);
            ink(c,'#555551',pitch*.53,x-.079,y-.004,x+.079,y+.014);
            ink(c,'#a89d87',pitch*.17,x-.047,y+.004,x+.03,y+.014)
          }
          for(const y of [a-.01,b-.026])field(x-.122,y,.244,.043,'#575753','#22231e')
        };
        // Primary springs seated beside the grease caps. A cast frame
        // carries secondary suspension, brake lines and paired dampers.
        field(.07,mid-.078,width-.14,top-mid+.063,'#343635','#171916');
        field(.029,mid-.088,width-.058,.034,'#64635b','#2c2d29');
        field(.015,top-.053,width-.03,.049,'#57564e','#282a24');
        for(let n=0;n<axles.length;n++){
          const x=axles[n];
          for(const dr of [-1,1])coil(x+dr*.302,radius-.063,mid-.045);
          if(n<number-1){
            const midX=x+step*.5;
            field(x+.016,radius-.114,step-.032,.062,'#54534e','#1e211c');
            for(const u of [midX-.121,midX+.121])coil(u,radius-.091,mid-.05);
            for(const dr of [-1,1]){
              const u=midX+dr*.24;
              ink(c,'#111618',.077,u,radius-.071,u+dr*.17,mid-.034);
              ink(c,'#58564c',.021,u,radius-.052,u+dr*.17,mid-.028)
            }
            field(midX-.267,radius-.173,.534,.087,'#6b6658','#26261f');
            if(step>2)for(const dr of [-1,1]){
              const u=midX+dr*.51;
              field(u-.025,radius-.09,.05,mid-radius+.04,'#c0b398','#6a6c67');
              field(u-.067,radius-.033,.134,mid-radius-.028,'#395461','#23282b');
              rect(c,'#939585',u-.043,radius-.023,.012,mid-radius-.049);
              rect(c,'#c3a152',u-.067,radius+.029,.134,.02)
            }
            ink(c,'#10120f',.023,x+.12,mid+.034,midX-.22,mid+.056,midX+.24,mid+.036,x+step-.15,top-.105)
          }
          field(x-.157,radius-.11,.314,mid-radius+.124,'#403e3c','#222521');
          field(x-.201,radius+.131,.402,.041,'#68665f','#2f322b');
          oval(c,'#151813',x,radius,.164);
          oval(c,gradient(c,radius-.15,.3,'#262524','#55534d','#837966'),x,radius,.152);
          oval(c,'#24231e',x,radius,.133);
          oval(c,gradient(c,radius-.12,.24,'#3b2c21','#654135','#7a5b45'),x,radius,.113);
          for(let j=0;j<6;j++)bolt(x+.127*cos(j*PI/3),radius+.127*sin(j*PI/3),.021);
          bolt(x,radius,.031);
          for(const off of [-.32,-.15,.15,.32])bolt(x+off,mid+.006,.021)
        }
        for(let i=0;i<width*1000;i++){
          const x=width*noise(i),y=mid+noise(i+23)*(top-mid-.08);
          if(x>.09&&x<width-.09)rect(c,i%2?'#75665929':'#08080828',x,y,.009,.009)
        }
      });
      return {art,axles,width,high,bottom,radius}
    }
    return {steel,coach:bolster(2.56,.455,2,false),six:bolster(1.85,.54,3,false),wagon:bolster(1.72,.387,2,true)}
  }
  const gear=runningGear();
  // The lightweight renderer shares the cab triangles, not a rectangular
  // end image. A compact depth buffer covers just the visible nose. UVs
  // are divided by depth to keep the curve stable as a train passes.
  const stockDepth=new Float32Array(TW*TH);
  function shapedNose(type,actor,tail,C,dir,depth){
    const skin=window.CabSkin,src=skin.plate(type,actor,tail);
    if(!atlas.has(src)){
      const tex=src.getContext('2d').getImageData(0,0,src.width,src.height);
      atlas.set(src,{pixels:new Uint32Array(tex.data.buffer),stride:src.width})
    }
    const {index,pos,uv,shade}=skin.model(type);
    const {pixels:tex,stride}=atlas.get(src);
    let l=w,r=0,t=h,b=0;
    const coords=[];
    for(let j=0,i=0;j<pos.length;j+=3,i++){
      const a=C(dir*pos[j],pos[j+1],pos[j+2]);
      if(a[2]<near){coords.push(null);continue}
      const [x,y]=point(a),z=1/a[2];
      l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y);
      coords.push([x,y,z,uv[2*i]*z,uv[2*i+1]*z,shade[i]*z]);
    }
    if(l>=w||r<0||b<0||t>=h)return;
    l=max(0,Math.floor(l));r=min(w,Math.ceil(r));t=max(0,Math.floor(t));b=min(h,Math.ceil(b));
    const dx=r-l,dy=b-t;if(dx<1||dy<1)return;
    const scale=min(1.24,dpr*1.11,TW/dx,TH/dy),nx=min(TW,Math.ceil(dx*scale)),ny=min(TH,Math.ceil(dy*scale));
    for(const p of coords)if(p){p[0]=(p[0]-l)*nx/dx;p[1]=(p[1]-t)*ny/dy}
    pixels.fill(0,0,ny*TW);stockDepth.fill(0,0,ny*TW);
    for(let j=0;j<index.length;j+=3){
      const A=coords[index[j]],B=coords[index[j+1]],D=coords[index[j+2]];
      if(!A||!B||!D)continue;
      const x0=max(0,Math.floor(min(A[0],B[0],D[0]))),x1=min(nx,Math.ceil(max(A[0],B[0],D[0])));
      const y0=max(0,Math.floor(min(A[1],B[1],D[1]))),y1=min(ny,Math.ceil(max(A[1],B[1],D[1])));
      const ux=B[0]-A[0],uy=B[1]-A[1],vx=D[0]-A[0],vy=D[1]-A[1];
      const den=ux*vy-uy*vx;
      if(abs(den)<.0001||x1<=x0||y1<=y0)continue;
      const du=vy/den,dv=-uy/den;
      for(let y=y0;y<y1;y++){
        let u=(x0+.5-A[0])*du-(y+.5-A[1])*vx/den,v=(x0+.5-A[0])*dv+(y+.5-A[1])*ux/den;
        for(let x=x0,k=y*TW+x0;x<x1;x++,k++,u+=du,v+=dv){
          const f=1-u-v;
          if(min(f,u,v)<-.00003)continue;
          const z=A[2]*f+B[2]*u+D[2]*v;
          if(z<stockDepth[k])continue;
          stockDepth[k]=z;
          const p=(A[3]*f+B[3]*u+D[3]*v)/z,q=(A[4]*f+B[4]*u+D[4]*v)/z;
          const i=(q|0)*stride+(p|0),xx=((p%1)*256)|0,yy=(q%1*256)|0;
          const color=blend(blend(tex[i],tex[i+1],xx),blend(tex[i+stride],tex[i+stride+1],xx),yy);
          const light=(A[5]*f+B[5]*u+D[5]*v)/z;
          pixels[k]=light>.994?color:blend(0xff1c1716,color,clamp(Math.round(light*256),0,256));
        }
      }
    }
    pg.putImageData(buffer,0,0,0,0,nx,ny);
    g.drawImage(patch,0,0,nx,ny,l,t,dx,dy);
    if(depth<85){
      const vb=type==='cab',local=type==='local';
      for(const hand of [-1,1]){
        const u=dir*(local?(hand>0?1.08:.105):vb?hand*.185:hand*.407);
        const z=local?1.14:vb?3.22:.572,y=vb?4.182:4.124;
        line('#454548',.112,C(u,y-.109,z+.13),C(u,y,z+.13));
        line('#353330',.127,C(u,y,z+.28),C(u,y,z-.03));
        line('#1c1817',.177,C(u,y,z-.042),C(u,y,z-.072))
      }
    }
  }
  function rollingStock(s,kind,own,service){
    const vb=kind==='vb',emu=kind==='emu',freight=kind==='freight',cars=[];
    const count=service?service.count:vb?16:19,travel=service?service.dir:1;
    const track=service?passengerPath(service):vb?road:loop,level=outerTrack(service)?.42:0;
    const speed=service?.v??trip[kind]?.v??0;
    const eyeSpeed=(viewMode==='track'||viewMode==='platform')?0:trip[driver].v;
    const relative=abs(speed*travel-eyeSpeed);
    const damp=clamp(speed*.061,0,1);
    let at=s;
    for(let i=0;i<count;i++){
      const length=freight?(i?15:24):emu?22:vb||i?24:21,mid=at-travel*length/2;
      if(!(own&&i===0)&&!(insideCoach&&i===1&&(service?.player||!service&&kind===driver))&&visible(track(mid),2,mid,14)){
        const depth=Math.hypot(es-mid,ex-track(mid));
        cars.push({at,length,i,depth});
      }
      at-=length*travel;
    }
    cars.sort((a,b)=>b.depth-a.depth);
    for(const {at,length,i,depth} of cars){
      const lead=i===0,tail=i===count-1,cab=vb&&(lead||tail),local=emu&&(lead||tail);
      const wap=kind==='gj'&&lead,wag=freight&&lead,reverse=tail&&(vb||emu);
      const dir=reverse?-travel:travel,front=reverse?at-travel*length:at;
      const m=(track(at)-track(at-travel*length))/(travel*length),x=track(front),body=length-(vb?.14:.19);
      const side=ex>x+m*(es-front)?1:-1,dx=side*1.615;
      // Bounce, small body roll and wheel rotation depend on the track
      // travelled. Pausing and replaying a pass reproduce the same pose.
      const phase=front*.217+i*.47;
      const roll=damp*(.0035*sin(phase)+.0021*sin(phase*.73));
      const bounce=damp*(.013*sin(phase*1.83)+.006*sin(phase*2.29));
      const C=(u,y,l)=>{
        if(y>.81&&y<4.36)return v(x+u-dir*m*l+roll*(y-.81),y+level+bounce-u*roll,front-dir*l-u*m);
        return v(x+u-dir*m*l,y+level,front-dir*l-u*m);
      };
      const Fl=(c,u,y,l,u2,y2,l2)=>face(c,C(u,y,l),C(u2,y2,l),C(u2,y2,l2),C(u,y,l2));
      const Ln=(c,w,u,y,l,u2,y2,l2)=>line(c,w,C(u,y,l),C(u2,y2,l2));
      const across=(c,l,u0,u1,y0,y1)=>face(c,C(u0,y0,l),C(u1,y0,l),C(u1,y1,l),C(u0,y1,l));

      const type=wap?'wap':wag?'wag':local?'local':cab?'cab':kind;
      const real=window.CabSkin?.available(type);
      const q=real?CabSkin.profiles[type].end:vb&&window.CabSkin?.images.side?(cab?3.70:.14):cab?2.54:local&&wr?.front?.685:(wap||wag||local)?.35:.12;
      const skin=(emu&&(i===3||i===8)&&sides.first)||sides[type];
      const noseVisible=dir*(es-front+m*(ex-x))>0;
      const endVisible=dir*(es-front+m*(ex-x))<-length+.17;
      const showDetail=depth<(lite?80:142);
      const lateral=abs(ex-x-m*(es-front));
      g.globalAlpha=1-clamp((depth-78)/(far-82),0,1)*.78;
      // Distances, wheel diameters and axle pitches match the 3D stock.
      const wagon=freight&&!lead,loco=wap||wag;
      function bogies(){
        const {art,axles,width,radius:r,high,bottom}=wagon?gear.wagon:loco?gear.six:gear.coach;
        const nearEnd=wagon?1.79:loco?4.45:3.8;
        for(const mid of [nearEnd,length-nearEnd]){
          const z0=mid-width*.5,z1=mid+width*.5;
          const pivot=C(1.23*side,.65,mid);
          if(pivot[2]<near-width||abs(pivot[0])>max(0,pivot[2])*tanH+width*1.37)continue;
          const close=depth<(lite?36:57)&&lateral>1.45;
          // The wheel treads run on the rail. The frame projects beyond
          // the tread, where the bearings can be seen from trackside.
          Fl('#181b1a',side*.71,.32,z0+.11,side*.71,high,z1-.11);
          for(const d of axles){
            const l=z0+d,center=C(.922*side,r,l);
            if(center[2]<.53)continue;
            const size=r*focus/center[2],p=point(center);
            if(p[0]<-size*2||p[0]>w+size*2||p[1]<-size*2||p[1]>h+size*2)continue;
            const k=clamp((lateral-.92)/center[2],.15,1);
            oval(g,'#141718',p[0],p[1],size*k,size);
            if(!close||size<5)continue;
            const u=C(.922*side,r,l-dir*r),b=C(.922*side,.001,l);
            if(u[2]<.3||b[2]<.3)continue;
            const a=point(u),t=point(b);
            // Axle phase in radians is signed distance / rolling radius.
            // The basis projects the rim as an ellipse from oblique views.
            g.setTransform(dpr*(a[0]-p[0]),dpr*(a[1]-p[1]),dpr*(t[0]-p[0]),dpr*(t[1]-p[1]),dpr*p[0],dpr*p[1]);
            g.rotate((front-dir*l)/r);
            g.drawImage(gear.steel,-1,-1,2,2);
            g.setTransform(dpr,0,0,dpr,0,0);
          }
          const u=side*1.444;
          if(close&&pivot[2]>width*.57){
            panel(art,C(u,high,z0),C(u,high,z1),C(u,bottom,z1),C(u,bottom,z0));
          }else{
            Fl('#252929',u,r+.05,z0,u,high,z1);
            Ln('#5d5c57',.06,u,r+.06,z0,u,r+.06,z1);
            for(const d of axles)Ln('#413a34',.212,u,r-.08,z0+d,u,r+.17,z0+d)
          }
        }
      }
      if(freight&&i){
        const idx=(i*13+Math.floor(i/4)*3)%8,img=sides['c'+idx],palette=boxes[idx];
        const l=1.408,r=13.592,lo=.938,hi=6.213,u=1.205*side;
        Fl('rgba(31,31,30,.48)',-2.65,.012,.12,1.38,.012,14.91);
        Fl('#172329',side*1.23,.245,.11,side*1.23,.63,14.87);
        Fl('#394b56',side*1.391,.444,.1,side*1.391,.926,14.94);
        if(ey>1.34)Fl('#70736a',-1.38,.93,.1,1.38,.93,14.94);
        if(showDetail){
          bogies();
          Ln('#d9a637',.066,side*1.41,.808,6.81,side*1.41,.808,8.19);
          if(!tail)Ln('#312e2a',.214,0,.644,14.61,0,.644,15.43)
        }
        Fl(palette[0],u,lo,l,u,3.56,r);Fl(palette[1],u,3.56,l,u,hi,r);
        const l1=side*dir>0?r:l,l2=side*dir>0?l:r;
        if(img&&depth<far*.78&&lateral>.9){
          panel(img,C(u,hi,l1),C(u,hi,l2),C(u,3.593,l2),C(u,3.593,l1),1,64,496,60.5);
          panel(img,C(u,3.563,l1),C(u,3.563,l2),C(u,lo,l2),C(u,lo,l1),1,1,496,60);
        }
        if(side<0)Fl('#202c3860',u,lo,l,u,hi,r);
        Ln('#292823',.054,u,3.571,l,u,3.571,r);
        if(noseVisible||endVisible){
          const z=noseVisible?l:r,sgn=(noseVisible?1:-1)*dir;
          across(palette[0],z,-1.205,1.205,lo,hi);
          if(depth<far*.67)panel(doors[idx],C(sgn*1.205,hi,z),C(-sgn*1.205,hi,z),C(-sgn*1.205,lo,z),C(sgn*1.205,lo,z));
        }
        if(ey>level+hi){
          Fl(palette[1],-1.205,hi,l,1.205,hi,r);
          Fl('rgba(255,245,205,.15)',-1.205,hi,l,1.205,hi,r);
          Ln('#35302884',.039,1.19,hi,l,1.19,hi,r);
          if(depth<93)for(let j=l+.3;j<r;j+=.46)Ln('#261f1d2f',.065,-1.11,hi,j,1.11,hi,j);
        }
        continue;
      }
      const lip=ex< -24.22?-24.105:ex> -13.38?-13.495:null;
      const clipped=emu&&level&&lip!==null&&ey>1.27&&platformAt(es)&&platformAt(at-travel*length*.5)&&platformClip(lip,1.255);
      Fl('rgba(35,31,29,.52)',-2.23,.021,.21,1.85,.021,body+.08);
      Fl('#1a1b1b',-1.49,.93,.5,1.49,.93,body);
      Fl('#24292b',side*1.06,.68,.3,side*1.06,1.15,body);
      if(showDetail)bogies();
      Fl('#1e2427',side*1.54,.954,.42,side*1.54,1.22,body);
      if(vb){
        // Streamlined fairings with removable door panels and vents.
        const start=cab?2.06:.21;
        Fl('#1b3a64',dx*.971,.58,start,dx*.971,1.17,body-.09);
        Fl('#12273f',dx*.955,.49,start,dx*.972,.61,body-.09);
        Ln('#7b878b',.042,dx*.968,.556,start,dx*.968,.556,body-.09);
        if(showDetail)for(let z=6.12;z<body-5;z+=1.38){
          Ln('#111d2d',.027,dx*.977,.62,z,dx*.977,1.11,z);
          Ln('#7d8994',.039,dx*.979,1.023,z+.083,dx*.979,1.023,z+.173);
          if((z>8&&z<9.27)||(z>14&&z<15.7))for(let k=0;k<5;k++)
            Ln('#071421',.031,dx*.979,.683+k*.065,z+.24,dx*.979,.683+k*.065,z+1.22)
        }
      }else if(showDetail){
        const u=dx*.84,first=loco?7:6,span=length-2*first,n=span>9?4:3;
        const nearBoxes=depth<(lite?39:64)&&lateral>1.42;
        Ln('#332d27',.079,dx*.738,.686,first-.6,dx*.738,.686,length-first+.6);
        for(let j=0;j<n;j++){
          const a=first+span*j/n,b=first+span*(j+1)/n-.12,y=j%2?.39:.312;
          Fl('#212321',u,y,a,u,1.01,b);
          if(nearBoxes&&skin){
            const scale=skin.width/2048;
            panel(skin,C(u,.902,a),C(u,.902,b),C(u,y,b),C(u,y,a),1880*scale,356*scale,120*scale,58*scale)
          }else Fl('#46494a',u,y,a,u,.896,b);
          Ln('#272924',.064,u,y,a,u,y,b);
          if(nearBoxes){
            across('#2a2c2b',dir*(front-es)<a?a:b,-1.35,1.35,y,.902);
            for(const x of [a+.108,b-.109])Ln('#62645f',.031,u,y,x,u,.89,x);
            if(!j)Ln('#ab9150',.092,u,.558,a+.21,u,.558,a+.42)
          }
        }
        if(depth<42){
          const entry=emu?[5.08,11.03,16.99]:loco?[1.47,length-1.47]:[1.16,length-1.16];
          for(const at of entry){
            const w=emu?.854:.444;
            for(const d of [-w,w])Ln('#323438',.057,dx*.95,1.11,at+d,dx,.714,at+d);
            for(let k=0;k<(emu?1:2);k++){
              const y=.739+k*.191;
              Fl('#434440',dx*.9,y,at-w,dx*1.014,y,at+w);
              Ln('#8b887e',.037,dx*1.014,y,at-w,dx*1.014,y,at+w)
            }
          }
        }
      }
      if((!tail||reverse)&&depth<45){
        const z=body+.11;
        Ln('#272824',.194,0,.906,z-.4,0,.906,z+.41);
        for(const u of [.56,.88]){
          const off=side*u;
          Ln('#292625',.048,off,1.102,z-.19,off,.586,z-.038);
          Ln('#565248',.048,off,.586,z-.038,off,.556,z+.113);
          Ln('#352e28',.048,off,.556,z+.113,off,1.061,z+.328);
          Ln('#996b31',.061,off,.988,z-.15,off,.867,z-.109)
        }
      }
      if(noseVisible&&!lead&&!cab&&!local)across('#363838',.065,-1.55,1.55,1.08,3.69);
      if(endVisible) {
        across('#5d6266',body,-1.59,1.59,.93,3.78);
        across('#25282a',body,-1.15,1.15,1.1,3.54);
        if(tail&&!vb&&!emu){
          across('#962e26',body,-1.55,1.55,1.46,3.6);
          Ln('#f8d793',.13,-.65,1.76,body,.65,3.32,body);
          Ln('#f8d793',.13,.65,1.76,body,-.65,3.32,body);
          across('#ff3a10',body,-1.28,-.99,1.42,1.65);
        }
      }
      // Roof artwork is shared with the 3D stock. The usual inverse
      // projection assumes vertical coach walls, so split the top plane
      // into short strips for affine sampling when sighting along a roof.
      const fineRoof=skin&&depth<(lite?57:95)&&ey>level+4.05;
      function topArt(span,y,a,b,sx,sy,sw,sh){
        if(!fineRoof)return;
        const scale=skin.width/2048;
        const p=C(span,y,a),t=C(span,y,b),u=C(-span,y,b),d=C(-span,y,a);
        if(min(p[2],t[2],u[2],d[2])<.55)return;
        const steps=clamp(Math.ceil(abs(p[2]-d[2])*4/min(p[2],t[2],u[2],d[2])),1,5);
        for(let k=0;k<steps;k++){
          const s=k/steps,e=(k+1)/steps;
          panel(skin,mix(p,d,s),mix(t,u,s),mix(t,u,e),mix(p,d,e),
            sx*scale,(sy+s*sh)*scale,sw*scale,(sh/steps)*scale,true)
        }
      }
      function roofEquipment(){
        const above=ey>level+4.23;
        if(showDetail){
          const slots=loco?[10.5]:emu?[3.35,7.35,15.1,18.65]:vb?[7.36,16.7]:[3.47,length-3.47];
          const hw=emu?.68:.97,hl=loco?3.2:emu?.67:1.76,h=emu?4.225:4.27;
          for(const at of slots){
            const a=at-hl,b=at+hl;
            if(above)Fl('#312e285b',-hw-.20,3.975,a-.18,hw+.08,3.975,b+.08);
            Fl(emu?'#646459':'#6a7376',side*hw,3.952,a,side*hw,h,b);
            across(emu?'#817e75':'#a1a7a5',dir*(front-es)<at?a:b,-hw,hw,3.962,h);
            Ln('#343639',.046,side*hw,4.077,a+.07,side*hw,4.077,b-.07);
            Ln('#c3c6bb',.027,side*hw,h-.03,a,side*hw,h-.03,b);
            if(!above)continue;
            Fl(emu?'#a29e92':'#b5bbbb',-hw,h,a,hw,h,b);
            if(loco||emu){
              for(let j=0;j<(loco?4:1);j++){
                const z=loco?a+.82+j*1.6:at;
                Fl('#444743',-hw+.1,h+.007,z-.52,hw-.1,h+.007,z+.52);
                topArt(hw-.094,h+.01,z-.52,z+.52,1756,356,112,58)
              }
            }else for(const k of [-.79,.79]){
              const z=at+k;
              Fl('#5a6161',-.55,h+.007,z-.54,.55,h+.007,z+.54);
              topArt(.605,h+.01,z-.605,z+.605,1600,356,144,144)
            }
          }
        }
        if(!(loco||vb&&i%4===2||emu&&i%3===1))return;
        const z=loco?16.5:11.7,shoe=z-.6;
        const amt=service?.player||!service&&kind===driver?clamp(pantoAmount,0,1):1;
        const height=4.61+((wag?7.50:5.50)-4.61)*amt;
        // The two links pivot without stretching as the collector rises.
        // The upper shoe stays over the contact wire at every height.
        const elbowY=(4.39+height-.087)*.5;
        const elbow=shoe+Math.sqrt((wag?2.22:1.455)**2-(elbowY-4.39)**2);
        if(showDetail){
          if(above)Fl('#38332e6a',-1.09,3.975,z-1.62,.87,3.975,z+1.36);
          Fl('#43474a',-.79,4.065,z-1.07,.79,4.065,z+1.28);
          for(const s of [-.66,.66]){
            Ln('#894132',.1,s,4.34,z-1.01,s,4.34,z+1.08);
            for(const t of [z-.87,z+.91]){
              Ln('#372e2b',.111,s,4.06,t,s,4.355,t);
              if(depth<34)for(let j=0;j<4;j++)Ln('#684231',.046,s-.117,4.09+j*.064,t,s+.117,4.09+j*.064,t)
            }
          }
          for(const t of [shoe,z+.91])Ln('#a03b23',.109,-.71,4.386,t,.71,4.386,t);
          Ln('#9b8261',.045,.94,4.107,z-2.36,.94,4.107,z+1.42);
          Ln('#5d483a',.127,.94,4.02,z-1.63,.94,4.29,z-1.63)
        }
        for(const s of [-1,1]){
          Ln('#8c311d',.091,s*.55,4.389,shoe,s*.52,elbowY,elbow);
          Ln('#c54c28',.058,s*.52,elbowY,elbow,s*.29,height-.087,shoe);
          Ln('#4b3732',.028,s*.458,4.39,shoe+.37,s*.45,elbowY+.038,elbow-.13);
          if(showDetail){
            Ln('#e28c5c',.019,s*.55,4.426,shoe,s*.52,elbowY+.036,elbow);
            Ln('#43352a',.117,s*.54,elbowY,elbow,s*.45,elbowY,elbow);
            Ln('#733928',.034,s*.39,elbowY,elbow-.2,s*.28,height-.116,shoe+.36);
            Ln('#85533b',.034,s*.25,height-.087,shoe,s*.92,height-.029,shoe+.098);
          }
          Ln('#22211f',.052,-.915,height-.026,shoe+s*.107,.915,height-.026,shoe+s*.107);
          Ln('#3f3932',.042,s*.898,height-.026,shoe,s*1.112,height-.21,shoe)
        }
        Ln('#ad431e',.072,-.55,elbowY,elbow,.55,elbowY,elbow);
        Ln('#57362c',.069,-.67,height-.087,shoe,.67,height-.087,shoe)
      }
      if(ey<3.8+level)roofEquipment();
      // Looking toward the cab from alongside the saloon, its far cheek
      // must disappear behind the near wall, including through a turn.
      const behindCab=real&&dir*(front-es)>=q;
      if(behindCab&&(lateral>1.38||ey>3.98+level))shapedNose(type,service,tail,C,dir,depth);
      Fl(vb?'#e3ebf4':wag?'#285682':emu?'#e7e1df':wap?'#f0e8d6':'#c72d27',dx,1.13,q,dx,3.66,body);
      const img=skin&&relative>27&&depth<39?sliding(skin):skin;
      if(img&&lateral>1.5&&depth<far*.82){
        const left=side*dir>0?body:q,right=side*dir>0?q:body;
        const plated=emu&&wr?.body,scale=img.width/2048;
        const sx=plated?wr.toUV(side*dir>0?length-left:left):5*scale;
        const sw=plated?wr.toUV(side*dir>0?length-right:right)-sx:2038*scale;
        panel(img,C(dx,3.65,left),C(dx,3.65,right),C(dx,1.16,right),C(dx,1.16,left),sx,3*scale,sw,244*scale);
      }else if(lateral>1.5){
        Fl(vb?'#143455':'#172832',dx,2.1,q,dx,3.23,body);
        Fl(vb?'#21559c':emu?'#894381':'#b5b2a9',dx,1.13,q,dx,vb?1.39:1.93,body);
      }
      if(service?.player&&wr?.body&&img&&lateral>1.5&&depth<far*.82){
        const open=side===(reverse?1:-1)?stationActive?.door||0:0;
        const u=dx*1.006;
        for(const z of wr.doors){
          if(open<.995)for(const edge of [-1,1]){
            const inner=z+edge*wr.half*open,outer=z+edge*wr.half;
            const left=edge*dir*side>0?outer:inner,right=left===outer?inner:outer;
            const size=86*(1-open),start=left===outer?1495-size:1495;
            panel(img,C(u,3.548,left),C(u,3.548,right),C(u,1.204,right),C(u,1.204,left),start,260,size,244)
          }
          if(depth<39){
            Ln('#d4c9ad',.047,u,1.164,z-.86,u,1.164,z+.86);
            Ln('#434441',.044,u,1.133,z-.86,u,1.133,z+.86);
          }
        }
      }else if(service?.player&&!wr?.body){const open=side===(reverse?1:-1)?stationActive?.door||0:0;for(const z of [5.08,11.03,16.99])for(const dir of [-1,1]){const a=z+dir*.84*open,b=z+dir*.84;if(open<.99){Fl('#c9c5bd',dx*1.016,1.20,a,dx*1.016,3.48,b);Fl('#354b54',dx*1.022,2.35,a+dir*.10,dx*1.022,3.00,b-dir*.10);Fl('#a71d60',dx*1.023,1.42,a,dx*1.023,1.93,b)}}}
      if(vb&&stationActive?.door>.015&&side=== (reverse?1:-1)){
        const entries=window.vbVestibules?window.vbVestibules(cab):(cab?[5.42,22.14]:[1.36,22.64]).map(z=>({z}));
        for(const {z,centre,half,travel} of entries){
          if(window.CabSkin?.images.side&&img&&lateral>1.5){
            const frame=(d,offset,sx,sy,sw,sh)=>{
              const u=dx*offset,a=d+side*dir*.59,b=d-side*dir*.59;
              panel(img,C(u,3.65,a),C(u,3.65,b),C(u,1.17,b),C(u,1.17,a),sx,sy,sw,sh)
            };
            frame(z,1.008,102,279,114,200);
            frame(z+travel*stationActive.door,1.043,centre-half,3,2*half,244);
            Ln('#c2c4bc',.067,dx*1.038,1.16,z-.57,dx*1.038,1.16,z+.57);
            Ln('#ebaf43',.024,dx*1.042,1.2,z-.57,dx*1.042,1.2,z+.57);
            continue
          }
          const aperture=.54*stationActive.door;
          Fl('#15232d',dx*1.013,1.19,z-aperture,dx*1.013,3.34,z+aperture);
          Fl('#b6bdc2',dx*1.025,1.17,z-aperture,dx*1.025,1.24,z+aperture);
          Ln('#e8e8de',.024,dx*1.02,1.28,z-aperture,dx*1.02,3.34,z-aperture);
          Ln('#ffc243',.04,dx*1.02,1.21,z-aperture,dx*1.02,1.21,z+aperture)
        }
      }
      if(!wap&&!wag){
        // Accordion bellows, stainless edge trim and underframe jumper.
        if(!tail||reverse){
          // Overlap the following coach by a few centimetres. The body
          // ends taper just outside the gangway even on a tangent.
          Fl('#16191b',dx*.951,1.06,body-.03,dx*.951,3.65,body+.386);
          Fl('#2e3132',dx*.93,3.639,body-.023,dx*.73,3.823,body+.374);
          if(ey>level+3.82)Fl('#44433f',-1.18,3.82,body-.021,1.18,3.82,body+.365);
          if(depth<43){
            for(let j=0;j<8;j++){
              const z=body-.003+.043*j;
              Ln(j%2?'#52575c':'#282d2e',.031,dx*.957,1.17,z,dx*.957,3.57,z);
            }
            Ln('#6d6e6a',.071,dx*.65,1.06,body-.12,dx*.65,.55,body+.09);
            Ln('#55524b',.06,dx*.65,.55,body+.09,dx*.65,.98,body+.42);
          }
        }
        if(showDetail){
          if(vb&&depth<34){
            for(const z of (cab?[7.6,12.3,18.1]:[4.1,11.7,18.1])){
              Fl('#4b555c',dx*.91,.67,z-.62,dx*.91,1.11,z+.62);
              for(let k=0;k<7;k++)Ln('#263239',.025,dx*.925,.71+k*.05,z-.50,dx*.925,.71+k*.05,z+.50);
              Ln('#b4bcc0',.026,dx*.935,.88,z+.43,dx*.935,1.00,z+.43);
            }
            Ln('#263e56',.035,dx*1.004,1.16,q,dx*1.004,1.16,body-.08);
          }
          Ln('#edeade',.023,dx,3.62,q,dx,3.62,body-.045);
          Ln('#111921',.048,dx,1.128,q,dx,1.128,body-.045);
          Ln('#7e7f7e',.029,dx,1.15,body-.061,dx,3.53,body-.061);
          if(!emu){
            // Reflection bands stay fixed to the sun and scenery as each
            // window passes the observer. Avoid crossing the LHB doors.
            const low=vb?2.31:2.17,high=vb?3.24:3.08;
            const from=vb?cab?6.54:2.56:2.51,to=length-(cab?2.98:2.52);
            const a=dir*(front-es)-1.15*side;
            for(let j=-2;j<=2;j++){
              const z=a+j*7.21,lo=max(from,z-.62),hi=min(to,z+.31);
              if(hi<=lo)continue;
              face('#f3e3c016',C(dx,low,lo),C(dx,high,min(lo+.28,to)),C(dx,high,min(hi+.28,to)),C(dx,low,hi));
            }
          }
        }
      }
      if(side<0&&lateral>1.48)Fl('rgba(32,46,64,.20)',dx,1.1,q,dx,3.66,body);
      const rim=vb?'#c1cfdb':wap?'#a39d8e':'#acaca4';
      Fl(rim,dx,3.64,q,dx*.93,3.83,body);
      Fl('#b8bdc1',dx*.93,3.83,q,dx*.75,3.97,body);
      if(ey>3.8+level){
        Fl(emu?'#aaa99f':'#c9ced2',-1.22,3.97,q,1.22,3.97,body);
        if(fineRoof)for(let j=0;j<4;j++){
          const gap=(body-q)*.25;
          topArt(1.22,3.97,q+gap*j,q+gap*(j+1),1600+j*100,264,100,76)
        }
        Ln('#949da4',.032,-1.06,3.992,q,-1.06,3.992,body);
        Ln('#e3e5dc',.034,1.06,3.99,q,1.06,3.99,body);
      }
      if(ey>=3.8+level)roofEquipment();
      const controlled=lead&&!service&&driver===kind;
      const endIndex=controlled&&lamps!==1?(lamps===2?8:6)+(vb?0:1):vb?tail?1:0:2;
      if(real){
        if(!behindCab&&(noseVisible||lateral>1.38||ey>3.98+level))shapedNose(type,service,tail,C,dir,depth)
      }else if(cab){
        // Streamlined cheeks loft towards the face at the leading end.
        const a=side*1.403;
        if(noseVisible||lateral>1.55){
          face('#e4edf5',C(dx,1.16,q),C(dx,3.67,q),C(a,3.35,.57),C(a,2.19,.18),C(a,1.16,.05));
          face('#16438a',C(dx,2.14,q),C(dx,3.49,q),C(a,3.29,.61),C(a,2.08,.17));
          face('#1754a0',C(dx,1.12,q),C(dx,1.41,q),C(a,1.99,.17),C(a,.84,.1));
          face('#b8c6d0',C(dx,3.66,q),C(dx*.75,3.97,q),C(a*.76,3.58,.71),C(a,3.24,.57));
          if(showDetail){
            // Recessed driver's side window follows the taper of the cab.
            const pane=(d,y)=>C(side*(1.39+.086*d),y,d);
            face('#102534',pane(2.32,2.25),pane(2.32,3.38),pane(.74,3.28),pane(.43,2.29));
            face('#4b697c',pane(2.25,2.33),pane(2.25,3.3),pane(.8,3.21),pane(.55,2.37));
            face('#2c485c',pane(2.25,2.33),pane(2.25,2.78),pane(.8,3.21),pane(.55,2.37));
            line('#172e40',.046,pane(1.79,3.33),pane(1.79,2.29));
            line('#87999c',.022,pane(2.25,3.31),pane(.8,3.22));
            line('#19386a',.044,pane(2.29,2.13),pane(.52,2.11));
            face('#193a66',pane(.12,1.27),pane(.66,1.36),pane(.66,1.56),pane(.22,1.62));
            line(tail?'#c84233':controlled&&!lamps?'#6c7881':'#fff2c6',.074,pane(.19,1.46),pane(.49,1.45));
          }
        }
        if(ey>3.5&&(noseVisible||lateral>1.55))face('#d7e0e4',C(-1.23,3.97,q),C(1.23,3.97,q),C(1.17,3.49,.52),C(-1.17,3.49,.52));
        if(noseVisible)panel(ends[endIndex],C(dir*1.55,3.68,.66),C(-dir*1.55,3.68,.66),C(-dir*1.55,.31,-.03),C(dir*1.55,.31,-.03));
      }else if(local&&wr?.front){
        // Raked cab cheek and headstock, with the camera-facing lip of
        // the buffer beam visible ahead of the panels in a side view.
        face('#e4dccb',C(dx,1.123,q),C(dx,3.648,q),C(dx*.885,3.64,.555),C(dx*.924,2.22,.338),C(dx*.964,1.121,.245));
        face('#e8af24',C(dx*.95,1.605,.286),C(dx*.912,3.413,.50),C(dx*.913,3.498,.58),C(dx*.974,1.508,.399));
        Ln('#982862',.097,dx,1.37,q,dx*.966,1.37,.256);
        Ln('#33312f',.23,dx*.636,1.02,.34,dx*.636,1.02,.086);
        Ln('#161c22',.428,dx*.636,1.02,.123,dx*.636,1.02,.046);
        if(noseVisible){
          panel(localEnd(tail,service),C(dir*1.647,4.085,.503),C(-dir*1.647,4.085,.503),C(-dir*1.647,.149,.044),C(dir*1.647,.149,.044));
        }
      }else if(local||wag){
        Fl(wag?'#244b75':'#f6c447',dx,1.13,q,dx*.92,3.63,.04);
        if(noseVisible)panel(ends[wag?5:tail?4:3],C(1.67*dir,4,.16),C(-1.67*dir,4,.16),C(-1.67*dir,.17,.025),C(1.67*dir,.17,.025));
      }else if(wap){
        Fl('#cec5ae',dx,1.13,q,dx*.92,3.63,.04);
        if(noseVisible)panel(ends[endIndex],C(1.69*dir,3.96,.18),C(-1.69*dir,3.96,.18),C(-1.69*dir,.25,.02),C(1.69*dir,.25,.02));
      }
      if(emu&&depth<(lite?25:42)&&!behindCab&&window.BlenderRailAssets){
        blenderDetail(local?'emuCab':'emuCoach',C,(u,y,z)=>
          (y>3.95?ey>3.95+level:(local&&z<.8&&y>1.4?noseVisible:y>3.55&&side*u>1.15&&lateral>1.5)));
      }
      if(real&&lead&&noseVisible&&depth<140){
        const setting=controlled||service?.player?lamps:1;
        const frontality=clamp((es-front)*dir/max(.25,Math.hypot(es-front,lateral)),.03,1);
        const radius=(setting===2?.87:.384)*(.14+.86*frontality);
        if(setting>0)for(const side of [-1,1]){
          const u=side*dir;
          lampBloom(cab?C(u*1.18,2.11,.765):wap?C(u*.149,2.236,.316):C(u*.096,3.92,1.016),radius)
        }
      }
      if(!real&&lead&&!controlled&&noseVisible&&depth<120){
        const distance=max(.25,Math.hypot(es-front,lateral));
        const square=clamp((es-front)*dir/distance,.08,1);
        if(vb)for(const q of [-1.10,1.10])lampBloom(C(q,1.43,.199),square*.65);
        else if(wap)for(const q of [-.22,.22])lampBloom(C(q,3.66,.171),square*.56);
        else if(local&&wr?.front){
          for(const q of [-.102,.102])lampBloom(C(q,3.756,.44),square*(service?.player?(lamps===2?.73:lamps?.38:0):.38))
        }
        else if(local||wag)for(const q of [-1.13,1.13])lampBloom(C(q,3.52,.15),square*.38);
      }
      if(!real&&controlled&&noseVisible&&lamps&&depth<146){
        const axis=es-front+m*(ex-x),facing=axis/Math.hypot(axis,lateral);
        const radius=(lamps===2?1.03:.43)*(.34+.66*facing);
        for(const side of [-1,1])lampBloom(vb?C(side*1.102,1.438,.199):C(side*.216,3.665,.167),radius);
      }
      if(clipped)g.restore();
    }
    g.globalAlpha=1;
  }
  function render({state,active,view,eye,aim,fov,weather,lite:low,traffic=[],light:beam=1,stationOps=null,inside=false,pantograph=1,compressed=null}){
    compact=compressed;
    if(w<=1||h<=1)return;
    ex=eye[0];ey=eye[1];es=-eye[2];
    const x=aim[0]-ex,y=aim[1]-ey,s=-aim[2]-es;
    const len=Math.hypot(x,y,s)||1,horiz=Math.hypot(x,s)||.00001;
    fx=x/len;fy=y/len;fs=s/len;rx=s/horiz;rs=-x/horiz;
    ux=rs*fy;uy=horiz/len;us=-rx*fy;
    halfW=w*.5;halfH=h*.5;focus=halfH/Math.tan((fov||55)*PI/360);
    tanH=halfW/focus;lite=low;far=compressed?(low?240:320):(low?247:358);
    groundExposure=['cab','chase','side','portrait','passenger','orbit','interior'].includes(view)?RailMotion.exposure(state[active]?.v||0):0;
    driver=active;lamps=beam;stationActive=stationOps;insideCoach=inside;pantoAmount=pantograph;orbitRange=horiz;loop=branch;viewMode=view;routeContext(state);
    g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;
    wet=weather==='rain';mist=weather==='haze';
    sky();land();
    const shadeTrain=(s,stop,path,rise,span)=>{
      const lo=max(es-136,min(s,stop)),hi=min(es+136,max(s,stop));
      if(compact){
        if(hi<=lo)return;
        const left=[],right=[];
        for(let z=lo;z<hi;z+=4){left.push(v(path(z)-1.5-span,rise,z-span*.52));right.push(v(path(z)+.8,rise,z))}
        left.push(v(path(hi)-1.5-span,rise,hi-span*.52));right.push(v(path(hi)+.8,rise,hi));
        face('rgba(30,29,28,.16)',...left,...right.reverse());
        return;
      }
      for(let t=lo;t<hi;t+=20){
        const u=min(hi,t+20),a=path(t),b=path(u),delta=span*.52;
        if(!visible(a,rise,t+10,13))continue;
        face('rgba(30,29,28,.28)',v(a-1.5-span,rise,t-delta),v(a+.8,rise,t),v(b+.8,rise,u),v(b-1.5-span,rise,u-delta));
      }
    };
    shadeTrain(state.vb.s,state.vb.s-state.vb.length,state.local?localRoad:road,state.local?.39:-.032,2.53);
    if(state.gj&&!state.local)shadeTrain(state.gj.s,state.gj.s-453,loop,-.032,2.64);
    for(const service of traffic)shadeTrain(service.s,service.s-service.dir*service.length,passengerPath(service),outerTrack(service)?.39:-.03,service.kind==='freight'?3.93:2.63);
    world();electric();if(route){trackFurniture();routeSignals()}
    if(compact){
      const path=state.local?localRoad:road,y=state.local?.42:0;
      RailMotion.markers(es-105,es+150,path,s=>lines.filter(l=>(!l.on||l.on(s))&&(!l.branch||abs(loop(s))>.1)&&(!l.freight||outerAt(s)!=='none')).map(l=>l.offset(s)),
        s=>platformAt(s)||!!route.bridge(s),(x,s,boxy)=>{
          item(x,y+.38,s,1.2,()=>{
            line('#d3cfc1',.22,v(x,y-.21,s),v(x,y+.52,s));
            line('#373b3a',.23,v(x,y+.52,s),v(x,y+.67,s));
            line('#d0ac4f',.23,v(x,y+.67,s),v(x,y+.79,s));
            if(boxy){slab(x-.20,x+.20,y+.05,s-.34,s+.34,'#b3ada0');wall(x-.20,y-.19,y+.05,s-.34,s+.34,'#8a897f')}
          })
        })
    }
    if(stationActive){const actors=compact?compact.boarding(stationActive,state.vb.s,state.local?localRoad:road,state.local):window.boardingActors?.(stationActive,state.vb.s,state.local?localRoad:road,-1,state.local)||[];passengers(actors)}
    if(!compact){item(-2.18,3,-50,5,()=>signal(-2.18,-50,state.cleared?0:2),view==='cab'||ex<-2.18);
    item(-7.54,3,852,5,()=>signal(-7.54,852,state.released?0:2),view==='cab'||ex<-7.54);
    item(-2.2,3,-1035,5,()=>signal(-2.2,-1035,state.cleared?0:1),view==='cab'||ex<-2.2);
    item(2.15,3,934,5,()=>signal(2.15,934,0),view==='cab'||ex>2.15);}
    // Partition scenery by the intervening live tracks so, for example,
    // the station canopy is behind a passing UP EMU in the high corridor shot.
    const eyeRoad=state.local?localRoad(state.vb.s):active==='gj'?loop(state.gj.s):road(state.vb.s);
    const lookingBack=view==='cab'&&abs(ex-eyeRoad)>1.75&&fs<0;
    const trains=[
      {id:'vb',kind:state.local?'emu':'vb',s:state.vb.s,x:state.local?localRoad(clamp(es,state.vb.s-264,state.vb.s)):road(clamp(es,state.vb.s-384,state.vb.s)),service:state.local?{id:'dfcDown',player:true,kind:'emu',dir:1,x:eyeRoad,count:12,length:264,v:state.vb.v}:null},
      ...(state.gj&&!state.local?[{id:'gj',kind:'gj',s:state.gj.s,x:loop(clamp(es,state.gj.s-(state.gj.length||453),state.gj.s))}]:[])
    ];
    for(const item of traffic){
      if(outerTrack(item)&&outerAt(item.s)==='none')continue;
      const minS=min(item.s,item.s-item.dir*item.length),maxS=max(item.s,item.s-item.dir*item.length);
      if(es>maxS+far||es<minS-far)continue;
      trains.push({id:item.id,kind:item.kind,s:item.s,x:passengerPath(item)(clamp(es,minS,maxS)),service:item});
    }
    const layers=Array.from({length:trains.length+1},()=>[]);
    const distance=train=>abs(ex-train.x);
    trains.sort((a,b)=>distance(b)-distance(a));
    for(const objects of [back,front]){
      for(const item of objects){
        const d=abs(ex-item.x);
        let index=0;
        while(index<trains.length&&distance(trains[index])>d)index++;
        layers[index].push(item);
      }
      objects.length=0;
    }
    if(ey<5.7)wires();
    for(let i=0;i<trains.length;i++){
      flush(layers[i]);
      const train=trains[i],own=!lookingBack&&(view==='cab'||view==='side')&&active===train.id;
      rollingStock(train.s,train.kind,own,train.service);
    }
    flush(layers[trains.length]);
    if(ey>=5.7)wires();
    // The sun is high on the east side. Keep a warm light on the track bed
    // with a cool, weak reflected fill from the cab roof.
    const light=g.createLinearGradient(0,0,w,h*.55);
    light.addColorStop(0,'#f9ca7813');light.addColorStop(.57,'#ffe1a604');light.addColorStop(1,'#252d4012');
    if(!wet&&!mist)rect(g,light,0,0,w,h);
    else{
      const y=halfH+focus*fy/uy,depth=focus*(mist?.54:.43);
      const c=wet?'#92b2c9':'#e0dacc';
      const haze=g.createLinearGradient(0,y-depth,0,y+depth);
      for(const [z,a] of [[0,'00'],[.24,'14'],[.4,mist?'40':'30'],[.5,mist?'62':'48'],[.59,mist?'3d':'2b'],[.76,'10'],[1,'00']])haze.addColorStop(z,c+a);
      rect(g,haze,0,0,w,h);
      if(wet)rect(g,'#1f3e582e',0,0,w,h)
    }
  }
  function dispose(){disposed=true;wrBoards.clear();facades.clear();signs.clear();for(const b of bitmaps)b.close();front.length=back.length=trees.length=ends.length=doors.length=bitmaps.length=0;for(const key in sides)delete sides[key];}
  return {setMotionBudget:q=>{
    motionBudget=clamp(q,.42,1);
    const next=baseDpr*(motionBudget<.55?.78:motionBudget<.8?.9:1);
    if(abs(next-dpr)>=.06){dpr=next;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  },render,resize,dispose};
};
})();
