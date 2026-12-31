// Focus mode: one next action at stations and a compact driving strip by default.
// Full controls remain available throughout the journey; physics are delegated
// to the exact same existing buttons and keyboard handlers.
window.DriveHUD=(()=>{
 const by=id=>document.getElementById(id);
 let run=false,folded=false,stage='other',eligible=false,previousAction=null;
 function arrow(id){if(previousAction===id)return;by(previousAction)?.classList?.remove('nextAction');previousAction=id;if(id)by(id)?.classList?.add('nextAction')}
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
 function reset(){run=false;eligible=false;stage='other';arrow(null);set(false)}
 function toggle(){if(eligible)set(!folded)}
 for(const id of ['fold','unfold','prepMore','opsMore'])by(id).onclick=toggle;
 for(const [id,other] of [['lessDrive','brake'],['moreDrive','throttle'],['neutralDrive','coast'],['downDrive','powerDown'],['quickStop','urgent']])by(id).onclick=()=>by(other).click();
 const horn=by('quickHorn');
 horn.onpointerdown=e=>{e.preventDefault();horn.setPointerCapture(e.pointerId);honk(true,false)};
 horn.onpointerup=horn.onpointercancel=()=>honk(false,false);
 horn.onclick=e=>{if(!e.detail)blast(false)};
 function frame(f,hold,replaying){
   const s=f.state,car=s[f.active],op=f.stationOps;
   const nextEligible=!!s.journey&&(!s.done||!!op)&&!replaying&&!s.canSwitch;
   const nextStage=!nextEligible?'other':!by('powerPrep').hidden?'workflow':
      op?(op.phase==='dispatch'&&op.released&&(car.auto||car.power>=0)?'depart':'workflow'):'drive';
   const moving=nextEligible&&!op&&!s.dwell&&car.v>(run?.05:.55);
   if(nextEligible!==eligible||nextStage!==stage){
     const entered=!eligible&&nextEligible,station=nextStage==='workflow'&&stage!=='workflow';
     eligible=nextEligible;stage=nextStage;run=moving;
     set(eligible&&(entered||station||folded));
   }else if(moving!==run){run=moving;by('game').classList.toggle('onRun',run)}
   const mode=by('modeDrive'),assist=by('routeAssist'),pin=by('stopPin');
   if(mode&&assist&&pin&&window.DrivingGuide?.journeyApproach){
     const automatic=!!window.AutoDrive?.enabled;
     by('driveModeBar').hidden=!s.journey||replaying||s.done;
     mode.disabled=f.active!=='vb';mode.textContent=automatic?'Auto Drive: ON':'Auto Drive: OFF';mode.setAttribute('aria-pressed',String(automatic));
     const a=nextEligible&&stage==='drive'&&window.DrivingGuide.journeyApproach(s);
     assist.hidden=!a;pin.hidden=true;
     if(a){
       const g=f.visual?.compressed,metres=d=>g?g.map(car.s+d)-g.map(car.s):d,dist=d=>{const m=metres(d);return m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m'};
       by('approachStop').textContent=(a.stopWarning?'Slow for ':'Stop at ')+a.stop+' · '+dist(a.gap)+(a.stopWarning?' · ≤ '+a.target+' km/h':'');
       by('approachZone').textContent=a.board?(a.board.warning?'Reduce to ':'Next zone ')+a.board.limit+' km/h · '+dist(a.board.gap):'';
       assist.dataset.warning=a.stopWarning||a.board?.warning?'true':'false';
       if(metres(a.gap)>3&&metres(a.gap)<(s.local?350:700)){
         const pt=DrivingGuide.projectStop(f.visual||f,a.s,innerWidth,innerHeight);
         if(pt){pin.hidden=false;pin.style.left=pt.x+'px';pin.style.top=pt.y+'px'}
       }
     }
     // Exactly one arrow points at the next required manual action.
     let action=null;
     if(!automatic&&!replaying&&!s.done&&s.journey){
       if(!by('powerPrep').hidden&&!by('prepAction').disabled)action='prepAction';
       else if(op&&!by('opsDoor').disabled&&(['locked','ready'].includes(op.phase)||op.phase==='dispatch'&&(!op.released||!car.auto&&car.power<0)))action='opsDoor';
       else if(op?.phase==='dispatch'&&op.released)action=folded?'moreDrive':'throttle';
       else if(stage==='drive'&&!s.dwell){
         if(car.needsPower&&car.v<.1&&car.target>.3&&!car.protected)action=folded?'moreDrive':'throttle';
         else if(!car.auto&&car.power<0&&car.v<.1&&car.target>.3)action=folded?'neutralDrive':'coast';
         else if(!car.auto&&car.power>=0&&car.a>-.12&&a&&(a.stopWarning&&car.v*3.6>a.target||a.board?.warning&&car.v*3.6>a.board.limit))action=folded?'lessDrive':'brake';
       }
     }
     if(!automatic&&op?.phase==='dispatch'&&s.done&&!by('opsDoor').disabled)action='opsDoor';
     arrow(action);
   }
   if(!folded)return;
   const state=window.AutoDrive?.enabled?'Auto':car.auto?'Assist':Number.isFinite(car.manualSpeed)?'Target '+car.manualSpeed:car.needsPower?'Select speed':Math.abs(car.power)<.01?'Select speed':(car.power>0?'P':'B')+Math.round(Math.abs(car.power)*100)+'%';
   const info=Math.round(car.v*3.6)+' / '+Math.round(car.limit*3.6);
   const el=by('runSpeed');
   if(el.firstChild.nodeValue!==info)el.firstChild.nodeValue=info;
   const aspect=f.authority?.aspect||car.signal||'green';
   const signal={green:'Clear',yellow:'Caution',double:'Attention',red:'Stop'}[aspect]||'Signal';
   const overspeed=!car.auto&&car.v>car.limit+.14;
   const status='km/h · '+state+' · '+(overspeed&&aspect==='green'?'Overspeed':signal);
   if(el.lastElementChild.textContent!==status)el.lastElementChild.textContent=status;
   el.dataset.signal=aspect;el.dataset.overspeed=String(overspeed);
 }
 return {frame,toggle,reset}
})();
