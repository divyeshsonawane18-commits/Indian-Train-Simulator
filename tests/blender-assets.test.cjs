const assert=require('node:assert/strict');global.window=global;global.THREE=require('../dist/three.min.js');
require('../dist/blender-mumbai-data.js');require('../dist/blender-mumbai.js');
const {data,prototype,name,mesh}=BlenderRailAssets;
assert.equal(Object.keys(data).length,16);
for(const [key,a] of Object.entries(data)){
 assert(a.p.every(Number.isFinite));assert.equal(a.p.length,a.c.length*3);assert(a.i.length%3===0);assert(a.i.every(i=>Number.isInteger(i)&&i>=0&&i<a.c.length));
 assert(a.i.length/3<3500);const p=prototype(key);assert(p.geo.boundingSphere.radius>0);assert.strictEqual(prototype(key),p);
 if(key.startsWith('emu'))for(let i=0;i<a.p.length;i+=3){
   const [x,y,z]=a.p.slice(i,i+3);assert(Math.abs(x)<1.72&&y>=0&&y<4.4&&z>=-.1&&z<22);
   if(Math.abs(x)>1.6&&y>1.2&&y<3.55&&z>.8)assert([5.08,11.03,16.99].every(d=>Math.abs(d-z)>.9),'door opening must remain unobstructed');
 }
}
assert.notEqual(name('truss','BA'),name('truss','MMCT'));assert.equal(name('truss','unknown'),'trussdefault');assert.notEqual(mesh('emuCab'),mesh('emuCab'));assert.strictEqual(mesh('emuCab').geometry,mesh('emuCab').geometry);
console.log('16 Blender meshes: geometry, index, bounding sphere, LOD reuse and door clearance verified');
