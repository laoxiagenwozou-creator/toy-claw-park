// Same W3C ordering and radial dead zone as the validated claw cabinet.
// Swift publishes a standard-layout snapshot when WebKit has no Gamepad API.
export function deadzone(x=0,y=0,inner=.16) {
  const len=Math.hypot(x,y);
  if(len<=inner)return {x:0,y:0};
  const factor=Math.min(1,(len-inner)/(1-inner))/len;
  return {x:x*factor,y:y*factor};
}
export function readPad(){
  if(globalThis.FishNative?.gamepad)return globalThis.FishNative.gamepad;
  const list=Array.from(globalThis.navigator?.getGamepads?.()||[]).filter(p=>p?.connected);
  return list.find(p=>p.mapping==='standard')||list[0];
}
const commands=['primaryDown','back','twitch','depth','prev','next',null,null,'aquarium','help',null,'center'];
export function createPad(action,getPad=readPad){
  let previous=[],angle=null,id=null,angularSpeed=0,active;
  function poll(dt,fighting=false){
    const pad=getPad(),identity=pad && [pad.index,pad.id].join(':');
    if(identity!==id){
      if(previous[0])action('cancelCharge');
      previous=[];id=identity;angle=null;angularSpeed=0;
    }
    active=pad;
    const blank={x:0,y:0,reel:0,viewX:0,viewY:0,connected:false};
    if(!pad)return blank;
    const btn=i=>Boolean(pad.buttons[i]?.pressed || pad.buttons[i]?.value>.45);
    const left=deadzone(pad.axes[0],pad.axes[1]),right=deadzone(pad.axes[2],pad.axes[3]);
    let x=left.x+Number(btn(15))-Number(btn(14)),y=left.y+Number(btn(13))-Number(btn(12));
    const len=Math.max(1,Math.hypot(x,y));x/=len;y/=len;
    for(let i=0;i<commands.length;i++){
      if(btn(i)&&!previous[i]&&commands[i])action(commands[i]);
      if(i===0&&!btn(i)&&previous[i])action('primaryUp');
      previous[i]=btn(i);
    }
    if(fighting && Math.hypot(right.x,right.y)>.38){
      const next=Math.atan2(right.y,right.x);
      const delta=angle===null?0:Math.abs(Math.atan2(Math.sin(next-angle),Math.cos(next-angle)));
      angularSpeed+=(Math.min(1,delta/(Math.max(.001,dt)*6))-angularSpeed)*(1-Math.exp(-dt*15));angle=next;
    }else{angle=null;angularSpeed=0;}
    return {x,y,reel:Math.max(angularSpeed,pad.buttons[7]?.value||0),viewX:right.x,viewY:right.y,connected:true};
  }
  function rumble(duration,weak,strong){
    const actuator=active?.vibrationActuator;
    if(!actuator?.playEffect){globalThis.FishNative?.rumble(duration,weak,strong);return;}
    try{Promise.resolve(actuator.playEffect('dual-rumble',{startDelay:0,duration,weakMagnitude:weak,strongMagnitude:strong})).catch(()=>{});}catch{}
  }
  return {poll,rumble};
}
