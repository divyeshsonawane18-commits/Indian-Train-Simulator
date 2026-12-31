'use strict';
const assert=require('node:assert/strict');global.window=global;global.Image=class{set src(x){this.onerror?.()}};
for(const f of ['route','alignment','sim','journey','local','corridor','station-ops','route-edit'])require('../dist/'+f+'.js');
LocalLine.useLimited();
for(const local of [true,false]){
 const plan=RouteEdit.plan({local},'journey'),g=RouteEdit.prepare(plan,local);
 let samples=0;
 function check(p,st){
  const m=p.walking?.55:.70;
  assert(st.faces.some(([edge,side,w,b,num,from,to])=>p.platform===num&&p.base===b&&p.s>=from+m&&p.s<=to-m&&(p.x-edge)*side>=m&&(p.x-edge)*side<=w-m));
  const {align}=g,lanes=[0,5.6,align.x(p.s),align.loop(p.s),align.upRoad(p.s),align.upExpress(p.s),upX(g.unmap(p.s))];
  if(align.suburban(p.s))lanes.push(align.slowDown(p.s),align.slowUp(p.s));
  else if(align.outer(p.s)==='freight')lanes.push(22+align.outerShift(p.s),28.4+align.outerShift(p.s));
  assert(lanes.every(x=>Math.abs(x-p.x)>=2.05+m-1e-8),'passenger clear of every rendered rail');
  samples++;
 }
 for(const st of g.compact){
  for(const p of g.people.get(st.code))check(p,st);
  const idx=(local?LocalLine.stops:Route.stops).findIndex(p=>p.code===st.code);
  if(idx>=0)for(let i=0;i<=200;i++)for(const p of g.boarding({index:idx,phase:'boarding',progress:i/200},st.s,local?g.local.road:g.align.x,local))check(p,st);
  assert(!g.support({x:g.align.x(st.s),s:st.s,h:1.7},st));
  assert(!g.support({x:st.faces[0][0],s:st.from-1,h:1.7},st));
 }
 console.log(local?'local':'express',samples,'passenger positions with actual traffic alignment');
}
