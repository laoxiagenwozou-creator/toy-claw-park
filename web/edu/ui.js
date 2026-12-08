import {EDU_MODES} from './profile.js';

const $=id=>document.getElementById(id);

function titleCase(str){
  return String(str||'').replace(/\b[a-z]/g,ch=>ch.toUpperCase());
}

export function createEduUI({renderPortrait}){
  const viewport=$('viewport');
  const app=$('park-app');

  // 1) In-stage target HUD prompt pill (idempotent mount)
  let prompt=$('edu-prompt');
  if(!prompt){
    prompt=document.createElement('div');
    prompt.id='edu-prompt';
    prompt.className='edu-prompt';
    prompt.hidden=true;
    prompt.setAttribute('role','region');
    prompt.setAttribute('aria-label','英语寻宝目标');
    prompt.innerHTML=`
      <button type="button" id="edu-replay" class="edu-speak-btn" aria-label="再听一遍英语目标">🔊</button>
      <div class="edu-prompt-copy">
        <span class="edu-prompt-kicker">Find</span>
        <strong id="edu-target-word" class="edu-prompt-word"></strong>
      </div>
      <div id="edu-hint-chip" class="edu-prompt-hint" hidden><span id="edu-hint-pic" class="portrait" aria-hidden="true"></span></div>
      <button type="button" id="edu-hint-btn" class="edu-icon-btn" aria-label="看小提示" aria-pressed="false" title="看小提示">💡</button>
      <button type="button" id="edu-skip-btn" class="edu-icon-btn" aria-label="换一个英语目标" title="换一个">↻</button>
    `;
    viewport?.append(prompt);
  }

  // 2) 3-second ear-training & VAD follow-along flashcard overlay (idempotent mount)
  let veil=$('edu-card-veil');
  if(!veil){
    veil=document.createElement('section');
    veil.id='edu-card-veil';
    veil.className='edu-card-veil';
    veil.hidden=true;
    veil.setAttribute('role','dialog');
    veil.setAttribute('aria-modal','true');
    veil.setAttribute('aria-labelledby','edu-card-word');
    veil.innerHTML=`
      <div id="edu-card" class="edu-card">
        <div class="edu-card-pic">
          <span id="edu-card-badge" class="edu-card-badge">★ 抓对啦</span>
          <span id="edu-card-portrait" class="portrait" aria-hidden="true"></span>
        </div>
        <div class="edu-card-body">
          <p id="edu-card-kicker" class="edu-card-kicker">LISTEN &amp; SAY</p>
          <h3 id="edu-card-word" class="edu-card-word"></h3>
          <p id="edu-card-phrase" class="edu-card-phrase"></p>
          <div id="edu-vad-bar" class="edu-vad-bar">
            <span class="edu-waves" id="edu-waves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            <span id="edu-vad-text">仔细听，准备跟我读…</span>
          </div>
          <div class="edu-card-actions">
            <button type="button" id="edu-card-speak" class="edu-btn-speak">🔊 再听一遍</button>
            <button type="button" id="edu-card-cheer" class="edu-btn-cheer">🎤 我也读啦！</button>
            <button type="button" id="edu-card-close" class="edu-btn-go">继续抓</button>
          </div>
        </div>
        <div class="edu-card-progress" aria-hidden="true"><i id="edu-card-bar"></i></div>
      </div>
    `;
    app?.append(veil);
  }

  // 3) Parent Settings Learning Section (idempotent mount before #parent-controls .dialog-actions)
  const parentControls=$('parent-controls');
  let parentBox=$('edu-parent-box');
  if(parentControls&&!parentBox){
    parentBox=document.createElement('section');
    parentBox.id='edu-parent-box';
    parentBox.className='edu-parent-box';
    parentBox.setAttribute('aria-label','英语启蒙学习设置');
    parentBox.innerHTML=`
      <div class="edu-parent-head">
        <h3>英语启蒙学习模式</h3>
        <span id="edu-parent-tag" class="edu-parent-tag">纯玩模式</span>
      </div>
      <div class="edu-mode-pills" role="group" aria-label="学习模式选择">
        <button type="button" class="edu-mode-pill" data-edu-mode="off" aria-pressed="true">关闭（纯玩）</button>
        <button type="button" class="edu-mode-pill" data-edu-mode="en-l1" aria-pressed="false">英语启蒙 L1（4.5岁）</button>
      </div>
      <p id="edu-mode-help" class="edu-parent-note">关闭时与原版完全一致；开启后听英语定向抓娃，连失 2 次自动出现金色光圈 100% 保底，抓中弹出 3 秒磨耳朵图卡。</p>
      <label class="limit-row" for="edu-vad-toggle" id="edu-vad-row" hidden>
        <span>跟读声控鼓励（本地测音量）</span>
        <input type="checkbox" id="edu-vad-toggle" role="switch" checked>
        <i aria-hidden="true"></i>
      </label>
      <div class="edu-report" id="edu-report">
        <div class="edu-report-metrics" id="edu-report-metrics"></div>
        <div class="edu-report-words" id="edu-report-words"></div>
        <div class="edu-review-block" id="edu-review-block" hidden>
          <span class="edu-review-label">今日待巩固</span>
          <div class="edu-report-words" id="edu-review-words"></div>
        </div>
        <div class="edu-report-foot">
          <button type="button" id="edu-export" class="edu-io-btn">导出学习进度</button>
          <button type="button" id="edu-import" class="edu-io-btn">导入学习进度</button>
          <input type="file" id="edu-import-file" accept="application/json,.json" hidden>
          <button type="button" id="edu-reset">清空学习记录</button>
        </div>
        <p id="edu-io-note" class="edu-io-note" role="status" hidden></p>
      </div>
    `;
    const actions=parentControls.querySelector('.dialog-actions');
    if(actions)parentControls.insertBefore(parentBox,actions);
    else parentControls.append(parentBox);
  }

  let hintTimer=0;
  function clearHint(){
    if(hintTimer){clearTimeout(hintTimer);hintTimer=0;}
    const chip=$('edu-hint-chip'),btn=$('edu-hint-btn');
    if(chip)chip.hidden=true;
    if(btn)btn.setAttribute('aria-pressed','false');
  }

  function showPrompt(kind,meta){
    clearHint();
    $('edu-target-word').textContent=titleCase(meta.en);
    prompt.dataset.target=kind;
    renderPortrait($('edu-hint-pic'),kind);
    prompt.hidden=false;
    prompt.classList.remove('is-nudge');
  }
  function setPromptMeta({missStreak=0,halo=false}){
    prompt.dataset.missStreak=String(missStreak);
    prompt.dataset.halo=String(Boolean(halo));
  }
  function hidePrompt(){
    clearHint();
    prompt.hidden=true;
    delete prompt.dataset.target;
    prompt.dataset.missStreak='0';
    prompt.dataset.halo='false';
  }
  function pulsePrompt(){
    prompt.classList.remove('is-nudge');
    void prompt.offsetWidth;
    prompt.classList.add('is-nudge');
  }
  function revealHint(ms=2400){
    clearHint();
    const chip=$('edu-hint-chip'),btn=$('edu-hint-btn');
    if(!chip||!btn)return;
    chip.hidden=false;
    btn.setAttribute('aria-pressed','true');
    hintTimer=setTimeout(clearHint,ms);
  }

  function setVadLevel(level){
    const bars=$('edu-waves')?.children;
    if(!bars)return;
    const weights=[.55,.85,1,.80,.50];
    for(let i=0;i<bars.length;i++){
      const px=Math.round(5+Math.min(1,level)*14*weights[i]);
      bars[i].style.height=px+'px';
    }
  }
  function setVadState(state,text,{hideMic=false}={}){
    const bar=$('edu-vad-bar'),label=$('edu-vad-text'),cheer=$('edu-card-cheer');
    if(!bar||!label)return;
    bar.dataset.vadState=state;
    bar.classList.toggle('is-listening',state==='listening');
    bar.classList.toggle('is-celebrate',state==='celebrate');
    bar.classList.toggle('is-no-mic',hideMic);
    if(cheer&&hideMic&&!cheer.hidden)cheer.textContent='★ 我也读啦！';
    else if(cheer&&!hideMic&&!cheer.hidden)cheer.textContent='🎤 我也读啦！';
    if(text)label.textContent=text;
    if(state!=='listening')setVadLevel(state==='celebrate'?.85:0);
  }

  function showCard({kind,meta,isTarget,durationMs}){
    renderPortrait($('edu-card-portrait'),kind);
    $('edu-card').classList.remove('is-celebrate');
    $('edu-card-badge').textContent=isTarget?'★ 找对啦！':'✦ 认识新词';
    $('edu-card-kicker').textContent=isTarget?'GREAT CATCH · LISTEN & SAY':'NEW WORD · LISTEN & SAY';
    $('edu-card-word').textContent=titleCase(meta.en);
    $('edu-card-phrase').textContent=meta.phrase;
    $('edu-card-cheer').hidden=false;
    setVadState('stopped','仔细听，准备大声跟读…',{hideMic:false});
    const bar=$('edu-card-bar');
    if(bar){
      bar.style.transition='none';
      bar.style.transform='scaleX(1)';
      void bar.offsetWidth;
      bar.style.transition=`transform ${Math.max(500,durationMs)}ms linear`;
      bar.style.transform='scaleX(0)';
    }
    veil.hidden=false;
    $('edu-card-close').focus({preventScroll:true});
  }
  function restartCardBar(durationMs){
    const bar=$('edu-card-bar');
    if(!bar)return;
    bar.style.transition='none';
    bar.style.transform='scaleX(1)';
    void bar.offsetWidth;
    bar.style.transition=`transform ${Math.max(500,durationMs)}ms linear`;
    bar.style.transform='scaleX(0)';
  }
  function celebrateCard(){
    $('edu-card').classList.add('is-celebrate');
    $('edu-card-badge').textContent='★ Awesome!';
    $('edu-card-cheer').hidden=true;
    setVadState('celebrate','太棒啦！读得真响亮 ★',{hideMic:false});
  }
  function hideCard(){
    veil.hidden=true;
    $('edu-card').classList.remove('is-celebrate');
    setVadLevel(0);
  }
  function isCardOpen(){return !veil.hidden;}

  function showIONote(message='',isError=false){
    const el=$('edu-io-note');
    if(!el)return;
    el.textContent=message;
    el.classList.toggle('is-error',Boolean(isError));
    el.hidden=!message;
  }

  function renderParent(summary){
    if(!parentBox)return;
    const active=summary.mode!==EDU_MODES.OFF;
    $('edu-parent-tag').textContent=active?'英语启蒙 L1':'纯玩模式';
    for(const btn of parentBox.querySelectorAll('.edu-mode-pill')){
      btn.setAttribute('aria-pressed',String(btn.dataset.eduMode===summary.mode));
    }
    $('edu-vad-row').hidden=!active;
    $('edu-vad-toggle').checked=summary.vad;
    $('edu-report-metrics').innerHTML=`
      <span>已听词 <strong>${summary.learned}</strong> 个</span>
      <span>定向抓中 <strong>${summary.targetHits}</strong> 次</span>
      <span>开口跟读 <strong>${summary.spoken}</strong> 次</span>
    `;
    const wordsEl=$('edu-report-words');
    wordsEl.replaceChildren();
    if(summary.recent.length){
      for(const w of summary.recent){
        const chip=document.createElement('span');
        chip.className='edu-word-chip';
        chip.innerHTML=`${titleCase(w.en)} <small>${w.zh}</small>`;
        wordsEl.append(chip);
      }
    }else{
      const empty=document.createElement('span');
      empty.className='edu-parent-note';
      empty.textContent='开启「英语启蒙 L1」后，这里会记录宝贝听过和跟读过的英文词。';
      wordsEl.append(empty);
    }
    const reviewBlock=$('edu-review-block'),reviewEl=$('edu-review-words');
    if(reviewBlock&&reviewEl){
      reviewEl.replaceChildren();
      const list=summary.reviewWords||[];
      reviewBlock.hidden=!list.length;
      for(const w of list){
        const chip=document.createElement('span');
        chip.className='edu-word-chip is-review';
        chip.innerHTML=`${titleCase(w.en)} <small>${w.zh}</small>`;
        reviewEl.append(chip);
      }
    }
    $('edu-reset').hidden=!summary.learned&&!summary.targetHits&&!summary.spoken&&!(summary.reviewWords?.length);
  }

  return {
    prompt,veil,parentBox,
    showPrompt,setPromptMeta,hidePrompt,pulsePrompt,revealHint,
    showCard,restartCardBar,celebrateCard,hideCard,isCardOpen,
    setVadLevel,setVadState,
    renderParent,showIONote,
    bindEvents({onReplay,onHint,onSkip,onCardSpeak,onCardCheer,onCardClose,onModeChange,onVadChange,onReset,onExport,onImportText}){
      $('edu-replay')?.addEventListener('click',onReplay);
      $('edu-hint-btn')?.addEventListener('click',onHint);
      $('edu-skip-btn')?.addEventListener('click',onSkip);
      $('edu-card-speak')?.addEventListener('click',onCardSpeak);
      $('edu-card-cheer')?.addEventListener('click',onCardCheer);
      $('edu-card-close')?.addEventListener('click',onCardClose);
      veil.addEventListener('click',e=>{if(e.target===veil)onCardClose();});
      if(parentBox){
        for(const btn of parentBox.querySelectorAll('.edu-mode-pill')){
          btn.addEventListener('click',()=>onModeChange(btn.dataset.eduMode));
        }
        $('edu-vad-toggle')?.addEventListener('change',e=>onVadChange(e.target.checked));
        $('edu-reset')?.addEventListener('click',onReset);
        $('edu-export')?.addEventListener('click',onExport);
        $('edu-import')?.addEventListener('click',()=>$('edu-import-file')?.click());
        $('edu-import-file')?.addEventListener('change',async e=>{
          const input=e.target,file=input.files?.[0];
          if(!file)return;
          try{
            const text=await file.text();
            onImportText(text);
          }catch{
            showIONote('读取文件失败，请重试。',true);
          }finally{
            input.value='';
          }
        });
      }
    },
  };
}
