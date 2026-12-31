const fs=require('fs'),vm=require('vm'),assert=require('assert');global.window=global;
for(const f of ['route','local','station-layouts','power-prep','interior'])vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),{filename:f});
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};
const p=new PowerPrep();ok(!p.ready&&p.amount===0,'cold startup');ok(!p.closeBreaker(),'cannot close breaker before raising');ok(!p.raise(),'cannot raise before brake preparation');ok(p.releaseBrake(),'release brake first');ok(p.raise(),'raise');ok(!p.raise(),'no duplicate raise');p.tick(.5);ok(p.amount===.25&&!p.ready,'progress');
const restored=new PowerPrep(p.serialize());ok(restored.phase==='raising'&&restored.amount===.25,'restore preparation');restored.tick(1);restored.tick(.5);
ok(restored.amount===1&&!restored.ready,'wire contact');ok(restored.closeBreaker()&&restored.ready,'breaker energised');ok(new PowerPrep(null,false).ready,'rolling scenario preserved');
for(const st of LocalLine.stops){const a=StationLayouts.get(st.code);ok(!!a&&(st.code==='CCG'||a.bridges.length>=2),'station profile');ok(a.bridges.every(Number.isFinite),'bridge geometry')}
for(const [code,count] of Object.entries({CCG:4,MMCT:4,DDR:7,ADH:8,KILE:4,MIRA:4,BYR:8,BSR:7,NSP:4}))ok(StationLayouts.get(code).platforms===count,'documented platform count');
for(const local of [true,false]){const m=CoachInterior.model(local);ok(m.length>500,'interior geometry');ok(m.every(p=>p.v.every(v=>v.every(Number.isFinite))),'valid geometry')}
console.log({checks})
