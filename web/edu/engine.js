import {eduMeta} from './catalog.js';
import {createEduProfile,EDU_MODES,EDU_MODE_LIST} from './profile.js';
import {createVAD} from './vad.js';
import {createEduUI} from './ui.js';
import {createTargetHalo} from './halo.js';
import {buildL2Instruction,buildMathMission,generateMathQuestion,generateSuperQuiz} from './math.js';

const CHEERS=['Awesome!','Great job!','Super star!','Way to go!'];
const VALID_MODES=new Set(EDU_MODE_LIST);

function titleCase(str){
  return String(str||'').replace(/\b[a-z]/g,ch=>ch.toUpperCase());
}

export function createEduEngine({sound,renderPortrait,wallet=null,onVisualChange=null}){
  const profile=createEduProfile();
  const vad=createVAD();
  const ui=createEduUI({renderPortrait});
  const halo=createTargetHalo();

  let currentStage=null,currentToys=[],targetKind=null,missStreak=0;
  let currentL2=null,currentMath=null;
  let superClaw=false;
  let promptTimer=0,cardTimer=0,modalTimer=0;
  let cardActive=false,cardKind=null,cardSpoken=false,cardSpokenText='',cardAudioUrl=null,cheerIndex=0;
  let coinActive=false,coinQuestion=null,coinSolved=false;
  let superActive=false,superQuiz=null,superSolved=false;
  let draftMode=profile.mode(),draftVad=profile.vadEnabled();

  function clearTimers(){
    if(promptTimer){clearTimeout(promptTimer);promptTimer=0;}
    if(cardTimer){clearTimeout(cardTimer);cardTimer=0;}
    if(modalTimer){clearTimeout(modalTimer);modalTimer=0;}
  }

  function liveToys(toys){
    return (toys||[]).filter(t=>t&&t.kind&&t.model);
  }

  function liveKinds(toys){
    const seen=new Set();
    for(const t of liveToys(toys))seen.add(t.kind);
    return [...seen];
  }

  function findTargetToy(toys=currentToys){
    if(!targetKind)return null;
    return liveToys(toys).find(t=>t.kind===targetKind)||null;
  }

  function syncSuperUI(disabled=false){
    const active=profile.isActive()&&Boolean(currentStage);
    ui.syncSuperButton({visible:active,charged:superClaw,disabled});
  }

  function syncHalo(){
    if(!profile.isActive()||!targetKind||missStreak<2||cardActive||coinActive||superActive){
      halo.clear();
      ui.setPromptMeta({missStreak,halo:false,mode:profile.mode()});
      return;
    }
    const toy=findTargetToy();
    if(toy&&halo.attach(toy)){
      ui.setPromptMeta({missStreak,halo:true,mode:profile.mode()});
    }else{
      halo.clear();
      ui.setPromptMeta({missStreak,halo:false,mode:profile.mode()});
    }
  }

  function pickTarget(toys,excludeKind=null){
    const candidates=liveKinds(toys);
    if(!candidates.length)return null;
    const pool=candidates.length>1&&excludeKind?candidates.filter(k=>k!==excludeKind):candidates;
    const now=Date.now();
    pool.sort((a,b)=>profile.priority(a,now)-profile.priority(b,now));
    return pool[0];
  }

  function speakPrompt(kind,prefix='Find the'){
    if(!kind||!profile.isActive())return;
    const mode=profile.mode();
    const meta=eduMeta(kind);
    if(mode===EDU_MODES.MATH_L1&&currentMath&&currentMath.kind===kind){
      sound.speak({text:currentMath.spoken,lang:'en-US',rate:.88,pitch:1.08});
      return;
    }
    if(mode===EDU_MODES.MIX_L2){
      const l2=currentL2||buildL2Instruction(meta);
      sound.speak({text:`${prefix} ${l2.phrase}!`,lang:'en-US',rate:.88,pitch:1.08});
      return;
    }
    sound.speak({text:`${prefix} ${meta.en}!`,lang:'en-US',audioUrl:meta.audio,rate:.88,pitch:1.08});
  }

  function renderCurrentPrompt(){
    if(!targetKind||!profile.isActive()){ui.hidePrompt();return;}
    const mode=profile.mode();
    const meta=eduMeta(targetKind);
    if(mode===EDU_MODES.MATH_L1){
      if(!currentMath||currentMath.kind!==targetKind)currentMath=buildMathMission(targetKind);
      ui.showPrompt({
        kind:targetKind,
        kicker:'Math',
        word:currentMath.badge,
        dots:{a:currentMath.dotsA,b:currentMath.dotsB},
        alwaysShowHint:true,
      });
    }else if(mode===EDU_MODES.MIX_L2){
      currentL2=buildL2Instruction(meta);
      ui.showPrompt({
        kind:targetKind,
        kicker:'Find L2',
        word:currentL2.display,
        phonics:currentL2.phonics,
        alwaysShowHint:false,
      });
    }else{
      currentL2=null;
      currentMath=null;
      ui.showPrompt({
        kind:targetKind,
        kicker:'Find',
        word:titleCase(meta.en),
        alwaysShowHint:false,
      });
    }
    ui.setPromptMeta({missStreak,halo:halo.isActive(),mode});
  }

  function assignTarget(toys,{speak=true,exclude=null,delayMs=0,prefix='Find the'}={}){
    currentToys=toys||[];
    halo.clear();
    missStreak=0;
    currentL2=null;
    currentMath=null;
    if(!profile.isActive()){targetKind=null;ui.hidePrompt();syncSuperUI();return;}
    const next=pickTarget(currentToys,exclude);
    targetKind=next;
    if(!next){ui.hidePrompt();return;}
    profile.recordExposure(next);
    renderCurrentPrompt();
    ui.setPromptMeta({missStreak:0,halo:false,mode:profile.mode()});
    if(speak){
      if(promptTimer)clearTimeout(promptTimer);
      if(delayMs>0){
        promptTimer=setTimeout(()=>{
          promptTimer=0;
          if(currentStage&&targetKind===next&&!cardActive&&!coinActive&&!superActive)speakPrompt(next,prefix);
        },delayMs);
      }else{
        speakPrompt(next,prefix);
      }
    }
  }

  function registerMiss(toys){
    if(toys)currentToys=toys;
    if(!profile.isActive()||!targetKind)return;
    missStreak++;
    profile.recordMiss(targetKind);
    syncHalo();
  }

  function closeCoinMachine(){
    if(!coinActive)return;
    coinActive=false;
    coinQuestion=null;
    coinSolved=false;
    if(modalTimer){clearTimeout(modalTimer);modalTimer=0;}
    sound.stopSpeech();
    ui.hideCoinMachine();
    syncHalo();
  }

  function closeSuperQuiz(){
    if(!superActive)return;
    superActive=false;
    superQuiz=null;
    superSolved=false;
    if(modalTimer){clearTimeout(modalTimer);modalTimer=0;}
    sound.stopSpeech();
    ui.hideSuperQuiz();
    syncHalo();
  }

  function closeCard({askNext=true}={}){
    if(coinActive){closeCoinMachine();return;}
    if(superActive){closeSuperQuiz();return;}
    if(!cardActive)return;
    cardActive=false;
    if(cardTimer){clearTimeout(cardTimer);cardTimer=0;}
    vad.stop({silent:true});
    ui.hideCard();
    if(askNext&&currentStage&&profile.isActive()){
      const available=liveKinds(currentToys);
      if(available.length){
        if(!targetKind||!available.includes(targetKind)){
          assignTarget(currentToys,{speak:true,delayMs:260,prefix:'Now find the'});
        }else{
          renderCurrentPrompt();
          syncHalo();
        }
      }else{
        targetKind=null;
        missStreak=0;
        halo.clear();
        ui.hidePrompt();
      }
    }
  }

  function activateSuperClaw(){
    if(!profile.isActive())return false;
    superClaw=true;
    profile.recordSuperCharge();
    syncSuperUI();
    onVisualChange?.();
    return true;
  }

  function consumeSuperClaw(){
    if(!superClaw)return false;
    superClaw=false;
    syncSuperUI();
    onVisualChange?.();
    return true;
  }

  function openCoinMachine(){
    if(!profile.isActive()||coinActive||cardActive||superActive)return false;
    vad.prepare();
    if(promptTimer){clearTimeout(promptTimer);promptTimer=0;}
    if(modalTimer){clearTimeout(modalTimer);modalTimer=0;}
    sound.stopSpeech();
    halo.clear();
    const level=profile.mode()===EDU_MODES.MIX_L2?2:1;
    coinQuestion=generateMathQuestion({level,pool:liveKinds(currentToys)});
    coinActive=true;
    coinSolved=false;
    ui.showCoinMachine(coinQuestion,async(picked,btn)=>{
      if(!coinActive||coinSolved||!coinQuestion)return;
      if(picked===coinQuestion.answer){
        coinSolved=true;
        let awarded=false,errored=false;
        try{
          awarded=Boolean(await wallet?.earnCoins?.(3));
        }catch{
          errored=true;
        }
        if(!coinActive)return;
        if(errored){
          coinSolved=false;
          ui.showCoinNotice('投币口暂时忙，再点一次试试！','Coin slot is busy, tap again!',{win:false});
          return;
        }
        if(awarded){
          ui.celebrateCoinWin(btn);
          sound.effect('coin');
          profile.recordMathSolved(3);
          sound.speak({text:'Awesome! Three coins for you!',lang:'en-US',rate:.92,pitch:1.12});
        }else{
          ui.showCoinNotice('答对啦！当前游戏币已充足，直接玩吧！','Great job! Your coins are ready!',{win:true,btn});
          sound.effect('win');
          profile.recordMathSolved(0);
          sound.speak({text:'Great job! You got it right!',lang:'en-US',rate:.92,pitch:1.12});
        }
        onVisualChange?.();
        modalTimer=setTimeout(()=>closeCoinMachine(),1200);
      }else{
        ui.markCoinWrong(btn,coinQuestion);
        sound.speak({text:coinQuestion.explainEn,lang:'en-US',rate:.86,pitch:1.06});
      }
    });
    sound.speak({text:coinQuestion.promptEn,lang:'en-US',rate:.88,pitch:1.08});
    return true;
  }

  function openSuperQuiz(){
    if(!profile.isActive()||!currentStage||superClaw||superActive||coinActive||cardActive)return false;
    vad.prepare();
    if(promptTimer){clearTimeout(promptTimer);promptTimer=0;}
    if(modalTimer){clearTimeout(modalTimer);modalTimer=0;}
    sound.stopSpeech();
    halo.clear();
    superQuiz=generateSuperQuiz({mode:profile.mode(),pool:liveKinds(currentToys),targetKind});
    superActive=true;
    superSolved=false;
    ui.showSuperQuiz(superQuiz,(picked,btn)=>{
      if(!superActive||superSolved||!superQuiz)return;
      const right=superQuiz.kind==='listen'?picked===superQuiz.answerKind:picked===superQuiz.question.answer;
      if(right){
        superSolved=true;
        ui.celebrateSuperWin(btn);
        sound.effect('win');
        if(superQuiz.kind==='math')profile.recordMathSolved(0);
        activateSuperClaw();
        sound.speak({text:'Super claw ready! Go grab it!',lang:'en-US',rate:.94,pitch:1.12});
        modalTimer=setTimeout(()=>closeSuperQuiz(),920);
      }else{
        ui.markSuperWrong(btn,superQuiz);
        const line=superQuiz.kind==='math'?superQuiz.question.explainEn:superQuiz.spoken;
        sound.speak({text:line,lang:'en-US',rate:.86,pitch:1.06});
      }
    });
    sound.speak({text:superQuiz.spoken,lang:'en-US',audioUrl:superQuiz.audioUrl||null,rate:.88,pitch:1.08});
    return true;
  }

  function celebrateVoice(){
    if(!cardActive||cardSpoken||!cardKind)return;
    cardSpoken=true;
    vad.stop({silent:true});
    profile.recordSpoken(cardKind);
    ui.celebrateCard();
    sound.effect('win');
    const praise=CHEERS[cheerIndex++%CHEERS.length];
    sound.speak({text:praise,lang:'en-US',rate:.94,pitch:1.12});
    if(cardTimer)clearTimeout(cardTimer);
    ui.restartCardBar(1750);
    cardTimer=setTimeout(()=>closeCard({askNext:true}),1750);
  }

  function handleVadState(st){
    if(!cardActive||cardSpoken)return;
    if(st==='listening'){
      ui.setVadState('listening','麦克风已听着，大声跟我读！',{hideMic:false});
    }else if(st==='denied'){
      ui.setVadState('denied','未开启麦克风权限，点「我也读啦！」得星星',{hideMic:true});
    }else if(st==='unsupported'){
      ui.setVadState('unsupported','当前设备不支持麦克风，点「我也读啦！」得星星',{hideMic:true});
    }else if(st==='error'){
      ui.setVadState('error','麦克风暂时不可用，点「我也读啦！」得星星',{hideMic:true});
    }else if(st==='stopped'){
      ui.setVadState('stopped','大声跟读一遍，点「我也读啦！」得星星',{hideMic:false});
    }
  }

  function startListeningForCard(){
    if(!cardActive||cardSpoken)return;
    if(!profile.vadEnabled()){
      ui.setVadState('stopped','大声跟读一遍，点「我也读啦！」得星星',{hideMic:true});
      return;
    }
    if(!vad.isSupported()){
      handleVadState('unsupported');
      return;
    }
    vad.start({
      maxMs:3800,
      onLevel:lv=>ui.setVadLevel(lv),
      onState:handleVadState,
      onDetected:()=>celebrateVoice(),
    });
  }

  function openCatchCard(kind,isTarget,missionSnap=null){
    if(promptTimer){clearTimeout(promptTimer);promptTimer=0;}
    if(cardTimer){clearTimeout(cardTimer);cardTimer=0;}
    vad.stop({silent:true});
    halo.clear();
    cardActive=true;
    cardKind=kind;
    cardSpoken=false;
    const mode=profile.mode();
    const meta=eduMeta(kind);
    const l2=mode===EDU_MODES.MIX_L2?buildL2Instruction(meta):null;
    const mathLine=mode===EDU_MODES.MATH_L1&&missionSnap?missionSnap.cardLine:null;
    const totalMs=profile.vadEnabled()&&vad.isSupported()?5200:3400;
    cardSpokenText=l2?`${l2.phrase}! ${meta.phrase}`:mathLine?`${missionSnap.spoken}`:`${meta.en}! ${meta.phrase}`;
    cardAudioUrl=mode===EDU_MODES.EN_L1?meta.audio:null;
    ui.showCard({
      kind,meta,isTarget,durationMs:totalMs,
      titleOverride:l2?l2.display:null,
      phraseOverride:mathLine||null,
      phonics:l2?l2.phonics:null,
    });
    sound.speak({
      text:cardSpokenText,
      lang:'en-US',
      audioUrl:cardAudioUrl,
      rate:.88,
      pitch:1.08,
      onEnd:()=>{
        if(cardActive&&!cardSpoken)startListeningForCard();
      },
    });
    cardTimer=setTimeout(()=>closeCard({askNext:true}),totalMs);
  }

  function triggerExport(){
    try{
      const json=profile.exportData();
      const d=new Date();
      const stamp=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
      const blob=new Blob([json],{type:'application/json'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;a.download=`toy-claw-edu-backup-${stamp}.json`;
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      ui.showIONote('已导出学习进度备份文件。',false);
    }catch{
      ui.showIONote('导出失败，请重试。',true);
    }
  }

  function triggerImport(rawText){
    const res=profile.importData(rawText);
    if(!res.ok){
      ui.showIONote('导入失败：'+res.error,true);
      return;
    }
    draftMode=profile.mode();
    draftVad=profile.vadEnabled();
    ui.renderParent(res.summary);
    ui.showIONote(`已恢复 ${res.summary.learned} 个词的学习记录。`,false);
  }

  function replayCurrentPrompt(){
    if(!targetKind||!profile.isActive())return;
    const mode=profile.mode();
    const meta=eduMeta(targetKind);
    if(mode===EDU_MODES.MATH_L1){
      if(!currentMath||currentMath.kind!==targetKind)currentMath=buildMathMission(targetKind);
      sound.speak({text:currentMath.spoken,lang:'en-US',rate:.88,pitch:1.08});
      return;
    }
    if(mode===EDU_MODES.MIX_L2){
      const l2=currentL2||buildL2Instruction(meta);
      sound.speak({text:l2.spoken,lang:'en-US',rate:.88,pitch:1.08});
      return;
    }
    sound.speak({text:`Find the ${meta.en}!`,lang:'en-US',audioUrl:meta.audio,rate:.88,pitch:1.08});
  }

  // Bind UI & parent settings interactions
  ui.bindEvents({
    onReplay:()=>{vad.prepare();if(targetKind){ui.pulsePrompt();replayCurrentPrompt();}},
    onHint:()=>{
      vad.prepare();
      if(!targetKind)return;
      ui.revealHint(2500);
      if(profile.mode()===EDU_MODES.MIX_L2&&currentL2){
        sound.speak({text:currentL2.hintSpoken,lang:'en-US',rate:.86,pitch:1.08});
      }else{
        speakPrompt(targetKind,'Look! Find the');
      }
    },
    onSkip:()=>{
      vad.prepare();
      if(!profile.isActive()||!currentStage)return;
      assignTarget(currentToys,{speak:true,exclude:targetKind,prefix:'Find the'});
    },
    onSuperOpen:()=>openSuperQuiz(),
    onSuperSpeak:()=>{
      if(superActive&&superQuiz)sound.speak({text:superQuiz.spoken,lang:'en-US',audioUrl:superQuiz.audioUrl||null,rate:.88,pitch:1.08});
    },
    onSuperClose:()=>closeSuperQuiz(),
    onCoinSpeak:()=>{
      if(coinActive&&coinQuestion)sound.speak({text:coinQuestion.promptEn,lang:'en-US',rate:.88,pitch:1.08});
    },
    onCoinClose:()=>closeCoinMachine(),
    onCardSpeak:()=>{
      vad.prepare();
      if(!cardActive||!cardKind)return;
      vad.stop({silent:true});
      if(cardTimer)clearTimeout(cardTimer);
      ui.restartCardBar(4200);
      cardTimer=setTimeout(()=>closeCard({askNext:true}),4200);
      sound.speak({
        text:cardSpokenText,
        lang:'en-US',
        audioUrl:cardAudioUrl,
        rate:.86,
        pitch:1.08,
        onEnd:()=>{if(cardActive&&!cardSpoken)startListeningForCard();},
      });
    },
    onCardCheer:()=>celebrateVoice(),
    onCardClose:()=>closeCard({askNext:true}),
    onModeChange:nextMode=>{
      draftMode=VALID_MODES.has(nextMode)?nextMode:EDU_MODES.OFF;
      ui.renderParent({...profile.summary(),mode:draftMode,vad:draftVad});
    },
    onVadChange:checked=>{
      draftVad=Boolean(checked);
      if(draftVad)vad.prepare();
      ui.renderParent({...profile.summary(),mode:draftMode,vad:draftVad});
    },
    onReset:()=>{
      profile.resetProgress();
      ui.showIONote('已清空学习记录。',false);
      ui.renderParent({...profile.summary(),mode:draftMode,vad:draftVad});
    },
    onExport:triggerExport,
    onImportText:triggerImport,
  });

  // Sync parent settings draft when opening & commit when saving (strictly independent of wallet.js!)
  const parentOpen=document.getElementById('parent-open');
  const parentSave=document.getElementById('parent-save');
  const pinForm=document.getElementById('pin-form');
  function refreshParentPanel(){
    profile.sync();
    draftMode=profile.mode();
    draftVad=profile.vadEnabled();
    ui.showIONote('');
    ui.renderParent(profile.summary());
  }
  parentOpen?.addEventListener('click',refreshParentPanel);
  pinForm?.addEventListener('submit',()=>setTimeout(refreshParentPanel,60));
  parentSave?.addEventListener('click',()=>{
    profile.setConfig({mode:draftMode,vad:draftVad});
    if(!profile.isActive()){
      clearTimers();vad.stop({silent:true});halo.clear();sound.stopSpeech();
      superClaw=false;coinActive=false;superActive=false;cardActive=false;
      ui.hideCard();ui.hideCoinMachine();ui.hideSuperQuiz();ui.hidePrompt();
      syncSuperUI();targetKind=null;missStreak=0;
      onVisualChange?.();
    }else if(currentStage&&currentToys?.length){
      clearTimers();vad.stop({silent:true});halo.clear();sound.stopSpeech();
      coinActive=false;superActive=false;cardActive=false;
      ui.hideCard();ui.hideCoinMachine();ui.hideSuperQuiz();
      syncSuperUI(false);
      assignTarget(currentToys,{speak:true});
      onVisualChange?.();
    }
  });
  window.addEventListener('storage',e=>{
    if(e.key==='toy-park-edu-v1'||e.key===null)refreshParentPanel();
  });

  return {
    isActive:()=>profile.isActive(),
    mode:()=>profile.mode(),
    targetKind:()=>profile.isActive()?targetKind:null,
    missStreak:()=>missStreak,
    hasHalo:()=>halo.isActive(),
    isSuperClaw:()=>profile.isActive()&&superClaw,
    activateSuperClaw,
    consumeSuperClaw,
    openCoinMachine,
    openSuperQuiz,
    isCardOpen:()=>cardActive||coinActive||superActive||ui.isAnyModalOpen(),
    closeCard:()=>closeCard({askNext:true}),
    exportData:()=>profile.exportData(),
    importData:raw=>profile.importData(raw),
    onGrabStart(){
      if(profile.isActive()&&profile.vadEnabled())vad.prepare();
    },
    onBusyChange(isBusy){
      syncSuperUI(isBusy);
    },
    onEnterStage(stage,toys){
      sound.stopSpeech();
      clearTimers();vad.stop({silent:true});halo.clear();
      ui.hideCard();ui.hideCoinMachine();ui.hideSuperQuiz();
      cardActive=false;coinActive=false;superActive=false;superClaw=false;
      currentStage=stage;currentToys=toys||[];missStreak=0;
      profile.sync();
      syncSuperUI(false);
      if(!profile.isActive()){targetKind=null;ui.hidePrompt();return;}
      assignTarget(currentToys,{speak:true,delayMs:340,prefix:'Find the'});
    },
    onBoardChanged(stage,toys){
      if(stage!==currentStage)return;
      currentToys=toys||[];
      halo.clear();
      syncSuperUI(false);
      if(!profile.isActive()){targetKind=null;missStreak=0;ui.hidePrompt();return;}
      const available=liveKinds(currentToys);
      if(!available.length){targetKind=null;missStreak=0;ui.hidePrompt();return;}
      if(!cardActive&&!coinActive&&!superActive&&(!targetKind||!available.includes(targetKind))){
        assignTarget(currentToys,{speak:true,delayMs:260,prefix:'Find the'});
      }else{
        syncHalo();
      }
    },
    onTapToy(toy){
      if(!profile.isActive()||!toy?.kind)return;
      const meta=eduMeta(toy.kind);
      profile.recordExposure(toy.kind);
      if(profile.mode()===EDU_MODES.MIX_L2){
        const l2=buildL2Instruction(meta);
        sound.speak({text:`${l2.phrase}!`,lang:'en-US',rate:.88,pitch:1.10});
      }else{
        sound.speak({text:`${meta.en}!`,lang:'en-US',audioUrl:meta.audio,rate:.88,pitch:1.10});
      }
    },
    catchChance(baseChance,toy){
      if(!profile.isActive()||!toy?.kind)return baseChance;
      if(baseChance===0)return 0;
      if(superClaw)return 100;
      if(toy.kind===targetKind){
        if(missStreak>=2)return 100;
        return Math.max(baseChance,Math.min(95,baseChance+25));
      }
      return baseChance;
    },
    onCatch(toy,stage,toys){
      currentToys=toys||[];
      if(!profile.isActive()||!toy?.kind)return;
      const isTarget=toy.kind===targetKind;
      const missionSnap=currentMath;
      halo.clear();
      if(isTarget){
        profile.recordCatch(toy.kind,true);
        targetKind=null;
        missStreak=0;
        currentL2=null;
        currentMath=null;
        ui.setPromptMeta({missStreak:0,halo:false,mode:profile.mode()});
      }else{
        profile.recordCatch(toy.kind,false);
        if(targetKind){
          missStreak++;
          profile.recordMiss(targetKind);
        }
      }
      openCatchCard(toy.kind,isTarget,isTarget?missionSnap:null);
    },
    onSlip(toy,toys){
      if(toys)currentToys=toys;
      if(!profile.isActive()||!toy?.kind||!targetKind)return;
      registerMiss(toys);
      ui.pulsePrompt();
      if(toy.kind===targetKind){
        const meta=eduMeta(toy.kind);
        sound.speak({text:`Almost! Try the ${meta.en} again!`,lang:'en-US',rate:.90,pitch:1.10});
      }else{
        const other=eduMeta(toy.kind),goal=eduMeta(targetKind);
        sound.speak({text:`That is ${other.en}. Find the ${goal.en}!`,lang:'en-US',rate:.90,pitch:1.08});
      }
    },
    onEmptyDrop(toys){
      if(!profile.isActive()||!targetKind)return;
      registerMiss(toys);
      ui.pulsePrompt();
      const goal=eduMeta(targetKind);
      sound.speak({text:`Try again! Find the ${goal.en}!`,lang:'en-US',rate:.90,pitch:1.08});
    },
    tick(now){
      return halo.tick(now)||superClaw;
    },
    onWin(){
      halo.clear();
      missStreak=0;
      superClaw=false;
      syncSuperUI(true);
      closeCoinMachine();
      closeSuperQuiz();
      closeCard({askNext:false});
      ui.hidePrompt();
    },
    onLeaveStage(){
      sound.stopSpeech();
      clearTimers();
      vad.stop({silent:true});
      halo.clear();
      cardActive=false;coinActive=false;superActive=false;superClaw=false;
      currentStage=null;
      currentToys=[];
      targetKind=null;
      currentL2=null;
      currentMath=null;
      missStreak=0;
      ui.hideCard();
      ui.hideCoinMachine();
      ui.hideSuperQuiz();
      ui.hidePrompt();
      syncSuperUI(true);
    },
  };
}
