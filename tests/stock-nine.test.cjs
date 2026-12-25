'use strict';
// Use actual Three.js meshes with an optional native canvas for pixel checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
let canvas;
try{canvas=require('@napi-rs/canvas')}catch{}
global.window=global;global.THREE=require('../dist/three.min.js');
const labels=[],noop=()=>{},gradient={addColorStop:noop};
global.document={createElement(){
  if(canvas)return canvas.createCanvas(64,64);
  const context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    fillText:s=>labels.push(s)},{get:(o,k)=>o[k]??noop});
  return {getContext:()=>context}
}};
class Plate extends (canvas?.Image||class{}){
  set src(name){
    const bytes=fs.readFileSync(path.join(root,name));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    if(canvas)super.src=bytes;
    else{this.width=this.height=1;this.onload()}
  }
}
global.Image=Plate;
let checks=0;
function ok(v,msg){assert(v,msg);checks++}
require('../dist/trains.js');
(async()=>{
  await rollingStockReady;
  for(const id of ['bombay','bullet','western','side']){
    const p=CabSkin.images[id];ok(p?.width>0&&p.height>0,id+' decoded')
  }
  for(const [type,kind,length] of [['local','emu',12],['cab','vb',16],['wap','gj',19]]){
    const train=createTrain(kind,length,true),cars=train.group.children;
    const nose=cars[0].getObjectByName('front-'+type),geo=nose.geometry;
    const {position,uv}=geo.attributes;
    ok(position.count>300&&geo.index.array.every(n=>n<position.count),'indexed curved nose '+type);
    ok(position.array.every(Number.isFinite)&&uv.array.every(v=>v>=0&&v<=1),'finite UVs '+type);
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox;
    ok(min.x< -1.5&&max.x>1.5&&min.z>=0&&max.z>=CabSkin.profiles[type].end,'joins shell '+type);
    ok(nose.material.map.image===CabSkin.plate(type,null,false),'shared plate '+type);
    if(type==='cab'){
      for(const [i,sign] of [[0,-1],[1,-1],[length-1,1]]){
        const doors=cars[i].getObjectByName('blue-doors'),p=doors.geometry.attributes.position;
        const closed=Array.from(p.array);
        ok(Math.sign(p.getX(0))===sign,'platform side follows cab reversal');
        for(const open of [0,.5,1,.35,0]){
          train.setDoors(open);
          ok(doors.visible===(open>0),'door overlay visibility');
          for(const j of [4,12]){
            const travel=j===4?1.19:-1.19;
            ok(Math.abs(p.getZ(j)-closed[j*3+2]-travel*open)<1e-5&&
               Math.abs(Math.abs(p.getZ(j)-p.getZ(j+1))-1.18)<1e-5,'rigid sliding plug door')
          }
        }
      }
    }
    if(type==='wap')continue;
    const end=cars[length-1].getObjectByName('front-'+type);
    ok(end.geometry===geo&&end.material!==nose.material,'dedicated tail '+type);
    if(canvas){
      const [x,y]=type==='local'?[302,704]:[314,776];
      const p=end.material.map.image.getContext('2d').getImageData(x+11,y,1,1).data;
      ok(p[0]>193&&p[1]<90,'red tail marker '+type)
    }
    if(type==='local'){
      ok(cars[3].material===cars[8].material&&cars[3].material!==cars[2].material,'first-class coaches');
      if(canvas)for(const stop of WRStock.doors){
        const g=cars[3].material.map.image.getContext('2d');
        const pixels=g.getImageData(WRStock.toUV(stop)+86,9,38,46).data;
        ok(pixels.filter((v,i)=>i%4===0&&v>130&&pixels[i+1]<80).length>300,'red first-class diagonals')
      }
    }
  }
  const up=CabSkin.plate('local',{id:'up',dir:-1},false),down=CabSkin.plate('local',null,false);
  ok(up!==down&&up===CabSkin.plate('local',{id:'up',dir:-1},false),'independent cached service boards');
  if(canvas)for(const x of [170,734]){
    const panel=c=>c.getContext('2d').getImageData(x,195,355,43).data;
    const panelDown=panel(down);
    ok(panel(up).some((v,i)=>v!==panelDown[i]),'updated service LED')
  }else ok(['CHURCHGATE','FAST','GANDHINAGAR','20901','I'].every(label=>labels.includes(label)),'LED and class labels');
  console.log({checks,render:!!canvas})
})().catch(e=>{console.error(e);process.exitCode=1});
