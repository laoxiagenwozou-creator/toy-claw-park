import {headTracker} from './head-tracking.js';
import pico from './vendor/pico.js';
import lploc from './vendor/lploc.js';
import faceData from './vendor/facefinder.bin';
import eyeData from './vendor/puploc.bin';

// In the native shells, Vision delivers landmarks directly. The single file has
// its own face cascade and two pupil localizers, including the trained models.
export function createCamera(changed) {
  const tracker=headTracker();
  let generation=0, enabled=false, stream, video, lastSeen=-Infinity, status='off';
  const setStatus=value=>{if(status!==value){status=value; changed(value);}};
  function receive(x,y,span,angle,at){
    if(enabled && tracker.sample(x,y,span,angle,at)){
      lastSeen=performance.now(); setStatus('tracking');
    }
  }
  window.FishCamera={sample:receive,state(value){
    if(!enabled)return;
    if(value==='denied'||value==='unavailable'){stop();setStatus(value);}
    else setStatus('searching');
  }};
  function stop(){
    generation++;enabled=false;stream?.getTracks().forEach(t=>t.stop());
    if(video){video.pause();video.srcObject=null;video=null;}
    stream=null;window.FishNative?.setCameraEnabled(false);tracker.reset();lastSeen=-Infinity;setStatus('off');
  }
  let detect,localize;
  async function start(){
    stop();enabled=true;setStatus('searching');const token=generation;
    if(window.FishNative?.hasCamera){window.FishNative.setCameraEnabled(true);return;}
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('unavailable');
      const incoming=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:60}},audio:false});
      if(token!==generation){incoming.getTracks().forEach(t=>t.stop());return;}
      stream=incoming;video=document.createElement('video');video.muted=true;video.playsInline=true; video.srcObject=stream;await video.play();
      if(token!==generation)return;
      detect??=pico.unpack_cascade(new Int8Array(faceData.buffer,faceData.byteOffset,faceData.byteLength));
      localize??=lploc.unpack_localizer(new Int8Array(eyeData.buffer,eyeData.byteOffset,eyeData.byteLength));
      const w=320,h=Math.round(w*video.videoHeight/video.videoWidth);
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const gray=new Uint8Array(w*h), frame={pixels:gray,nrows:h,ncols:w,ldim:w};
      let face=null,count=0,lastVideoTime=-1;
      function step(now){
        if(token!==generation||!video)return;
        if(video.currentTime!==lastVideoTime && video.readyState>=2){
          lastVideoTime=video.currentTime;ctx.drawImage(video,0,0,w,h);
          const {data}=ctx.getImageData(0,0,w,h);
          for(let i=0;i<gray.length;i++)gray[i]=(data[i*4]+2*data[i*4+1]+data[i*4+2])>>2;
          if(!face || count++%4===0){
            const found=pico.run_cascade(frame,detect,{shiftfactor:.12,minsize:42,maxsize:Math.min(w,h),scalefactor:1.13});
            face=pico.cluster_detections(found,.25).filter(d=>d[3]>5).sort((a,b)=>b[3]-a[3])[0];
          }
          if(face){
            const [r,c,s]=face, a=localize(r-.075*s,c-.175*s,.35*s,9,frame),b=localize(r-.075*s,c+.175*s,.35*s,9,frame);
            const span=Math.hypot(a[0]-b[0],a[1]-b[1]);
            if(a[0]>=0 && b[0]>=0 && b[1]>a[1] && span>.16*s && span<.59*s)receive(1-(a[1]+b[1])/(2*w),(a[0]+b[0])/(2*h),span/w,screen.orientation?.angle||0,now);
          }
        }
        if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(step);else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }catch(err){if(token===generation){stop();setStatus(err.name==='NotAllowedError'?'denied':'unavailable');}}
  }
  return {start,stop,calibrate:()=>tracker.calibrate(),get enabled(){return enabled;},get pose(){
    if(enabled && status==='tracking' && performance.now()-lastSeen>850){setStatus('searching');tracker.reset();}
    return tracker.pose;
  }};
}
