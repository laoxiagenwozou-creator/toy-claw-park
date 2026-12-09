import {BED_Z,LURE_Z,REFUGE,modelScale,snoutLength} from './water-space.js';
import {SPECIES} from './species.js';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
const goldAngle=Math.PI*(3-Math.sqrt(5));
// The fish traverse three-dimensional curves. The basis of each swimming route
// belongs to that individual and does not depend on the view matrix or head pose.
function patrolPoint(f,t) {
  const horizontal=Math.sin(t)*f.radius;
  const cross=f.width*(f.figureEight ? Math.sin(2*t) : Math.cos(t));
  const c=Math.cos(f.course),s=Math.sin(f.course);
  const zWave=.75*Math.sin(t*f.riseFrequency+f.divePhase)+.25*Math.sin(2*t-f.divePhase);
  return {
    x:f.homeX+horizontal*c-cross*s,
    y:f.homeY+horizontal*s+cross*c,
    z:clamp(f.homeZ+f.rise*zWave,BED_Z+.33,-.48)
  };
}

export function spawnSwimmer(id,speciesId,anchor,index,random,bounds,refuge=false) {
  const def=SPECIES[speciesId],bottom=speciesId==='crab'||speciesId==='turtle';
  let depth=refuge?2:def.depth;
  if(speciesId==='koi' && index===5 && !refuge)depth=0;
  const homeZ=refuge ? REFUGE.z : bottom ? BED_Z+.58 : LURE_Z[depth]+.44*Math.sin(index*2.7)+.38*(random()-.5);
  const cruise=['tuna','shark','manta'].includes(speciesId), hover=speciesId==='jellyfish';
  const course=index*goldAngle+.78*(random()-.5);
  const t=refuge?0:index*1.61+.6*(random()-.5);
  const fish={
    id,speciesId,depth,refuge,homeX:refuge?REFUGE.x:anchor[0],homeY:refuge?REFUGE.y:anchor[1],homeZ,
    course,t, speed:(bottom ? .19 : hover ? .29 : cruise ? .38 : .47)*(.8+random()*.48)*(index%2===0?1:-1),
    radius:refuge ? .090 : bottom ? .095 : hover ? .11 : cruise ? .32 : .21+random()*.070,
    width:refuge ? .047 : bottom ? .058 : cruise ? .13 : .095+random()*.040,
    rise:refuge ? .52 : bottom ? .13 : hover ? .58 : depth===0 ? .49 : cruise ? 1.25 : 1.02,
    riseFrequency:[1,1.5,1.33,.75][index%4],divePhase:refuge?0:2.18*index+.4,
    figureEight:refuge||bottom||index%3===1,
    scale:refuge ? 1.36 : .84+random()*.36,
    x:0,y:0,z:0,vx:0,vy:0,vz:0,heading:course,pitch:0,bank:0
  };
  const now=patrolPoint(fish,t),next=patrolPoint(fish,t+.025*fish.speed);
  Object.assign(fish,now);
  fish.vx=(next.x-now.x)/.025;fish.vy=(next.y-now.y)/.025;fish.vz=(next.z-now.z)/.025;
  faceDirection(fish,fish.vx,fish.vy,fish.vz,1,bounds,true);
  return fish;
}

// Heading uses normalized map axes for compatibility with aim/stick controls.
// Convert to world units before computing turn, climb or bank on a non-square window.
function faceDirection(f,dx,dy,dz,dt,{width,height},immediate=false) {
  const wx=dx*width*.5,wy=dy*height*.5;
  if(Math.hypot(wx,wy,dz)<.015)return;
  const last=Math.atan2(Math.sin(f.heading)*height,Math.cos(f.heading)*width);
  const delta=wrap(Math.atan2(wy,wx)-last);
  const turn=immediate?delta:delta*(-Math.expm1(-dt*5));
  const angle=last+turn;
  f.heading=Math.atan2(Math.sin(angle)/height,Math.cos(angle)/width);
  const desiredPitch=clamp(Math.atan2(dz,Math.hypot(wx,wy)),-1.13,1.13);
  f.pitch+=(desiredPitch-f.pitch)*(immediate?1:-Math.expm1(-5*dt));
  const targetBank=clamp(-turn/Math.max(dt,.001)*.23,-.56,.56);
  f.bank+=(targetBank-f.bank)*(immediate?1:-Math.expm1(-4*dt));
}
export function separation(a,b,bounds) {
  return Math.hypot((a.x-b.x)*bounds.width*.5,(a.y-b.y)*bounds.height*.5,a.z-b.z);
}

export function steerTo(f,point,dt,speed,bounds) {
  const dx=point.x-f.x,dy=point.y-f.y,dz=point.z-f.z;
  const dist=separation(f,point,bounds);
  const gain=Math.min(4.5,speed/Math.max(.001,dist)),smooth=-Math.expm1(-dt*8);
  f.vx+=(gain*dx-f.vx)*smooth;f.vy+=(gain*dy-f.vy)*smooth;f.vz+=(gain*dz-f.vz)*smooth;
  f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;
  faceDirection(f,f.vx,f.vy,f.vz,dt,bounds);
}
export function patrol(f,dt,bounds) {
  f.t+=dt*f.speed;
  steerTo(f,patrolPoint(f,f.t+.28*f.speed),dt,2.15,bounds);
}
export function feedSwimmer(f,dt,foodAge,bounds) {
  f.t+=dt*f.speed;
  steerTo(f,{x:.065*Math.sin(f.t*3),y:-.12+.065*Math.cos(f.t),z:-.22-.13*foodAge},dt,2.3,bounds);
}

function reach(f,bounds) {
  return snoutLength(f.speciesId)*modelScale(f.speciesId)*f.scale*(bounds.width<7 ? .74 : 1);
}
export function mouthPosition(f,bounds) {
  const yaw=Math.atan2(Math.sin(f.heading)*bounds.height,Math.cos(f.heading)*bounds.width);
  const nose=reach(f,bounds),flat=nose*Math.cos(f.pitch);
  return {x:f.x+2*flat*Math.cos(yaw)/bounds.width,y:f.y+2*flat*Math.sin(yaw)/bounds.height,z:f.z+nose*Math.sin(f.pitch)};
}
export function approachBait(f,lure,dt,speed,bounds) {
  const dx=lure.x-f.x,dy=lure.y-f.y,dz=lure.z-f.z;
  const wx=dx*bounds.width*.5,wy=dy*bounds.height*.5,nose=reach(f,bounds);
  // When a lure descends directly overhead, circle out just far enough for a
  // reachable snout angle. Otherwise the centre could stop below the hook.
  const flat=Math.hypot(wx,wy);
  const yaw=flat>.001?Math.atan2(wy,wx):Math.atan2(Math.sin(f.heading)*bounds.height,Math.cos(f.heading)*bounds.width);
  const pitch=clamp(Math.atan2(dz,flat),-1.0,1.0);
  const dzNose=clamp(Math.sin(pitch)*nose,lure.z+.42,lure.z-(BED_Z+.31));
  const horizontal=Math.sqrt(Math.max(0,nose*nose-dzNose*dzNose));
  const centre={x:lure.x-2*horizontal*Math.cos(yaw)/bounds.width,
    y:lure.y-2*horizontal*Math.sin(yaw)/bounds.height,z:lure.z-dzNose};
  steerTo(f,centre,dt,speed,bounds);
  faceDirection(f,dx,dy,dz,dt,bounds);
  return separation(mouthPosition(f,bounds),lure,bounds);
}
