const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {qaDir,gameHtml}=require('./paths.cjs');
const esbuild=require('esbuild');

// 1) Static catalog completeness audit across all 316 PRIZES
function checkCatalog(){
  const out=esbuild.buildSync({
    stdin:{
      contents:`
        import {PRIZES,POOLS} from './web/library.js';
        import {EDU_CATALOG} from './web/edu/catalog.js';
        const ids=Object.values(POOLS).flat();
        const missing=ids.filter(id=>!EDU_CATALOG[id]);
        const invalid=ids.filter(id=>{
          const m=EDU_CATALOG[id];
          return !m||!m.en||!m.zh||!m.color||!m.category||!m.phrase||![1,2,3].includes(m.level)||m.audio!==null;
        });
        console.log(JSON.stringify({total:ids.length,catalogSize:Object.keys(EDU_CATALOG).length,missing,invalid}));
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
  const res=JSON.parse(captured);
  assert.equal(res.total,316);
  assert.deepEqual(res.missing,[]);
  assert.deepEqual(res.invalid,[]);
  return res;
}

(async()=>{
  const cat=checkCatalog();
  const shotsDir=process.env.EDU_SHOTS_DIR||qaDir;
  fs.mkdirSync(shotsDir,{recursive:true});

  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1180,height:820},offline:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.addInitScript(()=>{
      window.__spoken=[];
      const fakeSynth={
        getVoices:()=>[{name:'Samantha',lang:'en-US',localService:true}],
        cancel(){},
        speak(u){
          window.__spoken.push({text:u.text,lang:u.lang,rate:u.rate,pitch:u.pitch});
          setTimeout(()=>{try{u.onend?.();}catch{}},40);
        },
      };
      Object.defineProperty(window,'speechSynthesis',{value:fakeSynth,configurable:true});
      window.SpeechSynthesisUtterance=class{
        constructor(t){this.text=t;this.lang='';this.rate=1;this.pitch=1;this.voice=null;}
      };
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

    // 3) Enable English L1 in Parent Settings (PIN isolated in wallet.js IndexedDB)
    await page.locator('#parent-open').tap();
    await page.locator('#parent-pin').fill('4826');
    await page.locator('#pin-confirm').fill('4826');
    await page.locator('#pin-submit').tap();
    await page.locator('#parent-controls').waitFor();
    await page.locator('#catch-percent').press('End');
    await page.locator('.edu-mode-pill[data-edu-mode="en-l1"]').tap();
    await page.waitForTimeout(100);
    await page.screenshot({path:path.join(shotsDir,'edu-parent.png')});
    await page.locator('#parent-save').tap();
    await page.locator('#parent-settings').waitFor({state:'hidden'});

    const eduSaved=await page.evaluate(()=>JSON.parse(localStorage.getItem('toy-park-edu-v1')));
    assert.equal(eduSaved.mode,'en-l1');
    assert.equal(eduSaved.vad,true);

    // 4) Reload & verify persistence + enter town stage
    await page.reload();
    await page.locator('.stage-card[data-stage="town"]').waitFor();
    await page.locator('.stage-card[data-stage="town"]').tap();
    await page.waitForFunction(()=>document.querySelector('#machine').dataset.mode==='play',null,{timeout:30000});
    await page.locator('#edu-prompt').waitFor({state:'visible'});
    const firstWord=await page.locator('#edu-target-word').innerText();
    assert.ok(firstWord.length>1,'Expected non-empty English target word');
    await page.waitForTimeout(450);
    const spokenCount=await page.evaluate(()=>window.__spoken.length);
    assert.ok(spokenCount>=1,'Expected English target prompt to be spoken');
    const firstUtter=await page.evaluate(()=>window.__spoken[0]);
    assert.equal(firstUtter.lang,'en-US');
    assert.equal(firstUtter.rate,0.88);
    await page.screenshot({path:path.join(shotsDir,'edu-prompt.png')});

    // 5) Test hint & skip target buttons
    await page.locator('#edu-hint-btn').tap();
    await page.locator('#edu-hint-chip').waitFor({state:'visible'});
    await page.screenshot({path:path.join(shotsDir,'edu-hint.png')});
    await page.locator('#edu-skip-btn').tap();
    const nextWord=await page.locator('#edu-target-word').innerText();
    assert.notEqual(nextWord,firstWord,'Skip button should switch target toy');

    // 6) Real claw catch on town (fire truck at pad 0: x=-1.49, z=1.47) -> 3s flashcard + cheer!
    for(const [key,units] of [['ArrowLeft',.71],['ArrowDown',1.85]]){
      await page.keyboard.down(key);await page.waitForTimeout(Math.round(1000*units/2.05));await page.keyboard.up(key);
    }
    await page.locator('#grab').tap();
    await page.locator('#edu-card-veil').waitFor({state:'visible',timeout:25000});
    await page.waitForTimeout(160);
    await page.screenshot({path:path.join(shotsDir,'edu-card.png')});

    // Click follow-along cheer button ("我也读啦！")
    await page.locator('#edu-card-cheer').tap();
    await page.waitForTimeout(160);
    assert.equal(await page.locator('#edu-card').evaluate(el=>el.classList.contains('is-celebrate')),true);
    await page.screenshot({path:path.join(shotsDir,'edu-celebrate.png')});

    // Wait for auto-dismiss or click close
    await page.locator('#edu-card-close').tap();
    await page.locator('#edu-card-veil').waitFor({state:'hidden'});

    const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('toy-park-edu-v1')));
    assert.equal(after.totals.spoken,1);
    assert.ok(after.totals.targetHits+after.totals.wrongHits>=1);

    // 7) Verify Parent Report shows learned word & PIN still works
    await page.locator('#menu-button').tap();
    await page.locator('#parent-open').tap();
    await page.locator('#parent-pin').fill('4826');
    await page.locator('#pin-submit').tap();
    await page.locator('#parent-controls').waitFor();
    const metricsText=await page.locator('#edu-report-metrics').innerText();
    assert.match(metricsText,/开口跟读 1 次/);
    await page.locator('#parent-close').tap();

    assert.deepEqual(errors,[]);
    console.log('PASS M1 edu engine:',cat.total,'catalog entries, pure-play off, parent isolation, English prompt/hint/skip, 3s catch flashcard, follow-along cheer, and parent report.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
