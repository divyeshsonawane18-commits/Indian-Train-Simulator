// Exercise the complete panel on a simple canvas spy, without GPU dependencies.
'use strict';
const assert=require('node:assert/strict');
global.window=global;global.devicePixelRatio=2;
let texts=[],curves=[],points=[],label='',checks=0,cinema=false;
const check=(v,m)=>{assert(v,m);checks++};
const ctx={
 setTransform(){},save(){},restore(){},rect(){},clip(){},fill(){},
 clearRect(){texts=[];curves=[]},beginPath(){points=[]},
 moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},
 stroke(){curves.push({color:this.strokeStyle,points})},
 arc(x,y,r){points.push([x,y])},
 fillText(t,x,y){texts.push({t,x,y})}
};
const panel={hidden:true,clientWidth:252,clientHeight:185,getContext:()=>ctx,getAttribute:()=>label,setAttribute:(k,v)=>{label=v}};
const nodes={linePanel:panel,cameraStrip:{hidden:true},game:{classList:{contains:()=>cinema}}};
global.document={getElementById:id=>nodes[id]};
global.Image=class{set src(s){this.onerror?.()}};
for(const file of ['route','alignment','local','corridor','line-panel'])require('../dist/'+file+'.js');
const s=new LocalJourney();
function render(k,view='corridor'){
 s.vb.s=(k-78)*1000;s.t++;
 const traffic=[{s:s.vb.s+240,dir:-1,length:264,family:'slow'}];
 LinePanel.draw({view,state:s,active:'vb',traffic})
}
for(const camera of ['cab','track','orbit','interior','passenger','platform']){
 render(5,camera);check(panel.hidden,camera+' free of diagram')
}
render(7);
check(!panel.hidden&&panel.width===504&&panel.height===370,'DPR-aware corridor canvas');
check(label.includes('6 running lines')&&label.includes('Line 1'),'slow line label');
check(curves.some(c=>c.color==='#edf7ff'&&c.points.length>=22),'opposing train');
check(curves.some(c=>c.color==='#ff913b'&&c.points.length>=22),'player train');
nodes.cameraStrip.hidden=false;render(2);check(panel.hidden,'hide in camera menu');
nodes.cameraStrip.hidden=true;cinema=true;render(2);check(panel.hidden,'hide controls');
cinema=false;render(56);check(!panel.hidden,'through Virar');render(56.01);check(panel.hidden,'no local roads beyond Virar');
s.journey=false;render(4);check(panel.hidden,'no diagram in overtake');s.journey=true;
s.local=false;render(3);check(label.includes('Line 5'),'express starts on 5');
render(11.85);check(label.includes('5 to 3'),'Bandra crossover text');
check(curves.some(c=>c.color==='#ff913b'&&Math.abs(c.points.at(-1)[0]-c.points[0][0])>16),'player moves on link');
render(14);check(label.includes('Line 3'),'express on fast after Bandra');
render(29.3);check(label.includes('3 to 5'),'Borivali branch');
render(30);check(label.includes('Line 5'),'platform road');
render(36);check(label.includes('4 running lines'),'four lines after Borivali');
Alignment.setSixLine(false);render(4);check(label.includes('5 running lines'),'shared layout');
render(10);check(label.includes('4 running lines'),'shared layout gap');
render(13);check(label.includes('6 running lines'),'Khar six lines');
for(const [w,h] of [[222,112],[268,152],[252,185]]){
 panel.clientWidth=w;panel.clientHeight=h;
 let safe=true;
 for(const mode of [true,false]){
  Alignment.setSixLine(mode);
  for(let m=0;m<=56000;m+=125){
   render(m/1000);
   const cells=texts.filter(x=>/^\d$/.test(x.t)).sort((a,b)=>a.x-b.x);
   safe&&=cells.length===Alignment.runningCount(s.vb.s)&&cells.every((v,i)=>i+1===Number(v.t)&&(!i||v.x-cells[i-1].x>14));
   safe&&=texts.every(t=>t.x>=10&&t.x<=w-10&&t.y>0&&t.y<h);
   safe&&=curves.every(c=>c.points.every(([x,y])=>Number.isFinite(x+y)))
  }
 }
 check(safe,w+'px numerals and markers across both layouts')
}
console.log({checks});
