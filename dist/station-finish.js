/* Original station finish presets: small deterministic, repeatable material tiles.
   These are approximate materials (not a survey), shared by both renderers. */
window.StationFinish=(()=>{
 const definitions={
  CCG:['#d3c8ae','#a19d91','#ece7d6','panel'],
  MEL:['#c4bda7','#8e958d','#e3dfcc','plaster'],
  CYR:['#c8b29d','#9b8d7d','#e5d1b7','plaster'],
  GTR:['#bdb5a5','#8d8b80','#dedacb','plaster'],
  MMCT:['#c7aa87','#a28a70','#e8d0ac','stone'],
  DDR:['#cebfa5','#a2957c','#f2e1c3','plaster'],
  BA:['#bfa281','#8f7256','#e6c6a0','stone'],
  ADH:['#b1bfc0','#899c9d','#dae0dd','panel'],
  BVI:['#ccc1a4','#968e79','#e3d5b8','plaster'],
  VR:['#b6c0b8','#84928c','#d8e0d7','panel'],
  default:['#c9b799','#9c8e76','#e2cfb0','plaster']
 };
 const cache=new Map();
 const palette=code=>definitions[code]||definitions.default;
 function tile(code){
  const key=definitions[code]?code:'default';if(cache.has(key))return cache.get(key);
  const [base,dark,light,kind]=palette(key),c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,256,256);
  let seed=1877;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<8500;i++){
    g.globalAlpha=.025+rnd()*.16;g.fillStyle=i%3?dark:light;
    g.fillRect(rnd()*256,rnd()*256,.8+rnd()*3,1+rnd()*4);
  }
  g.globalAlpha=1;
  if(kind==='stone'){
   for(let y=0;y<256;y+=32){
     g.fillStyle=dark;g.globalAlpha=.5;g.fillRect(0,y,256,1);
     g.fillStyle=light;g.globalAlpha=.45;g.fillRect(0,y+1,256,1);
     for(let x=-(y%64);x<256;x+=64){g.fillStyle=dark;g.globalAlpha=.38;g.fillRect(x,y,1,32)}
   }
  }else if(kind==='panel'){
   for(let x=0;x<256;x+=64){g.fillStyle=dark;g.globalAlpha=.45;g.fillRect(x,0,1,256)}
   g.fillRect(0,127,256,2);
  }
  g.globalAlpha=1;
  for(let i=0;i<29;i++){
    const x=rnd()*256,y=rnd()*256,height=12+rnd()*52,grad=g.createLinearGradient(0,y,0,y+height);
    grad.addColorStop(0,dark+'55');grad.addColorStop(1,dark+'00');g.fillStyle=grad;g.fillRect(x,y,1+rnd()*3,height)
  }
  cache.set(key,c);return c;
 }
 return {palette,tile};
})();
