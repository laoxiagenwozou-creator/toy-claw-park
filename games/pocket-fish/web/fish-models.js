import * as T from 'three';
import {TAU,rng,geom,mesh,mat,ell,gradient,vertexMat,tube,batch,canvasTexture} from './art-utils.js';

const skins=new Map();
const fishColors={
  koi:['#fff3cf','#f04d1c','#2d313a'],goldfish:['#ffc344','#f16425','#f7c892'],
  trout:['#a4b9a5','#ee9c96','#304c56'],bass:['#b2b172','#727848','#374c39'],
  clownfish:['#f38b23','#fff4da','#272e3c'],butterflyfish:['#ffd246','#fff0a2','#383645'],
  lanternfish:['#496280','#80fce1','#28364b'],tuna:['#7699a9','#345479','#baced3'],shark:['#94aaa9','#586e7c','#d5e3e2']
};
function skin(id,variant){
  const key=id+variant;if(skins.has(key))return skins.get(key);
  const colors=fishColors[id]||fishColors.koi,rand=rng(3261+variant*25);
  const tex=canvasTexture(512,256,(c,w,h)=>{
    c.fillStyle=colors[0];c.fillRect(0,0,w,h);
    if(id==='koi'||id==='goldfish'){
      const patches=id==='koi'?[[.21,.51,.13,.2],[.46,.49,.15,.16],[.75,.5,.1,.16],[.89,.54,.07,.1]]:[[.25,.5,.26,.27],[.58,.48,.29,.23],[.78,.51,.15,.22]];
      for(let i=0;i<patches.length;i++){
        const [x,v,rx,ry]=patches[i];c.fillStyle=colors[1];c.beginPath();
        const pts=[];
        for(let n=0;n<22;n++){
          const a=n*TAU/22,k=.8+rand()*.38;
          pts.push([(x+Math.cos(a)*rx*k)*w,(v+Math.sin(a)*ry*k)*h]);
        }
        c.moveTo((pts[21][0]+pts[0][0])/2,(pts[21][1]+pts[0][1])/2);
        for(let n=0;n<22;n++){const p=pts[n],q=pts[(n+1)%22];c.quadraticCurveTo(...p,(p[0]+q[0])/2,(p[1]+q[1])/2);}
        c.closePath();c.fill();
      }
      if(id==='koi'&&variant%3===1){
        c.fillStyle=colors[2];for(let n=0;n<5;n++){c.beginPath();c.ellipse((.15+rand()*.59)*w,(.4+rand()*.2)*h,10+rand()*13,4+rand()*6,rand()*2,0,TAU);c.fill();}
      }
    }else if(id==='clownfish'||id==='butterflyfish'){
      for(const x of (id==='clownfish'?[.18,.54,.78]:[.25,.36,.47,.58,.82])){
        for(const [d,col] of [[.054,colors[2]],[id==='clownfish'?.038:.012,colors[1]]]){
          c.fillStyle=col;c.beginPath();for(let n=0;n<=30;n++){
            const v=n/30,u=x+Math.cos(v*TAU)*.035;c.lineTo((u-d)*w,v*h);
          }for(let n=30;n>=0;n--){const v=n/30,u=x+Math.cos(v*TAU)*.035;c.lineTo((u+d)*w,v*h);}c.fill();
        }
      }
    }else{
      for(const v of [.24,.76]){const gr=c.createLinearGradient(0,(v-.12)*h,0,(v+.12)*h);gr.addColorStop(0,'transparent');gr.addColorStop(.5,colors[1]);gr.addColorStop(1,'transparent');c.fillStyle=gr;c.fillRect(0,(v-.12)*h,w,.24*h);}
      if(id==='trout'||id==='bass'){c.fillStyle=colors[2];for(let i=0;i<220;i++){c.beginPath();c.ellipse(rand()*w,h*(.26+rand()*.48),1+rand()*2,1+rand()*1.3,0,0,TAU);c.fill();}}
    }
    // Narrow pearly crescents follow the fish's flanks, ending before the gill plates.
    c.lineWidth=.8;
    for(let j=0;j<29;j++)for(let k=0;k<29;k++){
      c.strokeStyle=k%3===0?'rgba(255,255,231,.3)':'rgba(80,65,43,.16)';
      c.beginPath();c.ellipse(30+j*12+(k%2)*6,15+k*8,7,5,0,.58*Math.PI,1.42*Math.PI);c.stroke();
    }
  });
  const m=new T.MeshStandardMaterial({map:tex,roughness:.43,metalness:.045,side:T.DoubleSide});skins.set(key,m);return m;
}
function body(id,variant,width,height) {
  // Rings run from caudal peduncle to snout. UV midpoint follows the dorsal ridge.
  const profile=[[0,.12],[.13,.27],[.32,.65],[.53,.95],[.70,1],[.85,.74],[.95,.43],[1,.13]];
  const pos=[],idx=[],uv=[],sides=32,rows=34;
  for(let i=0;i<=rows;i++){
    const u=i/rows;let p=1;while(p<profile.length-1&&u>profile[p][0])p++;
    const [ua,ra]=profile[p-1],[ub,rb]=profile[p],f=(u-ua)/(ub-ua),r=ra+(rb-ra)*f;
    for(let j=0;j<=sides;j++){
      const v=j/sides,angle=(v-.5)*TAU;
      const spine=.094*Math.sin(u*Math.PI*1.65)*(1-u);
      pos.push(-.92+1.9*u,spine+Math.sin(angle)*r*width,Math.cos(angle)*r*height-.04*(1-u));uv.push(u,v);
      if(j&&i){const a=i*(sides+1)+j;idx.push(a-sides-2,a-1,a,a-sides-2,a,a-sides-1);}
    }
  }
  return new T.Mesh(geom(pos,idx,null,uv),skin(id,variant));
}
function fin(group,origin,ends,palette){
  const pos=[],cols=[],idx=[],n=26,m=8;
  const path=new T.CatmullRomCurve3(ends.map(p=>new T.Vector3(...p)),false,'centripetal');
  for(let j=0;j<=n;j++){
    const u=j/n,dest=path.getPoint(u).toArray();
    for(let i=0;i<=m;i++){
      const t=i/m;
      pos.push(...origin.map((v,a)=>v+(dest[a]-v)*t+(a===2?Math.sin(t*Math.PI)*(.035+.004*Math.cos(u*Math.PI*14)):0)));
      const col=gradient(palette,Math.min(1,t*.86+.045*(.5+.5*Math.sin(u*Math.PI*14))));cols.push(col.r,col.g,col.b);
      if(i&&j){const a=j*(m+1)+i;idx.push(a-m-2,a-m-1,a,a-m-2,a,a-1);}
    }
  }mesh(group,geom(pos,idx,cols),vertexMat);
}
function reptile(id) {
  const g=new T.Group(),sea=id==='sea_turtle', shell=sea?'#408778':'#61754b',edge=mat('#959b63');
  ell(g,0,0,.04,.70,.51,.24,edge);
  ell(g,0,0,.10,.65,.47,.27,mat(shell));
  const scute=mat(sea?'#337b70':'#536744');
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    if(Math.abs(i*j)===1)continue;
    const o=mesh(g,new T.CylinderGeometry(.18,.20,.038,6),scute,i*.32,j*.26,.35-.055*(i*i+j*j));o.rotation.x=Math.PI/2;
  }
  ell(g,.79,0,.10,.28,.19,.16,mat('#8ea976'));
  for(const sign of [-1,1]){
    ell(g,.89,sign*.118,.203,.032,.03,.025,mat('#162f32'));
    for(const x of [-.43,.35]){
      const o=ell(g,x,sign*.49,.005,sea?.41:.22,sea?.13:.12,.065,mat('#799c73'));o.rotation.z=sign*(x>0?.92:-.9);
    }
  }batch(g);return g;
}
function ray(){
  const g=new T.Group(),c=['#253f5a','#4d7885','#c0dfd4'];
  for(const s of [-1,1])fin(g,[-.65,0,0],[[.76,s*.15,0],[.35,s*.69,.04],[-.18,s*1.25,.16],[-.55,s*.57,.03],[-.8,s*.1,0]],c);
  ell(g,.17,0,.05,.64,.25,.12,mat(c[1]));mesh(g,tube([[0,0,0],[-.8,0,0],[-1.45,.08,-.05],[-1.8,-.03,0]],.028),mat(c[0]));
  for(const s of [-1,1]){ell(g,.58,.19*s,.12,.06,.055,.04,mat('#101f29'));ell(g,.77,.17*s,.05,.24,.09,.055,mat(c[1]));}
  batch(g);return g;
}
function crab(){
  const g=new T.Group(),m=mat('#bc7055');
  ell(g,0,0,.05,.44,.33,.18,mat('#a85f47'));
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)mesh(g,tube([[.18-i*.11,s*.23,0],[.32-i*.18,s*.46,.05],[.27-i*.2,s*.64,-.09]],.027),m);
    ell(g,.36,s*.35,.13,.21,.14,.1,m);ell(g,.52,s*.41,.16,.12,.045,.05,m);ell(g,.53,s*.31,.16,.11,.043,.05,m);
    ell(g,.31,s*.15,.21,.04,.035,.04,mat('#292426'));
  }batch(g);return g;
}
function jelly(){
  const g=new T.Group(),bell=new T.Group();g.add(bell);bell.rotation.y=.67;
  const pos=[],cols=[],ix=[],segments=42,rows=16;
  for(let i=0;i<=rows;i++)for(let j=0;j<=segments;j++){
    const u=i/rows,v=j/segments,a=v*TAU,rad=Math.sin(u*1.83)*.47*(1+.023*u*u*Math.sin(a*14));
    pos.push(rad*Math.cos(a),rad*Math.sin(a),.29*Math.cos(u*1.83)+.016*u*u*Math.cos(14*a));
    const c=gradient(['#c6aaff','#827ee9','#85b7ef','#d1baff'],u*.88+.10*(.5+.5*Math.cos(8*a))*u);cols.push(c.r,c.g,c.b);
    if(i&&j){const k=i*(segments+1)+j;ix.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1);}
  }
  const membrane=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.52,depthWrite:false});
  mesh(bell,geom(pos,ix,cols),membrane);
  const inner=new T.MeshBasicMaterial({color:'#d9bcff',transparent:true,opacity:.73,depthWrite:false});
  for(let i=0;i<4;i++){
    const a=i*TAU/4+.14,path=[];
    for(let j=0;j<=16;j++){const b=j*TAU/16;path.push([Math.cos(a)*.11+Math.cos(b)*.084,Math.sin(a)*.11+Math.sin(b)*.067,.19]);}
    mesh(bell,tube(path,.012,16,5),inner);
  }
  for(let i=0;i<19;i++){
    const a=i*TAU/19,y=Math.cos(a)*.37,z=Math.sin(a)*.14;
    const arm=i%4===0;
    const m=new T.MeshBasicMaterial({color:arm?'#c7adfa':'#8ca5d7',transparent:true,opacity:arm?.67:.44,depthWrite:false});
    mesh(g,tube([[-.12,y,z],[-.40,y*.96+.048,-.08+z],[-.57,y*1.09+.07,-.20+z],[-.78,y*.92-.04,-.17+z],[-.99-.16*Math.sin(a),y*.89,-.08+z]],arm?.021:.008,16,5),m);
  }batch(g);return g;
}
export function makeFish(id, variant=0){
  const g=new T.Group();let tail=null;
  if(id==='turtle'||id==='sea_turtle')g.add(reptile(id));
  else if(id==='manta')g.add(ray());
  else if(id==='crab')g.add(crab());
  else if(id==='jellyfish')g.add(jelly());
  else{
    const col=fishColors[id]||fishColors.koi,w=id==='shark'?.31:id==='goldfish'?.41:id==='koi'?.33:id==='butterflyfish'?.25:.29,h=id==='butterflyfish'?.50:id==='goldfish'?.405:.285,main=new T.Group();g.add(main);
    main.add(body(id,variant,w,h));
    const pale=id==='koi'?'#d3c4a6':col[0],hue=id==='koi'?'#d4aa7d':col[1];
    const fcol=id==='goldfish'?['#dc5719','#f3953d','#ffd398']:id==='koi'?[hue,'#d2c8aa','#efe8cd']:[hue,pale,col[1]];
    for(const sign of [-1,1]){
      const sy=v=>sign*v;
      fin(main,[.29,sy(.16),0],[[.43,sy(.26),0],[.20,sy(.56),.01],[-.03,sy(.69),-.01],[-.24,sy(.61),-.04],[-.13,sy(.31),-.07]],fcol);
      fin(main,[-.40,sy(.1),-.03],[[-.27,sy(.18),-.02],[-.51,sy(.36),-.03],[-.66,sy(.33),-.04],[-.60,sy(.14),-.04]],fcol);
      const iris=id==='koi'?'#b78440':'#b1996b';
      ell(main,.704,sy(w*.58),.157,.061,.051,.039,mat(iris));
      ell(main,.716,sy(w*.62),.178,.043,.037,.029,mat('#18272c'));
      ell(main,.731,sy(w*.613),.201,.013,.011,.008,mat('#fff8df'));
      const gill=mesh(main,tube([[.52,sy(w*.50),.20],[.48,sy(w*.82),.13],[.50,sy(w*.94),.05]],.009,6),mat(hue));gill.name='operculum';
      if(id==='lanternfish'){const glow=mat('#9bffdd');glow.emissive.set('#53fbbc');glow.emissiveIntensity=1.3;for(let i=0;i<9;i++){const u=.2+i*.075;ell(main,-.92+1.9*u,sy(w*(.62+.20*Math.sin(u*Math.PI))),.111,.025,.019,.017,glow);}}
      if(id==='koi')mesh(main,tube([[.91,sy(.072),-.005],[1.02,sy(.123),-.018],[1.01,sy(.177),-.037]],.009,6),mat('#d6ab79'));
    }
    fin(main,[.06,0,.16],[[.40,0,.20],[.10,.026,id==='shark'?.55:.34],[-.34,.041,.27],[-.56,.023,.15]],[pale,hue,pale]);
    ell(main,.946,0,-.014,.050,.073,.035,mat(id==='koi'?'#dcad86':col[0]));
    tail=new T.Group();tail.position.x=-.89;g.add(tail);
    // The slightly splayed tail makes both lobes visible from the overhead window.
    for(const sign of [-1,1]){
      const trailing=id==='goldfish'?-.96:id==='shark'?-.60:-.63;
      const burst=id==='goldfish'?1.55:1;
      fin(tail,[.02,0,-.02],[[-.08,sign*.07,sign*.035],[trailing*.53,sign*.23*burst,sign*.12],[trailing,sign*.31*burst,sign*.22],[trailing*.87,sign*.16,sign*.13],[trailing*.54,0,0]],fcol);
    }batch(main);batch(tail);
  }
  const baseline=id==='shark'?1.31:id==='tuna'?1.08:id==='manta'?1.18:id==='koi'?1.10:id==='goldfish'?.64:id==='clownfish'?.64:1;
  const phase={value:0};
  // The water column absorbs warm wavelengths first. Apply it after lighting in
  // linear color space to scales, fins and eyes alike, at their actual world depth.
  const waterColor={value:new T.Color('#3f8e80')};
  g.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material.clone(), flex=tail && obj.parent===g.children[0];
    m.customProgramCacheKey=()=>flex?'swimmer-flex-depth-v2':'swimmer-depth-v2';
    m.onBeforeCompile=shader=>{
      shader.uniforms.uStroke=phase;
      shader.uniforms.uWaterColor=waterColor;
      shader.vertexShader='uniform float uStroke; varying vec3 vWaterWorld;\n'+shader.vertexShader;
      if(flex)shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          float aft=clamp((0.58-position.x)/1.47,0.,1.);
          transformed.y+=sin(uStroke-aft)*aft*aft*.17;`);
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
          vWaterWorld=(modelMatrix*vec4(transformed,1.)).xyz;`);
      shader.fragmentShader='uniform vec3 uWaterColor; uniform float uStroke; varying vec3 vWaterWorld;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float depth=max(0.,-vWaterWorld.z);
          vec3 transmission=exp(-depth*vec3(.195,.115,.080));
          float glimmer=pow(max(0.,cos(vWaterWorld.x*4.+vWaterWorld.y*3.+sin(vWaterWorld.y*5.+uStroke*.13))),10.);
          outgoingLight=outgoingLight*transmission*(1.+glimmer*.16*exp(-depth*.64))
            + uWaterColor*(vec3(1.)-transmission)*.66;
          #include <opaque_fragment>`);
    };
    m.userData.swimmerOwned=true;obj.material=m;
  });
  g.userData.waterColor=waterColor.value;
  g.userData.swim=(t,speed)=>{
    phase.value=t*speed;
    if(tail){tail.position.y=.17*Math.sin(phase.value-1);tail.rotation.z=-.38*Math.sin(phase.value-1.38);}
  };
  g.userData.baseline=baseline;
  return g;
}
