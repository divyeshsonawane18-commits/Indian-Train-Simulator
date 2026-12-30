// Focus mode: one next action at stations and a compact driving strip by default.
// Full controls remain available throughout the journey; physics are delegated
// to the exact same existing buttons and keyboard handlers.
window.DriveHUD=(()=>{
 const by=id=>document.getElementById(id);
 let run=false,folded=false,stage='other',eligible=false;
 function set(c){
   folded=!!c;
   const game=by('game');
   game.classList.toggle('onRun',run);
   game.classList.toggle('folded',folded);
   game.classList.toggle('focusedJourney',eligible);
   game.classList.toggle('guidedStop',eligible&&stage==='workflow');
   game.classList.toggle('readyToDepart',eligible&&stage==='depart');
   by('compactDrive').hidden=!folded;
   by('fold').hidden=!eligible||folded;
   for(const id of ['prepMore','opsMore'])by(id).hidden=!folded;
   by('unfold').setAttribute?.('aria-expanded',String(!folded));
 }
 function reset(){run=false;eligible=false;stage='other';set(false)}
 function toggle(){if(eligible)set(!folded)}
 for(const id of ['fold','unfold','prepMore','opsMore'])by(id).onclick=toggle;
 for(const [id,other] of [['lessDrive','brake'],['moreDrive','throttle'],['neutralDrive','coast'],['quickStop','urgent']])by(id).onclick=()=>by(other).click();
 const horn=by('quickHorn');
 horn.onpointerdown=e=>{e.preventDefault();horn.setPointerCapture(e.pointerId);honk(true,false)};
 horn.onpointerup=horn.onpointercancel=()=>honk(false,false);
 horn.onclick=e=>{if(!e.detail)blast(false)};
 function frame(f,hold,replaying){
   const s=f.state,car=s[f.active],op=f.stationOps;
   const nextEligible=!!s.journey&&(!s.done||!!op)&&!replaying&&!s.canSwitch;
   const nextStage=!nextEligible?'other':!by('powerPrep').hidden?'workflow':
      op?(op.phase==='dispatch'&&op.released?'depart':'workflow'):'drive';
   const moving=nextEligible&&!op&&!s.dwell&&car.v>(run?.05:.55);
   if(nextEligible!==eligible||nextStage!==stage){
     const entered=!eligible&&nextEligible,station=nextStage==='workflow'&&stage!=='workflow';
     eligible=nextEligible;stage=nextStage;run=moving;
     set(eligible&&(entered||station||folded));
   }else if(moving!==run){run=moving;by('game').classList.toggle('onRun',run)}
   if(!folded)return;
   const state=car.auto?'Assist':car.needsPower?'Coast 0%':Math.abs(car.power)<.01?'Coast':(car.power>0?'P':'B')+Math.round(Math.abs(car.power)*100)+'%';
   const info=Math.round(car.v*3.6)+' / '+Math.round(car.limit*3.6);
   const el=by('runSpeed');
   if(el.firstChild.nodeValue!==info)el.firstChild.nodeValue=info;
   const aspect=f.authority?.aspect||car.signal||'green';
   const signal={green:'Clear',yellow:'Caution',double:'Attention',red:'Stop'}[aspect]||'Signal';
   const status='km/h · '+state+' · '+signal;
   if(el.lastElementChild.textContent!==status)el.lastElementChild.textContent=status;
   el.dataset.signal=aspect;
 }
 return {frame,toggle,reset}
})();
