'use strict';
// The weather runs in wall time even when travel or the replay is sped up.
const Conditions=(()=>{
 const presets=DrivingGuide.limits,glass=new RailRain($('rainGlass'));
 let wiper=1,last=0;
 const names=['Off','Intermittent','Fast'];
 const controls='<p>Weather</p><div id="weatherSet" class="setting"></div><p id="weatherInfo" class="fine"></p><p>Cab monitor</p><div id="monitorSet" class="setting"></div><p>Platform speakers</p><div id="paSet" class="setting"></div>';
 function bind(model){
   const change=()=>txt('weatherInfo',model.weather==='rain'?'Rain on the windscreen. Cycle wipers with J or the cab button. Mumbai locals take longer to stop.':model.weather==='haze'?'Morning haze shortens the view down the line. Watch for signals.':'Clear morning light with long sightlines.');
   addSetting('weatherSet',model,'weather',Object.entries(presets).map(([value,label])=>[label,value]),change);
   addSetting('paSet',model,'announcements',[['Faint',true],['Off',false]]);
   addSetting('monitorSet',model,'monitor',[['Braking guide',true],['Off',false]]);
   change();
 }
 function home(){
   $('title').classList.toggle('localTrip',!!opts.local);
   $('title').dataset.weather=opts.weather;
   $('skyIcon').innerHTML=icon(opts.weather);
   $('skyLabel').textContent=presets[opts.weather];
   $('weatherSelect').setAttribute('aria-label','Weather · '+presets[opts.weather]);
 }
 function apply(){
   if(sim?.local)sim.weather=opts.weather;
   $('game').dataset.weather=opts.weather;
   txt('wipeLabel','Wiper · '+names[wiper]);
   $('wipe').setAttribute('aria-label','Wiper · '+names[wiper]+' · Change speed');
   $('wipe').classList.toggle('parked',!wiper);
   last=performance.now();
 }
 function begin(checkpoint){
   const c=checkpoint?.conditions;
   if(c&&Object.hasOwn(presets,c.weather))opts.weather=c.weather;
   if(typeof c?.monitor==='boolean')opts.monitor=c.monitor;
   wiper=[0,1,2].includes(c?.wiper)?c.wiper:1;
   glass.render({weather:'clear'});apply()
 }
 function open(){
   const editing=scene==='drive',n={...opts};
   popup(editing?'DRIVE SETTINGS':'JOURNEY SETTINGS','Weather and instruments',controls,[[editing?'Apply and resume':'Apply settings',()=>{
     if(n.weather!==opts.weather)wiper=1;
     opts.weather=n.weather;opts.monitor=n.monitor;opts.announcements=n.announcements;
     if(editing){apply();saveTrip()}else home();
     dismiss()
   }]]);
   bind(n)
 }
 function cycle(){
   if(paused||scene!=='drive'||opts.weather!=='rain'||view!=='cab')return;
   wiper=(wiper+1)%3;apply();playEffect(clack);dirty=true
 }
 $('weatherSelect').onclick=open;$('wipe').onclick=cycle;
 function draw(f){
   const now=performance.now(),dt=Math.min(.12,Math.max(0,(now-last)/1000));
   last=now;
   const s=f.state,car=s[f.active],cab=f.view==='cab'&&f.look<.35;
   const wet=opts.weather==='rain';
   $('wipe').hidden=!wet||!cab||!$('rotateTools').hidden||!!replay;
   glass.render({dt,speed:car.v*3.6,weather:opts.weather,wiper,view:cab?(rig.wide?'cab':'close'):f.inside?'inside':'external',paused:paused||!!replay?.paused});
   const card=$('guide'),guidance=cab&&opts.monitor&&powerPrep?.ready&&!replay&&!stationSession?.active&&DrivingGuide.next(s);
   card.hidden=!guidance;
   const routine=guidance&&s.local&&!car.protected&&!Route.bridge(car.s);
   const duplicate=s.journey&&(stationSession?.active||!powerPrep?.ready||routine)&&now>=tempTo;
   $('cue').hidden=!!duplicate;
   if(!guidance)return;
   const a=guidance;
   txt('guideTitle',a.action);
   txt('guideName',a.name);
   txt('guideAction',a.label);
   txt('guideDist',shortDist(a.distance));
   txt('brakeText','Stopping distance  '+shortDist(a.full));
   $('brakeFill').style.width=clip(a.approach*100,0,100).toFixed(1)+'%';
   card.dataset.level=car.protected||a.demand&&car.a>-.11?'urgent':a.near?'near':'normal';
 }
 function report(s){
   return s.local?row('Driving score',s.score+' / 100')+row('Passenger comfort',s.comfort+' / 100')+row('Protection interventions',s.interventions):''
 }
 return {controls,bind,home,open,begin,draw,report,cycle,save:()=>({weather:opts.weather,wiper,monitor:opts.monitor})}
})();
