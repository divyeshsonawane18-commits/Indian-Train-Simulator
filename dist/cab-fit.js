(function(root){
  'use strict';
  // Every authored cockpit has the same 1672 × 941 raster size. The scene,
  // windscreen and instrument overlay must use the same fitted rectangle.
  const aspect=1672/941;
  function fit(width,height,coarse=false){
    const enabled=width<height||coarse||width<=900;
    if(!enabled)return {enabled:false,width,height};
    const w=Math.min(width,height*aspect),h=w/aspect;
    return {enabled:true,width:Math.round(w),height:Math.round(h)};
  }
  const api={aspect,fit};
  if(typeof module==='object')module.exports=api;
  else root.CabFit=api;
})(typeof window!=='undefined'?window:globalThis);
