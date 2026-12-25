// Shared station materials and waiting passengers. Leave the first six
// portraits in their original order for animated door and luggage poses.
(()=>{
 const load=file=>new Promise(resolve=>{
   const pic=new Image();pic.onload=()=>resolve(pic);pic.onerror=()=>resolve(null);pic.src=file
 });
 function crop(src,x,y,w,h,dw,dh){
   const c=document.createElement('canvas');c.width=dw;c.height=dh;
   const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,x,y,w,h,0,0,dw,dh);return c
 }
 window.stationArtReady=Promise.all([window.sceneryReady,load('commuters-b.webp'),load('platform-materials.webp'),load('platform-chai.webp')]).then(([,crowd,atlas,chai])=>{
   const library=window.scenery;
   if(!library)return;
   if(atlas)library.paving=[0,1,2,3].map(k=>{
     const half=atlas.width/2;
     return crop(atlas,half*(k%2)+4,Math.floor(k/2)*half+4,half-8,half-8,512,512)
   });
   library.chai=chai;
   if(crowd&&library.people.length===6){
     for(const [l,r,t,b] of [[3,75,4,194],[80,144,1,194],[150,218,2,194],[220,291,5,195],[298,358,1,194],[366,437,8,195],[444,509,0,195],[520,589,11,194]]){
       const scale=crowd.width/590;
       library.people.push(crop(crowd,l*scale,t*scale,(r-l)*scale,(b-t)*scale,Math.round(360*(r-l)/(b-t)),360))
     }
   }
 });
})();
