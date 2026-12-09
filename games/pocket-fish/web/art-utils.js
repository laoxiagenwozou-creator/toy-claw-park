import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU=Math.PI*2;
export function rng(seed) {
  return () => {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
export function geom(pos,idx,cols,uv) {
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(cols)g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
export function mesh(group,g,m,x=0,y=0,z=0) {
  const o=new T.Mesh(g,m);o.position.set(x,y,z);group.add(o);return o;
}
const matCache=new Map();
export function mat(color) {
  if(!matCache.has(color))matCache.set(color,new T.MeshStandardMaterial({color,roughness:.64,metalness:.025,side:T.DoubleSide}));
  return matCache.get(color);
}
export const vertexMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide});
export function gradient(colors,t) {
  const p=Math.max(0,Math.min(.99999,t))*(colors.length-1),i=Math.floor(p);
  return new T.Color(colors[i]).lerp(new T.Color(colors[i+1]),p-i);
}
export function tube(points,r,steps=10,sides=5) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),steps,r,sides,false);
}
const sphere=new T.SphereGeometry(1,16,12);
export function ell(g,x,y,z,sx,sy,sz,m) {
  const o=mesh(g,sphere,m,x,y,z);o.scale.set(sx,sy,sz);return o;
}
// Combine static ornament with matching materials, retaining only one draw call per finish.
export function batch(group) {
  group.updateWorldMatrix(true,true);
  const inv=new T.Matrix4().copy(group.matrixWorld).invert(), buckets=new Map();
  group.traverse(o=>{
    if(!o.isMesh || Array.isArray(o.material))return;
    const m=o.material, b=buckets.get(m)||[];
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    for(const k of Object.keys(geo.attributes))if(!['position','normal','uv','color'].includes(k))geo.deleteAttribute(k);
    if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    if(!m.vertexColors)geo.deleteAttribute('color');
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));b.push(geo);buckets.set(m,b);
  });
  group.clear();
  for(const [m,gs] of buckets){const geo=mergeGeometries(gs);if(geo)mesh(group,geo,m);gs.forEach(g=>g.dispose());}
}
export function canvasTexture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
