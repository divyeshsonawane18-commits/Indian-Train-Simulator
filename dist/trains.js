/* RailPilot. Original rolling stock, built locally from lofted shells and panel atlases.
 * The train's nose is at distance front, in metres. Track returns lateral displacement. */
(function(){
'use strict';
const T=THREE, atlasWidth=2048, atlasHeight=512;
const white=0xf8faf8, cream=0xe9e3cd, steel=0x97a3ad, dark=0x26313d, tyre=0x222831,
  silver=0xc3cbd1, black=0x141821, blue=0x134ca2, deep=0x0d3163, orange=0xd94b21,
  red=0xd53532, brass=0xd09e59, yellow=0xebad36, glass=0x193956, rubber=0x11171d;
const palette=new Map();
function rgb(c){
  if(!palette.has(c)) palette.set(c,new T.Color(c).toArray());
  return palette.get(c);
}
const boxes=[
  [0xa84029,0x2e5663],[0xbd6538,0x48688f],[0x28827c,0xc2c4bc],[0x304d76,0xac3a27],
  [0xb6afa5,0x9b542e],[0x963731,0xe8b558],[0x344e63,0x9e4545],[0x336a8a,0x609689]
];
// Each station across a cab is [photographic row, inset from image centre,
// height above rail, centre-line setback, extra setback around the cheeks,
// half-width in metres]. The nose and cab sides are one watertight surface
// built once for both the perspective CPU renderer and Three.js.
const CabSkin=(()=>{
 const profiles={
  cab:{cx:627,end:3.70,top:4.115,image:'bullet',rows:[
   [53,123,4.112,3.23,.06,.56],[74,196,4.068,3.02,.14,.86],
   [114,257,3.978,2.84,.22,1.115],[162,342,3.85,2.66,.34,1.31],
   [218,402,3.68,2.42,.48,1.458],[284,440,3.49,2.17,.56,1.539],
   [363,464,3.24,1.89,.66,1.579],[540,468,2.692,1.257,.79,1.606],
   [660,472,2.306,.835,.89,1.619],[737,473,2.078,.61,.89,1.621],
   [801,474,1.885,.375,.92,1.625],[868,472,1.659,.18,.98,1.625],
   [940,468,1.428,.07,1.04,1.614],[1035,456,1.132,.032,1.02,1.597],
   [1124,438,.86,.068,.92,1.575],[1190,415,.655,.177,.84,1.524],
   [1206,406,.61,.303,.79,1.507],[1231,392,.50,.4,.755,1.459],[1237,371,.465,.47,.72,1.392]
  ]},
  local:{cx:627,end:1.51,top:4.046,image:'bombay',rows:[
   [82,268,4.04,1.23,.092,.84],[95,438,4.005,1.17,.13,1.27],
   [119,499,3.94,1.087,.162,1.403],[156,547,3.834,1.004,.18,1.528],
   [201,574,3.7,.921,.207,1.582],[255,585,3.54,.849,.21,1.598],
   [354,593,3.213,.724,.211,1.615],[596,601,2.425,.417,.199,1.623],
   [668,602,2.205,.346,.182,1.624],[740,602,1.985,.334,.153,1.627],
   [778,599,1.87,.341,.155,1.627],[811,598,1.771,.362,.15,1.628],
   [836,596,1.688,.367,.133,1.629],[864,596,1.56,.371,.132,1.627],
   [896,577,1.464,.368,.086,1.593],[910,574,1.406,.357,.082,1.575],
   [938,574,1.29,.347,.07,1.565],[971,574,1.165,.35,.079,1.56],[990,574,1.098,.348,.078,1.555],
   [1055,539,.89,.286,.063,1.475],[1171,531,.432,.234,.041,1.416],
   [1236,455,.192,.173,.025,1.246]
  ]},
  wap:{cx:375,end:.78,top:4.045,image:'western',rows:[
   [44,109,4.04,.59,.05,.56],[62,193,3.973,.548,.079,.939],
   [110,301,3.78,.478,.101,1.47],[142,327,3.654,.439,.102,1.571],
   [341,335,2.86,.389,.09,1.605],[463,339,2.39,.363,.075,1.621],
   [539,340,2.09,.346,.069,1.628],[665,339,1.582,.327,.059,1.627],
   [702,344,1.45,.31,.052,1.62],[749,326,1.217,.301,.065,1.601],[800,326,1.036,.298,.073,1.564],
   [876,313,.717,.268,.058,1.53],[959,300,.363,.207,.055,1.46],
   [989,270,.215,.204,.04,1.33]
  ]}
 };
 const images={},models=new Map(),plates=new Map(),meshes=new Map(),mats=new Map();
 const load=loader=>Promise.all(['vb-front.webp','wr-5006.webp','gj-stock.webp','vb-side.webp'].map(loader)).then(([bullet,bombay,western,side])=>{
   Object.assign(images,{bullet,bombay,western,side});
 });
 function available(type){return !!images[profiles[type]?.image]}
 function key(type,actor,tail){
   if(type!=='local')return type+(tail?'-end':'');
   return type+(actor?.dir<0?'-up':'')+(/fast/i.test(actor?.id||'')||actor?.id==='up'?'-fast':'')+(tail?'-end':'')
 }
 function plate(type,actor,tail){
   const k=key(type,actor,tail);
   if(plates.has(k))return plates.get(k);
   const img=images[profiles[type].image],c=document.createElement('canvas');
   c.width=type==='wap'?738:1254;c.height=type==='wap'?1024:1254;
   const g=c.getContext('2d');
   g.drawImage(img,0,0);
   function led(x,y,w,h,str){
     g.fillStyle='#18191c';g.fillRect(x,y,w,h);
     g.fillStyle='#ffb044';g.shadowBlur=6;g.shadowColor='#ef701e';
     g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.round(h*.84)+'px monospace';
     g.fillText(str,x+w/2,y+h*.51,w-11);g.shadowBlur=0;
     g.fillStyle='#16141787';for(let u=x+2;u<x+w;u+=4)g.fillRect(u,y,1,h);
     for(let v=y+3;v<y+h;v+=4)g.fillRect(x,v,w,1)
   }
   if(type==='cab'){
     led(492,206,275,53,tail?'20901':'GANDHINAGAR');
     // The unoccupied left margin holds a UV island for the fibreglass sides.
     // This keeps the mid-height pinstripe level and the skirt continuous.
     const sheen=g.createLinearGradient(0,40,0,1245);
     for(const [y,c] of [[0,'#aeb6bf'],[.2,'#eeeef0'],[.51,'#e3e3e0'],[.65,'#f7f6f1'],[.81,'#e2ded7'],[1,'#777772']])sheen.addColorStop(y,c);
     g.fillStyle=sheen;g.fillRect(0,0,139,1254);
     g.fillStyle='#1e376f';g.beginPath();g.moveTo(1,781);g.lineTo(138,887);g.lineTo(138,910);g.lineTo(1,804);g.fill();
     g.fillStyle='#1e3c6c';g.fillRect(0,1066,139,188);
     g.fillStyle='#828990';g.fillRect(0,1207,139,6);
     g.fillStyle='#3b485d80';g.fillRect(124,232,1,834);
     g.fillStyle='#ffffff8c';g.fillRect(125,232,1,834);
     for(const y of [1027,942]){
       g.fillStyle='#62646980';g.fillRect(88,y,24,2);
       g.fillStyle='#fff7ec';g.fillRect(88,y+2,24,2)
     }
     for(const x of [88,112]){g.fillStyle='#504f4f6e';g.fillRect(x,943,.8,84)}
     g.fillStyle='#a4a098';g.fillRect(104,951,4,7);
   }
   if(type==='local'){
     if(k.includes('-up'))led(170,195,358,43,'CHURCHGATE');
     if(k.includes('-fast'))led(734,195,355,43,'FAST');
     if(tail){
       g.strokeStyle='#ffae47';g.lineWidth=14;g.lineCap='round';
       for(const a of [-1,1]){g.beginPath();g.moveTo(629+a*60,694);g.lineTo(629-a*60,750);g.stroke()}
     }
   }
   if(tail&&type!=='wap'){
     const y=type==='local'?704:776;
     for(const x of type==='local'?[302,945]:[314,953]){
       g.shadowColor='#ff1200';g.shadowBlur=31;g.fillStyle='#ef2416';g.beginPath();g.arc(x,y,16,0,2*Math.PI);g.fill();
       g.fillStyle='#ffbd9f';g.beginPath();g.arc(x-2,y-3,7,0,2*Math.PI);g.fill()
     }
   }
   plates.set(k,c);return c
 }
 function model(type){
   if(models.has(type))return models.get(type);
   const {cx,end,top,rows}=profiles[type],vb=type==='cab',emu=type==='local';
   const pos=[],uv=[],index=[],shade=[],parts=[];
   function vertex(x,y,z,u,v,l=1){
     const n=pos.length/3;
     pos.push(x,y,z);uv.push(u,v);shade.push(l);return n
   }
   const sheet=(a,b,c,d)=>index.push(a,b,c,a,c,d);
   const width=y=>y>3.65?1.632-.46*Math.pow((y-3.65)/(top-3.65),2.3):y>=1.15?1.631:y>.52?1.55:1.424;
   const cols=24;
   // Face projection wraps toward the side seams. The windscreen is on
   // a different rake to the crash nose, apron and underside.
   for(let j=0;j<rows.length;j++){
     const [v,r,y,z,s,w]=rows[j],line=[];
     for(let i=0;i<=cols;i++){
       const t=(i-cols/2)/(cols/2),a=Math.abs(t);
       const b=vb?.29*a*a+.71*a**5:a**6;
       let out=0;
       if(!vb){
         // Pressed front apron, projecting buffer discs and exposed draw hook.
         const u=cx+r*t;
         const [l,h,k,d]=emu?[241,1009,938,73]:[132,618,753,63];
         const radius=Math.min(Math.hypot(u-l,v-k),Math.hypot(u-h,v-k));
         out=Math.max(0,1-(radius/(d*1.45))**3)*.214;
         if(Math.abs(t)<.169&&Math.abs(v-k)<d)out=.245;
       }
       line.push(vertex(-w*t,y,Math.max(.024,z+s*b-out),cx+r*t,v,1-.087*b));
       if(j&&i){
         const q=line[i];sheet(q-cols-2,q-cols-1,q,q-1)
       }
     }
     parts.push(line);
   }
   // Return each cheek to the side skin using a narrow strip of paint
   // sampled from the same row. Seams and creases agree in both views.
   for(const hand of [-1,1]){
     let prev;
     for(let j=0;j<rows.length;j++){
       const [v,r,y,z,s,w]=rows[j],xe=width(y),near=parts[j][hand===1?0:cols];
       const u=cx-hand*(r-7),edge=vertex(xe*hand,y,end+.014,vb?131:u+hand*12,v,hand===1?.94:.88);
       const seam=vb?vertex(hand*w,y,z+s,5,v,.98):near;
       if(prev)sheet(prev[0],seam,edge,prev[1]);
       prev=[seam,edge]
     }
   }
   for(const j of [0,rows.length-1]){
     const [v,r,y]=rows[j],a=parts[j];
     for(let i=1;i<=cols;i++){
       const back=n=>vertex((1-2*n/cols)*width(y),y,end+.014,cx+(2*n/cols-1)*r,v+1,.87);
       sheet(a[i-1],a[i],back(i),back(i-1))
     }
   }
   if(vb){
     // Inset cab quarter lights sweep behind the main screen.
     for(const side of [-1,1]){
       const pane=(tint,l,clip)=>{
         const a=[[1.828+clip,2.284+l,410,531],[3.482-clip,2.284+l,797,531],[3.482-clip,3.402-l,797,309],[2.894+clip,3.402-l,410,309]];
         const ids=a.map(([z,y,u,v])=>vertex(side*(1.637+l*.11),y,z,u,v,tint));
         sheet(...ids)
       };
       pane(.22,.064,.076);pane(.82,.123,.16);
     }
   }
   const data={pos,uv,index,shade};
   models.set(type,data);return data
 }
 function mesh(type,actor,tail){
   const id=key(type,actor,tail),image=plate(type,actor,tail);
   if(!meshes.has(type)){
     const {pos,uv,index,shade}=model(type);
     const geom=new T.BufferGeometry();
     geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     geom.setAttribute('color',new T.Float32BufferAttribute(shade.flatMap(n=>[n,n,n]),3));
     geom.setAttribute('uv',new T.Float32BufferAttribute(uv.map((v,i)=>i%2?1-v/image.height:v/image.width),2));
     geom.setIndex(index);geom.computeVertexNormals();geom.computeBoundingSphere();meshes.set(type,geom)
   }
   if(!mats.has(id)){
     const tx=new T.CanvasTexture(image);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
     mats.set(id,new T.MeshPhongMaterial({map:tx,side:T.DoubleSide,vertexColors:true,shininess:30,specular:0x11151b}))
   }
   const item=new T.Mesh(meshes.get(type),mats.get(id));item.name='front-'+type;
   item.receiveShadow=true;item.castShadow=true;return item
 }
 return {profiles,load,available,model,plate,mesh,images}
})();
window.CabSkin=CabSkin;

// Original photographic plates. Each side is constructed from the window,
// sill and jamb regions, so both ends and every entrance fit the 22 m car.
// A missing texture must not stop a drive on a slow/mobile connection.
const WR=(()=>{
 const doors=[5.08,11.03,16.99],half=.86;
 const left=5,right=2043,pitch=(right-left)/21.72;
 const toUV=z=>left+(z-.14)*pitch;
 let body=null,front=null;
 const load=src=>new Promise(resolve=>{
   if(typeof Image==='undefined'){resolve(null);return}
   const im=new Image();
   const timeout=setTimeout(()=>resolve(null),6500);
   const finish=image=>{clearTimeout(timeout);resolve(image)};
   im.onload=()=>finish(im);im.onerror=()=>finish(null);im.src=src;
 });
 window.rollingStockReady=Promise.all([load('wr-coach.webp'),load('wr-cab.webp'),CabSkin.load(load)]).then(([side,face])=>{
   body=side;front=face;
 });
 function drawSide(g,type,closed){
   const local=type==='local',first=local?(CabSkin.images.bombay?226:146):0,last=local?2048-first:2048;
   const section=(sx,sw,x,w)=>g.drawImage(body,sx,1,sw,510,x,0,w,251);
   const patch=(sx,sy,sw,sh,x,y,w,h)=>g.drawImage(body,sx,sy,sw,sh,x,y,w,h);
   const label=(name,x,y,font,colour)=>{
     g.fillStyle=colour;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(name,x,y);
   };
   // Use genuine edges, rubber beads, seals and mesh in each window bay.
   // Offset shade heights and align the real metal slats on their guides.
   function windows(a,b,group){
      const count=(group===0||group===3)&&!local?3:group===0||group===3?2:4;
      const step=(b-a)/count;
      for(let i=0;i<count;i++){
        const x=a+step*i;
        const source=(group+i)%2===1?[286,254]:[1053,244];
        section(source[0],source[1],x,step+.6);
        const level=(group*7+i*3+(local?4:2))%8;
        if(level!==2){
          const pane=x+step*(source[0]===286?.164:.113),w=step*(source[0]===286?.726:.75);
          const bottom=38+level*12;
          patch(328,63,180,5,pane,31,w,5);
          for(let y=35;y<bottom-1;y+=5){
            const h=Math.min(5,bottom-y);
            patch(329,99,179,2*h,pane,y,w,h);
          }
          patch(328,164,181,21,pane,bottom-3,w,10);
          if(bottom<87)patch(330,184,179,95,pane,bottom+7,w,103-bottom);
        }
        // Keep the belt continuous behind the train reporting marks.
        patch(25,395,204,92,x,192,step+.6,48);
      }
      const mid=(a+b)/2;
      if(group===1||group===2){
        label(group===1?'WESTERN  RAILWAY':'पश्चिम रेलवे',mid,176,'bold 12px sans-serif','#3e3831');
        label(group===1?'WR':'पश्चिम रेलवे',mid,216,group===1?'bold 43px Arial':'bold 25px sans-serif','#f5f1e8');
      }else{
        label('WR',mid,216,'bold 42px Arial','#f4efea');
        label(local&&CabSkin.images.bombay?'5006 A':local?'6089 A':'प. रे.     WR',mid,176,'bold 14px Arial','#383430');
      }
   }
   section(5,21,0,2048);
   let a=first;
   for(let n=0;n<3;n++){
     const x=toUV(doors[n]),r=half*pitch;
     const l=x-r,t=x+r;
     windows(a,l-48,n);
     section(530,100,l-48,48.5);
     section(630,330,l,2*r+.5);
     section(960,99,t,48.5);
     if(closed)patch(633,539,325,466,l,12.5,2*r,229.4);
     a=t+48;
   }
   windows(a,last,3);
   if(local){
     for(const end of [0,1]){
       // Driver's private entrance and an inset quarter light at each
       // vestibule. The front pillar is masked by the tapered cheek.
       const x=end?last:first-94;
       section(17,8,x,94);
       const xx=x+11;
       g.strokeStyle='#393732b8';g.lineWidth=1.3;g.strokeRect(xx,13,60,227);
       g.fillStyle='#1d2b36';g.fillRect(xx+6,26,48,107);
       patch(188,184,62,111,xx+9,28,42,70);
       for(let i=0;i<7;i++){
         g.fillStyle=i%2?'#888379':'#beb9ad';g.fillRect(xx+9,98+i*4.5,42,4.5)
       }
       g.fillStyle='#b0aca3';g.fillRect(xx+49,143,4,22);
       g.fillStyle='#454540';g.fillRect(xx+53,143,2,22);
     }
   }
   const shade=g.createLinearGradient(0,0,0,249);
   [[0,.38],[.04,.11],[.2,0],[.63,0],[.96,.09],[1,.36]].forEach(([p,v])=>shade.addColorStop(p,'rgba(28,22,18,'+v+')'));
   g.fillStyle=shade;g.fillRect(0,0,2048,252);
   // One shared pair of leaves in the free part of the atlas. GPU and
   // software paths trim at each outer pocket rather than squeezing panes.
   patch(633,539,325,466,1408,258,174,248);
 }
 // The painted shell and coupler use the same native drawing coordinates.
 // Lighting and readouts are layered on the original plate at load time.
 function face(g,w,h,tail,up,fast,clip=true){
   if(!front)return false;
   g.save();g.scale(w/1170,h/1246);g.translate(-40,0);
   if(clip){
     g.beginPath();g.moveTo(40,708);g.lineTo(78,263);
     g.quadraticCurveTo(116,111,202,96);g.lineTo(272,73);
     g.lineTo(257,40);g.quadraticCurveTo(275,-19,306,29);
     g.lineTo(308,69);g.lineTo(465,31);g.lineTo(617,23);g.lineTo(780,31);g.lineTo(946,65);
     g.lineTo(948,29);g.quadraticCurveTo(970,-17,995,27);g.lineTo(993,71);
     g.lineTo(1052,91);g.quadraticCurveTo(1138,115,1170,276);
     g.lineTo(1207,725);g.lineTo(1202,940);g.lineTo(1144,974);g.lineTo(1144,1030);
     g.lineTo(1110,1033);g.lineTo(1110,1199);g.lineTo(1040,1240);
     g.lineTo(199,1240);g.lineTo(135,1202);g.lineTo(135,1032);
     g.lineTo(98,1031);g.lineTo(96,971);g.lineTo(41,944);g.closePath();g.clip();
   }
   g.drawImage(front,0,0);
   const sign=(x,name)=>{
     g.fillStyle='#2d2e34';g.fillRect(x-166,200,332,48);
     g.font='bold 49px monospace';g.textAlign='center';g.textBaseline='middle';
     g.fillStyle='#ffb660';g.shadowBlur=5;g.shadowColor='#f49037';
     g.fillText(name,x,224,308);g.shadowBlur=0;
   };
   if(up)sign(374,'CHURCHGATE');
   if(fast)sign(885,'FAST');
   if(tail){
     for(const x of [183,1059]){
       g.fillStyle='#c42d20';g.shadowColor='#ff1024';g.shadowBlur=18;
       g.beginPath();g.arc(x,758,33,0,Math.PI*2);g.fill();
     }
   }
   g.restore();return true;
 }
 return {doors,half,toUV,drawSide,face,get body(){return body},get front(){return front}};
})();
window.WRStock=WR;
// Measure both entrances from their end of the printed bodyside.
// Opposite side lettering remains readable, including on the reversed cab.
function vestibules(cab){
 const a=cab?3.70:.14,b=23.86,margin=cab?1.72:1.22;
 const px=2038/(b-a);
 return [a+margin,b-margin].map((z,i)=>({
   z,centre:5+(z-a)*px,half:.59*px,travel:i?-1.19:1.19
 }))
}
window.vbVestibules=vestibules;
// Lay out the blue power doors from their model-space centres. The first
// vehicle has a cab and shorter saloon, the intermediate cars have full bays.
function bodyside(g,type,fill,text,flag,round){
 const cab=type==='cab',vb=cab||type==='vb',img=vb?CabSkin.images.side:CabSkin.images.western;
 const slice=(x,y,w,h,a,b,top=0,height=252)=>g.drawImage(img,x,y,w,h,a,top,b-a+.24,height);
 if(vb){
   const [{centre:start,half:edge},{centre:end}]=vestibules(cab);
   // Sills, continuous blue waist line and pressed door recesses.
   slice(263,0,70,505,0,2048);
   slice(179,8,72,494,0,2048,5,245);
   for(const z of [start,end]){
     slice(581,511,55,510,z-edge-44,z-edge);
     slice(900,511,46,510,z+edge,z+edge+44);
     slice(638,511,261,510,z-edge,z+edge);
     fill(z-edge+2,245,2*edge-4,2,'#e7bb49')
   }
   const a=start+edge+54,b=end-edge-54;
   // Vary the reflection pattern across three groups of windows.
   const cells=cab?9:12,gap=(b-a)/cells;
   g.save();g.beginPath();
   g.moveTo(a,58);g.arcTo(a,47,b,47,12);g.arcTo(b,47,b,160,12);
   g.arcTo(b,160,a,160,12);g.arcTo(a,160,a,47,12);g.closePath();g.clip();
   const l=[3,403,783,1158,1533];
   for(let i=0;i<cells;i++){
     const n=i%4,x=a+gap*i;
     if(i===3||i===8)slice(1221,614,307,217,x,x+gap,47,113);
     else slice(l[n],96,l[n+1]-l[n],224,x,x+gap,47,113);
     fill(x,47,2,113,'#101416');fill(x+2,47,1,113,'#9eb2bd66');
     if(i%5===1)fill(x,47,gap,113,'#17121731')
   }
   g.restore();
   if(cab){
     fill(0,10,107,160,'#edecea');fill(1941,10,107,160,'#edecea');
     flag(1984,37,46,26);text('ICF',2007,117,21,'#172d59');text('WR',2007,143,16,'#20324b');
     flag(18,37,46,26);
     text('ICF',41,117,21,'#172d59');
     text('WR',41,143,16,'#20324b')
   }
   const m=(a+b)/2;
   text('वंदे भारत',a+118,179,24,'#0d3374');
   text('VANDE BHARAT EXPRESS',a+118,222,15,'#20356c');
   text('INDIAN RAILWAYS',b-120,178,18,'#162e5d');
   text('पश्चिम रेलवे     WR',b-116,221,15,'#193667');
   flag(a+39,19,41,22);
   // Current white/blue chair-car identity: flush door control, coach
   // designation, camera housings, sill and maintenance-panel markings.
   for(const z of [start,end]){
     round(z+edge+12,113,13,20,3,'#414f58');
     round(z+edge+15,116,7,7,3,'#8adea5');
     fill(z-edge-26,211,18,2,'#7a8790');
     text('DOOR',z-edge-19,207,8,'#243957');
     fill(z-edge+8,244,2*edge-16,3,'#e3bb4f');
   }
   text('AC CHAIR CAR',b-120,200,12,'#193667','bold');
   round(m-96,10,192,29,4,'#22282f');
   text('20901   GNC',m,25,19,'#ffbd52','bold','monospace');
   for(const x of [start+edge+18,end-edge-19]){
     round(x-14,52,28,36,2,'#182d58');text('CC',x,70,15,'#fdedce')
   }
   // A recessed vestibule, stored at native scale in unused atlas space.
   slice(1209,625,221,181,102,216,279,200);
   fill(100,271,119,216,'#050e1a80');fill(111,275,98,7,'#ffedc9');
   for(const x of [114,202]){fill(x,290,3,170,'#828c91');fill(x+1,296,1,150,'#e4e6e2')}
   fill(115,453,87,11,'#646764');fill(115,457,87,2,'#bfad83')
 }else{
   slice(743,3,790,505,0,2048);
   const a=181,b=1868,step=(b-a)/13;
   for(let i=0;i<13;i++){
     const x=a+i*step;
     slice(i%2?1140:742,1,394,508,x,x+step);
     if(i%5===2)fill(x+13,61,step-27,87,'#382a221a')
   }
   for(const z of [106,1940]){
     slice(994,515,310,506,z-82,z+82);
     fill(z-46,243,91,5,'#d2c1ac')
   }
   round(715,17,618,29,3,'#e3b63c');text('MUMBAI CENTRAL     GUJARAT EXPRESS     AHMEDABAD',1024,32,20,'#492c1a');
   text('WR  214052',307,33,18,'#ffe9cb');text('AC CHAIR CAR',1686,32,19,'#f4e4b7');
   for(const x of [167,1859]){fill(x,56,22,38,'#e2b43c');text('C',x+11,66,16,'#372520');text('2',x+11,84,16,'#372520')}
 }
}

function drawAtlas(type,lite,canvasOnly=false,closed=false,firstClass=false){
  const emu=type==='emu'||type==='local',wag=type==='wag',container=type[0]==='c'&&type!=='cab';
  const vb=type==='vb'||type==='cab', cab=type==='cab', loco=type==='wap';
  const cv=document.createElement('canvas'),s=(lite&&!(emu&&WR.body)&&!vb&&type!=='gj'&&!loco?.5:1)*(container?.5:1);
  cv.width=atlasWidth*s;cv.height=atlasHeight*s;
  const g=cv.getContext('2d');
  g.scale(s,s);
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function round(x,y,w,h,r,c){
    g.fillStyle=c;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);
    g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill();
  }
  function gradient(y0,y1,colors){
    const grad=g.createLinearGradient(0,y0,0,y1);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad;
  }
  function text(str,x,y,size,c,style='bold',font='Arial,sans-serif'){
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font=style+' '+size+'px '+font;g.fillText(str,x,y);
  }
  function flag(x,y,w,h){
    fill(x,y,w,h,'#fff');fill(x,y,w,h*.33,'#f97d2c');fill(x,y+h*.67,w,h*.33,'#369145');
    g.lineWidth=1.2;g.strokeStyle='#112f80';g.beginPath();g.arc(x+w*.5,y+h*.5,h*.14,0,2*Math.PI);g.stroke();
  }
  let seed=6761;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function windowPane(x,y,w,h,i){
    round(x-3,y-3,w+6,h+6,11,'#727881');
    round(x-2,y-2,w+4,h+4,10,'#0d1922');
    round(x+3,y+3,w-6,h-6,7,gradient(y,y+h,['#163246','#52768b','#1d394b','#142534']));
    g.save();g.clip();
    const drape=vb?'rgba(156,197,226,.19)':'rgba(112,156,185,.58)';
    for(let k=0;k<(i%3===1?10:3);k++){
      fill(x+4+k*2.5,y+3,1.7,h-4,drape);fill(x+w-6-k*1.5,y+3,1,h-4,drape);
    }
    if(w>60){
      for(let j=0;j<3;j++){
        const xd=x+(j+.6)*w/3, yd=y+h*(.72-rnd()*.16);
        round(xd-10,yd+7,25,h,9,'rgba(10,23,41,.55)');
        if(rnd()<.64){round(xd-5,yd-4,12,15,6,'#122739');}
      }
      fill(x+7,y+8,w-14,3,'rgba(255,238,190,.27)');
    }
    g.transform(1,0,-.35,1,0,0);fill(x+y*.35+w*.35,y,w*.19,h,'rgba(220,244,255,.105)');
    fill(x+y*.35+w*.59,y,w*.05,h,'rgba(220,244,255,.08)');g.restore();
  }
  function grille(x,y,w,h,shade){
    fill(x-3,y-3,w+6,h+6,'#8a877f');fill(x,y,w,h,'#2c3437');
    for(let k=0;k<h-2;k+=5){fill(x,y+k,w,2.5,shade);fill(x,y+k,w,.7,'#f1f0e3');}
    for(let j=20;j<w;j+=36) fill(x+j,y,2,h,'#988f7f');
  }
  function door(x,w,isLoco){
    const c=wag?'#135599':vb?'#1655a6':isLoco?'#e8e1c7':'#b92422';
    round(x-2,10,w+4,241,5,'#252e39');round(x,12,w,236,4,c);
    windowPane(x+w*.24,42,w*.52,82,0);
    if(isLoco) fill(x,140,w,29,'#dd542a');
    fill(x+8,135,6,15,'#3b4351');fill(x+9,136,3,14,'#d6dee6');
    fill(x+1,241,w-2,4,'#deba69');
    if(!vb) for(const xx of [x-11,x+w+7]){fill(xx,90,5,146,'#625d54');fill(xx,90,3,146,'#e5e3d9');}
    if(vb){fill(x+w*.52,133,9,14,'#243446');round(x+w*.52+2,136,5,5,2,'#95e099');}
  }
  fill(0,0,2048,512,'#ffffff');
  if(container){
    const names=['WESTERN','TRANS INDIA','CARGO','CONTAINER','INDIA RAIL','FREIGHT','PORTLINE','IMX'];
    const id=Number(type.slice(1));
    for(let k=0;k<2;k++){
      g.save();g.translate(0,k*254);
      const bg='#'+boxes[id][k].toString(16).padStart(6,'0');
      fill(0,0,1998,248,bg);
      for(let x=8;x<1984;x+=32){
        fill(x,0,13,250,'#14141438');fill(x+14,0,5,250,'#f9f4e02f');
        fill(x+19,0,4,250,'#f9f4e012');
      }
      fill(0,0,2000,250,gradient(0,250,['#1313134f','#f3f3e21f','#0000001a','#18110960']));
      fill(0,4,2000,4,'#fff0ce59');fill(0,237,2000,7,'#1919134f');
      fill(54,30,23,12,'#efdb52');fill(1904,30,23,12,'#efdb52');
      const ink=boxes[id][k]>0xb6aaa0?'#243649dd':'#fffde4bf';
      text(names[(id+k*3)%8],1000,122,119,ink,'900');
      text('IN '+(340472+id*1235+k*4768),1759,64,27,ink);
      g.restore();
    }
  }else if(emu&&WR.body){
    WR.drawSide(g,type,closed);
    // Red diagonals identify selected first-class entrances. Keep the
    // timing, opening width and platform-side controls identical.
    if(firstClass)for(const centre of WR.doors){
      const at=WR.toUV(centre);
      for(const side of [-1,1]){
        const x=at+side*105-23;
        g.save();g.beginPath();g.rect(x,6,46,54);g.clip();fill(x,6,46,54,'#f8f4ee');
        g.lineWidth=6;g.strokeStyle='#b6212c';
        for(let j=-60;j<55;j+=13){
          g.beginPath();g.moveTo(x+j,5);g.lineTo(x+j+55,62);g.stroke()
        }
        g.restore();fill(x,60,46,23,'#f4f1e9');text('I',x+23,72,17,'#3a3532');
      }
    }
  }else if(emu){
    // Non-AC WR suburban car. Three recessed entrances, sloping magenta
    // paint, ribbed window shutters, standing commuters and grab rails.
    const body=gradient(0,250,['#a9a7a8','#f2f3ec','#e9ecea','#f6f5ef','#c2bfbd']);
    const magenta=gradient(0,250,['#7f1643','#b81c61','#b72164','#ae1a5b','#92194b']);
    const paint='#3c434a';
    fill(0,0,2048,252,body);
    fill(0,6,2048,9,magenta);fill(0,158,2048,67,magenta);
    fill(0,224,2048,3,'#941449'); fill(0,238,2048,12,'#625c59');
    for(let group=0;group<4;group++){
      const left=41+group*555;
      for(let k=0;k<3;k++){
        const x=left+109*k;
        windowPane(x,39,92,101,k+group);
        const shade=(group*3+k*7)%9;
        for(let b=0;b<shade;b++)fill(x+2,40+b*6,88,5,'#967e6f');
        for(let b=0;b<11;b++)fill(x+2,44+b*9,88,1.8,'#a1b2b9');
        fill(x+6,84,79,4,'#aba493');
      }
      text(group%2?'WESTERN RAILWAY':'6089  '+(type==='local'?'A':'C'),left+156,26,17,paint,'900');
      if(group===0||group===3){
        text('WR',left+160,191,96,'#edecea','900');
      }else{
        text('पश्चिम रेलवे',left+154,193,34,'#f7f0eb','bold','sans-serif');
      }
    }
    const riders=window.scenery?.people||[];
    for(let i=0;i<3;i++){
      const x=393+i*555;
      g.fillStyle=magenta;g.beginPath();g.moveTo(x-30,14);g.lineTo(x+153,14);
      g.lineTo(x+210,225);g.lineTo(x+29,225);g.closePath();g.fill();
      round(x-1,20,159,231,6,'#706764');
      round(x+2,23,153,225,5,gradient(22,246,['#17151a','#2a2d32','#66676c','#272431']));
      fill(x+14,35,127,5,'#c4c3ac');fill(x+25,45,101,7,'#eddcb36f');
      for(let j=0;j<5;j++){
        const px=x+22+j*28;
        fill(px,38,2,15,'#645951');round(px-6,49,14,12,5,'#ac9e90');round(px-4,51,10,8,4,'#27262a');
      }
      // The platform portrait sheet is already decoded before train creation.
      // Clip the far figures to the doorway and shade them inside the car.
      g.save();g.beginPath();g.rect(x+4,28,149,214);g.clip();
      for(let k=0;k<5;k++){
        const j=(k*5+i*2+(type==='local'?2:0))%6,p=riders[j];
        const h=163+15*rnd(),px=x+12+k*33;
        if(!p)continue;
        const w=h*p.width/p.height;
        g.drawImage(p,px-w*.5,241-h,w,h);
      }
      fill(x,25,160,221,'rgba(10,12,19,.35)');
      g.restore();
      for(const a of [x+4,x+75,x+149]){
        fill(a,30,6,210,'#3c4047');fill(a+1,30,3,210,'#d9d2c1');
      }
      fill(x+3,240,150,4,'#b2a68d');fill(x+3,247,150,4,'#323439');
      for(const a of [x-18,x+174]){
        round(a-9,34,19,24,3,'#e2e4df');text('II',a,47,18,paint)
      }
    }
  }else if(wag){
    fill(0,0,2048,252,gradient(0,250,['#54ade2','#16629e','#1c5599','#072451']));
    fill(0,42,2048,87,'#e5e5e2');fill(0,134,2048,16,'#e79e2f');
    for(let x of [145,1825])door(x,79,false);
    for(let x of [12,1916])windowPane(x,19,110,88,2);
    for(let i=0;i<4;i++)grille(298+i*371,166,318,56,'#58719b');
    text('INDIAN RAILWAYS',1024,87,90,'#184984','900');
    flag(367,64,65,38);flag(1562,64,65,38);
  }else if(loco){
    fill(0,0,2048,252,gradient(0,250,['#f8f3df','#dfdac8','#f2ebd9','#afa990']));
    fill(0,140,2048,29,'#dc4e23'); fill(0,171,2048,3,'#ca3c1a'); fill(0,230,2048,22,'#82352a');
    for(const side of [0,1]){
      windowPane(side?1910:14,19,121,89,0); door(side?1810:157,77,true);
      grille(side?1584:274,17,184,98,'#aba694');
      grille(side?1500:275,181,265,32,'#baae9c');
    }
    for(let i=0;i<5;i++)grille(522+205*i,14,180,36,'#c6c0b1');
    text('INDIAN RAILWAYS',1024,100,102,'#292b30','900');
    text('37 826',1024,202,55,'#292b30','900');
    text('WAP 7',690,203,32,'#292b30');text('VADODARA',1350,203,32,'#292b30');
    flag(480,64,65,38);flag(1492,64,65,38);
  } else if(vb&&CabSkin.images.side||type==='gj'&&CabSkin.images.western){
    bodyside(g,type,fill,text,flag,round);
  } else if(vb) {
    fill(0,0,2048,252,gradient(0,252,['#ccd2d6','#fff','#edf3f6','#c7d1dd']));
    fill(0,23,2048,134,'#102f52'); fill(0,34,2048,109,'#0b1b2c');
    fill(0,157,2048,7,'#2364b4');fill(0,227,2048,25,'#164995');
    if(cab){
      windowPane(5,35,120,97,0);door(147,85,false);door(1919,92,false);
      for(let i=0;i<11;i++)windowPane(277+i*148,40,132,96,i);
    } else {
      door(62,97,false);door(1887,97,false);
      for(let i=0;i<12;i++)windowPane(208+i*137,39,120,97,i);
    }
    flag(290,176,61,38);text('वंदे भारत',535,183,32,'#174582','bold');text('VANDE BHARAT EXPRESS',535,214,24,'#174582','bold');
    for(let d of cab?[147,1919]:[62,1887]){fill(d+9,224,72,3,'#c5cbd2');fill(d+9,228,72,3,'#e5ab36')}
    text('WR · CHAIR CAR',1590,220,18,'#1b426d','bold');
    text('INDIAN RAILWAYS',1526,193,24,'#133a63');
    round(1038,172,192,35,4,'#232833');text('20901   GNC',1134,190,22,'#ffbd42','bold','monospace');
    for(let x=5;x<2048;x+=422)fill(x,230,1,22,'#081d3d');
  } else {
    fill(0,0,2048,252,gradient(0,251,['#b4231d','#e0473c','#cd2e2f','#b62727']));
    fill(0,177,2048,75,gradient(177,252,['#c8cdd0','#abb0b3','#878d90']));
    fill(0,177,2048,4,'#e5dbbd'); fill(0,228,2048,3,'rgba(57,71,85,.41)');
    for(const x of [55,1901])door(x,84,false);
    for(let i=0;i<13;i++)windowPane(200+i*128,55,110,94,i);
    round(720,8,608,34,3,'#ffda5a');text('MUMBAI CENTRAL      GUJARAT EXPRESS      AHMEDABAD',1024,26,20,'#503215');
    text('WR      214052',306,23,23,'#fff2bd');text('AC CHAIR CAR',1655,23,21,'#ffeaa2');
    for(const x of [166,1860]){fill(x,52,22,38,'#f5c237');text('C',x+11,62,16,'#3a2738');text('2',x+11,80,16,'#3a2738');}
    for(let j=0;j<8;j++){fill(28+j*250,235,64,2,'#524e46');fill(28+j*250,240,56,2,'#60594d');}
  }
  if(!container){
  for(let i=0;i<1300;i++)fill(rnd()*2048,235+rnd()*16,rnd()*4,1+rnd()*4,'rgba(33,26,16,.12)');
  // Atlas inserts for the cab end and roof.
  if(!vb||!CabSkin.images.side){
  fill(0,270,450,172,gradient(270,442,['#0a1722','#20435a','#58798b','#193448']));
  fill(0,278,450,12,'#112536');fill(0,286,450,2,'#c4cdb9');
  for(let x=0;x<440;x+=220){
    g.fillStyle='rgba(198,230,255,.11)';g.beginPath();g.moveTo(x+130,270);g.lineTo(x+198,270);g.lineTo(x+112,442);g.lineTo(x+50,442);g.fill();
    if(loco){for(let yy=300;yy<442;yy+=13)fill(x,yy,230,1.4,'#273746');}
  }
  }
  flag(480,274,107,65);
  fill(607,274,335,60,'#161a1d');text('20901  GANDHINAGAR',774,305,29,'#ffc454','bold','monospace');
  fill(602,350,341,66,'#ede7d1');text('WAP 7     37826',772,384,40,'#231f22','900');
  fill(1000,274,226,96,'#f8f5ea');text('वंदे भारत',1113,300,33,'#194c93','bold');text('VANDE BHARAT',1113,345,22,'#194c93','bold');
  if(!emu){fill(1300,275,256,141,'#e6b333');text('GUJARAT',1428,320,44,'#231a0e');text('EXPRESS',1428,371,44,'#231a0e')}
    if(emu||wag){
      if(emu){fill(1000,273,265,103,'#ffc92e');text('6089',1118,325,69,'#253035','900')}
      fill(603,350,343,68,'#212125');
      text(emu?'WR  LOCAL':'WAG 12B',773,384,38,'#fcc34e','900');
    }
  }
  if(!container)equipmentAtlas(g,emu,vb,loco||wag);
  if(canvasOnly) return cv;
  const tx=new T.CanvasTexture(cv);
  tx.anisotropy=lite?1:4;tx.colorSpace=T.SRGBColorSpace;
  return tx;
}
// Equipment artwork shares the existing carriage atlas and material. Keep
// generous gutters so distant mip levels stay clear of doors and signs.
const vents=[1756,356,1868,414],fans=[1600,356,1744,500],lockers=[1880,356,2000,414];
function equipmentAtlas(g,emu,vb,loco){
  g.save();
  let seed=emu?849:vb?328:162;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()};
  const silver=g.createLinearGradient(0,262,0,342);
  const colours=emu?['#746f65','#aaa9a3','#b3afa5','#a3a197','#777466']:
    vb?['#9da5aa','#dce1e0','#f2f1ec','#d5dad8','#9ca2a3']:
    loco?['#485154','#888c89','#9d9d99','#82868a','#515356']:
    ['#6b6d6b','#b5baba','#c4c5be','#aeb2b1','#757775'];
  colours.forEach((c,i)=>silver.addColorStop(i/4,c));
  rect(1594,260,412,84,silver);
  // Welded seams, grime around seals, longitudinal drain rails.
  for(let i=0;i<16;i++){
    const a=1601+i*25;
    rect(a,263,24,79,'rgba(48,35,21,'+rand()*.069+')');
    rect(a,263,1,79,'#1f25263d');rect(a+1,263,.85,79,'#fffce768');
    for(const y of [268,335]){
      rect(a,y,25,1.6,'#30363780');rect(a,y,25,.65,'#ffffffca');
      for(let j=3;j<=21;j+=5)rect(a+j,y-1,1,1,'#46443c95')
    }
  }
  for(const side of [-1,1])for(let i=0;i<9;i++){
    rect(1599,302+side*(10+i*2.3),402,.6,'#68696245');
    rect(1599,302+side*(10+i*2.3)+.6,402,.5,'#efede644');
  }
  for(let i=0;i<1550;i++){
    const x=1599+402*rand(),y=263+78*rand();
    rect(x,y,rand()*3+.2,rand()*1.3+.3,i%3?'#39270811':'#fff3d322')
  }
  const cx=1672,cy=428;
  rect(1596,352,152,152,'#abafae');
  for(const [r,c] of [[72,'#e4e6e1'],[70,'#616769'],[67,'#25292b'],[63,'#454b4d'],[60,'#1d2324']])dot(cx,cy,r,c);
  g.save();g.translate(cx,cy);
  for(let i=0;i<8;i++){
    g.rotate(Math.PI/4);
    g.beginPath();g.moveTo(8,0);g.bezierCurveTo(18,8,56,-2,58,-14);
    g.lineTo(52,-29);g.bezierCurveTo(40,-18,16,-3,9,-6);g.fillStyle='#63686a';g.fill();
    rect(0,-.5,66,1.8,'#9da09f');
    dot(68,0,1.95,'#303434');dot(68,-.6,1.12,'#c6c8c0');
  }
  for(let r=16;r<=62;r+=5){
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle='#acb1ae';g.lineWidth=.95;g.stroke()
  }
  dot(0,0,13,'#171b1c');dot(0,-.7,10,'#7b807e');dot(0,-.7,5,'#4d5354');g.restore();
  rect(1752,352,120,66,'#959690');rect(1757,357,110,56,'#ddd8ca');rect(1759,359,106,52,'#212826');
  for(let k=0;k<12;k++){rect(1760,360+4.2*k,104,2.25,'#656964');rect(1760,360+4.2*k,104,.97,'#bcc1b6')}
  for(const x of [1764,1810,1858])rect(x,358,3,54,'#888a86');
  rect(1876,352,128,66,'#313434');rect(1881,357,118,56,'#757c7d');rect(1883,359,114,52,'#494e4f');
  for(let i=0;i<12;i++)rect(1887,363+i*3.6,61,2.4,i%3?'#202629':'#1a1e20');
  rect(1953,360,42,49,'#131c22');rect(1954,362,40,45,'#585b58');
  rect(1956,379,3,12,'#a5a497');rect(1968,368,15,8,'#c99941');rect(1970,371,10,2,'#473618');
  for(const x of [1884,1949,1994])for(const y of [360,410])dot(x,y,1.5,'#cccbc7');
  // Transom casting with bolt heads, two secondary springs, and pads.
  rect(1752,420,252,86,'#232627');rect(1756,429,244,69,'#43494b');
  for(const x of [1761,1943]){
    rect(x,431,52,65,'#1b1e21');
    for(let i=0;i<6;i++){
      const y=433+i*10.5;
      rect(x+3,y,46,7.5,'#343536');rect(x+4,y,44,3.4,'#535758');rect(x+10,y,25,1.8,'#80817a')
    }
  }
  rect(1820,434,116,56,'#2d3336');rect(1829,440,98,43,'#454949');
  for(const x of [1836,1920])for(const y of [445,477]){dot(x,y,5,'#242627');dot(x,y-1,3,'#8d8578')}
  rect(1861,449,34,20,'#957952');rect(1866,454,24,2,'#463b32');rect(1866,461,17,2,'#463b32');
  g.restore()
}
function build(type,lite,coarse,panto){
  const vb=type==='vb'||type==='cab', cab=type==='cab', wag=type==='wag', emu=type==='local'||type==='emu',
    loco=type==='wap'||type==='local'||wag,container=type[0]==='c'&&!cab,
    L=container?15:emu?22:type==='wap'?21:24;
  const pts=[],uv=[],colors=[],idx=[],paint=[2020,461,2023,464];
  function quad(a,b,c,d,t,map=paint){
    const i=pts.length/3, col=rgb(t);
    pts.push(...a,...b,...c,...d);colors.push(...col,...col,...col,...col);
    const u=map[0]/2048,v=1-map[3]/512,w=map[2]/2048,q=1-map[1]/512;
    uv.push(u,v,w,v,w,q,u,q);idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function box(x,y,z,w,h,l,t){
    const xl=x-w/2,xr=x+w/2,yl=y-h/2,yr=y+h/2,zl=z-l/2,zr=z+l/2,
    a=[xl,yl,zl],b=[xr,yl,zl],c=[xr,yr,zl],d=[xl,yr,zl],
    e=[xl,yl,zr],f=[xr,yl,zr],g=[xr,yr,zr],h1=[xl,yr,zr];
    quad(b,a,d,c,t);quad(e,f,g,h1,t);quad(a,e,h1,d,t);quad(f,b,c,g,t);quad(h1,g,c,d,t);quad(a,b,f,e,t);
  }
  function rod(a,b,r,col,N=6){
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(),
    u=new T.Vector3().crossVectors(dir, Math.abs(dir.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),
    v=new T.Vector3().crossVectors(dir,u);
    let pa,pb;
    for(let i=0;i<=N;i++){
      const f=2*Math.PI*i/N,rad=u.clone().multiplyScalar(Math.cos(f)*r).addScaledVector(v,Math.sin(f)*r);
      const aa=[a[0]+rad.x,a[1]+rad.y,a[2]+rad.z],bb=[b[0]+rad.x,b[1]+rad.y,b[2]+rad.z];
      if(i){quad(pa,aa,bb,pb,col);quad(a,a,aa,pa,col);quad(b,b,pb,bb,col);}
      pa=aa;pb=bb;
    }
  }
  // Side and roof decals are batched into the existing shell. Tiny cast
  // details stay visible without adding individual springs or meshes.
  function flank(side,x,y,z,h,w,uv){
    const a=z+side*w/2,b=z-side*w/2;
    x*=side;
    quad([x,y-h/2,a],[x,y-h/2,b],[x,y+h/2,b],[x,y+h/2,a],0xffffff,uv);
  }
  function crown(y,z,w,d,uv){
    quad([-w/2,y,z-d/2],[-w/2,y,z+d/2],[w/2,y,z+d/2],[w/2,y,z-d/2],0xffffff,uv);
  }
  function tyreShell(side,r,z){
    // Shared polygon rings and one outer triangle fan. Omit the
    // hidden cap at the axle to keep a full rake cheap at driving speed.
    const n=lite||container?10:16,id=pts.length/3;
    const add=(x,y,z,c)=>{pts.push(x,y,z);uv.push(2021/2048,1-462/512);colors.push(...rgb(c))};
    add(.926*side,r,z,0x252829);
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,y=r-r*Math.cos(a),s=z+r*Math.sin(a);
      add(.756*side,y,s,0x4f4e4b);add(.926*side,y,s,0x75726b);
      add(.926*side,y,s,0x353634);
      const v=id+1+3*i,k=id+1+3*((i+1)%n);
      if(side<0)idx.push(v,k,v+1,k,k+1,v+1,id,v+2,k+2);
      else idx.push(v,v+1,k,k,v+1,k+1,id,k+2,v+2)
    }
  }
  function bogie(centre,r,spacing,six=false){
    const h=container?.53:r+.24,l=spacing*2+.56;
    // Keep the underside open. An axle connects two independent tyres,
    // avoiding the old full-width roller under freight wagons.
    box(0,h,centre,2.28,.29,l,0x222627);
    if(coarse){box(0,r-.09,centre,1.82,r*1.5,l,tyre);return}
    for(const side of [-1,1]){
      box(1.242*side,h-.04,centre,.21,.218,l+.13,0x3a4042);
      for(const dir of (six?[-1,1]:[0])){
        const z=centre+dir*spacing*.5;
        if(!container)flank(side,1.354,h-.051,z,.322,spacing*(six?.62:1.15),[1756,424,2000,502]);
        if(!lite&&!container){
          box(side*1.27,h-.23,z,.16,.053,spacing*.91,0x252724);
          rod([1.366*side,h-.22,z-.26],[1.378*side,h+.15,z-.48],.037,0x7e6e51,5)
        }
      }
    }
    for(const d of (six?[-spacing,0,spacing]:[-spacing,spacing])){
      const z=centre+d;
      box(0,r,z,2.48,.164,.16,0x222426);
      for(const side of [-1,1]){
        tyreShell(side,r,z);
        box(1.283*side,r,z,.245,.267,.339,0x282b2d);
        box(1.318*side,r+.145,z,.179,.067,.396,0x555552);
        if(!lite&&!container){
          rod([1.389*side,r,z],[1.447*side,r,z],.103,0x555351,6);
          for(const sign of [-1,1]){
            const s=z+sign*.212;
            box(side*1.262,r+.055,s,.18,.28,.063,0x474a49);
            box(side*1.062,r-.023,z+sign*r*.91,.139,.235,.075,0x4d4337)
          }
        }
      }
    }
  }
  let folded=null;
  function endPatch(z,y,w,h,map,reverse=false){
    const x=reverse?-w/2:w/2;quad([x,y-h/2,z],[-x,y-h/2,z],[-x,y+h/2,z],[x,y+h/2,z],0xffffff,map);
  }
  if(container){
    const id=Number(type.slice(1));
    box(0,.69,7.5,2.78,.46,14.81,0x354756);
    box(0,.438,7.5,2.88,.09,14.2,0x222737);
    for(const centre of [1.79,13.21])bogie(centre,.387,.86);
    for(let k=0;k<2;k++){
      const y=.938+2.65*k,top=y+2.625,col=boxes[id][k];
      box(0,y+1.31,7.5,2.412,2.623,12.19,col);
      for(const side of [-1,1]){
        const upper=side>0?13.592:1.408,lower=15-upper,x=side*1.21;
        quad([x,y,upper],[x,y,lower],[x,top,lower],[x,top,upper],0xffffff,[3,k*254+2,1990,k*254+246]);
        box(x,y+.037,7.5,.061,.073,12.21,col);
        box(x,top-.04,7.5,.061,.081,12.225,col);
        if(!coarse)for(const z of [1.411,13.589]){
          box(x,y+1.31,z,.082,2.64,.106,col);
          for(const j of [.32,.84])box(side*j,y+1.29,z,.03,2.37,.067,0x909899);
        }
        if(!coarse)for(const z of [.44,14.54])box(side*1.392,.727,z,.026,.123,.46,0xe4b353);
      }
    }
  } else {
  // The sprung body uses one mesh. Rolling wheel faces and the bellows
  // that join neighbouring bodies are batched separately below.
  const x=1.63,end=L-.14,skin=CabSkin.available(type),start=skin?CabSkin.profiles[type].end:cab?3.7:loco?.64:.14;
  box(0,1.1,(end+start)/2,3.08,.25,end-start,tyre);
  for(const side of [-1,1]){
    const a=side*x,z1=side>0?end:start,z2=side>0?start:end;
    const uvSide=emu&&WR.body?[WR.toUV(side>0?L-z1:z1),3,WR.toUV(side>0?L-z2:z2),247]:[5,3,2043,247];
    quad([a,1.17,z1],[a,1.17,z2],[a,3.65,z2],[a,3.65,z1],0xffffff,uvSide);
    if(emu&&!coarse){
      for(const z of WR.doors){
        // Stainless safety rails and two non-slip step treads.
        for(const s of [-1,1]){
          box(side*1.65,2.386,z+s*.963,.033,.91,.027,steel);
          box(side*1.663,2.39,z+s*.963,.014,.86,.011,silver);
        }
        box(side*1.61,1.164,z,.213,.071,1.766,0x837e79);
        box(side*1.64,1.18,z,.169,.017,1.724,0xccc5b9);
        box(side*1.571,.863,z,.192,.047,1.596,dark);
      }
      for(let z=1.1;z<21.7;z+=2.94)box(side*1.379,3.999,z,.074,.035,.06,steel);
    }
    if(!coarse){
      box(side*1.625,1.145,(start+end)/2,.045,.05,end-start,vb?deep:loco?0x6a2824:steel);
      box(side*1.625,3.64,(start+end)/2,.055,.035,end-start,silver);
    }
  }
  const roof=loco?[[1.63,3.65],[1.36,3.99],[1.06,4.04],[0,4.04]]:
    [[1.63,3.65],[1.59,3.81],[1.44,3.94],[1.18,4.03],[.72,4.10],[0,4.115]];
  const shape=[...roof,...roof.slice(0,-1).reverse().map(([xx,yy])=>[-xx,yy])];
  function roofPanel(z){return shape.map(([xx,yy])=>[xx,yy,z]);}
  const f=roofPanel(start),r=roofPanel(end);
  for(let k=1;k<f.length;k++){
    const transverse=i=>302-38*f[i][0]/1.63;
    quad(f[k],r[k],r[k-1],f[k-1],0xffffff,[1600,transverse(k-1),2000,transverse(k)]);
  }
  for(const zz of [start,end]){
    if((skin||cab||type==='local'&&WR.front)&&zz===start) continue;
    const facing=zz===start?-1:1,p=roofPanel(zz);
    const c=wag?0x2d73a7:emu?0xf7b62f:loco?cream:vb?white:red;
    for(let k=1;k<p.length;k++)quad(p[k-1],p[k],[0,3.65,zz],[0,3.65,zz],loco?cream:silver);
    box(0,2.41,zz-facing*.028,3.26,2.48,.055,c);
    if(!loco){
      box(0,2.32,zz+facing*.07,1.23,2.42,.15,rubber);
      box(0,2.3,zz+facing*.139,.82,2.14,.02,dark);
      if(!vb&&!emu){
        box(0,1.48,zz+facing*.005,3.24,.61,.03,steel);
        for(const s of [-1,1])box(1.18*s,1.99,zz+facing*.021,.13,.13,.04,red);
      }
    }
  }
  // Leave a recessed aperture at each bogie so the painted skirt does
  // not hide the wheels. Keep the lower threshold continuous.
  if(vb){
    const first=cab?2.06:.245,last=L-.245;
    box(0,1.056,(first+last)/2,3.2,.2,last-first,blue);
    box(0,.707,L/2,2.15,.44,L-1,tyre);
    const skirt=(a,b)=>{
      if(a>=b)return;
      box(0,.77,(a+b)/2,3.1,.44,b-a,deep);
      box(0,.572,(a+b)/2,3.11,.059,b-a,0x8594a1)
    };
    skirt(first,2.0);skirt(5.59,L-5.59);skirt(L-2,last);
    if(!coarse)for(let s of [-1,1]){
      // Tiny flush side cameras beside each vestibule, underfloor vents,
      // and equipment latches integrated into the existing batched mesh.
      for(const door of vestibules(cab)){
        const z=door.z;
        if(Number.isFinite(z)){
          box(s*1.64,3.43,z-.48,.065,.15,.24,0xe5e9eb);
          box(s*1.682,3.42,z-.48,.025,.075,.105,0x182332);
        }
      }
      for(const z of [6.25,12.1,17.7]){
        box(s*1.548,.79,z,.014,.16,.46,0x455a70);
        box(s*1.561,.81,z+.13,.012,.028,.12,0x919fa9);
      }
      for(let i=0;i<9;i++)box(1.552*s,.774,6.5+1.35*i,.012,.39,.021,0x7697b4);
      for(let i=0;i<4;i++)box(1.56*s,.67+i*.055,8.48,.015,.022,.9,0x081b2b);
    }
  }else{
    box(0,.96,L/2,2.88,.25,L-1,dark);
    const startBay=loco&&!emu?6.9:5.81;
    const n=Math.max(2,Math.round((L-2*startBay)/2.78));
    const gap=(L-2*startBay)/n;
    for(let i=0;i<n;i++){
      const z=startBay+(i+.5)*gap;
      if(i===1&&!coarse){
        for(const side of [-1,1]){
          // Paired air receivers with black retention bands.
          rod([side*.889,.62,z-gap*.43],[side*.889,.62,z+gap*.43],.231,0x444849,lite?6:10);
          for(const k of [-.294,.294])box(side*.889,.62,z+gap*k,.475,.47,.058,0x262b2b);
        }
      }else{
        box(0,.644,z,2.53,.615,gap-.12,0x404749);
        if(!coarse)for(const side of [-1,1]){
          flank(side,1.272,.636,z,.552,gap-.22,lockers);
          box(1.24*side,.367,z,.13,.057,gap-.079,0x262b2e)
        }
      }
    }
    if(!coarse)for(const side of [-1,1]){
      if(!emu)for(const z of [1.3,L-1.3])for(let k=0;k<3;k++)box(side*(1.43+.08*k),1-k*.247,z,.22,.043,.87,steel);
      box(side*1.32,.961,L/2,.06,.044,L-3,0x847459)
    }
  }
  const sixAxle=loco&&!emu;
  for(const centre of [sixAxle?4.45:3.8,L-(sixAxle?4.45:3.8)])
    bogie(centre,sixAxle?.54:.455,sixAxle?1.85:1.28,sixAxle);
  if(!coarse&&!lite){
    // Flexible jumper hoses at adjoining coach ends. The coupler centre
    // follows the joint transform below, independent of body roll.
    for(const z of (loco||cab?[L-.22]:[.22,L-.22]))for(const side of [-1,1]){
      const end=z<L/2?.026:L-.026;
      const joint=[side*.694,.58,end];
      rod([side*.89,.982,z],joint,.035,0x18191b,5);
      rod(joint,[side*.536,.546,end],.037,0x202124,5);
      box(side*.89,.965,z,.085,.094,.12,side<0?0x963c32:0x947140)
    }
  }
  if(emu){
    // Non-AC suburban cars carry short screened ventilators.
    for(const z of [3.35,7.35,15.1,18.65]){
      box(0,4.117,z,1.36,.19,1.34,0x777b79);
      crown(4.22,z,1.32,1.29,vents);
      if(!coarse)for(const s of [-1,1])flank(s,.687,4.153,z,.101,1.17,vents)
    }
  }else if(!loco){
    for(const z of vb?[7.36,16.7]:[3.47,L-3.47]){
      box(0,4.105,z,1.94,.23,3.52,0x8f969b);
      box(0,4.232,z,1.87,.057,3.45,0xaab0b0);
      for(const s of [-1,1]){
        crown(4.27,z+s*.79,1.22,1.22,fans);
        if(!coarse){
          flank(s,.98,4.145,z,.137,3.16,vents);
          box(s*.825,4.273,z,.05,.045,3.31,0xd0d3d0)
        }
      }
    }
  }else{
    box(0,4.1,10.5,1.95,.16,6.4,steel);
    for(let i=0;i<4;i++)crown(4.193,8.19+i*1.54,1.83,1.47,vents);
    if(!coarse)for(const side of [-1,1]){
      box(side*1.17,4.247,L/2,.046,.046,14.85,0x906849);
      for(let z=L/2-7;z<L/2+7.3;z+=1.95)box(side*1.17,4.135,z,.145,.231,.146,0x764029)
    }
  }
  if(panto||sixAxle){
    const z=sixAxle?16.5:11.7;
    box(0,4.18,z,1.69,.122,2.55,0x424748);
    for(const side of [-1,1]){
      for(const at of [z-.84,z+.84]){
        box(.626*side,4.298,at,.112,.166,.138,0x6f4035);
        if(!coarse)for(const y of [4.25,4.304,4.359])box(.626*side,y,at,.16,.021,.16,0x9d6252)
      }
      box(.626*side,4.385,z,.106,.075,1.87,0x843629);
      if(!coarse)rod([.62*side,4.429,z-.45],[.46*side,4.426,z+.761],.029,steel,5)
    }
    if(sixAxle)box(0,4.18,4.78,1.66,.22,2.44,dark);
    // The knuckle swings out as the two equal-length arms fold. Morph
    // only the moving frame, keeping all bases, insulators and shoes rigid.
    function frame(top){
      const shoe=top-.077,elbow=(shoe+4.39)/2;
      const reach=Math.sqrt((wag?4.23:2.02)-(elbow-4.39)**2);
      const end=z-.60,knee=end+reach;
      for(const s of [-1,1]){
        rod([s*.574,4.39,end],[s*.491,elbow,knee],.037,0x963f30,5);
        rod([s*.491,elbow,knee],[s*.409,shoe,end],.031,0xa44732,5);
        if(!coarse)rod([s*.39,shoe-.027,end+.18],[s*.426,elbow-.055,knee-.22],.016,tyre,4);
        box(0,top-.032,end+s*.133,1.84,.064,.081,0x2c2c2d);
        box(.424*s,shoe,end,.057,.055,.357,0x434241);
        rod([s*.9,shoe+.036,end],[s*1.075,shoe-.109,end],.021,dark,5);
      }
      box(0,elbow,knee,1.07,.072,.074,0x714d32);
    }
    const base={p:pts.length,u:uv.length,i:idx.length};
    if(panto){
      frame(4.61);
      folded={at:base.p,xyz:pts.slice(base.p)};
      pts.length=colors.length=base.p;uv.length=base.u;idx.length=base.i
    }
    frame(wag?7.5:5.5)
  }
  if(cab&&!skin){
    // Curved nose, including a continuous swept windscreen and white shoulder.
    const sections=[
      [0,.74,.77,1.43,1.65],[.21,1.11,.58,1.59,1.86],[.54,1.38,.48,1.75,2.06],
      [.94,1.52,.46,1.91,2.29],[1.39,1.60,.49,2.16,2.60],
      [2.04,1.626,.52,2.68,3.21],[2.75,1.63,.535,3.28,3.82],
      [3.15,1.63,.535,3.49,4.03],[3.70,1.63,.535,3.65,4.115]
    ];
    function slice(s){
      const [z,w,low,e,h]=s;
      const half=[[0,low],[w*.90,low],[w*.98,low+.21],[w,low+.57],[w,low+.75],
        [w,Math.max(low+.78,Math.min(2.03,e-.1))],[w,e],
        [w*.955,e+(h-e)*.45],[w*.84,e+(h-e)*.81],[w*.72,e+(h-e)*.92],[0,h]];
      return half.map(([a,b])=>[a,b,z]);
    }
    for(const side of [-1,1]){
      const row=sections.map(s=>slice(s).map(([a,b,c])=>[a*side,b,c]));
      for(let j=1;j<row.length;j++){
        const p=row[j-1],q=row[j];
        for(let i=1;i<p.length;i++){
          let c=i<3?deep:i===3?blue:white;
          if(i>=6&&j>=5&&j<=7)c=i===6?blue:0x122a47;
          if(i===7&&j===8)c=0x123250;
          if(i===6&&j===8)c=deep;
          if(i>=9&&j>=5&&j<=6){
            const u=i===9?189:1,v=i===9?223:189;
            const a=side>0?225-u:225+u,b=side>0?225-v:225+v;
            const yb=j===5?440:355,yt=j===5?355:271;
            quad(p[i-1],p[i],q[i],q[i-1],0xffffff,[b,yt,a,yb]);
          }else quad(p[i-1],p[i],q[i],q[i-1],c);
        }
      }
      for(let j=1;j<row[0].length;j++)quad([0,1.25,0],row[0][j],row[0][j-1],[0,1.25,0],j<4?blue:white);
      const s=side;
      rod([s*.58,2.595,1.34],[s*.25,3.274,2.086],.023,black);
      rod([s*.36,3.07,1.85],[s*.17,3.51,2.358],.021,black);
      // Front light nacelles and slim marker.
      rod([s*.95,1.55,.45],[s*.95,1.55,.126],.191,black,10);
      rod([s*.95,1.55,.127],[s*.95,1.55,.118],.117,0xfff7d4,10);
      rod([s*1.15,1.57,.326],[s*1.31,1.68,.53],.049,0xfffbef);
      rod([s*.84,1.11,.15],[s*1.27,1.175,.46],.045,silver);
    }
    box(0,.886,.045,.88,.284,.09,deep);
    quad([.53,1.791,.115],[-.53,1.791,.115],[-.53,2.02,.51],[.53,2.02,.51],0xffffff,[1004,274,1222,367]);
    quad([.27,2.081,.56],[-.27,2.081,.56],[-.27,2.27,.901],[.27,2.27,.901],0xffffff,[481,275,586,338]);
    quad([.695,3.831,2.74],[-.695,3.831,2.74],[-.695,3.977,3.01],[.695,3.977,3.01],0xffffff,[609,276,940,332]);
    rod([0,2.598,1.344],[0,3.821,2.733],.026,black);
  }
  if(skin){
    const local=type==='local';
    for(const side of [-1,1]){
      // Twin flared air horns just above the brow and their mounting plates.
      const u=local?(side>0?1.08:.105):cab?side*.185:side*.407;
      const z=local?1.14:cab?3.22:.572,y=cab?4.182:4.124;
      box(u,y-.125,z+.14,.143,.173,.25,0x474543);
      rod([u,y,z+.28],[u,y,z+.014],.061,0x535457,9);
      rod([u,y,z+.053],[u,y,z-.064],.086,0x2b2a29,10);
      rod([u,y,z-.057],[u,y,z-.073],.071,0x11151a,10);
      if(!cab){
        const bx=(local?1.033:1.141)*side,by=local?1.291:1.215;
        rod([bx,by,.47],[bx,by,.13],.115,0x302e2f,10);
        rod([bx,by,.153],[bx,by,.108],local?.191:.245,0x4d4743,18);
        rod([bx,by,.110],[bx,by,.101],local?.173:.222,0x393838,18)
      }
    }
    if(!cab)box(0,1.086,.133,.281,.31,.217,0x443c36);
  }else if(type==='local'&&WR.front){
    // Round cheeks return into the steel bodyside. Horns, buffer heads,
    // plug blocks and air pipes project beyond the painted end.
    const contour=[[1.59,1.19,.35],[1.63,1.67,.36],[1.585,2.34,.398],[1.49,3.45,.54],[1.38,3.78,.6],[1.16,3.94,.626],[.46,4.086,.66],[0,4.086,.66]];
    for(const side of [-1,1]){
      for(let i=1;i<contour.length;i++){
        const [a,b,c]=contour[i-1],[d,e,f]=contour[i];
        const edge=i=>[1.628,1.628,1.628,1.628,1.49,1.395,.49,0][i]*side;
        quad([a*side,b,c-.014],[edge(i-1),b,start+.01],[edge(i),e,start+.01],[d*side,e,f-.014],i===1?0xa3346a:i>=6?0x938b81:0xeee8dc)
      }
      rod([side*.94,3.926,.79],[side*.94,4.044,.548],.059,tyre);
      rod([side*.94,4.044,.548],[side*.94,4.044,.455],.098,black,12);
      rod([side*1.016,1.207,.39],[side*1.016,1.207,.138],.135,tyre,10);
      rod([side*1.016,1.207,.142],[side*1.016,1.207,.086],.244,0x343333,16);
      rod([side*.518,1.153,.224],[side*.575,.535,.119],.038,black);
      rod([side*.575,.535,.119],[side*.433,.471,.098],.038,black);
      box(side*.51,1.121,.19,.125,.1,.152,side<0?brass:0x8b402c);
    }
    box(0,1.122,.159,.427,.273,.226,0x403c39);
    box(.015,1.129,.027,.246,.194,.071,0x292827);
    box(0,1.102,.55,2.94,.219,.489,0x403f40);
  }
  else if(loco){
    box(0,.979,L-.183,.57,.273,.35,tyre);
    const z=start,orange=emu?0x832f7c:wag?white:0xd94b21;
    box(0,2.084,z-.028,3.25,.333,.063,emu?0x252729:orange);
    box(0,1.862,z-.029,3.25,.036,.065,orange);
    box(0,3.101,z-.043,3.06,1.084,.09,tyre);
    for(let s of [-1,1]){
      const cx=s*.756;
      quad([cx+.665,2.657,z-.10],[cx-.665,2.657,z-.10],[cx-.665,3.557,z-.10],[cx+.665,3.557,z-.10],0xffffff,[4,274,220,439]);
      box(s*.75,3.611,z-.13,1.437,.059,.27,dark);
      rod([s*.74,3.56,z-.141],[s*.42,2.916,z-.159],.019,black);
      rod([s*.58,3.058,z-.17],[s*.284,2.807,z-.17],.021,black);
      box(s*1.254,2.18,z-.088,.31,.262,.19,tyre);
      rod([s*1.254,2.18,z-.19],[s*1.254,2.18,z-.205],.082,0xfff2c9,10);
      box(s*1.42,1.481,z-.046,.069,.561,.16,silver);
      box(s*1.17,1.565,z-.039,.33,.297,.092,0xa32924);
      rod([s*.96,1.08,z],[s*.96,1.08,.107],.177,tyre,8);
      rod([s*.96,1.08,.119],[s*.96,1.08,.054],.282,dark,12);
      rod([s*.143,2.071,z-.177],[s*.143,2.071,z-.208],.112,0xfff7d0,10);
    }
    box(0,3.096,z-.103,.118,1.07,.09,cream);
    box(0,2.075,z-.089,.632,.327,.173,black);
    endPatch(z-.066,2.412,.42,.229,[481,275,586,338]);
    if(emu){
      box(0,1.28,z-.03,3.23,.107,.068,0xae215c);
      for(const side of [-1,1]){
        rod([side*1.065,3.91,z],[side*1.065,3.958,z-.29],.08,0x922f48);
        rod([side*1.065,3.958,z-.28],[side*1.065,3.96,z-.351],.108,0x601b33);
      }
      endPatch(z-.074,1.54,.76,.28,[1006,282,1231,362])
    }
    if(emu||wag)endPatch(z-.17,3.815,1.79,.332,[604,352,941,414]);
    else endPatch(z-.056,1.579,1.603,.307,[604,352,941,414]);
    box(0,1.012,z-.123,3.21,.496,.359,0x873227);
    box(0,1.007,z-.193,.785,.314,.62,tyre);
    box(0,1.034,.153,.452,.242,.306,0x594940);
    box(0,.429,z-.19,2.74,.503,.144,tyre);
    box(0,.18,z-.243,2.82,.053,.14,steel);
    for(let i=-9;i<=9;i++)box(.142*i,.42,z-.262,.041,.494,.038,0x697078);
    for(let i=0;i<3;i++)box(0,.28+i*.154,z-.266,2.74,.035,.048,0x555863);
    if(!emu&&!wag){
      box(0,3.817,z-.03,.481,.18,.08,black);
      box(0,3.817,z-.082,.366,.102,.043,0xfff4c0);
    }
  }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(folded){
    const offset=new Float32Array(pts.length);
    folded.xyz.forEach((v,j)=>offset[folded.at+j]=v-pts[folded.at+j]);
    g.morphTargetsRelative=true;
    g.morphAttributes.position=[new T.BufferAttribute(offset,3)];
  }
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  return g;
}
let glow;
// A raked face lofted from the actual edges of the destination glass,
// windscreen, apron, headstock and guard, with compound curvature across
// each row. The UVs track the native plate, so the lettering stays level.
let wrNose;
const wrMats=new Map();
function localNose(tail,actor){
 if(!wrNose){
   const pos=[],uv=[],idx=[];
   const rows=[
     [30,465,780,4.086,.592],[94,193,1050,3.932,.545],[162,129,1125,3.78,.51],
     [274,90,1166,3.47,.466],[496,72,1185,2.78,.367],[632,54,1199,2.32,.312],
     [712,42,1206,2.093,.275],[869,43,1205,1.598,.273],[939,46,1200,1.38,.285],
     [976,99,1145,1.263,.281],[1028,100,1143,1.093,.264],
     [1040,138,1112,1.051,.291],[1198,139,1108,.371,.2],[1238,200,1040,.19,.157]
   ];
   for(let j=0;j<rows.length;j++){
     const [v,a,b,y,z]=rows[j];
     for(let i=0;i<=10;i++){
       const f=i/10,u=a+f*(b-a),q=pos.length/3;
       pos.push((625-u)*.002776,y,z+.083*(2*f-1)**4);
       uv.push((u-40)/1170,1-v/1246);
       if(j&&i)idx.push(q-12,q-11,q,q-12,q,q-1);
     }
   }
   wrNose=new T.BufferGeometry();wrNose.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   wrNose.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   wrNose.setIndex(idx);wrNose.computeVertexNormals();wrNose.computeBoundingSphere()
 }
 const up=actor?.dir<0,fast=actor?.id==='up'||/fast/i.test(actor?.id||'');
 const key=+up+2*(+fast)+4*(+tail);
 if(!wrMats.has(key)){
   const c=document.createElement('canvas');c.width=544;c.height=576;
   WR.face(c.getContext('2d'),c.width,c.height,tail,up,fast,false);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   wrMats.set(key,new T.MeshPhongMaterial({map,side:T.DoubleSide,shininess:31,specular:0x17181b}))
 }
 return new T.Mesh(wrNose,wrMats.get(key))
}
// One batch of six steel leaves per side. A travelling inner edge and
// sliding UVs let the handle roll into the pocket without deformation.
function localLeaves(mesh,side,mat){
 const pos=[],uv=[],idx=[];
 for(let n=0;n<6;n++){
   const z=WR.doors[n>>1],j=n*4;
   for(let i=0;i<4;i++){
     pos.push(side*1.637,i<2?1.209:3.547,z);
     uv.push(0,1-(i<2?504:260)/512)
   }
   idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 const geo=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pos,3),u=new T.Float32BufferAttribute(uv,2);
 geo.setAttribute('position',p);geo.setAttribute('uv',u);geo.setIndex(idx);
 geo.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(pos.length).fill(1),3));
 const leaves=new T.Mesh(geo,mat);mesh.add(leaves);let last=-1;
 function shift(open){
   if(last===open)return;last=open;leaves.visible=open<.995;
   for(let n=0;n<6;n++){
     const z=WR.doors[n>>1],dir=n%2?1:-1;
     for(let i=0;i<4;i++){
       const j=n*4+i,edge=dir*side>0?i===0||i===3:i===1||i===2;
       p.setZ(j,z+dir*WR.half*(edge?1:open));
       u.setX(j,(1495-dir*side*(edge?86*(1-open):0))/2048);
     }
   }
   p.needsUpdate=u.needsUpdate=true;
 }
 shift(0);geo.computeVertexNormals();geo.computeBoundingSphere();
 return shift;
}
// A one-piece sliding plug door moves over the paint, exposing the
// stainless vestibule behind it. Move the whole panel, including its glass.
function blueDoors(mesh,side,mat,cab){
 const pos=[],uv=[],idx=[],tracks=[];
 for(const {z,centre,half,travel} of vestibules(cab)){
   for(const moving of [false,true]){
     const start=pos.length/3;
     for(let i=0;i<4;i++){
       const right=i===1||i===2,lo=i<2;
       pos.push(side*(moving?1.662:1.642),lo?1.17:3.65,z+(right?-side:side)*.59);
       const u=moving?centre+(right?half:-half):right?216:102;
       uv.push(u/2048,1-(moving?lo?247:3:lo?479:279)/512);
       if(moving)tracks.push([start+i,pos[pos.length-1],travel])
     }
     idx.push(start,start+1,start+2,start,start+2,start+3)
   }
 }
 const geo=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pos,3);
 geo.setAttribute('position',p);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 geo.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(pos.length).fill(1),3));
 geo.computeVertexNormals();geo.computeBoundingSphere();
 const doors=new T.Mesh(geo,mat);doors.name='blue-doors';doors.visible=false;mesh.add(doors);
 let last=0;
 return open=>{
   if(last===open)return;
   last=open;doors.visible=open>.005;
   for(const [i,z,travel] of tracks){
     p.setZ(i,z+travel*open);p.setX(i,side*(1.662+.044*Math.min(1,open*6)))
   }
   p.needsUpdate=true
 }
}
function lights(mesh,vb,local=false){
  if(!glow){
    const cv=document.createElement('canvas');cv.width=cv.height=64;
    const g=cv.getContext('2d'),rad=g.createRadialGradient(32,32,0,32,32,32);
    for(let [t,c] of [[0,'#fff'],[.126,'#fffdef'],[.275,'rgba(255,240,193,.46)'],[.58,'rgba(255,205,108,.09)'],[1,'rgba(255,183,70,0)']])rad.addColorStop(t,c);
    g.fillStyle=rad;g.fillRect(0,0,64,64);
    glow=new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:true,toneMapped:false});
  }
  for(let s of [-1,1]){
    const lamp=new T.Sprite(glow);
    lamp.scale.setScalar(vb?1.42:1.136);
    if(local&&CabSkin.available('local')){lamp.scale.setScalar(.86);lamp.position.set(s*.096,3.927,1.015)}
    else if(vb&&CabSkin.available('cab'))lamp.position.set(s*1.18,2.114,.743);
    else if(!vb&&!local&&CabSkin.available('wap'))lamp.position.set(s*.149,2.236,.311);
    else if(local){lamp.scale.setScalar(.87);lamp.position.set(s*.102,3.902,.442)}
    else lamp.position.set(s*(vb?.95:.143),vb?1.55:2.071,vb?.047:.371);
    mesh.add(lamp);
  }
}
window.railTrainAtlas=(type,closed=false,firstClass=false)=>drawAtlas(type,true,true,closed,firstClass);
// Shared meshes for all moving stock, with near/far bogie and roof detail.
const trainModels=new Map(),trainPaint=new Map();
let contact;
function contactShadows(count){
  if(!contact){
    const cv=document.createElement('canvas');cv.width=96;cv.height=128;
    const ctx=cv.getContext('2d'),gr=ctx.createLinearGradient(0,0,96,0);
    for(let [p,c] of [[0,'#13131c00'],[.16,'#13141c55'],[.24,'#111217a6'],[.49,'#0b0e16e0'],[.76,'#111217a6'],[.84,'#13141c55'],[1,'#13131c00']])gr.addColorStop(p,c);
    ctx.fillStyle=gr;ctx.fillRect(0,0,96,128);
    contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,opacity:.88,depthWrite:false});
  }
  const m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),contact,count);
  m.frustumCulled=false;m.renderOrder=1;return m;
}
// Every instance uses the same steel face. The small inspection stripe
// is fixed to the disc, so its rotation follows measured travel exactly.
let discPaint,gaiterPaint;
function discMaterial(){
  if(!discPaint){
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const g=cv.getContext('2d');
    const band=(r,col,x=64,y=64)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()};
    const gradient=g.createRadialGradient(64,64,3,64,64,64);
    for(const [p,c] of [[0,'#161719'],[.22,'#333432'],[.24,'#807d78'],[.29,'#444644'],
      [.34,'#181d20'],[.61,'#383b3a'],[.69,'#64625c'],[.83,'#383833'],[.86,'#12181a'],
      [.91,'#272622'],[.94,'#b8aea2'],[.975,'#7c8082'],[1,'#343332']])gradient.addColorStop(p,c);
    band(64,gradient);
    for(let j=0;j<12;j++){
      const a=Math.PI*j/6,u=64+36*Math.cos(a),v=64+36*Math.sin(a);
      band(4.9,'#79766d',u,v);band(4.15,'#151919',u,v)
    }
    // Oxidised brake track, concentric machining lines and the single
    // white witness mark that turns with the wheel instead of the box.
    for(let i=0;i<8;i++){
      g.beginPath();g.arc(64,64,42+1.42*i,0,2*Math.PI);
      g.strokeStyle=i%2?'#18151965':'#d3bc9037';g.lineWidth=.82;g.stroke()
    }
    g.fillStyle='#e2debe';g.fillRect(61,6,5,17);
    g.fillStyle='#a46a33';g.fillRect(62,22,3,6);
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
    discPaint=new T.MeshPhongMaterial({map,side:T.DoubleSide,specular:0x565553,shininess:47})
  }
  return discPaint
}
function connectorMaterial(){
  if(!gaiterPaint){
    const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');
    const grad=g.createLinearGradient(0,0,16,0);
    for(const [t,c] of [[0,'#161b20'],[.55,'#484d50'],[.76,'#373b3e'],[1,'#141921']])grad.addColorStop(t,c);
    for(let i=0;i<8;i++){g.save();g.translate(i*16,0);g.fillStyle=grad;g.fillRect(0,0,16,64);g.restore()}
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    gaiterPaint=new T.MeshLambertMaterial({map})
  }
  return gaiterPaint
}
window.createTrain=function(kind,count,lite=false,player=false,actor=null){
  const group=new T.Group(),cars=[],vb=kind==='vb',emu=kind==='emu',freight=kind==='freight';
  const shadows=contactShadows(count),dummy=new T.Object3D();
  let length=0,pantoAmount=1;
  const doorPanels=[],localPanels=[],slidingLeaves=[];
  const openingMat=(vb||emu)?new T.MeshBasicMaterial({color:0x162631}):null;
  const sillMat=(vb||emu)?new T.MeshBasicMaterial({color:0xbfc4c5}):null;
  const doorGeo=(vb||emu)?new T.BoxGeometry(.045,2.14,1.10):null;
  const sillGeo=(vb||emu)?new T.BoxGeometry(.14,.06,1.13):null;
  for(let i=0;i<count;i++){
    const reverse=(vb||emu)&&i>0&&i===count-1;
    const type=vb?(!i||reverse?'cab':'vb'):emu?(!i||reverse?'local':'emu'):
      freight?(i?'c'+((i*13+Math.floor(i/4)*3)%8):'wag'):i?'gj':'wap';
    const panto=(type==='vb'&&i%4===2)||(type==='emu'&&i%3===1);
    const firstClass=type==='emu'&&(i===3||i===8);
    const key=type+(lite?'low':'high')+(panto?'-pantograph':''),matKey=type+(lite?'low':'high')+(firstClass?'-first':'');
    if(!trainPaint.has(matKey))trainPaint.set(matKey,new T.MeshPhongMaterial({map:drawAtlas(type,lite,false,false,firstClass),
      color:0xffffff,vertexColors:true,side:T.DoubleSide,shininess:38,specular:0x272b30}));
    if(!trainModels.has(key)){
      const near=build(type,lite,false,panto),far=type==='cab'||type==='wap'||type==='wag'||type==='local'?near:build(type,lite,true,panto);
      trainModels.set(key,{near,far});
    }
    const model=trainModels.get(key),mesh=new T.Mesh(model.near,trainPaint.get(matKey));
    mesh.name=kind+'-'+(i+1);
    mesh.castShadow=!lite;mesh.receiveShadow=true;
    if(CabSkin.available(type))mesh.add(CabSkin.mesh(type,actor,reverse));
    else if(type==='local'&&WR.front)mesh.add(localNose(reverse,actor));
    const detail=emu?window.BlenderRailAssets?.mesh(type==='local'?'emuCab':'emuCoach'):vb?window.BlenderRailAssets?.mesh(type==='cab'?'vbCabDetail':'vbCoachDetail'):null;
    if(detail){detail.name='Blender Mumbai rolling-stock detail';mesh.add(detail)}
    if(!i)lights(mesh,vb,!!(emu&&WR.front));
    if(i===count-1){
      // Two low-intensity tail markers, attached to the end vehicle through turnouts.
      const lens=new T.SphereGeometry(.08,7,5);
      const m=new T.MeshBasicMaterial({color:0xf11814});
      for(const s of [-1,1]){
        const tail=new T.Mesh(lens,m);
        if(emu&&CabSkin.available('local'))tail.position.set(.856*s,2.094,.317);
        else if(vb&&CabSkin.available('cab'))tail.position.set(1.097*s,1.95,.638);
        else if(emu&&WR.front)tail.position.set(1.22*s,1.972,.244);
        else tail.position.set((vb?.95:emu?1.254:1.11)*s,vb?1.55:emu?2.18:freight?.721:1.98,vb?.09:emu?.4:freight?14.938:23.9);
        mesh.add(tail);
      }
    }
    if(vb&&CabSkin.images.side){
      const side=reverse?1:-1;
      slidingLeaves.push(blueDoors(mesh,side,trainPaint.get(matKey),type==='cab'));
      for(const {z} of vestibules(type==='cab')){
        const sill=new T.Mesh(sillGeo,sillMat);sill.position.set(side*1.67,1.155,z);mesh.add(sill)
      }
    }else if(vb){for(const {z} of vestibules(type==='cab')){
      const side=reverse?1:-1,door=new T.Mesh(doorGeo,openingMat),sill=new T.Mesh(sillGeo,sillMat);
      door.position.set(side*1.651,2.27,z);sill.position.set(side*1.69,1.18,z);
      door.visible=sill.visible=false;mesh.add(door,sill);doorPanels.push({door,sill})
    }}
    if(emu&&player&&WR.body){
      for(const side of [-1,1]){
        const shift=localLeaves(mesh,side,trainPaint.get(matKey));
        if(side===(reverse?1:-1))slidingLeaves.push(shift);
      }
    }else if(emu&&player){for(const z of [5.08,11.03,16.99])for(const side of [-1,1]){
      for(const dir of [-1,1]){const leaf=new T.Group();
        const metal=new T.Mesh(new T.BoxGeometry(.065,2.27,.86),new T.MeshLambertMaterial({color:0xc9c5bd}));
        const glass=new T.Mesh(new T.BoxGeometry(.077,.73,.56),new T.MeshLambertMaterial({color:0x344853}));
        const stripe=new T.Mesh(new T.BoxGeometry(.079,.53,.86),new T.MeshLambertMaterial({color:0xa71d60}));
        glass.position.y=.48;stripe.position.y=-.68;leaf.add(metal,glass,stripe);leaf.position.set(side*1.657,2.29,z+dir*.43);leaf.visible=false;mesh.add(leaf);
        localPanels.push({leaf,z,side,dir,platform:side===(reverse?1:-1)})
      }
    }}
    group.add(mesh);
    const span=freight?(i?15:24):emu?22:type==='wap'?21:24;
    const wagon=freight&&i>0;
    const six=type==='wap'||type==='wag',axles=[];
    const wheelR=six?.54:wagon?.387:.455,center=six?4.45:wagon?1.79:3.8;
    for(const k of [center,span-center]){
      if(six)axles.push(k-1.85,k,k+1.85);
      else {const spacing=wagon?.86:1.28;axles.push(k-spacing,k+spacing)}
    }
    mesh.rotation.order='YXZ';
    cars.push({mesh,span,reverse,lag:length,model,axles,wheelR,detail});length+=span;
  }
  const wheels=new T.InstancedMesh(new T.CircleGeometry(1,lite?10:18).rotateY(Math.PI/2),discMaterial(),count*12);
  const joints=new T.InstancedMesh(new T.BoxGeometry(),connectorMaterial(),count);
  wheels.name='running-gear';joints.name='inter-car';
  for(const batch of [wheels,joints]){
    batch.frustumCulled=false;batch.receiveShadow=!lite;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  group.add(shadows,wheels,joints);
  function update(front,track,hideLead=false,cameraAt=front,dir=1,elevation=0,speed=0,inside=false){
    let shadeCount=0,wheelCount=0,jointCount=0;
    const motion=Math.min(1,Math.abs(speed)/23),running=motion*(.76+.24*motion);
    dummy.rotation.order='YXZ';
    for(let i=0;i<cars.length;i++){
      const car=cars[i],{mesh,span,reverse,lag,model}=car;
      const nose=front-dir*lag,tail=nose-dir*span,dist=Math.abs(cameraAt-nose);
      const x1=track(nose),x2=track(tail),theta=Math.atan2(x2-x1,span*dir);
      const near=dist<(lite?710:1100);
      mesh.visible=near&&!(hideLead&&i===0)&&!(inside&&i===1);
      if(!near)continue;
      mesh.geometry=dist>(lite?85:175)?model.far:model.near;
      if(car.detail)car.detail.visible=dist<(lite?55:100);
      if(mesh.morphTargetInfluences?.length)mesh.morphTargetInfluences[0]=1-pantoAmount;
      mesh.castShadow=!lite&&dist<180;
      // Location rather than a frame counter drives motion. A parked coach
      // remains still. Following cars feel the same irregularity in sequence.
      const mid=(nose+tail)*.5,phase=mid*.185;
      const lift=running*(.008*Math.sin(phase*2.6)+.004*Math.sin(mid*.823));
      const roll=running*(.0036*Math.sin(phase)+.0011*Math.sin(.664*mid));
      const pitch=running*.00044*Math.sin(phase*1.5)*(reverse?-1:1);
      mesh.position.set(reverse?x2:x1,elevation+lift,-(reverse?tail:nose));
      mesh.rotation.set(pitch,theta+(reverse?Math.PI:0),roll*(reverse?-1:1));
      if(mesh.visible&&dist<(lite?48:98)){
        const r=car.wheelR;
        dummy.scale.set(1,r,r);
        for(const d of car.axles){
          const station=nose-dir*d,xc=track(station),yaw=Math.atan2(track(station-.5)-track(station+.5),1);
          dummy.rotation.set(-station/r,yaw,0);
          const dx=.933*Math.cos(yaw),dz=.933*Math.sin(yaw);
          for(const side of [-1,1]){
            dummy.position.set(xc+side*dx,elevation+r,-station-side*dz);
            dummy.updateMatrix();wheels.setMatrixAt(wheelCount++,dummy.matrix)
          }
        }
      }
      if(i>0&&dist<335&&!(hideLead&&i===1)){
        const previous=cars[i-1].mesh;
        const axle=freight||(!vb&&!emu&&i===1);
        const jointYaw=Math.atan2(track(nose-3)-track(nose+3),6);
        // Follow the tangent at the coupling while each adjoining vehicle
        // pivots independently. Overlap hides the inside of curved joints.
        const flex=.32+1.7*Math.abs(Math.sin(theta-jointYaw));
        dummy.rotation.set(0,jointYaw,.5*(mesh.rotation.z+previous.rotation.z));
        dummy.position.set(x1,(previous.position.y+mesh.position.y)*.5+(axle?(freight?.68:.95):2.36),-nose);
        dummy.scale.set(axle?.54:vb?2.91:1.92,axle?.31:vb?2.89:2.47,axle?.75:flex);
        dummy.updateMatrix();joints.setMatrixAt(jointCount++,dummy.matrix)
      }
      if(dist<420){
        dummy.position.set((x1+x2)*.5,elevation-.028,-(tail+nose)*.5);
        dummy.rotation.set(0,theta,0);dummy.scale.set(freight?4.6:5,1,span+.02);
        dummy.updateMatrix();shadows.setMatrixAt(shadeCount++,dummy.matrix);
      }
    }
    wheels.count=wheelCount;wheels.visible=wheelCount>0;
    joints.count=jointCount;joints.visible=jointCount>0;
    if(wheelCount)wheels.instanceMatrix.needsUpdate=true;
    if(jointCount)joints.instanceMatrix.needsUpdate=true;
    shadows.count=shadeCount;shadows.instanceMatrix.needsUpdate=true;
  }
  update(0,()=>0);
  return {group,length,update,setPantograph(amount){pantoAmount=Math.max(0,Math.min(1,amount))},setDoors(amount=0){
    for(const shift of slidingLeaves)shift(amount);
    for(const {leaf,z,dir,platform} of localPanels){const open=platform?amount:0;leaf.visible=open<.99;leaf.scale.z=Math.max(.01,1-open);leaf.position.z=z+dir*(.43+open*.43)}
    for(const {door,sill} of doorPanels){door.visible=sill.visible=amount>.015;door.scale.z=Math.max(.015,amount);sill.scale.z=Math.max(.015,amount)}
  }};
};
})();
