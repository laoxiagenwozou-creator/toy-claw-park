// The viewing eye rests above the near (negative Y) edge of the dock.
import {BED_Z} from './water-space.js';
export const EYE_Y=-4.6, EYE_Z=9.4;
const smooth=(lo,hi,x)=>{const v=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return v*v*(3-2*v);};

// Raised outer banks descend into a continuous navigable channel. Every stone,
// rooted plant and fish shadow queries the same surface used by the terrain mesh.
export function bedAt(x,y,w,h) {
  const u=2*x/w,v=2*y/h;
  const edge=Math.max(Math.abs(u+.07*Math.sin(.63*y))*.87, (v-.12)*.64);
  const shelf=smooth(.83,1.56,edge);
  return BED_Z + shelf*4.9 + .28*Math.sin(x*.63+y*.37)*Math.cos(.64*y-.09*x)
    + .13*Math.sin(x*1.33+y*.67);
}
