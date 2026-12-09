import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame, fightStep} from '../web/game.js';
import {separateShoal} from '../web/shoal.js';
import {SPECIES,SPOTS} from '../web/species.js';
import {LURE_Z,REFUGE,windowSize} from '../web/water-space.js';
import {mouthPosition,separation} from '../web/swimming.js';

function fixture(seed=343,storage) {
  const events=[];
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const g=createGame({rng,storage,onEvent:(name,payload)=>events.push([name,payload])});
  return {g,s:g.state,events};
}
function advance(g,seconds,controls={}) {
  for(let i=0;i<Math.round(seconds*60);i++) g.tick(1/60,controls);
}
function until(g,target,limit=20) {
  for(let i=0;i<limit*60 && g.state.phase!==target;i++) g.tick(1/60);
  assert.equal(g.state.phase,target);
}
function cast(g,charge=0.65) {
  g.action('primaryDown'); advance(g,charge); g.action('primaryUp'); until(g,'wait');
}
function land(g) {
  until(g,'bite');g.action('primaryDown');
  for(let i=0;i<2400 && g.state.phase==='fight';i++) {
    g.tick(1/60,{x:-Math.sign(g.state.runX),reel:g.state.tension>0.74?0.24:0.67});
  }
  assert.equal(g.state.phase,'caught');
}

test('the charged cast flies over time, lands once and stays within the selected area',()=>{
  const {g,s,events}=fixture();
  g.setAim(.42,-.65);
  g.action('primaryDown');advance(g,1.3);
  assert.equal(s.charge,1);g.action('primaryUp');advance(g,0.28);
  assert.equal(s.phase,'cast');assert.ok(s.castProgress>0 && s.castProgress<1);
  until(g,'wait');assert.ok(Math.abs(s.lure.x-.42)<1e-6);
  assert.ok(Math.abs(s.lure.y+.65)<1e-6);
  assert.equal(events.filter(([e])=>e==='splash').length,1);
});
test('a fish in the selected layer swims to the lure, tests it, then commits for a limited window',()=>{
  const {g,s,events}=fixture();
  g.action('depth');assert.equal(s.depth,2);cast(g);
  until(g,'nibble');const f=s.fish.find(f=>f.id===s.targetId);
  assert.equal(f.depth,2);
  const bounds=windowSize(1600,840);
  assert.ok(separation(mouthPosition(f,bounds),s.lure,bounds)<.24,'snout must reach the hook in all three dimensions');
  assert.ok(Math.abs(s.lure.z-LURE_Z[2])<.02,'the hook must sink before a deep fish tests it');
  until(g,'bite');until(g,'lost',2);assert.equal(s.lossReason,'missed');
  assert.deepEqual(events.map(([e])=>e).filter(e=>['nibble','bite','loss'].includes(e)),['nibble','bite','loss']);
});
test('switching bait layer attracts a new fish, premature strikes cost the bite and back recasts cleanly',()=>{
  const {g,s}=fixture();cast(g);
  until(g,'nibble');const initial=s.targetId;g.action('depth');g.action('twitch');
  until(g,'nibble');assert.notEqual(s.targetId,initial);
  g.action('primaryDown');assert.equal(s.lossReason,'early');
  g.action('back');assert.equal(s.phase,'aim');assert.equal(s.targetId,null);
});
test('continuous overload breaks line, prolonged slack sheds hook and reversing the rod reduces strain',()=>{
  const base={runX:1,tension:.6,progress:.18,leap:0,highTime:0,lowTime:0};
  const high={...base},low={...base,runX:0},correct={...base},wrong={...base};
  let highEnd,lowEnd;
  for(let i=0;i<240;i++) {
    highEnd ||=fightStep(high,1/60,{reel:1,x:1});
    lowEnd ||=fightStep(low,1/60,{reel:0});
    fightStep(correct,1/60,{reel:.56,x:-1});
    fightStep(wrong,1/60,{reel:.56,x:1});
  }
  assert.equal(highEnd,'break');assert.equal(lowEnd,'slack');
  assert.ok(correct.tension<wrong.tension);assert.ok(correct.progress>wrong.progress);
});
test('landing stores one real specimen, preserves its record, and restores a feedable aquarium',()=>{
  let value=null;
  const storage={getItem:()=>value,setItem:(_key,v)=>{value=v;}};
  const {g,s,events}=fixture(12,storage); cast(g); land(g);
  assert.equal(events.filter(([e])=>e==='catch').length,1);
  assert.equal(s.collection.length,1); assert.equal(s.catch.newRecord,true);
  const fish=SPECIES[s.catch.speciesId];
  assert.ok(s.catch.weight>=fish.minWeight && s.catch.weight<=fish.maxWeight);
  assert.ok(s.catch.length>=fish.lengths[0] && s.catch.length<=fish.lengths[1]);
  advance(g,3,{reel:1});assert.equal(s.collection.length,1);
  const other=fixture(99,storage);other.g.action('aquarium');
  assert.equal(other.s.fish[0].id,s.catch.id);
  const originalX=other.s.fish[0].x;
  other.g.action('feed');advance(other.g,1.2);assert.ok(other.s.feedTime<1.22);
  assert.notEqual(other.s.fish[0].x,originalX);other.g.action('back');assert.equal(other.s.phase,'aim');
});
test('all sites and layers offer catchable wildlife and changing grounds releases the previous target',()=>{
  const {g,s}=fixture();
  for(let i=0;i<4;i++) {
    g.setSpot(i);
    assert.deepEqual(new Set(s.fish.map(f=>f.depth)), new Set([0,1,2]));
    assert.ok(s.fish.every(f=>SPOTS[i].species.includes(f.speciesId)));
    cast(g);until(g,'nibble');g.action('next');assert.equal(s.phase,'aim');assert.equal(s.targetId,null);
  }
});
test('damaged local storage does not interrupt fishing',()=>{
  const {g,s,events}=fixture(22,{getItem:()=>'{',setItem:()=>{throw Error('quota');}});
  cast(g);land(g);assert.equal(s.catch.newRecord,true);assert.equal(s.saveFailed,true);
  assert.ok(events.some(([e])=>e==='saveError'));
});

test('disconnecting a controller while charging returns to aim without releasing a cast',()=>{
  const {g,s,events}=fixture();
  g.action('primaryDown');advance(g,0.5);g.action('cancelCharge');g.action('primaryUp');
  assert.equal(s.phase,'aim');assert.equal(s.charge,0);assert.ok(!events.some(([e])=>e==='cast'));
});

test('each water has shallow swimmers, suspended fish and a resident under the overhang',()=>{
  for(let spot=0;spot<4;spot++){
    const {g,s}=fixture(197);g.setSpot(spot);
    const resident=s.fish[4];
    assert.ok(separation(resident,REFUGE,windowSize(1600,840))<1e-6);
    assert.equal(resident.depth,2);
    const z=s.fish.map(f=>f.z);
    assert.ok(Math.max(...z)>-2 && Math.min(...z)<-5.8);
    if(spot===0){
      const koi=s.fish.filter(f=>f.speciesId==='koi');
      assert.equal(new Set(koi.map(f=>f.depth)).size,3);
    }
    const start=s.fish.map(f=>({...f}));advance(g,4.7);
    assert.ok(s.fish.filter((f,i)=>Math.abs(f.z-start[i].z)>.1).length>=4);
    assert.ok(s.fish.some(f=>f.vz>.035) && s.fish.some(f=>f.vz<-.035));
    assert.ok(Math.max(...s.fish.map(f=>f.pitch))-Math.min(...s.fish.map(f=>f.pitch))>.45);
  }
});

test('a deep aquarium fish rises through the water to feed and returns to its natural route',()=>{
  const storage={getItem:()=>JSON.stringify([{id:'manta-1',speciesId:'manta',depth:2,weight:80,length:130}])};
  const {g,s}=fixture(923,storage);g.setViewport(1320,860);g.action('aquarium');
  const f=s.fish[0],initial=f.z;
  g.action('feed');advance(g,3.7);
  assert.ok(f.z>initial+2.5 && f.z> -1.5);
  advance(g,11);assert.ok(f.z<-4);
});

test('fish approach a lure using the same world distances on wide and narrow windows',()=>{
  for(const [width,height] of [[430,850],[1960,710]]){
    const bounds=windowSize(width,height);
    const {g,s}=fixture(88);g.setViewport(width,height);g.setSpot(2);
    g.setAim(.77,-.54);cast(g);until(g,'nibble');
    const f=s.fish.find(f=>f.id===s.targetId);
    assert.ok(separation(mouthPosition(f,bounds),s.lure,bounds)<.24);
    assert.ok(Number.isFinite(f.pitch) && Number.isFinite(f.bank));
  }
});

test('a low-frame-rate player can draw the refuge koi to a deep lure, land it and see its jump',()=>{
  const {g,s}=fixture(26);
  g.setViewport(1194,834);g.setSpot(0);g.action('depth');g.setAim(REFUGE.x,REFUGE.y);
  g.action('primaryDown');
  for(let k=0;k<15;k++)g.tick(1/12);
  g.action('primaryUp');
  for(let k=0;k<400 && s.phase!=='bite';k++)g.tick(1/12);
  const resident=s.fish[4];
  assert.equal(s.targetId,resident.id);assert.equal(s.phase,'bite');
  g.action('primaryDown');
  let peak=resident.z;
  for(let k=0;k<500 && s.phase==='fight';k++){
    g.tick(1/12,{x:-Math.sign(s.runX),reel:s.tension>.74?.25:.68});
    peak=Math.max(peak,resident.z);
  }
  assert.equal(s.phase,'caught');assert.equal(s.catch.depth,2);
  assert.ok(peak>.25,'tail launch must take the actual hooked fish above the surface');
});

test('same-depth fish make room while the fish committed to the bait stays on course',()=>{
  const bounds=windowSize(1400,800);
  const a={id:'a',speciesId:'goldfish',x:.1,y:.2,z:-1,heading:1.1,pitch:.03,vx:.13,vy:0,scale:1};
  const b={...a,id:'b',heading:-1}, upper={...a,id:'upper',z:-.5};
  const lower={...upper,id:'lower',z:-4.5};
  const original={...a},upperStart={...upper},lowerStart={...lower};
  for(let i=0;i<40;i++)separateShoal([a,b],bounds,1/30,a);
  assert.deepEqual(a,original,'an attracted or hooked swimmer keeps its precise position');
  assert.ok(separation(a,b,bounds)>.45,'intersecting fish separate their bodies');
  separateShoal([upper,lower],bounds,1/30);
  assert.deepEqual(upper,upperStart);assert.deepEqual(lower,lowerStart);
});
