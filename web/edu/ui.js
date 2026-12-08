import {EDU_MODES} from './profile.js';

const $=id=>document.getElementById(id);

const MODE_LABELS={
  [EDU_MODES.OFF]:'纯玩模式',
  [EDU_MODES.EN_L1]:'英语启蒙 L1',
  [EDU_MODES.MATH_L1]:'数学专注 L1',
  [EDU_MODES.MIX_L2]:'双语进阶 L2',
};

const MODE_HELP={
  [EDU_MODES.OFF]:'关闭时与原版完全一致；开启任意学习模式即可体验定向抓娃、魔法赚币机与超级爪力充能。',
  [EDU_MODES.EN_L1]:'适合 4.5 岁：听英语单词定向抓娃，连失 2 次出现金色光圈 100% 保底，抓中弹出 3 秒磨耳朵图卡；没币时可用 5 以内数数赚币。',
  [EDU_MODES.MATH_L1]:'适合 4.5 岁数感启蒙：结合 3D 玩具具象演示 5 以内点数与加法，配套魔法赚币机与看图计数超级充能。',
  [EDU_MODES.MIX_L2]:'适合 5–6 岁+ 进阶：双属性英文指令（颜色+特征）+ Phonics 首音素提示 + 10 以内实物加减运算。',
};

function titleCase(str){
  return String(str||'').replace(/\b[a-z]/g,ch=>ch.toUpperCase());
}

function buildDotSpans(count){
  const wrap=document.createElement('span');
  wrap.className='edu-choice-dots';
  wrap.setAttribute('aria-hidden','true');
  for(let i=0;i<count;i++)wrap.append(document.createElement('i'));
  return wrap;
}

export function createEduUI({renderPortrait}){
  const viewport=$('viewport');
  const app=$('park-app');
  const consoleBar=document.querySelector('.console-bar');

  // 1) In-stage target HUD prompt pill (idempotent mount)
  let prompt=$('edu-prompt');
  if(!prompt){
    prompt=document.createElement('div');
    prompt.id='edu-prompt';
    prompt.className='edu-prompt';
    prompt.hidden=true;
    prompt.setAttribute('role','region');
    prompt.setAttribute('aria-label','学习寻宝目标');
    prompt.innerHTML=`
      <button type="button" id="edu-replay" class="edu-speak-btn" aria-label="再听一遍目标">🔊</button>
      <div class="edu-prompt-copy">
        <span id="edu-prompt-kicker" class="edu-prompt-kicker">Find</span>
        <strong id="edu-target-word" class="edu-prompt-word"></strong>
        <span id="edu-prompt-phonics" class="edu-phonics-badge" hidden></span>
        <span id="edu-prompt-dots" class="edu-math-dots" hidden aria-hidden="true"></span>
      </div>
      <div id="edu-hint-chip" class="edu-prompt-hint" hidden><span id="edu-hint-pic" class="portrait" aria-hidden="true"></span></div>
      <button type="button" id="edu-hint-btn" class="edu-icon-btn" aria-label="看小提示" aria-pressed="false" title="看小提示">💡</button>
      <button type="button" id="edu-skip-btn" class="edu-icon-btn" aria-label="换一个目标" title="换一个">↻</button>
    `;
    viewport?.append(prompt);
  }

  // 2) Super Claw Charge button inside .console-bar (idempotent mount, hidden in pure-play mode)
  let superBtn=$('edu-super-btn');
  if(consoleBar&&!superBtn){
    superBtn=document.createElement('button');
    superBtn.type='button';
    superBtn.id='edu-super-btn';
    superBtn.className='glass-key edu-super-btn';
    superBtn.hidden=true;
    superBtn.dataset.charged='false';
    superBtn.setAttribute('aria-label','超级爪力充能');
    superBtn.innerHTML=`<span aria-hidden="true">⚡</span><span id="edu-super-label">超级充能</span>`;
    const viewOptions=$('view-options');
    if(viewOptions)consoleBar.insertBefore(superBtn,viewOptions);
    else consoleBar.append(superBtn);
  }

  // 3) 3-second ear-training & VAD follow-along flashcard overlay (idempotent mount)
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
          <span id="edu-card-phonics" class="edu-card-phonics" hidden></span>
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

  // 4) Magic Coin Machine full-screen light modal (idempotent mount)
  let coinVeil=$('edu-coin-veil');
  if(!coinVeil){
    coinVeil=document.createElement('section');
    coinVeil.id='edu-coin-veil';
    coinVeil.className='edu-modal-veil';
    coinVeil.hidden=true;
    coinVeil.setAttribute('role','dialog');
    coinVeil.setAttribute('aria-modal','true');
    coinVeil.setAttribute('aria-labelledby','edu-coin-title');
    coinVeil.innerHTML=`
      <div id="edu-coin-card" class="edu-math-card">
        <div class="edu-coin-shower" id="edu-coin-shower" aria-hidden="true"></div>
        <header class="edu-math-head">
          <h3 id="edu-coin-title" class="edu-math-title"><span class="edu-coin-icon" aria-hidden="true">★</span><span>魔法赚币机</span><span class="edu-math-reward">+3 枚游戏币</span></h3>
          <div class="edu-math-tools">
            <button type="button" id="edu-coin-speak" class="edu-speak-btn" aria-label="再读一遍题目">🔊</button>
            <button type="button" id="edu-coin-close" class="edu-math-close" aria-label="关闭魔法赚币机">×</button>
          </div>
        </header>
        <div id="edu-coin-stage" class="edu-math-stage" aria-label="实物题目图示"></div>
        <p id="edu-coin-prompt" class="edu-math-prompt"></p>
        <p id="edu-coin-sub" class="edu-math-sub"></p>
        <div id="edu-coin-choices" class="edu-math-choices" role="group" aria-label="选择正确数字"></div>
      </div>
    `;
    app?.append(coinVeil);
  }

  // 5) Super Claw Charge quick quiz modal (idempotent mount)
  let superVeil=$('edu-super-veil');
  if(!superVeil){
    superVeil=document.createElement('section');
    superVeil.id='edu-super-veil';
    superVeil.className='edu-modal-veil';
    superVeil.hidden=true;
    superVeil.setAttribute('role','dialog');
    superVeil.setAttribute('aria-modal','true');
    superVeil.setAttribute('aria-labelledby','edu-super-title');
    superVeil.innerHTML=`
      <div id="edu-super-card" class="edu-math-card">
        <header class="edu-math-head">
          <h3 id="edu-super-title" class="edu-math-title"><span aria-hidden="true">⚡</span><span>超级爪力充能</span><span class="edu-math-reward">本次 100% 必中</span></h3>
          <div class="edu-math-tools">
            <button type="button" id="edu-super-speak" class="edu-speak-btn" aria-label="再听一遍题目">🔊</button>
            <button type="button" id="edu-super-close" class="edu-math-close" aria-label="关闭超级充能">×</button>
          </div>
        </header>
        <div id="edu-super-stage" class="edu-math-stage"></div>
        <p id="edu-super-prompt" class="edu-math-prompt"></p>
        <p id="edu-super-sub" class="edu-math-sub"></p>
        <div id="edu-super-choices"></div>
      </div>
    `;
    app?.append(superVeil);
  }

  // 6) Parent Settings Learning Section (idempotent mount before #parent-controls .dialog-actions)
  const parentControls=$('parent-controls');
  let parentBox=$('edu-parent-box');
  if(parentControls&&!parentBox){
    parentBox=document.createElement('section');
    parentBox.id='edu-parent-box';
    parentBox.className='edu-parent-box';
    parentBox.setAttribute('aria-label','启蒙学习设置');
    parentBox.innerHTML=`
      <div class="edu-parent-head">
        <h3>启蒙学习模式</h3>
        <span id="edu-parent-tag" class="edu-parent-tag">纯玩模式</span>
      </div>
      <div class="edu-mode-pills" role="group" aria-label="学习模式选择">
        <button type="button" class="edu-mode-pill" data-edu-mode="off" aria-pressed="true">关闭（纯玩）</button>
        <button type="button" class="edu-mode-pill" data-edu-mode="en-l1" aria-pressed="false">英语启蒙 L1</button>
        <button type="button" class="edu-mode-pill" data-edu-mode="math-l1" aria-pressed="false">数学专注 L1</button>
        <button type="button" class="edu-mode-pill" data-edu-mode="mix-l2" aria-pressed="false">双语进阶 L2</button>
      </div>
      <p id="edu-mode-help" class="edu-parent-note">${MODE_HELP[EDU_MODES.OFF]}</p>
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

  let hintTimer=0,pulseTimers=[],cardOpenedAt=0,coinOpenedAt=0,superOpenedAt=0;
  function clearPulseTimers(){
    for(const t of pulseTimers)clearTimeout(t);
    pulseTimers=[];
  }
  function clearHint(){
    if(hintTimer){clearTimeout(hintTimer);hintTimer=0;}
    const chip=$('edu-hint-chip'),btn=$('edu-hint-btn');
    if(chip&&prompt.dataset.keepHint!=='true')chip.hidden=true;
    if(btn)btn.setAttribute('aria-pressed','false');
  }

  function showPrompt({kind,kicker='Find',word='',phonics=null,dots=null,alwaysShowHint=false}){
    clearHint();
    prompt.dataset.keepHint=alwaysShowHint?'true':'false';
    $('edu-prompt-kicker').textContent=kicker;
    $('edu-target-word').textContent=word;
    const phonicsEl=$('edu-prompt-phonics');
    if(phonicsEl){
      phonicsEl.hidden=!phonics;
      phonicsEl.textContent=phonics?`${phonics.letters} · ${phonics.phoneme}`:'';
    }
    const dotsEl=$('edu-prompt-dots');
    if(dotsEl){
      dotsEl.replaceChildren();
      if(dots&&dots.a>0){
        for(let i=0;i<dots.a;i++)dotsEl.append(document.createElement('i'));
        if(dots.b>0){
          const plus=document.createElement('span');
          plus.className='edu-dot-plus';plus.textContent='+';
          dotsEl.append(plus);
          for(let i=0;i<dots.b;i++)dotsEl.append(document.createElement('i'));
        }
        dotsEl.hidden=false;
      }else{
        dotsEl.hidden=true;
      }
    }
    prompt.dataset.target=kind;
    renderPortrait($('edu-hint-pic'),kind);
    $('edu-hint-chip').hidden=!alwaysShowHint;
    prompt.hidden=false;
    prompt.classList.remove('is-nudge');
  }

  function setPromptMeta({missStreak=0,halo=false,mode='off'}={}){
    prompt.dataset.missStreak=String(missStreak);
    prompt.dataset.halo=String(Boolean(halo));
    if(mode)prompt.dataset.eduMode=mode;
  }

  function hidePrompt(){
    prompt.dataset.keepHint='false';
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
    if(prompt.dataset.keepHint!=='true')hintTimer=setTimeout(clearHint,ms);
  }

  function syncSuperButton({visible=false,charged=false,disabled=false}){
    if(!superBtn)return;
    superBtn.hidden=!visible;
    consoleBar?.classList.toggle('has-edu-super',Boolean(visible));
    superBtn.dataset.charged=String(Boolean(charged));
    superBtn.disabled=Boolean(disabled)||Boolean(charged);
    const label=$('edu-super-label');
    if(label)label.textContent=charged?'超级爪100%':'超级充能';
    $('grab')?.classList.toggle('is-super-claw',Boolean(visible&&charged));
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

  function showCard({kind,meta,isTarget,durationMs,titleOverride=null,phraseOverride=null,phonics=null}){
    renderPortrait($('edu-card-portrait'),kind);
    $('edu-card').classList.remove('is-celebrate');
    $('edu-card-badge').textContent=isTarget?'★ 找对啦！':'✦ 认识新词';
    $('edu-card-kicker').textContent=isTarget?'GREAT CATCH · LISTEN & SAY':'NEW WORD · LISTEN & SAY';
    $('edu-card-word').textContent=titleOverride||titleCase(meta.en);
    const phEl=$('edu-card-phonics');
    if(phEl){
      phEl.hidden=!phonics;
      phEl.textContent=phonics?`Phonics: ${phonics.letters} ${phonics.phoneme}`:'';
    }
    $('edu-card-phrase').textContent=phraseOverride||meta.phrase;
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
    cardOpenedAt=performance.now();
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

  // Render concrete 3D toy portraits inside a math stage container
  function fillMathStage(stageEl,question){
    stageEl.replaceChildren();
    const makeItem=(removed=false)=>{
      const box=document.createElement('div');
      box.className='edu-math-item'+(removed?' is-removed':'');
      const pic=document.createElement('span');
      pic.className='portrait';
      pic.setAttribute('aria-hidden','true');
      renderPortrait(pic,question.kind);
      box.append(pic);
      return box;
    };
    if(question.op==='add'){
      const g1=document.createElement('div');g1.className='edu-math-group';
      for(let i=0;i<question.a;i++)g1.append(makeItem(false));
      const op=document.createElement('span');op.className='edu-math-op';op.textContent='＋';
      const g2=document.createElement('div');g2.className='edu-math-group';
      for(let i=0;i<question.b;i++)g2.append(makeItem(false));
      stageEl.append(g1,op,g2);
    }else if(question.op==='sub'){
      const g=document.createElement('div');g.className='edu-math-group';
      const keep=question.a-question.b;
      for(let i=0;i<question.a;i++)g.append(makeItem(i>=keep));
      stageEl.append(g);
    }else{
      const g=document.createElement('div');g.className='edu-math-group';
      for(let i=0;i<question.a;i++)g.append(makeItem(false));
      stageEl.append(g);
    }
  }

  function pulseCountItems(stageEl){
    clearPulseTimers();
    const items=[...stageEl.querySelectorAll('.edu-math-item:not(.is-removed)')];
    items.forEach((el,idx)=>{
      el.classList.remove('is-count-pulse');
      const t1=setTimeout(()=>el.classList.add('is-count-pulse'),idx*320);
      const t2=setTimeout(()=>el.classList.remove('is-count-pulse'),idx*320+420);
      pulseTimers.push(t1,t2);
    });
  }

  function fillMathChoices(holder,question,onPick){
    holder.className='edu-math-choices';
    holder.replaceChildren();
    for(const num of question.choices){
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='edu-math-choice';
      btn.dataset.choice=String(num);
      btn.dataset.correct=String(num===question.answer);
      btn.setAttribute('aria-label',`${num}`);
      const nEl=document.createElement('strong');
      nEl.className='edu-choice-num';
      nEl.textContent=String(num);
      btn.append(nEl,buildDotSpans(num));
      btn.addEventListener('click',()=>onPick(num,btn));
      holder.append(btn);
    }
  }

  function showCoinMachine(question,onPick){
    clearPulseTimers();
    const card=$('edu-coin-card'),shower=$('edu-coin-shower');
    card.classList.remove('is-win');
    card.dataset.answer=String(question.answer);
    card.dataset.op=question.op;
    card.dataset.level=String(question.level);
    shower.replaceChildren();
    fillMathStage($('edu-coin-stage'),question);
    $('edu-coin-prompt').textContent=question.promptZh;
    $('edu-coin-sub').textContent=question.promptEn;
    fillMathChoices($('edu-coin-choices'),question,onPick);
    coinVeil.hidden=false;
    coinOpenedAt=performance.now();
    $('edu-coin-choices').querySelector('button')?.focus({preventScroll:true});
  }

  function celebrateCoinWin(btn){
    $('edu-coin-card').classList.add('is-win');
    btn?.classList.add('is-correct');
    $('edu-coin-prompt').textContent='答对啦！魔法赚币机送你 3 枚游戏币！';
    $('edu-coin-sub').textContent='Awesome! +3 Coins!';
    const shower=$('edu-coin-shower');
    shower.replaceChildren();
    for(let i=0;i<6;i++){
      const c=document.createElement('span');
      c.className='edu-coin-drop';
      c.textContent='★';
      c.style.left=`${14+i*14}%`;
      c.style.animationDelay=`${i*80}ms`;
      shower.append(c);
    }
  }

  function showCoinNotice(zh,en,{win=false,btn=null}={}){
    $('edu-coin-card').classList.toggle('is-win',Boolean(win));
    if(btn&&win)btn.classList.add('is-correct');
    $('edu-coin-prompt').textContent=zh;
    $('edu-coin-sub').textContent=en;
    $('edu-coin-shower').replaceChildren();
  }

  function markCoinWrong(btn,question){
    if(btn){
      btn.classList.remove('is-wrong');
      void btn.offsetWidth;
      btn.classList.add('is-wrong');
    }
    $('edu-coin-prompt').textContent='没关系，我们一起数一数！';
    $('edu-coin-sub').textContent=question.explainZh;
    pulseCountItems($('edu-coin-stage'));
  }

  function hideCoinMachine(){
    clearPulseTimers();
    coinVeil.hidden=true;
    $('edu-coin-card')?.classList.remove('is-win');
    $('edu-coin-shower')?.replaceChildren();
  }

  function showSuperQuiz(quiz,onPick){
    clearPulseTimers();
    const card=$('edu-super-card'),stage=$('edu-super-stage'),choices=$('edu-super-choices');
    card.classList.remove('is-win');
    card.dataset.quizKind=quiz.kind;
    if(quiz.kind==='listen'){
      card.dataset.answer=quiz.answerKind;
      stage.replaceChildren();
      const big=document.createElement('div');
      big.style.display='grid';big.style.gap='6px';big.style.justifyItems='center';
      const wordEl=document.createElement('strong');
      wordEl.style.fontSize='clamp(22px,4.2dvh,32px)';
      wordEl.style.fontWeight='950';
      wordEl.textContent=quiz.labelEn;
      big.append(wordEl);
      if(quiz.phonics){
        const ph=document.createElement('span');
        ph.className='edu-phonics-badge';
        ph.textContent=`Phonics: ${quiz.phonics.letters} · ${quiz.phonics.phoneme}`;
        big.append(ph);
      }
      stage.append(big);
      $('edu-super-prompt').textContent='听一听，点出对应的玩具！';
      $('edu-super-sub').textContent=quiz.spoken;
      choices.className='edu-listen-choices';
      choices.replaceChildren();
      for(const opt of quiz.options){
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='edu-listen-card';
        btn.dataset.choice=opt.id;
        btn.dataset.correct=String(opt.id===quiz.answerKind);
        btn.setAttribute('aria-label',opt.meta.en);
        const pic=document.createElement('span');
        pic.className='portrait';
        renderPortrait(pic,opt.id);
        btn.append(pic);
        btn.addEventListener('click',()=>onPick(opt.id,btn));
        choices.append(btn);
      }
    }else{
      card.dataset.answer=String(quiz.question.answer);
      fillMathStage(stage,quiz.question);
      $('edu-super-prompt').textContent=quiz.question.promptZh;
      $('edu-super-sub').textContent=quiz.question.promptEn;
      fillMathChoices(choices,quiz.question,onPick);
    }
    superVeil.hidden=false;
    superOpenedAt=performance.now();
    choices.querySelector('button')?.focus({preventScroll:true});
  }

  function celebrateSuperWin(btn){
    $('edu-super-card').classList.add('is-win');
    btn?.classList.add('is-correct');
    $('edu-super-prompt').textContent='⚡ 充能成功！金色超级爪已就绪（本次 100% 必中）';
    $('edu-super-sub').textContent='Super Claw Ready!';
  }

  function markSuperWrong(btn,quiz){
    if(btn){
      btn.classList.remove('is-wrong');
      void btn.offsetWidth;
      btn.classList.add('is-wrong');
    }
    if(quiz.kind==='math'){
      $('edu-super-prompt').textContent='再数一遍试试看！';
      pulseCountItems($('edu-super-stage'));
    }else{
      $('edu-super-prompt').textContent='再听一遍声音，选另一个试试！';
    }
  }

  function hideSuperQuiz(){
    clearPulseTimers();
    superVeil.hidden=true;
    $('edu-super-card')?.classList.remove('is-win');
  }

  function isCardOpen(){return !veil.hidden;}
  function isCoinOpen(){return !coinVeil.hidden;}
  function isSuperOpen(){return !superVeil.hidden;}
  function isAnyModalOpen(){return isCardOpen()||isCoinOpen()||isSuperOpen();}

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
    $('edu-parent-tag').textContent=MODE_LABELS[summary.mode]||'纯玩模式';
    $('edu-mode-help').textContent=MODE_HELP[summary.mode]||MODE_HELP[EDU_MODES.OFF];
    for(const btn of parentBox.querySelectorAll('.edu-mode-pill')){
      btn.setAttribute('aria-pressed',String(btn.dataset.eduMode===summary.mode));
    }
    $('edu-vad-row').hidden=!active;
    $('edu-vad-toggle').checked=summary.vad;
    $('edu-report-metrics').innerHTML=`
      <span>已听词 <strong>${summary.learned}</strong> 个</span>
      <span>定向抓中 <strong>${summary.targetHits}</strong> 次</span>
      <span>开口跟读 <strong>${summary.spoken}</strong> 次</span>
      <span>数学过关 <strong>${summary.mathSolved||0}</strong> 题</span>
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
      empty.textContent='开启任意学习模式后，这里会记录宝贝听过、跟读和练习过的成长足迹。';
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
    const hasStats=summary.learned||summary.targetHits||summary.spoken||summary.mathSolved||(summary.reviewWords?.length);
    $('edu-reset').hidden=!hasStats;
  }

  return {
    prompt,veil,coinVeil,superVeil,superBtn,parentBox,
    showPrompt,setPromptMeta,hidePrompt,pulsePrompt,revealHint,
    syncSuperButton,
    showCard,restartCardBar,celebrateCard,hideCard,
    showCoinMachine,celebrateCoinWin,showCoinNotice,markCoinWrong,hideCoinMachine,
    showSuperQuiz,celebrateSuperWin,markSuperWrong,hideSuperQuiz,
    isCardOpen,isCoinOpen,isSuperOpen,isAnyModalOpen,
    setVadLevel,setVadState,
    renderParent,showIONote,
    bindEvents({
      onReplay,onHint,onSkip,onCardSpeak,onCardCheer,onCardClose,
      onSuperOpen,onSuperSpeak,onSuperClose,
      onCoinSpeak,onCoinClose,
      onModeChange,onVadChange,onReset,onExport,onImportText,
    }){
      $('edu-replay')?.addEventListener('click',onReplay);
      $('edu-hint-btn')?.addEventListener('click',onHint);
      $('edu-skip-btn')?.addEventListener('click',onSkip);
      $('edu-super-btn')?.addEventListener('click',onSuperOpen);
      $('edu-card-speak')?.addEventListener('click',onCardSpeak);
      $('edu-card-cheer')?.addEventListener('click',onCardCheer);
      $('edu-card-close')?.addEventListener('click',onCardClose);
      veil.addEventListener('click',e=>{if(e.target===veil&&performance.now()-cardOpenedAt>350)onCardClose();});
      $('edu-coin-speak')?.addEventListener('click',onCoinSpeak);
      $('edu-coin-close')?.addEventListener('click',onCoinClose);
      coinVeil.addEventListener('click',e=>{if(e.target===coinVeil&&performance.now()-coinOpenedAt>350)onCoinClose();});
      $('edu-super-speak')?.addEventListener('click',onSuperSpeak);
      $('edu-super-close')?.addEventListener('click',onSuperClose);
      superVeil.addEventListener('click',e=>{if(e.target===superVeil&&performance.now()-superOpenedAt>350)onSuperClose();});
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
