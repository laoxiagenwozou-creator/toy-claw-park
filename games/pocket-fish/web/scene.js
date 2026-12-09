import * as T from 'three';
import {windowSize,BED_Z,snoutLength,modelScale} from './water-space.js';
import {bedAt,EYE_Y,EYE_Z} from './basin.js';
import {TAU,rng,mesh,mat,ell,canvasTexture} from './art-utils.js';
import {makeFish} from './fish-models.js';
import {makeHabitat} from './art-habitat.js';
import {waterLayers,palettes} from './art-water.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lentilColors=['#ff7649','#ffe8c5','#f9f3db'];
function makeTackle(scene){
  const root=new T.Group(),rod=new T.Group(),bob=new T.Group(),marker=new T.Group();
  root.add(rod,bob,marker);scene.add(root);
  const sections=22,segments=[],guides=[];
  const v0=new T.Vector3(),v1=new T.Vector3(),up=new T.Vector3(0,1,0);
  for(let i=0;i<sections;i++){
    const f=i/sections,r=.064*(1-f*.87),grip=f<.18;
    const part=mesh(rod,new T.CylinderGeometry(grip?.087:r*.96,grip?.091:r*1.01,1,10),mat(grip?'#b78b54':i%5===2?'#957e54':'#3d4644'));segments.push(part);
    if(i%5===4||i===sections-1)guides.push(mesh(rod,new T.TorusGeometry(.048*(1-f*.6),.009,5,10),mat('#b8b3a3')));
  }
  const reel=mesh(rod,new T.CylinderGeometry(.136,.136,.15,16),mat('#79857d'));reel.rotation.x=Math.PI/2;
  const spool=ell(rod,0,0,0,.083,.083,.034,mat('#c5ac78'));
  const leaderGeo=new T.BufferGeometry(),lineData=new Float32Array(44*3);
  leaderGeo.setAttribute('position',new T.BufferAttribute(lineData,3));
  const line=new T.Line(leaderGeo,new T.LineBasicMaterial({color:'#ecf1ce',transparent:true,opacity:.78,depthWrite:false}));line.frustumCulled=false;root.add(line);
  const stick=mesh(bob,new T.CylinderGeometry(.016,.017,.51,8),mat('#e65033'));stick.rotation.x=.25;
  for(let i=0;i<3;i++){
    const s=ell(bob,0,.075*(i-1),.018,.072*(1-.21*Math.abs(i-1)),.085,.06,mat(lentilColors[i]));
    if(i===0)s.scale.x=.047;
  }
  const lineEnd=ell(root,0,0,0,.042,.075,.041,mat('#d7c272'));
  const leader=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3)),new T.LineBasicMaterial({color:'#c3d6b7',transparent:true,opacity:.54}));leader.frustumCulled=false;root.add(leader);
  for(let i=0;i<4;i++){
    const o=mesh(marker,new T.RingGeometry(.302,.321,20,1,i*Math.PI/2+.23,1.0),new T.MeshBasicMaterial({color:'#eff6d2',transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));o.renderOrder=6;
  }ell(marker,0,0,.005,.022,.022,.006,mat('#ffefd0'));
  const curve=new T.QuadraticBezierCurve3(new T.Vector3(),new T.Vector3(),new T.Vector3());
  function draw(s,w,h,t,mouth){
    root.visible=!['aquarium','caught'].includes(s.phase);if(!root.visible)return;
    const aim=s.phase==='aim'||s.phase==='charging',fight=s.phase==='fight',casting=s.phase==='cast';
    marker.visible=aim;marker.position.set(s.aim.x*w*.5,-s.aim.y*h*.5,.035);marker.scale.setScalar(1+.14*Math.sin(t*2.7)+s.charge*.5);
    // An articulated taper follows a continuous bowed centerline from grip to line guide.
    const bend=fight?s.tension:0,back=s.phase==='charging'?s.charge:0;
    curve.v0.set(w*.311,-h*.59,.24);
    curve.v1.set(w*(.22+s.rodX*.035),-h*(.30+back*.04),.98+back*.44-bend*.27);
    curve.v2.set(w*(.15+s.rodX*.095)+.14*s.twitchAmount,-h*(.11+back*.18+s.rodY*.063+bend*.07),.58+.09*Math.sin(t*1.5)+back*.76-bend*.48+s.twitchAmount*.55);
    let gidx=0;
    for(let i=0;i<segments.length;i++){
      curve.getPoint(i/sections,v0);curve.getPoint((i+1)/sections,v1);
      const part=segments[i];part.position.copy(v0).lerp(v1,.5);part.scale.y=v1.distanceTo(v0)*1.035;part.quaternion.setFromUnitVectors(up,v1.sub(v0).normalize());
      if(i%5===4||i===sections-1){const o=guides[gidx++];o.position.copy(v0);o.position.x-=.034;o.rotation.y=.7;}
    }
    curve.getPoint(.205,reel.position);reel.position.x+=.108;spool.position.copy(reel.position);spool.position.z+=.085;
    let x=s.lure.x*w/2,y=-s.lure.y*h/2,z=.025;
    if(aim){x=curve.v2.x-.14;y=curve.v2.y-.33;z=curve.v2.z-.28;}
    if(casting)z+=Math.sin(s.castProgress*Math.PI)*2.55;
    if(s.phase==='nibble')z-=.14*(.5+.5*Math.sin(t*17));
    if(s.phase==='bite')z-=.34+.13*Math.sin(t*24);
    if(fight&&mouth){x=mouth.x;y=mouth.y;z=mouth.z;}
    bob.visible=!fight;bob.position.set(x,y,z);bob.rotation.z=-.29+.09*Math.sin(t*2.3)+s.twitchAmount*.50;
    const isSet=['wait','nibble','bite'].includes(s.phase);
    lineEnd.visible=leader.visible=isSet;
    if(isSet){
      lineEnd.position.set(x,y,s.lure.z);
      const attr=leader.geometry.attributes.position;attr.setXYZ(0,x,y,z);attr.setXYZ(1,...lineEnd.position.toArray());attr.needsUpdate=true;
    }
    const a=curve.v2;
    for(let i=0;i<44;i++){const f=i/43,arc=Math.sin(Math.PI*f);
      lineData[i*3]=T.MathUtils.lerp(a.x,x,f)+(fight?0:.13)*arc;
      lineData[i*3+1]=T.MathUtils.lerp(a.y,y,f)-(fight?.03:.16)*arc;
      lineData[i*3+2]=T.MathUtils.lerp(a.z,z,f)+(casting?1.25*(1-s.castProgress):fight?-.03:-.21)*arc;
    }
    leaderGeo.attributes.position.needsUpdate=true;
  }
  return draw;
}
function particles(scene,count,texture,color){
  const geom=new T.BufferGeometry(),data=new Float32Array(count*3);
  geom.setAttribute('position',new T.BufferAttribute(data,3));
  const m=new T.PointsMaterial({size:.062,color,map:texture,transparent:true,depthWrite:false,opacity:.65});
  const cloud=new T.Points(geom,m);cloud.frustumCulled=false;cloud.renderOrder=3;scene.add(cloud);return {cloud,data,geom,m};
}
function disposeGeometries(group){group.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material.userData.swimmerOwned)o.material.dispose();}});}
export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=T.SRGBColorSpace;
  const camera=new T.PerspectiveCamera(),scene=new T.Scene(),water=waterLayers(),random=rng(717);
  const light=new T.HemisphereLight('#fff3db','#5d9187',1.35);scene.add(light);
  const sun=new T.DirectionalLight('#fff2d4',2.35);sun.position.set(-3,4,8);scene.add(sun);
  const rim=new T.DirectionalLight('#bdedec',.72);rim.position.set(4,-1,2);scene.add(rim);
  const surface=mesh(scene,new T.PlaneGeometry(1,1),water.surface,0,0,-.058);surface.renderOrder=4;
  const floor=mesh(scene,new T.PlaneGeometry(1,1),water.bed);
  const drawTackle=makeTackle(scene),swimmers=new Map();
  const dot=canvasTexture(32,32,(c,w)=>{const g=c.createRadialGradient(13,12,0,16,16,16);g.addColorStop(0,'white');g.addColorStop(.38,'#e3ffff');g.addColorStop(.64,'rgba(174,235,232,.4)');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,w,w);});
  const motes=particles(scene,90,dot,'#d9ffef'),droplets=particles(scene,28,dot,'#f1fff7'),food=particles(scene,18,dot,'#e9b247');
  const seeds=Array.from({length:92},()=>[random(),random(),random(),random()]);
  let w=16,h=9,place=-1,tankMode=false,layoutDirty=true,t=0,lastPhase='',prevLeap=0,lastTwitch=0,rippleIndex=0,habitat=null,closeup=null,lastCatch=null;
  let splashAt=-100,splashX=0,splashY=0,force=1;
  function resize(){
    const cw=Math.max(1,canvas.clientWidth),ch=Math.max(1,canvas.clientHeight);
    const extent=windowSize(cw,ch);w=extent.width;h=extent.height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7,Math.sqrt(1720000/(cw*ch))));renderer.setSize(cw,ch,false);
    water.uniforms.size.value.set(w,h);surface.scale.set(w*4,h*4,1);
    floor.geometry.dispose();
    floor.geometry=new T.PlaneGeometry(w*4.5,h*4.5,128,104);
    const p=floor.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,bedAt(p.getX(i),p.getY(i),w,h));
    floor.geometry.computeVertexNormals();
    layoutDirty=true;
  }
  resize();const observer=new ResizeObserver(resize);observer.observe(canvas);
  function environment(id,tank){
    if(habitat){scene.remove(habitat.root);disposeGeometries(habitat.root);}
    place=id;tankMode=tank;layoutDirty=false;
    const artId=tank?2:id;habitat=makeHabitat(artId,w,h,tank);scene.add(habitat.root);
    water.set(artId);water.shadows.prepare(habitat.footprints,w,h);scene.background=new T.Color(palettes[artId].deep);
    scene.fog=new T.FogExp2(palettes[artId].fog,artId===3?.038:.022);
    sun.color.set(artId===3?'#aac9ff':artId===1?'#e1fafa':'#fff0ce');sun.intensity=artId===3?1.05:2.12;
    light.intensity=artId===3?.83:1.35;
  }
  function ripple(x,y,k,splash=false){
    water.uniforms.ripples.value[(rippleIndex++)%4].set(x,y,t,k);
    if(splash){splashAt=t;splashX=x;splashY=y;force=k;}
  }
  const coord=new T.Vector3();
  function render(s,head={x:0,y:0,distance:1},dt=1/60){
    t+=Math.min(dt,.13);water.uniforms.time.value=t;
    const tank=s.phase==='aquarium';
    if(s.spot!==place||layoutDirty||tank!==tankMode)environment(s.spot,tank);
    // The physical screen spans [-w/2,w/2] x [-h/2,h/2] at Z=0. A translated
    // eye changes the asymmetric frustum, keeping every point on this plane fixed.
    const d=EYE_Z*clamp(head.distance||1,.72,1.4),ex=(head.x||0)*.99,ey=EYE_Y+(head.y||0)*.98,near=.12,k=near/d;
    camera.position.set(ex,ey,d);camera.projectionMatrix.makePerspective((-w/2-ex)*k,(w/2-ex)*k,(h/2-ey)*k,(-h/2-ey)*k,near,85);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    habitat.plants.position.x=Math.sin(t*.68)*.062;habitat.plants.rotation.y=Math.sin(t*.72)*.006;
    let mouth=null;water.shadows.begin();
    const living=new Set();
    for(let i=0;i<s.fish.length;i++){
      const f=s.fish[i];living.add(f.id);let swimmer=swimmers.get(f.id);
      if(!swimmer){
        const obj=makeFish(f.speciesId,i%4);scene.add(obj);swimmer={obj,f};swimmers.set(f.id,swimmer);
      }
      const {obj}=swimmer,active=s.phase==='fight'&&s.targetId===f.id;
      if(s.phase==='caught'&&s.targetId===f.id){obj.visible=false;continue;}
      const scale=f.scale*modelScale(f.speciesId)*(w<7?.74:1);
      obj.visible=true;obj.scale.setScalar(scale);
      // Pose depends exclusively on the independent swimmer. The eye participates
      // only in projection; do not compensate screen coordinates for animal depth.
      obj.position.set(f.x*w*.5,-f.y*h*.5,f.z);
      const yaw=Math.atan2(-Math.sin(f.heading)*h,Math.cos(f.heading)*w);
      obj.rotation.set(f.bank,-f.pitch,yaw,'ZYX');
      obj.userData.waterColor.set(palettes[tank?2:place].fog);
      if(f.speciesId==='jellyfish'){obj.scale.y*=.91+.14*Math.sin(t*2.1+i);obj.scale.z*=1.1-.12*Math.sin(t*2.1+i);}
      obj.userData.swim(t+i*5,active?8:3.35);
      const pos=obj.position;
      // Project along the sun direction onto the sloping bed. High swimmers have a
      // distant, soft shadow; a bottom resident gets a tight contact shadow.
      const altitude=Math.max(0,pos.z-bedAt(pos.x,pos.y,w,h));
      const sx=pos.x+.38*altitude,sy=pos.y-.50*altitude;
      water.shadows.swimmer(sx,sy,scale*(1.24+altitude*.09),scale*(.43+altitude*.08),yaw,
        Math.max(.19,.82-altitude*.075));
      if(active){mouth=coord.set(snoutLength(f.speciesId),0,0);obj.localToWorld(mouth);}
    }
    water.shadows.finish();
    for(const [id,{obj}] of swimmers)if(!living.has(id)){scene.remove(obj);disposeGeometries(obj);swimmers.delete(id);}
    if(s.phase==='caught'&&s.catch){
      if(lastCatch!==s.catch.id){
        if(closeup){scene.remove(closeup);disposeGeometries(closeup);}
        closeup=makeFish(s.catch.speciesId,2);lastCatch=s.catch.id;scene.add(closeup);
      }
      const jump=Math.sin(Math.min(1,s.phaseTime/1.2)*Math.PI);
      closeup.visible=true;closeup.position.set(0,.14*h,1.25+jump*.65);
      closeup.rotation.set(.49+Math.sin(t*.6)*.15,-.1-.29*jump,-.29+.15*Math.sin(t*.62),'ZXY');
      closeup.scale.setScalar(Math.min(2.15,w*.19));closeup.userData.swim(t,3.6);
    }else if(closeup)closeup.visible=false;
    drawTackle(s,w,h,t,mouth);
    const lx=s.lure.x*w*.5,ly=-s.lure.y*h*.5;
    if((lastPhase==='cast'&&s.phase==='wait')||((s.phase==='bite'||s.phase==='fight')&&lastPhase!==s.phase))ripple(lx,ly,1,true);
    if(lastPhase!==s.phase&&s.phase==='nibble'||s.twitchAmount>lastTwitch+.16)ripple(lx,ly,.5);
    if(s.leap>.08&&prevLeap<=.08||prevLeap>.06&&s.leap<=.06)ripple(lx,ly,.82,true);
    if(tank&&s.feedTime<.12&&lastPhase===s.phase&&t-splashAt>.9)ripple(0,h*.06,.42,true);
    lastTwitch=s.twitchAmount;lastPhase=s.phase;prevLeap=s.leap;
    for(let i=0;i<90;i++){
      const [a,b,c,d]=seeds[i],z=BED_Z+.25+((c+t*.012)%1)*(-BED_Z-.39);
      motes.data[i*3]=((a+t*.003)%1-.5)*w*1.51+.11*Math.sin(t*.38+c*15);
      motes.data[i*3+1]=(b-.5)*h*1.5+.09*Math.cos(t*.44+d*12);motes.data[i*3+2]=z;
    }motes.geom.attributes.position.needsUpdate=true;motes.m.opacity=place===3?.82:.43;
    const age=t-splashAt;droplets.cloud.visible=age<.83;
    if(droplets.cloud.visible){
      for(let i=0;i<28;i++){const [a,b,c]=seeds[i];droplets.data[i*3]=splashX+Math.cos(a*TAU)*age*(.35+b*1.7)*force;droplets.data[i*3+1]=splashY+Math.sin(a*TAU)*age*(.35+b*1.7)*force;droplets.data[i*3+2]=Math.max(-.5,age*(1.3+2.5*c)-4.6*age*age);}
      droplets.geom.attributes.position.needsUpdate=true;
    }
    food.cloud.visible=tank&&s.feedTime<5;
    if(food.cloud.visible){for(let i=0;i<18;i++){const [a,b,c]=seeds[i];food.data[i*3]=Math.cos(a*TAU)*b*.66;food.data[i*3+1]=h*.06+Math.sin(a*TAU)*b*.66;food.data[i*3+2]=-.02-s.feedTime*(.10+.11*c);}food.geom.attributes.position.needsUpdate=true;}
    renderer.render(scene,camera);
  }
  function projectProbe(){const ndc=z=>{const p=new T.Vector3(.72,.54,z).project(camera);return [p.x,p.y];};return {surface:ndc(0),deep:ndc(-3.4)};}
  // A ray from the real off-axis eye to a body point determines whether a solid
  // landmark lies in front of it. Used only by QA, outside the animation loop.
  function fishProbe(){
    const ray=new T.Raycaster(),point=new T.Vector3(),direction=new T.Vector3();
    const origin=camera.position;
    function blocked(target){
      direction.subVectors(target,origin);
      ray.far=direction.length()-.01;ray.set(origin,direction.normalize());
      return ray.intersectObjects(habitat.occluders,true).length!==0;
    }
    return Array.from(swimmers.values(),({obj,f})=>{
      const position=obj.position.toArray(),forward=new T.Vector3(1,0,0).applyQuaternion(obj.quaternion).toArray();
      const points=[[0,0],[.70,0],[-.70,0],[0,.19],[0,-.19]];
      const hidden=points.map(([x,y])=>blocked(obj.localToWorld(point.set(x,y,.07))));
      return {id:f.id,speciesId:f.speciesId,depth:f.depth,position,quaternion:obj.quaternion.toArray(),
        forward,ndc:obj.position.clone().project(camera).toArray(),occluded:hidden[0],
        occlusionFraction:hidden.filter(Boolean).length/hidden.length};
    });
  }
  function dispose(){observer.disconnect();disposeGeometries(scene);renderer.dispose();}
  return {render,resize,dispose,projectProbe,fishProbe};
}
