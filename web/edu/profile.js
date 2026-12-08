import {EDU_CATALOG} from './catalog.js';

export const EDU_STORAGE_KEY='toy-park-edu-v1';
export const EDU_MODES={OFF:'off',EN_L1:'en-l1'};

function fresh(){
  return {
    version:1,
    mode:EDU_MODES.OFF,
    vad:true,
    words:{},
    totals:{targetHits:0,wrongHits:0,spoken:0},
  };
}

function sanitize(raw){
  const base=fresh();
  if(!raw||typeof raw!=='object')return base;
  if(raw.mode===EDU_MODES.EN_L1)base.mode=EDU_MODES.EN_L1;
  if(typeof raw.vad==='boolean')base.vad=raw.vad;
  if(raw.totals&&typeof raw.totals==='object'){
    for(const k of ['targetHits','wrongHits','spoken']){
      const n=raw.totals[k];
      if(Number.isSafeInteger(n)&&n>=0)base.totals[k]=n;
    }
  }
  if(raw.words&&typeof raw.words==='object'){
    for(const [id,entry] of Object.entries(raw.words)){
      if(!entry||typeof entry!=='object')continue;
      base.words[id]={
        exposures:Math.max(0,Number(entry.exposures)||0),
        targetHits:Math.max(0,Number(entry.targetHits)||0),
        wrongHits:Math.max(0,Number(entry.wrongHits)||0),
        spoken:Math.max(0,Number(entry.spoken)||0),
        lastAt:Math.max(0,Number(entry.lastAt)||0),
      };
    }
  }
  return base;
}

export function createEduProfile(){
  let data=load();

  function load(){
    try{
      const raw=localStorage.getItem(EDU_STORAGE_KEY);
      return raw?sanitize(JSON.parse(raw)):fresh();
    }catch{return fresh();}
  }
  function save(){
    try{localStorage.setItem(EDU_STORAGE_KEY,JSON.stringify(data));}catch{/* Keep in memory if storage is blocked. */}
  }
  function ensure(id){
    if(!data.words[id])data.words[id]={exposures:0,targetHits:0,wrongHits:0,spoken:0,lastAt:0};
    return data.words[id];
  }

  return {
    sync(){data=load();return data;},
    mode(){return data.mode;},
    isActive(){return data.mode!==EDU_MODES.OFF;},
    vadEnabled(){return data.vad;},
    setConfig({mode,vad}){
      if(mode===EDU_MODES.OFF||mode===EDU_MODES.EN_L1)data.mode=mode;
      if(typeof vad==='boolean')data.vad=vad;
      save();
    },
    recordExposure(id){
      if(!id)return;
      const w=ensure(id);
      w.exposures++;w.lastAt=Date.now();
      save();
    },
    recordCatch(id,isTarget){
      if(!id)return;
      const w=ensure(id);
      w.exposures++;w.lastAt=Date.now();
      if(isTarget){w.targetHits++;data.totals.targetHits++;}
      else {w.wrongHits++;data.totals.wrongHits++;}
      save();
    },
    recordSpoken(id){
      if(!id)return;
      const w=ensure(id);
      w.spoken++;w.lastAt=Date.now();
      data.totals.spoken++;
      save();
    },
    // Lower score = higher priority to ask next (prioritizes L1 + less-mastered toys).
    priority(id,now=Date.now()){
      const meta=EDU_CATALOG[id];
      const levelBias=(meta?.level||1)*2.5;
      const w=data.words[id];
      if(!w)return levelBias;
      const mastery=w.targetHits*2.2+w.spoken*1.6+w.exposures*.25;
      const recentPenalty=now-w.lastAt<90000?4.5:0;
      return levelBias+mastery+recentPenalty;
    },
    summary(){
      const entries=Object.entries(data.words);
      const learned=entries.filter(([,w])=>w.exposures>0||w.targetHits>0).length;
      const mastered=entries.filter(([,w])=>w.targetHits>=2||w.spoken>=1).length;
      const recent=entries
        .filter(([,w])=>w.targetHits>0||w.spoken>0)
        .sort((a,b)=>b[1].lastAt-a[1].lastAt)
        .slice(0,8)
        .map(([id,w])=>({id,en:EDU_CATALOG[id]?.en||id,zh:EDU_CATALOG[id]?.zh||id,hits:w.targetHits,spoken:w.spoken}));
      return {
        mode:data.mode,
        vad:data.vad,
        learned,
        mastered,
        targetHits:data.totals.targetHits,
        spoken:data.totals.spoken,
        recent,
      };
    },
    resetProgress(){
      data.words={};
      data.totals={targetHits:0,wrongHits:0,spoken:0};
      save();
    },
  };
}
