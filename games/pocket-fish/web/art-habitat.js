import * as T from 'three';
import {BED_Z, REFUGE} from './water-space.js';
import {bedAt,EYE_Y,EYE_Z} from './basin.js';
import {TAU,rng,geom,mesh,mat,ell,gradient,vertexMat,tube,batch,canvasTexture} from './art-utils.js';

const leafMats=[];
function leafMat(variant) {
  if(leafMats[variant])return leafMats[variant];
  const rand=rng(940+variant*33),tones=[['#8da44c','#5e974c','#5a9257','#2e6d49'],['#acb75b','#78a35a','#67a05c','#38764a'],['#b9ba63','#8daa57','#699850','#598550'],['#97a754','#6a9751','#58915b','#447d52']][variant%4];
  const tex=canvasTexture(384,384,(c,w)=>{
    const cx=w/2,cy=w/2,g=c.createRadialGradient(cx,cy,0,cx,cy,cx);
    [0,.25,.72,1].forEach((v,i)=>g.addColorStop(v,tones[i]));c.fillStyle=g;c.fillRect(0,0,w,w);
    for(let i=0;i<78;i++){
      const a=i*TAU/78,span=.035+rand()*.09;c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,cx*1.05,a,a+span);c.closePath();
      c.fillStyle=i%2?'rgba(217,229,131,.055)':'rgba(29,75,42,.05)';c.fill();
    }
    for(let i=0;i<24;i++){
      const a=i*TAU/24+rand()*.07,bend=(rand()-.5)*.15;
      const pt=(d,n=0)=>[cx+Math.cos(a+bend*d+n)*cx*d,cy+Math.sin(a+bend*d+n)*cx*d];
      c.beginPath();c.moveTo(...pt(.025));c.quadraticCurveTo(...pt(.61),...pt(.97));c.strokeStyle='rgba(213,219,136,.58)';c.lineWidth=1.6;c.stroke();
      for(let j=1;j<7;j++)for(let s of [-1,1]){
        const d=j/8;c.beginPath();c.moveTo(...pt(d));c.quadraticCurveTo(...pt(d+.08,s*.042),...pt(Math.min(.98,d+.14),s*.11));c.strokeStyle='rgba(210,220,141,.32)';c.lineWidth=.82;c.stroke();
      }
    }
    for(let i=0;i<1600;i++){c.fillStyle=rand()>.5?'rgba(215,220,135,.2)':'rgba(33,67,44,.16)';c.fillRect(rand()*w,rand()*w,rand()*2+1,1);}
  });
  return leafMats[variant]=new T.MeshStandardMaterial({map:tex,roughness:.74,side:T.DoubleSide});
}
function pad(g,x,y,r,rot,variant){
  const pos=[],uv=[],idx=[],n=72,m=7;
  for(let j=0;j<=n;j++){
    const a=.17+(TAU-.34)*j/n,rr=1+.033*Math.sin(a*7+variant)+.02*Math.sin(a*13);
    for(let i=0;i<=m;i++){
      const s=i/m,xx=Math.cos(a)*rr*s,yy=Math.sin(a)*rr*s*.94;
      pos.push(xx*r,yy*r,r*(.022*Math.sin(a*14)*s+.067*s*s+.028*Math.sin(a*4)*s*s*s-.048));
      uv.push(.5+xx*.47,.5+yy*.47);
      if(i&&j){const k=j*(m+1)+i;idx.push(k-m-2,k-m-1,k,k-m-2,k,k-1);}
    }
  }
  const leaf=mesh(g,geom(pos,idx,null,uv),leafMat(variant),x,y,.008);leaf.rotation.z=rot;
  ell(g,x,y,.024,.035*r,.035*r,.016,mat('#cad67f'));
}
function lotus(g,x,y,r,rot,closed=false){
  const base=new T.Group();g.add(base);base.position.set(x,y,.08);base.rotation.z=rot;
  const stages=closed?2:3;
  for(let tier=0;tier<stages;tier++){
    const count=closed?5:9-tier,length=(1.02-tier*.17)*r,wide=(.29-tier*.04)*r;
    for(let k=0;k<count;k++){
      const angle=TAU*k/count+tier*.31, pos=[],col=[],idx=[],rows=10,across=6;
      for(let j=0;j<=rows;j++){
        const v=j/rows,breadth=Math.pow(Math.sin(Math.PI*Math.pow(v,1.18)),.9)*wide;
        for(let i=0;i<=across;i++){
          const u=i/across*2-1,dist=.06*r+length*v*(closed?.43:1);
          pos.push(Math.cos(angle)*dist-Math.sin(angle)*breadth*u,Math.sin(angle)*dist+Math.cos(angle)*breadth*u,
            r*(tier*.09+.17*(1-Math.cos(v*Math.PI))+.16*Math.sin(v*Math.PI)-.13*u*u*Math.sin(v*Math.PI)+v*tier*.16+(closed?v*.7:0)));
          const c=gradient(['#f0a99a','#ffe6d2','#fff3e5','#f7b3bb','#dc84a3'],v*.89+Math.abs(u)*.09);
          col.push(c.r,c.g,c.b);
          if(i&&j){const a=j*(across+1)+i;idx.push(a-across-2,a-across-1,a,a-across-2,a,a-1);}
        }
      }mesh(base,geom(pos,idx,col),vertexMat);
    }
  }
  if(!closed){
    ell(base,0,0,.39*r,.12*r,.12*r,.069*r,mat('#e9b44a'));
    for(let i=0;i<24;i++){
      const a=TAU*i/24;ell(base,Math.cos(a)*.145*r,Math.sin(a)*.145*r,(.39+.025*Math.cos(i))*r,.028*r,.025*r,.041*r,mat('#ffdd75'));
    }
  }
}
const stoneGeo=new T.IcosahedronGeometry(1,1);
function rock(g,x,y,z,r,hue,rnd){
  const geo=stoneGeo.clone(),p=geo.attributes.position,col=[],phase=rnd()*9;
  for(let i=0;i<p.count;i++){
    const xx=p.getX(i),yy=p.getY(i),zz=p.getZ(i),k=.96+.10*Math.sin(8*xx+phase)*Math.cos(5*yy-zz*2);
    p.setXYZ(i,xx*k,yy*k,zz*k);const c=new T.Color(hue);c.multiplyScalar(.85+.11*zz+.095*Math.cos(phase+xx*5));col.push(c.r,c.g,c.b);
  }geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
  const o=mesh(g,geo,vertexMat,x,y,z);o.rotation.z=rnd()*TAU;o.scale.set(r,r*(.53+rnd()*.36),r*(.32+rnd()*.26));return o;
}
function weed(g,x,y,z,height,rnd,palette,flower=false){
  const blades=6+Math.floor(rnd()*7);
  for(let k=0;k<blades;k++){
    const a=rnd()*TAU,len=height*(.45+rnd()*.65),lean=len*(.31+rnd()*.56),breadth=len*(.05+rnd()*.055);
    const pos=[],cols=[],idx=[];
    for(let j=0;j<=9;j++){
      const t=j/9,turn=a+Math.sin(t*2)*.26+.25*t*t,spread=.1+t*lean,edge=Math.pow(Math.sin(t*Math.PI),.7)*breadth;
      for(let i=0;i<=2;i++){
        const u=i-1;pos.push(x+Math.cos(turn)*spread-Math.sin(turn)*u*edge,y+Math.sin(turn)*spread+Math.cos(turn)*u*edge+.16*t*t,z+len*(t-.35*t*t)-Math.abs(u)*edge*.32);
        const c=gradient(palette,.05+t*.76+(1-Math.abs(u))*.17);cols.push(c.r,c.g,c.b);
        if(i&&j){const n=j*3+i;idx.push(n-4,n-3,n,n-4,n,n-1);}
      }
    }mesh(g,geom(pos,idx,cols),vertexMat);
    if(flower&&k%3===0)ell(g,x+Math.cos(a+.4)*lean,y+Math.sin(a+.4)*lean,z+len*.67,.04,.05,.04,mat('#dda8a3'));
  }
}
function coral(g,x,y,z,h,rnd,palette){
  // Each fork grows from its parent's tip. Fork planes fan across the current.
  function branch(px,py,pz,len,ang,lvl){
    const v=.66,ex=px+Math.cos(ang)*len*v,ey=py+Math.sin(ang)*len*v,ez=pz+len*(.53+rnd()*.3);
    const rad=h*(.026+.021*lvl);
    mesh(g,tube([[px,py,pz],[(ex+px)*.5,(ey+py)*.5,(ez+pz)*.5+.02],[ex,ey,ez]],rad,4,6),mat(palette[2-lvl]));
    ell(g,ex,ey,ez,rad,rad,rad,mat(palette[2-lvl]));
    if(lvl){for(const dir of [-1,1])branch(ex,ey,ez,len*(.59+rnd()*.18),ang+dir*(.42+rnd()*.83),lvl-1);}
  }
  for(let i=0;i<6;i++)branch(x,y,z,h*(.49+rnd()*.25),i*TAU/6,2);
}
// Radial illumination remains attached to the seabed or pier fixture as the eye moves.
const lightMaps=new Map();
function glow(g,x,y,z,r,color,alpha=.48) {
  const key=color+alpha;
  if(!lightMaps.has(key)){
    const map=canvasTexture(96,96,(c,w)=>{const d=w/2,gr=c.createRadialGradient(d,d,0,d,d,d);gr.addColorStop(0,'white');gr.addColorStop(.2,'rgba(255,255,255,.52)');gr.addColorStop(.67,'rgba(255,255,255,.09)');gr.addColorStop(1,'transparent');c.fillStyle=gr;c.fillRect(0,0,w,w);});
    lightMaps.set(key,new T.MeshBasicMaterial({map,color,blending:T.AdditiveBlending,transparent:true,opacity:alpha,depthWrite:false}));
  }
  mesh(g,new T.PlaneGeometry(r*2,r*2),lightMaps.get(key),x,y,z);
}
function frond(g,x,y,z,angle,len,palette){
  const leaves=new T.Group();g.add(leaves);leaves.position.set(x,y,z);leaves.rotation.z=angle;
  const points=[];
  for(let i=0;i<=9;i++){const u=i/9;points.push([len*u,len*.09*Math.sin(u*3),len*.18*Math.sin(u*Math.PI)]);}
  mesh(leaves,tube(points,.014,9),mat(palette[0]));
  for(let i=1;i<16;i++){
    const u=i/16,breadth=Math.sin(Math.PI*u)**.72*len*.235,by=len*.09*Math.sin(3*u),bz=len*.18*Math.sin(u*Math.PI);
    for(const sign of [-1,1]){
      const pos=[],col=[],idx=[];
      for(let row=0;row<=7;row++){
        const v=row/7,cx=len*u+breadth*v*(.77+.27*v),cy=by+breadth*v*sign;
        for(let s=0;s<3;s++){
          const edge=(s-1)*Math.sin(v*Math.PI)*len*.029;
          pos.push(cx+edge,cy-.5*edge*sign,bz+len*.047*Math.sin(v*Math.PI)-Math.abs(edge)*.32);
          const color=gradient(palette,.12+v*.60+(s===1?.22:0));col.push(color.r,color.g,color.b);
          if(row&&s){const k=row*3+s;idx.push(k-4,k-3,k,k-4,k,k-1);}
        }
      }mesh(leaves,geom(pos,idx,col),vertexMat);
    }
  }
}
function seaFan(g,x,y,z,r,a,color){
  const fan=new T.Group();fan.position.set(x,y,z);fan.rotation.z=a;g.add(fan);
  // A flattened branching gorgonian spreads perpendicular to the local current.
  function grow(px,py,pz,ang,len,level){
    const ex=px+Math.cos(ang)*len,ey=py+Math.sin(ang)*len,ez=pz+len*.26;
    const mid=[(px+ex)*.50,(py+ey)*.50,(pz+ez)*.5+.012];
    mesh(fan,tube([[px,py,pz],mid,[ex,ey,ez]],r*(.008+.0068*level),4,5),mat(color));
    if(level){grow(ex,ey,ez,ang-.32,len*.71,level-1);grow(ex,ey,ez,ang+.39,len*.69,level-1);}
  }
  for(let i=-2;i<=2;i++)grow(0,0,0,Math.PI/2+i*.35,r*.40,4);
}
function seaStar(g,x,y,z,r,angle){
  const pos=[0,0,.12*r],cols=[],idx=[],base=new T.Color('#ed976c');cols.push(base.r,base.g,base.b);
  for(let i=0;i<10;i++){
    const a=i*TAU/10,rr=i%2?.30*r:r;pos.push(Math.cos(a)*rr,Math.sin(a)*rr,.025*r);
    const c=new T.Color(i%2?'#cf7757':'#fdb785');cols.push(c.r,c.g,c.b);idx.push(0,1+i,1+(i+1)%10);
  }const star=mesh(g,geom(pos,idx,cols),vertexMat,x,y,z);star.rotation.z=angle;
  for(let i=0;i<5;i++){const a=i*TAU/5+angle;for(let n=1;n<=4;n++){const d=r*n*.17;ell(g,x+Math.cos(a)*d,y+Math.sin(a)*d,z+.115*r-.066*d,.025*r,.022*r,.021*r,mat('#ffe2a8'));}}
}
function lantern(g,shadows,x,y){
  const flame=new T.MeshBasicMaterial({color:'#ffe4a0'}),bronze=mat('#7b6654');
  mesh(g,new T.CylinderGeometry(.20,.24,.14,8).rotateX(Math.PI*.5),bronze,x,y,.10);
  ell(g,x,y,.26,.18,.18,.23,flame);
  for(let i=0;i<4;i++){const a=i*TAU/4;mesh(g,tube([[x+.14*Math.cos(a),y+.14*Math.sin(a),.13],[x+.19*Math.cos(a),y+.19*Math.sin(a),.29],[x+.13*Math.cos(a),y+.13*Math.sin(a),.43]],.018,5),bronze);}
  ell(g,x,y,.45,.14,.14,.049,bronze);glow(shadows,x,y,.42,.55,'#ffbb5a',.65);glow(shadows,x-.07,y-.15,-.40,1.2,'#ed9f42',.30);
}
// Store stationary occluder footprints in world XY. The bed shader samples
// them on its own surface, including steep slopes and irregular banks.
function shadow(g,x,y,z,sx,sy) {
  (g.userData.footprints??=[]).push({x,y,sx,sy});
}
const deckMaterials=[];
function deckMat(id){
  if(deckMaterials[id])return deckMaterials[id];const rand=rng(938);
  const map=canvasTexture(768,128,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    const colors=id===3?['#766354','#644f46','#54433c']:['#ae8b5f','#99744f','#845f40'];
    [0,.40,1].forEach((n,i)=>g.addColorStop(n,colors[i]));c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<360;i++){
      const y=rand()*h,x=rand()*w,len=15+rand()*320;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+len*.34,y-1-rand()*6,x+len*.68,y+rand()*7,x+len,y+2);
      c.strokeStyle=i%3===0?'rgba(238,201,144,.34)':'rgba(67,43,30,.27)';c.lineWidth=.3+rand()*1.6;c.stroke();
    }
  });map.wrapS=T.RepeatWrapping;map.repeat.x=3;
  return deckMaterials[id]=new T.MeshStandardMaterial({map,roughness:.82});
}
function deck(g,w,h,id){
  const p=new T.Group();p.position.set(-w*.12,-h*.485,.0);p.rotation.z=-.028;g.add(p);
  for(let j=0;j<2;j++){
    const o=mesh(p,new T.BoxGeometry(w*1.6,.31,.15),deckMat(id),0,-.10-j*.335,0);
    for(let i=-2;i<=2;i++){const x=w*i*.245,y=o.position.y;ell(p,x,y,.085,.043,.043,.012,mat('#b69e6d'));mesh(p,new T.BoxGeometry(.040,.006,.008),mat('#665842'),x,y,.099);}
  }
}
function trunk(g,x,y,z,r,angle,ground=null){
  const log=new T.Group();log.position.set(x,y,z);log.rotation.z=angle;log.scale.setScalar(r);g.add(log);
  function warpZ(u,v){
    if(!ground)return 0;
    return (ground(x+r*(u*Math.cos(angle)-v*Math.sin(angle)),y+r*(u*Math.sin(angle)+v*Math.cos(angle)))-ground(x,y))/r;
  }
  const rand=rng(521),hue=new T.Color();
  function branch(path,base,tip){
    const curve=new T.CatmullRomCurve3(path.map(([u,v,w])=>new T.Vector3(u,v,w+warpZ(u,v))));
    const rows=17,n=14,frames=curve.computeFrenetFrames(rows,false),pos=[],col=[],idx=[];
    for(let j=0;j<=rows;j++){
      const t=j/rows,p=curve.getPointAt(t),radius=tip+(base-tip)*(1-t)**.73;
      for(let i=0;i<=n;i++){
        const a=i*TAU/n,k=.89+.105*Math.cos(5*a+t*1.5)+.065*Math.sin(3*a-t*3);
        const off=frames.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[j],Math.sin(a));
        const point=p.clone().addScaledVector(off,radius*k);
        pos.push(point.x,point.y,point.z);
        hue.set('#635944').lerp(new T.Color('#9b896b'),.17+.31*(.5+.5*Math.sin(a*6+t*1.8)) +.18*Math.max(0,off.z));
        hue.multiplyScalar(.83+.11*Math.sin(a*11-t*2)+.08*rand());col.push(hue.r,hue.g,hue.b);
        if(i&&j){const q=j*(n+1)+i;idx.push(q-n-2,q-1,q,q-n-2,q,q-n-1);}
      }
    }
    const start=curve.getPoint(0);pos.push(start.x,start.y,start.z);col.push(.12,.082,.045);
    const end=curve.getPoint(1);pos.push(end.x,end.y,end.z);col.push(.19,.13,.075);
    const final=pos.length/3-1;
    for(let i=0;i<n;i++){idx.push(final-1,i,i+1,final,rows*(n+1)+i+1,rows*(n+1)+i);}
    mesh(log,geom(pos,idx,col),vertexMat);
  }
  branch([[-.74,-.15,0],[-.35,.02,.14],[.11,.06,.17],[.72,.11,.18],[1.32,.21,.32],[2.08,.37,.47]],.22,.032);
  branch([[.29,.10,.17],[.43,.40,.34],[.27,.73,.48],[.02,.91,.55]],.11,.018);
  branch([[1.04,.17,.24],[1.42,.03,.36],[1.61,-.30,.47],[1.94,-.48,.44]],.078,.012);
  branch([[-.42,-.09,.03],[-.53,-.22,.09],[-.91,-.51,-.02],[-1.07,-.59,-.11]],.11,.018);
}
export function makeHabitat(spot,w,h,tank=false){
  const root=new T.Group(),fixed=new T.Group(),plants=new T.Group(),shadows=new T.Group(),rnd=rng(1253+spot*124),bed=BED_Z,depthScale=1.78;
  root.add(fixed,plants,shadows);
  const floor=(x,y)=>bedAt(x,y,w,h);
  // Lay the outer bank beyond the play volume, with space for deep sight lines.
  const world=(nx,ny,z)=>{
    const sx=nx*w*.5,sy=ny*h*.5;
    const ground=z<=bed+.21;
    if(ground) {
      // Intersect a design-time ray with the actual hillside to plant at its
      // surface, even where the far bank rises several units above the channel.
      let low=bed-1, high=0;
      for(let i=0;i<13;i++){
        const level=(low+high)*.5,t=1-level/EYE_Z;
        if(level>floor(sx*t,EYE_Y+(sy-EYE_Y)*t))high=level;else low=level;
      }
      const level=(low+high)*.5,t=1-level/EYE_Z;
      return [sx*t,EYE_Y+(sy-EYE_Y)*t,level+(z-bed)];
    }
    const t=1-z/EYE_Z;
    return [sx*t,EYE_Y+(sy-EYE_Y)*t,z];
  };
  const colors=[['#7c9072','#98a38a','#617a67','#7e9284'],['#74979b','#9caba2','#8f9481','#658888'],['#8b9d83','#b3aba0','#758c8b','#87a1a0'],['#475064','#3d4a59','#575a6b','#3a5464']][spot];
  // The edges form distinct banks and leave a clear swimming channel between them.
  const banks=[[-.92,.78,.75],[.90,-.45,.89],[-.79,-.89,.64],[.69,.95,.67],[-.38,.86,.65],[.14,.93,.52],[.33,-.95,.40],[.05,-1.03,.51]];
  for(const [nx,ny,s] of banks){
    const [cx,cy]=world(nx,ny,bed);
    for(let k=0;k<16;k++){
      const a=rnd()*TAU,dist=rnd()*2.3*s,r=(.19+rnd()*.81)*s;
      const x=cx+Math.cos(a)*dist,y=cy+Math.sin(a)*dist;rock(fixed,x,y,floor(x,y)+r*.17,r,colors[k%4],rnd);
    }
    shadow(shadows,cx+.32,cy-.39,floor(cx+.32,cy-.39)+.035,2.2*s,1.4*s);
  }
  for(let j=0;j<10;j++){
    const cx=(rnd()-.5)*w*depthScale*1.7,cy=(rnd()-.5)*h*depthScale*1.65;
    const n=spot===1?32:17;
    for(let i=0;i<n;i++){const a=rnd()*TAU,d=rnd()**1.5*1.45,r=.035+rnd()**2*.23;
      const x=cx+Math.cos(a)*d*1.36,y=cy+Math.sin(a)*d*.61;rock(fixed,x,y,floor(x,y)+.038,r,colors[i%4],rnd);}
    shadow(shadows,cx+.05,cy-.09,floor(cx+.05,cy-.09)+.035,1.23,.42);
  }
  for(let i=0;i<(spot===1?270:125);i++){
    const x=(rnd()-.5)*w*depthScale*1.65,y=(rnd()-.5)*h*depthScale*1.65,r=.025+rnd()**2*(spot===1?.46:.23);
    rock(fixed,x,y,floor(x,y)+.026,r,colors[i%4],rnd);
  }
  for(let k=0;k<(spot===2?20:35);k++){
    const nx=(k%2===0?-1:1)*(.52+rnd()*.58),ny=rnd()*2.15-1.075,z=bed+.09;
    const [x,y,base]=world(nx,ny,z);
    if(spot===2&&k%3!==1)coral(fixed,x,y,base,.85+rnd()*1.35,rnd,[['#d66d72','#ea8a77','#f4aa84'],['#9965a4','#bd77a9','#db94bd'],['#419a99','#6ab9a9','#9bd5b7']][k%3]);
    else weed(plants,x,y,base,1.07+rnd()*1.65,rnd,[['#285d49','#40805b','#8fb06d'],['#316b6b','#579377','#a5bc87'],['#418780','#51a89a','#a0cea4'],['#354860','#416575','#67aba2']][spot],spot===0&&k%3===0);
  }
  if(spot===0&&!tank){
    const leaves=[[-.94,.77,1.09,.8],[-.72,.94,.78,2.1],[-.86,.40,.71,1.5],[-.58,.69,.59,-1.4],[-.92,.00,.46,.2],[.88,.72,1.02,-2.6],[.71,.90,.66,-1.9],[1,.34,.79,2.5],[.85,-.47,.62,2.5],[.96,-.74,.82,-2.4],[-.78,-.86,.49,.6],[-.70,-.99,.57,1.0]];
    for(let k=0;k<leaves.length;k++){
      const [nx,ny,r,a]=leaves[k],[x,y]=world(nx,ny,0);
      pad(fixed,x,y,r,a,k%4);shadow(shadows,x+.88,y-1.01,floor(x+.88,y-1.01)+.09,r*1.40,r*1.21);
      const rootZ=floor(x+.28,y-.38);
      mesh(fixed,tube([[x,y,-.03],[x+.14,y+.15,-1.10],[x+.08,y+.27,rootZ*.56],[x+.28,y-.38,rootZ-.15]],.017,18),mat('#548361'));
      weed(plants,x+.28,y-.38,rootZ,.49,rnd,['#416b56','#679777','#89a980']);
    }
    for(const [nx,ny,r,b] of [[-.82,.72,.57,false],[.92,.54,.49,false],[.73,.89,.23,true],[-.92,.15,.25,true],[.89,-.72,.33,false]]){
      const [x,y]=world(nx,ny,0);lotus(fixed,x,y,r,rnd()*TAU,b);
    }
    const [tx,ty,tz]=world(-.73,-.14,bed+.17);
    trunk(fixed,tx,ty,tz,1.30,.83,floor);
    shadow(shadows,tx+.18,ty-.17,tz,1.65,.58);
    const [lx,ly,lz]=world(-.28,.80,bed+.12);
    trunk(fixed,lx,ly,lz+.24,1.30,-.23,floor);
    for(let j=0;j<9;j++){
      const [px,py,pz]=world(-.72+j*.052,.69+.09*Math.sin(j),bed+.06);
      weed(plants,px,py,pz,.94+rnd()*.68,rnd,['#336151','#579271','#8eaa72']);
    }
  }else if(spot===1){
    trunk(fixed,...world(.76,.68,bed+.16),1.65,-2.65,floor);
    for(let i=0;i<13;i++){const nx=-.94+rnd()*.27,ny=.82+rnd()*.32,z=-.32;const [x,y]=world(nx,ny,z);rock(fixed,x,y,z,.23+rnd()*.50,colors[i%4],rnd);}
  }else if(spot===3){
    const chest=new T.Group();fixed.add(chest);chest.position.set(...world(.67,-.66,BED_Z+.09));chest.rotation.z=.27;
    mesh(chest,new T.BoxGeometry(1.1,.73,.41),mat('#77634e'));for(const x of [-.39,.39])mesh(chest,new T.BoxGeometry(.08,.76,.44),mat('#b19d68'),x,0,.007);
    mesh(chest,new T.BoxGeometry(1.12,.72,.11),mat('#917b56'),0,.23,.42).rotation.x=.80;
    for(let i=0;i<8;i++){ell(chest,(rnd()-.5)*.85,(rnd()-.5)*.5,.24,.09,.075,.021,mat('#d8bd71'));}
  }
  if(spot===1&&!tank){
    for(const [nx,ny,angle,len] of [[-.99,.79,-.7,1.92],[-.96,.86,-.19,1.37],[.96,.87,3.4,1.74],[.92,-.78,2.73,1.21]]){
      const [x,y]=world(nx,ny,0);frond(fixed,x,y,-.10,angle,len,['#396946','#78a15b','#b9c868']);
    }
    for(let i=0;i<13;i++){const a=i*.88,nx=.93+rnd()*.09,ny=-.82+i*.074,z=-.78+rnd()*.24;const [x,y]=world(nx,ny,z);rock(fixed,x,y,z,.34+rnd()*.40,colors[i%4],rnd);}
  }
  if(spot===2){
    for(const [nx,ny,r,a,color] of [[-.91,.40,1.55,-.7,'#d88bb8'],[.84,.10,1.45,.84,'#e47d70'],[.65,-.9,1.14,-.33,'#d196b6'],[-.73,-.77,1.2,-.7,'#d3836d']]){
      const [x,y]=world(nx,ny,-1.94);seaFan(fixed,x,y,-1.94,r,a,color);
    }
    for(const [nx,ny,r] of [[-.66,.72,.39],[.72,-.43,.30],[-.55,-.8,.22],[.85,.52,.21]]){
      const [x,y,z]=world(nx,ny,bed+.13);seaStar(fixed,x,y,z,r,rnd()*TAU);
    }
  }
  if(spot===3){
    for(let i=0;i<21;i++){
      const nx=(i%2?-1:1)*(.59+rnd()*.51),ny=(rnd()-.5)*2,z=-2.6+rnd()*.42;
      const [x,y]=world(nx,ny,z),r=.08+rnd()*.13,color=i%3?'#58c8d6':'#a28cdf';
      glow(shadows,x,y,z,r*3.6,color,.54);const core=new T.MeshBasicMaterial({color});ell(fixed,x,y,z+.018,r*.58,r*.31,.032,core);
    }
    const pier=new T.Group();pier.position.set(w*.44,h*.46,0);pier.rotation.z=-.31;fixed.add(pier);
    for(let i=0;i<7;i++)mesh(pier,new T.BoxGeometry(1.58,.29,.12),deckMat(3),0,.85-i*.31,.015);
    const l=new T.Vector3(-.54,-.82,.05).applyAxisAngle(new T.Vector3(0,0,1),-.31).add(pier.position);lantern(fixed,shadows,l.x,l.y);
  }
  if(!tank){
    // The large resident starts below this shelter. It and the shelter remain
    // fixed to the habitat when the eye moves; its tail can betray its hiding place.
    const z=spot===0?0:spot===3?-.55:-1.62;
    const k=(EYE_Z-z)/(EYE_Z-REFUGE.z);
    const x=REFUGE.x*w*.5*k+.09,y=EYE_Y+(-REFUGE.y*h*.5-EYE_Y)*k+.02;
    if(spot===0){
      pad(fixed,x,y,1.0,-1.13,1);
      pad(fixed,x+.77,y-.58,.67,.37,0);
      lotus(fixed,x+.92,y-.45,.35,.82,true);
      for(const [dx,dy] of [[0,0],[.77,-.58]]){
        mesh(fixed,tube([[x+dx,y+dy,-.04],[x+dx+.15,y+dy,-1.8],[x+dx+.25,y+dy-.35,-4.5],[x+dx+.12,y+dy-.9,floor(x,y)]],.022,14),mat('#759259'));
      }
    }else if(spot===3){
      trunk(fixed,x-.74,y-.01,z,.96,.12);
      for(const d of [-.66,-.25,.16,.57]){
        const plank=mesh(fixed,new T.BoxGeometry(.39,1.14,.13),deckMat(3),x+d,y,z);
        plank.rotation.z=.12;plank.rotation.y=.05*d;
      }
      for(const d of [-.76,.72]){
        const bottom=floor(x+d,y+.38),length=z-bottom;
        const pile=mesh(fixed,new T.CylinderGeometry(.10,.13,length,12),mat('#695e4c'),x+d,y+.38,bottom+length*.5);
        pile.rotation.x=Math.PI/2;
      }
    }else{
      // A raised ledge joins a submerged rock pillar; the undercut is a
      // traversable shelter, with smaller stones, sponges or fronds on top.
      const boulder=rock(fixed,x,y,z,1.05,colors[1],rnd);
      boulder.scale.set(1.46,.90,.38);boulder.rotation.z=-.19;
      const bottom=floor(x+1.13,y+.14);
      const pier=rock(fixed,x+1.14,y+.15,(z+bottom)*.5,1.0,colors[2],rnd);
      pier.scale.set(.52,.65,(z-bottom)*.54);
      for(let j=0;j<11;j++){const a=rnd()*TAU,d=rnd();rock(fixed,x+Math.cos(a)*d,y+Math.sin(a)*d*.56,z+.28,.06+rnd()*.12,colors[j%4],rnd);}
      if(spot===2){seaFan(fixed,x+.51,y+.15,z+.26,.77,.24,'#df8479');coral(fixed,x+1.03,y-.09,z+.24,.52,rnd,['#5fafa4','#87c3a9','#c5d8b5']);}
      else weed(plants,x+.63,y+.21,z+.24,.69,rnd,['#497156','#81a46c','#b8c28b']);
    }
    deck(fixed,w,h,spot);
  }
  else{
    const glass=new T.MeshBasicMaterial({color:'#7ec6c7',transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false});
    const seam=mat('#9cbdbb');
    const back=h*.72;
    mesh(fixed,new T.BoxGeometry(w*1.50,.045,-bed),glass,0,back,bed*.5);
    mesh(fixed,new T.BoxGeometry(w*1.50,.046,.045),seam,0,back,bed+.10);
    for(const side of [-1,1]){
      mesh(fixed,new T.BoxGeometry(.025,h*1.75,-bed),glass,side*w*.69,0,bed*.5);
      mesh(fixed,new T.BoxGeometry(.042,.043,-bed),seam,side*w*.69,back,bed*.5);
      mesh(fixed,new T.BoxGeometry(.065,h*1.2,.14),mat('#92b1a7'),side*w*.499,0,.01);}
  }
  batch(fixed);batch(shadows);batch(plants);
  for(const o of shadows.children)o.renderOrder=1;
  return {root,plants,shadows,footprints:shadows.userData.footprints||[],occluders:[fixed,plants]};
}
