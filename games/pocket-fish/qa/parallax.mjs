import assert from 'node:assert/strict';
import path from 'node:path';
import {writeFile} from 'node:fs/promises';

const cameras={
  center:{x:0,y:0,distance:1}, left:{x:-5,y:0,distance:1}, right:{x:5,y:0,distance:1},
  up:{x:0,y:3.5,distance:1}, down:{x:0,y:-3.5,distance:1},
};
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const planeDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const labels={left:'向左探头',right:'向右探头',up:'向上探头',down:'向下探头'};

function checkViews(views) {
  const center=views.center,sorted=[...center.fish].sort((a,b)=>a.position[2]-b.position[2]);
  assert.ok(sorted.length>=3,'need actual shallow, middle and deep fish');
  // All values come from the rendered fish meshes and their local +X forward axes.
  const deepest=sorted[0],shallowest=sorted.at(-1);
  assert.ok(shallowest.position[2]-deepest.position[2]>3.4,'fish occupy too little vertical volume');
  assert.ok(sorted.some(f=>f.position[2]<-1.25 && f.position[2]>-5),'middle stratum empty');
  const minDot=Math.min(...sorted.flatMap(a=>sorted.map(b=>a.forward.reduce((v,x,i)=>v+x*b.forward[i],0))));
  const pitches=sorted.map(f=>f.forward[2]);
  const pitchSpread=Math.max(...pitches)-Math.min(...pitches);
  assert.ok(minDot<.15,'fish point in approximately the same direction');
  assert.ok(pitchSpread>.10,'fish all travel in parallel horizontal planes');

  let maxWorldDrift=0,maxForwardDrift=0,maxSurfaceDrift=0;
  const displacements={},changes=[];
  for(const [key,view] of Object.entries(views)){
    if(key==='center')continue;
    const starts=new Map(center.fish.map(f=>[f.id,f]));
    const rows=view.fish.map(f=>{
      const c=starts.get(f.id);
      assert.ok(c,'fish identities changed during the frozen frame');
      maxWorldDrift=Math.max(maxWorldDrift,distance(c.position,f.position));
      maxForwardDrift=Math.max(maxForwardDrift,distance(c.forward,f.forward),distance(c.quaternion,f.quaternion));
      const delta=planeDistance(c.ndc,f.ndc);
      // The nearest distance to the viewport edge is used only to choose a legible screenshot.
      const visibleInBoth=Math.max(...c.ndc.slice(0,2).map(Math.abs),...f.ndc.slice(0,2).map(Math.abs))<.97;
      const coverChange=Math.abs(c.occlusionFraction-f.occlusionFraction);
      if(c.occluded!==f.occluded && visibleInBoth && coverChange>=.59){
        changes.push({id:f.id,key,depth:f.position[2],start:c,end:f,delta,coverChange});
      }
      return {id:f.id,species:f.speciesId,z:f.position[2],deltaNDC:delta};
    }).sort((a,b)=>b.z-a.z);
    maxSurfaceDrift=Math.max(maxSurfaceDrift,planeDistance(center.probe.surface,view.probe.surface));
    assert.equal(rows.length,sorted.length);
    rows.forEach((f,i)=>{
      if(i>0)assert.ok(f.deltaNDC>=rows[i-1].deltaNDC-1e-6,'deeper fish should show greater screen displacement');
    });
    assert.ok(rows.at(-1).deltaNDC>rows[0].deltaNDC*2.2,'insufficient near/far separation');
    displacements[key]=rows;
  }
  assert.ok(maxWorldDrift<1e-6 && maxForwardDrift<1e-6,'head pose changed fish world transform');
  assert.ok(maxSurfaceDrift<1e-6,'surface anchor moved with the camera');
  changes.sort((a,b)=>Number(b.start.occluded)-Number(a.start.occluded)||b.coverChange-a.coverChange||b.delta-a.delta);
  return {changes,metrics:{deepestZ:deepest.position[2],shallowestZ:shallowest.position[2],
    headingSpreadDegrees:Math.acos(Math.max(-1,minDot))*180/Math.PI,pitchSpread,
    maxWorldDrift,maxForwardDrift,maxSurfaceDrift,displacements}};
}

async function comparisonPage(browser,artifact,images,change,dist) {
  // Both panels crop the same region from unannotated, directly rendered WebGL captures.
  const page=await browser.newPage({viewport:{width:1200,height:550},deviceScaleFactor:1});
  try{
    const scale=await page.evaluate(async({images,change,side,dist})=>{
      const bitmaps=await Promise.all(images.map(src=>new Promise((resolve,reject)=>{
        const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;
      })));
      const c=document.createElement('canvas');c.width=1200;c.height=550;
      document.body.style='margin:0;background:#eff0e5';document.body.append(c);
      const ctx=c.getContext('2d'),W=bitmaps[0].width,H=bitmaps[0].height;
      const where=ndc=>[(ndc[0]*.5+.5)*W,(.5-ndc[1]*.5)*H];
      const positions=[where(change.start.ndc),where(change.end.ndc)];
      const pw=566,ph=340;
      let cw=Math.min(W,Math.max(W*.53,Math.abs(positions[0][0]-positions[1][0])*1.65));
      let ch=cw*ph/pw;
      if(ch>H){ch=H;cw=ch*pw/ph;}
      const cx=Math.max(0,Math.min(W-cw,(positions[0][0]+positions[1][0])*.5-cw*.5));
      const cy=Math.max(0,Math.min(H-ch,(positions[0][1]+positions[1][1])*.5-ch*.5));
      function txt(t,x,y,font,color){ctx.fillStyle=color;ctx.font=font;ctx.fillText(t,x,y);}
      const ui='-apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle='#f6f5e9';ctx.fillRect(0,0,1200,550);
      txt('同一瞬间，从遮挡边缘看鱼',26,44,'600 30px '+ui,'#244436');
      txt('固定鱼群和水流，仅改变眼睛的位置。圆圈标出同一条鱼的身体中心。',26,75,'17px '+ui,'#4f6455');
      for(let i=0;i<2;i++){
        const ox=26+i*582,oy=130;
        const occluded=i?change.end.occluded:change.start.occluded;
        txt((i?side:'正对水面')+'　·　'+(occluded?'鱼身被前景遮住':'鱼身从遮挡边缘显露'),ox,112,'600 19px '+ui,'#234834');
        ctx.drawImage(bitmaps[i],cx,cy,cw,ch,ox,oy,pw,ph);
        const px=ox+(positions[i][0]-cx)*pw/cw,py=oy+(positions[i][1]-cy)*ph/ch;
        ctx.beginPath();ctx.arc(px,py,27,0,2*Math.PI);
        ctx.strokeStyle='#162b27';ctx.lineWidth=3.5;ctx.stroke();
        ctx.strokeStyle='#fcdf8c';ctx.lineWidth=2;ctx.stroke();
      }
      txt('原始画面中，浅层对照鱼移动 '+dist.near+' 像素，圈中的深水鱼移动 '+dist.selected+' 像素。',26,513,'18px '+ui,'#324d3e');
      return {crop:[cx,cy,cw,ch],pixels:[W,H]};
    },{images,change,side:labels[change.key],dist});
    await page.screenshot({path:artifact});
    return scale;
  }finally{await page.close();}
}

async function recordLean(page,out,pose) {
  const movie=await page.evaluate(async end=>{
    const api=window.fishing, canvas=document.querySelector('#world');
    const recorderType=['video/mp4;codecs=avc1.42001E','video/webm;codecs=vp9'].find(t=>MediaRecorder.isTypeSupported(t));
    const recordCanvas=document.createElement('canvas');
    recordCanvas.width=960;recordCanvas.height=Math.round(960*canvas.height/canvas.width/2)*2;
    const context=recordCanvas.getContext('2d'),stream=recordCanvas.captureStream(24);
    const rec=new MediaRecorder(stream,{mimeType:recorderType,videoBitsPerSecond:2200000});
    const chunks=[];
    rec.ondataavailable=e=>chunks.push(e.data);
    const done=new Promise(resolve=>rec.onstop=resolve);
    rec.start();
    const start=performance.now();
    await new Promise(resolve=>{
      function move(t){
        const frac=Math.min(1,(t-start)/3400);
        const lean=(1-Math.cos(frac*2*Math.PI))*.5;
        api.setView({x:lean*end.x,y:lean*end.y,distance:1});
        context.drawImage(canvas,0,0,recordCanvas.width,recordCanvas.height);
        if(frac<1)requestAnimationFrame(move);else resolve();
      }
      requestAnimationFrame(move);
    });
    rec.stop();await done;stream.getTracks().forEach(track=>track.stop());
    const asData=new FileReader();
    const encoded=new Promise(resolve=>asData.onload=()=>resolve(asData.result.split(',')[1]));
    asData.readAsDataURL(new Blob(chunks,{type:recorderType}));
    return {encoded:await encoded,extension:recorderType.includes('mp4')?'mp4':'webm'};
  },pose);
  const filename='parallax-lean.'+movie.extension;
  await writeFile(path.join(out,filename),Buffer.from(movie.encoded,'base64'));
  return filename;
}

async function measureFrame(page){
  return page.evaluate(cameras=>{
      const {scene,game,setFrozen,setView}=window.fishing;
      setFrozen(true);
      const state=JSON.stringify(game.state),views={};
      for(const [name,pose] of Object.entries(cameras)){
        setView(pose);scene.render(game.state,pose,0);
        views[name]={fish:scene.fishProbe(),probe:scene.projectProbe()};
      }
      if(state!==JSON.stringify(game.state))throw Error('camera motion mutated fishing simulation');
      return {views,elapsed:game.state.elapsed};
    },cameras);
}

export async function inspectWater(page){
  try {
    const {views}=await measureFrame(page);
    const {metrics,changes}=checkViews(views);
    return {deepestZ:metrics.deepestZ,shallowestZ:metrics.shallowestZ,pitchSpread:metrics.pitchSpread,
      maxWorldDrift:metrics.maxWorldDrift,maxForwardDrift:metrics.maxForwardDrift,maxSurfaceDrift:metrics.maxSurfaceDrift,
      reveals:changes.map(c=>({id:c.id,camera:c.key,deltaNDC:c.delta,coverChange:c.coverChange}))};
  }finally{
    await page.evaluate(()=>{window.fishing.setView({x:0,y:0,distance:1});window.fishing.setFrozen(false);});
  }
}

export async function verifyFishParallax(page,out,browser){
  let views,result,elapsed;
  // Wait for a genuine fish/landmark overlap. The simulation runs normally between samples.
  for(let i=0;i<32;i++){
    ({views,elapsed}=await measureFrame(page));
    result=checkViews(views);
    if(result.changes.some(c=>c.depth < -2))break;
    await page.evaluate(()=>window.fishing.setFrozen(false));await page.waitForTimeout(200);
  }
  try{
    const change=result.changes.find(c=>c.depth < -2);
    assert.ok(change,'no real fish occlusion changed during a head movement');
    const directions=['center',change.key];
    const images=[];
    for(let i=0;i<directions.length;i++){
      images.push(await page.evaluate(pose=>{
        const {game,scene,setView}=window.fishing;
        setView(pose);scene.render(game.state,pose,0);
        return document.querySelector('#world').toDataURL('image/jpeg',.96);
      },cameras[directions[i]]));
      await page.screenshot({path:path.join(out,i?'06-parallax-lean.png':'05-parallax-center.png')});
    }
    const rows=result.metrics.displacements[change.key],rect=await page.locator('#world').boundingBox();
    const size=(change.key==='left'||change.key==='right'?rect.width:rect.height)/2;
    const dist={near:(rows[0].deltaNDC*size).toFixed(1),far:(rows.at(-1).deltaNDC*size).toFixed(1),selected:(change.delta*size).toFixed(1)};
    const movie=await recordLean(page,out,cameras[change.key]);
    const crop=await comparisonPage(browser,path.join(out,'parallax-comparison.png'),images,change,dist);
    return {...result.metrics,elapsedSeconds:elapsed,cameras,comparison:{...change,...crop,cssPixels:dist,movie}};
  }finally{
    await page.evaluate(()=>{window.fishing.setView({x:0,y:0,distance:1});window.fishing.setFrozen(false);});
  }
}
