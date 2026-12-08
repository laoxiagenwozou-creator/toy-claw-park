import {eduMeta} from './catalog.js';
import {createEduProfile,EDU_MODES} from './profile.js';
import {createVAD} from './vad.js';
import {createEduUI} from './ui.js';

const CHEERS=['Awesome!','Great job!','Super star!','Way to go!'];

export function createEduEngine({sound,renderPortrait}){
  const profile=createEduProfile();
  const vad=createVAD();
  const ui=createEduUI({renderPortrait});

  let currentStage=null,currentToys=[],targetKind=null;
  let promptTimer=0,cardTimer=0,cardActive=false,cardKind=null,cardSpoken=false,cheerIndex=0;
  let draftMode=profile.mode(),draftVad=profile.vadEnabled();

  function clearTimers(){
    if(promptTimer){clearTimeout(promptTimer);promptTimer=0;}
    if(cardTimer){clearTimeout(cardTimer);cardTimer=0;}
  }

  function liveKinds(toys){
    const seen=new Set();
    for(const t of toys||[]){if(t&&t.kind)seen.add(t.kind);}
    return [...seen];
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
    const meta=eduMeta(kind);
    sound.speak({text:`${prefix} ${meta.en}!`,lang:'en-US',audioUrl:meta.audio,rate:.88,pitch:1.08});
  }

  function assignTarget(toys,{speak=true,exclude=null,delayMs=0,prefix='Find the'}={}){
    currentToys=toys||[];
    if(!profile.isActive()){targetKind=null;ui.hidePrompt();return;}
    const next=pickTarget(currentToys,exclude);
    targetKind=next;
    if(!next){ui.hidePrompt();return;}
    const meta=eduMeta(next);
    profile.recordExposure(next);
    ui.showPrompt(next,meta);
    if(speak){
      if(promptTimer)clearTimeout(promptTimer);
      if(delayMs>0){
        promptTimer=setTimeout(()=>{promptTimer=0;if(currentStage&&targetKind===next&&!cardActive)speakPrompt(next,prefix);},delayMs);
      }else{
        speakPrompt(next,prefix);
      }
    }
  }

  function closeCard({askNext=true}={}){
    if(!cardActive)return;
    cardActive=false;
    if(cardTimer){clearTimeout(cardTimer);cardTimer=0;}
    vad.stop();
    ui.hideCard();
    if(askNext&&currentStage&&profile.isActive()){
      const available=liveKinds(currentToys);
      if(available.length){
        if(!targetKind||!available.includes(targetKind)){
          assignTarget(currentToys,{speak:true,delayMs:260,prefix:'Now find the'});
        }else{
          ui.showPrompt(targetKind,eduMeta(targetKind));
        }
      }else{
        targetKind=null;
        ui.hidePrompt();
      }
    }
  }

  function celebrateVoice(){
    if(!cardActive||cardSpoken||!cardKind)return;
    cardSpoken=true;
    vad.stop();
    profile.recordSpoken(cardKind);
    ui.celebrateCard();
    sound.effect('win');
    const praise=CHEERS[cheerIndex++%CHEERS.length];
    sound.speak({text:praise,lang:'en-US',rate:.94,pitch:1.12});
    if(cardTimer)clearTimeout(cardTimer);
    ui.restartCardBar(1750);
    cardTimer=setTimeout(()=>closeCard({askNext:true}),1750);
  }

  function startListeningForCard(){
    if(!cardActive||cardSpoken)return;
    if(!profile.vadEnabled()||!vad.isSupported()){
      ui.setVadState('idle','大声跟读一遍，点「我也读啦！」得星星');
      return;
    }
    vad.start({
      maxMs:3800,
      onLevel:lv=>ui.setVadLevel(lv),
      onState:st=>{
        if(!cardActive||cardSpoken)return;
        if(st==='listening')ui.setVadState('listening','麦克风已听着，大声跟我读！');
        else if(st==='unavailable')ui.setVadState('idle','大声跟读一遍，点「我也读啦！」得星星');
        else if(st==='timeout')ui.setVadState('idle','下次再大声跟读哦！');
      },
      onDetected:()=>celebrateVoice(),
    });
  }

  function openCatchCard(kind,isTarget){
    if(promptTimer){clearTimeout(promptTimer);promptTimer=0;}
    if(cardTimer){clearTimeout(cardTimer);cardTimer=0;}
    vad.stop();
    cardActive=true;
    cardKind=kind;
    cardSpoken=false;
    const meta=eduMeta(kind);
    const totalMs=profile.vadEnabled()&&vad.isSupported()?5200:3400;
    ui.showCard({kind,meta,isTarget,durationMs:totalMs});
    // Speak word + playful toddler phrase, then activate VAD mic right after audio finishes
    // so the device's own speaker never self-triggers the microphone.
    sound.speak({
      text:`${meta.en}! ${meta.phrase}`,
      lang:'en-US',
      audioUrl:meta.audio,
      rate:.88,
      pitch:1.08,
      onEnd:()=>{
        if(cardActive&&!cardSpoken)startListeningForCard();
      },
    });
    cardTimer=setTimeout(()=>closeCard({askNext:true}),totalMs);
  }

  // Bind UI & parent settings interactions
  ui.bindEvents({
    onReplay:()=>{if(targetKind){ui.pulsePrompt();speakPrompt(targetKind,'Find the');}},
    onHint:()=>{if(targetKind){ui.revealHint(2500);speakPrompt(targetKind,'Look! Find the');}},
    onSkip:()=>{
      if(!profile.isActive()||!currentStage)return;
      assignTarget(currentToys,{speak:true,exclude:targetKind,prefix:'Find the'});
    },
    onCardSpeak:()=>{
      if(!cardActive||!cardKind)return;
      const meta=eduMeta(cardKind);
      vad.stop();
      if(cardTimer)clearTimeout(cardTimer);
      ui.restartCardBar(4200);
      cardTimer=setTimeout(()=>closeCard({askNext:true}),4200);
      sound.speak({
        text:`${meta.en}! ${meta.phrase}`,
        lang:'en-US',
        audioUrl:meta.audio,
        rate:.86,
        pitch:1.08,
        onEnd:()=>{if(cardActive&&!cardSpoken)startListeningForCard();},
      });
    },
    onCardCheer:()=>celebrateVoice(),
    onCardClose:()=>closeCard({askNext:true}),
    onModeChange:nextMode=>{
      draftMode=nextMode===EDU_MODES.EN_L1?EDU_MODES.EN_L1:EDU_MODES.OFF;
      ui.renderParent({...profile.summary(),mode:draftMode,vad:draftVad});
    },
    onVadChange:checked=>{
      draftVad=Boolean(checked);
      ui.renderParent({...profile.summary(),mode:draftMode,vad:draftVad});
    },
    onReset:()=>{
      profile.resetProgress();
      ui.renderParent({...profile.summary(),mode:draftMode,vad:draftVad});
    },
  });

  // Sync parent settings draft when opening & commit when saving (strictly independent of wallet.js!)
  const parentOpen=document.getElementById('parent-open');
  const parentSave=document.getElementById('parent-save');
  const pinForm=document.getElementById('pin-form');
  function refreshParentPanel(){
    profile.sync();
    draftMode=profile.mode();
    draftVad=profile.vadEnabled();
    ui.renderParent(profile.summary());
  }
  parentOpen?.addEventListener('click',refreshParentPanel);
  pinForm?.addEventListener('submit',()=>setTimeout(refreshParentPanel,60));
  parentSave?.addEventListener('click',()=>{
    profile.setConfig({mode:draftMode,vad:draftVad});
    if(!profile.isActive()){
      clearTimers();vad.stop();ui.hideCard();ui.hidePrompt();targetKind=null;
    }
  });
  window.addEventListener('storage',e=>{
    if(e.key==='toy-park-edu-v1'||e.key===null)refreshParentPanel();
  });

  return {
    isActive:()=>profile.isActive(),
    mode:()=>profile.mode(),
    targetKind:()=>profile.isActive()?targetKind:null,
    isCardOpen:()=>cardActive||ui.isCardOpen(),
    closeCard:()=>closeCard({askNext:true}),
    onEnterStage(stage,toys){
      clearTimers();vad.stop();ui.hideCard();cardActive=false;
      currentStage=stage;currentToys=toys||[];
      profile.sync();
      if(!profile.isActive()){targetKind=null;ui.hidePrompt();return;}
      assignTarget(currentToys,{speak:true,delayMs:340,prefix:'Find the'});
    },
    onBoardChanged(stage,toys){
      if(stage!==currentStage)return;
      currentToys=toys||[];
      if(!profile.isActive()){targetKind=null;ui.hidePrompt();return;}
      const available=liveKinds(currentToys);
      if(!available.length){targetKind=null;ui.hidePrompt();return;}
      if(!cardActive&&(!targetKind||!available.includes(targetKind))){
        assignTarget(currentToys,{speak:true,delayMs:260,prefix:'Find the'});
      }
    },
    onTapToy(toy){
      if(!profile.isActive()||!toy?.kind)return;
      const meta=eduMeta(toy.kind);
      profile.recordExposure(toy.kind);
      sound.speak({text:`${meta.en}!`,lang:'en-US',audioUrl:meta.audio,rate:.88,pitch:1.10});
    },
    catchChance(baseChance,toy){
      if(!profile.isActive()||!toy?.kind)return baseChance;
      if(toy.kind===targetKind){
        // Reward finding the right English toy while preserving explicit 0% parent setting.
        return baseChance===0?0:Math.max(baseChance,Math.min(95,baseChance+40));
      }
      return baseChance;
    },
    onCatch(toy,stage,toys){
      currentToys=toys||[];
      if(!profile.isActive()||!toy?.kind)return;
      const isTarget=toy.kind===targetKind;
      profile.recordCatch(toy.kind,isTarget);
      if(isTarget)targetKind=null;
      openCatchCard(toy.kind,isTarget);
    },
    onSlip(toy){
      if(!profile.isActive()||!toy?.kind||!targetKind)return;
      if(toy.kind!==targetKind){
        const other=eduMeta(toy.kind),goal=eduMeta(targetKind);
        ui.pulsePrompt();
        sound.speak({text:`That is ${other.en}. Find the ${goal.en}!`,lang:'en-US',rate:.90,pitch:1.08});
      }
    },
    onWin(){
      // Close any active catch card cleanly so the victory medal takes center stage.
      closeCard({askNext:false});
      ui.hidePrompt();
    },
    onLeaveStage(){
      clearTimers();
      vad.stop();
      cardActive=false;
      currentStage=null;
      currentToys=[];
      targetKind=null;
      ui.hideCard();
      ui.hidePrompt();
    },
  };
}
