// Lightweight local-only Voice Activity Detector (RMS energy over adaptive ambient floor).
// Never records, saves, or uploads any audio; immediately stops mic tracks when done.

export function createVAD(){
  let stream=null,ctx=null,source=null,analyser=null,raf=0,timer=0,session=0,active=false;

  function isSupported(){
    return typeof navigator!=='undefined'
      && typeof navigator.mediaDevices?.getUserMedia==='function'
      && (typeof AudioContext!=='undefined'||typeof webkitAudioContext!=='undefined');
  }

  function stop(){
    ++session;
    active=false;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    if(timer){clearTimeout(timer);timer=0;}
    try{source?.disconnect();}catch{}
    source=null;analyser=null;
    if(stream){
      for(const track of stream.getTracks()){try{track.stop();}catch{}}
      stream=null;
    }
    if(ctx){
      const old=ctx;ctx=null;
      try{old.close().catch?.(()=>{});}catch{}
    }
  }

  async function start({onLevel=()=>{},onDetected=()=>{},onState=()=>{},maxMs=4500}={}){
    stop();
    const ticket=++session;
    if(!isSupported()){onState('unavailable');return false;}
    onState('requesting');
    try{
      const media=await navigator.mediaDevices.getUserMedia({
        audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},
        video:false,
      });
      if(ticket!==session){
        for(const t of media.getTracks()){try{t.stop();}catch{}}
        return false;
      }
      stream=media;
      const AC=window.AudioContext||window.webkitAudioContext;
      ctx=new AC();
      if(ctx.state==='suspended'){try{await ctx.resume();}catch{}}
      if(ticket!==session){stop();return false;}
      source=ctx.createMediaStreamSource(stream);
      analyser=ctx.createAnalyser();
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
        if(ticket===session){stop();onState('timeout');}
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
            // Gently track ambient room noise downward/upward during silence.
            floor=floor*.97+rms*.03;
          }
          if(voicedMs>=200){
            stop();
            onState('detected');
            onDetected();
            return;
          }
        }
        raf=requestAnimationFrame(poll);
      }
      raf=requestAnimationFrame(poll);
      return true;
    }catch{
      if(ticket===session){stop();onState('unavailable');}
      return false;
    }
  }

  return {isSupported,start,stop,isActive:()=>active};
}
