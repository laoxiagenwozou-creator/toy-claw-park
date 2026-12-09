import * as T from 'three';
import {canvasTexture,rng} from './art-utils.js';

const common=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.01+31.)*.28+noise(p*4.08-17.)*.15;}
float caustic(vec2 p,float t){
  // Folds of crossing surface waves concentrate sunlight into fine curved arcs.
  vec2 q=p*2.4;
  q+=vec2(sin(q.y*.77+t*.28)+.53*sin(q.x*.53+q.y*.78-t*.22),
          cos(q.x*.91-t*.21)+.41*cos(q.y*.81-q.x*.54+t*.33))*.86;
  float wave=sin(q.y*.86+sin(q.x*.81+t*.19))*.55+cos(q.x+sin(q.y*.75-t*.22))*.45;
  return exp(-abs(wave+.06)*13.)*smoothstep(.13,.86,.5+.5*sin(q.x*.82+q.y*.55));
}`;
const vert=`varying vec3 world;varying vec3 bedNormal;void main(){bedNormal=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
export const palettes=[
  {deep:'#075b5e',mid:'#469e87',sand:'#bdc591',glint:'#eff2bc',fog:'#3f8e80'},
  {deep:'#246675',mid:'#67a9ac',sand:'#c1d0aa',glint:'#ebffff',fog:'#5399a0'},
  {deep:'#08637e',mid:'#32aeb9',sand:'#c4d6ad',glint:'#efffe2',fog:'#299aa4'},
  {deep:'#0c1934',mid:'#244059',sand:'#46647a',glint:'#8ecfe6',fog:'#1b3452'}
];
function makeSilt(){
  const rand=rng(4225);
  const tex=canvasTexture(512,512,(c,w,h)=>{
    c.fillStyle='#cccccc';c.fillRect(0,0,w,h);
    for(let i=0;i<15000;i++){
      const x=rand()*w,y=rand()*h,r=.27+rand()**4*2.30,opaque=.09+.22*rand(),v=rand()>.58?245:68;
      c.fillStyle='rgba('+v+','+v+','+v+','+opaque+')';c.beginPath();c.ellipse(x,y,r,r*(.42+.45*rand()),rand()*6.28,0,6.29);c.fill();
    }
    for(let i=0;i<150;i++){
      let x=rand()*w,y=rand()*h,angle=rand()*6.28;const n=4+rand()*7;
      c.beginPath();c.moveTo(x,y);
      for(let j=0;j<n;j++){angle+=(rand()-.5)*.87;x+=1.2*Math.cos(angle);y+=1.2*Math.sin(angle);c.lineTo(x,y);}
      c.strokeStyle='rgba(83,93,63,.21)';c.lineWidth=.55+rand()*.85;c.stroke();
    }
  });tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.NoColorSpace;return tex;
}
// A soft optical shadow is painted at the intersection of the sunlight ray
// with the bed, in bed UVs. There is no horizontal decal to clip into a slope.
function bedShadows(){
  const size=384,mask=document.createElement('canvas'),stationary=document.createElement('canvas');
  mask.width=mask.height=stationary.width=stationary.height=size;
  const ctx=mask.getContext('2d'),stat=stationary.getContext('2d');
  const stamp=canvasTexture(96,96,(c,w)=>{
    const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);
    g.addColorStop(0,'rgba(0,0,0,.82)');g.addColorStop(.4,'rgba(0,0,0,.59)');g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(0,0,w,w);
  });
  const texture=new T.CanvasTexture(mask);texture.generateMipmaps=false;
  texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.colorSpace=T.NoColorSpace;
  let px=1,py=1;
  function paint(context,x,y,sx,sy,angle,alpha){
    context.setTransform(px,0,0,-py,size*.5+x*px,size*.5-y*py);
    context.rotate(angle);context.globalAlpha=alpha;
    context.drawImage(stamp.image,-sx,-sy,sx*2,sy*2);
  }
  return {texture,prepare(footprints,w,h){
    px=size/(w*4.5);py=size/(h*4.5);
    stat.setTransform(1,0,0,1,0,0);stat.globalAlpha=1;stat.fillStyle='white';stat.fillRect(0,0,size,size);
    for(const f of footprints)paint(stat,f.x,f.y,f.sx,f.sy,0,.62);
  },begin(){
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.drawImage(stationary,0,0);
  },swimmer(x,y,sx,sy,yaw,alpha){paint(ctx,x,y,sx,sy,yaw,alpha);},
  finish(){texture.needsUpdate=true;}};
}
export function waterLayers(){
  const shadows=bedShadows();
  const uniforms={bedShade:{value:shadows.texture},silt:{value:makeSilt()},time:{value:0},size:{value:new T.Vector2(16,9)},deep:{value:new T.Color()},mid:{value:new T.Color()},sand:{value:new T.Color()},glint:{value:new T.Color()},night:{value:0},ripples:{value:Array.from({length:4},()=>new T.Vector4(0,0,-100,0))}};
  const bed=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:`
  varying vec3 world;varying vec3 bedNormal;uniform sampler2D silt,bedShade;uniform vec2 size;uniform float time,night;uniform vec3 deep,mid,sand,glint;
  ${common}
  void main(){
    vec2 p=world.xy,uv=p/(size*.7);
    float s=fbm(p*.25+vec2(2.4,-6.));
    float banks=clamp(abs(uv.x)*.38-uv.y*.05+.28*s+.17*fbm(p*.67),0.,1.);
    vec3 col=mix(deep,mid,smoothstep(.16,.74,s*.55+banks*.57));
    float shoal=smoothstep(.43,.77,banks*.77+s*.37)*(.25+.75*fbm(p*1.24));
    float shelf=smoothstep(-7.8,-2.8,world.z);
    col=mix(col,sand,clamp(shoal*.6+shelf*.48,0.,.8));
    vec3 normal=normalize(bedNormal);
    float bankLight=clamp(dot(normal,normalize(vec3(-.5,.62,.88))),0.,1.);
    col*=.72+.34*bankLight+shelf*.12;
    float grit=noise(p*27.)*.10+noise(p*61.)*.045;
    col*=.79+grit+.24*fbm(p*2.1);
    float grains=texture2D(silt,p*.217).r;col*=.36+.76*grains;
    float algae=smoothstep(.52,.74,fbm(p*.91+12.))*smoothstep(.2,.60,banks);
    col=mix(col,col*vec3(.68,.83,.64),algae*.73*(1.-night));
    float lightPatch=smoothstep(.36,.65,fbm(p*.28+vec2(time*.008,21.)));
    float net=caustic(p*1.46,time)*.75+caustic(p*2.1+41.,time*.72)*.19;
    col+=glint*net*(.012+.19*pow(lightPatch,1.8))*(.6+.9*shelf)*(1.-night*.97);
    float shaft=pow(max(0.,sin(p.x*1.13+p.y*.71+fbm(p*.45)*3.+time*.075)),4.);
    col+=glint*shaft*.014*(1.-night*.6);
    col*=.93+.11*sin(uv.x*2.8+uv.y*1.8);
    float sunlit=pow(max(0.,.5+.5*sin(p.x*1.13-p.y*.74+fbm(p*.25)+time*.04)),5.);
    col+=glint*sunlit*.049*smoothstep(-.55,.85,uv.y)*(1.-night);
    col*=texture2D(bedShade,world.xy/(size*4.5)+.5).r;
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
  const surface=new T.ShaderMaterial({uniforms,vertexShader:vert,transparent:true,depthWrite:false,fragmentShader:`
  varying vec3 world;uniform float time,night;uniform vec2 size;uniform vec3 glint,mid;uniform vec4 ripples[4];
  ${common}
  void main(){
    vec2 p=world.xy,uv=p/size;
    float flow=fbm(vec2(p.x*.57+time*.058,p.y*1.4-time*.046));
    float curl=sin(p.y*5.6+flow*8.+1.4*sin(p.x*.87+time*.14)+time*.36)*.5+.5;
    float curl2=sin(p.y*7.1-flow*5.+p.x*.37-time*.28)*.5+.5;
    float reflection=smoothstep(.93,.995,curl)*smoothstep(.50,.82,flow)*smoothstep(.33,.91,curl2);
    float gaze=pow(1.-max(.0,dot(normalize(cameraPosition-world),normalize(vec3(.09*sin(p.x+time*.3),.12*cos(p.y*2.-time*.4),1.)))),2.);
    float flecks=pow(max(0.,sin(p.y*17.+flow*22.+time*.63)),15.)*pow(smoothstep(.48,.83,fbm(p*.73+time*.033)),2.);
    float skyPatch=smoothstep(.54,.79,fbm(p*.31+vec2(time*.014,-6.)))*(.25+.75*curl);
    float alpha=.014+reflection*.27+gaze*.40+flecks*.26+skyPatch*.06*(1.-night);
    vec3 tint=mix(mid,glint,.28+max(reflection,flecks)*.72);
    for(int i=0;i<4;i++){vec4 r=ripples[i];float age=time-r.z;
      if(age>=0.&&age<2.8){float d=distance(p,r.xy),wave=d-age*(.97+r.w*.3);float rings=exp(-abs(wave)*8.)*(.5+.5*cos(wave*47.));float strength=rings*r.w*(1.-age/2.8);
      alpha+=strength*.58;tint=mix(tint,glint,strength*.83);}}
    float star=hash(floor(p*4.7));float spark=smoothstep(.984,1.,star)*exp(-18.*length(fract(p*4.7)-.5))*(.65+.35*sin(time*1.4+star*145.));alpha+=spark*night;tint=mix(tint,glint,spark);
    gl_FragColor=vec4(tint,clamp(alpha,0.,.75));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
  return {uniforms,bed,surface,shadows,set(i){const pal=palettes[i];for(const k of ['deep','mid','sand','glint'])uniforms[k].value.set(pal[k]);uniforms.night.value=i===3?1:0;}};
}
