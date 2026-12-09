import {separateShoal} from './shoal.js';
import {SPECIES, SPOTS} from './species.js';
import {LURE_Z,windowSize} from './water-space.js';
import {spawnSwimmer,patrol,steerTo,feedSwimmer,approachBait,mouthPosition,separation} from './swimming.js';

const SAVE_KEY = 'pocket-fish-3d.collection.v1';
const clamp = (n, lo=0, hi=1) => Math.max(lo, Math.min(hi, n));
const randIn = (rng, lo, hi) => lo + (hi-lo)*rng();
const DISTRICTS = [
  ['koi','goldfish','koi','goldfish','koi','koi','turtle','goldfish'],
  ['trout','bass','trout','crab','bass','trout','bass','trout'],
  ['clownfish','butterflyfish','sea_turtle','clownfish','manta','butterflyfish','clownfish','butterflyfish'],
  ['lanternfish','jellyfish','tuna','jellyfish','tuna','lanternfish','jellyfish','lanternfish'],
];
const MOORINGS = [[-.25,-.18],[.48,-.52],[.24,.2],[-.48,.35],[-.70,-.5],[.68,.38],[-.68,.62],[.12,-.65]];
// Far-bank fish may swim beyond the glass edge. The oblique view still sees
// that water, and a falling lure near the far bank can draw fish back in.
const farBanks=[
  {1:[.40,-.84],2:[.06,-1.23]},
  {1:[.33,-.84],2:[-.10,-1.21]},
  {1:[.04,-1.23],3:[-.47,-.84]},
  {0:[-.09,-1.23],1:[.42,-.85]},
];
const activeBait = new Set(['wait','nibble','bite']);

function storedCollection(storage) {
  try {
    const list = JSON.parse(storage?.getItem(SAVE_KEY) || '[]');
    return Array.isArray(list) ? list.filter(c=>c && SPECIES[c.speciesId] &&
      Number.isFinite(c.weight) && Number.isFinite(c.length) && typeof c.id === 'string') : [];
  } catch { return []; }
}

/** Simulated strain seeks a moving equilibrium; the line has a little elasticity.
 * A long unloaded or overloaded interval costs the fish, so brief pulses are safe. */
export function fightStep(f, dt, {x=0,y=0,reel=0}, strength=0.5) {
  const counter = clamp(-x*f.runX) + Math.max(0,y)*0.18;
  const mismatch = Math.max(0,x*f.runX);
  const burst = Math.abs(f.runX);
  const load = 0.07 + 0.28*burst + 0.8*reel + strength*0.09 + 0.12*mismatch
    + 0.11*(f.leap || 0) - 0.14*counter;
  f.tension = clamp(f.tension + (load-f.tension)*(1-Math.exp(-2.0*dt)),0,1.15);
  f.highTime = f.tension > 0.9 ? f.highTime + dt : Math.max(0,f.highTime-2*dt);
  f.lowTime = f.tension < 0.25 ? f.lowTime + dt : Math.max(0,f.lowTime-2*dt);
  const safe = f.tension>=0.25 && f.tension<=0.90;
  f.progress = clamp(f.progress + ((safe ? reel*(0.115+0.087*counter)/(0.85+0.4*strength) : 0)
    - (1-reel)*burst*0.023)*dt);
  if (f.highTime > 1.05) return 'break';
  if (f.lowTime > 1.65) return 'slack';
  return f.progress>=1 ? 'land' : null;
}

export function createGame(options={}) {
  const {rng=Math.random, onEvent=()=>{}} = options;
  let storage = options.storage;
  if (storage===undefined) { try { storage = globalThis.localStorage; } catch {} }
  const collection = storedCollection(storage);
  let bounds=windowSize(1600,840);
  function setViewport(width,height){
    if(width>0 && height>0){
      bounds=windowSize(width,height);
      separateShoal(state.fish,bounds,0,hooked);
    }
  }
  const state = {
    spot:0, phase:'aim', phaseTime:0, elapsed:0, depth:1, aim:{x:0,y:0}, lure:{x:0,y:0,z:0},
    rodX:0, rodY:0, charge:0, castProgress:0, castDuration:0.8, targetId:null, fish:[],
    tension:0, progress:0, runX:0, dive:0, leap:0, lowTime:0, highTime:0,
    twitchAmount:0, feedTime:100, collection, catch:null, lossReason:'', saveFailed:false,
  };
  let serial=0, castAge=0, hooked=null, impulseX=0, impulseY=0, risingForLeap=false, jumpStartZ=0;
  let nextBurst=0, leapAt=-10, surgeX=0, surgeDive=0, nibbleDuration=0, lastPulse=0, lastClick=0;
  let biteDelay=0, attraction=0, destination={x:0,y:0};
  const event = (name, payload={})=>onEvent(name,payload);
  function phase(name) {
    state.phase=name;
    state.phaseTime=0;
    event('phase',{phase:name});
  }
  let avoidTime=0,neighborOffset=0;
  function settle(){
    for(let i=0;i<3;i++)separateShoal(state.fish,bounds,0);
    avoidTime=0;
  }
  function populate() {
    const ids=[...DISTRICTS[state.spot]];
    if (state.spot===3 && rng()<0.14) ids[2]='shark';
    state.fish=ids.map((id,i)=>spawnSwimmer('s'+(++serial),id,farBanks[state.spot][i] || MOORINGS[i],i,rng,bounds,i===4));
    settle();
  }
  function reset() {
    hooked=null;
    Object.assign(state,{targetId:null,charge:0,tension:0,progress:0,lowTime:0,highTime:0,
      dive:0,leap:0,runX:0,castProgress:0,twitchAmount:0,lossReason:''});
    state.lure={...state.aim,z:0};
    phase('aim');
  }
  function setSpot(index) {
    if (!Number.isInteger(index)) return;
    state.spot=((index%SPOTS.length)+SPOTS.length)%SPOTS.length;
    state.aim={x:0,y:0};
    populate(); reset();
    event('spot',{index:state.spot});
  }
  function setAim(x,y) {
    if (!Number.isFinite(x)||!Number.isFinite(y)) return;
    if (state.phase==='aim'||state.phase==='charging') {
      state.aim.x=clamp(x,-0.94,0.94); state.aim.y=clamp(y,-0.90,0.9);
    }
  }
  function freeFish() { state.targetId=null; hooked=null; attraction=0; }
  function lose(reason) {
    freeFish(); state.lossReason=reason;
    phase('lost'); event('loss',{reason});
  }
  function saveCatch() {
    const species=SPECIES[hooked.speciesId];
    const quantile=clamp((hooked.scale-0.86)/0.34*0.78 + rng()*0.22);
    const weight=Number((species.weights[0]+(species.weights[1]-species.weights[0])*quantile**1.5).toFixed(3));
    const length=Number((species.lengths[0]+(species.lengths[1]-species.lengths[0])*quantile).toFixed(1));
    const record={id:globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+(++serial)+'-'+rng().toString(36).slice(2),
      speciesId:species.id,weight,length,depth:hooked.depth,stars:species.stars,spot:state.spot,caughtAt:Date.now(),
      newRecord:!state.collection.some(c=>c.speciesId===species.id && c.weight>=weight)};
    state.collection.push(record); state.catch=record;
    try { storage?.setItem(SAVE_KEY,JSON.stringify(state.collection)); }
    catch { state.saveFailed=true; event('saveError'); }
    phase('caught'); event('catch',record);
  }
  function openTank() {
    if (state.phase==='aquarium') {setSpot(state.spot); return;}
    freeFish(); state.feedTime=100;
    state.fish=state.collection.map((c,i)=>{
      const anchor=MOORINGS[i%MOORINGS.length].map(n=>n+randIn(rng,-0.09,0.09));
      const fish=spawnSwimmer(c.id,c.speciesId,anchor,i,rng,bounds);
      const band=Number.isInteger(c.depth) && c.depth>=0 && c.depth<3 ? c.depth : SPECIES[c.speciesId].depth;
      const shift=LURE_Z[band]-LURE_Z[fish.depth];
      fish.depth=band;fish.homeZ+=shift;fish.z+=shift;
      fish.scale=0.83+0.36*Math.sqrt(c.weight/SPECIES[c.speciesId].maxWeight);
      return fish;
    });
    settle();phase('aquarium');
  }
  function release() {
    const reach=0.75+state.charge*0.25;
    destination={x:0.30+(state.aim.x-0.30)*reach,y:0.80+(state.aim.y-0.80)*reach};
    state.lure={x:0.30,y:0.80,z:0}; state.castDuration=0.65+state.charge*0.45;
    castAge=0; attraction=0; biteDelay=randIn(rng,0.68,1.25);
    state.castProgress=0; phase('cast'); event('cast',{charge:state.charge});
  }
  function action(type) {
    const p=state.phase;
    if (type==='cancelCharge') {if(p==='charging') reset();return;}
    if (type==='prev'||type==='next') {setSpot(state.spot+(type==='prev'?-1:1));return;}
    if (type==='aquarium') {openTank(); return;}
    if (p==='aquarium') {
      if (type==='back') openTank();
      if (['feed','primaryDown','twitch'].includes(type) && state.feedTime>1) {
        state.feedTime=0; event('feed');
      }
      return;
    }
    if (type==='back') {if(p!=='aim') reset();return;}
    if (type==='depth' && ['aim','charging',...activeBait].includes(p)) {
      state.depth=(state.depth+1)%3;
      if (activeBait.has(p)) {freeFish(); state.twitchAmount=0.5; phase('wait');}
      event('depth',{depth:state.depth}); return;
    }
    if (type==='twitch' && activeBait.has(p)) {
      if (state.twitchAmount>0.8) return;
      state.twitchAmount=1; attraction+=0.35; event('twitch');return;
    }
    if (type==='primaryUp' && p==='charging') {release();return;}
    if (type!=='primaryDown') return;
    if (p==='aim') {state.charge=0; phase('charging'); return;}
    if (p==='caught'||p==='lost') {reset();return;}
    if (p==='nibble'||p==='wait') {lose('early');return;}
    if (p==='bite' && hooked) {
      Object.assign(state,{tension:0.5,progress:0.04,highTime:0,lowTime:0});
      leapAt=-10; nextBurst=0; lastPulse=0; lastClick=0;
      risingForLeap=false;impulseX=impulseY=0;
      state.leap=0; phase('fight'); event('hook',{speciesId:hooked.speciesId});
    }
  }
  function interest(dt) {
    const lure=state.lure,targetZ=LURE_Z[state.depth]+state.twitchAmount*.35;
    const descent=3.2*dt;
    lure.z+=clamp(targetZ-lure.z,-descent,descent);
    // Wait until the sinking lure actually arrives in the chosen habitat.
    if(!hooked && Math.abs(lure.z-targetZ)>.85)return;
    if (!hooked) {
      let best=Infinity;
      for (const f of state.fish) {
        if (f.depth!==state.depth) continue;
        const d=separation(mouthPosition(f,bounds),lure,bounds);
        if (d<best) {best=d; hooked=f;}
      }
      if (!hooked) return;
      state.targetId=hooked.id;
    }
    const gap=approachBait(hooked,lure,dt,2.5+1.4*state.twitchAmount,bounds);
    if (gap<.23) attraction+=dt;
    if (state.phase==='wait' && gap<.23 && attraction>biteDelay) {
      nibbleDuration=randIn(rng,0.72,1.40);
      phase('nibble'); event('nibble');
    }
    if (state.phase==='nibble' && state.phaseTime>=nibbleDuration) {phase('bite'); event('bite');}
    if (state.phase==='bite' && state.phaseTime>=1.45) lose('missed');
  }
  function fight(dt,input) {
    const t=state.phaseTime, strength=SPECIES[hooked.speciesId].stars/5;
    if (t>=nextBurst) {
      surgeX=(rng()>0.5?1:-1)*randIn(rng,0.60,1);
      surgeDive=randIn(rng,0.2,0.95);
      nextBurst=t+randIn(rng,2.0,3.3);
      if (t>1.8 && t-leapAt>3 && rng()<0.48 && !['crab','turtle','jellyfish','sea_turtle'].includes(hooked.speciesId)) {
        risingForLeap=true;
      }
    }
    const rush=0.66+0.34*Math.sin(t*1.7);
    state.runX+=(surgeX*rush-state.runX)*(1-Math.exp(-2.9*dt));
    if(risingForLeap && hooked.z>=-.36){
      risingForLeap=false;leapAt=t;jumpStartZ=hooked.z;event('leap');
    }
    const flightTime=t-leapAt;
    const airborne=flightTime<.92;
    const arc=airborne?4*(flightTime/.92)*(1-flightTime/.92):0;
    state.leap=arc;
    state.dive=clamp(surgeDive*(0.5+0.5*Math.sin(t*2))-state.leap);
    const result=fightStep(state,dt,input,strength);
    impulseX+=(state.runX*0.42+input.x*0.14-impulseX)*(1-Math.exp(-1.35*dt));
    impulseY+=(state.dive*0.16-impulseY)*(1-Math.exp(-1.45*dt));
    const x=destination.x*(1-state.progress)+impulseX+state.progress*0.18;
    const y=destination.y*(1-state.progress)+state.progress*0.68+impulseY;
    const submerged=-.55+(LURE_Z[hooked.depth]+.55)*(1-state.progress)-state.dive*.85;
    const z=risingForLeap ? .1 : airborne ? jumpStartZ+1.55*arc : submerged;
    if(airborne){
      // The tail launch supplies an impulse. Integrate its ballistic arc
      // exactly so even a bottom-dwelling hooked fish visibly clears the water.
      hooked.vz=1.55*4/.92*(1-2*flightTime/.92);
      hooked.z=z-hooked.vz*dt;
    }
    steerTo(hooked,{x:clamp(x,-.94,.94),y:clamp(y,-.88,.92),z},dt,6.7,bounds);
    state.lure=mouthPosition(hooked,bounds);
    if (state.tension>0.74 && t-lastPulse>0.30) {event('tension',{intensity:clamp(state.tension)});lastPulse=t;}
    if (input.reel>0.12 && t-lastClick>0.19-0.11*input.reel) {event('reel',{intensity:input.reel});lastClick=t;}
    if (result==='land') saveCatch(); else if (result) lose(result);
  }
  function step(dt,input) {
    state.phaseTime+=dt; state.elapsed+=dt; state.feedTime+=dt;
    const p=state.phase;
    state.twitchAmount=Math.max(0,state.twitchAmount-1.7*dt);
    state.rodX+=(input.x-state.rodX)*(1-Math.exp(-10*dt));
    state.rodY+=(input.y-state.rodY)*(1-Math.exp(-10*dt));
    for(const f of state.fish){
      if(f===hooked)continue;
      if(p==='aquarium' && state.feedTime<5)feedSwimmer(f,dt,state.feedTime,bounds);
      else patrol(f,dt,bounds);
    }
    if (p==='aim'||p==='charging') {
      setAim(state.aim.x+input.x*0.72*dt,state.aim.y+input.y*0.72*dt);
      state.lure={...state.aim,z:0};
      if (p==='charging') state.charge=clamp(state.phaseTime/1.15);
    } else if (p==='cast') {
      castAge+=dt; state.castProgress=clamp(castAge/state.castDuration);
      const s=state.castProgress;
      state.lure.x=0.30+(destination.x-0.30)*s; state.lure.y=0.80+(destination.y-0.80)*s;
      state.lure.z=Math.sin(s*Math.PI)*2.55;
      if (s>=1) {phase('wait'); event('splash',{...state.lure});}
    } else if(activeBait.has(p)) interest(dt);
    else if(p==='fight') fight(dt,input);
    avoidTime+=dt;
    if(avoidTime>=1/30){
      separateShoal(state.fish,bounds,avoidTime,hooked,++neighborOffset);
      avoidTime=0;
    }
  }
  function tick(delta, input={}) {
    if (!Number.isFinite(delta)||delta<=0) return;
    // Bound catch-up across a suspended tab. Integrate small steps at low frame rates.
    const dt=Math.min(delta,0.15), count=Math.ceil(dt*60);
    const axes={x:clamp(input.x||0,-1,1),y:clamp(input.y||0,-1,1),reel:clamp(input.reel||0)};
    for(let i=0;i<count;i++) step(dt/count,axes);
  }
  populate();
  return {state,tick,action,setAim,setSpot,setViewport};
}
