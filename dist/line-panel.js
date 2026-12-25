// North is up. The inset expands horizontal track spacing, sampling the
// same running roads, links and traffic paths that the two renderers draw.
window.LinePanel=(()=>{
 'use strict';
 const rail=['#70dbbf','#86c3ff','#f6bb80'],ink='#edf7ff',you='#ff913b';
 let last='';
 function draw(f){
   const canvas=document.getElementById('linePanel');
   if(!canvas)return;
   const s=f.state,at=s.vb.s,A=window.Alignment;
   const show=f.view==='corridor'&&s.journey&&A&&Route.km(at)<=56&&
     document.getElementById('cameraStrip')?.hidden!==false&&
     !document.getElementById('game')?.classList.contains('clearView');
   if(canvas.hidden!==!show)canvas.hidden=!show;
   if(!show)return;
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const ratio=Math.min(2.5,window.devicePixelRatio||1);
   const key=[at,s.t,s.local,A.sixLine,w,h,ratio].join('/');
   if(key===last)return;
   last=key;
   const width=Math.round(w*ratio),height=Math.round(h*ratio);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   const g=canvas.getContext('2d');if(!g)return;
   g.setTransform(width/w,0,0,height/h,0,0);g.clearRect(0,0,w,h);
   const top=h<130?26:33,bottom=h-41,span=1500;
   const near=at-600,far=at+900,Y=m=>bottom-(m-near)*(bottom-top)/span;
   const paths=[A.slowDown,A.slowUp,A.fastDown,()=>5.6,A.loop,A.upRoad];
   const count=A.runningCount(at),rows=[];
   // Compress the extra width of large station islands, keeping the actual
   // order and all switch junctions. This keeps the paired labels readable.
   const compress=x=>x< -6 ? -6+(x+6)*.56 : x>17 ? 17+(x-17)*.51 : x;
   let west=Infinity,east=-Infinity;
   for(let m=near;m<=far;m+=25){
     const n=A.runningCount(m),x=paths.map(path=>path(m));
     west=Math.min(west,x[0]);east=Math.max(east,...x.slice(0,n));
     rows.push({m,x,n})
   }
   const X=x=>24+(compress(x)-compress(west))*(w-48)/(compress(east)-compress(west));
   const route=s.local?A.slowDown:A.x;
   // At Borivali the express visits a platform road before rejoining 3.
   const branch=A.moves.slice(0,3).find(m=>at>m.from&&at<m.to);
   const line=A.lineAt(at,s.local?'slow':'express');
   const section=branch&&!s.local?(branch.entering?'3 to 5':'5 to 3'):String(line);
   const here=Route.nearest(at);
   const area=branch?.code||(A.upLink(at)?A.moves[0].code:here.code);
   const title=area+'  ·  '+count+' lines';
   const label='You  ·  '+(section.length>1?section:'Line '+section);
   function text(t,x,y,color,size,align='center',weight=600){
     g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;
     g.font=weight+' '+size+'px Inter, system-ui, sans-serif';g.fillText(t,x,y)
   }
   text(title,13,top*.49,ink,13,'left');
   text(label,w-13,top*.49,you,13,'right',700);
   g.lineCap='round';g.lineJoin='round';
   function stroke(points,color,size){
     g.beginPath();
     g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
     g.lineWidth=size;g.strokeStyle=color;g.stroke()
   }
   g.save();g.beginPath();g.rect(4,top,w-8,bottom-top);g.clip();
   for(let i=0;i<6;i++){
     let open=false;
     g.beginPath();
     for(const row of rows){
       if(i>=row.n){open=false;continue}
       const x=X(row.x[i]),y=Y(row.m);
       if(!open)g.moveTo(x,y);else g.lineTo(x,y);
       open=true
     }
     g.strokeStyle=rail[i>>1]+'a6';g.lineWidth=2.2;g.stroke()
   }
   for(const [link,path] of [[A.upLink,A.upExpress],[A.link,A.x]]){
     const curve=rows.filter(r=>link(r.m)).map(r=>[X(path(r.m)),Y(r.m)]);
     if(curve.length>1){stroke(curve,'#0c1d29',5);stroke(curve,'#efc18f',2)}
   }
   // Arrows indicate up and down workings, even when the line is empty.
   function arrow(x,y,d,color,r){
     stroke([[x-r,y+d*r*.5],[x,y-d*r*.5],[x+r,y+d*r*.5]],color,1.9)
   }
   for(let i=0;i<rows.at(-1).n;i++){
     const atHead=rows.at(-1).x;
     if(atHead.some((x,j)=>i>j&&Math.abs(X(x)-X(atHead[i]))<10))continue;
     arrow(X(atHead[i]),top+6,i%2?-1:1,rail[i>>1],3.4)
   }
   function train(position,dir,length,path,own){
     if(position<near-length||position>far+length)return;
     const car=[];
     for(let d=0;d<=length;d+=12){
       const m=position-d*dir;car.push([X(path(m)),Y(m)])
     }
     const [x,y]=car[0];
     stroke(car,'#0d1a23',own?14:10);stroke(car,own?you:ink,own?10:6);
     if(own){g.beginPath();g.arc(x,y,7,0,2*Math.PI);g.fillStyle=you;g.fill()}
     arrow(x,y+dir*1.7,dir,'#132131',own?3.4:2.2)
   }
   for(const t of f.traffic||[]){
     if(t.family)train(t.s,t.dir,t.length,window.runningPath(t),false)
   }
   train(at,1,s.vb.length,route,true);
   g.restore();
   const cells=[];
   for(let i=0;i<count;i++){
     // Reserve one full cell for each identifier at junctions where
     // converging rails can momentarily share the same screen coordinate.
     const normal=14+(i+.5)*(w-28)/count;
     const end=X(rows[0].x[i]);
     const x=rows[0].n===count&&Math.abs(end-normal)<30 ? end : normal;
     cells.push(Math.max(x,(cells[i-1]??-10)+17))
   }
   for(let i=count-1;i>=0;i--){
     cells[i]=Math.min(cells[i],(cells[i+1]??w+4)-17);
     text(String(i+1),cells[i],bottom+11,i+1===line?you:ink,13)
   }
   const paired=count===6?'Express':'Shared';
   for(let i=0;i<count;i+=2){
     const x=Math.min(w-33,Math.max(25,(cells[i]+(cells[i+1]??cells[i]))/2));
     text(['Slow','Fast',paired][i/2],x,h-13,rail[i>>1],12,'center',600)
   }
   const alt='Western Line near '+here.name+', '+count+' running lines. '+label+'. North is up.';
   if(canvas.getAttribute('aria-label')!==alt)canvas.setAttribute('aria-label',alt)
 }
 return {draw}
})();
