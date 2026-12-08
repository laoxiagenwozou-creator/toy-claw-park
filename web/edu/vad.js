// Lightweight local-only Voice Activity Detector (RMS energy over adaptive ambient floor).
// Reuses a single module-level AudioContext (iOS Safari safe), never records/uploads audio,
// and always disconnects source + stops MediaStream tracks on stop().
// Standardized states: 'unsupported' | 'denied' | 'error' | 'listening' | 'stopped'

let sharedCtx=null;

function getAudioContext(){
  if(typeof window==='undefined')return null;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  if(!sharedCtx||sharedCtx.state==='closed')sharedCtx=new AC();
  return sharedCtx;
}

export function classifyMicError(err){
  const name=String(err?.name||'');
  if(name==='NotAllowedError'||name==='PermissionDeniedError')return 'denied';
  return 'error';
}

export function createVAD(){
  let stream=null,source=null,analyser=null,raf=0,timer=0,session=0,active=false;
  let stateHandler=null;

  function isSupported(){
    return typeof navigator!=='undefined'
      && typeof navigator.mediaDevices?.getUserMedia==='function'
      && (typeof AudioContext!=='undefined'||typeof webkitAudioContext!=='undefined');
  }

  // Call synchronously inside a user gesture (e.g. tap Grab / Replay / Toggle)
  // so iOS Safari unlocks & reuses the single AudioContext cleanly.
  function prepare(){
    if(!isSupported())return false;
    try{
      const c=getAudioContext();
      if(c&&c.state==='suspended')c.resume().catch(()=>{});
      return Boolean(c);
    }catch{return false;}
  }

  function releaseMedia(){
    if(raf){cancelAnimationFrame(raf);raf=0;}
    if(timer){clearTimeout(timer);timer=0;}
    try{source?.disconnect();}catch{}
    try{analyser?.disconnect();}catch{}
    source=null;analyser=null;
    if(stream){
      for(const track of stream.getTracks()){try{track.stop();}catch{}}
      stream=null;
    }
  }

  function stop({silent=false}={}){
    const wasActive=active;
    ++session;
    active=false;
    releaseMedia();
    if(!silent&&wasActive)stateHandler?.('stopped');
    stateHandler=null;
  }

  async function start({onLevel=()=>{},onDetected=()=>{},onState=()=>{},maxMs=4500}={}){
    stop({silent:true});
    const ticket=++session;
    stateHandler=onState;
    if(!isSupported()){
      stateHandler=null;
      onState('unsupported');
      return false;
    }
    try{
      const c=getAudioContext();
      if(!c){
        stateHandler=null;
        onState('unsupported');
        return false;
      }
      if(c.state==='suspended'){try{await c.resume();}catch{}}
      const media=await navigator.mediaDevices.getUserMedia({
        audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},
        video:false,
      });
      if(ticket!==session){
        for(const t of media.getTracks()){try{t.stop();}catch{}}
        return false;
      }
      stream=media;
      source=c.createMediaStreamSource(stream);
      analyser=c.createAnalyser();
      analyser.fftSize=512;
      analyser.smoothingTimeConstant=.45;
      source.connect(analyser);

      const samples=new Float32Array(analyser.fftSize);
      const startedAt=performance.now();
      let floorSum=0,floorCount=0,floor=.014;
      let voicedMs=0,lastTick=startedAt,quietStreak=0;
      active=true;
      onState('listening');

      timer=setTimeout(()=>{
        if(ticket===session)stop({silent:false});
      },maxMs);

      function poll(now){
        if(ticket!==session||!analyser||!active)return;
        const dt=Math.min(80,Math.max(0,now-lastTick));
        lastTick=now;
        analyser.getFloatTimeDomainData(samples);
        let sumSq=0;
        for(let i=0;i<samples.length;i++)sumSq+=samples[i]*samples[i];
        const rms=Math.sqrt(sumSq/samples.length);

        const elapsed=now-startedAt;
        if(elapsed<220){
          floorSum+=rms;floorCount++;
          floor=floorSum/Math.max(1,floorCount);
          onLevel(Math.min(1,rms*6));
        }else{
          const threshold=Math.max(.032,floor*2.4+.015);
          const norm=Math.min(1,Math.max(0,(rms-floor*.8)/(threshold*2.2)));
          onLevel(norm);
          if(rms>=threshold){
            voicedMs+=dt;
            quietStreak=0;
          }else{
            quietStreak+=dt;
            if(quietStreak>150)voicedMs=Math.max(0,voicedMs-dt*1.5);
            floor=floor*.97+rms*.03;
          }
          if(voicedMs>=200){
            const detectedCb=onDetected;
            stop({silent:false});
            detectedCb();
            return;
          }
        }
        raf=requestAnimationFrame(poll);
      }
      raf=requestAnimationFrame(poll);
      return true;
    }catch(err){
      if(ticket===session){
        const kind=classifyMicError(err);
        releaseMedia();
        active=false;
        stateHandler=null;
        onState(kind);
      }
      return false;
    }
  }

  return {isSupported,prepare,start,stop,isActive:()=>active};
}
