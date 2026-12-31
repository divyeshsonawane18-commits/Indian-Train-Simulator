'use strict';
const $=id=>document.getElementById(id), $$=q=>[...document.querySelectorAll(q)];
const paths={
 clear:'M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 rain:'M5 15a4 4 0 1 1 .4-8 7 7 0 0 1 13.3 1A3.6 3.6 0 0 1 19 15M9 13l-2 6m7-6-3 9m7-6-2 6',
 haze:'M2 10h20M3 14h13m3 0h2M5 18h15M7 10a5 5 0 0 1 10 0',
 wipe:'M2 7Q12 1 22 7L18 18Q12 15 6 18ZM12 20l5-12M16 6l4 2',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',close:'M6 6l12 12M6 18 18 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.88c-1 .4-1 1-1 2.12M12 17h.01',
 on:'M3 9v6h4l5 4V5L7 9H3M16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',off:'M3 9v6h4l5 4V5L7 9H3M16 10l5 5m0-5-5 5',
 play:'M6 4.5a1.3 1.3 0 0 1 2-1l12 7.4a1.3 1.3 0 0 1 0 2.2L8 20.5a1.3 1.3 0 0 1-2-1Z',pause:'M6 4h4v16H6z M14 4h4v16h-4z',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7z M13 14h4v6h-4z',
 swap:'M3 7h17l-4-4m5 14H4l4 4',cam:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1 M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 lamp:'M11 5q10-5 10 7t-10 7q-3-7 0-14M2 7h5M1 12h5M2 17h5',
 horn:'M3 9h5l12-5v16L8 15H3z M8 9v6m-3 0 2 6h3l-2-6'
};
const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(id==='pause'?0:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
$$('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));
const names={vb:'Vande Bharat',gj:'Gujarat Express'},ids={vb:20901,gj:22953},views=['cab','desk','portrait','chase','side','track','corridor','orbit','passenger','interior','platform'],viewNames=['Close cab','Full cab','Train portrait','Chase','Side','Trackside','Corridor','360°','Passenger seat','Inside coach','Station platform'];
const dia=$('dialog'),content=$('content'),rolling=new Audio('rolling.mp3'),horn=new Audio('airhorn-high.mp3');
const bass=new Audio('airhorn-low.mp3'),hiss=new Audio('air.mp3'),clack=new Audio('lever.mp3');
clack.volume=.28;hiss.volume=.41;bass.volume=.7;
const platform=new Audio('platform-ambience.mp3');platform.loop=true;platform.volume=0;
const passage=new Audio('pass.mp3');
passage.loop=true;passage.volume=0;passage.preservesPitch=false;
rolling.loop=true;rolling.preservesPitch=false;horn.volume=.58;
horn.preservesPitch=bass.preservesPitch=false;
const opts={sixLine:true,announcements:true,weather:'clear',monitor:true,cabin:'desk',route:true,local:false,checked:false,manual:false,pace:'journey',active:'vb',long:false,delayed:false,quality:'Auto',stationOps:true,autopilot:false};
let active='vb',sim,renderer,rendererMode='',lite,canvas,view='cab',paused=false,scene='menu',replay=null,rate=1,lastTime=0,muted=false,hold=false,dirty=true,prePause='drive',temp='',tempTo=0;
const clip=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=x=>(x=clip(x,0,1),x*x*(3-2*x));
window.loopX=s=>-5.6*smooth(s/130)*smooth((1100-s)/130);
const rig={portraitSide:-1,portraitLift:0,platformAnchor:null,wide:false,angle:.55,pitch:.28,radius:16,yaw:0,tilt:0,field:1,turned:false,lamps:{vb:1,gj:1}};
const other=t=>t==='vb'?'gj':'vb',duration=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function updateAudio(){
 window.PlatformPA?.enable(!muted&&scene==='drive'&&!paused&&!replay&&opts.announcements);
 $$('.sound').forEach(b=>{b.innerHTML=icon(muted?'off':'on');b.setAttribute('aria-pressed',!muted);b.title=muted?'Turn sound on (S)':'Mute (S)'});
 if(muted||scene!=='drive'||paused||replay?.paused){window.CorridorSound?.stop();rolling.pause();horn.pause();bass.pause();hiss.pause();clack.pause();passage.pause();platform.pause()}
 else{if(window.CorridorSound)window.CorridorSound.start([rolling,passage,platform,horn,bass,hiss,clack]);rolling.volume=.18;rolling.play().catch(()=>{});passage.play().catch(()=>{});platform.play().catch(()=>{})}
}
function playEffect(fx){if(muted||paused||scene!=='drive')return;fx.currentTime=0;fx.play().catch(()=>{})}
function blast(low=false){
 if(muted){notice('Sound is muted · Tap the speaker to enable it');return}
 const sound=low?bass:horn;
 sound.playbackRate=(active==='gj'?.93:1)*(low?.985:1);
 sound.volume=(view==='cab'?.63:.79)*(low?.95:1);
 playEffect(sound);
}
const hornKeys=new Map();
function honk(down,low){
 const el=low?$('lowHorn'):$('horn'),fx=low?bass:horn;
 if(down){hornKeys.set(el,performance.now());el.classList.add('sounding');blast(low)}
 else{
   const stamp=hornKeys.get(el);el.classList.remove('sounding');if(stamp==null)return;
   hornKeys.delete(el);
   const tail=sim?.local?(low?3.4:3.02):low?2.51:2.49;
   const release=()=>{if(!hornKeys.has(el)&&!fx.paused&&fx.currentTime<tail)fx.currentTime=tail};
   const wait=(low?340:310)-performance.now()+stamp;
   if(wait>0)setTimeout(release,wait);else release()
 }
}
for(const [el,low] of [[$('horn'),false],[$('lowHorn'),true]]){
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);honk(true,low)};
 el.onpointerup=el.onpointercancel=()=>honk(false,low);
 el.oncontextmenu=e=>e.preventDefault();el.onclick=e=>{if(!e.detail)blast(low)}
}
function lampStatus(){
 const lv=rig.lamps[active];txt('lampLabel',['Off','Dim','High'][lv]);
 $('lamp').dataset.level=lv;$('lamp').title='Headlights · '+['Off','Dim','Bright'][lv]+' (L)'
}
$('lamp').onclick=()=>{
 const lv=rig.lamps[active]=(rig.lamps[active]+1)%3;
 lampStatus();playEffect(clack);notice('Headlights · '+['Off','Dim','Bright'][lv],1050);dirty=true
};
$$('.sound').forEach(b=>b.onclick=()=>{muted=!muted;updateAudio()});updateAudio();
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){document.querySelector('.expand').hidden=true}}
document.querySelector('.expand').onclick=fullscreen;if(!document.fullscreenEnabled)document.querySelector('.expand').hidden=true;
function popup(k,h,body,actions,closeable=true){
 $('close').hidden=!closeable;content.innerHTML='<div class="kicker">'+k+'</div><h2>'+h+'</h2>'+body;
 actions.forEach(([name,fn],i)=>{let b=document.createElement('button');b.textContent=name;b.className=i?'secondary':'primary';b.onclick=fn;content.append(b)});
 if(!dia.open)dia.showModal();dia.scrollTop=0
}
function dismiss(){if(scene==='done')return;if(dia.open)dia.close();if(scene==='drive'){paused=false;lastTime=performance.now();dirty=true;updateAudio()}}
dia.oncancel=e=>{e.preventDefault();dismiss()};$('close').onclick=dismiss;
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
function resize(){
 const g=$('game'),fit=window.CabFit?.fit(innerWidth,innerHeight,matchMedia('(pointer:coarse)').matches);
 const fitted=view==='cab'&&fit?.enabled;
 g.classList.toggle('cabFit',!!fitted);
 if(fitted){g.style.setProperty('--cab-fit-w',fit.width+'px');g.style.setProperty('--cab-fit-h',fit.height+'px')}
 if(!renderer)return;
 let w=fitted?fit.width:innerWidth,h=fitted?fit.height:innerHeight,simple=canvas.dataset.renderer==='canvas';
 const detailed=simple&&opts.quality!=='Light'&&(opts.quality==='High'||(!fitted&&(navigator.deviceMemory??6)>=6));
 const p=Math.min(devicePixelRatio||1,simple?(detailed?1.35:1.1):lite?1.3:1.8,Math.sqrt((simple?(detailed?1120000:810000):lite?1000000:2700000)/(w*h)));
 renderer.resize(w,h,p);dirty=true
}
addEventListener('resize',resize);
function createGraphics(force=false){
 const mode=opts.quality,compact=sim?.journey&&!replay?RouteEdit.prepare(routePlan,!!sim.local):null,geometry=mode+':'+Alignment.sixLine+':'+(compact?compact.rate+':'+compact.isLocal:'full');
 if(renderer&&rendererMode===geometry&&!force)return;
 if(renderer)renderer.dispose();
 rendererMode=geometry;lite=mode==='Light'||(mode==='Auto'&&(matchMedia('(pointer:coarse)').matches||innerWidth<800||navigator.deviceMemory<=4));
 const newCanvas=()=>{canvas=document.createElement('canvas');$('viewport').replaceChildren(canvas)};newCanvas();
 try{
 if(force||!canvas.getContext('webgl2',{antialias:!lite,powerPreference:lite?'low-power':'high-performance'}))throw Error('Using Canvas');
 renderer=createWorld(canvas,lite,compact);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();createGraphics(true);notice('Lightweight view enabled')},{once:true});
 canvas.dataset.renderer=lite?'3d-light':'3d-high'
 }catch(e){
 console.warn('RailPilot graphics compatibility mode:',e.message);
 newCanvas();lite=true;renderer=createFallbackRenderer(canvas);canvas.dataset.renderer='canvas'
 }
 resize()
}
function notice(t,time=2100){temp=t;tempTo=performance.now()+time;dirty=true}
function clearView(unclutter){
 $('game').classList.toggle('clearView',unclutter);$('restore').hidden=!unclutter;
 $('cameraStrip').hidden=true;
}
$('cinema').onclick=()=>clearView(true);
$('restore').onclick=()=>clearView(false);
function setView(which){
 rig.yaw=rig.tilt=0;rig.turned=false;rig.field=1;
 if(which==='platform'){rig.platformAnchor=null;notice('Station observer · Drag to look in any direction',2000)}
 if(which==='portrait'){
   rig.portraitSide=-1;rig.portraitLift=0;
   notice('Drag to change sides · Pinch or scroll to zoom',2400)
 }
 $('game').classList.toggle('portraitCamera',which==='portrait');
 $('game').classList.toggle('westCamera',which==='portrait');
 if(which==='orbit'){rig.angle=.55;rig.pitch=.28;rig.radius=16;notice('Drag to orbit · Pinch or scroll to zoom',2700)}
 $('rotateTools').hidden=!['portrait','orbit','platform','passenger','interior'].includes(which);txt('centerView',['platform','passenger','interior'].includes(which)?'Reset':'Cab');
 rig.wide=which==='desk';view=rig.wide?'cab':which;
 if(view==='cab')opts.cabin=which;
 $('passengerCab').hidden=true; $('game').classList.toggle('passengerMode',['passenger','interior'].includes(view));
 $('game').classList.toggle('desk',rig.wide);
 $('view').lastElementChild.textContent=viewNames[views.indexOf(which)];$('cameraStrip').hidden=true;
 $$('[data-view]').forEach(b=>{const selected=b.dataset.view===which;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});resize();dirty=true
}
$('view').onclick=()=>$('cameraStrip').hidden=!$('cameraStrip').hidden;
$$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
const screenPanel=$('viewport'),hands=new Map();
screenPanel.onclick=e=>{if(!e?.detail)clearView(false)};
function separation(){const [p,q]=hands.values();return Math.hypot(p.x-q.x,p.y-q.y)}
function portraitOffset(side){
 rig.portraitSide=clip(side,-1.32,1.32);
 $('game').classList.toggle('westCamera',rig.portraitSide<0);dirty=true
}
function zoomBy(f){
 if(view==='portrait')rig.field=clip(rig.field*f,.79,1.23);
 else if(view==='orbit')rig.radius=clip(rig.radius*f,9,42);else rig.field=clip(rig.field*f,.52,1.18);
 dirty=true
}
screenPanel.onpointerdown=e=>{
 if(e.button||scene!=='drive'||paused)return;
 screenPanel.setPointerCapture(e.pointerId);hands.set(e.pointerId,{x:e.clientX,y:e.clientY,drag:false})
};
screenPanel.onpointermove=e=>{
 const p=hands.get(e.pointerId);if(!p||paused)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(!p.drag&&Math.abs(dx)+Math.abs(dy)<3)return;
 const sep=hands.size===2?separation():0;
 p.drag=true;p.x=e.clientX;p.y=e.clientY;
 if(sep>0){zoomBy(sep/Math.max(1,separation()));return}
 const delta=dx*4.9/Math.min(850,innerWidth);
 if(view==='portrait'){
   portraitOffset(rig.portraitSide+delta);
   rig.portraitLift=clip(rig.portraitLift+dy*4/innerHeight,-1.23,.94)
 }else if(['cab','passenger','interior','platform'].includes(view)){
   rig.turned=true;rig.yaw-=delta;rig.tilt=clip(rig.tilt+dy*2.2/innerHeight,-.59,.77);
   $('rotateTools').hidden=false;
 }else{
   if(view!=='orbit')setView('orbit');
   rig.angle+=delta;rig.pitch=clip(rig.pitch+dy*1.9/innerHeight,.06,1.26)
 }
 dirty=true
};
screenPanel.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(clip(e.deltaY*.0015,-.45,.45)))};
screenPanel.ondblclick=()=>setView(opts.cabin);
screenPanel.onpointerup=screenPanel.onpointercancel=screenPanel.onlostpointercapture=e=>{
 const p=hands.get(e.pointerId);hands.delete(e.pointerId);
 if(p&&!p.drag&&!hands.size){clearView(false);$('cameraStrip').hidden=true}
};
function pan(delta){
 if(view==='portrait'){portraitOffset(Math.sign(delta));return}
 if(['cab','passenger','interior','platform'].includes(view)){rig.turned=true;rig.yaw+=delta}else{if(view!=='orbit')setView('orbit');rig.angle+=delta}dirty=true
}
$('rotateLeft').onclick=()=>pan(-Math.PI/4);$('rotateRight').onclick=()=>pan(Math.PI/4);$('centerView').onclick=()=>{if(['platform','passenger','interior'].includes(view)){rig.yaw=rig.tilt=0;rig.turned=false;dirty=true}else setView(opts.cabin)};
function switchTrain(){
 if(sim.journey&&!sim.canSwitch&&!replay){openTimetable();return}
 if(!replay&&sim.brakeHeld)return requireRelease();
 if(!replay&&sim.needsPower)return requirePower();
 active=other(active);if(!replay){sim.select(active);if(window.AutoDrive?.enabled&&active==='gj')takeManual()}dirty=true;tempTo=0;hold=false
}
$('switch').onclick=switchTrain;
// Manual controls request effort. Only the fixed-step train models change
// speed. Negative manual effort stays latched until a deliberate release.
function requireRelease(){
 notice('Release the brake first · Tap Release or press 0',1900);
 return false
}
function requirePower(){
 notice('Power at 0% · Tap Power + first',1800);
 return false
}
function drive(p,release=false){
 if(replay||paused||scene!=='drive'||!Number.isFinite(p))return false;
 if(sim.journey&&!powerPrep?.ready){notice('Raise pantograph and close main breaker first');return false}
 const car=sim[active],previous=car.power;
 p=clip(Math.round(p*10),-10,10)/10;
 if(sim.journey&&stationSession?.active){
   if(stationSession.phase!=='dispatch'||stationSession.final){notice('Complete the door procedure first');return false}
   if(stationSession.brakeHeld||sim.brakeHeld){
     if(!release||p!==0)return requireRelease();
     if(stationSession.brakeHeld&&!stationSession.release())return false;
     sim.drive(0);if(window.AutoDrive?.enabled)takeManual();playEffect(hiss);saveTrip();
     notice('Brake released · 0% power · Tap Power +',1800);return true
   }
   if(p>0){const dispatched=dispatchStation(p);if(dispatched&&window.AutoDrive?.enabled)takeManual();return dispatched}
   // A new brake request after release must lock the train again.
   if(p<0){stationSession.call.released=false;if(window.AutoDrive?.enabled)takeManual();playEffect(hiss);saveTrip();return true}
   notice('Apply power to depart');return false
 }
 if(sim.journey&&sim.dwell){notice('Doors open · Waiting for departure');return false}
 if(sim.brakeHeld&&p>=0&&(!release||p!==0))return requireRelease();
 if(!sim.drive(p))return false;
 if(window.AutoDrive?.enabled)takeManual();
 if((p<0&&previous>=0)||(p===0&&previous<0))playEffect(hiss);
 else if(previous!==p)playEffect(clack);
 if(release&&previous<0){
   notice('Brake released · Tap Power +',1650);
   saveTrip()
 }
 dirty=true;
 return true
}
function speedTop(){return sim.local?110:active==='gj'?95:160}
function selectedSpeed(){
 const car=sim[active],max=speedTop();
 if(!car.auto&&Number.isFinite(car.manualSpeed))return car.manualSpeed;
 return car.v<.1?0:Math.min(max,Math.round(car.v*3.6/20)*20)
}
function selectSpeed(kmh){
 if(!sim||sim.brakeHeld||stationSession?.brakeHeld)return requireRelease();
 const max=speedTop(),target=clip(kmh,0,max);
 // Keep station dispatch, power preparation, manual takeover and latches
 // on the existing drive path. The command is a speed setpoint, not effort.
 if(!drive(target>0?Math.max(.1,target/max):0))return false;
 sim[active].manualSpeed=target;
 if(target>0)sim[active].needsPower=false;
 else sim[active].needsPower=true;
 notice('Target speed · '+target+' km/h',1050);
 saveTrip();return true
}
function speedStep(dir){
 const max=speedTop(),current=selectedSpeed();
 const next=dir>0?Math.min(max,Math.floor(current/20)*20+20):Math.max(0,Math.ceil(current/20)*20-20);
 return selectSpeed(next)
}
function inc(dir){
 if(dir>0)return speedStep(1);
 const car=sim[active],current=car.auto?0:Math.min(0,Math.round(car.power*10));
 return drive((current-1)/10)
}
$('power').oninput=e=>{
 if(!selectSpeed(Math.min(speedTop(),Number(e.target.value)*20)))e.target.value=Math.ceil(selectedSpeed()/20)
};
$('brake').onclick=()=>inc(-1);$('throttle').onclick=()=>speedStep(1);$('coast').onclick=()=>{if(sim.brakeHeld||stationSession?.brakeHeld)drive(0,true)};
$('assist').onclick=()=>{
 if(replay||paused||scene!=='drive')return;
 if(sim.journey&&!powerPrep?.ready){notice('Complete train preparation first');return}
 if(stationSession?.active&&sim.journey){notice('Complete the station procedure and apply power first');return}
 if(sim.dwell){notice('Doors open · Waiting for departure');return}
 if(sim.brakeHeld)return requireRelease();
 if(sim.needsPower)return requirePower();
 if(sim[active].auto){selectSpeed(selectedSpeed());notice('Manual control · Signal protection on')}
 else{sim.assist();notice('Assisted driving resumed')}
};
$('powerDown').onclick=()=>speedStep(-1);
$('ease').onclick=()=>speedStep(-1);
$('urgent').onclick=()=>{
 if(stationSession?.active&&stationSession.brakeHeld)return;
 if(drive(-1))notice('Emergency brake · Tap Release or press 0',1800)
};
$('power').onpointerdown=()=>{hold=true};$('power').onpointercancel=$('power').onpointerup=$('power').onchange=()=>{hold=false};
function changeRate(){
 if(sim.journey){notice('Journey duration is fixed',2000);return}
 rate=rate===1?2:rate===2?4:1;
 $('fast').textContent=rate+'×';if(sim.gj.s-sim.vb.s<650&&sim.gj.s-sim.vb.s>-420){rate=1;$('fast').textContent='1×';notice('Real-time speed during the overtake')}else if(rate!==1)notice('Fast-forward stops before the pass')
}
$('fast').onclick=changeRate;
function back(){
 if(scene==='drive'&&!replay)saveTrip();
 showHome();
 dia.close();paused=true;scene='menu';replay=null;$('game').hidden=true;$('title').hidden=false;updateAudio()
}
function begin(startView=opts.cabin,resume=null){
 if(opts.route)opts.pace='journey';
 if(dia.open)dia.close();clearView(false);
 if(resume&&typeof saved?.sixLine==='boolean')opts.sixLine=saved.sixLine;
 Alignment.setSixLine(opts.sixLine);
 sim=resume||(opts.route?(opts.local?new LocalJourney(opts):new Journey(opts)):new Sim(opts));active=sim.active;
 for(const [el,file] of [[horn,sim.local?'local-horn.mp3':'airhorn-high.mp3'],[bass,sim.local?'local-horn-low.mp3':'airhorn-low.mp3'],[rolling,sim.local?'local-running.mp3':'rolling.mp3'],[passage,sim.local?'local-passing.mp3':'pass.mp3']]){if(!el.src.endsWith('/'+file))el.src=file}
 if(!resume&&(opts.route?!opts.autopilot:opts.manual))sim.drive(0);
 hold=false;rig.lamps={vb:1,gj:1};
 if(resume&&saved?.lamps){for(const id of ['vb','gj'])if([0,1,2].includes(saved.lamps[id]))rig.lamps[id]=saved.lamps[id]}
 Conditions.begin(resume?saved:null);tripStart(resume);paused=false;replay=null;tempTo=0;rate=1;scene='loading';$('fast').textContent='1×';
 $('console').hidden=false;$('replayBar').hidden=true;$('title').hidden=true;$('game').hidden=false;$('loading').hidden=false;
 setView(sim.journey&&(!powerPrep?.ready||stationSession?.call?.index===0&&stationSession.phase!=='dispatch')?'platform':typeof startView==='string'?startView:'cab');rolling.currentTime=0;rolling.volume=.15;passage.volume=0;platform.volume=0;
 window.CorridorSound?.reset();
 PlatformPA.reset(sim,!!resume,!muted&&opts.announcements);
 DriveHUD.reset();
 if(!muted){window.CorridorSound?.start([rolling,passage,platform,horn,bass,hiss,clack]);rolling.play().catch(()=>{});passage.play().catch(()=>{});platform.play().catch(()=>{})}
 requestAnimationFrame(()=>{setTimeout(async()=>{
 try{await Promise.all([window.sceneryReady,window.rollingStockReady,window.stationArtReady,window.meshyKioskReady]);createGraphics();scene='drive';draw(sim.snapshot());$('loading').hidden=true;lastTime=performance.now();updateAudio()}
 catch(e){console.error(e);back();popup('DRIVE','Unable to load','<p>Reload the page to restore the game files.</p>',[['Reload',()=>location.reload()]])}
 },30)})
}

function pause(){
 if(scene!=='drive')return;
 if(paused){dismiss();return}
 paused=true;updateAudio();clearView(false);
 if(sim.journey&&!replay){saveTrip();journeyPause();return}
 let actions=[['Resume',dismiss]];if(!replay)actions.push(['Weather and instruments',Conditions.open]);
 if(!replay&&!sim.brakeHeld&&!sim.needsPower&&sim.gj.s-sim.vb.s>610)actions.push(['Skip to overtake',jump]);
 if(!replay&&sim.alongsideTime!==null)actions.push(['Replay from other cab',()=>startReplay(other(active))]);
 if(document.fullscreenEnabled)actions.push([document.fullscreenElement?'Leave full screen':'Full screen',fullscreen]);
 if(!replay)actions.push(['Restart drive',()=>begin()]);else actions.push(['Exit replay',()=>{dismiss();endReplay()}]);
 actions.push(['Main menu',back]);
 popup('KELVE ROAD',replay?'Replay paused':'Drive paused','<p>'+names[active]+' · '+duration(replay?replay.t:sim.t)+'</p>'+row('Camera / switch train','C / T')+row('Assistance / horn','A / Space')+row('Graphics',canvas.dataset.renderer==='canvas'?'Canvas':lite?'Light 3D':'High 3D'),actions)
}
$('pause').onclick=pause;
function jump(){
 if(!sim.assist())return;
 let n=0;
 while(sim.vb.s<sim.gj.s-590&&n++<2000)sim.step(.5);
 rate=1;$('fast').textContent='1×';dismiss();tempTo=0
}
function finish(){
 scene='done';paused=true;updateAudio();clearView(false);
 const r=sim.snapshot();let second=other(active);if(sim.journey){journeyFinish(r);return}
 popup('MISSION COMPLETE','Kelve Road cleared',row('Driving score',r.score+' / 100')+row('Main line clear',duration(r.clearTime))+row('Locomotives level',duration(r.alongsideTime))+row('Gujarat Express released',duration(r.releaseTime))+'<p style="margin-top:16px;font-size:14px">Replay the recorded pass or take control of the other train in a new run.</p>',[['Replay · '+names[second],()=>startReplay(second)],['Drive · '+names[second],()=>{opts.active=second;begin()}],['Main menu',back]],false)
}
function startReplay(id){
 prePause=scene;let t=Math.max(0,(id==='vb'?sim.entryTime:sim.alongsideTime)-7);
 replay={t,min:Math.max(0,sim.entryTime-10),max:Math.min(sim.t,(sim.passTime||sim.t)+5),paused:false,origin:active};
 $('scrub').min=replay.min;$('scrub').max=replay.max;active=id;scene='drive';setView(opts.cabin);
 $('console').hidden=true;$('replayBar').hidden=false;tempTo=0;$('playPause').innerHTML=icon('pause');dismiss()
}
function endReplay(){
 active=replay.origin;replay=null;$('console').hidden=false;$('replayBar').hidden=true;
 if(prePause==='done'){draw(sim.snapshot());finish()}else dismiss()
}
$('leaveReplay').onclick=endReplay;
function playReplay(){if(replay.t>=replay.max)replay.t=replay.min;replay.paused=!replay.paused;$('playPause').innerHTML=icon(replay.paused?'play':'pause');updateAudio();dirty=true}
$('playPause').onclick=playReplay;$('scrub').oninput=e=>{replay.t=+e.target.value;dirty=true};
function camera(s){
 const v=active==='vb',lead=s[active],d=s.vb.s-s.gj.s,at=lead.s,layout=s.journey&&window.Alignment,road=s.local?LocalLine.road:layout?layout.x:()=>0,x=v?road(at):loopX(at),portrait=innerHeight>innerWidth&&!(view==='cab'&&$('game').classList.contains('cabFit')),side=v?-1:1;
 let eye,aim,platformStation=null,look=0,fov=portrait?78:58;// Cues use rendered metres, not accelerated route chainage. Mild suspension
 // travel and a little more visible foreground make speed legible without
 // artificially racing scenery or introducing motion blur.
 const motionS=s.journey&&typeof routePlan!=='undefined'&&routePlan&&window.RouteEdit?RouteEdit.spacing(routePlan.rate,!!s.local,routePlan.fixed).map(at):at;
 const speedFactor=Math.min(1.65,lead.v/26),speedCue=RailMotion.cue(lead.v);
 const bob=(Math.sin(motionS*.53)*.014+Math.sin(motionS*1.17)*.005)*speedFactor;
 const move=layout&&!s.local&&layout.moves.find(m=>at>=m.from&&at<m.to),onPoints=v?!!move:at>0&&at<130||at>970&&at<1100;
 const sway=(Math.sin(motionS*.27)*.020+Math.sin(motionS*.72)*.009+(onPoints?.023*Math.sin(motionS*2.1):0))*speedFactor;
 if(view==='cab'){
 const near=smooth((d+620)/155)*(1-smooth((d-20)/58));
 // Turn towards the adjacent driver's window. During replay the close pass is slowed.
 const turn=smooth((d+305)/105)*(1-smooth((d-382)/90));
 const across=v?4.27:3.72;
 const bearing=Math.atan2(across*1.9,(v?-d:d));
 const glance=.71+.38*smooth((d-32)/78)*(1-smooth((d-290)/89));
 const yaw=rig.turned?Math.atan2(Math.sin(rig.yaw),Math.cos(rig.yaw)):v?-near*Math.min(2.05,Math.max((portrait?.22:.295)+.67*smooth((d+385)/375),bearing)) :turn*Math.max(glance,Math.min(portrait?2.94:2.79,bearing));
 look=smooth((Math.abs(yaw)-.33)/.35);
 eye=[x+(v?-.48-near*.85:.55+smooth(turn*2)*1.33), (v?2.66:3.17)+bob,-at+.75];
 if(rig.turned){
   // At a glance aft shift to the chosen side window, clear of the body.
   const sideOffset=Math.sign(yaw)*smooth((Math.abs(yaw)-.52)/.93);
   eye[0]=x+(v?-.48:.55)*(1-look)+sideOffset*1.91;
 }
 let slope=v?(road(at+7)-road(at-7))/14:(loopX(at+10)-loopX(at-10))/20;
 eye[0]+=sway;eye[2]+=rig.wide?.9:0;
 // The wider lens sees the same rail at a lower horizon through a shorter windshield.
 const full=rig.wide?1-look:0;
 fov+=full*(portrait?1:8)+speedCue*(1-look)*(portrait?9:15);
 const nod=(.0025*Math.sin(motionS*.57)*speedFactor-.006*lead.a);
 // Look through the bend, with a small lateral acceleration response.
 if(!rig.turned&&s.journey&&!s.canSwitch){
   const bend=layout?.bend(at)||0;
   slope+=bend*25*speedFactor;
   eye[0]+=clip(lead.v**2*bend*.14,-.06,.06)
 }
 const down=(portrait?2.25:1.55)+full*(portrait?4.05:3.55)+3.0*speedCue*(1-look);

 aim=[eye[0]+Math.sin(yaw+slope)*15,eye[1]-down+(rig.tilt+nod)*15,eye[2]-Math.cos(yaw+slope)*15];
 }else if(view==='orbit'){
 const radius=rig.radius*(portrait?1.18:1),a=rig.angle,ring=radius*Math.cos(rig.pitch);
 const station=Route.nearest(at),platform=smooth((560-Math.abs(station.s-160-at))/110);
 const truss=Route.bridges.reduce((v,b)=>Math.max(v,smooth((Math.min(at-b.start,b.end-at)+70)/80)),0);
 const raise=Math.max(9*platform,11*truss)*smooth((Math.abs(Math.sin(a))*ring-2.8)/7);
 const focus=powerPrep&&!powerPrep.ready&&s.journey?at-(s.local?33:60):at-4.2;
 eye=[x+ring*Math.sin(a),2+Math.max(radius*Math.sin(rig.pitch),raise),-focus-ring*Math.cos(a)];
 aim=[x,2.06,-focus];fov=portrait?66:48
 }else if(view==='portrait'){
   // Move with the lead bogie. Rotate the offset along the local track
   // tangent so the same three-quarter framing survives curves and points.
   const path=v?road:loopX,gradient=(path(at)-path(at-16))/16;
   const norm=Math.hypot(1,gradient),forward=gradient/norm,right=1/norm;
   const aspect=innerWidth/innerHeight,narrow=clip((1.1-aspect)/.64,0,1);
   const cross=rig.portraitSide*(4.8-.94*narrow),ahead=7+.33*narrow;
   const depth=(5.7-3.58*narrow)*rig.field,level=s.local?.42:0;
   const rise=rig.portraitLift;
   eye=[x+right*cross+forward*ahead,level+3.04+rise,-at-right*ahead+forward*cross];
   aim=[x-forward*depth,level+.89+.52*narrow-.56*rise,-at+right*depth];
   // Preserve enough horizontal field on narrow phone and split-screen views.
   fov=Math.max(46+24*narrow,Math.atan(.303/Math.max(.29,aspect))*360/Math.PI)
 }else if(view==='chase'){
 let near=clip(1-Math.abs(d)/560,0,1),behind=portrait?31:23;
 eye=[x+(v?(s.journey?3.9:5.8):-5.8),s.journey?6.55-2.05*speedCue:portrait?10.7:9.4,-at-behind];
 aim=[x+side*near*2.4,1.55,-at+4];fov=(portrait?57:43)+5*speedCue
 }else if(view==='side'){
 eye=[x+side*1.86,2.78+bob,-at+4];let bias=clip((v?-d:d)*.11,-12,12);
 aim=[eye[0]+side*5.6,2,eye[2]-bias];fov=portrait?83:68
 }else if(view==='passenger'||view==='interior'){
 const seat=at-(s.local?33:36),px=v?road(seat):loopX(seat),y=(view==='passenger'?-Math.PI/2:0)+rig.yaw;
 eye=[px+(view==='passenger'?-.78:0),view==='passenger'?2.46+bob:2.94+bob,-seat+(view==='passenger'?-1.55:0)];aim=[eye[0]+Math.sin(y)*15,eye[1]+rig.tilt*15,eye[2]-Math.cos(y)*15];fov=portrait?85:74;
 }else if(view==='platform'){
 const station=stationSession?.call?(s.local?LocalLine.stops:Route.stops)[stationSession.call.index]:s.journey?((window.RouteEdit?.selectedPlaces(s.local)||Route.places).find(p=>p.s>=at-40)||(window.RouteEdit?.selectedPlaces(s.local)||Route.places).at(-1)):{s:870,code:'KLV'};
 if(!rig.platformAnchor)rig.platformAnchor={s:station.s-(stationSession?.active?(s.local?63:39):145),code:station.code};
 platformStation=Route.places.find(p=>p.code===rig.platformAnchor.code)||station;
 let anchor=rig.platformAnchor.s;const roadX=v?road(anchor):loopX(anchor),gap=at-anchor;
 const watch=s.local?5.8:4.6;
 eye=[roadX-watch,2.72,-anchor];const base=Math.atan2(watch,clip(gap-16,-22,22)),y=base+rig.yaw;aim=[eye[0]+Math.sin(y)*15,eye[1]-.57+rig.tilt*15,eye[2]-Math.cos(y)*15];fov=portrait?76:65;
 }else if(view==='corridor'){
 if(layout&&layout.suburban(at)){
   const centre=(layout.slowDown(at)+layout.east(at))/2;
   eye=[centre,portrait?58:35,-at+30];aim=[centre,1,-at-25];fov=portrait?83:65
 }else{
   const offset=portrait?79:53;
   eye=[39,portrait?28:20,-at-offset];aim=[portrait?10:9,portrait?-7:1,-at+5];fov=portrait?73:43
 }
 }else{
 // Hold a trackside shot for the entire train, including the trailing cab.
 const inLoop=(!s.journey||s.canSwitch);
 // At Kelve use the island instead of cutting across the loop. The lead
 // vehicle for this single shot is the moving one even from the held train.
 const kelve=inLoop&&((!v&&at>265&&at<1050)||(s.vb.s>535&&s.vb.s<1450));
 const anchor=kelve?870:inLoop&&at>=1450?Math.floor((at-1450)/860)*860+1740:
   inLoop?Math.floor((at-535)/860)*860+825:Math.floor((at+78000)/860)*860-78000+290;
 const subject=kelve&&s.vb.s>535?s.vb:lead;
 const gap=anchor-subject.s;
 const shoulder=s.local?road(anchor):layout&&layout.suburban(anchor)?road(anchor):layout?layout.loop(anchor):loopX(anchor);
 eye=kelve?[5.1,2.74,-anchor]:[shoulder-4.7,2.35,-anchor];
 const follow=gap>0?gap:gap< -subject.length?gap+subject.length:0;
 const sweep=kelve?12*Math.tanh((gap+88)/66)+4:9*Math.tanh((gap+80)/56)+2;
 const lookAlong=follow*.36+sweep;
 const focus=kelve?-2.3*smooth((gap+30)/58):v?road(anchor-lookAlong):loopX(anchor-lookAlong);
 aim=[focus,2.04,-anchor+lookAlong];
 fov=(portrait?76:57)-smooth((Math.abs(follow)-18)/153)*(portrait?39:32);
 if(kelve)fov=Math.max(fov,portrait?56:40);
 }
 if(s.local){if(view==='cab'||view==='passenger'||view==='interior'||view==='side'||view==='platform'){eye[1]+=.42;aim[1]+=.42}if(view==='track'){eye[1]+=.42;aim[1]+=.42}}
 const authority=s.local?DrivingGuide.localSignal(s):Route.signalling(s,active);
 return {state:s,active,view,eye,aim,platformStation,platformYaw:rig.yaw,platformTilt:rig.tilt,weather:opts.weather,pantograph:replay||!s.journey?1:powerPrep?.amount??1,inside:['passenger','interior'].includes(view),stationOps:!replay&&stationSession?.snapshot()||null,fov:fov*rig.field,look,lite,traffic:trafficAt(s,!!routePlan?.fixed),light:rig.lamps[active],authority,move,onPoints}
}
function cue(s){
 let car=s[active],d=s.vb.s-s.gj.s;
 if(performance.now()<tempTo)return temp;
 if(!car.auto&&car.power<0&&car.v<.25&&!s.dwell&&!stationSession?.active)return 'Brake applied · Tap Release or press 0';
 if(!replay&&car.needsPower&&!stationSession?.active&&!s.dwell&&car.v<.05&&car.target>.1)return 'Power at 0% · Tap Power + to move';
 if(s.journey&&!s.canSwitch)return routeCue(s);
 if(!car.auto&&car.v<.25&&car.target>1)return 'Stopped · Apply power or tap Assist';
 if(car.protected)return 'Protection active · Reduce power';
 if(s.released)return 'Line clear · Gujarat Express departing';
 if(s.passed)return 'Overtake complete · Waiting for route release';
 if(s.alongsideTime!==null)return active==='gj'?'Vande Bharat passing on your right':'Gujarat Express behind · Hold line speed';
 if(d>-460)return active==='gj'?'Look right · Vande Bharat approaching':'Overtaking Gujarat Express on your left';
 if(!s.cleared&&car.signal!=='green'&&active==='vb')return 'Caution · Gujarat Express is entering the loop';
 if(active==='gj'){
 if(car.v<.1)return 'Hold at red · Vande Bharat '+Math.round(-d)+' m behind';
 if(car.s>0)return 'Stop in the loop · '+Math.max(0,Math.round(845-car.s))+' m';
 return 'Passing loop · '+(-car.s/1000).toFixed(1)+' km ahead'
 }
 return 'Kelve Road · '+((845-car.s)/1000).toFixed(1)+' km ahead'
}
function txt(id,t){if($(id).textContent!==String(t))$(id).textContent=t}
function trackDiagram(s,guests){
 const map=$('line'),g=map.getContext('2d'),w=map.width;
 if(!map.clientWidth)return;
 const start=Math.min(-415,Math.min(s.vb.s,s.gj.s)-425),end=Math.max(1540,Math.max(s.vb.s,s.gj.s)+420);
 const X=n=>w*(n-start)/(end-start);
 g.clearRect(0,0,w,90);g.lineCap='round';g.lineJoin='round';
 function path(a,b,y,color,width){
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();
   g.moveTo(X(a),y(a));if(b>a)for(const t of [0,65,130,970,1035,1100])if(t>a&&t<b)g.lineTo(X(t),y(t));
   g.lineTo(X(b),y(b));g.stroke()
 }
 const loop=t=>61-loopX(t)*3.9;
 for(let y of [6,22,44,61])path(start,end,()=>y,y<35?'#af9269':'#91a3a9',3);
 path(0,1100,loop,'#91a3a9',3);
 for(const item of guests)path(item.s-item.length*item.dir,item.s,()=>item.id==='up'?44:item.id==='dfcDown'?22:6,item.kind==='emu'?'#e59edd':'#ffbf69',10);
 path(s.vb.s-s.vb.length,s.vb.s,()=>61,'#63c5ff',12);
 path(s.gj.s-s.gj.length,s.gj.s,loop,'#ff7459',12);
 g.fillStyle='#fff';g.beginPath();g.arc(X(s[active].s),active==='vb'?61:loop(s.gj.s),7,0,Math.PI*2);g.fill()
}
let drawAverage=24,frameBudget=1,budgetFrames=0;
let motionSample=null,motionReport=null;
function measureMotion(visual,now){
 const key=visual.active+':'+visual.view,at=visual.state[visual.active].s;
 const prev=motionSample;
 if(!prev||prev.key!==key||now-prev.now>2500||at<prev.at){motionSample={key,at,now,frames:0};motionReport=null;return}
 prev.frames++;
 const seconds=(now-prev.now)/1000;
 if(seconds>=1.25){motionReport={fps:prev.frames/seconds,mps:(at-prev.at)/seconds,shown:visual.state[visual.active].v};motionSample={key,at,now,frames:0}}
}
function renderingReport(){
 if(!motionReport)return '';
 const fps=Math.round(motionReport.fps),world=Math.round(motionReport.mps*3.6);
 return '<p class="fine">Rendering · '+fps+' FPS · measured scene motion '+world+' km/h (recent average)</p>'
}

function draw(s){
 const renderStart=performance.now();
 let car=s[active],signal=car.signal;
 $('cab').hidden=view!=='cab';$('cab').className=(s.local?'local':active)+(rig.wide?' wide':'');
 let F=camera(s);
 lampStatus();
 $('game').classList.toggle('turnedAway',F.look>.36);
 if(F.authority)signal=F.authority.aspect;
 txt('signalDistance',F.authority?s.journey?playDist(F.authority.s-car.s):shortDist(F.authority.s-car.s):'Open line');
 $('aspect').classList.toggle('double',signal==='double');
 // As the driver turns to the side window, the controls drop out of their sight line.
 $('cab').style.opacity=1-F.look;
 $('cab').style.transform=F.look>0?'translateY('+(F.look*24)+'%)':'none';
 if(s.journey)createGraphics();
 const visual=replay?F:RouteEdit.visual(F,routePlan);
 if(s.journey&&!replay)measureMotion(visual,renderStart);
 try{renderer.setMotionBudget?.(frameBudget);renderer.render(visual)}catch(e){if(canvas.dataset.renderer==='canvas')throw e;console.warn('RailPilot 3D render fallback:',e.message);createGraphics(true);renderer.render(visual)}
 drawAverage=drawAverage*.9+(performance.now()-renderStart)*.1;
 if(drawAverage>125){frameBudget=.42}else if(++budgetFrames%8===0){if(drawAverage>36)frameBudget=Math.max(.42,frameBudget-.14);else if(drawAverage<22)frameBudget=Math.min(1,frameBudget+.025)}canvas.dataset.renderMs=drawAverage.toFixed(1);canvas.dataset.groundScale=frameBudget.toFixed(2)
 const ic=$('interiorCanvas');ic.hidden=!F.inside;if(F.inside)window.CoachInterior.draw(ic,F);
 txt('trainName',s.local?'Virar limited-stop local':names[active]);const line=s.journey&&active==='vb'&&Route.km(car.s)<=56?Alignment.lineAt(car.s,s.local?'slow':'express',1):null;
 txt('trainNo',line?(s.local?'WR':'20901')+' · LINE '+line:ids[active]);txt('speed',Math.round(car.v*3.6));txt('limit',Math.round(car.limit*3.6));
 $('arc').style.strokeDasharray=clip(car.v*3.6/1.6,0,100)+' 100';
 $('aspect').style.setProperty('--sig',{green:'#6bf8b3',yellow:'#ffd65a',double:'#ffcf33',red:'#ff684c'}[signal]);
 $('aspect').lastElementChild.textContent={green:'Clear',yellow:'Caution',double:'Attention',red:'Stop'}[signal];
 txt('assist',window.AutoDrive?.enabled?'Auto Drive':car.auto?'Assisted':'Use assist');$('assist').classList.toggle('manual',!car.auto);
 const p=Math.round(car.power*100),manualTarget=!car.auto&&Number.isFinite(car.manualSpeed)?car.manualSpeed:null,notch=Math.ceil((manualTarget??selectedSpeed())/20);
 const stationBrake=F.stationOps?.phase==='dispatch'&&stationSession?.brakeHeld;
 const braking=stationBrake||!car.auto&&car.power<0;
 $('power').max=Math.ceil(speedTop()/20);if(!hold&&Number($('power').value)!==notch)$('power').value=notch;
 const waitingPower=!replay&&car.needsPower&&!braking&&!s.done&&
   (!s.journey||powerPrep?.ready)&&(F.stationOps?F.stationOps.phase==='dispatch':!s.dwell);
 $('assist').disabled=!!(waitingPower||braking);
 $('assist').title=waitingPower?'Apply power before using assist':braking?'Release the brake first':car.auto?'Take manual control (A)':'Resume assistance (A)';
 const lever=stationBrake?'Brake held':braking?'Brake '+Math.abs(p)+'%':car.auto?'Automatic speed':manualTarget!==null?'Target '+manualTarget+' km/h':waitingPower?'Select speed · Power +':'Select speed · Power +';
 txt('lever',lever);
 $('power').setAttribute('aria-valuetext',lever);
 for(const id of ['coast','neutralDrive']){
   txt(id,'Release brake');
   $(id).hidden=!braking;
   $(id).classList.toggle('releaseBrake',braking)
 }
 for(const id of ['throttle','moreDrive']){
   $(id).classList.toggle('tractionLocked',braking);
   $(id).classList.toggle('awaitPower',!!waitingPower)
 }
 let clock=Math.floor((s.journey?21600:s.long?6*3600+49*60+30:6*3600+56*60)+s.t);
 const time=new Date(clock*1000).toISOString().slice(11,19);
 txt('clock',time);
 if(rig.wide&&F.look<.99){
   const layout=s.journey&&window.Alignment;
   const profile=layout&&layout.profile(car.s);
   let panel=s.local?Route.nearest(car.s).code+' · SLOW':active==='gj'?(car.s>0&&car.s<1100?'KLV · LOOP':'DOWN MAIN'):F.move?'TURNOUT':!profile?'KLV · MAIN':profile.selected&&Math.abs(layout.x(car.s))>5?profile.code+(profile.platform?' · PF '+profile.platform:' · LOOP'):profile.code+' · MAIN';
   if(line&&!F.move)panel='L'+line+' · '+(s.local?'SLOW':line>4?'EXPRESS':'THROUGH');
   window.DeskDisplay?.display($('instruments'),F.stationOps?{...s,stationDoor:F.stationOps.door}:s,car,active,signal,visual.compressed&&F.authority?{...F.authority,s:car.s+visual.compressed.map(F.authority.s)-visual.compressed.map(car.s)}:F.authority,time,panel,F.light);
 }
 txt('location',s.local?Route.nearest(car.s).name:s.long&&car.s<-3000?'Saphale':car.s>1120?'Palghar':'Kelve Road');
 txt('cue',cue(s));$('cue').classList.toggle('inReplay',!!replay);
 journeyHud(s,car);
 updatePrepPanel(s);updateStationPanel(s);Conditions.draw(F);DriveHUD.frame({...F,visual},hold,!!replay);window.LinePanel?.draw(F);
 if(!replay&&scene==='drive'&&!paused&&s.journey)PlatformPA.frame(visual,tripRate);
 if(!s.journey||s.canSwitch)trackDiagram(s,F.traffic);
 if(replay){$('scrub').value=s.t;txt('repTime',Math.abs(sim.alongsideTime-s.t)<2?'Slow motion':duration(s.t-replay.min)+' / '+duration(replay.max-replay.min))}
 if(!muted&&!paused&&!replay?.paused){
   const mixRate=replay?(Math.abs(sim.alongsideTime-s.t)<.8?.27:1):s.journey?1:rate;
   window.CorridorSound?.frame(F,rolling,passage,platform,hiss,mixRate,visual);
   for(const [el,sample] of [[$('horn'),horn],[$('lowHorn'),bass]]){
     if(hornKeys.has(el)&&sample.currentTime>(sim.local?2.85:2.39))sample.currentTime=.86
   }
 }
}
function tick(now){
 requestAnimationFrame(tick);if(scene!=='drive'||paused)return;
 let dt=clip((now-lastTime)/1000,0,2.5);lastTime=now;
 if(replay?.paused&&!dirty)return;
 if(replay){
 if(!replay.paused){const distance=Math.abs(sim.alongsideTime-replay.t);replay.t+=dt*(distance<.8?.27:distance<2?.6:1)}
 if(replay.t>=replay.max){replay.t=replay.max;replay.paused=true;$('playPause').innerHTML=icon('play');updateAudio()}
 draw(sim.seekReplay(replay.t))
 }else if(sim.journey){
   const r=tickTrip(dt);active=sim.active;draw(r);
   if(r.done&&!stationSession?.active)finish()
 }else{
 let dist=sim.gj.s-sim.vb.s;
 if(rate>1&&dist<650&&dist>-420){rate=1;$('fast').textContent='1×';tempTo=0}
 let s=sim.step(dt*rate);draw(s);
 if(s.done)finish()
 }
 dirty=false
}
requestAnimationFrame(tick);
addEventListener('keydown',e=>{
 if(dia.open&&e.key.toLowerCase()==='p'&&paused&&scene==='drive'&&!e.repeat){dismiss();return}
 if(dia.open||e.ctrlKey||e.altKey||e.metaKey)return;
 let k=e.key.toLowerCase();
 if(k==='s'&&!e.repeat){muted=!muted;updateAudio();return}
 if(scene!=='drive')return;
 if(e.code==='Space'||k.startsWith('arrow'))e.preventDefault();
 if(k==='p'||k==='escape'){if(!e.repeat)pause();return}
 if(paused)return;
 if(e.repeat)return;
 if(k==='u')DriveHUD.toggle();else if(k==='j')Conditions.cycle();else if(k==='l')$('lamp').click();else if(k==='v'||k==='2')setView(view==='orbit'?opts.cabin:'orbit');
 else if(k==='4')setView(view==='portrait'?opts.cabin:'portrait');
 else if(k==='1')setView('cab');else if(k==='3'||k==='d')setView('desk');else if(k==='['||k===']')pan(k==='['?-.4:.4);
 else if(k==='h')clearView($('restore').hidden);else if(k==='m'&&sim.journey&&!replay)openTimetable();else if(k==='t')switchTrain();else if(k==='c')setView(views[(views.indexOf(rig.wide?'desk':view)+1)%views.length]);
 else if(replay){if(e.code==='Space')playReplay()}
 else if(e.code==='Space'||k==='n')honk(true,k==='n');
 else if(k==='x')$('urgent').click();else if(k==='-')$('ease').click();else if(k==='+'||k==='=')inc(1);else if(k==='a')$('assist').click();else if(k==='f')changeRate();
 else if(k==='arrowup'||k==='arrowright'||k==='w')inc(1);else if(k==='arrowdown'||k==='arrowleft')speedStep(-1);else if(k==='b')inc(-1);else if(k==='0')$('coast').click()
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='drive'&&!paused)pause()});

addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='KeyN')honk(false,e.code==='KeyN')});
addEventListener('blur',()=>{hands.clear();hold=false;honk(false,true);honk(false,false)});
