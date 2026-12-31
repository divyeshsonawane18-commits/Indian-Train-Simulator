/* Actual Meshy + Blender optimized mesh. Optional visual layer; original kiosk stays on load failure. */
(()=>{
 const d=window.MeshyKioskData,T=window.THREE;
 if(!d||!T||typeof Image==='undefined'){window.meshyKioskReady=Promise.resolve();return;}
 const decode=(s,C)=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new C(a.buffer);};
 function load(src){return new Promise(resolve=>{let im=new Image(),timer=setTimeout(()=>resolve(null),5000);im.onload=()=>{clearTimeout(timer);resolve(im)};im.onerror=()=>{clearTimeout(timer);resolve(null)};im.src=src;});}
 window.meshyKioskReady=Promise.all([load('meshy/kiosk-base.webp'),load('meshy/kiosk-normal.webp')]).then(([base,normal])=>{
  if(!base)return;
  const map=new T.Texture(base);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;map.anisotropy=4;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(decode(d.p,Float32Array),3));
  geo.setAttribute('normal',new T.BufferAttribute(decode(d.n,Float32Array),3));
  geo.setAttribute('uv',new T.BufferAttribute(decode(d.uv,Float32Array),2));
  geo.setIndex(new T.BufferAttribute(decode(d.i,Uint16Array),1));geo.computeBoundingSphere();
  let nm=null;if(normal){nm=new T.Texture(normal);nm.flipY=false;nm.needsUpdate=true;}
  const mat=new T.MeshStandardMaterial({map,normalMap:nm,normalScale:new T.Vector2(.65,.65),side:T.DoubleSide,roughness:.81,metalness:.08});
  window.MeshyKiosk={geo,mat,faces:d.faces};
 }).catch(e=>console.warn('Optional Meshy kiosk unavailable',e));
})();
