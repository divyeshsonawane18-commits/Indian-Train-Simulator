'use strict';
const assert=require('node:assert/strict'),fit=require('../dist/cab-fit.js');
for(const [w,h,coarse] of [[360,780,true],[390,844,true],[412,915,true],[844,390,true],[1024,768,true],[768,1024,false],[1366,768,false]]){
 const r=fit.fit(w,h,coarse);
 assert(r.width<=w&&r.height<=h);
 if(r.enabled)assert(Math.abs(r.width/r.height-fit.aspect)<.009);
 else assert.deepEqual([r.width,r.height],[w,h]);
 console.log(w+'×'+h,r.enabled?'fitted':'unchanged',r.width+'×'+r.height);
}
