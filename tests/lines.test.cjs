// The two Western Railway scenarios share chainage, traffic, render paths
// and the existing timetable. No real train operations are inferred here.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.Image=class {set src(x){this.onerror?.()}};
for(const f of ['route','alignment','sim','journey','local','corridor','world'])require('../dist/'+f+'.js');
const A=Alignment,metres=k=>1000*(k-78);
let checks=0;
function check(v,msg){assert(v,msg);checks++}
const before=A.x(metres(10));
for(const mode of [false,true]){
 A.setSixLine(mode);
 check(A.sixLine===mode,'switch applied');
 check(A.runningCount(metres(2))===(mode?6:5),'Mumbai Central to Mahim');
 check(A.runningCount(metres(10.95))===(mode?6:4),'Bandra');
 check(A.runningCount(metres(12.6))===6&&A.runningCount(metres(29.7))===6,'Khar to Borivali');
 check(A.runningCount(metres(34))===4&&A.runningCount(metres(56))===4,'Dahisar to Virar');
 check(A.moves[0].code===(mode?'BA':'MM')&&A.moves[1].code==='BVI','junction references');
 check(A.moves.length===9&&A.moves.every((m,i,arr)=>m.from<m.to&&(!i||arr[i-1].to<m.from)),'ordered junctions');
 check(A.lineAt(metres(4),'slow',1)===1&&A.lineAt(metres(22),'slow',-1)===2,'slow pair');
 check(A.lineAt(metres(4),'fast',1)===3&&A.lineAt(metres(22),'fast',-1)===4,'fast pair');
 check(A.lineAt(metres(6),'express',1)===5&&A.lineAt(metres(6),'express',-1)===(mode?6:5),'express pair and shared option');
 check(A.lineAt(metres(13),'express',1)===3&&A.lineAt(metres(13),'express',-1)===4,'north of Bandra');
 check(A.x(metres(0))===A.loop(metres(0))&&A.x(metres(30))===A.loop(metres(30)),'boarding platforms');
 check(A.lineAt(metres(30))===5&&A.lineAt(metres(31))===3,'Borivali cab and road agree');
 const path=s=>[A.loop(s),A.six(s),0,upX(s),A.slowDown(s),A.slowUp(s),...(A.link(s)?[A.x(s)]:[]),...(A.upLink(s)?[A.upExpress(s)]:[])];
 let traction=true,grade=0,spacing=Infinity,west=0;
 for(let s=metres(0);s<=metres(31);s++){
   const x=A.x(s),lines=path(s);
   if(!lines.includes(x)||!lines.some(p=>Math.abs(p-A.upExpress(s))<1e-5))traction=false;
   // Only the Borivali platform road crosses the opposite running line.
   // This diamond needs time separation instead of parallel separation.
   if(mode&&(s<A.moves[1].from||s>A.moves[2].to))spacing=Math.min(spacing,Math.abs(x-A.upExpress(s)));
   grade=Math.max(grade,Math.abs(A.x(s+1)-x),Math.abs(A.upExpress(s+1)-A.upExpress(s)));
   west=Math.max(west,A.slowDown(s)-Math.min(...lines),Math.max(...lines)-A.east(s));
 }
 check(traction,'all bogie positions have matching physical rails');
 check(grade<.061,'no discontinuous change of track');
 if(mode)check(spacing>=5.59,'separate up and down crossover routes');
 check(west<.001,'yard and portal bases clear of running tracks');
 for(const stop of A.stations.filter(p=>p.km<=56)){
   const at=stop.s,tracks=[A.slowDown(at),A.slowUp(at),0,upX(at),A.loop(at),A.six(at)].slice(0,A.runningCount(at));
   check(tracks.every((v,i)=>!i||v-tracks[i-1]>=5.59),'northbound west to east order '+stop.code);
   for(const [edge,dir,width] of A.platforms(at)){
     const mid=edge+dir*width/2;
     check(tracks.every(x=>Math.abs(x-mid)-width/2>2.1),'island clearance '+stop.code)
   }
 }
 check(A.slowDown(metres(1))===LocalLine.road(metres(1)),'player slow route');
 check(Math.abs(A.slowUp(metres(.65)))<7,'adjacent running lines away from station throat');
 let closest=Infinity;
 const clearance=(s,x)=>{for(const track of path(s))closest=Math.min(closest,Math.abs(track-x))};
 RailFurniture.visit(false,metres(0),metres(31),(kind,x,y,s)=>{if(kind!=='joint')clearance(s,x)});
 for(let s=metres(0);s<=metres(31);s+=750){
   const state={journey:true,vb:{s,length:384},next:1};
   Route.signalling(state,'vb');
   for(const post of state.posts)clearance(post.s,A.postX(post.s));
 }
 check(closest>2.18,'marker and signal clearance');
 const active=new Set();let separation=Infinity,finite=true;
 for(let t=0;t<7200;t+=5){
   const state={journey:true,local:true,t,vb:{s:metres(mode?11.35:9.4)}},traffic=trafficAt(state);
   for(const a of traffic){
     if(!Number.isFinite(a.s+a.x+a.v+a.line))finite=false;
     if(Math.abs(a.s-state.vb.s)<1450)active.add(a.line);
     if(a.family==='slow')continue;
     for(const b of traffic){
       if(a===b||b.family==='slow')continue;
       const left=Math.max(a.s-(a.dir>0?a.length:0),b.s-(b.dir>0?b.length:0));
       const right=Math.min(a.s+(a.dir<0?a.length:0),b.s+(b.dir<0?b.length:0));
       for(let s=left;s<right;s+=10)separation=Math.min(separation,Math.abs(runningPath(a)(s)-runningPath(b)(s)))
     }
   }
 }
 check(finite,'finite AI geometry');
 check([2,3,4,5,...(mode?[6]:[])].every(k=>active.has(k)),'working AI on each other running line');
 check(separation>3.6,'clear junction during crossing moves');
}
check(before===A.x(metres(10)),'round-trip mode change');
for(const [number,spans,metres] of [[73,29,1450],[75,11,550]]){
 const b=Route.bridges.find(c=>c.number===number);
 check(b.boxGirder&&b.end-b.start===metres,'Vasai Creek girder length');
 check(b.spans===spans&&b.pitch===50&&b.start+b.pitch*spans===b.end,'Vasai Creek pier spacing')
}
console.log({checks});
