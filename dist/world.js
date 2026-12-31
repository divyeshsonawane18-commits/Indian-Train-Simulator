// The streamed and Canvas renderers use the same landmarks. Chainage here
// is relative to Mumbai Central, as on the game timetable. These are game
// markers, not a survey of the Western Railway sign locations.
window.RailFurniture=(()=>{
 const plates={speed:[1.34,1.16,2.78],stop:[.76,.82,2.47],km:[.55,.66,.68]};
 function paint(g,w,h,kind,value,back=false){
   g.save();g.scale(w/256,h/256);
   g.textAlign='center';g.textBaseline='middle';
   const label=(str,y,size,width)=>{g.font='900 '+size+'px Arial, sans-serif';g.fillText(str,128,y,width)};
   if(kind==='speed'){
     g.beginPath();g.moveTo(128,5);g.lineTo(251,249);g.lineTo(5,249);g.closePath();
     g.lineJoin='round';g.lineWidth=7;g.strokeStyle='#24241b';
     g.fillStyle=back?'#838581':'#ffcf13';g.fill();g.stroke();
     if(!back){g.fillStyle='#151613';label(value,178,102,135)}
   }else if(kind==='stop'){
     g.fillStyle=back?'#818785':'#123d6c';g.fillRect(0,0,256,256);
     if(!back){
       g.lineWidth=7;g.strokeStyle='#fff7e1';g.strokeRect(8,8,240,240);
       g.fillStyle='#fff9e8';label(value,99,147,195);label('CAR',202,59,186)
     }
   }else{
     g.fillStyle='#ebe9da';g.fillRect(0,0,256,256);
     g.fillStyle='#f2b825';g.fillRect(0,0,256,82);
     g.fillStyle='#242625';label('KM',45,63,145);label(value,167,131,232)
   }
   g.restore()
 }
 // Use the six-foot between tracks on the platform side of the route,
 // keeping both sides of the board clear of stock, masts and passengers.
 function visit(local,lo,hi,emit){
   const R=window.Route,A=window.Alignment,L=window.LocalLine;
   if(!R||!A||!L)return;
   const stops=local?L.stops:R.stops,boards=(local?L:window.Journey)?.boards||[];
   const first=stops[0].s,last=stops[stops.length-1].s;
   const east=local?.42:0;
   const right=s=>local?L.road(s)+3.03:A.markerX(s);
   for(let i=0;i<boards.length;i++){
     const {s,limit}=boards[i];
     // The departure limit is repeated just in front of the stationary cab.
     const at=s===first?s+18:s;
     if(at>=hi)break;
     if(at<lo||s<first||s>=last||i&&boards[i-1].limit===limit)continue;
     emit('speed',right(at),east,at,Math.round(limit*3.6))
   }
   for(const st of stops){
     if(st.s>=hi)break;
     if(st.s>=lo&&st.s>first&&!boards.some(b=>Math.abs(b.s-st.s)<6))
       emit('stop',right(st.s),east,st.s,local?12:16)
   }
   // Keep auxiliary cabinets away from busy platform edges, bridge decks,
   // crossover equipment, and the bespoke Kelve passing loop.
   const open=s=>{
     const p=R.station(s);
     return !((p&&s>=p.s-452&&s<=p.s+76)||s>=-340&&s<1470||R.bridge(s)||R.bridge(s-23)||R.bridge(s+23))
   };
   const end=Math.min(hi,last);
   for(let n=Math.floor((Math.max(lo,first)-first)/200);first+n*200<end;n++){
     const s=first+n*200;
     if(s>=lo&&open(s)&&!boards.some(b=>Math.abs(b.s-s)<6)){
       if(n%5===0)emit('km',right(s),east,s,n/5);
       else emit('post',right(s),east,s,n%5)
     }
     // Offset from the 40 m overhead structures. Parallel cable runs and
     // joint boxes sit entirely outside the running surface.
     const at=s+57+((n*37)%5)*26;
     if(at>=lo&&at<end&&open(at)){
       // The slow pair closes up alongside the fast lines between stops.
       // Centre the cabinet in the actual interval, including approaches.
       const x=A.outer(at)==='local'?A.slowUp(at)*.5:9.77;
       emit('relay',x,east,at,n%3);
     }
     for(const j of [31,133]){
       const q=s+j;
       if(q>=lo&&q<end&&open(q)&&(!local?Math.abs(A.x(q))<.01:true))
         emit('joint',local?L.road(q):0,east,q,0)
     }
   }
 }
 return {plates,paint,visit};
})();
/* A streamed railway in metres. Only the blocks around the camera are drawn. */
window.createWorld = function(canvas,lite,compact=null){
const T=THREE, rdr=new T.WebGLRenderer({canvas, antialias:!lite, powerPreference:lite?'low-power':'high-performance',alpha:false});

let journey=false,localJourney=false,sixLine=true;
const canonical=s=>compact?compact.unmap(s):s;
const map=s=>compact?compact.map(s):s;
const route=compact?{...compact.route,station:s=>compact.compact.find(st=>s>=st.from&&s<=st.to)||null}:window.Route;
const localLine=compact?.local||window.LocalLine;
const loopX=s=>window.loopX(canonical(s));
// All distances are metres on the same chainage as the timetable.
// Keep the centre through line in place when the player takes a loop.
const alignment=compact?.align||window.Alignment;
const lead=s=>journey&&alignment?alignment.x(s):0;
const suburban=s=>journey&&alignment.suburban(s);
// The fifth road is east of the fast lines in the Mumbai section. The
// earlier western loops are retained beyond the end of the slow pair.
const fifth=s=>journey&&alignment?alignment.loop(s):0;
const west=s=>suburban(s)?alignment.slowDown(s):fifth(s);
const east=s=>suburban(s)?alignment.east(s):up(s);
const lineSix=s=>alignment.upRoad(s);
lineSix.base=s=>up(s);
const downLink=s=>alignment.x(s),upLink=s=>alignment.upExpress(s);
downLink.on=s=>alignment.link(s);
upLink.on=s=>alignment.upLink(s);
downLink.base=s=>Math.abs(downLink(s)-fifth(s))<Math.abs(downLink(s))?fifth(s):0;
upLink.base=s=>{
 const start=alignment.sixLine?lineSix(s):fifth(s);
 return Math.abs(upLink(s)-start)<Math.abs(upLink(s)-up(s))?start:up(s)
};
const outskirts=s=>journey&&alignment?alignment.outer(s):journey&&!route.dfc(s)?'local':'freight';
const separation=s=>journey&&alignment?.outerShift?alignment.outerShift(s):0;
const profile=s=>journey&&alignment?alignment.profile(s):null;
const art=window.scenery||{},up=s=>window.upX?window.upX(canonical(s)):12.4,level=.42;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.15,2200),sun=new T.DirectionalLight(0xffdfa4,2.35);
scene.background=new T.Color(0xffecd3);scene.fog=new T.FogExp2(0xe8e2cb,lite?.00282:.00198);
const hemisphere=new T.HemisphereLight(0xe1f1ff,0xcab9ab,1.59);
scene.add(hemisphere,sun,sun.target);
if(!lite){
 rdr.shadowMap.enabled=true;rdr.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;
 Object.assign(sun.shadow.camera,{near:5,far:240,left:-65,right:65,top:65,bottom:-65});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00024;sun.shadow.normalBias=.035;
}
let seed=10001;function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)],clamp=(n,a,b)=>Math.min(b,Math.max(n,a));
// Gentle easements use a tangent frame centred on the current camera.
 // Move the whole scene together after model/instance transforms. Doing this
 // in view space avoids projecting the 185 km absolute offset as a float.
 const bend={value:0};
 function curveShader(shader){
   if(!shader.vertexShader.includes('#include <project_vertex>'))return;
   shader.uniforms.railBend=bend;
   shader.vertexShader='uniform float railBend;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     float railZ = dot(mvPosition.xyz, viewMatrix[2].xyz);
     float railD = railZ * railZ;
     mvPosition.xyz += viewMatrix[0].xyz * (railBend * railD / (1.0 + railD / 92000.0));
     gl_Position = projectionMatrix * mvPosition;
   `);
 }
 function bendMeshes(group){
   group.traverse(obj=>{
     if(obj.isMesh&&obj.material)obj.material.onBeforeCompile=curveShader
   })
 }
 function easement(s){
   if(!journey||Math.abs(canonical(s))<2200||route.bridge(s))return 0;
   const measured=alignment?.bend(s);
   if(Number.isFinite(measured))return measured;
   const st=route.station(s);
   let weight=clamp((Math.abs(s)-2200)/600,0,1);
   if(st)weight*=clamp((Math.abs(st.s-s)-465)/235,0,1);
   if(weight===0)return 0;
   for(const d of [60,100,140,180,220,260]){
     if(route.bridge(s+d)||route.bridge(s-d)){weight*=clamp((d-60)/220,0,1);break}
   }
   return weight*(.000215*Math.sin(s*.00163)+.000069*Math.sin(s*.00547))
 }
const V=T.Vector3;const memo=new Map(),guestStock=new Map();
function supplied(source){
  if(!source||!source.width||!source.height)return null;
  const tex=new T.Texture(source);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.anisotropy=lite?2:8;return tex
}
function texture(w,h,painter){
 const c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');painter(g,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=lite?2:8;return t
}
function grain(base,range,n){
 return texture(512,512,(g,w,h)=>{
 g.fillStyle=base;g.fillRect(0,0,w,h);
 for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,a=rand(.6,3.4);g.fillStyle=pick(range);g.fillRect(x,y,a,rand(1,3));if(i%2===0){g.fillStyle='#fff1';g.fillRect(x,y,a,.75)}}
 })
}
const land=grain('#818047',['#94924f','#72783a','#a5a755','#b9985c','#797c36'],58000),
ballast=supplied(art.ground)||grain('#766e67',['#504c49','#615a55','#a79685','#918b83','#554f4e','#afa196','#4c4d4e'],93000);
for(const tx of [land,ballast]){tx.wrapS=tx.wrapT=T.RepeatWrapping}
land.repeat.set(27,13);ballast.repeat.set(1.6,58);
// Local formation: use the existing bundled ballast source, independently
// tiled at a smaller scale so the six-foot no longer looks like bare paint.
const formationTex=ballast.clone();
formationTex.repeat.set(12,16);formationTex.needsUpdate=true;
const formationMat=new T.MeshLambertMaterial({map:formationTex});

const skysource=supplied(art.sky),skytex=skysource||texture(4096,1024,(g,w,h)=>{
 let gr=g.createLinearGradient(0,0,0,h);
 for(let [p,c] of [[0,'#4b98bf'],[.49,'#94c4d7'],[.8,'#e8ddd0'],[.91,'#f7ddac'],[1,'#ecd4ae']])gr.addColorStop(p,c);
 g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<115;i++){let x=rand(0,w),y=rand(220,795);for(let k=0;k<23;k++){
 let xx=x+rand(-140,140),yy=y+rand(-25,25);let size=rand(30,130);g.save();g.translate(xx,yy);g.scale(1,rand(.07,.43));let a=g.createRadialGradient(0,0,0,0,0,size);a.addColorStop(0,'#fff8e627');a.addColorStop(1,'#fff8e600');g.fillStyle=a;g.fillRect(-size,-size,2*size,2*size);g.restore()}}
 for(let j=0;j<3;j++){g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4){
 let ph=x*2*Math.PI/w;let y=820+j*36+Math.sin(ph*13+j*3)*35+Math.sin(ph*31+3*j)*14+Math.sin(ph*7)*33+Math.sin(x*.067)*6+rand(-2,3);g.lineTo(x,y)}
 g.lineTo(w,h);g.closePath();g.fillStyle=['#b7b8a9','#a4aea0','#839681'][j];g.fill()}
});
if(skysource){skytex.wrapS=T.MirroredRepeatWrapping;skytex.repeat.x=-2;skytex.offset.x=1.801;}
const dome=new T.Mesh(new T.CylinderGeometry(980,980,1510,100,1,true),new T.MeshBasicMaterial({map:skytex,side:T.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-9;scene.add(dome);
const sunSprite=new T.Sprite(new T.SpriteMaterial({map:texture(256,256,g=>{
 let grad=g.createRadialGradient(128,128,0,128,128,128);for(let [p,c]of[[0,'#ffffed'],[.065,'#fffde8'],[.08,'#fff4c394'],[.27,'#ffdd8260'],[1,'#ffc26600']])grad.addColorStop(p,c);g.fillStyle=grad;g.fillRect(0,0,256,256)
}),transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}));sunSprite.scale.setScalar(370);scene.add(sunSprite);
let playerLocal=null;const vb=createTrain('vb',16,lite),gj=createTrain('gj',19,lite);scene.add(vb.group,gj.group);
// Each driving cab owns its lenses. Guest trains keep their shared materials.
function headlights(train,express,local=false){
  const nose=train.group.children[0],lamps=nose.children.filter(m=>m.isSprite);
  const mat=new T.MeshBasicMaterial({toneMapped:false});
  const plated=window.CabSkin?.available(local?'local':express?'cab':'wap');
  const glass=new T.CircleGeometry(plated?(local?.052:express?.057:.106):express?.121:.116,16).rotateY(Math.PI);
  for(const lamp of lamps){
    lamp.material=lamp.material.clone();
    lamp.userData.lampOffset=lamp.position.x;
    const lens=new T.Mesh(glass,mat);
    lens.position.copy(lamp.position);lens.position.z=plated?lamp.position.z+.014:express?.089:.404;
    if(plated){
      mat.transparent=true;mat.depthWrite=false;
      if(local)lens.rotation.x=-.347;
      else if(express){lens.rotation.x=-.695;lens.rotation.y=lamp.position.x>0?-.48:.48}
    }
    nose.add(lens)
  }
  return (level,eye)=>{
    const dx=eye[0]-nose.position.x,dz=eye[2]-nose.position.z;
    const facing=clamp(-(dz*Math.cos(nose.rotation.y)+dx*Math.sin(nose.rotation.y))/Math.max(1,Math.hypot(dx,dz)),0,1);
    if(plated)mat.opacity=level===0?0:level===1?.44:.94;
    mat.color.setHex([0x283339,0xffe5ac,0xfffffa][level]);
    for(const lamp of lamps){
      lamp.position.x=lamp.userData.lampOffset+bend.value*dz*dz/(1+dz*dz/92000);
      lamp.visible=!!level&&facing>0;
      lamp.material.opacity=(level===2?.98:.43)*facing;
      lamp.scale.setScalar((level===2?2.94:1.2)*(express?1:.82)*(plated?.62:1))
    }
  }
}
let localLamps;
const vbLamps=headlights(vb,true),gjLamps=headlights(gj,false);
// Keep the spotlight in the scene when the cab mesh is hidden for driving.
// Its cone lights actual rails, sleepers, ballast and objects in the way.
const beam=new T.SpotLight(0xffebbd,0,46,.15,.76,1);
scene.add(beam,beam.target);
function lightTrack(S,active,light,eye){
  const n=light===0||light===2?light:1,gujarat=active==='gj';
  if(S.local&&playerLocal){if(!localLamps)localLamps=headlights(playerLocal,false,true);localLamps(n,eye)}
  vbLamps(gujarat?1:n,eye);gjLamps(gujarat?n:1,eye);
  const s=gujarat?S.gj.s:S.vb.s,reach=n===2?31:16;
  const road=S.local?localLine.road:gujarat?loopX:lead,rise=S.local?level:0;
  beam.position.set(road(s),(gujarat?2.071:1.55)+rise,-s-.2);
  beam.target.position.set(road(s+reach),-.15+rise,-s-reach);
  beam.intensity=[0,180,790][n];beam.angle=n===2?.12:.15;beam.distance=n===2?110:46
}
function treeTex(palm){
 return texture(512,512,(g,w,h)=>{
 function stroke(x,y,X,Y,s,c){g.strokeStyle=c;g.lineWidth=s;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 let x=248,y=515;
 for(let i=0;i<42;i++){
 let X=x+Math.sin(i/11)*1.1,Y=y-(palm?9.6:6.25);
 stroke(x,y,X,Y,(palm?14:26)-i*.16,pick(['#524030','#594b3b','#685b42']));stroke(x+4,y,X+4,Y,3,'#997856');x=X;y=Y}
 if(palm){
 for(let i=0;i<24;i++){
 let dir=i%2?1:-1,len=rand(65,245),rise=rand(-160,65),bend=rand(70,160),col=pick(['#314628','#263624','#425126','#6b7428','#808734','#50662d']);
 let xx=x,yy=y;
 for(let j=1;j<=77;j++){
 let t=j/77,X=x+len*t*dir,Y=y+rise*t+bend*t*t;
 stroke(xx,yy,X,Y,4-2*t,'#54632f');
 for(let side of [-1,1]){
 let d=(1-t*.8)*rand(33,57);stroke(X,Y,X+dir*d*(.3+side*.36),Y+d*(.5+side*.55)+rand(-10,7),rand(1,3.2),col)
 }xx=X;yy=Y
 }}
 }else{
 for(let j=0;j<48;j++){let X=rand(76,425),Y=rand(106,270);stroke(x,y+75,X,Y,rand(3,9),'#534d31')}
 for(let i=0;i<46;i++){
 let k=i/46,X=rand(58,454)*(1-k*.45)+k*115,Y=315-k*240+rand(-25,20);
 let c=pick(['#1e341d','#334b23','#435620','#4d6329','#49612f']);
 for(let j=0;j<340;j++){
 let r=Math.sqrt(rnd())*rand(37,69),a=rnd()*6.283,xx=X+Math.cos(a)*r,yy=Y+Math.sin(a)*r*.8;
 g.fillStyle=yy<Y-11&&rnd()>.4?pick(['#889443','#6f7b37','#a6a34b']):c;
 g.beginPath();g.ellipse(xx,yy,rand(3,13),rand(2,8),a,0,6.29);g.fill()
 }}
 }})
}
const trees=[false,false,true,true].map((p,i)=>new T.MeshBasicMaterial({map:supplied(art.trees?.[i])||treeTex(p),alphaTest:.415,side:T.DoubleSide}));
const tussock=new T.MeshLambertMaterial({map:texture(192,96,g=>{
 for(let i=0;i<205;i++){
  const x=rnd()*192,y=rand(8,83),bend=rand(-25,25);
  g.strokeStyle=pick(['#62693a','#777432','#a3904e','#798737','#42532e','#a19754']);g.lineWidth=rand(1,4);
  g.beginPath();g.moveTo(x,96);g.quadraticCurveTo(x+bend*.27,66,x+bend,y);g.stroke();
  if(i%6===0){g.fillStyle='#d2b672';g.fillRect(x+bend,y,2,7)}
 }
}),side:T.DoubleSide,alphaTest:.37});
const badge=new T.MeshBasicMaterial({map:texture(384,384,(g,w,h)=>{
 g.fillStyle='#fcf6de';g.beginPath();g.arc(192,192,177,0,Math.PI*2);g.fill();g.lineWidth=39;g.strokeStyle='#c4231d';g.beginPath();g.arc(192,192,148,0,Math.PI*2);g.stroke();
 g.fillStyle='#194389';g.fillRect(0,148,384,88);g.fillStyle='#fff';g.textAlign='center';g.font='bold 51px Arial,sans-serif';g.fillText('KELVE ROAD',192,211,360)
}),side:T.DoubleSide,alphaTest:.4});
const stationName=new T.MeshBasicMaterial({map:texture(768,256,(g,w,h)=>{
 g.fillStyle='#ffc525';g.fillRect(0,0,w,h);g.strokeStyle='#282215';g.lineWidth=12;g.strokeRect(6,6,w-12,h-12);
 g.fillStyle='#171815';g.textAlign='center';g.font='bold 85px sans-serif';g.fillText('केळवे रोड',384,104);g.font='bold 108px Arial,sans-serif';g.fillText('KELVE ROAD',384,222,718)
}),side:T.DoubleSide});
// The top face of each regular sleeper has two rail pads, spring clips
// and rust stains. Reuse a single small texture across all the instances.
const sleeperTop=texture(512,64,(g,w,h)=>{
 const shade=g.createLinearGradient(0,0,0,h);
 for(const [t,c] of [[0,'#766f69'],[.1,'#d6d2ce'],[.16,'#fffffa'],[.81,'#ebe8e1'],[1,'#88817c']])shade.addColorStop(t,c);
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 for(let i=0;i<1900;i++){
   g.fillStyle=i%2?'#74635729':'#fff6';
   g.fillRect(i*71.7%w,i*i*3.17%h,1+i%4,1)
 }
 for(const sign of [-1,1]){
   const x=w*(.5+sign*.838/2.78);
   const stain=g.createLinearGradient(x-66,0,x+66,0);
   stain.addColorStop(0,'#77401d00');stain.addColorStop(.5,'#7c4823d8');stain.addColorStop(1,'#77401d00');
   g.fillStyle=stain;g.fillRect(x-66,0,132,h);
   g.fillStyle='#453b36';g.fillRect(x-36,5,72,54);
   g.fillStyle='#a18366';g.fillRect(x-34,6,68,49);
   g.fillStyle='#433c38';g.fillRect(x-20,8,40,46);
   for(const d of [-1,1]){
     const cx=x+d*25;
     g.fillStyle='#594139';g.fillRect(cx-10,10,20,44);
     for(const [dy,color,line] of [[3,'#30251f',6],[0,'#c6996f',5],[-2,'#f7d4a1',1.5]]){
       g.strokeStyle=color;g.lineWidth=line;g.beginPath();
       g.moveTo(cx-9*d,14+dy);g.lineTo(cx+4*d,14+dy);
       g.bezierCurveTo(cx+19*d,15+dy,cx+17*d,32+dy,cx,32+dy);
       g.lineTo(cx-9*d,32+dy);g.lineTo(cx-9*d,46+dy);g.lineTo(cx+5*d,46+dy);g.stroke()
     }
   }
 }
});
const floorMat=new T.MeshLambertMaterial({map:land}),rockMat=new T.MeshLambertMaterial({map:ballast,vertexColors:true}),
 lit=new T.MeshLambertMaterial(), ties=new T.MeshLambertMaterial(),sleepers=new T.MeshLambertMaterial({map:sleeperTop}),rigging=new T.MeshLambertMaterial(),
 metal=new T.MeshPhongMaterial({specular:0x939495,shininess:56}),
 plane=new T.PlaneGeometry(1,1),cube=new T.BoxGeometry(),dummy=new T.Object3D();
let sets;
function block(mat,geo,x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
 let pool=sets.get(mat);if(!pool){pool={geo,m:[],c:[]};sets.set(mat,pool)}
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();pool.m.push(dummy.matrix.clone());pool.c.push(new T.Color(c))
}
const box=(x,y,s,w,h,d,c,rot=0,mat=lit,rz=0)=>block(mat,cube,x,y,-s,w,h,d,c,rot,rz);
function bar(x1,y1,s1,x2,y2,s2,width,c,m=lit){
 let start=new V(x1,y1,-s1),end=new V(x2,y2,-s2),dir=end.clone().sub(start),len=dir.length(),mid=start.lerp(end,.5);
 dummy.position.copy(mid);dummy.quaternion.setFromUnitVectors(new V(0,0,1),dir.normalize());dummy.scale.set(width,width,len+.01);dummy.updateMatrix();
 if(!sets.has(m))sets.set(m,{geo:cube,m:[],c:[]});let pool=sets.get(m);pool.m.push(dummy.matrix.clone());pool.c.push(new T.Color(c))
}
// Each cutout is one instanced batch. Rotate around Y only so feet stay on
// the paving even when looking down from the elevated camera.
let passengerShade=null;
const heights=[1.73,1.59,1.78,1.63,1.75,1.72,1.62,1.69,1.8,1.59,1.69,1.62,1.77,1.65];
const passengers=[],crowd=Array.isArray(window.platformPeople)?window.platformPeople:[],
      portraits=Array.isArray(art.people)?art.people:[];
if(crowd.length&&portraits.length){
  const peoplePlane=new T.PlaneGeometry(1,1);
  const shadowTex=texture(64,64,g=>{
    const fade=g.createRadialGradient(32,32,0,32,32,32);
    fade.addColorStop(0,'#19120be0');fade.addColorStop(.49,'#1d110d70');fade.addColorStop(1,'#19100c00');
    g.fillStyle=fade;g.fillRect(0,0,64,64)
  });
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
     new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),crowd.length+8400);
  shade.count=0;
  portraits.forEach((picture,index)=>{
    const map=supplied(picture);
    if(!map)return;
    const people=crowd.filter(p=>p&&p.index===index&&Number.isFinite(p.x)&&Number.isFinite(p.s)&&p.h>0&&Number.isFinite(p.h));
    if(!people.length&&index<6){map.dispose();return}
    const mesh=new T.InstancedMesh(peoplePlane,new T.MeshBasicMaterial({map,alphaTest:.34,side:T.DoubleSide}),people.length+1400);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    passengers.push({mesh,people,index,ratio:picture.width/picture.height});
    scene.add(mesh);
  });
  shade.frustumCulled=false;scene.add(shade);passengerShade=shade
}
// Three geometry batches serve the whole moving crowd, including clothing,
// faces and bags. Pose in each passenger's local space (forward is +Z).
let walkingBatches;
const shirts=[0x347d83,0xc74a70,0xe1c9a3,0x8498b8,0xe18026,0x567397],
      trousers=[0x273346,0x6e284a,0x49413c,0x233442,0x902f38,0x434a52],
      scarves=[0xe6d4a3,0xe9ae49,0x7a6042,0x8ea799,0x9b2142,0x1e3442],
      complexions=[0x905a3f,0xaf704e,0xb47e5c,0x835240,0xab6646,0x935840];
function walkingStock(){
 const material=new T.MeshLambertMaterial();
 material.onBeforeCompile=curveShader;
 function batch(geo,capacity){
   const mesh=new T.InstancedMesh(geo,material,capacity);
   mesh.count=0;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   scene.add(mesh);return mesh
 }
 // Shoulders are wider than the waist, with a shallow, rounded neckline.
 const form=[[0,-.50],[.46,-.49],[.47,-.39],[.42,-.14],[.50,.31],[.47,.41],[.23,.495],[0,.50]];
 return [batch(new T.SphereGeometry(.5,9,6),42*26),
         batch(new T.CapsuleGeometry(.5,2.5,3,8).scale(1,1/3.5,1),42*22),
         batch(new T.LatheGeometry(form.map(([x,y])=>new T.Vector2(x,y)),12),42*4)]
}
const walkColor=new T.Color(),walkRoot=new T.Object3D();
function animateWalkers(actors,eye){
 if(!walkingBatches&&!actors.length)return;
 const [oval,limb,body]=walkingBatches??=walkingStock();
 for(const mesh of walkingBatches)mesh.count=0;
 function part(mesh,color,x,y,z,w,h,d,tilt=0,roll=0){
   dummy.position.set(x,y,z);dummy.rotation.set(tilt,0,roll);
   dummy.scale.set(w,h,d);dummy.updateMatrix();
   dummy.matrix.premultiply(walkRoot.matrix);
   const n=mesh.count++;
   mesh.setMatrixAt(n,dummy.matrix);mesh.setColorAt(n,walkColor.setHex(color))
 }
 function bone(color,x,ay,az,by,bz,d){
   const dy=ay-by,dz=az-bz;
   part(limb,color,x,(ay+by)*.5,(az+bz)*.5,d,Math.hypot(dy,dz)+d*.69,d,Math.atan2(dz,dy))
 }
 for(const a of actors){
   const dist=Math.hypot(eye[0]-a.x,eye[2]+a.s);
   if(dist>(lite?75:126))continue;
   const near=dist<(lite?19:34),mid=dist<(lite?39:66),idx=a.index%6;
   const shirt=shirts[idx],pants=trousers[idx],skin=complexions[idx],hair=idx===2?0x39332e:0x211c1b;
   const kurta=idx===1||idx===4,bag=idx===0||idx===3||idx===5;
   const gait=a.gait||0,step=Math.sin(gait),swing=a.waiting?0:Math.cos(gait);
   const hip=.884+.014*step*step,shoulder=hip+.496;
   // Leaving the door, turn down the platform as the walk changes direction.
   const heading=a.heading??(a.direction>0?-Math.PI/2:Math.PI/2);
   walkRoot.position.set(a.x,.895+a.base,-a.s);
   walkRoot.rotation.set(0,heading+.038*step,0);
   walkRoot.scale.setScalar(a.h/1.72);walkRoot.updateMatrix();
   part(oval,pants,0,hip,0,.343,.21,.258);
   part(body,shirt,0,hip+.282,.011,.398,.551,.259,.055,-.022*step);
   if(kurta){
     part(body,shirt,0,hip-.094,0,.412,.319,.306);
     part(limb,scarves[idx],-.103,hip+.286,.129,.078,.548,.044,0,-.08);
     if(mid)part(oval,scarves[idx],-.067,shoulder+.029,.047,.276,.091,.236);
   }else if(mid){
     part(oval,pants,0,hip+.021,0,.359,.074,.266);
     if(near)part(limb,0xd3d3c6,0,hip+.283,.139,.014,.435,.009,.045)
   }
   part(oval,skin,0,hip+.568,.037,.135,.177,.134);
   part(oval,skin,0,hip+.697,.052,.201,.254,.212,-.052);
   part(oval,hair,0,hip+.775,.029,.222,.143,.232,-.17);
   if(mid){
     part(oval,hair,0,hip+.697,-.019,.206,.199,.14);
     if(kurta)part(oval,hair,0,hip+.643,-.104,.157,.162,.151);
     if(idx===0||idx===5)part(oval,hair,0,hip+.621,.088,.159,.094,.139);
   }
   if(near){
     part(oval,skin,0,hip+.685,.151,.043,.062,.045);
     part(oval,0x6b3a2c,0,hip+.642,.141,.068,.014,.017);
     for(const d of [-1,1]){
       part(oval,skin,d*.098,hip+.689,.025,.039,.065,.048);
       part(oval,0x2b211f,d*.041,hip+.717,.147,.026,.014,.021);
       part(oval,hair,d*.041,hip+.739,.143,.044,.009,.015);
     }
   }
   if(bag&&mid){
     const color=idx===5?0x433634:0x28323e;
     part(body,color,0,hip+.274,-.163,.313,.422,.194);
     part(limb,idx===0?0x4e645e:0x4c4c51,0,hip+.215,-.245,.248,.186,.08);
     for(const d of [-1,1])part(limb,color,d*.134,hip+.377,.114,.041,.343,.044,0,d*.09)
   }
   for(const d of [-1,1]){
     // Two equal leg segments, solved from ankle targets. Only the swing
     // foot lifts, with the opposite hand moving forward to balance it.
     const ankleZ=d*(step*.201+(a.waiting?.026:0));
     const lift=Math.max(0,swing*d),ankle=.086+.099*lift,drop=hip-ankle;
     const reach=Math.hypot(ankleZ,drop);
     const bend=Math.sqrt(Math.max(0,.416**2-(reach*.5)**2))/reach;
     const kneeY=hip-drop*.5+ankleZ*bend,kneeZ=ankleZ*.5+drop*bend;
     const leg=d*.091,arm=d*.209;
     bone(pants,leg,hip,0,kneeY,kneeZ,.154);
     bone(pants,leg,kneeY,kneeZ,ankle,ankleZ,.121);
     part(oval,0x282527,leg,ankle-.033,ankleZ+.063,.132,.109,.249,.15*lift);
     const elbowZ=-d*step*.108-.035,handZ=elbowZ*1.72+.161;
     const elbowY=shoulder-.262+.017*Math.abs(step),handY=elbowY-.224+.038*Math.abs(step);
     bone(shirt,arm,shoulder,.016,elbowY,elbowZ,.121);
     bone(idx===3||kurta?shirt:skin,arm,elbowY,elbowZ,handY,handZ,.089);
     part(oval,skin,arm,handY-.045,handZ+.012,.084,.13,.089);
     if(d===1&&mid&&!bag){
       part(limb,0x3e3128,arm,handY-.132,handZ,.033,.176,.033);
       part(body,kurta?0x724430:0x49372d,arm+.038,handY-.282,handZ,.143,.259,.344,step*.12)
     }
   }
 }
 for(const mesh of walkingBatches){
   mesh.visible=mesh.count>0;
   if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
}
function facePassengers(eye,distance,boarding=[]){
  let shadowCount=0;
  const near=journey?route.station(distance+150):null;
  for(const {mesh,people,index,ratio} of passengers){
    let n=0;
    function at(x,s,h,base=0){
      if(Math.abs(s-distance)>(lite?280:480)||compact&&!compact.support({x,s,h,base}))return;
      dummy.position.set(x,.895+base+h*.5,-s);
      dummy.rotation.set(0,Math.atan2(eye[0]-x,eye[2]+s),0);
      dummy.scale.set(h*ratio,h,1);dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix);
      dummy.position.set(x-.095,.909+base,-s+.05);dummy.rotation.set(0,.52,0);
      dummy.scale.set(.67*h,1,.31*h);dummy.updateMatrix();passengerShade.setMatrixAt(shadowCount++,dummy.matrix)
    }
    if(compact){
      for(const st of compact.compact){if(st.to<distance-480||st.from>distance+480)continue;for(const p of compact.people.get(st.code)||[])if(p.index===index)at(p.x,p.s,p.h,p.base)}
    }else for(const p of people)at(p.x,p.s,p.h);
    if(near&&!compact){
      // Place staggered groups behind the yellow line. Unit distances are
      // metres from the platform stop marker, independent of camera angle.
      const count=portraits.length,shift=Math.abs(Math.floor(near.s/100))%count;
      const faces=near.km<=56?alignment.platforms(near.s):null;
      for(let row=0;row<14;row++){
        if(!faces&&!near.stop&&row%3!==0)continue;
        const origin=near.s+22-31*row;
        if(faces){
          // Place the same passengers behind the edge of their actual
          // face, including the eastern platform used by an express.
          const busy=near.stop||['DDR','BA','ADH','BSR','VR'].includes(near.code);
          for(let j=0;j<(busy?10:7);j++){
            if((row*5+j*3+shift)%count!==index)continue;
            const k=j<4?(row+j)%2:(row+j)%faces.length;
            const [edge,dir,width,base]=faces[k],depth=Math.min(width-.64,1.22+.32*((j*7+row)%5));
            at(edge+dir*depth,origin-2.36*j+.42*Math.sin(row*5+j),heights[index],base)
          }
        }else for(let j=0;j<2;j++){
          if((row*3+j*5+shift)%count!==index)continue;
          const platformSide=(j+row)%3===0;
          at(platformSide?9.56+((j+row*3)%4)*.42:west(near.s)-3.38-((j+row*3)%4)*.39,origin-j*1.21,heights[index])
        }
      }
    }
    for(const p of boarding)if(p.index===index&&!p.walking)at(p.x,p.s,p.h,p.base);
    mesh.visible=n>0;mesh.count=n;if(n)mesh.instanceMatrix.needsUpdate=true
  }
  passengerShade.count=shadowCount;passengerShade.instanceMatrix.needsUpdate=true
}
function station(tile,q){
 const from=Math.max(tile-20,q>0?380:576),to=Math.min(tile+20,q>0?904:860);
 if(to<=from)return;
 const s=(from+to)*.5,L=to-from;
 const island=q===1,edge=island?2.11:-7.71,width=island?8.18:6.2,mid=edge+q*width*.5;
 box(mid,.127,s,width,1.39,L,0x9f9282);
 box(mid,.842,s,width+.015,.095,L,0xb8a994);
 box(mid,.883,s,width-.43,.025,L,0xd1b394);
 for(const x of island?[edge,edge+width]:[edge]){
   box(x+(x===edge?q:-q)*.52,.902,s,.17,.01,L,0xffc443);
   for(let i=0;i<L/2;i++)box(x,.75,from+1+i*2,.16,.28,2,i%2?0xf4e3c6:0xb94130);
 }
 for(let i=from+4;i<to;i+=4)box(mid,.897,i,width-.52,.004,.029,0x796d5c);
 for(let i of L>=40?[-12,8]:[-6]){
   const n=s+i;
   box(mid,3.09,n,.13,4.6,.12,0x354752);
   if(s<600||s>=740){
     box(mid,5.44,n,3.21,.091,.14,0x3c4e5b);
     for(let side of [-1,1])box(mid+side*1.39,5.35,n,.82,.11,.39,0xfff3d7)
   }
   const x=mid-q*.45;
   box(x,1.32,n+3,.76,.119,2.89,0x923f2a);
   box(x+q*.33,1.68,n+3,.1,.66,2.9,0x8e3a21);
   for(const t of [-1,1])box(x,1.1,n+3+t*1.07,.74,.36,.16,0x807e77);
   if(!lite){box(mid+q*.87,1.32,n,.63,.87,.66,0x278264);box(mid+q*.87,1.765,n,.67,.12,.69,0x0c533e)}
   if(i<0){
     for(let d of [-1,1])block(badge,plane,mid,3.74,-n+d*.095,1.47,1.47,1,0xffffff,d===1?0:Math.PI);
   }
 }
 if([380,500,580,740,780,860,900].includes(tile)){
   const X=mid-q*.18;
   for(let j of [-1,1])box(X+j*2.23,2.18,s,.118,2.69,.121,0x312d28);
   for(let j of [-1,1])block(stationName,plane,X,3.47,-s+j*.074,4.81,1.66,1,0xffffff,j<0?Math.PI:0);
 }
 if(s>585&&s<740){
   for(let d of [-16,-8,0,8,16]){
     box(mid,3.11,s+d,.18,4.58,.17,0x34505d);
     for(const k of [-1,1])bar(mid,3.84,s+d,mid+k*(width*.5-.23),5.12,s+d,.09,0x5b6c6d);
   }
   box(mid,5.31,s,width+.04,.22,40,0x315e80);
   for(let k of [-1,1]){
     box(mid+width*k*.5,5.23,s,.13,.37,40,0x507c99);
     box(mid+width*k*.5,5.065,s,.14,.09,40,0xeee3c4);
     if(!lite)for(let d=-16;d<20;d+=8)box(mid+k*1.93,5.13,s+d,.16,.062,2.4,0xf9f6eb);
   }
   if(!island){
     box(mid-6.05,2.15,s,6,5,40,0xe3c697);
     box(mid-6.05,4.8,s,6.81,.36,40,0xa95937);
     box(mid-3.05,1.37,s,.15,1.3,40,0x9d4c3e);
     for(let i=-16;i<19;i+=6){
       box(mid-3.02,2.67,s+i,.2,2.29,2.55,0xe5ddbc);
       box(mid-2.91,2.68,s+i,.11,1.97,2.23,0x314f59)
     }
   }
 }
}
// Reusable tower blocks. A single shaded window atlas per facade type
// keeps the dense Mumbai approach inside the same instanced draw budget.
function towerAtlas(glass){
  return new T.MeshLambertMaterial({map:texture(384,768,(g,w,h)=>{
    g.fillStyle=glass?'#8ba4ad':'#e7e0d5';g.fillRect(0,0,w,h);
    for(let j=0;j<16;j++){
      const y=j*48;
      for(let i=0;i<8;i++){
        const x=i*48;
        g.fillStyle=pick(glass?['#668495','#86a1ae','#48667a','#95aeb5']:['#435360','#4c5357','#7a878a','#435462','#556576','#afaca1','#ffdb9e']);
        g.fillRect(x+4,y+5,glass?42:35,glass?41:27);
        g.fillStyle='#ccd1c8';g.fillRect(x+19,y+5,2,27);
        if(!glass&&rnd()>.65){
          g.fillStyle='#cdc9c0';g.fillRect(x+30,y+20,14,10);
          g.fillStyle='#776e66';g.fillRect(x+33,y+21,9,8)
        }
      }
      g.fillStyle=glass?'#c6d6da':'#857f77';g.fillRect(0,y+36,w,4);
      if(!glass){g.fillStyle='#fdf6de';g.fillRect(0,y+32,w,6);g.fillStyle='#b5a698';g.fillRect(0,y+40,w,5)}
    }
  })})
}
const apartments=towerAtlas(false),glassTower=towerAtlas(true);
const homes=(art.homes||[]).map(img=>{
  const map=supplied(img);map.wrapT=T.RepeatWrapping;
  return new T.MeshLambertMaterial({map})
});
const skyline=art.skyline?.width?new T.MeshBasicMaterial({map:supplied(art.skyline),alphaTest:.35,side:T.DoubleSide}):null;
const water=new T.MeshPhongMaterial({map:texture(512,256,(g,w,h)=>{
 g.fillStyle='#61929a';g.fillRect(0,0,w,h);
 for(let j=0;j<4900;j++){g.fillStyle=pick(['#e2e2bd66','#4775798f','#f3deb244','#a8c0ae59']);g.fillRect(rnd()*w,rnd()*h,rand(2,29),rand(.3,1.6))}
}),specular:0x9daea2,shininess:14});
water.map.wrapS=water.map.wrapT=T.RepeatWrapping;water.map.repeat.set(14,1.5);
function tower(x,s,w,L,h,glass,tint){
 const skin=homes[Math.floor(Math.abs(x*31+s))%3];
 if(skin&&!glass){
   // Stack complete floor panels on towers to keep windows in proportion.
   const runs=Math.max(1,Math.round(h/37));
   for(let j=0;j<runs;j++)box(x,h*(j+.5)/runs-.51,s,w,h/runs+.003,L,0xffffff,0,skin);
 }else box(x,h*.5-.51,s,w,h,L,tint,0,glass?glassTower:apartments);
 box(x,h-.43,s,w+.5,.36,L+.5,glass?0x758489:0xbdb5a7);
 box(x,h+.69,s,w*.55,2,L*.47,0xbbafa1);
 if(!lite){
   box(x+2,h+2.23,s+1,2.45,1.53,2.61,0x444e50);
   box(x-2,h+3.53,s-1,.11,5.14,.11,0x353842);
   for(let k of [-1,1])box(x+k*(w*.5-.77),h*.5,s,1.38,h,L+.2,tint)
 }
}
// Build a small fan of auxiliary sidings off the station road. The yard
// hint is kept separate from confirmed passenger platform numbers.
const westRoads=[12.89,18.49,31.38,36.98],yards=new Map();
function prepareYards(){
 yards.clear();
 if(compact)return;
 for(const [iStation,st] of (alignment?.stations||[]).entries()){
  if(st.code==='KLV'||st.km<=56)continue;
  // A platform face is not a running track. Only draw auxiliary roads
  // over and above the active two, four, five or six-track formation.
  const running=2+(st.branch?1:0);
  const n=clamp(st.tracks-running,0,4);
  if(!n)continue;
  // Leave enough track for both ladders where neighbouring suburban
  // stations are only 1.1 km apart. The seam is between platform centres.
  const approach=Math.min(720,(st.s-(alignment.stations[iStation-1]?.s??-Infinity))/2+145);
  const exit=Math.min(436,((alignment.stations[iStation+1]?.s??Infinity)-st.s)/2-165);
  const paths=[];
  for(let i=0;i<n;i++){
    const origin=i?paths[i-1]:west,delta=westRoads[i]-(i?westRoads[i-1]:0);
    const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
    const path=s=>{
      const v=s-st.s;
      return origin(s)-delta*(st.code==='MMCT'?1:ease((v+approach-i*53)/(approach-456-i*53)))*ease((exit-i*48-v)/(exit-83-i*48))
    };
    path.base=origin;
    paths.push(path)
  }
  yards.set(st.code,{paths,width:westRoads[n-1]+(n%2===0?2.4:0)})
 }
}
function yardAt(s){
  if(compact)return compact.extraRoads(s).length?alignment.yardAt(s):null;
  if(suburban(s))return alignment.yardAt(s);
  const stop=profile(s+155);
  if(!stop||s<stop.s-760&&stop.code!=='MMCT'||s>stop.s+480)return null;
  return yards.get(stop.code)
}
function westSpace(s){return suburban(s)?0:yardAt(s)?.width||0}
function yardEdge(s){
 const last=yardAt(s)?.paths.at(-1);
 return last?Math.max(east(s),last(s)):east(s)
}
function platformPanel(group,stop){
 const key=stop.code+'-facade';
 if(!group.userData.signs.has(key)){
  const p=profile(stop.s);
  const mat=new T.MeshBasicMaterial({map:texture(768,192,(g,w,h)=>{
    g.fillStyle='#0c3055';g.fillRect(0,0,w,h);g.strokeStyle='#d0e0e8';g.lineWidth=6;g.strokeRect(4,4,w-8,h-8);
    g.fillStyle='#f2fafc';g.textAlign='center';g.font='bold 75px Arial, sans-serif';
    const margin=p?.platform?145:0;g.fillText(stop.name.toUpperCase(),(w-margin)*.5,125,w-margin-44);
    if(margin){g.fillStyle='#15528a';g.fillRect(w-150,8,142,h-16);g.fillStyle='#fdfbf2';
      g.font='bold 31px Arial';g.fillText('PF',w-79,55);
      g.font='bold 107px Arial';g.fillText(p.platform,w-79,154,117)}
  })});
  group.userData.signs.set(key,mat)
 }
 return group.userData.signs.get(key)
}
function yardPlatforms(group,stop,from,to,left,accent){
 const yard=yardAt(stop.s);if(!yard)return;
 const mid=(from+to)/2,L=to-from;
 // Every second additional road borders an island. These decks remain
 // clear of switch blades, ladders, through tracks and stairwells.
 for(let i=2;i<=yard.paths.length;i+=2){
  const edge=yard.paths[i-1](stop.s)-2.105,axis=edge-4.34;
  box(axis,.156,mid,8.68,1.39,L,0x8e7b67);box(axis,.854,mid,8.7,.08,L,0xb5ac9e);
  for(const d of [-1,1])box(axis+d*3.74,.905,mid,.16,.022,L,0xf8c84c);
  if(mid-stop.s < -20&&mid-stop.s > -351){
   box(axis,5.75,mid,8.66,.24,L,accent);
   for(let at=from+3;at<to;at+=13){
    box(axis,3.19,at,.31,5.05,.22,zinc);
    bar(axis,3.95,at,axis+4,5.63,at,.104,zinc);
    bar(axis,3.95,at,axis-4,5.63,at,.104,zinc);
    if(stop.km<=56&&at===from+3)roundel(group,stop,axis,3.49,at)
   }
  }
  for(const at of footbridges(stop))if(at>=from&&at<to){
    box(axis+.93,5.19,at,.52,9.9,1.64,0x4a5363)
  }
 }
 if(yard.paths.length%2){const edge=yard.paths.at(-1)(stop.s)-2.105;box(edge-2.45,.156,mid,4.9,1.39,L,0x988574);box(edge-2.45,.854,mid,4.92,.08,L,0xc7bdab);box(edge-.56,.905,mid,.15,.023,L,0xffcb36);if(mid-stop.s < -20&&mid-stop.s > -351)box(edge-2.45,5.7,mid,4.9,.2,L,accent)}
 box(left+.55,.904,mid,.28,.03,L,0xe7c169)
}

function district(s,area){
 const city=area==='metro',sub=area==='suburb',town=area==='town';
 if(area==='creek'&&route.km(s)>37&&route.km(s)<44){for(const side of [-1,1]){let x=side*(76+(side>0?20:0));box(x,-.55,s,84,.09,39.7,0x8a9a81);for(let j=0;j<3;j++){box(x+side*j*21,-.43,s,16,.08,30,0x9caeaa);box(x+side*(j*21+8),-.31,s,.8,.35,40,0xa6a08c)}}}
 if(city||sub||town){
   const urban=city||sub;
   for(let q of [-1,1]){
     const edge=q>0?(suburban(s)?17+yardEdge(s):46+separation(s)):17-west(s)+westSpace(s);
     // Narrow service road, perimeter wall, street lamps and parked taxis.
     box(q*edge,-.44,s,7,.22,40,0x62605e);
     if(!lite||city)box(q*edge,-.315,s,.1,.021,16,0xf7deaa);
     const pole=q*(edge-3.52);
     box(pole,2.9,s,.11,6.85,.11,0x586470);
     bar(pole,6.05,s,pole+q*1.52,6.4,s,.093,0x586470);
     box(pole+q*1.63,6.4,s,.67,.17,.32,0xfff3dc);
     const cx=q*(edge+1.94),cs=s+rand(-15,15);
     box(cx,.235,cs,1.87,.74,4.36,pick([0x342f29,0xede0cc,0x566a78,0x752e25]));
     box(cx,.91,cs,1.65,.68,2.58,0x344653);
     box(cx,1.28,cs,1.7,.14,2.64,city?0xe2ac40:0xefeddf);
     for(let k of [-1,1])box(cx,.025,cs+k*1.43,1.94,.58,.59,0x33302b);
     if(urban||rnd()>.23){
       const height=city?rand(32,85):sub?rand(19,51):rand(13,32);
       tower(q*(edge+rand(17,22)),s+rand(-4,4),rand(11,20),rand(18,29),height,rnd()<.2,
         pick([0xccccbc,0xe1d6bf,0xe4c5ae,0xeddfd4,0x9baec0,0xf7f5e8]));
     }
     if(urban)for(let j=0;j<(lite?1:2);j++){
       tower(q*(edge+rand(54,74)+j*45),s+rand(-5,5),rand(18,27),rand(20,28),city?rand(38,125):rand(24,72),rnd()<.36,0xd3d5cc)
     }
   }
 }else if(area==='industrial'){
   const q=Math.round(s/40)%2===0?1:-1,x=q*(q>0?(suburban(s)?40+yardEdge(s):70+separation(s)):40-west(s)+westSpace(s)),h=rand(6,14);
   box(x,h*.5-.53,s,29,h,36,pick([0xbaa595,0xd2cbb3,0xa1afb2]));
   box(x,h-.38,s,30,.42,37,pick([0x678ca2,0x98563c,0xaeb4b2]));
   for(let i=-12;i<=12;i+=8){
     box(x-q*14.59,1.91,s+i,.18,4.72,5.45,0x586775);
     box(x-q*14.59,h-1.27,s+i,.18,1.37,6.94,0x3c555d)
   }
   if(rnd()<.27){
     for(let j=0;j<7;j++)box(x+19*q,1.58+j*4,s+8,2.7-j*.14,4,2.7-j*.14,j%2?0xa44532:0xdfd3c2);
     box(x+19*q,27.66,s+8,2.14,.61,2.14,0x40444b)
   }else for(let j=0;j<3;j++){
     const color=pick([0x963f32,0x2f6172,0x6b834e,0xc09f51]);
     box(x-17*q,1,s+j*10-10,2.48,2.86,8,color)
   }
 }else if(area==='rural'&&Math.abs(s)%120===20){
   // Coarser parcels of sugarcane, dry soil and paddies behind the railway.
   for(let q of [-1,1]){
     const x=q*(q>0?112:76);
     box(x,-.495,s,102,.087,119.7,pick([0x969553,0xaba66e,0xa28b4f,0x7f8f47,0xb5a161]));
     for(let j=-4;j<=4;j++)box(x,-.395,s+j*12,102,.133,.32,0x6d7843)
   }
 }
}
function stationSign(group,stop){
 if(group.userData.signs.has(stop.code))return group.userData.signs.get(stop.code);
 const sign=new T.MeshBasicMaterial({map:texture(lite?512:768,lite?192:288,(g,w,h)=>{
   const k=w/768;g.scale(k,k);
   g.fillStyle='#ffcb31';g.fillRect(0,0,768,288);g.strokeStyle='#292715';g.lineWidth=11;g.strokeRect(6,6,756,276);
   g.fillStyle='#121713';g.textAlign='center';
   const lines=[stop.local,stop.hi].filter((v,i,a)=>v&&a.indexOf(v)===i);
   if(lines.length>1){
     g.font='bold 72px sans-serif';g.fillText(lines[0],384,82,707);g.fillText(lines[1],384,165,707)
   }else{
     g.font='bold 90px sans-serif';g.fillText(lines[0]||stop.code,384,122,715)
   }
   g.font='bold 91px Arial,sans-serif';g.fillText(stop.name.toUpperCase(),384,lines.length>1?259:244,719);
 })});
 group.userData.signs.set(stop.code,sign);return sign
}
// Western Railway suburban roundels face arrivals on both sides of a column.
function roundel(group,stop,x,y,s){
 if(!group.userData.roundel){
   group.userData.roundel=new T.MeshBasicMaterial({alphaTest:.44,map:texture(384,384,g=>{
     g.fillStyle='#fffdf3';g.beginPath();g.arc(192,192,181,0,2*Math.PI);g.fill();
     g.strokeStyle='#bb1525';g.lineWidth=32;g.beginPath();g.arc(192,192,158,0,2*Math.PI);g.stroke();
     g.fillStyle='#183581';g.fillRect(0,151,384,82);
     g.textAlign='center';g.fillStyle='white';g.font='bold 45px Arial,sans-serif';
     g.fillText(stop.name.toUpperCase(),192,208,366);
     g.fillStyle='#182c4c';g.font='bold 43px sans-serif';g.fillText(stop.local,192,133,203);
     g.font='bold 39px sans-serif';g.fillText(stop.hi,192,282,207)
   })})
 }
 for(const d of [-1,1])block(group.userData.roundel,plane,x,y,-s+.108*d,1.63,1.63,1,0xffffff,d===1?0:Math.PI)
}
function footbridges(stop){
 return (window.StationLayouts?.get(stop.code)?.bridges||(stop.stop?[-272,-141,40]:stop.km<=56?[-305,-77]:[-160])).map(d=>stop.s+d)
}
// Split canopy slabs round the stairwells so the steps remain clear overhead.
function stationRoof(stop,from,to,x,y,w,h,color,stair){
 function slab(l,r,a,b){
   if(r>l&&b>a)box((l+r)*.5,y,(a+b)*.5,r-l,h,b-a,0xe9eff8,0,stationMaterials[2])
 }
 const l=x-w*.5,r=x+w*.5;
 for(const at of footbridges(stop)){
   const back=at>stop.s,a=Math.max(from,at-(back?13:2)),b=Math.min(to,at+(back?2:13));
   if(b<=a)continue;
   slab(l,r,from,a);slab(l,stair-1.25,a,b);slab(stair+1.25,r,a,b);
   from=b
 }
 slab(l,r,from,to)
}
const stationMaterials=(art.paving||[]).map((img,i)=>{
 const m=supplied(img);m.wrapS=m.wrapT=T.RepeatWrapping;
 m.repeat.set(1,[8,52,6,9][i]);
 return new T.MeshLambertMaterial({map:m});
});
const finishMats=new Map();
function finishMat(code){
 if(!window.StationFinish)return lit;
 const key=window.StationFinish.palette(code).join('/');
 if(!finishMats.has(key)){
   const tex=supplied(window.StationFinish.tile(code));tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,1.25);
   finishMats.set(key,new T.MeshLambertMaterial({map:tex}));
 }
 return finishMats.get(key);
}
const vendorMat=art.chai?new T.MeshBasicMaterial({map:supplied(art.chai),side:T.DoubleSide}):null;
// The west-to-east order is slow, fast, then the additional express roads.
// Each platform is described from the working edge out, including its own
// track elevation. The paths and platform faces also drive the Canvas view.
function localPlatforms(group,stop,from,to,covered,accent,style){
 const L=to-from,mid=(from+to)/2,faces=alignment.platforms(stop.s),steps=footbridges(stop);
 const arrivals=stop.stop||['terminal','interchange','junction','wide','depot'].includes(style?.kind);
 const westEnd=faces[0][0]-faces[0][2],eastEnd=Math.max(yardEdge(stop.s)+4.1,...faces.map(([e,d,w])=>e+d*w));
 const stairs=[],onTile=s=>s>=from&&s<to;
 const free=at=>steps.every(foot=>{const d=(at-foot)*(foot>stop.s?-1:1);return d< -3||d>18});
 for(const [edge,dir,width,base,number] of faces){
   const x=edge+dir*width/2,top=.895+base,pole=edge+dir*Math.min(width*.69,3.98);
   const stair=x+dir*Math.max(0,width/2-1.96);
   stairs.push([stair,base]);
   box(x,.156+base/2,mid,width,1.39+base,L,0xddcfbf,0,stationMaterials[3]);
   box(x,.855+base,mid,width+.005,.08,L,0xffffff,0,stationMaterials[0]);
   if(localJourney){
     // A recessed weathered plinth at the platform face and transverse
     // expansion seams in the paving; drawn in the existing instance pools.
     box(edge+dir*.012,base-.04,mid,.072,.28,L,0x615c50,0,ties);
     for(let at=from+4;at<to;at+=8)
       box(x+dir*.42,top+.002,at,Math.max(.4,width-1.25),.012,.026,0x918679,0,ties);
   }
   box(edge+dir*.88,.903+base,mid,.45,.014,L,0xffffff,0,stationMaterials[1]);
   box(edge+dir*.56,.904+base,mid,.155,.024,L,0xffc431);
   for(let n=from;n<to;n+=2){
     const step=Math.min(2,to-n);
     box(edge+dir*.093,.756+base,n+step*.5,.222,.298,step,Math.floor((n-stop.s)*.5)%2?0xb84230:0xf2e7d7)
   }
   if(covered){
     stationRoof(stop,from,to,x,5.81+base,width,.2,accent,stair);
     const assets=window.BlenderRailAssets, truss=assets?.prototype(assets.name('truss',stop.code));
     if(truss)for(let at=from+5;at<to;at+=10)if(free(at))
       block(truss.mat,truss.geo,x,4.87+base,-at,width-.22,1.05,1,0xffffff);
     box(edge+dir*.095,5.66+base,mid,.19,.27,L,0xeee2ca);
     box(edge+dir*.12,5.53+base,mid,.13,.093,L,accent);
     box(edge+dir*1.14,5.56+base,mid,.12,.1,L,0xfbf4d7)
   }
   for(let at=from+5;at<to;at+=20){
     if(!free(at))continue;
     box(pole,3.34+base,at,.17,4.93,.17,zinc);
     if(at===from+5)roundel(group,stop,pole,3.51+base,at);
     if(covered){
       bar(pole,4.43+base,at,edge+dir*.14,5.67+base,at,.089,zinc);
       if(width>=5.8)bar(pole,4.43+base,at,edge+dir*(width-.23),5.67+base,at,.089,zinc)
     }else box(pole,5.71+base,at,2.3,.124,.21,0xffedd2);
     if(at===from+5&&at+6<to&&free(at+5)){
       box(pole,top+.44,at+5,.74,.14,3.08,0x9f5441);
       box(pole+.28*dir,top+.71,at+5,.12,.52,3.08,0x8f4338);
       for(const k of [-1,1])box(pole,top+.19,at+5+k*1.18,.61,.42,.146,0x55504d)
     }
   }
   // Trilingual station names face the driver at the start and end.
   for(const rel of [-408,-187,13]){
     const at=stop.s+rel;
     if(!onTile(at)||!free(at))continue;
     const half=Math.min(width*.42,2.45);
     for(const side of [-1,1]){
       box(x+side*(half-.13),top+1.28,at,.112,2.74,.14,0x393734);
       block(stationSign(group,stop),plane,x,top+2.38,-at+side*.091,half*2,half*.75,1,0xffffff,side===1?0:Math.PI)
     }
     box(x,top+2.38,at,2*half+.08,.75*half+.08,.138,0x221f1d)
   }
   if(covered&&arrivals&&number!=null&&Math.abs(Math.floor((mid-stop.s)/40))%2===0){
     const key='platform-'+number;
     if(!group.userData.signs.has(key)){
       group.userData.signs.set(key,new T.MeshBasicMaterial({map:texture(128,128,g=>{
         g.fillStyle='#faf6e9';g.fillRect(0,0,128,128);
         g.fillStyle='#183961';g.fillRect(4,4,120,120);
         g.fillStyle='white';g.font='bold 88px sans-serif';g.textAlign='center';g.fillText(String(number),64,95,103)
       })}))
     }
     const px=edge+dir*1.5;
     box(px,5.42+base,mid,.055,.68,.055,zinc);
     for(const d of [-1,1])block(group.userData.signs.get(key),plane,px,4.72+base,-mid+d*.036,1,1,1,0xffffff,d===1?0:Math.PI)
   }
 }
 // Additional sidings occupy the eastern side. Put an island only where
 // consecutive tracks leave a full platform width plus both clearances.
 const yard=yardAt(stop.s);
 if(yard)for(const path of yard.paths){
   const a=path.base(stop.s),b=path(stop.s),width=b-a-4.27;
   if(width<4||faces.some(([e,d,w])=>Math.max(e,e+d*w)>a&&Math.min(e,e+d*w)<b))continue;
   const x=(a+b)*.5;
   box(x,.156,mid,width,1.39,L,0x857262);
   box(x,.855,mid,width,.08,L,0xffffff,0,stationMaterials[0]);
   for(const side of [-1,1])box(x+side*(width*.5-.55),.904,mid,.16,.02,L,0xffc431);
   if(covered){
     stationRoof(stop,from,to,x,5.8,width,.2,accent,x);
     for(let at=from+5;at<to;at+=20)if(free(at))box(x,3.34,at,.17,4.93,.17,zinc)
   }
   stairs.push([x,0])
 }
 // Shops face the western slow platform. A short pitched-tile frontage
 // identifies Bandra, while the deeper entrance hall belongs to MMCT.
 const mmct=stop.code==='MMCT',heritage=stop.code==='BA';
 if(covered||mmct){
   const h=mmct?9.35:heritage?7.3:5.13;
   box(westEnd-2.23,h*.5+1.2,mid,4.5,h,L,0xffffff,0,finishMat(stop.code));
   box(westEnd+.075,1.39,mid,.18,.65,L,0x786e60);
   box(westEnd+.12,4.79,mid,.22,.12,L,0xada28d);
   if(heritage){
     for(const sign of [-1,1])box(westEnd-2.23+sign*1.32,h+1.88,mid,2.95,.21,L,0xa5492d,0,lit,-sign*.34);
   }else box(westEnd-2.23,h+1.32,mid,4.91,.37,L,accent);
   for(let at=from+2;at<to-1.2;at+=6){
     box(westEnd+.045,2.92,at,.14,3.19,2.02,0x344051);
     box(westEnd+.15,4.85,at,.34,.29,2.48,accent);
     const assets=window.BlenderRailAssets, facade=assets?.prototype(assets.name('facade',stop.code));
     if(facade)block(facade.mat,facade.geo,westEnd+.12,2.92,-at,1,1,1,0xffffff);
     if(h>7)box(westEnd+.16,6.81,at,.26,2.54,2.52,0x465868)
   }
 }
 for(const at of [stop.s-310,stop.s-145,stop.s-25])if(onTile(at)&&free(at)&&arrivals){
   const kiosk=window.MeshyKiosk;
   if(kiosk&&localJourney){
     // Same envelope as the legacy shop: back at the station wall and no platform encroachment.
     block(kiosk.mat,kiosk.geo,westEnd+.71,2.80,-at,5.57,2.94,1.46,0xffffff,Math.PI/2);
   }else{
     box(westEnd+.71,2.82,at,1.46,2.94,5.7,0xe8d8bd);
     box(westEnd+.71,4.42,at,1.8,.2,6.1,accent);
     if(vendorMat)block(vendorMat,plane,westEnd+1.48,2.8,-at,5.57,2.88,1,0xffffff,Math.PI/2)
   }
 }
 // Separate terminal roofs: Churchgate spans four suburban roads;
 // Mumbai Central's tall steel shed spans the intercity apron.
 if((mmct||stop.code==='CCG')&&mid-stop.s<32&&mid-stop.s>-407){
   const church=stop.code==='CCG',a=church?westEnd:8.3,b=church?15.4:eastEnd;
   const centre=(a+b)/2,width=b-a,roof=church?10.9:11.45,eave=8.55;
   const slope=Math.atan2(roof-eave,width/2),sheet=Math.hypot(width/2,roof-eave);
   for(const d of [-1,1]){
     box(centre+d*width*.25,(roof+eave)/2,mid,sheet-.6,.16,L,0x78868b,0,lit,-slope*d);
     box(centre+d*.30,roof+.03,mid,.68,.14,L,0xbcd4d9);
     box(centre+d*width*.48,eave-.1,mid,.14,.20,L,0x50616a);
     box(centre+d*width*.24,eave-.34,mid,.10,.10,L,0xf1e9c4)
   }
   const assets=window.BlenderRailAssets,truss=assets?.prototype('terminalTruss'+stop.code);
   for(let at=from+5;at<to;at+=10){
     for(const x of [a,b]){
       box(x,4.72,at,.30,8.0,.30,0x55666f);
       box(x,1.67,at,.37,1.58,.37,0x854b40);
     }
     if(truss)block(truss.mat,truss.geo,centre,eave-.45,-at,width,roof-eave+.45,1,0xffffff);
     else for(const x of [a,b])bar(x,eave,at,centre,roof,at,.16,0x57646a);
   }
   if(church&&stop.s-310>=from&&stop.s-310<to){
     const z=stop.s-310;
     // Across the heads of the tracks, beyond a full twelve-car rake.
     box(centre,3.3,z-8,width,6.0,.4,0xc6c7bb);
     box(centre,.45,z-4,width,.9,7.6,0xb3a99b);
     for(const x of [-22,-15.6,0,5.6]){
       box(x,.76,z,.95,1.12,.40,0x344650);
       box(x,1.21,z+.10,1.4,.18,.38,0xa33e30);
     }
   }
 }
 for(const foot of steps){
   if(!onTile(foot))continue;
   const centre=(eastEnd+westEnd)*.5,span=eastEnd-westEnd,dir=foot>stop.s?-1:1;
   box(centre,9.95,foot,span,.55,4.18,0x637481);
   box(centre,12.86,foot,span+.2,.23,4.56,accent);
   for(const [x,base] of stairs){
     for(const d of [-1,1])box(x,5.41,foot+d*1.39,.42,9.54,.37,0x4e6571);
     for(let i=0;i<(base?21:22);i++)box(x,10.0-i*.424,foot+dir*(2.3+i*.64),2.22,.45,.68,0xaeb2ad);
     for(const side of [-1,1])bar(x+side*1.1,11.24,foot+dir*1.88,x+side*1.1,2.11+base,foot+dir*15.88,.12,accent)
   }
   for(const d of [-1,1]){
     const pos=foot+d*1.88;
     box(centre,10.82,pos,span,1.2,.18,0xb7bbb0);
     box(centre,11.35,pos,span,.12,.22,accent);
     const panels=Math.ceil(span/2.75),bay=(span-.24)/panels;
     for(let i=0;i<=panels;i++){
       const x=westEnd+.12+i*bay;
       box(x,11.89,pos,.11,2.37,.11,0x324657);
       if(i<panels&&!lite)bar(x,i%2?12.75:11.38,pos,x+bay,i%2?11.38:12.75,pos,.087,0x324657)
     }
     for(const px of [-18.8,2.8,...(stop.stop?[22]:[])])
       block(platformPanel(group,stop),plane,px,11.56,-foot+d*2.14,7.05,1.762,1,0xffffff,d===1?0:Math.PI)
   }
 }
}
// The single compressed route uses exactly the disjoint platform extents
// and track-clearance envelopes calculated by RouteEdit. No stretched slabs.
function compactPlatform(group,start,stop){
 const accent=window.StationLayouts?.get(stop.code)?.color||0x24517e;
 if(stop.trackCount)for(const at of [stop.from+38,stop.s-48])if(at>=start&&at<start+40){
   const lo=Math.min(...stop.faces.map(([e,d,w])=>Math.min(e,e+d*w))),hi=Math.max(...stop.faces.map(([e,d,w])=>Math.max(e,e+d*w)));
   box((lo+hi)/2,9.07,at,hi-lo,.23,3.2,0x777d80);box((lo+hi)/2,11.7,at,hi-lo,.18,3.6,accent);
   for(const z of [at-1.55,at+1.55]){
     box((lo+hi)/2,10.23,z,hi-lo,.12,.12,zinc);
     for(let x=lo+.3;x<hi-.3;x+=2.2)box(x,10.4,z,.065,2.6,.065,zinc);
   }
   for(const face of [stop.faces[0],stop.faces.at(-1)])for(const z of [at-1.4,at+1.4]){
     const x=face[0]+face[1]*face[2]*.68;box(x,(9.1+face[3]+.82)/2,z,.23,9.1-face[3]-.82,.23,zinc);
   }
 }
 for(const [edge,side,width,base,num,faceFrom,faceTo] of stop.faces){
   const from=Math.max(start,faceFrom),to=Math.min(start+40,faceTo);
   if(to<=from)continue;
   const len=to-from,mid=(from+to)*.5,x=edge+side*width*.5,top=.9+base;
   box(x,.156+base*.5,mid,width,1.39+base,len,0xddcfbf,0,stationMaterials[3]);
   box(x,.855+base,mid,width,.08,len,0xffffff,0,stationMaterials[0]);
   box(edge+side*.56,top+.004,mid,.15,.024,len,0xffc431);
   box(edge+side*.88,top+.005,mid,.42,.015,len,0xffffff,0,stationMaterials[1]);
   for(let at=from;at<to;at+=2){const d=Math.min(2,to-at);box(edge+side*.09,base+.75,at+d*.5,.18,.27,d,Math.floor((at-faceFrom)/2)%2?0xb84230:0xf2e7d7)}
   const roof=5.8+base,pole=edge+side*Math.min(width*.72,width-.22);
   box(x,roof,mid,Math.max(1.25,width-.18),.19,len,stop.code==='BA'?0xb98164:0xffffff,0,stationMaterials[2]);
   box(edge+side*.15,roof-.12,mid,.18,.25,len,accent);
   for(let at=faceFrom+5+Math.max(0,Math.ceil((from-faceFrom-5)/12))*12;at<to;at+=12){
      box(pole,base+3.35,at,.16,4.9,.16,zinc);
      bar(pole,base+4.5,at,edge+side*.24,roof-.15,at,.078,zinc);
      const truss=window.BlenderRailAssets?.prototype(window.BlenderRailAssets.name('truss',stop.code));
      if(truss)block(truss.mat,truss.geo,x,roof-.82,-at,width-.28,.82,1,0xffffff);
   }
   const key='platform-number-'+num;
   if(!group.userData.signs.has(key))group.userData.signs.set(key,new T.MeshBasicMaterial({map:texture(96,96,(g,w,h)=>{g.fillStyle='#153b6b';g.fillRect(0,0,w,h);g.strokeStyle='#eee';g.lineWidth=4;g.strokeRect(4,4,w-8,h-8);g.fillStyle='#fff';g.font='bold 64px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(num,w/2,h/2+2)})}));
   for(let at=faceFrom+8+Math.max(0,Math.ceil((from-faceFrom-8)/48))*48;at<to&&at<faceTo-4;at+=48){
     const px=edge+side*Math.min(width*.6,1.22);
     box(px,base+2.02,at,.09,2.4,.09,0x4e5558);
     for(const d of [-1,1])block(group.userData.signs.get(key),plane,px,base+3.28,-at+d*.06,.86,.86,1,0xffffff,d===1?0:Math.PI);
   }
   const boardAt=Math.min(faceTo-1,faceFrom+8);
   for(const at of [boardAt,Math.max(faceFrom+1,faceTo-8)])if(at>=from&&at<to){
      const label=stop.code==='MMCT'?{...stop,code:num>=5?'MMCT-express':'MMCT-local',name:'Mumbai Central'}:stop;
      const w=Math.min(width*.78,4.4);box(x,top+1.22,at,.13,2.45,.13,0x414342);
      for(const d of [-1,1])block(stationSign(group,label),plane,x,top+2.2,-at+d*.082,w,w*.37,1,0xffffff,d===1?0:Math.PI);
   }
   if(width>3.5&&stop.stop)for(let at=faceFrom+14;at<faceTo-4;at+=34)if(at>=from&&at<to){
      const bench=edge+side*(width-.65);box(bench,top+.43,at,.58,.14,2.3,0x9a5942);box(bench+side*.24,top+.68,at,.10,.43,2.3,0x9a5942);
      for(const d of [-1,1])box(bench,top+.19,at+d*.83,.43,.4,.13,0x424a49)
   }
 }
}
function routePlatform(group,start,stop){
 if(compact){for(const st of compact.compact)if(start<st.to&&start+40>st.from)compactPlatform(group,start,st);return}
 const from=Math.max(start,stop.s-425),to=Math.min(start+40,stop.s+50);
 if(from>=to)return;
 const mid=(from+to)/2,L=to-from,major=stop.stop,mmct=stop.code==='MMCT',surat=stop.code==='ST';
 const offset=west(stop.s),edge=offset-2.105,w=8.68,left=edge-w,axis=(edge+left)*.5;
 const local=stop.km<=56,desc=profile(stop.s);
 const accent=window.StationLayouts?.get(stop.code)?.color||({MMCT:0x872a24,ST:0x9d4b36,BVI:0x165788,DDR:0x26617c,BA:0x883d2a,VAPI:0x26716d,BL:0x426177,NVS:0x984e45})[stop.code]||
  (desc?.kind==='junction'?0x296475:local?0x24517e:0x3e6684);
 const style=window.StationLayouts?.get(stop.code);
 const islandRoof=mid-stop.s<6&&mid-stop.s>(major?-406:local?-363:-235);
 if(local)return localPlatforms(group,stop,from,to,islandRoof,accent,style);
 const yardWidth=westSpace(stop.s);
 yardPlatforms(group,stop,from,to,left,accent);
 // A repeated platform on the suburban side of the station, beyond the
 // opposing line. Keep the pair in the middle clear for express traffic.
 box(11.92,.156,mid,8.32,1.39,L,0x877160);
 box(11.92,.855,mid,8.35,.08,L,0xffffff,0,stationMaterials[0]);box(8.66,.904,mid,.445,.012,L,0xffffff,0,stationMaterials[1]);
 box(8.32,.904,mid,.155,.024,L,0xffc431);
 for(let n=from;n<to;n+=2){
   const step=Math.min(2,to-n);
   box(7.83,.757,n+step*.5,.22,.298,step,Math.floor((n-stop.s)*.5)%2?0xb84230:0xf2e7d7)
 }
 if(islandRoof){
   stationRoof(stop,from,to,11.92,5.81,8.12,.2,accent,14.63);
   box(7.97,5.65,mid,.23,.27,L,0xeee2ca);
   for(let n=from+4;n<to;n+=10){
     box(12.01,3.45,n,.16,5.07,.16,zinc);
     if(local&&n===from+4)roundel(group,stop,12.01,3.53,n);
     bar(12.01,4.13,n,8.52,5.67,n,.105,zinc);
     box(13.12,1.36,n,.85,.89,2.35,0xa95736)
   }
 }
 box(axis,.156,mid,w,1.39,L,0x877160);
 box(axis,.855,mid,w+.03,.08,L,0xffffff,0,stationMaterials[0]);
 box(edge-.56,.904,mid,.155,.024,L,0xffc431);
 box(edge-.89,.903,mid,.42,.023,L,0xffffff,0,stationMaterials[1]);
 for(let n=from;n<to;n+=2){
   const step=Math.min(2,to-n);
   box(edge-.096,.756,n+step*.5,.23,.298,step,Math.floor((n-stop.s)*.5)%2?0xb84230:0xf2e7d7);
   if(!lite)box(axis-.49,.899,n,w-.98,.016,.026,0x857869)
 }
 for(let rel of [-405,-291,-118,24,-371,-242,-88,32]){
   const at=stop.s+rel;if(at<from||at>=to)continue;
   const X=[-371,-242,-88,32].includes(rel)?11.44:offset-5.99;
   for(let sign of [-1,1]){
     box(X+sign*2.52,2.25,at,.123,2.79,.13,0x292d2c);
     block(stationSign(group,stop),plane,X,3.34,-at+sign*.081,5.23,1.97,1,0xffffff,sign===1?0:Math.PI)
   }
   box(X,3.35,at,5.35,2.06,.127,0x191e1c);
 }
 const rel=mid-stop.s;
 const covers=major?rel<9&&rel>-397:local?rel< -21&&rel> -340:rel< -76&&rel> -270;
 if(covers){
   stationRoof(stop,from,to,axis,5.79,w,.22,accent,offset-9.19);
   for(let side of [-1,1]){
     box(axis+side*4.26,5.65,mid,.18,.39,L,accent);
     box(axis+side*4.26,5.46,mid,.19,.084,L,0xeee6ce);
     box(axis+side*2.16,5.29,mid,.13,.13,L,0xfff6ce)
   }
 }
 for(let at=from+5;at<to;at+=10){
   box(offset-7.32,3.37,at,.16,4.96,.18,0x47545e);
   if(local&&at===from+5)roundel(group,stop,offset-7.32,3.37,at);
   if(covers){
     for(const x of [offset-10.1,offset-2.56])bar(offset-7.32,4.01,at,x,5.62,at,.128,0x566575)
   }else{
     box(offset-7.32,5.67,at,3,.14,.14,0x4f555b);box(offset-7.32,5.58,at,3.02,.091,.22,0xfbf4d7)
   }
   if(Math.round((at-stop.s)/10)%2===0&&at+4<to){
     box(offset-7.29,1.39,at+3,.76,.14,3.24,0xac5133);
     box(offset-7.57,1.71,at+3,.117,.62,3.24,0x9c4630);
     for(let k of [-1,1])box(offset-7.29,1.11,at+3+k*1.26,.61,.48,.146,0x5c5552)
   }
 }
 if(major||covers){
   const wall=left-yardWidth;
   const heritage=stop.code==='BA',h=mmct?9.35:surat?8.1:heritage?7.3:5.13;
   box(wall-2.13,h*.5+.79,mid,4.51,h,L,mmct?0xd8b897:0xe5c9a3);
   if(heritage){for(const sign of [-1,1])box(wall-2.13+sign*1.32,h+1.45,mid,2.95,.21,L,0xa5492d,0,lit,-sign*.34);for(let j=from+3;j<to;j+=8){box(wall+.29,4.32,j,.7,7.0,.54,0xe5c8a2);box(wall+.5,7.21,j,.9,.35,.83,0xe5d3b5)}}else box(wall-2.16,h+.89,mid,4.91,.37,L,accent);
   box(wall+.23,1.45,mid,.23,1.21,L,accent);
   for(let j=from+2;j<to-1.2;j+=5){
     box(wall+.22,2.58,j,.27,3.19,2.02,0x344051);
     box(wall+.23,4.52,j,.44,.29,2.48,accent);
     if(h>7)box(wall+.275,6.81,j,.26,2.54,2.52,0x465868)
   }
 }
 if(covers&&(major||desc?.kind==='junction')){
   const at=from+10;
   if(at<to&&Math.abs(Math.floor((at-stop.s)/40))%2===0){
     const x=offset-4.04;
     for(const dir of [-1,1]){
       box(x+1.32*dir,5.34,at,.056,.86,.056,zinc);
       block(platformPanel(group,stop),plane,x,4.58,-at+dir*.071,3.43,.86,1,0xffffff,dir===1?0:Math.PI)
     }
     box(x,4.58,at,3.54,.932,.134,0x181d22)
   }
 }
 for(const foot of footbridges(stop)){
 if(from<=foot&&foot<to){
   const westEnd=left-westSpace(stop.s),eastEnd=local?34.21:15.94;
   const bridgeMid=(eastEnd+westEnd)/2,span=eastEnd-westEnd;
   if(major||local||desc?.kind==='junction'){
     for(const d of [-1,1]){
       block(platformPanel(group,stop),plane,offset,11.56,-foot+d*2.14,7.05,1.762,1,0xffffff,d===1?0:Math.PI)
     }
   }
   box(bridgeMid,9.95,foot,span,.55,4.18,0x637481);
   for(let x of local?[offset-9.4,12.63,33.72]:[offset-9.4,12.63]){
     for(let d of [-1,1])box(x,5.41,foot+d*1.39,.42,9.54,.37,0x4e6571)
   }
   box(bridgeMid,12.86,foot,span+.2,.23,4.56,accent);
   // North of Virar, terminate the footbridge before the freight lines.
   const dir=foot>stop.s?-1:1;
   for(const x of local?[offset-9.19,14.63,32.49]:[offset-9.19,14.63]){
     for(let i=0;i<(x>30?21:22);i++)box(x,10.0-i*.424,foot+dir*(2.3+i*.64),2.22,.45,.68,0xaeb2ad);
     for(let side of [-1,1])bar(x+side*1.1,11.24,foot+dir*1.88,x+side*1.1,2.11,foot+dir*15.88,.12,accent)
   }
   for(let d of [-1,1]){
     const pos=foot+d*1.88;
     box(bridgeMid,10.82,pos,span,1.2,.18,0xb7bbb0);
     box(bridgeMid,11.35,pos,span,.12,.22,accent);
     const panels=Math.ceil(span/2.75),bay=(span-.24)/panels;
     for(let i=0;i<=panels;i++){
       const x=bridgeMid-span/2+.12+i*bay;
       box(x,11.89,pos,.11,2.37,.11,0x324657);
       if(i<panels&&local)bar(x,i%2?12.75:11.38,pos,x+bay,i%2?11.38:12.75,pos,.087,0x324657)
     }
   }
 }
 }
}
// Continuous track beds with sloped ballast shoulders. Every rail uses the same route
// function as its coaches, including the station widening of the opposite main.
const chunk=240,N=360,mainX=()=>0;
// The same path drives the player, its bogies, wires, and running rails.
// The separate freight alignment only takes over north of Virar.
// Keep the final endpoint of each slow line on the west side of the
// formation even if a streamed mesh extends a few metres past its end.
const fd=s=>journey&&(compact?suburban(s):s< -18150)?alignment.slowDown(compact?s:Math.min(-20200.01,s)):22+separation(s);
const fu=s=>journey&&(compact?suburban(s):s< -18150)?alignment.slowUp(compact?s:Math.min(-20200.01,s)):28.4+separation(s);
function track(group,a,path,y,branch=false){
 const b=a+chunk,range=branch===true?[Math.max(a,map(0)),Math.min(b,map(1100))]:[a,b];
 const outer=path===fd||path===fu,split=branch==='west',baseX=path.base||mainX;
 if(journey&&(outer||split)){
   // The freight bypass peels away from the passenger route. Do not keep
   // drawing a pair of phantom tracks once that diverging line is distant.
   const absent=outer?s=>outskirts(s)==='none':path.on?s=>!path.on(s):s=>Math.abs(path(s)-baseX(s))<.001;
   while(range[0]<range[1]&&absent(range[0])&&absent(range[0]+4))range[0]+=4;
   while(range[1]>range[0]&&absent(range[1])&&absent(range[1]-4))range[1]-=4;
 }
 if(range[0]>=range[1])return;
 const pos=[],uv=[],tri=[],color=[];
 const tiesColor=[0xaba296,0x9f9687,0x93887b,0x8a837d,0x999693];
 const breadth=y>0?3.22:2.89;
 for(let s=range[0],j=0;s<=range[1];s+=4,j++){
   const x=path(s),z=-s;
   const shoulder=y-.203,base=branch?.009:0;
   for(const [dx,h,tint] of [[-breadth,-.535,.52],[-2.055,shoulder,.92],[-1.19,shoulder,.74],[-.83,shoulder,.41],[0,shoulder,.74],[.83,shoulder,.41],[1.19,shoulder,.74],[2.055,shoulder,.92],[breadth,-.535,.48]]){
     pos.push(x+dx,h-base,z);color.push(tint,tint*.978,tint*.93);
     uv.push((dx+breadth)/(2*breadth),(s-a)/chunk);
   }
   if(j>0){
     for(let k=0;k<8;k++){const t=(j-1)*9+k;tri.push(t,t+1,t+9,t+9,t+1,t+10)}
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(tri);geo.computeVertexNormals();
 const bed=new T.Mesh(geo,rockMat);bed.receiveShadow=true;group.add(bed);
 for(let i=0;i<N;i++){
   const s=a+i*chunk/N;
   if(s>=range[1]||s<range[0])continue;
   const x=path(s),spread=branch?Math.abs(x-baseX(s)):0;
   if(branch&&spread<.07)continue;
   // Turnout bearers run all the way across both sets of rails until
   // there is enough clearance for two independent sets of sleepers.
   if(branch&&spread<2.78){
     const rot=Math.atan2(baseX(s-1)-baseX(s+1),2);
     box((x+baseX(s))*.5,y-.147,s,2.78+spread,.132,.254,0x9f9687,rot,sleepers)
   }else{
     const rot=Math.atan2(path(s-1)-path(s+1),2);
     const id=Math.round(s/(chunk/N)),kind=RailMotion.mark(id);
     box(x,y-.149,s,2.78,.131,.254,tiesColor[RailMotion.tone(id)],rot,sleepers);
     if(kind)for(const side of [-1,1])box(x+side*1.21,y-.079,s,.36,.009,.20,kind===2?0xd5c7a5:0x81736a,rot,ties);
     if(kind===2)box(x+(id%2?1:-1)*1.78,y-.193,s,.46,.015,.88,0xa89b84,rot,ties)
   }
 }
 for(const d of [-.838,.838]){
   const fixed=path===mainX||outer;
   // Keep only one stock rail at the toe, and thin the diverging blade to
   // a tip. Follow the same analytical centreline as each car's bogies.
   for(let k=range[0];k<range[1];){
     const step=outer&&outskirts(k)==='local'&&path(k)!==path(k+12)?4:12;
     const h=fixed?(journey?Math.min(range[1],k+step):range[1]):Math.min(range[1],k+4),xs=path(k)+d,xe=path(h)+d;
     const x=(xs+xe)*.5,s=(k+h)*.5,rot=Math.atan2(xs-xe,h-k),len=Math.hypot(h-k,xs-xe)+.005;
     const off=branch?.003:0,delta=baseX(s),spread=Math.abs(x-d-delta);
     if(branch&&spread<.033){k=h;continue}
     if(branch&&spread>.97&&spread<2.32){
       // Check rails protect the crossing nose on the opposite wheel.
       const inside=d-Math.sign(d)*.126;
       if(d<0)box(x-d+inside,y-.037,s,.068,.105,len,0x8b8985,rot,metal);
       else box(delta+inside,y-.037,s,.068,.105,h-k,0x898b87,Math.atan2(baseX(k)-baseX(h),h-k),metal)
     }
     if(branch&&d<0&&((Math.abs(path(k)-baseX(k))<.218)!==(Math.abs(path(h)-baseX(h))<.218))){
       box(delta-2.87,y+.015,s,.68,.37,.64,0x40454a,0,ties);
       box(delta-2.87,y+.211,s,.697,.036,.66,0xbbbdac,0,metal);
       box(delta-.75,y-.106,s,3.94,.076,.086,0x47322a,0,ties);
       box(delta-2.87,y+.245,s,.215,.04,.63,0xcca649)
     }
     box(x,y-.056+off,s,.074,.104,len,0x705044,rot,ties);
     box(x,y-.008+off,s,branch?.088*clamp(spread/.44,.22,1):.088,.025,len,y?0xd5d7d6:0xe0e2e1,rot,metal);
     if((!lite||fixed)&&(!branch||spread>.22))box(x,y-.098+off,s,.188,.035,len,0x654933,rot,ties);
     k=h;
   }
 }
}
const zinc=0x525d62,wire=0x3b3937;
function mast(x,s,height,girder=true){
  box(x,.04,s,.64,1.32,.64,0xa89e8c);
  box(x,height*.5,s,.135,height,.19,zinc);
  if(girder){
   box(x-.23,height*.5,s,.089,height,.15,zinc);
   if(!lite)for(let i=.77,j=0;i<height-.1;i+=.57,j++)box(x-.119,i,s,.042,.63,.064,zinc,0,rigging,j%2?.383:-.383);
  }
  box(x-.07,2.73,s,.36,.54,.22,0xf4bd46);
  box(x-.07,2.78,s,.27,.071,.242,0x1c2533);
}
function wireSpan(path,s,y,dir,portal=false,nextY=y){
 const X=path(s),next=path(s+40),zinc=0x576168;
 const left=X+dir*.52;
 if(portal){
   const top=y+2.29,arm=X+2.16*dir;
   bar(arm,top,s,arm,y+.63,s,.095,zinc,rigging);
   bar(arm,y+.67,s,X-.42*dir,y+.32,s,.067,zinc,rigging);
   bar(arm,y+.85,s,X+.18*dir,y+1.61,s,.065,zinc,rigging);
   box(arm,y+1.97,s,.21,.44,.21,0x50372e,0,rigging);
 } else {
   const arm=X+dir*3.67;
   mast(arm,s,y+2.53,false);
   bar(arm,y+.86,s,X-dir*.3,y+.27,s,.074,zinc,rigging);
   bar(arm,y+.86,s,X+.2*dir,y+1.58,s,.064,zinc,rigging);
   box(arm-.58*dir,y+.786,s,.59,.207,.19,0x4d4030,0,rigging);
 }
 bar(left,y+1.40,s,X,y,s,.047,zinc,rigging);
 bar(X,y,s,next,nextY,s+40,.027,wire,rigging);
 for(let j=0;j<4;j++){
   const z=s+10*j,x=X+(next-X)*j/4,base=y+(nextY-y)*j/4,h=base+.81+.18*(j-2)**2;
   bar(x,h,z,x+(next-X)*.25,base+(nextY-y)/4+.81+.18*(j-1)**2,z+10,.024,wire,rigging);
   if(!lite||j===2)bar(x,base,z,x,h,z,.021,wire,rigging);
 }
}
function portal(x,x2,s,height){
 mast(x,s,height+.35);mast(x2,s,height+.35);
 const mid=(x+x2)*.5;
 box(mid,height,s,x2-x+.37,.178,.21,zinc);box(mid,height+.42,s,x2-x+.4,.091,.12,zinc);
 const steps=Math.floor((x2-x)/.83),dx=(x2-x)/steps;
 for(let j=0;j<steps;j++)box(x+dx*(j+.5),height+.21,s,.043,Math.hypot(dx,.42),.068,zinc,0,rigging,j%2?1.09:-1.09);
}
// Ground is segmented only on the route. A bridge tile replaces solid
// ground with moving water and separate twin-track steel decks.
function bridgeTile(s,bridge){
 const mid=s+20;
 block(water,plane,0,-6.8,-mid,980,40.04,1,0xe1e7e3,0,0,-Math.PI/2);
 const tint=bridge.name.includes('Vaitarna')?0x556a65:bridge.name==='Vasai Creek'?0x536970:bridge.name==='Daman Ganga'?0x72807d:0x666d71;
 const waterColor=bridge.boxGirder?0xb5c1b3:bridge.name.includes('Vaitarna')?0xbac6b1:bridge.name==='Daman Ganga'?0xa8bfc5:0xc2bb9c;
 block(water,plane,0,-6.77,-mid,976,40,1,waterColor,0,0,-Math.PI/2);
 if(mid-bridge.start<55||bridge.end-mid<55)for(let i=0;i<5;i++)for(const d of [-1,1]){
    let x=d*(48+i*19);box(x,-5.4,mid,12,2.3,36,0x7d9070)
 }
 // The Mahim deck has a separate express span in the six-line scenario.
 // Narrow the adjacent deck so their parapets cannot overlap the trains.
 const express=suburban(mid)&&fifth(mid)>10&&lineSix(mid)>16;
 const decks=[[2.8,0,express?11.1:13.76]];
 if(outskirts(mid)!=='none')decks.push([(fd(mid)+fu(mid))*.5,level,14.27]);
 if(express)decks.push([(fifth(mid)+lineSix(mid))*.5,0,11.65]);
 for(const [x,e,span] of decks){
   if(bridge.boxGirder){
     // Keep pier pitch independent of the 40 m streaming grid.
     box(x,e-.77,mid,span,.68,40,0xb4ac9a);
     for(const side of [-1,1]){
       box(x+side*3.04,e-1.70,mid,4.26,1.52,40,0x938a7b);
       box(x+side*3.04,e-2.47,mid,4.31,.15,40,0x625f5a);
     }
     const i=Math.max(1,Math.ceil((s-bridge.start)/bridge.pitch));
     const at=bridge.start+i*bridge.pitch;
     if(at<s+40&&i<bridge.spans){
       box(x,e-2.91,at,span-1.61,.91,2.85,0xb5aa98);
       for(const side of [-1,1]){
         box(x+side*3.2,-5.44,at,2.5,5.07,2.49,0x948b7e);
         box(x+side*3.2,-6.18,at,3.6,1.31,3.85,0x716d64)
       }
     }
   }else{
     box(x,e-.96,mid,span,1.03,40,0x655c53);
     box(x,-4.31,s,span-2,6.9,2.12,0x94887a);
     box(x,-1.91,s,span-.5,.97,2.7,0xb4a590);
   }
   for(let d of [-1,1]){
     const edge=x+d*(span/2-.12);
     if(bridge.boxGirder){
       box(edge,e-.47,mid,.41,.92,40,0xbcb7aa);
       box(edge,e+.05,mid,.56,.17,40,0xd4c7b6)
     }else{
       box(edge,e-1.04,mid,.3,1.63,40,tint);
       box(edge,e-1.85,mid,.58,.12,40,0x394b52)
     }
     for(let h of [.26,.89])box(edge,e+h,mid,.071,.078,40,0x9ea6a3);
     for(let at=s;at<s+40;at+=4)box(edge,e+.35,at,.09,1.34,.10,zinc);
     const truss=!bridge.boxGirder&&bridge.end-bridge.start>320;
     if(truss){
       const post=edge-d*.23,top=e+(x<5?9.62:11.83);
       box(post,top,mid,.39,.44,40,tint);
       for(let j=0;j<4;j++){
         const at=s+10*j;
         box(post,(top-.34)*.5,at,.32,top+.34,.48,tint);
         bar(post,j%2?top-.14:.26,at,post,j%2?.26:top-.14,at+10,.245,tint);
         if(d>0)box(x,top,at,span-.4,.42,.32,tint);
         if(!lite){
           for(let y of [.45,top-.42])box(post,y,at,.36,.92,.84,tint);
           if(d>0)bar(post,top-.19,at,2*x-post,top-.19,at+10,.14,tint)
         }
       }
     }
   }
 }
}
function westernLine(group,s,stop,bridge){
 const mid=s+20,end=s+40,area=route.area(mid);
 const yard=yardAt(mid),far=yardEdge(s);
 const expressSpan=fifth(mid)>10&&lineSix(mid)>16;
 const left=fd(s)-(bridge?3.04:stop?9.7:4.38);
 const right=bridge?east(s)+(expressSpan?2.38:3.07):Math.max(far+4.42,stop?east(s)+8.78:0);
 if(bridge)bridgeTile(s,bridge);
 else{
   const urban=area==='metro'||area==='suburb'||area==='town'||area==='industrial';
   if(urban){
     box(0,-.61,mid,720,.18,40,0x9b8e7a);
     if(skyline&&s%240===0)for(const side of [-1,1])
       block(skyline,plane,side*197,41,-s-120,240.08,89,1,0xd1d2cf,side*Math.PI*.5)
   }else block(floorMat,plane,0,-.52,-mid,720,40.04,1,0xffffff,0,0,-Math.PI/2);
   const x1=Math.min(fd(s),fd(end))-3.3,x2=Math.max(far,yardEdge(end))+3.3;
   box((x1+x2)/2,-.51,mid,x2-x1,.046,40,localJourney?0xb6a18b:0x877963,0,localJourney?formationMat:lit);
   district(mid,area);
   if(stop)routePlatform(group,s,stop);
   else{
     // The access drain and service cabinets now follow the west shoulder
     // of the slow pair, instead of occupying the fast tracks.
     const a=fd(s)-3.31,b=fd(end)-3.31;
     bar(a,-.34,s,b,-.34,end,.44,0x756c5f,ties);
     bar(a+.27,-.25,s,b+.27,-.25,end,.16,0xbeb8a6,ties);
     bar(a-.27,-.25,s,b-.27,-.25,end,.16,0xbeb8a6,ties);
     if(localJourney){
       // Segmented concrete drain covers on the existing shoulder only.
       // Keep platform approaches, bridges and running roads clear.
       for(let j=2;j<40;j+=4){
         const at=s+j,x=fd(at)-3.31;
         const yaw=Math.atan2(fd(at-1)-fd(at+1),2);
         box(x,-.19,at,.63,.092,1.35,0x9b998d,yaw,ties);
         box(x,-.137,at,.54,.018,.054,0x55564d,yaw,ties);
       }
     }
     if(!lite&&s%280===0)for(let n=0;n<5;n++)for(let j=0;j<2;j++)
       box(fd(s+n*.68)-5.69,-.34+j*.2,s+n*.68,2.69,.188,.31,0xb0a794);
     for(const side of [-1,1]){
       const offset=q=>side<0?fd(q)-7.68:yardEdge(q)+6.67;
       for(let i=0;i<5;i++)box(offset(s+i*8),.37,s+i*8,.15,1.94,.134,0xb0aaa1,0,rigging);
       for(const y of [.25,.83,1.2])bar(offset(s),y,s,offset(end),y,end,.052,0x686555,rigging);
       for(let i=0;i<(lite?4:10);i++){
         const at=s+rnd()*40,w=rand(1,3.32),h=rand(.4,1.47);
         const x=offset(at)+side*rand(-1.25,2.5);
         block(tussock,plane,x,h*.5-.54,-at,w,h,1,0xeeefd2,rand(-1.4,1.4))
       }
     }
   }
 }
 // The outer columns stand beyond both track groups. All catenary drops
 // use the same paths as the rolling stock, including the Bandra links.
 portal(left,right,s,7.8);
 wireSpan(fd,s,level+5.5,-1,true);
 wireSpan(fu,s,level+5.5,1,true);
 wireSpan(mainX,s,5.5,-1,true);
 wireSpan(up,s,5.5,1,true);
 if(Math.max(fifth(s),fifth(end))>.03)wireSpan(fifth,s,5.5,-1,true);
 if(Math.max(lineSix(s),lineSix(end))>5.63)wireSpan(lineSix,s,5.5,1,true);
 for(const link of [downLink,upLink])if(link.on(mid))wireSpan(link,s,5.5,-1,true);
 if(yard)for(const path of yard.paths)if(Math.abs(path(mid)-path.base(mid))>.23)wireSpan(path,s,5.5,1,true)
}
function lineSide(group,a,b){
 if(!journey)block(floorMat,plane,0,-.52,-a-120,720,240.04,1,0xffffff,0,0,-Math.PI/2);
 for(let s=a;s<b;s+=40){
   const stop=journey?(compact?compact.compact.find(st=>s<st.to&&s+40>st.from):route.station(s+20)):null,
     atPlatform=!!(stop&&(compact||s<stop.s+50&&s+40>stop.s-425)),
     stationHere=s>=560&&s<880||atPlatform,
     bridge=journey?route.bridge(s+20):null,
     fan=s>=map(0)&&s<=map(1080),outer=outskirts(s+20),dfc=outer==='freight',
     extent=Math.min(west(s-5),west(s),west(s+20),west(s+45)),clear=westSpace(s+20),
     yard=extent<-.01||clear>0;
   if(outer==='local'){
     westernLine(group,s,atPlatform?stop:null,bridge);
     continue
   }
   if(journey){
     const area=route.area(s+20);
     if(bridge){bridgeTile(s,bridge)}
     else{
       const city=area==='metro'||area==='suburb'||area==='town';
       if(city){
         box(0,-.61,s+20,720,.18,40,0x9b8e7a);
         box(13,-.51,s+20,44,.046,40,0x877963);
         if(skyline&&s===a){
           for(let q of [-1,1])block(skyline,plane,q*197,41,-s-120,240.08,89,1,0xd1d2cf,q*Math.PI*.5)
         }
       }else{
         block(floorMat,plane,0,-.52,-s-20,720,40.04,1,0xffffff,0,0,-Math.PI/2);
       }
       if(!fan)district(s+20,area);
       if(atPlatform)routePlatform(group,s,stop)
     }
   }
   const joined=fan||yard||atPlatform;
   const left=fan?-9.74:(atPlatform?-10.9:-3.67)+extent-clear;
   const right=atPlatform?16.48:up(s)+3.67;
   if(!compact){if(s>=360&&s<920)station(s+20,1);if(s>=560&&s<860)station(s+20,-1);}
   if(joined)portal(left,right,s,7.8);
   wireSpan(mainX,s,5.5,-1,joined);
   wireSpan(up,s,5.5,1,joined);
   if(fan)wireSpan(loopX,s,5.5,-1,true);
   if(extent<-.01)wireSpan(west,s,5.5,-1,true);
   if(clear>0)for(const path of yardAt(s+20).paths)if(Math.abs(path(s+20)-path.base(s+20))>.23)wireSpan(path,s,5.5,-1,true);
   const outerY=n=>level+5.5+2*(journey?clamp((route.km(n)-58.85)/.3,0,1):1);
   if(outer!=='none'){
     wireSpan(fd,s,outerY(s),-1,false,outerY(s+40));
     wireSpan(fu,s,outerY(s),1,false,outerY(s+40))
   }
   if(bridge)continue;
   // Dedicated corridor fence and railway boundary.
   for(let x of (dfc?[17.35,34.52]:outer==='local'?[34.52]:[17.35])){
     const offset=outer==='none'?()=>0:separation;
     for(let i=0;i<5;i++)box(x+offset(s+i*8),.4,s+i*8,.15,1.94,.134,0xb0aaa1,0,rigging);
     for(let y of [.25,.83,1.2])bar(x+offset(s),y,s,x+offset(s+40),y,s+40,.052,0x686555,rigging)
   }
   if(!stationHere){
     const x=fan?-11.42:extent-7.24-clear;
     for(let i=0;i<5;i++)box(x,.28,s+i*8,.13,1.72,.14,0xc1b496);
     for(let y of [.24,.81])box(x,y,s+20,.052,.048,40,0x686555)
   }
   for(let i=0;i<(lite?9:23);i++){
     const side=pick([-1,1]),x=side<0?(fan?-10.2:extent-3.35-clear)-rnd()*4:up(s)+3.1+rnd()*1.19;
     let h=rand(.39,1.49);
     if(!stationHere||side>0&&!atPlatform){
       const at=s+rnd()*40,w=rand(1,3.8),yaw=rand(-1.4,1.4);
       if(at>574&&at<862&&x+w*.5>-13.92&&x-w*.5< -7.70)continue;
       if(at>378&&at<906&&x+w*.5>2.10&&x-w*.5<10.31)continue;
       block(tussock,plane,x,h*.5-.54,-at,w,h,1,0xeeefd2,yaw)
     }
   }
 }
}
function trackFurniture(group,a,b){
 const {visit,plates,paint}=window.RailFurniture;
 const emit=(kind,x,y,s,value)=>{
   if(kind==='relay'){
     const count=value===1?2:1;
     box(x,-.30,s,.97,.72,1.35*count,0x887e6e);
     for(let i=0;i<count;i++){
       const at=s+(i-(count-1)/2)*1.26,H=i?1.18:1.58;
       box(x,H*.5,at,.71,H,1.03,0x909995);
       box(x,H+.04,at,.86,.08,1.18,0x4a5356);
       box(x,H*.55,at-.523,.61,H*.81,.026,0xb9bcb1);
       box(x,H*.64,at-.54,.36,.145,.018,0x303e42);
       box(x,H*.64,at-.553,.25,.067,.015,0xf9d580);
       if(!lite)for(let j=0;j<3;j++)box(x,H*.23+j*.056,at-.54,.41,.024,.018,0x475455);
       for(const dir of [-1,1]){
         box(x+dir*.36,H*.54,at,.03,H*.83,.036,0x4a504d);
         box(x+dir*.36,H*.49,at+.1,.046,.2,.044,0x41454b)
       }
     }
     return
   }
   if(kind==='joint'){
     box(x+1.74,y-.135,s,.51,.14,.72,0x393936,0,ties);
     box(x+1.74,y-.046,s,.48,.048,.67,0xd8a03f,0,ties);
     box(x+1.74,y-.017,s,.46,.012,.122,0x302f2b,0,ties);
     for(const d of [-1,1])bar(x+.95,y-.086,s+d*.26,x+1.59,y-.095,s+d*.13,.052,0x393735,ties);
     return
   }
   if(kind==='post'){
     box(x,y+.12,s,.21,.98,.2,0xe1dacc);
     box(x,y+.61,s,.219,.18,.21,0x21282c);
     box(x,y+.76,s,.22,.13,.21,0xdcb455);
     return
   }
   const [w,h,mid]=plates[kind];
   const foot=mid-h*.5;
   box(x,y-.23,s,.41,.75,.44,0x918a7d);
   box(x,y+foot*.5,s,.105,foot+.08,.113,0xf2eed9);
   if(kind!=='km')for(let j=0;j<4;j++)box(x,y+.28+j*.43,s,.117,.21,.122,0x313537);
   for(const dir of [1,-1]){
     const back=dir<0&&kind!=='km';
     const key='line-'+kind+(back?'-back':value);
     if(!group.userData.signs.has(key)){
       const side=kind==='km'?128:256;
       const map=texture(side,side,(g,w,h)=>paint(g,w,h,kind,value,back));
       group.userData.signs.set(key,new T.MeshBasicMaterial({map,alphaTest:.42}))
     }
     block(group.userData.signs.get(key),plane,x,y+mid,-s+dir*.029,w,h,1,0xffffff,dir===1?0:Math.PI);
   }
 };
 if(compact){
   const list=localJourney?window.LocalLine.boards:window.Journey.boards;
   const path=localJourney?localLine.road:lead;
   for(const board of list){const s=map(board.s);if(s>=a&&s<b)emit('speed',path(s)-2.65,localJourney?level:0,s,Math.round(board.limit*3.6))}
   for(const st of (localJourney?localLine.stops:route.stops))if(st.s>=a&&st.s<b)emit('stop',path(st.s)-2.65,localJourney?level:0,st.s,localJourney?12:16);
 }else visit(localJourney,a,b,emit);
}
function build(idx){
 const group=new T.Group();group.userData.signs=new Map();sets=new Map();seed=(idx+3211)*124731;let a=idx*chunk,b=a+chunk;
 track(group,a,mainX,0);track(group,a,up,0);track(group,a,loopX,0,true);
 track(group,a,fd,level);track(group,a,fu,level);
 if(journey&&alignment){
   track(group,a,fifth,0,'west');
   if(compact?suburban(a)||suburban(a+239):a< -47000){
     track(group,a,lineSix,0,'west');
     for(const link of [downLink,upLink]){
       if(link.on(a)||link.on(a+120)||link.on(a+239))track(group,a,link,0,'west')
     }
   }
   const neighbours=new Set([yardAt(a),yardAt(a+120),yardAt(a+239)]);
   for(const yard of neighbours)if(yard)for(const path of yard.paths)track(group,a,path,0,'west')
 }
 lineSide(group,a,b);
 if(journey)trackFurniture(group,a,b);
 if(compact){
   const path=localJourney?localLine.road:lead,y=localJourney?level:0;
   RailMotion.markers(a,b,path,s=>[mainX(s),up(s),lead(s),fifth(s),...(suburban(s)?[alignment.slowDown(s),alignment.slowUp(s),lineSix(s),upLink(s)]:[]),...(outskirts(s)!=='none'?[fd(s),fu(s)]:[])],
     s=>!!route.station(s)||!!route.bridge(s),(x,s,boxy)=>{
       box(x,y+.16,s,.22,.74,.21,0xd3cfc1);
       box(x,y+.595,s,.23,.15,.22,0x373b3a);
       box(x,y+.73,s,.23,.12,.22,0xd0ac4f);
       if(boxy)box(x,y-.04,s,.40,.22,.68,0xb3ada0);
     });
 }
 for(let q of [-1,1]){
 for(let i=0;i<(lite?68:103);i++){
  let s=rand(a,b),x=q*rand(13,86)+(q>0?39:0),y0=-.56;
  if(journey){
    if(route.bridge(s)||route.bridge(s-16)||route.bridge(s+16))continue;
    if(q>0&&separation(s)>0)continue;
    if(q<0&&westSpace(s)>0)continue;
    const area=route.area(s);
    if(area==='industrial'&&i%7!==0)continue;
    if(area==='metro'||area==='suburb'||area==='town'){
      if(i%(area==='metro'?9:6)!==0)continue;
      if(q<0&&route.station(s))continue;
      x=q>0?rand(50,52):rand(-16,-14)+west(s)
    }else if(q<0&&route.station(s)&&x>-24)x-=19;
  }
  if(q<0&&s>=-500&&s<1600&&x>-21)x-=8;
  if(i%3===1&&s>1100&&s<1900)continue;
  if(s>200&&s<960&&x<0)x-=6;
  const tr=pick(trees),palm=trees.indexOf(tr)>=2,h=palm?rand(10,22):rand(5,16),w=palm?h*.92:h*1.12;
  const tint=pick([0xc7bc99,0xe4dfca,0xf2edbf,0xffffff]);
  // A clear sightline for overhead camera shots along the freight corridor.
  if(suburban(s)){
    if(q>0)x=Math.max(x,yardEdge(s)+12+w*.5);
    else x=Math.min(x,west(s)-11-w*.5)
  }else if(x>0&&x-w*.5<42)x+=8;
  block(tr,plane,x,h/2+y0,-s,w,h,1,tint,rand(.1,.66)*q);
  block(tr,plane,x,h/2+y0,-s,w,h,1,tint,rand(1.59,2.33)*q);
 }
 for(let i=0;i<13;i++){
  let s=rand(a,b),x=q*rand(27,130)+(q>0?36:0),h=rand(3,11),w=rand(5,14),l=rand(6,17);
  if(journey&&(suburban(s)||(q>0?separation(s):westSpace(s))>0||route.area(s)!=='rural'||route.bridge(s)||route.bridge(s-15)||route.bridge(s+15)||i%3!==0))continue;
  box(x,h/2-.62,s,w,h,l,pick([0xd1c19c,0xd4ba98,0xdad4b8,0x8bb4b8,0xb4b6a3]));box(x,h-.6,s,w+.7,.35,l+.7,pick([0x965c39,0x567783,0xcd9c71]));
  const edge=x-q*w*.5;
  for(let row=0;row<h-2;row+=2.8){
    box(edge,row+1.36,s,.21,1.22,l*.68,0x31434a);
    for(let t=-2;t<=2;t++)box(edge-q*.078,row+1.36,s+t*l*.14,.15,1.36,.31,0xd2b99c);
    box(edge-q*.09,row+2.05,s,.93,.14,l*.8,0xa48769);
  }
  if(i%3===0)box(x,h+.13,s,2.12,1.39,2.19,0x354753)
 }
 }
 for(let [mat,pool] of sets){
 let mesh=new T.InstancedMesh(pool.geo,mat,pool.m.length);
 pool.m.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,pool.c[i])});
 mesh.castShadow=!lite&&mat!==water&&mat!==skyline&&mat!==floorMat&&mat!==sleepers&&mat!==ties&&mat!==metal&&mat!==tussock&&mat!==rigging;
 mesh.receiveShadow=mat!==rigging;mesh.computeBoundingSphere();group.add(mesh)
 }
 if(journey)bendMeshes(group);scene.add(group);memo.set(idx,group);sets=null
}
function signal(x,s,four=false,localPost=false){
 const g=new T.Group();g.position.set(x,0,-s);scene.add(g);
 const count=four?4:3;
 function part(w,h,d,y,c){let o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c}));o.position.y=y;g.add(o);return o}
 part(.13,5,.15,2.1,0xe1ddd4);part(.6,.9,.6,.05,0x888681);
 part(.54,count*.45+.2,.31,4.15+(count-1)*.225,0x101815);
 const colors=[0xff1923,0xffb622,0x27ff71,0xffb622],lens=[];
 for(let i=0;i<count;i++){
   const y=4.15+i*.45;
   part(.6,.05,.6,y+.21,0x171f1e);
   const bulb=new T.Mesh(new T.SphereGeometry(.156,10,8),new T.MeshBasicMaterial({color:0x162123}));
   bulb.position.set(0,y,.168);g.add(bulb);
   const sprite=new T.Sprite(new T.SpriteMaterial({color:colors[i],map:sunSprite.material.map,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
   sprite.position.set(0,y,.39);sprite.scale.set(2.7,2.7,1);g.add(sprite);
   lens.push({bulb,sprite})
 }
 bendMeshes(g);
 return (aspect,at)=>{
   if(localPost&&at!==undefined){
     // A local post is on the raised suburban alignment. The intercity
     // turnout and station-yard offsets never apply to this pair of roads.
     g.position.set(localLine.road(at)-2.55,level,-at)
   }else if(at!==undefined){
     g.position.z=-at;
     // Fixed posts stand clear of the diverging rails. At a straight
     // through route beside a loop, use the space between the two mains.
     const left=west(at),chosen=lead(at);
     const road=yardAt(at)?.paths[0],clearance=road?Math.abs(road(at)-chosen):0;
     const placeRight=(chosen===0&&left<-.15)||(clearance>.12&&clearance<4.42);
     g.position.x=compact?chosen-2.28:suburban(at)?alignment.postX(at):placeRight?(chosen< -4.36?chosen+2.18:2.18):chosen+x
   }
   g.visible=!!aspect;
   if(!aspect)return;
   const a=aspect==='double'?1:['red','yellow','green'].indexOf(aspect);
   // Sprites are camera-facing and need the same horizontal shift as the mast.
   const d=(g.position.z-cam.position.z)**2;
   lens.forEach(({bulb,sprite},i)=>{
     const on=i===a||i===3&&aspect==='double';
     bulb.material.color.setHex(on?colors[i]:0x23302c);
     sprite.visible=on&&g.position.z<cam.position.z;
     sprite.position.x=bend.value*d/(1+d/92000)
   })
 }
}
const home=signal(-2.18,map(-50)),exit=signal(-7.54,map(852)),distant=signal(-2.2,map(-1035)),main=signal(2.15,map(934));
const routeGate=signal(-2.23,0),blockGates=[signal(-2.23,0),signal(-2.23,0)];
const posts=[],localGate=signal(-24.55,0,true,true),localExit=signal(-24.55,0,true,true);
bendMeshes(scene);
function showSignals(S,distance){
 if(S.local){
   const target=localLine.stops[S.next].s+map(43),previous=localLine.stops[S.next-1].s+map(43);
   localGate(S.vb.signal,target);localExit(S.vb.s>previous?'red':'green',previous);
   routeGate(null);for(const gate of blockGates)gate(null);
   for(const gate of posts)gate(null);
   return
 }
 localGate(null);localExit(null);
 let n=0;
 const supplied=journey&&Array.isArray(S.posts);
 if(supplied){
   routeGate(null);for(const gate of blockGates)gate(null);
   for(const p of S.posts){
     if(!Number.isFinite(p.s)||Math.abs(p.s-map(-1035))<5||Math.abs(p.s-map(-50))<5||Math.abs(p.s-map(934))<5)continue;
     if(!posts[n])posts[n]=signal(-2.23,0,true);
     posts[n++](p.aspect,p.s)
   }
 }
 for(;n<posts.length;n++)posts[n](null);
 if(supplied)return;
 const st=journey?route.station(distance):null;
 if(st){
   const approaching=route.stops?.[S.next]?.code===st.code&&S.vb.s<st.s,
     waiting=st.stop&&(S.done||S.dwell>0)&&Math.abs(st.s-S.vb.s)<15;
   routeGate(waiting||approaching&&st.stop&&S.vb.signal==='red'?'red':'green',st.s+43)
 }else routeGate(null);
 for(let j=0;j<2;j++){
   const at=(Math.floor((distance+160)/1260)+j)*1260;
   if(!journey||Math.abs(at)<2000||route.station(at)||route.bridge(at))blockGates[j](null);
   else blockGates[j](S.vb.signal==='yellow'?'yellow':'green',at)
 }
}
function unload(idx,g){
 scene.remove(g);
 for(const m of g.children)m.isInstancedMesh?m.dispose():m.geometry.dispose();
 if(g.userData.roundel){g.userData.roundel.map.dispose();g.userData.roundel.dispose()}
 for(const mat of g.userData.signs.values()){mat.map.dispose();mat.dispose()}
 memo.delete(idx)
}
let last='';
let lastClimate='';
function climate(weather,dawn){
 const rain=weather==='rain',mist=weather==='haze';
 const key=weather+'/'+Math.round(dawn*30);
 if(lastClimate===key)return;
 lastClimate=key;
 scene.fog.density=rain?.00545:mist?.0078:(lite?.00282:.00198)+dawn*.00038;
 scene.fog.color.setHex(rain?0xa4b8c3:mist?0xe4dfd1:0xdedfd9);
 scene.background.copy(scene.fog.color);
 skytex.offset.x=1.801;
 dome.material.color.setHex(rain?0x94abba:mist?0xdce3ec:0xffffff);
 sunSprite.visible=!rain;sunSprite.material.opacity=mist?.13:.82;
 sun.intensity=rain?.54:mist?1.12:2.5-dawn*.5;
 sun.color.setHex(rain?0xdce6f8:mist?0xffebca:dawn>.5?0xffdda4:0xffefd2);
 hemisphere.intensity=rain?1.95:mist?1.86:1.58;
 hemisphere.color.setHex(rain?0xcfe5ff:0xe1f1ff);
 hemisphere.groundColor.setHex(rain?0x88959f:0xcab9ab);
 rockMat.color.setHex(rain?0x90969f:0xffffff);
 formationMat.color.setHex(rain?0x8d9499:0xffffff);
 metal.specular.setHex(rain?0xe1f1ff:0x939495);metal.shininess=rain?22:56;
 water.color.setHex(rain?0x829aaa:0xffffff)
}
function render(f){
 climate(f.weather,f.state.journey?clamp(1-f.state.t/5900,0,1):.38);
 water.map.offset.x=(f.state.t*.003)%1;
 const {eye,aim,state:S,view,active}=f;let distance=-eye[2],index=Math.floor(distance/chunk),side=aim[2]<eye[2]?1:-1;
 const routeMode=!!(S.journey&&route);
 if(routeMode!==journey||localJourney!==!!S.local||sixLine!==alignment?.sixLine){
   for(const [idx,g]of memo)unload(idx,g);
   last='';journey=routeMode;localJourney=!!S.local;sixLine=alignment?.sixLine;prepareYards()
 }
 bend.value=easement(distance);
 const orbit=view==='orbit';
 let key=index+'/'+(orbit?'orbit':side);
 if(key!==last){
   last=key;let activeChunks=new Set();
   for(let i=orbit?-3:-2;i<=(orbit||lite?3:4);i++){
    let idx=index+side*i;activeChunks.add(idx);if(!memo.has(idx))build(idx)
   }
   for(let [idx,g] of memo){
     g.visible=activeChunks.has(idx);
     if(g.visible)for(const obj of g.children){
       if(obj.material===sleepers||obj.material===tussock)obj.visible=Math.abs(idx-index)<=(lite?1:2)
     }
     if(!g.visible&&Math.abs(idx-index)>6)unload(idx,g)
   }
 }
 const rearVB=view==='cab'&&active==='vb'&&Math.abs(eye[0]-lead(S.vb.s))>1.72&&aim[2]>eye[2];
 vb.group.visible=gj.group.visible=!S.local;
 if(S.local){if(!playerLocal){playerLocal=createTrain('emu',12,lite,true);bendMeshes(playerLocal.group);scene.add(playerLocal.group)}playerLocal.group.visible=true;playerLocal.setPantograph(f.pantograph??1);playerLocal.setDoors(f.stationOps?.door||0);playerLocal.update(S.vb.s,localLine.road,view==='cab'||view==='side',distance,1,level,S.vb.v,f.inside)}else if(playerLocal)playerLocal.group.visible=false;
 vb.setPantograph(f.pantograph??1);vb.setDoors(f.stationOps?.door||0);
 vb.update(S.vb.s,lead,!rearVB&&(view==='cab'||view==='side')&&active==='vb',distance,1,0,S.vb.v,f.inside&&active==='vb');
 const lookingBack=view==='cab'&&active==='gj'&&eye[0]-loopX(S.gj.s)>1.75&&aim[2]>eye[2];
 gj.update(S.gj.s,loopX,!lookingBack&&(view==='cab'||view==='side')&&active==='gj',distance,1,0,S.gj.v,f.inside&&active==='gj');
 for(const train of guestStock.values())train.group.visible=false;
 for(const actor of f.traffic||[]){
    if(!Number.isFinite(actor.s))continue;
    if(actor.id.startsWith('dfc')&&outskirts(actor.s)==='none')continue;
    if(Math.abs(actor.s-distance)>1150+actor.length)continue;
    const stockKey=actor.id+'/'+actor.kind+'/'+actor.count;
    let train=guestStock.get(stockKey);
    if(!train){
      train=createTrain(actor.kind,actor.count,lite,false,actor);
      bendMeshes(train.group);scene.add(train.group);guestStock.set(stockKey,train)
    }
    train.group.visible=true;
    const regional=!actor.id.startsWith('dfc'),layout=regional?(compact?((actor.id==='up'||actor.id==='expressUp')?(s=>suburban(s)&&actor.family==='express'?alignment.upExpress(s):up(s)):actor.id==='expressDown'?lead:actor.id==='fastDown'?mainX:up):(window.runningPath?.(actor)||up)):actor.id==='dfcDown'?fd:fu;
    train.update(actor.s,layout,false,distance,actor.dir,regional?0:level,actor.v)
 }
 lightTrack(S,active,f.light,eye);
 const actors=compact?compact.boarding(f.stationOps,S.vb.s,S.local?localLine.road:lead,S.local):window.boardingActors?.(f.stationOps,S.vb.s,S.local?localLine.road:lead,-1,S.local)||[];animateWalkers(actors,eye);if(passengers.length)facePassengers(eye,distance,actors);
 cam.position.fromArray(eye);cam.lookAt(...aim);cam.fov=f.fov;
 cam.near=view==='portrait'?2:.15;cam.updateProjectionMatrix();
 sun.position.set(80,48,-distance-64);sun.target.position.set(7,0,-distance-13);
 dome.position.set(eye[0],skysource?453:529,eye[2]);sunSprite.position.set(eye[0]+470,155,eye[2]-720);
 showSignals(S,distance);
 main('green');home(S.cleared?'green':'red');distant(S.cleared?'green':'yellow');exit(S.released?'green':'red');
 rdr.render(scene,cam)
}
let baseRatio=1,appliedRatio=1,viewW=1,viewH=1;
return {render,
  resize(w,h,dpr){viewW=w;viewH=h;baseRatio=dpr;appliedRatio=dpr;cam.aspect=w/h;cam.updateProjectionMatrix();rdr.setPixelRatio(dpr);rdr.setSize(w,h,false)},
  setMotionBudget(q){const next=baseRatio*Math.max(.62,Math.sqrt(q));if(Math.abs(next-appliedRatio)>=.10){appliedRatio=next;rdr.setPixelRatio(next);rdr.setSize(viewW,viewH,false)}},
  dispose(){
  scene.traverse(m=>{
    if(m.isInstancedMesh)m.dispose();
    if(m.geometry)m.geometry.dispose();
    if(m.material){m.material.map?.dispose();m.material.dispose()}
  });
  for(const mat of [apartments,glassTower,water,skyline,formationMat,...homes])if(mat){mat.map.dispose();mat.dispose()}
  sun.shadow.dispose();rdr.dispose()
}}
}
