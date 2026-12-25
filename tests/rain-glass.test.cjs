'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

let checks = 0;
function ok(result, label) { assert.ok(result, label); checks++; }

// Seed only this module's RNG. Render into a fast canvas spy without a DOM or GPU.
let seed = 1824;
const math = Object.create(Math);
math.random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let drops = 0, clears = 0, pivots = 0, strokes = 0, invalid = false, local = true;
function noop() {}
function canvas() {
  const ctx = {
    beginPath:noop, moveTo:noop, lineTo:noop, bezierCurveTo:noop, quadraticCurveTo:noop,
    fill:noop, arc:noop, ellipse:noop, save:noop, restore:noop, setTransform:noop,
    createLinearGradient(){return {addColorStop:noop};},
    rotate(a){if (!Number.isFinite(a)) invalid = true;},
    translate(){pivots++;},
    clearRect(){clears++;},
    stroke(){strokes++;},
    drawImage(sprite,x,y,w,h) {
      drops++;
      if (!Number.isFinite(x+y+w+h) || w<=0 || h<=0) invalid = true;
    }
  };
  return {clientWidth:1363,clientHeight:937,getContext:()=>ctx};
}
const window = {devicePixelRatio:2};
const document = {
  getElementById(){return {classList:{contains:()=>local}};},
  createElement:canvas
};
vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/rain-glass.js','utf8'),
  {window,document,Math:math},{filename:'rain-glass.js'});
const surface = canvas();
const rain = new window.RailRain(surface);
const frame = {dt:1/60,time:0,speed:65,weather:'clear',wiper:0,view:'cab',paused:false};
function run(n, patch={}) {
  Object.assign(frame,patch);
  for (let i=0;i<n;i++) {frame.time+=frame.dt; rain.render(frame);}
}

run(2);
ok(clears===0 && !rain.wet,'clear weather has no overlay work');
run(1,{weather:'rain'});
ok(rain.wet && drops>100 && rain.streaks.length>50,'rain starts with beads and airborne streaks');
ok(surface.width*surface.height<=1660000,'high-DPI overlay pixel budget');
const parked = rain.angle, base = rain.beads.length;
ok(rain.blades.length===2 && pivots===2,'local renders twin wipers');
const [left,right]=rain.blades;
ok(left.cx===.228*rain.w && right.cx===.795*rain.w && left.cy===.698*rain.h,
  'mounts line up with sill');
const tip=(b,a)=>b.cx+b.rx*Math.sin(b.offset+a*b.scale);
ok(tip(left,-parked)<tip(right,-parked),'inner tips leave clearance');
ok(tip(left,parked)>.05*rain.w && tip(right,parked)<.955*rain.w,'park positions inside glass');
rain.cab.getBoundingClientRect=()=>({width:975,height:747,left:-291,top:0});
ok(rain.layout(393,812,true).length===1,'single sweep when both pivot points are cropped');
delete rain.cab.getBoundingClientRect;
rain.close=true;
ok(rain.layout(393,812,true).length===2,'close portrait crop still shows both mounts');
rain.close=false;
run(3);
ok(rain.angle===parked && rain.cycle===0,'disabled wiper stays parked');
run(31,{wiper:2});
ok(rain.angle>0 && rain.cycle>0,'fast wipe reaches the opposite half');
const swept = rain.beads.filter(b=>b.age<0).length;
ok(swept>base*.2 && swept<base*.9,'blade clears a sector and leaves peripheral drops');
ok(rain.beads.some(b=>b.trace>0),'larger drops run down the glass');
const beforePause = [rain.angle,clears,rain.beads[0].age];
run(15,{paused:true});
ok(rain.angle===beforePause[0] && clears===beforePause[1] && rain.beads[0].age===beforePause[2],
   'pause holds blade, rain and rendering');
run(1,{paused:false,wiper:0});
ok(rain.cycle>0,'switching off in mid-stroke does not teleport the blade');
run(99);
ok(rain.cycle===0 && rain.angle===parked,'motor switches off at park');
for (const view of ['inside','external']) {
  const before = [drops,pivots,strokes];
  run(20,{view});
  ok(before[0]===drops && before[1]===pivots,view+' camera excludes windshield hardware and beads');
  ok(before[2]<strokes,view+' camera still sees atmospheric rain');
}
run(320);
ok(rain.beads.every(b=>b.age>=0),'glass repopulates while off camera');
surface.clientWidth=393;
surface.clientHeight=812;
local=false;
const previous = drops;
run(1,{view:'close'});
ok(rain.w===393 && rain.h===812 && rain.beads.length<base,'portrait resize lowers particle budget');
ok(drops>previous && rain.close && !rain.local,'close cab redraws the intercity windshield');
run(1,{weather:'clear'});
ok(!rain.wet && rain.beads.length===0 && rain.streaks.length===0,'clearing the weather releases particles');
run(120,{weather:'rain',wiper:1});
ok(rain.sleep>0 && rain.cycle===0 && rain.angle===parked,'intermittent wiper waits at park');
run(150);
ok(rain.cycle>0 && rain.sleep===0,'intermittent wiper restarts');
run(40,{dt:.08,speed:145});
ok(rain.quality<1 && rain.beads.length<rain.count,'low frame rate reduces particle load');
run(70,{dt:1/60,speed:0});
ok(rain.quality===1,'quality recovers when frame rate improves');
ok(!invalid,'all observed droplet and blade transforms are finite');
run(1,{weather:'haze'});
ok(!rain.wet && rain.angle===parked && rain.cycle===0,'haze resets rain and motor');
console.log({checks});
