'use strict';
// A manual driver can stop with the rear of the train on the UP fast
// crossover. Hold an opposing service for longer than its normal headway.
const assert=require('node:assert/strict');
global.window=global;
global.Image=class {set src(value){this.onerror?.()}};
for(const f of ['route','alignment','sim','journey','corridor'])require('../dist/'+f+'.js');
const opposing=state=>trafficAt(state).find(a=>a.id==='up');
let protectedMoves=0,restores=0,minimum=Infinity;
for(const mode of [true,false]){
 Alignment.setSixLine(mode);
 for(const move of Alignment.moves.slice(0,3)){
   const crossing=Array.from({length:move.to-move.from},(_,i)=>move.from+i)
     .find(s=>Math.abs(Alignment.x(s)-5.6)<.05);
   assert.ok(crossing,'crossing with UP fast');
   const state={journey:true,upHold:null,upRate:1,upDelay:0,t:0,vb:{s:crossing+190,length:384}};
   let stopped=false,restarted=false,previous;
   for(let step=0;step<5400;step++){
     state.t+=.25;
     if(step>=4000)state.vb.s+=3;
     dispatchOpposing(state,.25);
     const train=opposing(state);
     if(!train)continue;
     if(train.working===previous?.working){
       assert.ok(Math.abs(train.s-previous.s)<6.2,'UP service cannot jump');
       assert.ok(Math.abs(train.v-previous.v)<.35,'smooth brake and release')
     }
     previous=train;
     if(!state.upRate&&state.upHold!==null){
       assert.ok(train.s>state.upHold,'stopped behind the points');
       assert.equal(train.v,0);
       stopped=true
     }
     if(stopped&&state.upRate===1)restarted=true;
     for(let s=Math.max(state.vb.s-384,train.s);s<=Math.min(state.vb.s,train.s+train.length);s+=5)
       minimum=Math.min(minimum,Math.abs(Alignment.x(s)-runningPath(train)(s)));
   }
   assert.ok(stopped&&restarted,'hold and release at '+move.label);
   protectedMoves++
 }
 const sim=new Journey();
 while(sim.t<1720){
   sim.step(1);
   if(sim.upHold===null||sim.upRate>0)continue;
   const resumed=Journey.restore(sim.serialize());
   for(let n=0;n<180;n++){
     const a=sim.step(1),b=resumed.step(1);
     assert.deepEqual(opposing(a),opposing(b),'resume preserves service position and speed');
   }
   restores++;
   break
 }
}
assert.ok(minimum>3.6,'no occupied crossover');
assert.equal(restores,2);
console.log({protectedMoves,restores,minimum});
