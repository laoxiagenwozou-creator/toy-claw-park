const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {qaDir,gameHtml}=require('./paths.cjs');
const esbuild=require('esbuild');

// 1) Unit tests: catalog completeness, VAD error classification, profile export/import schema validation,
//    3D halo mount/dispose GPU cleanup, and missStreak +25 -> 100% guarantee logic.
function runUnitChecks(){
  const out=esbuild.buildSync({
    stdin:{
      contents:`
        import * as THREE from 'three';
        import {POOLS} from './web/library.js';
        import {EDU_CATALOG} from './web/edu/catalog.js';
        import {classifyMicError} from './web/edu/vad.js';
        import {createEduProfile,EDU_STORAGE_KEY,EDU_MODES} from './web/edu/profile.js';
        import {createTargetHalo} from './web/edu/halo.js';

        const mem=new Map();
        globalThis.localStorage={
          getItem:k=>mem.has(k)?mem.get(k):null,
          setItem:(k,v)=>mem.set(k,String(v)),
          removeItem:k=>mem.delete(k),
        };

        // Catalog check
        const ids=Object.values(POOLS).flat();
        const missing=ids.filter(id=>!EDU_CATALOG[id]);
        const invalid=ids.filter(id=>{
          const m=EDU_CATALOG[id];
          return !m||!m.en||!m.zh||!m.color||!m.category||!m.phrase||![1,2,3].includes(m.level)||m.audio!==null;
        });

        // VAD error classification check
        const vadStates={
          notAllowed:classifyMicError({name:'NotAllowedError'}),
          permDenied:classifyMicError({name:'PermissionDeniedError'}),
          notFound:classifyMicError({name:'NotFoundError'}),
          generic:classifyMicError(new Error('boom')),
        };

        // Profile export/import & reviewWords check
        const prof=createEduProfile();
        prof.setConfig({mode:EDU_MODES.EN_L1,vad:true});
        prof.recordExposure('fire');
        prof.recordMiss('fire');
        prof.recordCatch('racer',true);
        prof.recordSpoken('racer');
        const exported=prof.exportData();
        const beforeRaw=mem.get(EDU_STORAGE_KEY);

        const bad1=prof.importData('{not-json');
        const bad2=prof.importData(JSON.stringify({version:99,mode:'en-l1',vad:true,totals:{targetHits:0,wrongHits:0,spoken:0},words:{}}));
        const bad3=prof.importData(JSON.stringify({version:1,mode:'bogus',vad:true,totals:{targetHits:0,wrongHits:0,spoken:0},words:{}}));
        const bad4=prof.importData(JSON.stringify({version:1,mode:'en-l1',vad:true,totals:{targetHits:-1,wrongHits:0,spoken:0},words:{}}));
        const untouchedAfterBad=mem.get(EDU_STORAGE_KEY)===beforeRaw;

        prof.resetProgress();
        const afterResetHits=prof.summary().targetHits;
        const imported=prof.importData(exported);
        const restoredSummary=prof.summary();

        // 3D Halo attach, tick & GPU dispose check
        const parent=new THREE.Group();
        const model=new THREE.Group();
        model.position.set(1.2,0.035,-0.5);
        parent.add(model);
        const fakeToy={kind:'fire',model,shape:{cx:0,cz:0,hx:0.7,hz:0.5}};
        const halo=createTargetHalo();
        const attached=halo.attach(fakeToy);
        const haloObj=parent.getObjectByName('edu-target-halo');
        const haloY=haloObj?haloObj.position.y:-1;
        let disposedGeo=0,disposedMat=0;
        haloObj.traverse(o=>{
          if(o.isMesh){
            const dg=o.geometry.dispose.bind(o.geometry);
            o.geometry.dispose=()=>{disposedGeo++;dg();};
            const dm=o.material.dispose.bind(o.material);
            o.material.dispose=()=>{disposedMat++;dm();};
          }
        });
        halo.tick(1000);
        halo.clear();
        const removedAfterClear=!parent.getObjectByName('edu-target-halo');

        console.log(JSON.stringify({
          total:ids.length,missing,invalid,vadStates,
          badOk:[bad1.ok,bad2.ok,bad3.ok,bad4.ok],untouchedAfterBad,
          afterResetHits,importedOk:imported.ok,
          restored:{targetHits:restoredSummary.targetHits,wrongHits:restoredSummary.wrongHits,spoken:restoredSummary.spoken,reviewCount:restoredSummary.reviewWords.length},
          halo:{attached,haloY,disposedGeo,disposedMat,removedAfterClear,activeAfterClear:halo.isActive()},
        }));
      `,
      resolveDir:path.resolve(__dirname,'..'),
      loader:'js',
    },
    bundle:true,write:false,format:'cjs',platform:'node',loader:{'.glb':'empty'},
  }).outputFiles[0].text;
  let captured='';
  const origLog=console.log;
  console.log=(...a)=>{captured+=a.join(' ');};
  try{new Function('require','module','exports',out)(require,{exports:{}},{});}
  finally{console.log=origLog;}
  const r=JSON.parse(captured);
  assert.equal(r.total,316);
  assert.deepEqual(r.missing,[]);
  assert.deepEqual(r.invalid,[]);
  assert.deepEqual(r.vadStates,{notAllowed:'denied',permDenied:'denied',notFound:'error',generic:'error'});
  assert.deepEqual(r.badOk,[false,false,false,false]);
  assert.equal(r.untouchedAfterBad,true);
  assert.equal(r.afterResetHits,0);
  assert.equal(r.importedOk,true);
  assert.equal(r.restored.targetHits,1);
  assert.equal(r.restored.wrongHits,1);
  assert.equal(r.restored.spoken,1);
  assert.equal(r.restored.reviewCount,1);
  assert.equal(r.halo.attached,true);
  assert.equal(r.halo.haloY,0.025);
  assert.equal(r.halo.disposedGeo,2);
  assert.equal(r.halo.disposedMat,2);
  assert.equal(r.halo.removedAfterClear,true);
  assert.equal(r.halo.activeAfterClear,false);
  return r;
}

(async()=>{
  const unit=runUnitChecks();
  const shotsDir=process.env.EDU_SHOTS_DIR||qaDir;
  fs.mkdirSync(shotsDir,{recursive:true});

  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1180,height:820},offline:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.addInitScript(()=>{
      // Force deterministic Math.random = 0.92 so a 30% or 55% roll ALWAYS misses,
      // proving that the 3rd attempt (missStreak >= 2) genuinely hits 100% guarantee!
      Math.random=()=>0.92;
      window.__spoken=[];
      window.__cancels=0;
      const fakeSynth={
        getVoices:()=>[{name:'Samantha',lang:'en-US',localService:true}],
        cancel(){window.__cancels++;},
        speak(u){
          window.__spoken.push({text:u.text,lang:u.lang,rate:u.rate,pitch:u.pitch});
          setTimeout(()=>{try{u.onend?.();}catch{}},35);
        },
      };
      Object.defineProperty(window,'speechSynthesis',{value:fakeSynth,configurable:true});
      window.SpeechSynthesisUtterance=class{
        constructor(t){this.text=t;this.lang='';this.rate=1;this.pitch=1;this.voice=null;}
      };
      // Mock denied microphone error to verify VAD 'denied' degraded state handling
      Object.defineProperty(navigator,'mediaDevices',{
        value:{
          getUserMedia:async()=>{const err=new Error('denied');err.name='NotAllowedError';throw err;},
        },
        configurable:true,
      });
    });

    await page.goto(pathToFileURL(gameHtml).href);
    await page.locator('.stage-card[data-stage="town"]').waitFor();

    // 2) Pure-play mode (off) keeps all edu UI hidden
    await page.locator('.stage-card[data-stage="town"]').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    assert.equal(await page.locator('#edu-prompt').isVisible(),false);
    assert.equal(await page.locator('#edu-card-veil').isVisible(),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('toy-park-edu-v1')),null);
    await page.locator('#menu-button').tap();
    await page.locator('#stages').waitFor({state:'visible'});

    // 3) Parent Settings DOM idempotency & enable English L1 (keep default 30% catch chance!)
    await page.locator('#parent-open').tap();
    await page.locator('#parent-pin').fill('4826');
    await page.locator('#pin-confirm').fill('4826');
    await page.locator('#pin-submit').tap();
    await page.locator('#parent-controls').waitFor();
    assert.equal(await page.locator('#edu-parent-box').count(),1);
    await page.locator('.edu-mode-pill[data-edu-mode="en-l1"]').tap();
    await page.locator('#parent-save').tap();
    await page.locator('#parent-settings').waitFor({state:'hidden'});

    // Reopen & close parent settings to verify DOM idempotency stays strictly 1
    await page.locator('#parent-open').tap();
    await page.locator('#parent-pin').fill('4826');
    await page.locator('#pin-submit').tap();
    await page.locator('#parent-controls').waitFor();
    assert.equal(await page.locator('#edu-parent-box').count(),1);
    await page.locator('#parent-close').tap();
    await page.locator('#parent-settings').waitFor({state:'hidden'});

    // 4) Enter town at 30% base catch rate: trigger 2 misses -> 3D golden halo + 100% catch guarantee!
    await page.locator('.stage-card[data-stage="town"]').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    await page.locator('#edu-prompt').waitFor({state:'visible'});
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-target'),'fire');
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-halo'),'false');

    // Two empty drops at HOME position (empty center space) -> missStreak becomes 2, halo turns on!
    for(let attempt=1;attempt<=2;attempt++){
      await page.locator('#grab').tap();
      await page.waitForFunction(n=>document.querySelector('#edu-prompt').dataset.missStreak===String(n),attempt,{timeout:20000});
      await page.waitForFunction(()=>!document.querySelector('#grab').disabled,null,{timeout:20000});
    }
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-miss-streak'),'2');
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-halo'),'true');
    await page.waitForTimeout(180);
    await page.screenshot({path:path.join(shotsDir,'edu-halo-3d.png')});

    // 5) 3rd attempt aimed directly at fire truck (pad 0: x=-1.49, z=1.47).
    //    With Math.random()===0.92, 30% or 55% would ALWAYS slip; ONLY 100% guarantee succeeds!
    for(const [key,units] of [['ArrowLeft',.71],['ArrowDown',1.85]]){
      await page.keyboard.down(key);await page.waitForTimeout(Math.round(1000*units/2.05));await page.keyboard.up(key);
    }
    await page.locator('#grab').tap();
    await page.locator('#edu-card-veil').waitFor({state:'visible',timeout:25000});
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-halo'),'false');
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-miss-streak'),'0');

    // Wait for TTS onEnd -> VAD starts -> NotAllowedError triggers 'denied' state + hides mic waves
    await page.waitForFunction(()=>document.querySelector('#edu-vad-bar')?.dataset?.vadState==='denied',null,{timeout:5000});
    assert.equal(await page.locator('#edu-vad-bar').evaluate(el=>el.classList.contains('is-no-mic')),true);

    // 6) While flashcard is open, outlet & shortcuts MUST NOT pierce through; Escape closes ONLY flashcard!
    await page.evaluate(()=>document.getElementById('outlet')?.click());
    assert.equal(await page.locator('#playroom').evaluate(el=>el.open),false);
    await page.keyboard.press('Escape');
    await page.locator('#edu-card-veil').waitFor({state:'hidden'});
    assert.equal(await page.locator('#machine').getAttribute('data-mode'),'play');
    assert.equal(await page.locator('#stages').isVisible(),false);

    // 7) Switching bay (#next-bay -> lookout) stops speech & clears prompt during travel
    const cancelsBefore=await page.evaluate(()=>window.__cancels);
    await page.locator('#next-bay').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.stage==='lookout'&&document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    const cancelsAfter=await page.evaluate(()=>window.__cancels);
    assert.ok(cancelsAfter>cancelsBefore,'Expected stopSpeech/cancel on bay switch');
    assert.notEqual(await page.locator('#edu-prompt').getAttribute('data-target'),'fire');

    // Return to menu stops speech & hides prompt
    const cancelsMenuBefore=await page.evaluate(()=>window.__cancels);
    await page.locator('#menu-button').tap();
    await page.locator('#stages').waitFor({state:'visible'});
    assert.ok((await page.evaluate(()=>window.__cancels))>cancelsMenuBefore,'Expected stopSpeech/cancel on menu return');
    assert.equal(await page.locator('#edu-prompt').isVisible(),false);

    // 8) Verify Parent Settings shows「今日待巩固」review chip & JSON import/export UI works end-to-end
    await page.locator('#parent-open').tap();
    await page.locator('#parent-pin').fill('4826');
    await page.locator('#pin-submit').tap();
    await page.locator('#parent-controls').waitFor();
    await page.locator('#edu-review-block').waitFor({state:'visible'});
    assert.match(await page.locator('#edu-review-words').innerText(),/Fire Truck/);
    await page.screenshot({path:path.join(shotsDir,'edu-parent-review.png')});

    // Export current JSON, reset progress, then import backup via file input and verify exact restoration!
    const snapshot=await page.evaluate(()=>localStorage.getItem('toy-park-edu-v1'));
    await page.locator('#edu-reset').tap();
    assert.match(await page.locator('#edu-report-metrics').innerText(),/定向抓中 0 次/);

    // Reject corrupt file first
    await page.locator('#edu-import-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":999}')});
    await page.locator('#edu-io-note.is-error').waitFor({state:'visible'});
    assert.match(await page.locator('#edu-report-metrics').innerText(),/定向抓中 0 次/);

    // Now import valid snapshot
    await page.locator('#edu-import-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(snapshot)});
    await page.waitForFunction(()=>document.querySelector('#edu-report-metrics')?.innerText.includes('定向抓中 1 次'),null,{timeout:5000});
    assert.match(await page.locator('#edu-review-words').innerText(),/Fire Truck/);
    await page.locator('#parent-close').tap();

    assert.deepEqual(errors,[]);
    console.log('PASS M1 hardened suite:',unit.total,'catalog entries, VAD denied/error states, 3D halo attach+dispose, 2-miss 100% guarantee, card modal isolation, bay-switch stopSpeech, and JSON backup round-trip.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
