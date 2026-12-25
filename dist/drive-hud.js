// Keep a thumb-sized driving strip while running. Expanding it is sticky
// until the next call, so it never closes during a lever adjustment.
window.DriveHUD=(()=>{
 const by=id=>document.getElementById(id);
 let run=false,folded=false;
 function set(c){
   folded=!!c;
   by('game').classList.toggle('onRun',run);
   by('game').classList.toggle('folded',folded);
   by('compactDrive').hidden=!folded;
   by('fold').hidden=!run||folded;
 }
 function reset(){run=false;set(false)}
 function toggle(){if(run)set(!folded)}
 by('fold').onclick=by('unfold').onclick=toggle;
 for(const [id,other] of [['lessDrive','brake'],['moreDrive','throttle'],['neutralDrive','coast']])by(id).onclick=()=>by(other).click();
 const horn=by('quickHorn');
 horn.onpointerdown=e=>{e.preventDefault();horn.setPointerCapture(e.pointerId);honk(true,false)};
 horn.onpointerup=horn.onpointercancel=()=>honk(false,false);
 horn.onclick=e=>{if(!e.detail)blast(false)};
 function frame(f,hold,replaying){
   const s=f.state,car=s[f.active];
   const moving=!!s.journey&&!s.done&&!replaying&&!s.canSwitch&&!f.stationOps&&!s.dwell&&(car.v>(run ? .05 : .55));
   if((!hold||!moving)&&moving!==run){run=moving;set(run)}
   if(!folded)return;
   const state=car.auto?'Assist':car.needsPower?'Coast 0%':Math.abs(car.power)<.01?'Coast':(car.power>0?'P':'B')+Math.round(Math.abs(car.power)*100)+'%';
   const info=Math.round(car.v*3.6)+' / '+Math.round(car.limit*3.6);
   const el=by('runSpeed');
   if(el.firstChild.nodeValue!==info)el.firstChild.nodeValue=info;
   const status='km/h · '+state;
   if(el.lastElementChild.textContent!==status)el.lastElementChild.textContent=status;
   el.dataset.signal=f.authority?.aspect||'green';
 }
 return {frame,toggle,reset}
})();
