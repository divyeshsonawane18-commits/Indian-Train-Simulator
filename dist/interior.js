/* Two ray-traced 360 views on the Mumbai EMU. A transparent projected
   mesh provides the intercity cabin and a fallback during texture load. */
'use strict';
(()=>{
 const cache=new Map(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function model(local){
  if(cache.has(local))return cache.get(local);
  const faces=[],add=(c,...v)=>faces.push({c,v});
  const box=(x,y,z,w,h,d,c,top=c,side=c)=>{
   const a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,n=z-d/2,f=z+d/2;
   add(c,[a,l,n],[b,l,n],[b,u,n],[a,u,n]);add(c,[a,l,f],[b,l,f],[b,u,f],[a,u,f]);
   add(side,[a,l,n],[a,l,f],[a,u,f],[a,u,n]);add(side,[b,l,n],[b,l,f],[b,u,f],[b,u,n]);
   add(top,[a,u,n],[b,u,n],[b,u,f],[a,u,f]);add(side,[a,l,n],[b,l,n],[b,l,f],[a,l,f]);
  };
  const wall=local?'#c4c6b3':'#e1ddd0',floor=local?'#6e7674':'#3d4954',trim='#829394',seat=local?'#20476c':'#28678a',vinyl=local?'#255a91':'#397e9f',end=local?10.8:11.8;
  for(let z=-end;z<end;z+=1.8){
    const d=Math.min(1.8,end-z),mid=z+d/2;
    box(0,.015,mid,3.04,.03,d,floor,'#929895','#576261');
    box(0,2.52,mid,3.04,.08,d,'#d5d8ca','#dfe3d9','#aeb7ad');
    for(let v of [-1,1]){
      const doorBay=local&&[-6.3,-.9,6.3].some(d=>Math.abs(d-mid)<.1);
      if(doorBay){box(v*1.51,2.37,mid,.12,.28,d,wall,'#dce2d9','#9aa69e');for(const side of [-1,1])box(v*1.50,1.17,mid+side*.83,.10,2.34,.14,trim,'#bfcac3','#758582');continue}
      box(v*1.51,.36,mid,.08,.72,d,wall,'#e4e5d5','#a1a99f');
      box(v*1.51,2.30,mid,.08,.44,d,wall,'#dfe2d8','#afb4a9');
      box(v*1.51,1.50,z+.04,.08,1.57,.15,wall,'#dfe2d8','#a0aaa0');
      box(v*1.48,.77,mid,.14,.08,d,trim,'#b6c3c1','#667877');
      box(v*1.48,1.99,mid,.14,.08,d,trim,'#b6c3c1','#667877');
      if(local)for(let y=.92;y<1.99;y+=.205)box(v*1.51,y,mid,.055,.038,d-.13,'#959e9b','#d8dfd7','#646d6c');
      box(v*1.20,2.16,mid,.49,.045,d-.05,'#aebcb8','#d7decf','#718481');
      for(let j=0;j<4;j++)box(v*(.98+j*.13),2.13,mid,.025,.044,d-.06,'#839996','#b1bebc','#647875');
      box(v*.90,2.13,mid,.048,.046,d,'#bac7c1','#e3e7de','#7c9690');
    }
    box(0,2.45,mid,.27,.05,d-.47,'#f0f3da','#f0f3da','#c5ccbc');
  }
  // End bulkheads with gangway doorway and small frosted window.
  for(let dir of [-1,1]){
   box(-1.02,1.21,dir*end,.96,2.42,.12,wall);box(1.02,1.21,dir*end,.96,2.42,.12,wall);
   box(0,2.18,dir*end,1.11,.48,.12,wall);
   box(0,.35,dir*(end+.04),1.08,.70,.13,'#7c8d8c');
   box(0,1.32,dir*(end+.04),1.08,1.16,.13,'#455a62');
   box(0,1.32,dir*(end-.03),.035,1.2,.08,'#bec8c4');
  }
  if(!local){
   // 2+3 AC chair car with individual reclining seats, armrests and folded trays.
   for(let z=-10.5;z<10.8;z+=1.02)for(const x of [-1.22,-.73,.40,.87,1.34]){
     box(x,.25,z,.13,.40,.44,'#72818a','#9ba8af','#44535d');
     box(x,.49,z,.45,.15,.46,'#20537a','#3d7399','#173d59');
     box(x,.91,z-.23,.48,.84,.14,'#334451','#7d8c94','#293842');
     box(x,.94,z-.145,.41,.72,.085,'#2f6e97','#5289ae','#21496c');
     box(x,.94,z-.094,.29,.57,.025,'#397ba4','#588cae','#2b6388');
     box(x,1.32,z-.13,.43,.20,.17,'#5c879c','#93b2be','#3c697f');
     box(x,.83,z-.318,.36,.29,.045,'#9ba6aa','#bdc5c7','#65727a');
     box(x,.98,z-.345,.07,.025,.02,'#344950');
     for(const a of [-.225,.225])box(x+a,.72,z,.055,.08,.43,'#46565f','#73838c','#34444e');
   }
   for(let dir of [-1,1]){
    box(0,2.27,dir*(end-.10),.87,.35,.063,'#152f42','#264456','#0e1b28');
    for(let j=0;j<12;j++)box(-.36+j*.065,2.27,dir*(end-.145),.037,.025,.01,'#81d3ea');
   }
   for(let x of [-.86,.86])box(x,2.43,0,.085,.035,23.5,'#f4f3df','#fffff2','#c6c7ba');
   cache.set(local,faces);return faces;
  }
  for(let z of [-8.6,-5.0,-1.4,2.2,5.8,9.4]){
    for(let side of [-1,1]){
     const x=side*.96,w=1.02;
     box(x,.21,z,w,.42,.44,'#79918e','#a0b0a9','#59675f');
     box(x,.47,z,w,.14,.52,seat,vinyl,'#546b69');
     box(x,.91,z-.24,w,.85,.13,seat,vinyl,'#526765');
     for(let off of [-.3,.3])box(x+off,.2,z,.055,.42,.34,'#718887');
     for(let k=0;k<5;k++)box(x,.47,z-.19+k*.09,w,.023,.022,'#718780','#b4c2b8','#6a7d73');
     for(let k=0;k<7;k++)box(x,.56+k*.10,z-.162,w,.023,.018,'#748981','#adbbb2','#596e68');
     if(!local){box(x,.52,z+.35,w,.06,.25,'#a7b2b5');box(x+side*.43,.76,z,.055,.08,.49,'#a4afb2')}
    }
    box(0,1.22,z-.54,.055,2.44,.055,'#b2c0bd','#dce3df','#728b8a');
    for(let side of [-1,1]){
      box(side*.53,2.39,z,.04,.045,1.26,'#c3d0cd','#ebf0e7','#7f9997');
      for(let off of [-.42,.24]){
        box(side*.53,2.26,z+off,.034,.24,.035,'#646f69');
        box(side*.53,2.10,z+off,.24,.034,.032,'#b3c3c0','#dce4e0','#778d8b');
        for(let d of [-1,1])box(side*.53+d*.10,2.16,z+off,.035,.11,.03,'#b3c3c0');
      }
    }
    if(local){
      box(0,2.32,z,.31,.18,.31,'#687b78','#d4dcd2','#4c5b5b');
      for(let k=0;k<3;k++){const a=k*2*Math.PI/3,xx=Math.cos(a)*.25,zz=Math.sin(a)*.25;box(xx,2.22,z+zz,.42,.035,.24,'#86958c','#c5d0c4','#758780')}
    }
  }
  cache.set(local,faces);return faces;
 }
 // Original path-traced EMU interior. The two baked camera locations match
 // app.js in coach metres. Transparent windows and door openings reveal
 // the moving 3D scene. Only the camera currently in use is decoded.
 let activeMap=null,frame=null;
 function acquire(key){
  if(activeMap?.key===key)return activeMap;
  const entry=activeMap={key},image=new Image();
  image.onload=()=>{
   if(activeMap!==entry)return;
   const source=document.createElement('canvas'),w=source.width=image.width,h=source.height=image.height;
   try{
    const g=source.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);
    entry.data=new Uint32Array(g.getImageData(0,0,w,h).data.buffer);
    entry.w=w;entry.h=h;
   }catch(e){entry.failed=true}
   source.width=source.height=1;
  };
  image.onerror=()=>{entry.failed=true};image.src=key+'.webp';
  return entry;
 }
 // Inverse perspective projection. Rays match the exterior camera. Interpolate
 // short horizontal spans and wrap longitude through the back of the coach.
 function project(map,g,W,H,pitch,yaw,focus,smooth){
  const image=g.createImageData(W,H),dest=new Uint32Array(image.data.buffer);
  const {w,h,data}=map,mul=w/(2*Math.PI),co=Math.cos(pitch),si=Math.sin(pitch);
  for(let r=0;r<H;r++){
   const y=H*.5-r-.5,U=focus*si+y*co,D=focus*co-y*si;
   let X=.5-W*.5,u=w*.5+(yaw+Math.atan2(X,D))*mul,v=h*.5-Math.atan2(U,Math.sqrt(X*X+D*D))*mul;
   let k=r*W;
   for(let c=0;c<W;){
    const n=Math.min(Math.abs(D)+Math.abs(X)<40?1:10,W-c);X+=n;
    const toU=w*.5+(yaw+Math.atan2(X,D))*mul,toV=h*.5-Math.atan2(U,Math.sqrt(X*X+D*D))*mul;
    let delta=toU-u;
    if(delta>w*.5)delta-=w;else if(delta< -w*.5)delta+=w;
    const du=delta/n,dv=(toV-v)/n;
    for(let t=0;t<n;t++){
     const xx=u<0?u+w:u>=w?u-w:u;
     const ix=xx|0,iy=Math.min(h-1,v|0),i=ix+iy*w;
     if(!smooth||iy===h-1||ix===w-1)dest[k++]=data[i];
     else{
      // Bilinear filtering when the camera comes to rest. The paired
      // channel arithmetic keeps all four channels including transparency.
      const fx=((xx-ix)*16)|0,fy=((v-iy)*16)|0;
      const a=(16-fx)*(16-fy),b=fx*(16-fy),c=(16-fx)*fy,d=fx*fy;
      const p=data[i],q=data[i+1],r=data[i+w],s=data[i+w+1],m=0xff00ff;
      const rb=((p&m)*a+(q&m)*b+(r&m)*c+(s&m)*d)>>>8;
      const ga=((p>>>8&m)*a+(q>>>8&m)*b+(r>>>8&m)*c+(s>>>8&m)*d)>>>8;
      dest[k++]=(rb&m)|((ga&m)<<8);
     }
     u+=du;v+=dv;
    }
    u=toU;v=toV;c+=n;
   }
  }
  return image;
 }
 // The door panels slide behind the jambs. Cut each panel to the opening
 // before near-plane clipping, leaving real views through the safety bars.
 function doors(g,W,H,E,focus,R,U,D,amount){
  const stop=.03;
  function toView(x,y,z){
   x-=E[0];y-=E[1];z-=E[2];
   return [R[0]*x+R[2]*z,U[0]*x+U[1]*y+U[2]*z,D[0]*x+D[1]*y+D[2]*z]
  }
  function rect(x,p,q,a,b,color){
   if(Math.abs(q-p)<.0001)return;
   const vs=[toView(x,a,p),toView(x,a,q),toView(x,b,q),toView(x,b,p)];
   g.beginPath();
   const push=([x,y,d])=>g.lineTo(W*.5+focus*x/d,H*.5-focus*y/d);
   for(let i=0;i<4;i++){
    const v=vs[i],u=vs[(i+1)%4];
    if(v[2]>stop)push(v);
    if((u[2]>stop)!==(v[2]>stop)){
     const k=(stop-v[2])/(u[2]-v[2]);
     push([v[0]+k*(u[0]-v[0]),v[1]+k*(u[1]-v[1]),stop]);
    }
   }
   g.closePath();g.fillStyle=color;g.fill()
  }
  for(const side of [-1,1]){
   const gap=side<0?amount:0;
   if(gap>.995)continue;
   const x=side*1.54;
   for(const center of [-6,0,6])for(const sign of [-1,1]){
    const origin=center+sign*.86*gap,limit=.87-.86*gap;
    const ends=[toView(x,-.01,origin),toView(x,2.24,origin),toView(x,-.01,center+sign*.87),toView(x,2.24,center+sign*.87)];
    if(ends.every(p=>p[2]<stop)||ends.every(p=>p[0]*focus>W*.5*p[2])||ends.every(p=>-p[0]*focus>W*.5*p[2])||ends.every(p=>p[1]*focus>H*.5*p[2])||ends.every(p=>-p[1]*focus>H*.5*p[2]))continue;
    const band=(l,r,lo,hi,c)=>{if(l<limit)rect(x,origin+sign*l,origin+sign*Math.min(limit,r),lo,hi,c)};
    // Nearest edge first under destination-over compositing.
    band(0,.026,-.01,2.24,'#272e30');
    band(.026,.042,-.01,2.24,'#b5babc');
    band(.056,.065,.15,.93,'#dddcd5');
    band(.065,.073,.15,.93,'#6f7372');
    for(let y=1.15;y<2.017;y+=.121){
     band(.14,.734,y,y+.012,'#d1d6d8');
     band(.14,.734,y+.012,y+.027,'#545a5c');
    }
    for(const l of [.115,.72])band(l,l+.023,1.036,2.057,'#2b3437');
    band(.114,.745,1.036,1.058,'#384142');band(.114,.745,2.036,2.057,'#384142');
    band(.115,.745,1.058,2.036,'#8cacc32a');
    // Rolled stainless-steel highlights track each moving panel.
    const A=toView(x,1.27,origin),B=toView(x,1.27,origin+sign*.86);
    const metal=g.createLinearGradient(W*.5+focus*A[0]/Math.max(stop,A[2]),H*.5-focus*A[1]/Math.max(stop,A[2]),W*.5+focus*B[0]/Math.max(stop,B[2]),H*.5-focus*B[1]/Math.max(stop,B[2]));
    const tints=['#646865','#aeafaa','#a2a49f','#c3c3bc','#bec1bf','#a1a59f','#929592','#b7bab6','#abaca9','#979891','#70716c'];
    tints.forEach((c,i)=>metal.addColorStop(i/10,c));
    band(.034,.853,.105,.129,'#6c726e');band(.034,.853,.128,.135,'#eeeae1');
    band(.034,.853,.978,.992,'#cfd2d1');band(.034,.853,.992,1.006,'#787c79');
    band(.048,.055,.12,.991,'#c6c4bc');band(.788,.796,.12,.991,'#777a73');
    band(0,.88,-.01,1.052,metal);band(0,.88,2.04,2.235,metal);
    band(0,.13,1.04,2.05,metal);band(.725,.88,1.04,2.05,metal)
   }
  }
 }
 function localCabin(cv,f,W,H,g){
  const seated=f.view==='passenger',map=acquire((f.state.local?'wr-':'vb-')+(seated?'window':'aisle'));
  if(!map.data)return false;
  const x=f.aim[0]-f.eye[0],y=f.aim[1]-f.eye[1],z=f.eye[2]-f.aim[2];
  const yaw=Math.atan2(x,z),pitch=Math.atan2(y,Math.hypot(x,z)),F=H/2/Math.tan(f.fov*Math.PI/360);
  const gap=clamp(f.stationOps?.door||0,0,1);
  const pose=[map.key,W,H,f.fov,yaw.toFixed(6),pitch.toFixed(6)].join('/');
  if(frame?.cv!==cv||frame?.pose!==pose){
   frame={cv,pose,image:project(map,g,W,H,pitch,yaw,F,false),smooth:false};
  }else if(!frame.smooth){
   frame={cv,pose,image:project(map,g,W,H,pitch,yaw,F,true),smooth:true};
  }
  if(frame.gap===gap)return true;
  frame.gap=gap;
  g.save();g.setTransform(1,0,0,1,0,0);
  g.putImageData(frame.image,0,0);g.globalCompositeOperation='destination-over';
  const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const eye=seated?[-.78,1.28,1.55]:[0,1.76,0];
  if(f.state.local)doors(g,W,H,eye,F,[co,0,-si],[-si*sp,cp,-co*sp],[si*cp,sp,co*cp],gap);
  g.restore();return true;
 }
 function draw(cv,f){
  const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(1.35,window.devicePixelRatio||1,Math.sqrt(1700000/(w*h)));
  if(!w||!h)return;const W=Math.round(w*dpr),H=Math.round(h*dpr);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const g=cv.getContext('2d');
  if((f.state.local||f.active==='vb')&&typeof Image!=='undefined'&&localCabin(cv,f,W,H,g))return;
  frame=null;
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const car=f.state[f.active],local=f.state.local,centre=car.s-(local?33:36),track=local?LocalLine.road(centre):f.active==='gj'?window.loopX(centre):(f.state.journey?Alignment.x(centre):0),floor=1.18+(local?.42:0);
  const E=[f.eye[0]-track,f.eye[1]-floor,-f.eye[2]-centre],A=[f.aim[0]-track,f.aim[1]-floor,-f.aim[2]-centre];
  let [x,y,z]=A.map((v,i)=>v-E[i]),n=Math.hypot(x,y,z)||1;x/=n;y/=n;z/=n;
  const hz=Math.hypot(x,z)||1,R=[z/hz,0,-x/hz],U=[-x*y/hz,hz,-z*y/hz],D=[x,y,z],focus=h/2/Math.tan(f.fov*Math.PI/360);
  const trans=p=>{const q=p.map((v,i)=>v-E[i]);return [R.reduce((a,b,i)=>a+b*q[i],0),U.reduce((a,b,i)=>a+b*q[i],0),D.reduce((a,b,i)=>a+b*q[i],0)]};
  const drawlist=[];
  function face(c,vs){
    let a=vs.map(trans),p=[];
    for(let i=0;i<a.length;i++){const b=a[i],v=a[(i+1)%a.length];if(b[2]>.045)p.push(b);if((b[2]>.045)!==(v[2]>.045)){const k=(.045-b[2])/(v[2]-b[2]);p.push(b.map((n,j)=>n+(v[j]-n)*k))}}
    if(p.length<3)return;
    const xy=p.map(v=>[w/2+focus*v[0]/v[2],h/2-focus*v[1]/v[2]]);
    if(xy.every(v=>v[0]<0)||xy.every(v=>v[0]>w)||xy.every(v=>v[1]<0)||xy.every(v=>v[1]>h))return;
    drawlist.push({c,xy,depth:p.reduce((n,v)=>n+v[2],0)/p.length})
  }
  for(const p of model(!!local))face(p.c,p.v);
 if(local){for(const z of [-6.3,-.9,6.3])for(const side of [-1,1]){const gap=side===-1?f.stationOps?.door||0:0;for(const direction of [-1,1]){const a=z+direction*.77*gap,b=z+direction*.77,x=side*1.486;if(gap<.99){face('#b7bdb3',[[x,.05,a],[x,.05,b],[x,2.25,b],[x,2.25,a]]);const aa=a+direction*.08,bb=b-direction*.08;if(Math.abs(bb-aa)>.03){face('#677a7f',[[x-side*.008,1.11,aa],[x-side*.008,1.11,bb],[x-side*.008,1.98,bb],[x-side*.008,1.98,aa]]);for(let h=1.2;h<1.98;h+=.19)face('#b5c2c0',[[x-side*.015,h,aa],[x-side*.015,h,bb],[x-side*.015,h+.035,bb],[x-side*.015,h+.035,aa]])}}}}}
  drawlist.sort((a,b)=>b.depth-a.depth);
  for(const p of drawlist){g.fillStyle=p.c;g.beginPath();p.xy.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
 }
 window.CoachInterior={draw,model};
})();
