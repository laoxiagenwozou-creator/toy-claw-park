const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {qaDir,gameHtml}=require('./paths.cjs');
const esbuild=require('esbuild');

// 1) Unit tests: catalog completeness & audio resolver, VAD error classification,
//    4-tier profile modes & export/import schema validation, L2 dual-attribute + Phonics,
//    L1/L2 math question generator, Super Claw quiz generator, and 3D halo GPU dispose.
function runUnitChecks(){
  const out=esbuild.buildSync({
    stdin:{
      contents:`
        import * as THREE from 'three';
        import {POOLS} from './web/library.js';
        import {EDU_CATALOG,resolveEduAudioUrl} from './web/edu/catalog.js';
        import {classifyMicError} from './web/edu/vad.js';
        import {createEduProfile,EDU_STORAGE_KEY,EDU_MODES,EDU_MODE_LIST} from './web/edu/profile.js';
        import {createTargetHalo} from './web/edu/halo.js';
        import {buildL2Instruction,generateMathQuestion,generateSuperQuiz,extractPhonics} from './web/edu/math.js';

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

        // Audio URL resolution: standalone -> null, inline native -> data URI, multi-file native -> relative path
        const audioResolve={
          standalone:resolveEduAudioUrl('fire',{inlinePack:null,voiceBase:null,manifest:{clips:{fire:{file:'fire.m4a'}}}}),
          inline:resolveEduAudioUrl('fire',{inlinePack:{fire:'data:audio/mp4;base64,AAAA'},voiceBase:null,manifest:{clips:{}}}),
          nativeBase:resolveEduAudioUrl('fire',{inlinePack:null,voiceBase:'edu-voices/',manifest:{clips:{fire:{file:'fire.ogg',ogg:'fire.ogg'}}}}),
        };

        // VAD error classification check
        const vadStates={
          notAllowed:classifyMicError({name:'NotAllowedError'}),
          permDenied:classifyMicError({name:'PermissionDeniedError'}),
          notFound:classifyMicError({name:'NotFoundError'}),
          generic:classifyMicError(new Error('boom')),
        };

        // L2 Dual-attribute + Phonics checks
        const l2Fire=buildL2Instruction(EDU_CATALOG.fire);
        const l2Penguin=buildL2Instruction(EDU_CATALOG.snowPenguin);
        const phChick=extractPhonics('chick');

        // Math L1 (1..5) and L2 (<=10) stress checks
        let seed=42;
        const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
        let l1Ok=true,l2Ok=true,sawL1Count=false,sawL1Add=false,sawL2Add=false,sawL2Sub=false;
        for(let i=0;i<60;i++){
          const q1=generateMathQuestion({level:1,pool:['fire','racer'],rng});
          if(q1.op==='count')sawL1Count=true;
          if(q1.op==='add')sawL1Add=true;
          const uniq1=new Set(q1.choices);
          if(q1.answer<1||q1.answer>5||uniq1.size!==3||!uniq1.has(q1.answer))l1Ok=false;

          const q2=generateMathQuestion({level:2,pool:['fire','racer','plane'],rng});
          if(q2.op==='add')sawL2Add=true;
          if(q2.op==='sub')sawL2Sub=true;
          const uniq2=new Set(q2.choices);
          if(q2.answer<1||q2.answer>10||uniq2.size!==3||!uniq2.has(q2.answer))l2Ok=false;
        }
        const sqMath=generateSuperQuiz({mode:EDU_MODES.MATH_L1,pool:['fire','racer'],rng});
        const sqL2=generateSuperQuiz({mode:EDU_MODES.MIX_L2,pool:['fire','racer'],targetKind:'fire',rng:()=>0.1});

        // 4-tier Profile modes + export/import & v1 backward compat check
        const prof=createEduProfile();
        const modeRoundTrips=[];
        for(const m of EDU_MODE_LIST){
          prof.setConfig({mode:m,vad:true});
          modeRoundTrips.push(prof.mode());
        }
        prof.setConfig({mode:EDU_MODES.MIX_L2,vad:true});
        prof.recordExposure('fire');
        prof.recordMiss('fire');
        prof.recordCatch('racer',true);
        prof.recordSpoken('racer');
        prof.recordMathSolved(3);
        prof.recordSuperCharge();
        const exported=prof.exportData();
        const beforeRaw=mem.get(EDU_STORAGE_KEY);

        const bad1=prof.importData('{not-json');
        const bad2=prof.importData(JSON.stringify({version:99,mode:'en-l1',vad:true,totals:{targetHits:0,wrongHits:0,spoken:0},words:{}}));
        const bad3=prof.importData(JSON.stringify({version:1,mode:'bogus',vad:true,totals:{targetHits:0,wrongHits:0,spoken:0},words:{}}));
        const bad4=prof.importData(JSON.stringify({version:1,mode:'en-l1',vad:true,totals:{targetHits:-1,wrongHits:0,spoken:0},words:{}}));
        const untouchedAfterBad=mem.get(EDU_STORAGE_KEY)===beforeRaw;

        // Backward compat with older v3.2.1 JSON (no mathSolved/coinsEarned/superCharged)
        const legacyImport=prof.importData(JSON.stringify({version:1,mode:'en-l1',vad:true,totals:{targetHits:2,wrongHits:0,spoken:1},words:{}}));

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
          total:ids.length,missing,invalid,audioResolve,vadStates,
          l2Fire:{phrase:l2Fire.phrase,letters:l2Fire.phonics.letters,phoneme:l2Fire.phonics.phoneme},
          l2Penguin:l2Penguin.phrase,
          phChick,
          mathChecks:{l1Ok,l2Ok,sawL1Count,sawL1Add,sawL2Add,sawL2Sub,sqMathKind:sqMath.kind,sqL2Kind:sqL2.kind,sqL2Phonics:Boolean(sqL2.phonics)},
          modeRoundTrips,
          badOk:[bad1.ok,bad2.ok,bad3.ok,bad4.ok],untouchedAfterBad,legacyImportOk:legacyImport.ok,
          afterResetHits,importedOk:imported.ok,
          restored:{
            mode:restoredSummary.mode,
            targetHits:restoredSummary.targetHits,wrongHits:restoredSummary.wrongHits,
            spoken:restoredSummary.spoken,mathSolved:restoredSummary.mathSolved,
            coinsEarned:restoredSummary.coinsEarned,superCharged:restoredSummary.superCharged,
            reviewCount:restoredSummary.reviewWords.length,
          },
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
  assert.equal(r.audioResolve.standalone,null);
  assert.equal(r.audioResolve.inline,'data:audio/mp4;base64,AAAA');
  assert.equal(r.audioResolve.nativeBase,'edu-voices/fire.ogg');
  assert.deepEqual(r.vadStates,{notAllowed:'denied',permDenied:'denied',notFound:'error',generic:'error'});
  assert.equal(r.l2Fire.phrase,'fast red fire truck');
  assert.equal(r.l2Fire.letters,'F');
  assert.equal(r.l2Fire.phoneme,'/f/');
  assert.equal(r.l2Penguin,'cute blue penguin');
  assert.equal(r.phChick.letters,'Ch');
  assert.equal(r.mathChecks.l1Ok,true);
  assert.equal(r.mathChecks.l2Ok,true);
  assert.equal(r.mathChecks.sawL1Count,true);
  assert.equal(r.mathChecks.sawL1Add,true);
  assert.equal(r.mathChecks.sawL2Add,true);
  assert.equal(r.mathChecks.sawL2Sub,true);
  assert.equal(r.mathChecks.sqMathKind,'math');
  assert.equal(r.mathChecks.sqL2Kind,'listen');
  assert.equal(r.mathChecks.sqL2Phonics,true);
  assert.deepEqual(r.modeRoundTrips,['off','en-l1','math-l1','mix-l2']);
  assert.deepEqual(r.badOk,[false,false,false,false]);
  assert.equal(r.untouchedAfterBad,true);
  assert.equal(r.legacyImportOk,true);
  assert.equal(r.afterResetHits,0);
  assert.equal(r.importedOk,true);
  assert.equal(r.restored.mode,'mix-l2');
  assert.equal(r.restored.targetHits,1);
  assert.equal(r.restored.mathSolved,1);
  assert.equal(r.restored.coinsEarned,3);
  assert.equal(r.restored.superCharged,1);
  assert.equal(r.halo.attached,true);
  assert.equal(r.halo.haloY,0.025);
  assert.equal(r.halo.disposedGeo,2);
  assert.equal(r.halo.disposedMat,2);
  assert.equal(r.halo.removedAfterClear,true);
  assert.equal(r.halo.activeAfterClear,false);
  return r;
}

async function openParentWithPin(page,pin='4826'){
  await page.locator('#parent-open').tap();
  await page.locator('#parent-pin').fill(pin);
  await page.locator('#pin-submit').tap();
  await page.locator('#parent-controls').waitFor();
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
      // Deterministic Math.random = 0.92: 30% / 55% catch rolls ALWAYS slip,
      // so ONLY 100% guarantee (2-miss halo or Super Claw Charge) succeeds!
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
      Object.defineProperty(navigator,'mediaDevices',{
        value:{
          getUserMedia:async()=>{const err=new Error('denied');err.name='NotAllowedError';throw err;},
        },
        configurable:true,
      });
    });

    await page.goto(pathToFileURL(gameHtml).href);
    await page.locator('.stage-card[data-stage="town"]').waitFor();

    // 2) Pure-play mode (off) keeps ALL edu UI (prompt, card, super-btn) hidden
    await page.locator('.stage-card[data-stage="town"]').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    assert.equal(await page.locator('#edu-prompt').isVisible(),false);
    assert.equal(await page.locator('#edu-super-btn').isVisible(),false);
    assert.equal(await page.locator('#edu-card-veil').isVisible(),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('toy-park-edu-v1')),null);
    await page.locator('#menu-button').tap();
    await page.locator('#stages').waitFor({state:'visible'});

    // 3) Parent Settings: 4 mode pills exist, DOM idempotency = 1, enable en-l1 (30% base catch rate)
    await page.locator('#parent-open').tap();
    await page.locator('#parent-pin').fill('4826');
    await page.locator('#pin-confirm').fill('4826');
    await page.locator('#pin-submit').tap();
    await page.locator('#parent-controls').waitFor();
    assert.equal(await page.locator('#edu-parent-box').count(),1);
    assert.equal(await page.locator('.edu-mode-pill').count(),4);
    await page.locator('.edu-mode-pill[data-edu-mode="en-l1"]').tap();
    await page.locator('#parent-save').tap();
    await page.locator('#parent-settings').waitFor({state:'hidden'});

    // 4) 2-miss -> 3D golden halo + 3rd attempt 100% guarantee + VAD 'denied' + modal isolation
    await page.locator('.stage-card[data-stage="town"]').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    await page.locator('#edu-prompt').waitFor({state:'visible'});
    await page.locator('#edu-super-btn').waitFor({state:'visible'});
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-target'),'fire');

    for(let attempt=1;attempt<=2;attempt++){
      await page.locator('#grab').tap();
      await page.waitForFunction(n=>document.querySelector('#edu-prompt').dataset.missStreak===String(n),attempt,{timeout:20000});
      await page.waitForFunction(()=>!document.querySelector('#grab').disabled,null,{timeout:20000});
    }
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-halo'),'true');

    // Aim at fire truck (pad 0) -> 100% guarantee catches even with Math.random() === 0.92!
    for(const [key,units] of [['ArrowLeft',.71],['ArrowDown',1.85]]){
      await page.keyboard.down(key);await page.waitForTimeout(Math.round(1000*units/2.05));await page.keyboard.up(key);
    }
    await page.locator('#grab').tap();
    await page.locator('#edu-card-veil').waitFor({state:'visible',timeout:25000});
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-halo'),'false');
    await page.waitForFunction(()=>document.querySelector('#edu-vad-bar')?.dataset?.vadState==='denied',null,{timeout:5000});
    assert.equal(await page.locator('#edu-vad-bar').evaluate(el=>el.classList.contains('is-no-mic')),true);

    // Modal isolation: outlet blocked, Escape closes ONLY flashcard
    await page.evaluate(()=>document.getElementById('outlet')?.click());
    assert.equal(await page.locator('#playroom').evaluate(el=>el.open),false);
    await page.keyboard.press('Escape');
    await page.locator('#edu-card-veil').waitFor({state:'hidden'});
    assert.equal(await page.locator('#machine').getAttribute('data-mode'),'play');

    // Bay switch stops speech
    const cancelsBefore=await page.evaluate(()=>window.__cancels);
    await page.locator('#next-bay').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.stage==='lookout'&&document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    assert.ok((await page.evaluate(()=>window.__cancels))>cancelsBefore,'Expected stopSpeech on bay switch');

    await page.locator('#menu-button').tap();
    await page.locator('#stages').waitFor({state:'visible'});

    // 5) Test math-l1 mode HUD (visual dots + portrait visible)
    await openParentWithPin(page);
    await page.locator('.edu-mode-pill[data-edu-mode="math-l1"]').tap();
    await page.locator('#parent-save').tap();
    await page.locator('#parent-settings').waitFor({state:'hidden'});

    await page.locator('.stage-card[data-stage="snow"]').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    await page.locator('#edu-prompt').waitFor({state:'visible'});
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-edu-mode'),'math-l1');
    assert.equal(await page.locator('#edu-prompt-dots').isVisible(),true);
    assert.equal(await page.locator('#edu-hint-chip').isVisible(),true);
    await page.locator('#menu-button').tap();
    await page.locator('#stages').waitFor({state:'visible'});

    // 6) Test mix-l2 mode (dual-attribute instruction + Phonics badge) AND Magic Coin Machine (0 -> +3 coins)
    //    AND Super Claw Charge (quiz -> golden claw -> 100% catch on 1st try -> auto consume)!
    await openParentWithPin(page);
    await page.locator('.edu-mode-pill[data-edu-mode="mix-l2"]').tap();
    // Enable limited coins with 0 coins so Magic Coin Machine triggers immediately!
    await page.locator('#coin-limit').evaluate(el=>{el.checked=true;el.dispatchEvent(new Event('change',{bubbles:true}));});
    await page.locator('#allowance').fill('0');
    await page.locator('#parent-save').tap();
    await page.locator('#parent-settings').waitFor({state:'hidden'});

    await page.locator('.stage-card[data-stage="dino"]').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    await page.locator('#edu-prompt').waitFor({state:'visible'});
    assert.equal(await page.locator('#edu-prompt').getAttribute('data-edu-mode'),'mix-l2');
    assert.equal(await page.locator('#edu-prompt-phonics').isVisible(),true);
    const l2PromptText=await page.locator('#edu-target-word').innerText();
    assert.ok(l2PromptText.trim().split(/\s+/).length>=2,`Expected multi-word L2 instruction, got "${l2PromptText}"`);
    await page.screenshot({path:path.join(shotsDir,'edu-mix-l2-hud.png')});

    // Zero coins in limited mode -> #coin-insert says 魔法赚币, #grab says 去赚币
    assert.equal(await page.locator('#coin-balance').innerText(),'余 0 枚');
    assert.equal(await page.locator('#coin-action').innerText(),'魔法赚币');
    assert.equal(await page.locator('#grab-label').innerText(),'去赚币');

    // Click #coin-insert -> Magic Coin Machine opens with L2 math (<=10) & 3 choices!
    await page.locator('#coin-insert').tap();
    await page.locator('#edu-coin-veil').waitFor({state:'visible'});
    assert.equal(await page.locator('#edu-coin-card').getAttribute('data-level'),'2');
    assert.equal(await page.locator('#edu-coin-choices button').count(),3);
    await page.waitForTimeout(160);
    await page.screenshot({path:path.join(shotsDir,'edu-coin-machine.png')});

    // Tap WRONG choice first -> shakes, stays open, coins stay 0!
    await page.locator('#edu-coin-choices button[data-correct="false"]').first().tap();
    assert.equal(await page.locator('#edu-coin-veil').isVisible(),true);
    assert.equal(await page.locator('#coin-balance').innerText(),'余 0 枚');

    // Tap CORRECT choice -> celebrates, drops coins, closes, and wallet balance becomes 3!
    await page.locator('#edu-coin-choices button[data-correct="true"]').tap();
    await page.locator('#edu-coin-card.is-win').waitFor({state:'visible'});
    await page.locator('#edu-coin-veil').waitFor({state:'hidden',timeout:5000});
    await page.waitForFunction(()=>document.querySelector('#coin-balance')?.innerText==='余 3 枚',null,{timeout:5000});
    assert.equal(await page.locator('#coin-action').innerText(),'投币');

    // 7) Super Claw Charge: tap #edu-super-btn -> solve quiz -> golden claw -> 100% 1st-try catch -> auto-consume!
    await page.locator('#edu-super-btn').tap();
    await page.locator('#edu-super-veil').waitFor({state:'visible'});
    await page.waitForTimeout(160);
    await page.screenshot({path:path.join(shotsDir,'edu-super-quiz.png')});
    await page.locator('#edu-super-choices button[data-correct="true"]').tap();
    await page.locator('#edu-super-veil').waitFor({state:'hidden',timeout:5000});
    assert.equal(await page.locator('#edu-super-btn').getAttribute('data-charged'),'true');
    assert.equal(await page.locator('#grab').evaluate(el=>el.classList.contains('is-super-claw')),true);
    await page.waitForTimeout(160);
    await page.screenshot({path:path.join(shotsDir,'edu-super-claw-3d.png')});

    // Insert 1 coin, aim at pad 0 in dino stage (x=-1.49, z=1.47), grab on 1st try (missStreak=0, Math.random=0.92!)
    // Without Super Claw 100% lock, 30%/55% would ALWAYS slip at Math.random=0.92.
    await page.locator('#coin-insert').tap();
    await page.waitForFunction(()=>document.querySelector('#coin-action')?.innerText==='已投币',null,{timeout:5000});
    for(const [key,units] of [['ArrowLeft',.71],['ArrowDown',1.85]]){
      await page.keyboard.down(key);await page.waitForTimeout(Math.round(1000*units/2.05));await page.keyboard.up(key);
    }
    await page.locator('#grab').tap();
    await page.locator('#edu-card-veil').waitFor({state:'visible',timeout:25000});
    assert.equal(await page.locator('#progress').innerText(),'1');
    // Close catch card & verify Super Claw was automatically consumed!
    await page.keyboard.press('Escape');
    await page.locator('#edu-card-veil').waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.querySelector('#edu-super-btn')?.dataset.charged==='false',null,{timeout:10000});
    assert.equal(await page.locator('#grab').evaluate(el=>el.classList.contains('is-super-claw')),false);
    // Balance went from 3 -> 2 coins
    assert.equal(await page.locator('#coin-balance').innerText(),'余 2 枚');

    await page.locator('#menu-button').tap();
    await page.locator('#stages').waitFor({state:'visible'});

    // 8) Verify Parent Settings metrics (mathSolved >= 1) + JSON backup round-trip
    await openParentWithPin(page);
    await page.locator('#edu-review-block').waitFor({state:'visible'});
    assert.match(await page.locator('#edu-report-metrics').innerText(),/数学过关 [1-9]\d* 题/);
    await page.screenshot({path:path.join(shotsDir,'edu-parent-4modes.png')});

    const snapshot=await page.evaluate(()=>localStorage.getItem('toy-park-edu-v1'));
    await page.locator('#edu-reset').tap();
    assert.match(await page.locator('#edu-report-metrics').innerText(),/定向抓中 0 次/);
    await page.locator('#edu-import-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":999}')});
    await page.locator('#edu-io-note.is-error').waitFor({state:'visible'});
    await page.locator('#edu-import-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(snapshot)});
    await page.waitForFunction(()=>/数学过关 [1-9]\d* 题/.test(document.querySelector('#edu-report-metrics')?.innerText||''),null,{timeout:5000});
    await page.locator('#parent-close').tap();

    assert.deepEqual(errors,[]);
    console.log('PASS Education Final Suite:',unit.total,'toys, 4-tier modes, L2 dual-attribute + Phonics, Magic Coin Machine (+3 coins), Super Claw 100% + auto-consume, 3D halo, VAD denied, modal isolation & JSON backup.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
