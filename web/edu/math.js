// Pure logic for 4.5-6yo concrete visual math, L2 dual-attribute English + Phonics,
// and Super Claw Charge mini-quizzes. Zero DOM or Three.js dependencies.
import {eduMeta} from './catalog.js';

const COLOR_WORDS=new Set(['red','blue','yellow','green','orange','pink','purple','white','black','brown','gray','grey','gold','silver']);
const SIZE_BY_CATEGORY={
  dino:'big',
  vehicle:'fast',
  space:'cool',
  animal:'cute',
  character:'happy',
  food:'yummy',
  nature:'pretty',
  sport:'super',
  music:'fun',
  toy:'little',
};
const PHONICS_DIGRAPHS={
  ch:{letters:'Ch',phoneme:'/tʃ/',example:'cheese'},
  sh:{letters:'Sh',phoneme:'/ʃ/',example:'sheep'},
  th:{letters:'Th',phoneme:'/θ/',example:'thumb'},
  ph:{letters:'Ph',phoneme:'/f/',example:'phone'},
  wh:{letters:'Wh',phoneme:'/w/',example:'whale'},
  tr:{letters:'Tr',phoneme:'/tr/',example:'train'},
  cr:{letters:'Cr',phoneme:'/kr/',example:'crab'},
  dr:{letters:'Dr',phoneme:'/dr/',example:'drum'},
  fr:{letters:'Fr',phoneme:'/fr/',example:'frog'},
  gr:{letters:'Gr',phoneme:'/gr/',example:'grape'},
  pl:{letters:'Pl',phoneme:'/pl/',example:'plane'},
  sk:{letters:'Sk',phoneme:'/sk/',example:'sky'},
  sl:{letters:'Sl',phoneme:'/sl/',example:'slide'},
  sp:{letters:'Sp',phoneme:'/sp/',example:'spoon'},
  st:{letters:'St',phoneme:'/st/',example:'star'},
};
const PHONICS_SINGLE={
  a:{phoneme:'/æ/',example:'apple'},
  b:{phoneme:'/b/',example:'ball'},
  c:{phoneme:'/k/',example:'cat'},
  d:{phoneme:'/d/',example:'dog'},
  e:{phoneme:'/e/',example:'egg'},
  f:{phoneme:'/f/',example:'fish'},
  g:{phoneme:'/g/',example:'goat'},
  h:{phoneme:'/h/',example:'hat'},
  i:{phoneme:'/ɪ/',example:'igloo'},
  j:{phoneme:'/dʒ/',example:'jump'},
  k:{phoneme:'/k/',example:'kite'},
  l:{phoneme:'/l/',example:'lion'},
  m:{phoneme:'/m/',example:'moon'},
  n:{phoneme:'/n/',example:'nest'},
  o:{phoneme:'/ɒ/',example:'octopus'},
  p:{phoneme:'/p/',example:'pig'},
  q:{phoneme:'/kw/',example:'queen'},
  r:{phoneme:'/r/',example:'rabbit'},
  s:{phoneme:'/s/',example:'sun'},
  t:{phoneme:'/t/',example:'tiger'},
  u:{phoneme:'/ʌ/',example:'umbrella'},
  v:{phoneme:'/v/',example:'van'},
  w:{phoneme:'/w/',example:'water'},
  x:{phoneme:'/ks/',example:'box'},
  y:{phoneme:'/j/',example:'yellow'},
  z:{phoneme:'/z/',example:'zebra'},
};

const NUMBER_WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];

export function numberWord(n){
  return NUMBER_WORDS[n]||String(n);
}

export function extractPhonics(word){
  const clean=String(word||'').trim().toLowerCase().replace(/[^a-z\s]/g,'');
  const firstWord=clean.split(/\s+/)[0]||'toy';
  const two=firstWord.slice(0,2);
  if(PHONICS_DIGRAPHS[two]){
    const {letters,phoneme,example}=PHONICS_DIGRAPHS[two];
    const spelled=letters.toUpperCase().split('').join(' ');
    return {letters,phoneme,example,spokenCue:`Starts with the letters ${spelled}, like ${example}`,cue:`${letters} · ${example}`,word:firstWord};
  }
  const one=firstWord.slice(0,1)||'t';
  const letters=one.toUpperCase();
  const info=PHONICS_SINGLE[one]||{phoneme:`/${one}/`,example:'toy'};
  return {letters,phoneme:info.phoneme,example:info.example,spokenCue:`Starts with the letter ${letters}, like ${info.example}`,cue:`${letters} · ${info.example}`,word:firstWord};
}

// Build dual-attribute L2 English instruction: e.g. "big red fire truck" or "cute blue penguin".
export function buildL2Instruction(meta){
  const en=String(meta?.en||'toy').trim();
  const words=en.toLowerCase().split(/\s+/).filter(Boolean);
  const first=words[0]||'';
  const color=String(meta?.color||'').trim().toLowerCase();
  const hasColor=words.some(w=>COLOR_WORDS.has(w));
  const sizeAdj=SIZE_BY_CATEGORY[meta?.category]||'big';
  const adj=first===sizeAdj?'super':sizeAdj;
  let phrase;
  if(hasColor||!color){
    phrase=`${adj} ${en}`;
  }else{
    phrase=`${adj} ${color} ${en}`;
  }
  const coreNoun=words.find(w=>!COLOR_WORDS.has(w))||words[0]||en;
  const phonics=extractPhonics(coreNoun);
  return {
    phrase,
    display:phrase.replace(/\b[a-z]/g,ch=>ch.toUpperCase()),
    phonics,
    spoken:`Find the ${phrase}!`,
    hintSpoken:`${phonics.spokenCue}! Find the ${phrase}!`,
  };
}

function pluralize(en,count){
  const s=String(en||'toy').trim();
  if(count===1)return s;
  if(/s$|x$|ch$|sh$/i.test(s))return s+'es';
  if(/[^aeiou]y$/i.test(s))return s.slice(0,-1)+'ies';
  return s+'s';
}

function pickChoices(answer,minVal,maxVal,rng){
  const set=new Set([answer]);
  const offsets=[-2,-1,1,2,3,-3];
  for(let guard=0;set.size<3&&guard<32;guard++){
    const step=offsets[Math.floor(rng()*offsets.length)];
    const candidate=answer+step;
    if(candidate>=minVal&&candidate<=maxVal)set.add(candidate);
  }
  for(let v=minVal;set.size<3&&v<=maxVal;v++)set.add(v);
  const list=[...set];
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}

function countUpLine(n){
  const parts=[];
  for(let i=1;i<=n;i++)parts.push(numberWord(i));
  return parts.join(', ');
}

// Generate a concrete visual math question using real 3D toy portraits.
// level 1 (4.5yo): count 1..5 OR concrete addition within 5 (sum 2..5)
// level 2 (6yo+): concrete addition within 10 (sum 4..10) OR subtraction within 10 (minuend 4..10, ans 1..8)
export function generateMathQuestion({level=1,pool=[],rng=Math.random}={}){
  const kinds=pool.length?pool:['fire','racer','snowPenguin','turtle','rocket','dinoTrex'];
  const kind=kinds[Math.floor(rng()*kinds.length)];
  const meta=eduMeta(kind);

  if(level>=2){
    const isSub=rng()<0.48;
    if(isSub){
      const a=4+Math.floor(rng()*7); // 4..10
      const b=1+Math.floor(rng()*Math.min(4,a-1)); // 1..4, answer >= 1
      const answer=a-b;
      return {
        level:2,op:'sub',kind,meta,a,b,answer,
        choices:pickChoices(answer,1,10,rng),
        promptEn:`${a} ${pluralize(meta.en,a)}, take away ${b}. How many are left?`,
        promptZh:`一共有 ${a} 个${meta.zh}，拿走 ${b} 个，还剩几个？`,
        explainEn:`Let's count what is left! ${countUpLine(answer)}! ${numberWord(answer)}!`,
        explainZh:`我们一起数剩下的：${answer} 个！`,
      };
    }
    const answer=4+Math.floor(rng()*7); // 4..10
    const a=1+Math.floor(rng()*(answer-1));
    const b=answer-a;
    return {
      level:2,op:'add',kind,meta,a,b,answer,
      choices:pickChoices(answer,2,10,rng),
      promptEn:`${a} plus ${b} ${pluralize(meta.en,answer)}! How many altogether?`,
      promptZh:`${a} 个${meta.zh} 加上 ${b} 个，一共有几个？`,
      explainEn:`Let's count them all! ${countUpLine(answer)}! ${numberWord(answer)}!`,
      explainZh:`合起来一起数：一共有 ${answer} 个！`,
    };
  }

  // Level 1 (4.5yo): 50% count 1..5, 50% concrete addition within 5 (sum 2..5)
  const isAdd=rng()<0.5;
  if(isAdd){
    const answer=2+Math.floor(rng()*4); // 2..5
    const a=1+Math.floor(rng()*(answer-1)); // 1..answer-1
    const b=answer-a;
    return {
      level:1,op:'add',kind,meta,a,b,answer,
      choices:pickChoices(answer,1,5,rng),
      promptEn:`${a} and ${b} ${pluralize(meta.en,answer)}! How many altogether?`,
      promptZh:`${a} 个${meta.zh} 加 ${b} 个，一共有几个？`,
      explainEn:`Let's count together! ${countUpLine(answer)}! ${numberWord(answer)}!`,
      explainZh:`一起数一数，一共有 ${answer} 个！`,
    };
  }
  const answer=1+Math.floor(rng()*5); // 1..5
  return {
    level:1,op:'count',kind,meta,a:answer,b:0,answer,
    choices:pickChoices(answer,1,5,rng),
    promptEn:`How many ${pluralize(meta.en,2)}? Let's count!`,
    promptZh:`数一数，有几个${meta.zh}？`,
    explainEn:`Let's count together! ${countUpLine(answer)}! ${numberWord(answer)}!`,
    explainZh:`我们一起点数：1 到 ${answer}，一共 ${answer} 个！`,
  };
}

// Build a concrete L1 math HUD mission tied to a target toy for math-l1 mode.
export function buildMathMission(kind,rng=Math.random){
  const meta=eduMeta(kind);
  const isAdd=rng()<0.5;
  if(isAdd){
    const total=2+Math.floor(rng()*4); // 2..5
    const a=1+Math.floor(rng()*(total-1));
    const b=total-a;
    return {
      op:'add',a,b,total,kind,meta,
      badge:`${a} + ${b} = ${total}`,
      dotsA:a,dotsB:b,
      spoken:`${numberWord(a)} plus ${numberWord(b)} is ${numberWord(total)}! Catch the ${meta.en}!`,
      cardLine:`${a} + ${b} = ${total} · ${numberWord(total).toUpperCase()}!`,
    };
  }
  const total=1+Math.floor(rng()*5); // 1..5
  return {
    op:'count',a:total,b:0,total,kind,meta,
    badge:`数 ${total}`,
    dotsA:total,dotsB:0,
    spoken:`${countUpLine(total)}! ${numberWord(total)}! Catch the ${meta.en}!`,
    cardLine:`${total} · ${numberWord(total).toUpperCase()}!`,
  };
}

// Generate a quick 1-question quiz for Super Claw Charge.
export function generateSuperQuiz({mode='en-l1',pool=[],targetKind=null,rng=Math.random}={}){
  const unique=[...new Set(pool.filter(Boolean))];
  const fallback=unique.length?unique:['fire','racer','plane','bus'];
  const mathOnly=mode==='math-l1';
  const useListen=!mathOnly&&fallback.length>=2&&rng()<0.55;

  if(useListen){
    const answerKind=targetKind&&fallback.includes(targetKind)?targetKind:fallback[Math.floor(rng()*fallback.length)];
    const distractors=fallback.filter(k=>k!==answerKind);
    const otherKind=distractors[Math.floor(rng()*distractors.length)];
    const pair=rng()<0.5?[answerKind,otherKind]:[otherKind,answerKind];
    const meta=eduMeta(answerKind);
    const l2=mode==='mix-l2'?buildL2Instruction(meta):null;
    return {
      kind:'listen',
      answerKind,
      options:pair.map(id=>({id,meta:eduMeta(id)})),
      labelEn:l2?l2.display:meta.en.replace(/\b[a-z]/g,ch=>ch.toUpperCase()),
      phonics:l2?l2.phonics:null,
      spoken:l2?`Tap the ${l2.phrase}!`:`Tap the ${meta.en}!`,
      hintZh:`听英文，点出正确的玩具！`,
      audioUrl:l2?null:meta.audio,
    };
  }

  const level=mode==='mix-l2'?2:1;
  const q=generateMathQuestion({level,pool:fallback,rng});
  return {
    kind:'math',
    question:q,
    spoken:q.promptEn,
    hintZh:q.promptZh,
  };
}
