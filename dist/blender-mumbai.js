/* Shared original Blender meshes for the Mumbai suburban route. */
(() => {
 const data=window.BlenderMumbaiData||{}, cache=new Map();
 function name(prefix,code){return data[prefix+code]?prefix+code:prefix+'default'}
 function prototype(key){
   if(cache.has(key))return cache.get(key);
   if(!data[key]||!window.THREE)return null;
   const T=window.THREE,a=data[key],geo=new T.BufferGeometry();
   const colors=[];for(const code of a.c){const c=new T.Color(code);colors.push(c.r,c.g,c.b)}
   geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geo.setIndex(a.i);geo.computeVertexNormals();geo.computeBoundingSphere();
   const result={geo,mat:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})};cache.set(key,result);return result;
 }
 window.BlenderRailAssets={name,prototype,mesh(key){const a=prototype(key);if(!a)return null;return new THREE.Mesh(a.geo,a.mat)},data};
})();
