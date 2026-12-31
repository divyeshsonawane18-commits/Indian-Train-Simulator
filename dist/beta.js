'use strict';
LocalLine.useLimited();
const checkpoint=()=>opts.local?'railpilot.churchgate-virar.limited.3':'railpilot.surat.1',stopsFor=s=>(s?.local??opts.local)?LocalLine.stops:Route.stops,routeKm=s=>(s?.local??opts.local)?60.48:263;
const pacenames={journey:'Journey'};
let routePlan=null;
let powerPrep=null;let stationSession=null,stationMode=true,stationPreviousView='desk';
let saved=null,lastSave=-99,saveFailed=false,pace='journey',jumpCount=0,playerSeconds=0,usedTour=false,tripRate=1,iconMode='',fromView=null;
const clockAt=(t,secs=false)=>new Date(1000*(21600+Math.floor(t))).toISOString().slice(11,secs?19:16);
const shortDist=d=>d>999?(d/1000).toFixed(1)+' km':Math.max(0,Math.round(d))+' m';
const playDist=d=>{const g=RouteEdit.prepare(routePlan,!!sim?.local),at=sim?.[active]?.s??0;return shortDist(g?g.map(at+d)-g.map(at):d)};
function readSave(){
 try{
  const a=JSON.parse(localStorage.getItem(checkpoint()));
  if(!a||a.data?.point?.done||!['journey','four','standard','sixteen','thirtytwo','tour','real'].includes(a.pace))return null;
  const trial=(opts.local?LocalJourney:Journey).restore(a.data);
  if(!Number.isFinite(trial.vb.s))return null;
  return a
 }catch(e){return null}
}
function saveTrip(){
 if(!sim?.journey||sim.done||replay||scene==='loading')return;
 const o={sixLine:opts.sixLine,data:sim.serialize(),conditions:Conditions.save(),pace,view:rig.wide?'desk':view,lamps:{...rig.lamps},jumpCount,playerSeconds,usedTour,stationMode,autopilot:!!window.AutoDrive?.enabled,stationOps:stationSession?.serialize()||null,powerPrep:powerPrep?.serialize()||null};
 saved=o;lastSave=sim.t;
 try{localStorage.setItem(checkpoint(),JSON.stringify(o));saveFailed=false}catch(e){saveFailed=true}
}
function clearSave(){saved=null;try{localStorage.removeItem(checkpoint())}catch(e){}}
window.addEventListener('pagehide',()=>{if(scene==='drive')saveTrip()});
function tripStart(resume){
 tempTo=0;iconMode='';lastSave=-99;saveFailed=false;motionSample=null;motionReport=null;
 $('game').classList.toggle('fullTrip',!!sim.journey);
 pace='journey';
 playerSeconds=resume?(saved.pace==='journey'?Number(saved.playerSeconds)||0:sim.t/(sim.local?2.7:6.5)):0;
 jumpCount=resume?Number(saved.jumpCount)||0:0;usedTour=resume?!!saved.usedTour:pace==='tour';
 tripRate=1;fromView=null;routePlan=sim.journey&&window.RouteEdit?RouteEdit.plan(sim,pace):null;
 if(routePlan)RouteEdit.prepare(routePlan,!!sim.local);
 window.AutoDrive?.set(!!sim.journey&&(resume?!!saved.autopilot:!!opts.autopilot));
 powerPrep=new PowerPrep(resume?(saved.powerPrep||{phase:'ready'}):null,!!sim.journey);
 stationMode=!!sim.journey&&(resume?(saved.stationMode??false):opts.stationOps);
 stationSession=sim.journey?new StationOps(resume?saved.stationOps:null,sim.local?LocalLine.stops.length-1:5):null;
 stationPreviousView=opts.cabin;
 if(stationSession)syncStation(sim.snapshot());
 $('stationOps').hidden=!stationSession?.active;
 $('fast').disabled=!!sim.journey;
 $('fast').hidden=!!sim.journey;
 $('fast').title=sim.journey?'Journey pace locked':'Time multiplier (F)';
 $('fast').setAttribute('aria-label',sim.journey?'Journey pace locked':'Time multiplier')
}
// Both boarding modes have manual departures. Disarm the previous
// assisted run before any dwell can expire, including on a resumed trip.
function syncStation(state){
 const arrived=stationSession.detect(state,!stationMode&&!window.AutoDrive?.enabled&&stationSession.completed.includes(0));
 if(!state.done&&(state.dwell||stationSession.active)&&!sim.brakeHeld&&
    (sim.vb.auto||sim.vb.power!==0||!sim.needsPower))sim.drive(0);
 return arrived
}
function showHome(){
 Conditions.home();
 const full=opts.route,local=opts.local,save=full?saved:null;
 document.title='RailPilot India · '+(local?'Churchgate to Virar':full?'Mumbai Central to Surat':'Kelve Road');
 $$('.train').forEach(b=>{const on=b.dataset.id===(local?'local':full?'route':'pass');b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on)});
 $('hero').innerHTML=local?'CHURCHGATE <em>TO</em> VIRAR':full?'MUMBAI <em>TO</em> SURAT':'KELVE ROAD';
 txt('subhead',local?'Western Railway · 12-car limited-stop local':full?'20901 · Vande Bharat Express':'The morning overtake');
 $('route').innerHTML='<i>'+icon('pin')+'</i>'+(local?'<strong>Churchgate</strong><b></b>60.5 km<b></b><strong>Virar</strong>':full?'<strong>Mumbai Central</strong><b></b>263 km<b></b><strong>Surat</strong>':'Saphale<b></b><strong>Kelve Road</strong><b></b>Palghar');
 txt('localDuration',local&&save?'Saved · '+shortDist((Route.km(save.data.point.vb.s)+4.48)*1000):'33 min · 13 stations');
 txt('routeDuration',save&&!local?'Saved · '+shortDist(Route.km(save.data.point.vb.s)*1000):'36 min · 4 intermediate halts');
 txt('passDuration',(opts.long?'8 min':'90 sec')+' · '+(opts.active==='vb'?'Vande Bharat':'Gujarat Exp.'));
 txt('settingsLabel',full?(save?'Settings · Resume available':'Drive settings'):'Choose cab · Settings');
 txt('startLabel',full?'Start journey':'Start drive');
 $('timetable').innerHTML='<i>'+icon(full?'list':'swap')+'</i>'+(full?'Timetable':'Switch cab');
 $('corridor').hidden=false;
 if($('driveMode')){$('driveMode').hidden=!full;txt('driveMode',opts.autopilot?'Auto Drive: ON':'Auto Drive: OFF');$('driveMode').setAttribute('aria-pressed',String(!!opts.autopilot))}
}
if($('driveMode'))$('driveMode').onclick=()=>{opts.autopilot=!opts.autopilot;showHome()};
function takeManual(){if(window.AutoDrive?.enabled){window.AutoDrive.set(false);saveTrip()}}
function toggleAutoJourney(){
 if(!sim?.journey||replay||sim.active!=='vb'||sim.done)return;
 if(window.AutoDrive.enabled){window.AutoDrive.set(false);if(!sim.brakeHeld&&!sim.done)sim.drive(0);notice('Manual drive · You control traction and braking')}
 else{
   if(sim.brakeHeld){notice('Release the brake before enabling Auto Drive');return}
   if(powerPrep?.ready&&!stationSession?.active&&!sim.dwell&&!AutoDrive.engage(sim)){notice('Auto Drive unavailable here');return}
   AutoDrive.set(true);notice('Auto Drive on · Automatic station stops and speed limits');
 }
 saveTrip();
}
if($('modeDrive'))$('modeDrive').onclick=toggleAutoJourney;

function launch(v,resume=false){
 if(resume&&opts.route&&saved){
   let engine;
   try{engine=(opts.local?LocalJourney:Journey).restore(saved.data)}catch(e){saved=null;showHome();popup('CHECKPOINT','Unable to resume','<p>This checkpoint is incomplete. Start a new trip from the origin station.</p>',[['Back',dismiss]]);return}
   begin(views.includes(saved.view)?saved.view:v,engine)
 }else if(opts.route&&saved){popup('JOURNEY','Ready to drive?','<p>Continue your saved position using the updated journey, or start from the origin.</p>',[['Resume journey',()=>launch(v,true)],['Start fresh',()=>{clearSave();begin(v)}],['Back',dismiss]])}else{if(opts.route)clearSave();else saved=null;begin(v)}
}
function startNew(){launch(opts.cabin)}
$$('.train').forEach(b=>b.onclick=()=>{opts.local=b.dataset.id==='local';opts.route=b.dataset.id!=='pass';if(opts.local)opts.stationOps=true;saved=readSave();showHome()});
$('start').onclick=()=>launch(opts.cabin);
$('corridor').onclick=()=>launch('corridor');
$('timetable').onclick=()=>{if(opts.route)openTimetable();else{opts.active=other(opts.active);showHome()}};
$('board').onclick=()=>openTimetable();
function addSetting(id,next,key,list,change){
 const panel=$(id);function refresh(){
  panel.replaceChildren();
  for(const [label,value] of list){
   const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',value===next[key]);
   b.onclick=()=>{next[key]=value;refresh();if(change)change()};panel.append(b)
  }
 }refresh()
}
const lineChoices=[['Six lines to Bandra',true],['Published layout',false]];
const lineHint=n=>n.sixLine?'Scenario · Slow 1/2, fast 3/4, express 5/6. Express trains join 3/4 near Bandra.':'Railway references · Shared fifth line, a gap near Mahim and six running tracks from Khar to Borivali. Positions are approximate.';

function setup(){
 const n={...opts};
 const durationOpt=n.route?'<p class="fine">A continuous journey in Auto Drive: about 36 minutes for Vande Bharat, 33 minutes for the limited-stop local. Manual driving can take longer.</p>':'<p>Driving cab</p><div class="setting" id="chooseCab"></div><p>Duration</p><div class="setting" id="lengths"></div>';
 const actions=[['Apply settings',()=>{
  Object.assign(opts,n);
  showHome();dismiss()
 }]];
 if(n.route&&saved)actions.push(['Resume saved journey',()=>{Object.assign(opts,n);launch(n.cabin,true)}]);
 const trackOpt=n.route?'<p>Western line</p><div id="trackSet" class="setting"></div><p id="trackHint" class="fine"></p>':'';
 const startOpt='<p>Driving mode</p><div id="driving" class="setting"></div>';
 const checkOpt=n.route&&!n.local?'<p>Signal at Dadar</p><div class="setting" id="dadar"></div>':'';
 const stationOpt=n.route?'<p>Station operations</p><div id="stationSetting" class="setting"></div><p class="fine">Manual drive: follow the arrow for the next action. Auto Drive handles preparation, boarding, brakes, traction and station departures. Automatic boarding skips manual door handling in manual drive.</p>':'';
 const cabOpt='<p>Starting view</p><div id="cabPosition" class="setting"></div>';
 const trafficOpt=n.local?'':'<p>Gujarat Express at Kelve Road</p><div id="traffic" class="setting"></div>';
 popup(n.local?'WESTERN RAILWAY · LIMITED-STOP LOCAL':n.route?'20901 · VANDE BHARAT':'KELVE ROAD','Drive settings',durationOpt+'<p id="hint" class="fine"></p>'+trackOpt+Conditions.controls+cabOpt+startOpt+stationOpt+checkOpt+trafficOpt+'<p>Graphics</p><div id="graphics" class="setting"></div>',actions);
 function hint(){txt('hint',n.route?(n.local?'13 selected suburban stops in order.':'All scheduled halts and selected passing stations.'):(n.delayed?'Gujarat Express arrives late. Vande Bharat must slow down.':'The waiting train clears the main line for a full-speed pass.'))}
 if(n.route){


  const trackHint=()=>txt('trackHint',lineHint(n));addSetting('trackSet',n,'sixLine',lineChoices,trackHint);trackHint();
 }
 else{addSetting('chooseCab',n,'active',[['Vande Bharat','vb'],['Gujarat Express','gj']]);addSetting('lengths',n,'long',[['Quick · 90 s',false],['Long · 8 min',true]])}
 Conditions.bind(n);
 addSetting('cabPosition',n,'cabin',[['Full cab','desk'],['Close cab','cab'],['Passenger seat','passenger'],['Inside coach','interior']]);
 if($('stationSetting'))addSetting('stationSetting',n,'stationOps',[['Interactive',true],['Automatic',false]]);
 if($('driving')){if(n.route)addSetting('driving',n,'autopilot',[['Manual drive',false],['Auto drive',true]]);else addSetting('driving',n,'manual',[['Assisted',false],['Manual',true]])}
 if($('dadar'))addSetting('dadar',n,'checked',[['Clear line',false],['Stop at red',true]],hint);
 if($('traffic'))addSetting('traffic',n,'delayed',[['On time',false],['Delayed',true]],hint);
 addSetting('graphics',n,'quality',[['Auto','Auto'],['High','High'],['Light','Light']]);hint()
}
$('setup').onclick=setup;
document.querySelector('.help').onclick=()=>popup('DRIVER’S GUIDE','Your first drive',
 '<p>Full cab shows live instruments in the desk. Use Camera to switch to Close cab for more windscreen, or Trackside to watch a complete train pass. Choose Train portrait to follow the lead car. Drag across the train to change sides, drag vertically to change height and pinch or scroll to zoom. Press and hold a horn for a long blast.</p><p>Start a fresh journey from Mumbai Central. Raise the pantograph and close the main breaker before applying traction. Drag to rotate freely in Inside coach, Passenger seat and Station platform views. In Interactive station mode, open doors, wait while passengers move, close the doors, release the brake and apply power. You can then switch to assisted driving. The full express journey is designed for about 36 minutes in Auto Drive; the local takes about 33 minutes.</p><p>Power + raises the selected speed by 20 km/h; Power − lowers it by 20 km/h. The train accelerates or brakes smoothly towards that speed. Brake applies service braking; Release brake appears only when needed. A down arrow highlights the next required manual action. Auto Drive can be switched on or off at the top of the screen. There is one continuous journey duration. The minus key reduces effort one notch. Tap Release or press 0 to return to 0% power. The train stays stopped or coasts until you tap Power + or move the lever into power. E-stop applies maximum braking. Manual driving treats speed boards as advisory. Red-signal and station-stop protection remain active; Auto Drive follows posted limits.</p>'+
 row('Timetable','Tap next stop · M')+row('Switch at Kelve','Tap train name · T')+row('Full / close cab','3 / 1')+row('Change view','Camera · C')+row('Train portrait','4 · Drag to frame')+row('360° orbit','Drag · V or 2')+row('Look around','Drag in cab')+row('Zoom / reset','Pinch or scroll / 1')+row('Hide controls','Camera menu · H')+row('Power / brake / release','↑ / ↓ / 0')+row('Assist / emergency','A / X')+row('High / low horn','Space / N')+row('Show or fold controls','Controls · U')+row('Wiper speed in rain','J')+row('Headlights','L')+row('Sound / pause','S / P')+
 '<p class="fine">The controls fold away once you move. Tap Controls to reopen them. Under Settings, choose the six-line Bandra scenario or a layout based on published railway references. The cab monitor shows the next speed change or stop. At a higher limit the bar tracks your approach. In manual mode the displayed speed limit is guidance, not a traction cap. For a stop or lower limit, watch the braking prompt and ease off power early. The local takes longer to stop in rain. In Monsoon, tap the wiper button for fast, off or intermittent sweeps. Change weather at any time from Pause.</p><p class="fine">Double yellow warns of a restriction. Yellow means prepare to stop. Stop before red and wait for clearance. Green permits movement within the limit. Try Stop at red under Signal at Dadar in Settings.</p><p class="fine">The local runs to a simulated timetable. The intercity follows the 20901 timetable. Scenery, track layouts, traffic, speed limits and signal timings are approximate. Start journey begins at the origin, or offers to resume your saved trip.</p>',[['Got it',dismiss]]);
function timetable(s){
 const passed=s?.arrivals;
 let out='<div class="tt"><div class="th"><span>Station</span><span>Arrive</span><span>Depart</span></div>';
 for(const [i,p] of stopsFor(s).entries()){
  const visited=passed?.[i]!=null;
  out+='<div class="call '+(visited?'visited':s?.next===i?'upnext':'')+'"><div><strong>'+p.name+'</strong><small>'+p.code+' · '+(p.km+((s?.local??opts.local)?4.48:0)).toFixed(1)+' km'+(visited&&i?' · '+clockAt(passed[i]):'')+((s?.local??opts.local)&&StationLayouts.get(p.code)?.platforms?' · '+StationLayouts.get(p.code).platforms+' PF':'')+'</small></div><span>'+(i?clockAt(p.arr):'—')+'</span><span>'+(i===stopsFor(s).length-1?'—':clockAt(p.dep))+'</span></div>'
 }
 return out+'</div>'
}
function freeze(){paused=true;clearView(false);updateAudio();saveTrip()}
function openTimetable(){
 const moving=scene==='drive';if(moving){if(replay)return;freeze()}
 const s=moving?sim.snapshot():null;
 const buttons=moving?[['Resume',dismiss]]:[['Back',dismiss]];


 if(!opts.local)buttons.push(['Western Line stations',()=>suburbanBoard(s)]);
 if(!moving)buttons.push(['Drive this route',()=>launch(opts.cabin)]);
 popup(opts.local?'WESTERN RAILWAY · LIMITED-STOP LOCAL':'20901 · VANDE BHARAT',opts.local?'Churchgate to Virar':'Mumbai Central to Surat',
 (s?'<p>'+clockAt(s.t,true)+' IST · '+(Route.km(s.vb.s)+(s.local?4.48:0)).toFixed(1)+' / '+routeKm(s)+' km</p>':opts.local?'<p>06:06 – 07:50 IST · 60.5 km · simulated timetable</p>':'<p>06:00 – 09:05 IST · 263 km</p>')+timetable(s)+
 (opts.local?'<p class="fine">13 selected station calls, including origin and destination. Timetable and running tracks are approximate.</p>':'<p class="fine">Four intermediate halts. The simulated pass at Kelve Road is between Borivali and Vapi.</p>'),buttons)
}
function suburbanBoard(s){
 const list=Route.places.filter(p=>p.km<=56);
 const at=s?.vb?.s??list[0].s;
 const calling=new Set(['CCG','MMCT','DDR','BA','ADH','BVI','DIC','MIRA','BYR','NIG','BSR','NSP','VR']);
 const rows=list.map(p=>'<div class="substop '+(at>p.s+30?'passed':Math.abs(at-p.s)<=300?'here':'')+'"><span>'+p.code+'</span><div><strong>'+p.name+'</strong><small>'+p.local+'</small></div><b>'+(calling.has(p.code)?'●':'')+'</b><small>'+p.km+' km</small></div>').join('');
 popup('MUMBAI SUBURBAN','Churchgate to Virar','<p class="fine">Slow locals call at all 29 stations. A purple dot marks the simulated Churchgate semi-fast stops. The Vande Bharat stops at Borivali.</p>'+rows,[['Back to timetable',openTimetable]]);
 dia.scrollTop=0
}

function jumpLabel(){if(sim.atCheck)return 'Jump to Dadar approach';return sim.next===2&&sim.vb.s< -1400?'Jump to Kelve Road':'Jump to '+Route.stops[sim.next].name+' approach'}
function advanceTrip(boarding){
 if(!powerPrep?.ready||stationSession?.active){dismiss();notice('Complete train preparation and station operations first');return}
 if(boarding){
   if(!sim.dwell)return;
   syncStation(sim.snapshot());
   syncStation(sim.step(sim.dwell+.05))
 }else{if(!sim.canJump)return;sim.jump();jumpCount++}
 active=sim.active;saveTrip();dismiss();notice(boarding?'Doors closed · Release brake':'Assistance on · Approach ahead',1750)
}
function journeyPause(){
 const s=sim.snapshot(),buttons=[['Resume',dismiss],['Timetable',openTimetable]];
 if(sim.journey&&sim.active==='vb')buttons.push([window.AutoDrive?.enabled?'Switch to manual drive':'Enable Auto Drive',()=>{dismiss();toggleAutoJourney()}]);


 if(sim.alongsideTime!==null)buttons.push(['Replay overtake',()=>startReplay(other(active))]);
 buttons.push(['Weather and instruments',Conditions.open]);
 if(document.fullscreenEnabled)buttons.push([document.fullscreenElement?'Leave full screen':'Full screen',fullscreen]);
 buttons.push([saveFailed?'Return to menu':'Save and exit',back]);
 popup((sim.local?'WR LOCAL · ':'20901 · ')+pacenames[pace].toUpperCase(),'Journey paused',
 '<p>'+clockAt(s.t,true)+' IST · '+(Route.km(s.vb.s)+(s.local?4.48:0)).toFixed(1)+' / '+routeKm(s)+' km</p><p class="fine">'+
 (saveFailed?'Storage unavailable. Progress lasts only in this tab.':'Saved on this browser.')+' · '+(canvas.dataset.renderer==='canvas'?'Canvas':lite?'Light 3D':'High 3D')+'</p>'+Conditions.report(s)+renderingReport(),buttons)
}
function journeyFinish(s){
 clearSave();if(s.local){popup('ARRIVAL · VIRAR','Local journey complete',row('Distance','60.5 km')+Conditions.report(s)+row('Stations called',Object.keys(s.arrivals).length+' / '+LocalLine.stops.length)+row('Arrival',clockAt(s.t,true)+' IST')+row('Playing time',duration(playerSeconds)),[['Main menu',back]],false);return}const delay=Math.round(s.t-11100),time=clockAt(s.t,true);
 const report='RailPilot India · Mumbai Central to Surat · 20901 · '+time+' IST · '+s.score+'/100 · '+(usedTour?'Highlights':jumpCount?'With jumps':'Full drive')+' · '+duration(playerSeconds)+' played · '+(canvas.dataset.renderer==='canvas'?'Canvas':lite?'Light 3D':'High 3D');
 const buttons=[['Replay from Gujarat Express',()=>startReplay('gj')],['Copy trip result',async()=>{
  try{await navigator.clipboard.writeText(report);txt('copyHint','Result copied. You can paste it into your feedback.')}catch(e){$('copyHint').textContent=report;$('copyHint').style.userSelect='text'}
 }],['Main menu',back]];
 popup('ARRIVAL · SURAT','Journey complete',row('Distance','263 km')+row('Driving score',s.score+' / 100')+row('Arrival',time+' IST')+row('Schedule',Math.abs(delay)<30?'On time':duration(Math.abs(delay))+(delay>0?' late':' early'))+row('Playing time',duration(playerSeconds))+row('Kelve Road pass',s.alongsideTime==null?'—':clockAt(s.alongsideTime,true))+'<p id="copyHint" class="fine">Tell your host which part felt most like a real journey and what took you out of it.</p>',buttons,false)
}
function updatePrepPanel(s){const prep=powerPrep,needed=s.journey&&prep&&!prep.ready&&!replay;$('powerPrep').hidden=!needed;if(!needed)return;const label={brake:'Driving brake applied',down:'Pantograph lowered',raising:'Pantograph rising',breaker:'Overhead contact established'};txt('prepTitle',label[prep.phase]);txt('prepBadge',prep.phase==='breaker'?'25 kV':'0 kV');txt('prepDetail',window.AutoDrive?.enabled?'Auto Drive · Preparing traction supply':prep.phase==='brake'?'Release the driving brake. Station holding interlock remains active.':prep.phase==='down'?'Raise pantograph before applying traction.':prep.phase==='raising'?'Wait for contact with the overhead wire.':'Close the main circuit breaker to energise traction.');const b=$('prepAction');b.disabled=prep.phase==='raising';b.textContent=prep.phase==='brake'?'Release brake':prep.phase==='down'?'Raise pantograph':prep.phase==='raising'?'Raising…':'Close main breaker'}
$('prepAction').onclick=()=>{if(paused||!powerPrep)return;if(powerPrep.releaseBrake()){stationSession?.releaseForPreparation();sim.drive(0);playEffect(hiss);saveTrip()}else if(powerPrep.raise()){playEffect(hiss);saveTrip()}else if(powerPrep.closeBreaker()){playEffect(clack);setView('platform');notice('Traction supply on · Open platform doors');saveTrip()}};
$('prepView').onclick=()=>setView('platform');
function updateStationPanel(s){
 const op=stationSession,call=op?.call;
 $('stationOps').hidden=!(s.journey&&call&&!replay&&powerPrep?.ready);
 if(!s.journey||!call||replay||!powerPrep?.ready)return;
 const p=stopsFor(s)[call.index],phase=call.phase,profile=Alignment.profile(p.s);
 txt('opsStation',p.name+' · '+(s.local?'Line 1 · Limited-stop local':profile?.platform?'PF '+profile.platform:'Station call'));
 const held=op.brakeHeld||sim.brakeHeld,wait=window.AutoDrive?.enabled&&s.dwell>0?Math.ceil(s.dwell/Math.max(1,tripRate)):0;
 const labels={locked:'Doors locked',opening:'Opening doors',boarding:'Passengers boarding',ready:'Boarding complete',closing:'Closing doors',dispatch:op.final?'Arrival complete':held?'Brake applied':'Ready to depart'};
 const detail={locked:'Open platform-side doors.',opening:'Wait for the door cycle.',boarding:'Passengers alight, then board. '+Math.ceil(Math.max(0,12-call.elapsed))+' s remaining.',ready:'Close doors when boarding is clear.',closing:'Checking door interlock…',dispatch:op.final?'Finish your journey.':held?'Release the brake before applying power.':'Ready · Tap Power + to depart now.'};
 txt('opsTitle',labels[phase]);txt('opsDetail',window.AutoDrive?.enabled?'Auto Drive · '+labels[phase]+(phase==='boarding'?' · '+Math.ceil(Math.max(0,12-call.elapsed))+' s':wait?' · departure in '+wait+' s':held&&phase==='dispatch'?' · Release brake to continue':''):detail[phase]);txt('opsBadge',phase==='dispatch'?'DOORS LOCKED':'0 KM/H');
 $('opsProgress').hidden=!['opening','boarding','closing'].includes(phase);
 $('opsFill').style.width=(phase==='boarding'?op.progress*100:phase==='opening'?call.door*100:(1-call.door)*100)+'%';
 const button=$('opsDoor');
 button.disabled=!['locked','ready','dispatch'].includes(phase)||(phase==='dispatch'&&!op.final&&!held);
 button.textContent=phase==='locked'?'Open doors':phase==='ready'?'Close doors':phase==='dispatch'?(op.final?'Finish journey':held?'Release brake':'Brake released'):labels[phase];
}
$('opsDoor').onclick=()=>{
 if(replay||paused||!powerPrep?.ready||!stationSession?.active)return;
 if(window.AutoDrive?.enabled)takeManual();
 if(stationSession.phase==='locked'){
   if(stationSession.call.index!==0)stationPreviousView=rig.wide?'desk':view;
   stationSession.open();setView('platform');playEffect(hiss);saveTrip();
 }else if(stationSession.phase==='ready'){stationSession.close();playEffect(clack);saveTrip()}
 else if(stationSession.phase==='dispatch'){if(stationSession.final){stationSession.dispatch();finish()}else if(stationSession.brakeHeld||sim.brakeHeld)drive(0,true)}
};
$('opsView').onclick=()=>{if(stationSession?.active)setView('platform')};
function dispatchStation(power){
 if(!powerPrep?.ready||!stationSession?.active||stationSession.phase!=='dispatch'||stationSession.final||stationSession.brakeHeld||sim.brakeHeld||!Number.isFinite(power)||power<=0)return false;
 if(!stationSession.departManual(sim,power))return false;
 if(view==='platform')setView(stationPreviousView==='platform'?'desk':stationPreviousView);
 saveTrip();notice('Departing · Tap Power + to increase target speed',2200);
 return true
}
function tickTrip(dt){
 playerSeconds+=dt;
 const was=sim.canSwitch,waiting=sim.dwell>0,before=stationSession?.phase,originCall=stationSession?.call?.index===0;
 routePlan=routePlan||RouteEdit.plan(sim,pace);
 tripRate=RouteEdit.spacing(routePlan.rate,routePlan.local,routePlan.fixed).rateAt(sim.vb.s);
 const s=RouteEdit.step(sim,stationSession,powerPrep,routePlan,dt,!!window.AutoDrive?.enabled,
  state=>{if(stationSession&&syncStation(state)){tempTo=0;saveTrip()}},
  ()=>{if(view==='platform')setView(stationPreviousView==='platform'?'desk':stationPreviousView)});
 if(originCall&&view==='platform'&&(stationSession?.phase==='dispatch'||stationSession?.completed.includes(0))){setView(stationPreviousView==='platform'?'desk':stationPreviousView);notice('Doors secured · Ready to depart',1800)}
 if(was!==s.canSwitch)notice(s.canSwitch?'Kelve Road · Tap the train name to switch cabs':'Back on Vande Bharat · Next halt Vapi',3700);
 if(s.t-lastSave>25||waiting!==!!s.dwell||was!==s.canSwitch||before!==stationSession?.phase)saveTrip();
 return s;
}
function routeCue(s){
 if(powerPrep&&!powerPrep.ready)return 'Train preparation · '+(powerPrep.phase==='brake'?'Release brake':powerPrep.phase==='breaker'?'Close main breaker':'Raise pantograph');
 const v=s.vb,p=stopsFor(s)[s.next],d=p.s-v.s,k=Route.km(v.s),near=RouteEdit.selectedPlaces(s.local).reduce((a,q)=>Math.abs(a.s-v.s)<=Math.abs(q.s-v.s)?a:q),b=Route.bridge(v.s);
 if(stationSession?.active)return stationSession.phase==='dispatch'?'Doors locked · '+(stationSession.final?'Journey complete':(stationSession.brakeHeld||sim.brakeHeld)?'Release brake':(window.AutoDrive?.enabled&&s.dwell?'Automatic departure in '+Math.ceil(s.dwell/Math.max(1,tripRate))+' s':'Power + to depart')):'Station operations · '+stopsFor(s)[stationSession.call.index].name;
 if(s.done)return s.local?'Welcome to Virar':'Welcome to Surat';
 if(s.local){if(s.dwell>0)return p.name+' · Boarding';if(b)return b.name+' · Bridge crossing';if(v.protected)return 'Protection active · Ease off power';if(d<900)return p.name+' · '+playDist(d)+' to stop';return LocalLine.districts[near.code]+' · Next '+p.name+' · '+playDist(d)}
 if(view==='platform'&&rig.platformAnchor){const a=rig.platformAnchor,st=Route.places.find(p=>p.code===a.code),gap=v.s-a.s;return (st?.name||'Station')+' · '+(gap<0?'Train approaching · '+playDist(-gap):gap<v.length?'Train passing':'Train passed · Choose another camera') }
 if(s.dwell>0)return p.name+' · Doors open · '+duration(Math.ceil(s.dwell))+' to departure';
 if(s.gate!=null&&s.gate-v.s<=2800){
   if(s.ddrRelease)return 'Dadar · Held at red · '+Math.ceil(s.ddrRelease-s.t)+' s';
   const left=s.gate-v.s;
   return 'Dadar · '+(left>1975?'Double yellow · Restriction ahead':left>975?'Caution · Expect red':'Stop in '+playDist(left))
 }
 if(s.ddrRelease&&s.t-s.ddrRelease<11)return 'Dadar · Signal clear · '+(v.auto||v.power>0?'Departing':'Apply power');
 if(!v.auto&&v.v<.25&&v.target>1)return 'Stopped · Tap Power + to depart';
 if(v.protected)return 'Protection active · Ease off power';
 const inbound=window.Alignment?.moves.find(m=>m.entering&&v.s>=m.from-205&&v.s<=m.to);
 if(inbound)return inbound.label+' · '+inbound.limit+' km/h';
 if(d<1650)return p.name+' · '+playDist(d)+' to stop · '+Math.round(v.target*3.6)+' km/h target';
 if(k<.04)return 'Mumbai Central · Drag to look around';
 const move=window.Alignment?.moves.find(m=>v.s>=m.from-165&&v.s<=m.to);
 if(move&&k>.07)return move.label+' · '+move.limit+' km/h';
 if(k<.34){
   const local=trafficAt(s).find(a=>a.id==='dfcDown');
   if(local&&Math.abs(local.s-v.s-132)<340)return 'Virar slow local · On your left'
 }
 if(b)return b.name+' · Bridge crossing';
 if(Math.abs(near.s-v.s)<340)return (near.stop?'Leaving ':'Passing ')+near.name;
 if(k<56){
  const next=RouteEdit.selectedPlaces(false).find(q=>q.s>v.s);
  return next.name+' · '+playDist(next.s-v.s)+(next.stop?' to stop':' · Pass through')
 }
 if(k>62&&k<63.4)return 'Western freight corridor on your right';
 if(k>71.8&&k<76.76)return 'Kelve Road · Overtake ahead';
 if(k>137&&k<139.6)return 'Entering Gujarat';
 if(k>254)return 'Surat approach · '+playDist(d);
 if(!v.auto)return 'Next stop · '+p.name+' · '+playDist(d);
 return p.name+' · '+playDist(d)+' · Due '+clockAt(p.arr)
}
function journeyHud(s,car){
 const trip=!!s.journey,can=!trip||s.canSwitch||replay,mode=can?'swap':'list';
 if(mode!==iconMode){
   $('switchIcon').innerHTML=icon(mode);$('switch').title=can?'Switch train (T)':'Timetable (M)';iconMode=mode
 }
 $('board').hidden=!trip||!!replay||s.canSwitch;
 $('line').parentElement.hidden=trip&&!s.canSwitch;
 if(trip&&!replay){
   const next=stopsFor(s)[s.next];txt('nextName',stationSession?.active?stopsFor(s)[stationSession.call.index].name:next.name);txt('kmLeft',stationSession?.active?'Station call':s.dwell?'Boarding':playDist(next.s-s.vb.s));txt('routeTime',clockAt(s.t,true));
   $('progressBar').style.width=clip((Route.km(s.vb.s)+(s.local?4.48:0))/routeKm(s)*100,0,100)+'%';

 }
 const dawn=trip?clip(1-s.t/5900,0,1):.38;
 $('light').style.opacity=opts.weather==='rain'?0:dawn*.32;
 $('viewport').style.filter=opts.weather==='rain'?'saturate(.69) brightness(.86) contrast(1.05)':opts.weather==='haze'?'saturate(.79) brightness(1.04)':trip?'brightness('+(1.05-.16*dawn).toFixed(2)+') saturate('+(1.01+.1*dawn).toFixed(2)+')':'none'
}
// Preset links choose an initial run and never overwrite local progress.
if(window.location?.search?.includes('drive=local')){opts.route=true;opts.local=true}
if(window.location?.search?.includes('drive=signals')){opts.pace='journey';opts.checked=true}
if(window.location?.search?.includes('drive=pass')){opts.route=false;opts.active='gj'}
const weatherPreset=new URLSearchParams(location.search).get('weather');
if(Object.hasOwn(DrivingGuide.limits,weatherPreset))opts.weather=weatherPreset;
saved=readSave();showHome();
