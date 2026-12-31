'use strict';
const assert=require('node:assert/strict');global.window=global;global.Image=class{set src(x){this.onerror?.()}};
for(const f of ['route','station-layouts','alignment','sim','journey','local','corridor','route-edit'])require('../dist/'+f+'.js');
LocalLine.useLimited();
for(const local of [false,true]){
 const g=RouteEdit.prepare(RouteEdit.plan({local},'journey'),local);
 for(const [code,count,tracks] of [['DDR',7,7],['BA',7,8],['ADH',8,8]]){
   const st=g.compact.find(v=>v.code===code);
   assert.deepEqual(st.faces.map(f=>f[4]),Array.from({length:count},(_,i)=>i+1));
   assert.equal(new Set(g.lanes(st.s).map(x=>x.toFixed(3))).size,tracks);
   assert.equal(StationLayouts.get(code).platforms,count);
   for(const path of [g.align.x,g.local.road]){
     const face=st.faces.find(f=>Math.abs(Math.abs(f[0]-path(st.s))-2.16)<.04);
     assert(face,code+' platform adjacent to '+(path===g.align.x?'express':'local')+' road');
     assert(face[5]<=st.s-200&&face[6]>=st.s+20,code+' continuous usable platform');
   }
   for(const [edge,side,w,b,num,from,to] of st.faces)for(let s=from;s<=to;s+=1){
     const other=edge+side*w,lo=Math.min(edge,other),hi=Math.max(edge,other);
     assert(g.lanes(s).every(x=>x<=lo-2.045+1e-8||x>=hi+2.045-1e-8),code+' platform clear of every rail');
   }
   for(const p of g.people.get(code))assert(g.support(p,st));
   console.log(local?'local':'express',code,count+' faces',tracks+' tracks',st.faces[4][6]-st.faces[4][5]+'m express platform');
 }
}
