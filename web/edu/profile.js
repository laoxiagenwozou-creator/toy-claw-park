import {EDU_CATALOG} from './catalog.js';

export const EDU_STORAGE_KEY='toy-park-edu-v1';
export const EDU_MODES={OFF:'off',EN_L1:'en-l1',MATH_L1:'math-l1',MIX_L2:'mix-l2'};
export const EDU_MODE_LIST=[EDU_MODES.OFF,EDU_MODES.EN_L1,EDU_MODES.MATH_L1,EDU_MODES.MIX_L2];
const VALID_MODES=new Set(EDU_MODE_LIST);

function todayKey(){
  const d=new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function fresh(){
  return {
    version:1,
    mode:EDU_MODES.OFF,
    vad:true,
    words:{},
    totals:{targetHits:0,wrongHits:0,spoken:0,mathSolved:0,coinsEarned:0,superCharged:0},
  };
}

function nonNegInt(n){return Number.isSafeInteger(n)&&n>=0;}

function sanitize(raw){
  const base=fresh();
  if(!raw||typeof raw!=='object')return base;
  if(VALID_MODES.has(raw.mode))base.mode=raw.mode;
  if(typeof raw.vad==='boolean')base.vad=raw.vad;
  if(raw.totals&&typeof raw.totals==='object'){
    for(const k of ['targetHits','wrongHits','spoken','mathSolved','coinsEarned','superCharged']){
      const n=raw.totals[k];
      if(nonNegInt(n))base.totals[k]=n;
    }
  }
  if(raw.words&&typeof raw.words==='object'){
    for(const [id,entry] of Object.entries(raw.words)){
      if(!entry||typeof entry!=='object')continue;
      base.words[id]={
        exposures:Math.max(0,Math.floor(Number(entry.exposures)||0)),
        targetHits:Math.max(0,Math.floor(Number(entry.targetHits)||0)),
        wrongHits:Math.max(0,Math.floor(Number(entry.wrongHits)||0)),
        spoken:Math.max(0,Math.floor(Number(entry.spoken)||0)),
        lastAt:Math.max(0,Number(entry.lastAt)||0),
        wrongDay:typeof entry.wrongDay==='string'?entry.wrongDay:'',
        wrongToday:Math.max(0,Math.floor(Number(entry.wrongToday)||0)),
      };
    }
  }
  return base;
}

export function validateProfileSchema(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return '存档内容必须是 JSON 对象。';
  if(raw.version!==1)return '不支持的存档版本。';
  if(!VALID_MODES.has(raw.mode))return '学习模式字段无效。';
  if(typeof raw.vad!=='boolean')return '声控开关字段无效。';
  if(!raw.totals||typeof raw.totals!=='object'||Array.isArray(raw.totals))return '统计汇总字段缺失。';
  for(const k of ['targetHits','wrongHits','spoken']){
    if(!nonNegInt(raw.totals[k]))return `统计字段 ${k} 必须为非负整数。`;
  }
  for(const k of ['mathSolved','coinsEarned','superCharged']){
    if(raw.totals[k]!==undefined&&!nonNegInt(raw.totals[k]))return `统计字段 ${k} 必须为非负整数。`;
  }
  if(!raw.words||typeof raw.words!=='object'||Array.isArray(raw.words))return '词汇进度字段缺失。';
  for(const [id,entry] of Object.entries(raw.words)){
    if(!entry||typeof entry!=='object'||Array.isArray(entry))return `词条 ${id} 格式无效。`;
    for(const k of ['exposures','targetHits','wrongHits','spoken']){
      if(entry[k]!==undefined&&!nonNegInt(entry[k]))return `词条 ${id}.${k} 必须为非负整数。`;
    }
    if(entry.lastAt!==undefined&&(typeof entry.lastAt!=='number'||!Number.isFinite(entry.lastAt)||entry.lastAt<0)){
      return `词条 ${id}.lastAt 格式无效。`;
    }
  }
  return null;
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
    if(!data.words[id])data.words[id]={exposures:0,targetHits:0,wrongHits:0,spoken:0,lastAt:0,wrongDay:'',wrongToday:0};
    return data.words[id];
  }
  function markWrong(w){
    const day=todayKey();
    if(w.wrongDay!==day){w.wrongDay=day;w.wrongToday=0;}
    w.wrongToday++;
    w.wrongHits++;
    data.totals.wrongHits++;
  }

  return {
    sync(){data=load();return data;},
    mode(){return data.mode;},
    isActive(){return data.mode!==EDU_MODES.OFF;},
    vadEnabled(){return data.vad;},
    setConfig({mode,vad}){
      if(VALID_MODES.has(mode))data.mode=mode;
      if(typeof vad==='boolean')data.vad=vad;
      save();
    },
    recordExposure(id){
      if(!id)return;
      const w=ensure(id);
      w.exposures++;w.lastAt=Date.now();
      save();
    },
    recordMiss(id){
      if(!id)return;
      const w=ensure(id);
      w.lastAt=Date.now();
      markWrong(w);
      save();
    },
    recordCatch(id,isTarget){
      if(!id)return;
      const w=ensure(id);
      w.exposures++;w.lastAt=Date.now();
      if(isTarget){w.targetHits++;data.totals.targetHits++;}
      else {markWrong(w);}
      save();
    },
    recordSpoken(id){
      if(!id)return;
      const w=ensure(id);
      w.spoken++;w.lastAt=Date.now();
      data.totals.spoken++;
      save();
    },
    recordMathSolved(coinsAwarded=0){
      data.totals.mathSolved=(data.totals.mathSolved||0)+1;
      if(coinsAwarded>0)data.totals.coinsEarned=(data.totals.coinsEarned||0)+coinsAwarded;
      save();
    },
    recordSuperCharge(){
      data.totals.superCharged=(data.totals.superCharged||0)+1;
      save();
    },
    priority(id,now=Date.now()){
      const meta=EDU_CATALOG[id];
      const levelBias=(meta?.level||1)*2.5;
      const w=data.words[id];
      if(!w)return levelBias;
      const mastery=w.targetHits*2.2+w.spoken*1.6+w.exposures*.25;
      const reviewBoost=w.wrongDay===todayKey()&&w.wrongToday>0?-1.5:0;
      const recentPenalty=now-w.lastAt<90000?4.5:0;
      return levelBias+mastery+reviewBoost+recentPenalty;
    },
    summary(){
      const day=todayKey();
      const entries=Object.entries(data.words);
      const learned=entries.filter(([,w])=>w.exposures>0||w.targetHits>0).length;
      const mastered=entries.filter(([,w])=>w.targetHits>=2||w.spoken>=1).length;
      const recent=entries
        .filter(([,w])=>w.targetHits>0||w.spoken>0)
        .sort((a,b)=>b[1].lastAt-a[1].lastAt)
        .slice(0,8)
        .map(([id,w])=>({id,en:EDU_CATALOG[id]?.en||id,zh:EDU_CATALOG[id]?.zh||id,hits:w.targetHits,spoken:w.spoken}));
      const reviewWords=entries
        .filter(([,w])=>(w.wrongDay===day&&w.wrongToday>0)||(w.wrongHits>0&&w.targetHits<w.wrongHits))
        .sort((a,b)=>{
          const aToday=a[1].wrongDay===day?a[1].wrongToday:0;
          const bToday=b[1].wrongDay===day?b[1].wrongToday:0;
          return (bToday-aToday)||(b[1].wrongHits-a[1].wrongHits)||(b[1].lastAt-a[1].lastAt);
        })
        .slice(0,6)
        .map(([id,w])=>({
          id,
          en:EDU_CATALOG[id]?.en||id,
          zh:EDU_CATALOG[id]?.zh||id,
          misses:w.wrongDay===day&&w.wrongToday>0?w.wrongToday:w.wrongHits,
        }));
      return {
        mode:data.mode,
        vad:data.vad,
        learned,
        mastered,
        targetHits:data.totals.targetHits,
        wrongHits:data.totals.wrongHits,
        spoken:data.totals.spoken,
        mathSolved:data.totals.mathSolved||0,
        coinsEarned:data.totals.coinsEarned||0,
        superCharged:data.totals.superCharged||0,
        recent,
        reviewWords,
      };
    },
    exportData(){
      return JSON.stringify(data,null,2);
    },
    importData(rawJson){
      let parsed;
      try{
        parsed=typeof rawJson==='string'?JSON.parse(rawJson):rawJson;
      }catch{
        return {ok:false,error:'JSON 解析失败，请确认文件完整无损。'};
      }
      const err=validateProfileSchema(parsed);
      if(err)return {ok:false,error:err};
      data=sanitize(parsed);
      save();
      return {ok:true,summary:this.summary()};
    },
    resetProgress(){
      data.words={};
      data.totals={targetHits:0,wrongHits:0,spoken:0,mathSolved:0,coinsEarned:0,superCharged:0};
      save();
    },
  };
}
