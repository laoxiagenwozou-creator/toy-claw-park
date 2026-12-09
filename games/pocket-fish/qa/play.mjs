import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {verifyFishParallax,inspectWater} from './parallax.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'qa','captures');
const entry=pathToFileURL(path.join(root,'dist','index.html')).href+'#qa';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,offline:true});
const simulationSeed=19791021;
function installSimulationSeed(seed) {
  window.fishingQARandom=()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}
await context.addInitScript(installSimulationSeed,simulationSeed);
const page=await context.newPage();
const bundleSHA256=createHash('sha256').update(await readFile(path.join(root,'dist','index.html'))).digest('hex');
const report={bundleSHA256,simulationSeed,browser:browser.version(),offline:true,viewport:page.viewportSize(),externalRequests:[],errors:[],screenshots:[]};
page.on('request',req=>{if(/^https?:/.test(req.url())) report.externalRequests.push(req.url());});
page.on('pageerror',e=>report.errors.push(e.message));
page.on('console',msg=>{ if(msg.type()==='error') report.errors.push(msg.text()); });
const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
async function waitPhase(phase,timeout=40000) {
  await page.waitForFunction(p=>window.fishing?.game?.state?.phase===p,phase,{timeout});
}
async function shot(name) {
  await page.screenshot({path:path.join(out,name+'.png'),animations:'allow'});
  report.screenshots.push(name+'.png');
}
async function chooseFromJournal(selector){
  await page.locator('#expand').click();
  await page.locator('#journal-dialog[open] '+selector).click();
}
async function validateViewport(width,height) {
  await page.setViewportSize({width,height});await frame();
  const metrics=await page.evaluate(()=>{
    const c=document.querySelector('#world').getBoundingClientRect();
    return {canvas:[Math.round(c.width),Math.round(c.height)],pageWidth:document.documentElement.scrollWidth,innerWidth};
  });
  assert.ok(metrics.canvas[0]>240 && metrics.canvas[1]>180,JSON.stringify(metrics));
  assert.ok(metrics.pageWidth<=width+1,JSON.stringify(metrics));
  return {width,height,...metrics};
}

try {
  await page.goto(entry);
  await page.waitForFunction(()=>window.fishing?.scene && window.fishing?.game,{},{timeout:45000});
  await frame();
  report.rendering=await page.evaluate(async()=>{
    const canvas=document.querySelector('#world'), gl=canvas.getContext('webgl2');
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const stamps=[];
    await new Promise(resolve=>{
      function collect(t){stamps.push(t);if(stamps.length<40)requestAnimationFrame(collect);else resolve();}
      requestAnimationFrame(collect);
    });
    return {renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      observedFrames:stamps.length-1,elapsedMs:stamps.at(-1)-stamps[0]};
  });
  await shot('01-pond');
  report.waters={pond:await inspectWater(page)};
  const spotNames=['pond','stream','reef','pier'];
  for(let i=1;i<4;i++) {
    await chooseFromJournal('.spot-card[data-spot="'+i+'"]');
    await page.waitForFunction(i=>window.fishing.game.state.spot===i,i);
    await frame();
    await shot('0'+(i+1)+'-'+spotNames[i]);
    report.waters[spotNames[i]]=await inspectWater(page);
  }
  await chooseFromJournal('.spot-card[data-spot="0"]');
  await frame();
  const water=await page.locator('#world').boundingBox();
  const x=water.x+water.width*.50, y=water.y+water.height*.50;
  report.fishParallax=await verifyFishParallax(page,out,browser);
  report.screenshots.push('05-parallax-center.png','06-parallax-lean.png','parallax-comparison.png');
  const probe=()=>page.evaluate(()=>window.fishing.scene.projectProbe());
  const center=await probe();
  await page.keyboard.down('Alt');
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+water.width*.27,y-water.height*.17,{steps:10});
  await page.waitForTimeout(220);
  const leaned=await probe();
  await page.mouse.up();await page.keyboard.up('Alt');await page.mouse.dblclick(x,y);
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  report.projection={center,leaned,surfaceDeltaNDC:distance(center.surface,leaned.surface),deepDeltaNDC:distance(center.deep,leaned.deep)};
  assert.ok(report.projection.surfaceDeltaNDC<0.0001,'glass plane drifted');
  assert.ok(report.projection.deepDeltaNDC>0.015,'deep plane did not respond to the manual head displacement');

  // Use the same pointer and keyboard paths players use. Observe simulation phase without writing to it.
  await page.mouse.move(x,y);await page.mouse.click(x,y);await waitPhase('aim');
  await page.waitForTimeout(2350); // Allow the recenter hint to clear.
  const cast=await page.locator('#cast').boundingBox();
  await page.mouse.move(cast.x+cast.width/2,cast.y+cast.height/2);
  await page.mouse.down();await waitPhase('charging');await page.waitForTimeout(420);
  await page.mouse.up();await waitPhase('cast');
  await page.waitForFunction(()=>window.fishing.game.state.castProgress>0.42);await shot('07-cast');
  await waitPhase('wait');await page.keyboard.press('KeyX');await waitPhase('bite');
  await page.keyboard.press('Space');await waitPhase('fight');

  // Adjust stick direction and brake the reel in response to the live fish. No state injection.
  let heldX='',reeling=false,fightCaptured=false;
  const end=Date.now()+90000;
  while(Date.now()<end) {
    const s=await page.evaluate(()=>{
      const {phase,runX,tension,progress}=window.fishing.game.state;return {phase,runX,tension,progress};
    });
    if(s.phase!=='fight') break;
    const pull=s.runX>0?'ArrowLeft':'ArrowRight';
    if(heldX!==pull){if(heldX)await page.keyboard.up(heldX);await page.keyboard.down(pull);heldX=pull;}
    const wind=reeling?s.tension<0.76:s.tension<0.54;
    if(wind!==reeling) {await page.keyboard[wind?'down':'up']('KeyR');reeling=wind;}
    if(!fightCaptured && s.progress>0.23 && s.tension>0.52){await shot('08-fight');fightCaptured=true;}
    await page.waitForTimeout(55);
  }
  if(heldX) await page.keyboard.up(heldX);
  if(reeling) await page.keyboard.up('KeyR');
  await waitPhase('caught',3000);assert.ok(fightCaptured);await shot('09-catch');
  report.catch=await page.evaluate(()=>window.fishing.game.state.catch);
  await chooseFromJournal('#tank');await waitPhase('aquarium');
  await page.locator('#feed').click();await frame();
  report.tank=await page.evaluate(()=>{
    const s=window.fishing.game.state;
    return {count:s.fish.length,feedTime:s.feedTime,species:s.fish.map(f=>f.speciesId)};
  });
  assert.equal(report.tank.count,1); assert.equal(report.tank.species[0],report.catch.speciesId);
  assert.ok(report.tank.feedTime<1);
  await shot('10-aquarium-feed');
  await chooseFromJournal('#guide');
  assert.equal(await page.locator('#modal [data-fish]').count(),14);
  await page.locator('#modal [data-fish="'+report.catch.speciesId+'"]').click();
  assert.match(await page.locator('#modal-body').innerText(),/已收藏 1 尾/);
  await page.locator('#close').click();
  await page.reload();await waitPhase('aim');
  assert.equal(await page.evaluate(()=>window.fishing.game.state.collection[0].id),report.catch.id);
  report.viewports=[await validateViewport(1194,834)];
  await shot('11-ipad');report.viewports.push(await validateViewport(390,844));
  await shot('12-phone');
  const touch=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,deviceScaleFactor:1,offline:true});
  await touch.addInitScript(installSimulationSeed,simulationSeed);
  const tablet=await touch.newPage();
  try {
    await tablet.goto(entry);
    await tablet.waitForFunction(()=>window.fishing?.game.state.phase==='aim');
    const layer=await tablet.evaluate(()=>window.fishing.game.state.depth);
    await tablet.locator('#depth').tap();
    assert.equal(await tablet.evaluate(()=>window.fishing.game.state.depth),(layer+1)%3);
    const bounds=await tablet.locator('#cast').boundingBox();
    const point={x:bounds.x+bounds.width*.5,y:bounds.y+bounds.height*.5};
    const cdp=await touch.newCDPSession(tablet);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await tablet.waitForFunction(()=>window.fishing.game.state.phase==='charging');
    await tablet.waitForTimeout(170);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await tablet.waitForFunction(()=>window.fishing.game.state.phase==='cast');
    report.touch={depthChanged:true,chargeAndRelease:true};
  } finally {await touch.close();}

  // This W3C-shaped virtual controller checks the app's poll/edges and haptic routing;
  // a physical controller is still required to judge the motors' subjective strength.
  const padPage=await context.newPage();
  try {
    await padPage.addInitScript(()=>{
      const effects=[],buttons=Array.from({length:17},()=>({pressed:false,value:0}));
      const pad={id:'QA standard pad',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons,
        vibrationActuator:{playEffect:(name,params)=>{effects.push({name,...params});return Promise.resolve();}}};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
      window.padQA={effects,button(i,down){buttons[i]={pressed:down,value:Number(down)};}};
    });
    await padPage.goto(entry);await padPage.waitForFunction(()=>window.fishing?.game);
    const edge=async(i,down)=>{await padPage.evaluate(([i,down])=>window.padQA.button(i,down),[i,down]);};
    const padState=async(expr,expected)=>padPage.waitForFunction(([key,value])=>window.fishing.game.state[key]===value,[expr,expected]);
    await edge(5,true);await padState('spot',1);await edge(5,false);
    await edge(0,true);await padState('phase','charging');await padPage.waitForTimeout(270);
    await edge(0,false);await padState('phase','cast');await padState('phase','bite');
    await edge(0,true);await padState('phase','fight');await edge(0,false);
    const effects=await padPage.evaluate(()=>window.padQA.effects);
    assert.ok(effects.some(e=>e.name==='dual-rumble' && e.strongMagnitude<.20));
    assert.ok(effects.some(e=>e.name==='dual-rumble' && e.strongMagnitude>.85));
    report.virtualController={groundsChanged:true,hookSet:true,effects};
  } finally {await padPage.close();}
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.externalRequests,[]);
  console.log('PASS',report.screenshots.length,'frames, offline, catch persistence and calibrated screen-plane projection');
} catch(error) {
  report.failure=String(error.stack || error);
  await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
  throw error;
} finally {
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
