'use strict';
const assert=require('node:assert/strict');global.window=global;
for(const f of ['route','sim','journey','local'])require('../dist/'+f+'.js');
function order(sim,target,max){assert(sim.drive(target===0?0:Math.max(.1,target/max)));sim.vb.manualSpeed=target}
function advance(sim,n){let maxStep=0;for(let i=0;i<n;i++){let old=sim.vb.v;sim.step(1/60);maxStep=Math.max(maxStep,Math.abs(sim.vb.v-old));}assert(maxStep<.1,'no speed jumps')}
let t=new Journey();
for(const wanted of [20,40,60,80,100,120,140,160]){
 t=new Journey();order(t,wanted,160);t.vb.v=Math.max(0,wanted-20)/3.6;advance(t,1800);assert(Math.abs(t.vb.v*3.6-wanted)<.2,'settled at '+wanted+': '+t.vb.v*3.6);
}
// Independently test upper speeds before the first station's braking envelope.
const v=new Journey();order(v,160,160);v.vb.v=160/3.6;
for(const wanted of [140,120,100,80,60,40,20,0]){
 order(v,wanted,160);
 const start=v.vb.v;
 advance(v,1500);
 assert(Math.abs(v.vb.v*3.6-wanted)<.2,'settled at '+wanted);
 assert(v.vb.v<start,'speed actually reduced');
 const restored=Journey.restore(v.serialize());
 assert.equal(restored.vb.manualSpeed,wanted,'target survives checkpoint');
}
assert.equal(v.vb.v,0);
const local=new LocalJourney();local.vb.v=100/3.6;order(local,80,110);advance(local,1200);assert(Math.abs(local.vb.v*3.6-80)<.2);
console.log('verified 20 km/h target commands, real deceleration, zero-speed hold, checkpoints and local controls');
