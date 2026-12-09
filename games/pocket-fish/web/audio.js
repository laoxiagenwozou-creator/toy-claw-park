// All voices are synthesized locally. AudioContext is created during a user gesture.
export function createAudio() {
  let ctx, master, noise, bed, enabled=true, ambientFilter, shimmer;
  function unlock() {
    const Audio=globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) {
      ctx=new Audio(); master=ctx.createGain();master.gain.value=enabled?0.56:0;
      master.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      bed=ctx.createBufferSource(); bed.buffer=noise;bed.loop=true;
      ambientFilter=ctx.createBiquadFilter(); ambientFilter.type='bandpass';
      ambientFilter.frequency.value=650;ambientFilter.Q.value=0.54;
      const ambientGain=ctx.createGain();ambientGain.gain.value=0.054;
      shimmer=ctx.createOscillator();shimmer.frequency.value=0.17;
      const ripple=ctx.createGain();ripple.gain.value=0.009;
      shimmer.connect(ripple).connect(ambientGain.gain);
      bed.connect(ambientFilter).connect(ambientGain).connect(master);
      bed.start(); shimmer.start();
    }
    if (ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  function setEnabled(on) {
    enabled=!!on;
    if (master) master.gain.setTargetAtTime(enabled?0.56:0,ctx.currentTime,0.025);
  }
  function voice(type,start,end,duration,volume,after=0) {
    const t=ctx.currentTime+after;
    const gain=ctx.createGain();gain.gain.setValueAtTime(0.0001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+Math.min(0.012,duration*0.23));
    gain.gain.exponentialRampToValueAtTime(0.0001,t+duration);
    let source;
    if (type==='noise') {
      source=ctx.createBufferSource();source.buffer=noise;
      const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=0.9;
      filter.frequency.setValueAtTime(start,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration);
      source.connect(filter).connect(gain);
    } else {
      source=ctx.createOscillator();source.type=type;
      source.frequency.setValueAtTime(start,t);source.frequency.exponentialRampToValueAtTime(end,t+duration);
      source.connect(gain);
    }
    gain.connect(master);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(t);source.stop(t+duration);
  }
  function event(name,payload={}) {
    if (!ctx||!enabled||ctx.state!=='running') return;
    switch(name) {
      case 'spot':
        ambientFilter.frequency.setTargetAtTime([650,1400,930,310][payload.index] || 650,ctx.currentTime,0.45);
        break;
      case 'cast': voice('noise',420,3600,0.24,0.24);break;
      case 'splash':
      case 'leap':
      case 'bite':
        voice('noise',2800,470,0.24,0.34);
        voice('sine',name==='bite'?270:180,62,0.16,0.39);
        voice('sine',450,830,0.056,0.14,0.115);
        break;
      case 'nibble': case 'twitch': case 'feed':
        voice('sine',540,870,0.09,0.16);voice('sine',370,630,0.06,0.12,0.11);break;
      case 'reel':
        voice('noise',2550,1000,0.022,0.16);voice('triangle',800,250,0.019,0.16);break;
      case 'hook': voice('noise',1200,4200,0.16,0.21);voice('triangle',320,740,0.14,0.1);break;
      case 'tension': voice('triangle',220,170,0.09,0.08);break;
      case 'loss': voice('noise',3200,740,0.09,0.21);voice('sine',232,80,0.32,0.20);break;
      case 'catch':
        [392,493.88,587.33,783.99].forEach((hz,i)=>voice('triangle',hz,hz*1.003,0.42,0.16,i*0.085));
        // A short group cheer: several rising vowels, softly under the fanfare.
        [265,334,397].forEach((hz,i)=>voice('sine',hz*.76,hz*1.6,0.39,0.075,0.15+i*0.045));
        voice('noise',1050,1770,0.48,0.10,0.20);
        break;
    }
  }
  function dispose() {
    if (!ctx) return;
    bed.stop();shimmer.stop();ctx.close().catch(()=>{});ctx=null;master=null;
  }
  return {unlock,setEnabled,event,dispose};
}
