import {THREE} from '../parts.js';

// Soft golden-amber breathing floor halo for anti-frustration target guidance (missStreak >= 2).
// Mounted at y = 0.025 (cleanly above the contact shadow at y = 0.016 and below toy base FLOOR = 0.035)
// framing the perimeter so The Contact Shadow Rule is preserved with zero z-fighting or clipping.
// Always removes itself and disposes geometry + material when cleared so GPU memory never leaks.

const HALO_Y=.025;

export function createTargetHalo(){
  let root=null,outerRing=null,innerRing=null,outerMat=null,innerMat=null,targetToy=null;
  const reduced=()=>typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function clear(){
    if(root){
      root.parent?.remove(root);
      root.clear();
      root=null;
    }
    if(outerRing){outerRing.geometry.dispose();outerRing=null;}
    if(innerRing){innerRing.geometry.dispose();innerRing=null;}
    if(outerMat){outerMat.dispose();outerMat=null;}
    if(innerMat){innerMat.dispose();innerMat=null;}
    targetToy=null;
  }

  function syncPosition(){
    if(!root||!targetToy?.model)return;
    const m=targetToy.model,s=targetToy.shape||{cx:0,cz:0};
    const a=m.rotation.y,ca=Math.cos(a),sa=Math.sin(a);
    const x=m.position.x+s.cx*ca+s.cz*sa;
    const z=m.position.z-s.cx*sa+s.cz*ca;
    root.position.set(x,HALO_Y,z);
  }

  function attach(toy){
    if(!toy?.model?.parent){clear();return false;}
    if(targetToy===toy&&root&&root.parent===toy.model.parent){
      syncPosition();
      return true;
    }
    clear();
    targetToy=toy;
    const shape=toy.shape||{hx:.6,hz:.6};
    const baseR=Math.max(.62,Math.min(1.28,Math.max(shape.hx,shape.hz)*1.16));

    root=new THREE.Group();
    root.name='edu-target-halo';

    const outerGeo=new THREE.RingGeometry(baseR*.88,baseR*1.16,40);
    outerGeo.rotateX(-Math.PI/2);
    outerMat=new THREE.MeshBasicMaterial({
      color:'#f3b534',transparent:true,opacity:.68,side:THREE.DoubleSide,
      depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,
    });
    outerRing=new THREE.Mesh(outerGeo,outerMat);
    outerRing.renderOrder=3;

    const innerGeo=new THREE.RingGeometry(baseR*.74,baseR*.88,40);
    innerGeo.rotateX(-Math.PI/2);
    innerMat=new THREE.MeshBasicMaterial({
      color:'#fff2b8',transparent:true,opacity:.48,side:THREE.DoubleSide,
      depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,
    });
    innerRing=new THREE.Mesh(innerGeo,innerMat);
    innerRing.position.y=.001;
    innerRing.renderOrder=3;

    root.add(outerRing,innerRing);
    toy.model.parent.add(root);
    syncPosition();
    return true;
  }

  function tick(now){
    if(!root||!targetToy?.model)return false;
    if(!targetToy.model.parent){clear();return true;}
    syncPosition();
    if(reduced()){
      root.scale.setScalar(1);
      outerMat.opacity=.62;
      innerMat.opacity=.44;
      return false;
    }
    const wave=.5+.5*Math.sin(now*.0048);
    const scale=.94+wave*.14;
    root.scale.set(scale,1,scale);
    outerMat.opacity=.36+wave*.44;
    innerMat.opacity=.22+wave*.34;
    return true;
  }

  return {
    attach,
    clear,
    tick,
    isActive:()=>Boolean(root),
    target:()=>targetToy,
  };
}
