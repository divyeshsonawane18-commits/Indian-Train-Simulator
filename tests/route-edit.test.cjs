'use strict';
const assert=require('node:assert/strict');global.window=global;
for(const f of ['route','alignment','sim','journey','local','station-ops','power-prep','auto-drive','route-edit','platform-pa'])require('../dist/'+f+'.js');
LocalLine.useLimited();
global.Audio=class{play(){return Promise.resolve()}pause(){}};
for(const setup of [{local:true},{local:true,weather:'rain'},{local:false},{local:false,checked:true}]){
 for(const pace of ['journey']){
  const t=setup.local?new LocalJourney({weather:setup.weather}):new Journey({checked:setup.checked});
  const op=new StationOps(null,t.local?LocalLine.stops.length-1:5),prep=new PowerPrep(null,true),plan=RouteEdit.plan(t,pace);
  const sync=s=>{op.detect(s);if(op.active&&!t.done&&!t.brakeHeld&&(t.vb.auto||t.vb.power!==0||!t.needsPower))t.drive(0)};
  sync(t.snapshot());let player=0,over=0,pass=false,red=false,n=0;const passed=[];let landmark=0;const dt=.1;
  const g=RouteEdit.prepare(plan,!!t.local),map=g.map,chain=t.local?LocalLine.stops:Route.stops;
  const heard=new Set();let checkedPeople=0;
  function verifyDeck(p,st){
    const margin=p.walking?.55:.70;
    const f=st.faces.find(f=>f[4]===p.platform&&p.s>=f[5]+margin&&p.s<=f[6]-margin&&(p.x-f[0])*f[1]>=margin&&(p.x-f[0])*f[1]<=f[2]-margin);
    assert(f,'passenger is wholly inside a physical deck');assert.equal(p.base,f[3]);
    const roads=[0,5.6,g.align.x(p.s),g.align.upRoad(p.s),g.align.slowDown(p.s),g.align.slowUp(p.s)];
    for(const x of roads)assert(Math.abs(x-p.x)>=2.05+margin-1e-8,'no rail encroachment');
  }
  for(const st of g.compact){for(const person of g.people.get(st.code)){verifyDeck(person,st);checkedPeople++}assert(!g.support({x:g.align.x(st.s),s:st.s,h:1.7},st));
    const local=t.local,road=local?g.local.road:g.align.x,idx=chain.findIndex(p=>p.code===st.code);if(idx>=0)for(let j=0;j<=100;j++){for(const person of g.boarding({index:idx,phase:'boarding',progress:j/100},st.s,road,local)){verifyDeck(person,st);checkedPeople++}}}
  assert(checkedPeople>500);console.log('validated passenger samples',checkedPeople);PlatformPA.reset(t,false,true);
  assert(chain.every((p,i)=>!i||map(p.s)>map(chain[i-1].s)));
  assert(Object.isFrozen(plan));
  const urban=g.compact.filter(p=>g.route.km(p.s)<=56),minGap=Math.min(...urban.slice(1).map((p,i)=>p.from-urban[i].to));
  assert(minGap>=(t.local?700:650),'urban stations have meaningful open-track gaps');
  const mmct=g.compact.find(p=>p.code==='MMCT');
  assert.deepEqual(mmct.faces.map(f=>f[4]),[1,2,3,4,5,6]);
  assert(Math.min(...g.compact.slice(1).map((p,i)=>p.from-g.compact[i].to))>=(t.local?700:450),'clear track throughout entire route');
  assert(mmct.faces.filter(f=>f[4]<=4).every(f=>f[0]<10)&&mmct.faces.filter(f=>f[4]>=5).every(f=>f[0]>15),'distinct suburban and terminal faces');

  assert(g.compact.every((p,i)=>p.faces.length&&(!i||p.from>=g.compact[i-1].to)));
  for(const p of g.compact)for(const [edge,side,width,base,num,from,to] of p.faces){assert(width>=1.6&&from>=p.from-1e-6&&to<=p.to+1e-6&&to-from>=4)}
  while((!t.done||op.active)&&n++<160000){
   const before=map(t.vb.s);
   RouteEdit.step(t,op,prep,plan,dt,true,sync);
   assert(map(t.vb.s)>=before-.001);
   assert(map(t.vb.s)-before<=Math.max(t.vb.limit,45)*dt+.25,'continuous visual movement');
   player+=dt;
   PlatformPA.frame({state:{journey:true,local:t.local,vb:{s:map(t.vb.s),v:t.vb.v}},active:'vb',view:'cab',eye:[0,3,-map(t.vb.s)],compressed:g});
   if(PlatformPA.station)heard.add(PlatformPA.station);
   while(landmark<g.compact.length&&g.compact[landmark].s<=map(t.vb.s)+.001)passed.push(g.compact[landmark++].code);
   over=Math.max(over,(t.vb.v-t.vb.limit)*3.6);
   if(t.canSwitch)pass=true;if(t.ddrRelease&&t.t<t.ddrRelease&&t.vb.v===0)red=true;
  }
  assert(t.local?player>=1800&&player<=2200:player>=1800&&player<=2400, 'duration target');
  assert.deepEqual(passed,g.compact.filter(p=>p.s<=map(chain.at(-1).s)).map(p=>p.code));
  assert.deepEqual([...heard],passed,'PA heard at every rendered station');assert(t.done);assert.deepEqual(op.completed,chain.map((_,i)=>i));assert(over<.3);if(!t.local)assert(pass);if(t.checked)assert(red);

  console.log(t.local?'local':t.checked?'VB checked':'VB',pace,'target',plan.target,'actual',player.toFixed(1),'stops',op.completed.length,'landmarks',passed.length,'over',over.toFixed(3));
 }
}
