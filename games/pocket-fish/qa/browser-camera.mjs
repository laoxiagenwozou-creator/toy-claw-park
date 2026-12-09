import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

// Use known image content for reproducible optical tracking without a live participant.
// The media stream enters the normal camera path. No synthetic landmarks are supplied.
const picture=(await readFile(new URL('fixtures/grace-hopper.jpg',import.meta.url))).toString('base64');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage({offline:true,viewport:{width:850,height:550}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('../dist/index.html#qa',import.meta.url).href);
  await page.evaluate(async image=>{
    const portrait=new Image();portrait.src='data:image/jpeg;base64,'+image;await portrait.decode();
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
    const ctx=canvas.getContext('2d');
    window.imageShift=0;
    function paint(){
      ctx.fillStyle='#b5b8b6';ctx.fillRect(0,0,640,480);
      ctx.drawImage(portrait,90+window.imageShift,0,460,540);requestAnimationFrame(paint);
    }
    paint();
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
      window.testStream=canvas.captureStream(60);return window.testStream;
    }});
  },picture);
  await page.locator('#camera').click();
  await page.waitForFunction(()=>document.querySelector('#camera').textContent.includes('探头已连接'),null,{timeout:15000});
  // Moving the optical image right corresponds to a leftward lean after front-camera mirroring.
  await page.evaluate(()=>window.fishing.setFrozen(true));
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const initial=await page.evaluate(()=>window.fishing.scene.fishProbe());
  const before=await page.evaluate(()=>window.fishing.camera.pose.x);
  await page.evaluate(()=>{window.imageShift=60;});
  await page.waitForFunction(origin=>window.fishing.camera.pose.x<origin-1,before,{timeout:5000});
  const after=await page.evaluate(()=>window.fishing.camera.pose.x);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const moved=await page.evaluate(()=>window.fishing.scene.fishProbe());
  for(let i=0;i<initial.length;i++){
    assert.deepEqual(moved[i].position,initial[i].position);
    assert.deepEqual(moved[i].quaternion,initial[i].quaternion);
  }
  const shift=initial.map((f,i)=>({z:f.position[2],pixels:Math.abs((moved[i].ndc[0]-f.ndc[0])*425)})).sort((a,b)=>b.z-a.z);
  assert.ok(shift.at(-1).pixels > 2*shift[0].pixels && shift.at(-1).pixels > 12,'optical motion should reveal depth');
  await page.locator('#camera').click();
  assert.equal(await page.evaluate(()=>window.testStream.getTracks()[0].readyState),'ended');
  assert.deepEqual(errors,[]);
  console.log('PASS offline portrait frames -> pupil pair -> calibrated lateral view',before.toFixed(2),after.toFixed(2),'camera stopped');
} finally {await browser.close();}
