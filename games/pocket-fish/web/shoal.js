import {modelScale} from './water-space.js';

// Bounding spheres along the local spine approximate the bulbous head and
// narrower caudal peduncle. Offsets and radii are in the asset's own units.
const fishBody=[[-1.28,.25],[-.78,.28],[-.22,.36],[.28,.41],[.72,.31]];
const shell=[[-.40,.35],[.05,.48],[.48,.34],[.85,.19]];
const ray=[[-.66,.28],[-.16,.81],[.42,.50]];
const bell=[[-.48,.27],[0,.45]];
const crab=[[-.25,.47],[.24,.45]];
const shapes={sea_turtle:shell,turtle:shell,manta:ray,jellyfish:bell,crab};

function body(f,{width,height}){
  const scale=f.scale*modelScale(f.speciesId)*(width<7 ? .74 : 1);
  const angle=Math.atan2(Math.sin(f.heading)*height,Math.cos(f.heading)*width);
  const flat=Math.cos(f.pitch);
  return {f,x:f.x*width/2,y:f.y*height/2,z:f.z,
    dx:scale*flat*Math.cos(angle),dy:scale*flat*Math.sin(angle),dz:scale*Math.sin(f.pitch),
    shape:shapes[f.speciesId]||fishBody, scale};
}
function shift(body,dx,dy,bounds,dt){
  body.x+=dx;body.y+=dy;
  const x=dx*2/bounds.width,y=dy*2/bounds.height;
  body.f.x+=x;body.f.y+=y;
  // Deflect velocity too, so the nose turns into the passing lane.
  if(dt>0){body.f.vx+=x*2;body.f.vy+=y*2;}
}
function pass(a,b,bounds,dt,target){
  const af=a.f,bf=b.f;
  const anchorA=af===target || af.refuge;
  const anchorB=bf===target || bf.refuge;
  if(anchorA && anchorB)return;
  const cx=a.x-b.x,cy=a.y-b.y,cz=a.z-b.z;
  if(cx*cx+cy*cy+cz*cz>2.45**2*(a.scale+b.scale)**2)return;
  // One outward direction for the whole pair avoids oscillation when two
  // crossing spines have several simultaneous contacts on opposite sides.
  const centreDistance=Math.hypot(cx,cy);
  const horizontalAxis=Math.hypot(a.dx,a.dy);
  const nx=centreDistance>.002 ? cx/centreDistance : -a.dy/horizontalAxis;
  const ny=centreDistance>.002 ? cy/centreDistance : a.dx/horizontalAxis;
  let largest=0;
  for(const [at,ar] of a.shape)for(const [bt,br] of b.shape){
    const dz=cz+at*a.dz-bt*b.dz;
    const margin=ar*a.scale+br*b.scale+.14;
    if(Math.abs(dz)>=margin)continue;
    const dx=cx+at*a.dx-bt*b.dx,dy=cy+at*a.dy-bt*b.dy;
    const horizontal=dx*dx+dy*dy;
    const required=margin*margin-dz*dz;
    if(horizontal>=required)continue;
    const along=dx*nx+dy*ny;
    largest=Math.max(largest,Math.sqrt(along*along+required-horizontal)-along);
  }
  if(!largest)return;
  const share=anchorA?0:anchorB?1:.5;
  // Dense contacts resolve over multiple updates. Spawn settles without a
  // time limit because no player has seen the starting configuration yet.
  const push=dt>0?Math.min(largest,3.2*dt):largest;
  shift(a,nx*push*share,ny*push*share,bounds,dt);
  shift(b,-nx*push*(1-share),-ny*push*(1-share),bounds,dt);
}
const cellSize=4.8;
const cell=(x,y,z)=>(x+511)*1048576+(y+511)*1024+z+511;
export function separateShoal(fish,bounds,dt,target=null,offset=0) {
  if(fish.length<2)return;
  const bodies=fish.map(f=>body(f,bounds));
  if(bodies.length<24){
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++)pass(bodies[i],bodies[j],bounds,dt,target);
    return;
  }
  // The aquarium can contain many specimens. Query occupied 3D cells only.
  // Rotate through busy cells across updates to bound work at the feeding spot.
  const cells=new Map();
  for(const b of bodies){
    const x=Math.floor(b.x/cellSize),y=Math.floor(b.y/cellSize),z=Math.floor(b.z/cellSize);
    let remaining=40;
    for(let i=-1;i<=1 && remaining;i++)for(let j=-1;j<=1 && remaining;j++)for(let k=-1;k<=1 && remaining;k++){
      const neighbors=cells.get(cell(x+i,y+j,z+k));
      if(!neighbors)continue;
      const count=Math.min(remaining,neighbors.length,12);
      for(let n=0;n<count;n++)pass(b,neighbors[(offset+n)%neighbors.length],bounds,dt,target);
      remaining-=count;
    }
    const key=cell(x,y,z);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(b);
  }
}
