import {createGame} from './game.js';
import {createScene} from './scene.js';
import {createCamera} from './camera.js';
import {createAudio} from './audio.js';
import {createPad} from './gamepad.js';
import {SPECIES,SPOTS} from './species.js';
import {icon,logo} from './icons.js';
import waters from './assets/waters.jpg';
import koi from './assets/koi.jpg';
import trout from './assets/trout.jpg';
import clownfish from './assets/clownfish.jpg';
import lanternfish from './assets/lanternfish.jpg';

const $=id=>document.getElementById(id), canvas=$('world'),modal=$('modal'),journal=$('journal-dialog');
const notes=[
  ['Lotus Pond','暖阳 · 淡水荷塘','koi',koi],
  ['Trout Creek','山风 · 清冽溪流','trout',trout],
  ['Coral Cove','晴空 · 热带浅海','clownfish',clownfish],
  ['Midnight Pier','星夜 · 深海码头','lanternfish',lanternfish],
];
const depths=['浅水层','中水层','深水层'];
const audio=createAudio(),keys=new Set();
const saved=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
let sound=saved('stillwater.sound','on')==='on',connected=false,reeling=false,manual={x:0,y:0,distance:1};
let stick={x:0,y:0}, chargePointer=null,reelPointer=null,viewDrag=null,toastTimer,dialogMode=null,dirty=true,frozen=false;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));$('mark').innerHTML=logo;
function toast(message){$('hint').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('hint').textContent='',2300);}
const camera=createCamera(status=>{
  const b=$('camera');b.classList.toggle('enabled',status==='tracking'||status==='searching');
  const label=({tracking:'探头已连接',searching:'寻找双眼',denied:'相机未授权',unavailable:'无可用相机'})[status]||'开启探头';
  b.querySelector('span').textContent=label;b.setAttribute('aria-label',label);b.title=label;
  if(status==='denied'||status==='unavailable')toast(label+'。可用双指或 Alt 拖动探头。');
});
function setSound(){
  audio.setEnabled(sound);$('sound').innerHTML=icon(sound?'volume':'mute');$('sound').setAttribute('aria-pressed',sound);
  $('sound').title=sound?'关闭环境音':'打开环境音';
}
setSound();
$('sound').onclick=()=>{sound=!sound;audio.unlock();setSound();try{localStorage.setItem('stillwater.sound',sound?'on':'off');}catch{}};
const bursts={nibble:[68,.18,.09],bite:[190,.66,.93],hook:[105,.55,.62],leap:[85,.47,.4],catch:[100,.72,.54],splash:[60,.20,.14]};
const game=createGame({rng:location.hash==='#qa' ? window.fishingQARandom : undefined,onEvent(name,payload){
  audio.event(name,payload);
  if(bursts[name])pad.rumble(...bursts[name]);
  if(name==='catch'||name==='leap')setTimeout(()=>pad.rumble(115,.46,.66),155);
  if(name==='tension')pad.rumble(115,.29,payload.intensity*.77);
  if(['phase','spot','depth','catch','saveError'].includes(name))dirty=true;
  if(name==='saveError')toast('存储空间不可用，本次鱼获已保存在当前鱼缸。');
}});
const s=game.state;
const updateWaterDimensions=()=>game.setViewport(canvas.clientWidth,canvas.clientHeight);
new ResizeObserver(updateWaterDimensions).observe(canvas);
updateWaterDimensions();
let scene;
try{scene=createScene(canvas);}catch(e){$('status').textContent='无法启动 3D 视窗，请开启浏览器硬件加速或使用原生 App。';throw e;}
const pad=createPad(command);
if(location.hash==='#qa')window.fishing={
  game,scene,camera,manual,
  setFrozen(value){frozen=!!value;},
  setView(pose){Object.assign(manual,pose);scene.render(s,manual,0);}
};
function closeDialog(){modal.close();dialogMode=null;dirty=true;}
function command(cmd){
  audio.unlock();
  if(journal.open){
    if(cmd==='back'||cmd==='help'){journal.close();return;}
    if(cmd==='aquarium'){journal.close();game.action('aquarium');return;}
    if(cmd==='primaryDown')document.activeElement?.click();
    if(cmd==='prev'||cmd==='next'){journal.close();game.action(cmd);}
    return;
  }
  if(modal.open){
    if(cmd==='back'||cmd==='help'||cmd==='aquarium')closeDialog();
    else if(cmd==='primaryDown')document.activeElement?.click();
    return;
  }
  if(cmd==='help'){openJournal();return;}
  if(cmd==='center'){camera.calibrate();manual.x=manual.y=0;toast('视角已居中');return;}
  if(cmd==='cancelCharge'){if(s.phase==='charging')game.action('back');return;}
  game.action(cmd);
}
function showDialog(mode,title,en,body){
  if(journal.open)journal.close();
  releaseInputs();
  dialogMode=mode;$('modal-title').textContent=title;$('modal-en').textContent=en;$('modal-body').innerHTML=body;
  if(!modal.open)modal.showModal();dirty=true;
}
function showHelp(){
  showDialog('help','操作指南','CONTROLS',
  '<h3>寻找鱼影，等浮漂沉下再扬竿</h3><p>轻点水面选落点，按住抛竿蓄力后松手。切换到鱼所在的水层，轻抖拟饵。浮漂轻点时稍候，黑漂时按下扬竿。遛鱼时向冲刺的反方向控竿，间歇收线，让张力指针停在绿色区域。</p><dl class="control-list"><dt>左摇杆 / 方向键</dt><dd>移动落点、反向控竿</dd><dt>A / 空格</dt><dd>蓄力、抛投、扬竿</dd><dt>RT / R</dt><dd>按住收线，也可旋转右摇杆</dd><dt>X / Y</dt><dd>轻抖拟饵 / 更换水层</dd><dt>LB / RB · Q / E</dt><dd>上一个 / 下一个钓场</dd><dt>Select / Tab</dt><dd>打开水族馆，按 A 投喂</dd><dt>B / Esc</dt><dd>收竿或返回</dd></dl><p>点水面右上方的眼睛启用前摄，正对屏幕稍停即可校准。关闭摄像头时，使用右摇杆、Alt 拖动或双指拖动探头，双击水面回中。</p><button class="dialog-btn" id="recenter">校准视角</button><button class="dialog-btn" id="toggle-camera"></button>');
  $('toggle-camera').textContent=camera.enabled?'关闭摄像头探头':'开启摄像头探头';
  $('toggle-camera').onclick=()=>{closeDialog();$('camera').click();};
  $('recenter').onclick=()=>{closeDialog();command('center');};
}
function showGuide(id){
  const entries=Object.values(SPECIES),seen=new Set(s.collection.map(c=>c.speciesId));
  const species=SPECIES[id];
  if(species){
    const caught=s.collection.filter(c=>c.speciesId===id);
    showDialog('guide',species.name,species.latin,'<p>'+species.description+'</p><p>'+SPOTS[species.spot].name+' · '+depths[species.depth]+' · '+ '★'.repeat(species.stars)+'</p><p>已收藏 '+caught.length+' 尾'+(caught.length?' · 最重 '+Math.max(...caught.map(c=>c.weight))+' kg':'')+'</p><button class="dialog-btn" id="all-fish">返回全部鱼种</button>');
    $('all-fish').onclick=()=>showGuide();return;
  }
  showDialog('guide','鱼类图鉴','SPECIES JOURNAL · '+seen.size+' / '+entries.length,SPOTS.map((spot,i)=>'<h3>'+spot.name+'</h3><div class="catalog">'+spot.species.map(key=>'<button data-fish="'+key+'">'+SPECIES[key].name+'<small>'+depths[SPECIES[key].depth]+' · '+(seen.has(key)?'已收藏':'待发现')+'</small></button>').join('')+'</div>').join(''));
  $('modal-body').querySelectorAll('[data-fish]').forEach(b=>b.onclick=()=>showGuide(b.dataset.fish));
}
$('close').onclick=closeDialog;modal.addEventListener('close',()=>{dialogMode=null;dirty=true;});modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
$('guide').onclick=()=>showGuide();$('help').onclick=showHelp;$('dock').onclick=()=>{journal.close();if(s.phase==='aquarium')command('back');};$('tank').onclick=()=>{journal.close();if(s.phase!=='aquarium')command('aquarium');};$('feed').onclick=()=>command('feed');$('depth').onclick=()=>command('depth');
$('camera').onclick=()=>{if(camera.enabled)camera.stop();else{manual.x=manual.y=0;camera.start();}};
function openJournal(){
  releaseInputs();sync();journal.showModal();
  journal.querySelector('.selected')?.focus({preventScroll:true});
}
$('expand').onclick=openJournal;
$('journal-close').onclick=()=>journal.close();
journal.addEventListener('click',e=>{
  if(e.target!==journal)return;
  const r=journal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)journal.close();
});
$('spots').innerHTML=SPOTS.map((spot,i)=>'<button class="spot-card" data-spot="'+i+'" style="background-position:'+ (i%2?'right':'left')+' '+(i>1?'bottom':'top')+'"><span class="spot-number">0'+(i+1)+'</span><span><strong>'+spot.name+'</strong><em>'+notes[i][0]+'</em></span><span class="selected-label">'+icon('check')+'当前</span></button>').join('');
for(const card of $('spots').children){card.style.backgroundImage='url("'+waters+'")';card.onclick=()=>{audio.unlock();journal.close();game.setSpot(Number(card.dataset.spot));};}

const labels={aim:'待抛竿',charging:'蓄力中',cast:'抛投入水',wait:'等待鱼讯',nibble:'轻口试探 · 稍候',bite:'黑漂！立即扬竿',fight:'遛鱼中',caught:'鱼获入护',lost:'鱼已游走',aquarium:'观景鱼缸'};
const actionLabels={aim:'按住抛竿',charging:'松开抛投',cast:'抛投中',wait:'扬竿刺鱼',nibble:'等待黑漂',bite:'立即扬竿',fight:'按住收线',caught:'继续垂钓',lost:'重新抛竿'};
const loss={early:'扬竿过早，鱼已受惊。',missed:'扬竿稍晚，鱼已吐钩。',break:'张力过高，鱼线断了。',slack:'鱼线过松，鱼已脱钩。'};
$('twitch').onclick=()=>command('twitch');$('recall').onclick=()=>command('back');
function sync(){
  const tank=s.phase==='aquarium',i=s.spot,[en,weather,id,plate]=notes[i],fish=SPECIES[id],no='0'+(i+1);
  const guide=dialogMode==='guide';
  for(const [key,on] of [['tank',tank&&!guide],['dock',!tank&&!guide],['guide',guide]])$(key).classList.toggle('current',on);
  $('location-en').textContent=tank?'PERSONAL AQUARIUM':'WATER '+no+'  /  '+en.toUpperCase();
  $('location-name').textContent=tank?'我的水族馆':SPOTS[i].name;
  $('weather').innerHTML=icon(tank?'fish':i===3?'moon':'sun')+(tank?'已收藏 '+s.collection.length+' 尾':weather);
  $('plate-no').textContent='FIG. '+no;if($('plate-img').getAttribute('src')!==plate)$('plate-img').src=plate;$('plate-img').alt=fish.name+'自然史插画';
  $('fish-name').textContent=fish.name;$('latin').textContent=fish.latin;$('water-tag').textContent=i<2?'淡水':'海水';
  $('fish-note').textContent=tank?(s.collection.length?'轻点投喂，鱼群会游向食物。':'在钓场收获第一条鱼，即可在这里观赏和喂食。'):fish.description;
  $('depth').querySelector('b').textContent=depths[s.depth];$('depth').disabled=!['aim','charging','wait','nibble','bite'].includes(s.phase);
  $('cast').hidden=tank;$('feed').hidden=!tank;$('feed').disabled=!s.collection.length;
  $('cast').querySelector('strong').textContent=actionLabels[s.phase]||'';$('cast').querySelector('kbd').textContent=s.phase==='fight'?'RT':'A';$('cast').disabled=s.phase==='cast';
  $('depth').hidden=tank;
  $('status').innerHTML=icon(tank?'tank':'buoy')+(tank&&!s.collection.length?'等待第一尾鱼获':labels[s.phase]);
  $('twitch').hidden=!['wait','nibble','bite'].includes(s.phase);$('recall').hidden=['aim','charging','caught','lost','aquarium'].includes(s.phase);
  $('window').classList.toggle('fighting',s.phase==='fight');
  for(const card of $('spots').children){const on=Number(card.dataset.spot)===i&&!tank;card.classList.toggle('selected',on);card.setAttribute('aria-pressed',on);card.querySelector('.selected-label').hidden=!on;}
  const result=$('result');result.hidden=!['caught','lost'].includes(s.phase);
  if(!result.hidden){
    const c=s.catch,f=c&&SPECIES[c.speciesId];
    result.innerHTML=s.phase==='caught'?'<em>Catch record</em><h2>'+f.name+'</h2><small>'+c.weight+' kg · '+c.length+' cm<br>'+ '★'.repeat(c.stars)+(c.newRecord?' · 新纪录':'')+'</small><button>继续垂钓</button>':'<em>Field notes</em><h2>脱钩</h2><small>'+loss[s.lossReason]+'</small><button>重新抛竿</button>';
    result.querySelector('button').onclick=()=>command('primaryDown');
  }
  $('meter').hidden=!['charging','fight'].includes(s.phase);$('meter').querySelector('.meter-track').classList.toggle('fight',s.phase==='fight');
  if(s.phase==='charging')$('meter').querySelector('i').style.left='';
  $('input-info').innerHTML=icon(connected?'pad':'mouse')+(connected?'手柄已连接':'键鼠 / 触屏');
  dirty=false;
}

function bindHold(el){
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;e.preventDefault();audio.unlock();el.setPointerCapture(e.pointerId);
    if(s.phase==='aquarium'){command('feed');return;}
    if(s.phase==='fight'){reelPointer=e.pointerId;reeling=true;}
    else{chargePointer=e.pointerId;command('primaryDown');}
  });
  function end(e,cancel){
    if(reelPointer===e.pointerId){reelPointer=null;reeling=false;}
    if(chargePointer===e.pointerId){chargePointer=null;command(cancel?'cancelCharge':'primaryUp');}
  }
  el.onpointerup=e=>end(e,false);el.onpointercancel=e=>end(e,true);el.onlostpointercapture=e=>end(e,true);
  el.onclick=e=>{if(e.detail===0 && !e.pointerType){command('primaryDown');command('primaryUp');}};
}
bindHold($('cast'));
const fingers=new Map();
function centroid(){const ps=[...fingers.values()];return ps.reduce((o,p)=>({x:o.x+p.x/ps.length,y:o.y+p.y/ps.length}),{x:0,y:0});}
function beginPeek(pos){viewDrag={...pos,ox:manual.x,oy:manual.y};}
function aimAt(x,y){const r=canvas.getBoundingClientRect();game.setAim((x-r.left)/r.width*2-1,(y-r.top)/r.height*2-1);}
canvas.onpointerdown=e=>{
  audio.unlock();canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(e.altKey||fingers.size>=2||s.phase==='aquarium')beginPeek(centroid());else if(e.pointerType!=='touch')aimAt(e.clientX,e.clientY);
};
canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(viewDrag){const p=centroid();manual.x=Math.max(-7,Math.min(7,viewDrag.ox+(p.x-viewDrag.x)*12/canvas.clientWidth));manual.y=Math.max(-4.4,Math.min(4.4,viewDrag.oy-(p.y-viewDrag.y)*8/canvas.clientHeight));}
  else aimAt(e.clientX,e.clientY);
};
function fingerUp(e){
  if(!fingers.has(e.pointerId))return;
  if(!viewDrag && e.type==='pointerup')aimAt(e.clientX,e.clientY);
  fingers.delete(e.pointerId);
  if(!fingers.size)viewDrag=null;else if(viewDrag)beginPeek(centroid());
}
canvas.onpointerup=fingerUp;canvas.onpointercancel=fingerUp;canvas.ondblclick=()=>command('center');
const stickEl=$('touch-stick');
function setStick(e){const r=stickEl.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const len=Math.max(1,Math.hypot(x,y));stick={x:x/len,y:y/len};}
stickEl.onpointerdown=e=>{stickEl.setPointerCapture(e.pointerId);setStick(e);};stickEl.onpointermove=e=>{if(stickEl.hasPointerCapture(e.pointerId))setStick(e);};stickEl.onlostpointercapture=()=>stick={x:0,y:0};
const kb={Space:'primaryDown',KeyX:'twitch',KeyY:'depth',KeyQ:'prev',KeyE:'next',Tab:'aquarium',Escape:'back',KeyH:'help',KeyC:'center'};
window.addEventListener('keydown',e=>{
  if(modal.open||journal.open)return;
  if(e.metaKey||e.ctrlKey||e.altKey||(!kb[e.code]&&!['KeyR','KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)))return;
  e.preventDefault();keys.add(e.code);
  if(!e.repeat && kb[e.code]){
    command(kb[e.code]);
  }
});window.addEventListener('keyup',e=>{keys.delete(e.code);if(!modal.open && !journal.open && e.code==='Space')command('primaryUp');});
function releaseInputs(){keys.clear();stick={x:0,y:0};reeling=false;reelPointer=chargePointer=null;fingers.clear();viewDrag=null;if(s.phase==='charging')game.action('back');}
window.addEventListener('blur',releaseInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden){camera.stop();releaseInputs();audio.setEnabled(false);}else audio.setEnabled(sound);});
let last=performance.now(),navTime=0;
function frame(now){
  const dt=Math.min(.12,Math.max(.001,(now-last)/1000));last=now;
  const input=pad.poll(dt,s.phase==='fight');
  if(connected!==input.connected){connected=input.connected;dirty=true;}
  if(!modal.open&&!journal.open&&!frozen){
    const axis=(pos,neg)=>Number(pos.some(k=>keys.has(k)))-Number(neg.some(k=>keys.has(k)));
    game.tick(dt,{x:input.x+stick.x+axis(['ArrowRight','KeyD'],['ArrowLeft','KeyA']),y:input.y+stick.y+axis(['ArrowDown','KeyS'],['ArrowUp','KeyW']),reel:Math.max(input.reel,keys.has('KeyR')||reeling?1:0)});
    if(!camera.enabled&&s.phase!=='fight'){manual.x=Math.max(-7,Math.min(7,manual.x+input.viewX*dt*5));manual.y=Math.max(-4.4,Math.min(4.4,manual.y-input.viewY*dt*4));}
  }else if((journal.open||modal.open)&&(Math.abs(input.y)>.6||Math.abs(input.x)>.6)&&now-navTime>200){
    navTime=now;const buttons=[...(journal.open?journal:modal).querySelectorAll('button:not(:disabled)')],idx=buttons.indexOf(document.activeElement);
    buttons[(idx+Math.sign(Math.abs(input.y)>.6?input.y:input.x)+buttons.length)%buttons.length]?.focus();
  }
  scene.render(s,camera.enabled?camera.pose:manual,frozen?0:dt);
  if(dirty)sync();
  if(s.phase==='fight'||s.phase==='charging'){
    const fight=s.phase==='fight',v=Math.round((fight?s.tension:s.charge)*100),bar=$('meter').querySelector('i');
    if(fight){bar.style.left=Math.min(99,v)+'%';$('meter-label').textContent='鱼线张力 '+v+'%  ·  收线 '+Math.round(s.progress*100)+'%';}
    else{bar.style.width=v+'%';$('meter-label').textContent='抛竿蓄力 '+v+'%';}
  }
  requestAnimationFrame(frame);
}
sync();requestAnimationFrame(frame);
