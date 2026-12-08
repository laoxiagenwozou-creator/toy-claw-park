// Procedural 2D stage backdrops, palettes, and medal hero mappings for the
// 10 Disney-themed stages (53-62) and 10 Pixar-themed stages (63-72).

function gradY(ctx,h,stops){
  const g=ctx.createLinearGradient(0,0,0,h);
  for(const [t,col] of stops)g.addColorStop(t,col);
  return g;
}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function cloud(ctx,x,y,s,color='rgba(255,253,245,.88)'){
  ctx.fillStyle=color;ctx.beginPath();
  ctx.arc(x,y,s*.42,0,Math.PI*2);ctx.arc(x-s*.38,y+s*.08,s*.32,0,Math.PI*2);
  ctx.arc(x+s*.40,y+s*.06,s*.34,0,Math.PI*2);ctx.arc(x+s*.12,y-s*.14,s*.30,0,Math.PI*2);
  ctx.fill();
}
function hill(ctx,w,h,yBase,amp,freq,phase,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,h);
  for(let x=0;x<=w;x+=24)ctx.lineTo(x,yBase+Math.sin(x/w*Math.PI*freq+phase)*amp);
  ctx.lineTo(w,h);ctx.closePath();ctx.fill();
}
function stars(ctx,w,h,count,seed=19){
  let s=seed;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  for(let i=0;i<count;i++){
    const x=rnd()*w,y=rnd()*h,r=1+rnd()*2.8;
    ctx.fillStyle=i%4===0?'#ffe999':'#fffdf2';
    ctx.globalAlpha=.45+rnd()*.55;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
}
function sunGlow(ctx,x,y,r,inner='#fff9cf',outer='rgba(255,232,150,0)'){
  const g=ctx.createRadialGradient(x,y,r*.18,x,y,r*2.4);
  g.addColorStop(0,inner);g.addColorStop(.42,'rgba(255,236,162,.45)');g.addColorStop(1,outer);
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*2.4,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=inner;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}

export function drawDisneyPixarScene(ctx,w,h,id){
  switch(id){
    // 53 mickeyClub (米奇妙妙屋)
    case 'mickeyClub':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#69b8ef'],[.58,'#bde6fc'],[1,'#eef8e6']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.18,h*.17,w*.055);cloud(ctx,w*.76,h*.16,w*.08);cloud(ctx,w*.48,h*.12,w*.06);
      hill(ctx,w,h,h*.64,h*.05,2.0,.2,'#78c86c');hill(ctx,w,h,h*.74,h*.04,2.2,1.6,'#58b054');
      // Iconic mouse-ear clubhouse silhouette
      ctx.fillStyle='#df3d42';ctx.beginPath();ctx.arc(w*.50,h*.62,w*.17,Math.PI,0);ctx.fill();
      ctx.fillStyle='#242b38';
      ctx.beginPath();ctx.arc(w*.34,h*.44,w*.085,0,Math.PI*2);ctx.arc(w*.66,h*.44,w*.085,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#f6ca42';rr(ctx,w*.43,h*.54,w*.14,h*.22,16);ctx.fill();
      ctx.fillStyle='#4a96e8';rr(ctx,w*.24,h*.62,w*.11,h*.14,12);rr(ctx,w*.65,h*.62,w*.11,h*.14,12);ctx.fill();
      // Winding yellow path
      ctx.fillStyle='#f6d97e';ctx.beginPath();ctx.moveTo(w*.44,h*.76);ctx.quadraticCurveTo(w*.50,h*.88,w*.38,h);ctx.lineTo(w*.62,h);ctx.quadraticCurveTo(w*.56,h*.88,w*.56,h*.76);ctx.fill();
      return true;
    }
    // 54 frozenPalace (冰雪奇缘宫)
    case 'frozenPalace':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#1f487a'],[.48,'#5496d8'],[1,'#d8f2ff']]);ctx.fillRect(0,0,w,h);
      stars(ctx,w,h*.55,46,54);
      // Northern lights ribbon
      ctx.strokeStyle='rgba(128,248,220,.36)';ctx.lineWidth=h*.07;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(w*.08,h*.22);ctx.bezierCurveTo(w*.35,h*.08,w*.65,h*.30,w*.94,h*.16);ctx.stroke();
      // Snowy mountains
      ctx.fillStyle='#96c6ec';ctx.beginPath();ctx.moveTo(0,h*.74);ctx.lineTo(w*.22,h*.36);ctx.lineTo(w*.45,h*.74);ctx.lineTo(w*.74,h*.32);ctx.lineTo(w,h*.74);ctx.fill();
      // Crystal ice palace spires
      ctx.fillStyle='rgba(220,248,255,.90)';
      for(const [sx,sh,sw] of [[w*.50,h*.44,w*.09],[w*.40,h*.32,w*.06],[w*.60,h*.32,w*.06],[w*.32,h*.22,w*.045],[w*.68,h*.22,w*.045]]){
        ctx.beginPath();ctx.moveTo(sx,h*.74-sh);ctx.lineTo(sx-sw/2,h*.74);ctx.lineTo(sx+sw/2,h*.74);ctx.closePath();ctx.fill();
      }
      hill(ctx,w,h,h*.75,h*.035,2.2,.5,'#e6f6ff');
      return true;
    }
    // 55 zootopiaCity (疯狂动物城)
    case 'zootopiaCity':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#5cb6e8'],[.55,'#b8e8f8'],[1,'#eef6dc']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.80,h*.18,w*.055);cloud(ctx,w*.24,h*.16,w*.075);
      // Multi-biome skyline: desert, tundra dome, rainforest canopy & downtown glass towers
      ctx.fillStyle='#5ca4d8';rr(ctx,w*.36,h*.24,w*.09,h*.50,12);rr(ctx,w*.48,h*.18,w*.10,h*.56,14);rr(ctx,w*.61,h*.30,w*.08,h*.44,12);ctx.fill();
      ctx.fillStyle='#72c878';ctx.beginPath();ctx.arc(w*.20,h*.58,w*.16,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#e6b868';ctx.beginPath();ctx.arc(w*.82,h*.62,w*.14,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#54a86e';hill(ctx,w,h,h*.73,h*.03,2.4,.9,'#6bc27e');
      ctx.fillStyle='#d8e6ea';ctx.fillRect(0,h*.76,w,h*.06);
      return true;
    }
    // 56 poohForest (百亩森林屋)
    case 'poohForest':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#98d6ec'],[.52,'#e8f4cc'],[1,'#f6e8b8']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.22,h*.18,w*.055);cloud(ctx,w*.66,h*.15,w*.07);
      hill(ctx,w,h,h*.64,h*.05,1.8,.6,'#92c468');hill(ctx,w,h,h*.74,h*.04,2.0,2.1,'#72aa52');
      // Big cozy oak tree house with honey-gold door
      ctx.fillStyle='#966238';rr(ctx,w*.38,h*.36,w*.24,h*.44,24);ctx.fill();
      ctx.fillStyle='#6ab04c';
      for(const [cx,cy,cr] of [[w*.50,h*.28,w*.18],[w*.34,h*.36,w*.13],[w*.66,h*.36,w*.13]]){
        ctx.beginPath();ctx.arc(cx,cy,cr,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='#f4c438';rr(ctx,w*.45,h*.56,w*.10,h*.20,18);ctx.fill();
      ctx.fillStyle='#f6e08c';ctx.beginPath();ctx.arc(w*.50,h*.46,w*.035,0,Math.PI*2);ctx.fill();
      return true;
    }
    // 57 stitchBeach (星际宝贝海滩)
    case 'stitchBeach':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#3ea8e2'],[.52,'#88daf8'],[.68,'#36b2c8'],[1,'#f6dca4']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.78,h*.20,w*.06);cloud(ctx,w*.26,h*.16,w*.08);
      // Tropical volcanic island silhouette
      ctx.fillStyle='#4aa06e';ctx.beginPath();ctx.moveTo(w*.08,h*.64);ctx.quadraticCurveTo(w*.28,h*.30,w*.48,h*.64);ctx.fill();
      // Turquoise ocean waves
      ctx.fillStyle='#2c9eb8';ctx.fillRect(0,h*.62,w,h*.16);
      ctx.fillStyle='#f5d896';hill(ctx,w,h,h*.76,h*.03,1.8,.4,'#f5d896');
      // Leaning palm tree
      ctx.strokeStyle='#8e5e36';ctx.lineWidth=w*.022;ctx.beginPath();ctx.moveTo(w*.84,h*.82);ctx.quadraticCurveTo(w*.78,h*.52,w*.72,h*.38);ctx.stroke();
      ctx.fillStyle='#48a852';
      for(let i=0;i<5;i++){
        const a=-2.6+i*.68;
        ctx.beginPath();ctx.ellipse(w*.72+Math.cos(a)*w*.07,h*.38+Math.sin(a)*h*.05,w*.08,h*.026,a,0,Math.PI*2);ctx.fill();
      }
      return true;
    }
    // 58 lionPride (狮子王荣耀石)
    case 'lionPride':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#df6838'],[.42,'#f6a448'],[.74,'#ffe07e'],[1,'#d49a4e']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.50,h*.44,w*.12,'#fff4b8','rgba(255,214,108,0)');
      hill(ctx,w,h,h*.68,h*.035,1.6,.5,'#c6843c');
      // Iconic Pride Rock promontory
      ctx.fillStyle='#7c502e';ctx.beginPath();ctx.moveTo(w*.08,h);ctx.lineTo(w*.20,h*.52);ctx.lineTo(w*.62,h*.42);ctx.lineTo(w*.56,h*.54);ctx.lineTo(w*.44,h);ctx.closePath();ctx.fill();
      // Acacia trees on right
      ctx.fillStyle='#5c3c22';ctx.fillRect(w*.78,h*.58,w*.018,h*.18);
      ctx.fillStyle='#527834';ctx.beginPath();ctx.ellipse(w*.79,h*.56,w*.12,h*.038,0,0,Math.PI*2);ctx.fill();
      return true;
    }
    // 59 aladdinLamp (阿拉丁神灯市)
    case 'aladdinLamp':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#1f1c4c'],[.48,'#4e3882'],[1,'#9666b8']]);ctx.fillRect(0,0,w,h);
      stars(ctx,w,h*.62,56,59);
      // Glowing crescent moon
      ctx.fillStyle='#ffe898';ctx.beginPath();ctx.arc(w*.80,h*.20,w*.065,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#2a2258';ctx.beginPath();ctx.arc(w*.825,h*.185,w*.055,0,Math.PI*2);ctx.fill();
      // Palace onion domes
      ctx.fillStyle='#e8c488';rr(ctx,w*.26,h*.52,w*.48,h*.28,12);ctx.fill();
      ctx.fillStyle='#f4c642';
      for(const [dx,dy,dr] of [[w*.50,h*.40,w*.11],[w*.32,h*.48,w*.065],[w*.68,h*.48,w*.065]]){
        ctx.beginPath();ctx.arc(dx,dy,dr,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.moveTo(dx,dy-dr*1.45);ctx.lineTo(dx-dr*.4,dy-dr*.6);ctx.lineTo(dx+dr*.4,dy-dr*.6);ctx.closePath();ctx.fill();
      }
      ctx.fillStyle='#3c2868';ctx.fillRect(0,h*.76,w,h*.24);
      return true;
    }
    // 60 mermaidLagoon (小美人鱼海湾)
    case 'mermaidLagoon':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#2478a8'],[.48,'#42b8c8'],[1,'#88e6d8']]);ctx.fillRect(0,0,w,h);
      // Sunbeams underwater
      ctx.fillStyle='rgba(235,255,252,.18)';
      for(let i=0;i<4;i++){
        ctx.beginPath();ctx.moveTo(w*(.16+i*.22),0);ctx.lineTo(w*(.24+i*.22),0);ctx.lineTo(w*(.36+i*.18),h);ctx.lineTo(w*(.08+i*.18),h);ctx.fill();
      }
      // Golden undersea palace spires
      ctx.fillStyle='#f4cc62';
      for(const [sx,sh] of [[w*.50,h*.36],[w*.40,h*.26],[w*.60,h*.26]]){
        ctx.beginPath();ctx.moveTo(sx,h*.72-sh);ctx.lineTo(sx-w*.045,h*.72);ctx.lineTo(sx+w*.045,h*.72);ctx.closePath();ctx.fill();
      }
      hill(ctx,w,h,h*.74,h*.04,2.2,.6,'#e8cfa0');
      // Coral silhouettes
      ctx.fillStyle='#ff7c98';ctx.beginPath();ctx.arc(w*.16,h*.74,w*.08,Math.PI,0);ctx.fill();
      ctx.fillStyle='#b882e6';ctx.beginPath();ctx.arc(w*.84,h*.74,w*.09,Math.PI,0);ctx.fill();
      return true;
    }
    // 61 bigheroLab (超能陆战队舱)
    case 'bigheroLab':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#3b649c'],[.50,'#8ab8e6'],[1,'#f4d8c8']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.76,h*.22,w*.06);
      // Iconic red suspension bridge with pagoda towers
      ctx.strokeStyle='#df4842';ctx.lineWidth=w*.012;
      ctx.beginPath();ctx.moveTo(0,h*.64);ctx.quadraticCurveTo(w*.28,h*.38,w*.50,h*.64);ctx.quadraticCurveTo(w*.74,h*.38,w,h*.64);ctx.stroke();
      ctx.fillStyle='#d9423c';
      for(const bx of [w*.28,w*.72]){
        ctx.fillRect(bx-w*.022,h*.34,w*.044,h*.42);
        rr(ctx,bx-w*.055,h*.32,w*.11,h*.035,6);rr(ctx,bx-w*.045,h*.44,w*.09,h*.028,6);ctx.fill();
      }
      ctx.fillStyle='#4682b4';ctx.fillRect(0,h*.72,w,h*.28);
      return true;
    }
    // 62 tangledLantern (乐佩天灯河)
    case 'tangledLantern':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#1f1c4a'],[.55,'#4c387c'],[1,'#2d2458']]);ctx.fillRect(0,0,w,h);
      stars(ctx,w,h*.55,34,62);
      // Distant castle silhouette
      ctx.fillStyle='#2d2454';ctx.beginPath();ctx.moveTo(w*.40,h*.68);ctx.lineTo(w*.50,h*.38);ctx.lineTo(w*.60,h*.68);ctx.fill();
      // Glowing floating lanterns across the night sky & river reflection
      let s=62;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
      for(let i=0;i<26;i++){
        const lx=w*(.06+rnd()*.88),ly=h*(.08+rnd()*.56),ls=8+rnd()*18;
        sunGlow(ctx,lx,ly,ls*.65,'#ffe894','rgba(255,204,88,0)');
        ctx.fillStyle='#ffb642';rr(ctx,lx-ls*.45,ly-ls*.6,ls*.9,ls*1.15,4);ctx.fill();
      }
      ctx.fillStyle='#242a5c';ctx.fillRect(0,h*.70,w,h*.30);
      return true;
    }
    // 63 toyStoryRoom (玩具总动员屋)
    case 'toyStoryRoom':{
      // Iconic blue sky + white fluffy clouds wallpaper
      ctx.fillStyle=gradY(ctx,h,[[0,'#5aa8e8'],[.75,'#76bef2'],[1,'#d4a26a']]);ctx.fillRect(0,0,w,h);
      for(const [cx,cy,cs] of [[w*.16,h*.18,w*.075],[w*.46,h*.15,w*.08],[w*.80,h*.20,w*.075],[w*.28,h*.44,w*.08],[w*.66,h*.42,w*.085],[w*.88,h*.54,w*.065]]){
        cloud(ctx,cx,cy,cs,'#ffffff');
      }
      // Wooden baseboard & bedroom floor
      ctx.fillStyle='#f8f4e8';ctx.fillRect(0,h*.71,w,h*.04);
      ctx.fillStyle='#c88e52';ctx.fillRect(0,h*.75,w,h*.25);
      return true;
    }
    // 64 carsRadiator (赛车总动员镇)
    case 'carsRadiator':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#df7a48'],[.46,'#f6b874'],[.74,'#e89c5e'],[1,'#c67844']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.20,h*.22,w*.06);
      // Red rock buttes (Ornament Valley)
      ctx.fillStyle='#b85434';
      ctx.beginPath();ctx.moveTo(w*.06,h*.72);ctx.lineTo(w*.14,h*.38);ctx.lineTo(w*.28,h*.38);ctx.lineTo(w*.34,h*.72);ctx.fill();
      ctx.beginPath();ctx.moveTo(w*.62,h*.72);ctx.lineTo(w*.70,h*.32);ctx.lineTo(w*.84,h*.34);ctx.lineTo(w*.92,h*.72);ctx.fill();
      // Route 66 asphalt highway with dashed yellow centerline
      ctx.fillStyle='#464c56';ctx.fillRect(0,h*.72,w,h*.28);
      ctx.fillStyle='#f6c844';for(let x=w*.04;x<w;x+=w*.12)ctx.fillRect(x,h*.84,w*.06,h*.022);
      return true;
    }
    // 65 nemoReef (海底总动员礁)
    case 'nemoReef':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#1c82c8'],[.52,'#3ec0e0'],[1,'#96e8dc']]);ctx.fillRect(0,0,w,h);
      for(let i=0;i<16;i++){
        ctx.strokeStyle='rgba(255,255,255,.42)';ctx.lineWidth=2.5;
        ctx.beginPath();ctx.arc(w*(.08+i*.06),h*(.12+(i*37%55)/100),6+i%4*4,0,Math.PI*2);ctx.stroke();
      }
      // Colorful coral reef & swaying pink anemone
      hill(ctx,w,h,h*.74,h*.05,2.4,.5,'#e6cfa0');
      for(const [cx,col] of [[w*.18,'#ff7488'],[w*.34,'#ff9e42'],[w*.66,'#c27ce6'],[w*.82,'#58c488']]){
        ctx.fillStyle=col;ctx.beginPath();ctx.arc(cx,h*.74,w*.09,Math.PI,0);ctx.fill();
      }
      return true;
    }
    // 66 monstersInc (怪兽电力公司)
    case 'monstersInc':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#2a4a66'],[.55,'#487e96'],[1,'#d4e6e8']]);ctx.fillRect(0,0,w,h);
      // Overhead door rail + hanging colorful monster closet doors!
      ctx.strokeStyle='#b8c8d4';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(0,h*.18);ctx.lineTo(w,h*.18);ctx.stroke();
      const doors=[['#ff9eb8',w*.16],['#ffd25c',w*.34],['#7cd8b6',w*.52],['#82b8f6',w*.70],['#c896e8',w*.86]];
      for(const [col,dx] of doors){
        ctx.fillStyle=col;rr(ctx,dx-w*.055,h*.22,w*.11,h*.36,10);ctx.fill();
        ctx.strokeStyle='#fff8e8';ctx.lineWidth=3;ctx.stroke();
        ctx.fillStyle='#ffe484';ctx.beginPath();ctx.arc(dx+w*.032,h*.42,5,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='#4e6878';ctx.fillRect(0,h*.74,w,h*.26);
      return true;
    }
    // 67 wallePlanet (瓦力星际方舟)
    case 'wallePlanet':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#1b2448'],[.46,'#52486c'],[.74,'#c89258'],[1,'#a87442']]);ctx.fillRect(0,0,w,h);
      stars(ctx,w,h*.50,48,67);
      // Glowing Earth & Axiom starliner arc
      sunGlow(ctx,w*.78,h*.22,w*.06,'#9ce8ff','rgba(156,232,255,0)');
      ctx.fillStyle='#4aa8e6';ctx.beginPath();ctx.arc(w*.78,h*.22,w*.052,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#58b862';ctx.beginPath();ctx.arc(w*.77,h*.21,w*.022,0,Math.PI*2);ctx.fill();
      hill(ctx,w,h,h*.72,h*.04,1.8,.4,'#b6804a');
      return true;
    }
    // 68 upBalloons (飞屋环游气球)
    case 'upBalloons':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#4aa2e6'],[.62,'#a4daf8'],[1,'#ebf8ff']]);ctx.fillRect(0,0,w,h);
      cloud(ctx,w*.18,h*.62,w*.12);cloud(ctx,w*.80,h*.54,w*.13);cloud(ctx,w*.50,h*.76,w*.16);
      // Giant bouquet of rainbow balloons floating across the sky
      const cols=['#ff5e6c','#ffb638','#ffe04c','#56c878','#4ea8f2','#b47ee8'];
      for(let i=0;i<18;i++){
        const a=i*Math.PI*2/18,rad=w*(.06+(i%3)*.045);
        ctx.fillStyle=cols[i%cols.length];
        ctx.beginPath();ctx.arc(w*.50+Math.cos(a)*rad,h*.30+Math.sin(a)*rad*.75,w*.042,0,Math.PI*2);ctx.fill();
      }
      // Strings converging down
      ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(w*.44,h*.38);ctx.lineTo(w*.50,h*.60);ctx.moveTo(w*.56,h*.38);ctx.lineTo(w*.50,h*.60);ctx.stroke();
      return true;
    }
    // 69 insideOutHQ (头脑特工队站)
    case 'insideOutHQ':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#2b265e'],[.52,'#624e9e'],[1,'#9c84d4']]);ctx.fillRect(0,0,w,h);
      stars(ctx,w,h*.55,36,69);
      // Glowing curved shelves of colorful memory orbs
      const orbCols=['#ffe258','#56a8f4','#ff645c','#6ed47c','#b67ce8'];
      for(let row=0;row<3;row++){
        const y=h*(.22+row*.16);
        for(let i=0;i<11;i++){
          const x=w*(.08+i*.084);
          ctx.fillStyle=orbCols[(i+row*2)%orbCols.length];
          ctx.beginPath();ctx.arc(x,y,w*.024,0,Math.PI*2);ctx.fill();
        }
      }
      ctx.fillStyle='#3c3474';ctx.fillRect(0,h*.72,w,h*.28);
      return true;
    }
    // 70 cocoFiesta (寻梦环游广场)
    case 'cocoFiesta':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#2c1b4c'],[.48,'#7c3864'],[.78,'#e6783c'],[1,'#f6b448']]);ctx.fillRect(0,0,w,h);
      stars(ctx,w,h*.45,38,70);
      // Papel picado festive flags across top
      const fCols=['#ff5e78','#ffd238','#4cc8b8','#ff8c38','#b874e6'];
      for(let i=0;i<9;i++){
        ctx.fillStyle=fCols[i%fCols.length];
        rr(ctx,w*(.04+i*.105),h*.10,w*.085,h*.09,4);ctx.fill();
      }
      // Glowing golden marigold bridge
      ctx.fillStyle='#f6a828';ctx.beginPath();ctx.moveTo(0,h*.82);ctx.quadraticCurveTo(w*.50,h*.58,w,h*.82);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
      return true;
    }
    // 71 ratatouilleCafe (美食总动员馆)
    case 'ratatouilleCafe':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#3b4878'],[.48,'#c88472'],[1,'#f6dfb8']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.22,h*.28,w*.065);
      // Paris Eiffel Tower silhouette in warm sunset
      ctx.fillStyle='#524864';
      ctx.beginPath();ctx.moveTo(w*.50,h*.14);ctx.lineTo(w*.58,h*.72);ctx.lineTo(w*.53,h*.72);ctx.lineTo(w*.50,h*.54);ctx.lineTo(w*.47,h*.72);ctx.lineTo(w*.42,h*.72);ctx.closePath();ctx.fill();
      ctx.fillRect(w*.44,h*.46,w*.12,h*.022);
      // Warm cafe striped awning on sides
      for(let i=0;i<10;i++){
        ctx.fillStyle=i%2?'#fff6e4':'#d44844';
        ctx.fillRect(i*w*.10,h*.72,w*.10,h*.08);
      }
      ctx.fillStyle='#c48e62';ctx.fillRect(0,h*.80,w,h*.20);
      return true;
    }
    // 72 redPandaMei (青春变形记屋)
    case 'redPandaMei':{
      ctx.fillStyle=gradY(ctx,h,[[0,'#f69e7c'],[.50,'#ffd2a6'],[1,'#f4e8cc']]);ctx.fillRect(0,0,w,h);
      sunGlow(ctx,w*.78,h*.20,w*.06);
      // Traditional red-pillared temple roof & bamboo courtyard
      ctx.fillStyle='#3a7c54';hill(ctx,w,h,h*.68,h*.04,2.0,.4,'#5ca86e');
      ctx.fillStyle='#c83e38';
      ctx.beginPath();ctx.moveTo(w*.22,h*.46);ctx.lineTo(w*.50,h*.30);ctx.lineTo(w*.78,h*.46);ctx.closePath();ctx.fill();
      ctx.fillStyle='#f4c648';ctx.fillRect(w*.28,h*.46,w*.44,h*.04);
      ctx.fillStyle='#d8483c';ctx.fillRect(w*.32,h*.50,w*.05,h*.26);ctx.fillRect(w*.63,h*.50,w*.05,h*.26);
      ctx.fillStyle='#f6e0b8';ctx.fillRect(0,h*.74,w,h*.26);
      return true;
    }
    default:return false;
  }
}

export const DP_TOY_PALETTE={
  // 53 mickeyClub
  mickeyToy:['#ffe2e2','#242a36','#df3c42'],minnieToy:['#ffe4ee','#242a36','#ff6494'],donaldDuck:['#dff0fc','#fffaf2','#3684d6'],
  goofyDog:['#fff0d4','#2b303a','#f09634'],plutoPup:['#fff4cc','#f4bc34','#38a454'],clubhouseCar:['#ffe0dc','#df3c42','#f6c838'],
  // 54 frozenPalace
  olafSnowman:['#e2f4fc','#fffaf2','#f28228'],elsaCrown:['#dff2fc','#6cc6f4','#c4f0ff'],annaCape:['#efe2fa','#8848a8','#2c5e94'],
  svenReindeer:['#f4e8dc','#8e684e','#b89678'],iceCastle:['#dff4fc','#78ccf8','#e6f8ff'],snowFlurry:['#e8f6ff','#eef8ff','#70c2f4'],
  // 55 zootopiaCity
  judyBunny:['#e2eff8','#9aa4b4','#3468b8'],nickFox:['#ffe6d4','#e26a32','#58a45e'],flashSloth:['#f2eae0','#9c7c60','#489662'],
  clawhauser:['#fff0d8','#e8ae54','#3864a8'],pawpsicle:['#ffe0e2','#e84452','#f4c890'],zooCruiser:['#dff0fc','#fffaf2','#2c68b8'],
  // 56 poohForest
  winnieBear:['#fff2cc','#f4b832','#df3c38'],pigletPink:['#ffe4ee','#ffa4be','#e25484'],tiggerBounce:['#ffe6cc','#f28428','#2a2e38'],
  eeyoreDonkey:['#e2eaf6','#7c94b8','#ff86a6'],honeyPot:['#fff2cc','#d4923a','#ffd242'],poohBalloon:['#ffe0e0','#e64242','#fffaf2'],
  // 57 stitchBeach
  stitchBlue:['#dff0fc','#3e84d6','#7cc0f4'],angelPink:['#ffe4f0','#f486b4','#ffc4de'],scrumpDoll:['#e2f6ea','#78c8a2','#ff7ca0'],
  ukuleleToy:['#f6ead4','#c88444','#58b878'],surfBoard:['#dff4f8','#48b8d8','#ff7a68'],coconutDrink:['#f4e8d6','#8a5c38','#ff7a92'],
  // 58 lionPride
  simbaCub:['#fff0cc','#e6a642','#c86e28'],nalaCub:['#faf0d8','#e8c47e','#b88244'],timonMeerkat:['#f6ead4','#c89054','#7a4a24'],
  pumbaaBoar:['#f4e0d8','#9e523a','#2a2826'],rafikiStaff:['#f2e6d6','#8a5832','#e68438'],prideRock:['#f0e6d8','#8e765c','#e6b252'],
  // 59 aladdinLamp
  magicLamp:['#fff2cc','#f4c236','#ffe27a'],genieBlue:['#dff2fc','#3a92e2','#f4c63a'],magicCarpet:['#efe2fa','#7c42b8','#f4c438'],
  abuMonkey:['#f4e4d6','#965c36','#7c38a8'],jasmineTiara:['#dff6f4','#42c2c2','#f4c63a'],rajahTiger:['#ffe8d4','#ee8832','#2a2e38'],
  // 60 mermaidLagoon
  arielShell:['#efe2fa','#a668d4','#4cc2a8'],flounderFish:['#fff4cc','#ffd638','#429ae2'],sebastianCrab:['#ffe0dc','#e4443c','#ff8872'],
  tridentGold:['#fff4cc','#f4c63a','#62c8d8'],pearlClam:['#ffe8f2','#f6b4cc','#fffaf2'],seaHorseCar:['#dff6f2','#48b8c4','#f4c63a'],
  // 61 bigheroLab
  baymaxWhite:['#eef2f6','#fffaf2','#262d38'],baymaxArmor:['#ffe0dc','#df3c3c','#7c42a8'],microBot:['#e6eaf2','#323846','#68c8f4'],
  mochiCat:['#f6ece2','#fffaf2','#e68a3c'],healthChip:['#e0f6e8','#44b868','#fffaf2'],sanFranTram:['#ffe0dc','#df423c','#f4c63a'],
  // 62 tangledLantern
  floatingLantern:['#fff2cc','#f4b634','#ffe682'],pascalChameleon:['#e2f6e2','#52b858','#9ce264'],maximusHorse:['#eef2f8','#fffaf2','#f4c63a'],
  goldenBrush:['#fff4cc','#f4c438','#9e58c8'],sunFlower:['#fff4cc','#ffd238','#52a854'],fryingPan:['#e8ecf2','#4c5664','#b8c4d0'],
  // 63 toyStoryRoom
  buzzLightyear:['#e8f6e8','#fffaf2','#62b84a'],woodyHat:['#f6e8d4','#b4743c','#f4c438'],alienGreen:['#e2f8dc','#76cc44','#3884d6'],
  rexDino:['#e0f5e0','#48b454','#86dc6c'],hammPiggy:['#ffe6ec','#f6a2b6','#3a3f4a'],luxoBall:['#fff4cc','#ffd438','#3884d6'],
  // 64 carsRadiator
  mcqueenCar:['#ffe0dc','#df3832','#f6c838'],materTruck:['#f4e2d2','#a6643a','#62a8a4'],sallyCar:['#dff0fc','#4896e2','#c8e4fa'],
  luigiTire:['#fff4cc','#f4c838','#2a2e38'],pistonCup:['#fff4cc','#f4c63a','#d8921e'],routeSign:['#eef0f4','#fffaf2','#2a2e38'],
  // 65 nemoReef
  nemoFish:['#ffe8d4','#f67426','#fffaf2'],doryFish:['#dff0fc','#2c78d6','#ffd638'],crushTurtle:['#e0f5e2','#42a85a','#96d868'],
  hankOctopus:['#ffe2dc','#df5438','#ff9668'],diverMask:['#dff4f8','#3898d8','#f4c838'],anemoneHome:['#ffe6f0','#ff8ab2','#ffd2e2'],
  // 66 monstersInc
  sulleyBlue:['#dff4f8','#48b4dc','#9862c8'],mikeGreen:['#e2f8dc','#68c848','#fffaf2'],booDoor:['#ffe6f0','#ffa6c4','#7cd4a8'],
  laughCanister:['#fff4cc','#f4c638','#48b878'],monsterHat:['#dff0fc','#3b88d6','#fffaf2'],littleMikey:['#f4e6d8','#9a6642','#52b878'],
  // 67 wallePlanet
  walleBot:['#fff0cc','#e6a634','#5a6470'],eveBot:['#eef4fa','#fffaf2','#3cb8f4'],bootPlant:['#e4f4dc','#7c583c','#52b858'],
  rubikCube:['#ffe8e0','#df423c','#3884d6'],moCleaner:['#eef4f8','#fffaf2','#f4c438'],axiomPod:['#e6f2fc','#fffaf2','#429ae2'],
  // 68 upBalloons
  balloonHouse:['#e4f4fc','#f4cc62','#ff6878'],dugDog:['#fff0d4','#e6b258','#df423c'],kevinBird:['#dff2fc','#3a92d8','#f4c438'],
  russellBadge:['#fff2cc','#f4c63a','#52a854'],adventureBook:['#f6ead6','#9a623c','#f4c438'],grapeSoda:['#efe2fa','#9254c8','#f4c438'],
  // 69 insideOutHQ
  joyOrb:['#fff6cc','#ffe04c','#64b8f4'],sadnessBlue:['#dff0fc','#4a92e2','#9cc8f8'],angerRed:['#ffe0dc','#df3c32','#ff9832'],
  bingBong:['#ffe4f0','#f488b4','#9862c8'],memoryShelf:['#ece6fa','#8868c8','#ffe04c'],controlDeck:['#e6eaf4','#6a7a96','#ffe04c'],
  // 70 cocoFiesta
  cocoGuitar:['#f6f4f0','#fffaf2','#f4c438'],danteDog:['#eae6e4','#4a4444','#ff7e96'],pepitaCat:['#e4f6ea','#48b878','#f27a28'],
  marigoldPetal:['#ffecd0','#f69422','#ffd238'],papelBanner:['#ffe4ec','#ff5e78','#4cc8b8'],sombreroHat:['#ffeed6','#e69a3c','#df423c'],
  // 71 ratatouilleCafe
  remyChef:['#e6eef6','#6e86a4','#fffaf2'],chefToque:['#f2f4f6','#fffaf2','#d8e2ea'],ratatouilleDish:['#ffe8dc','#df5442','#52a854'],
  cheeseWedge:['#fff4cc','#ffd238','#e69c24'],baguetteBasket:['#f6ead4','#c88642','#e6b868'],copperPot:['#f6e4d6','#d47842','#f4c438'],
  // 72 redPandaMei
  meiRedPanda:['#ffe4dc','#e25c34','#fff4e4'],tamagotchiToy:['#ffe4f0','#ff78a8','#68d4b8'],pandaBeanie:['#ffe6dc','#e2643c','#44b888'],
  bambooTemple:['#ffe0dc','#d83e38','#f4c63a'],starBracelet:['#efe2fa','#9a68d8','#ffe058'],bobaCupMei:['#f6ead8','#e4b884','#e25c34'],
};

export const DP_STAGE_MEDAL_KIND={
  mickeyClub:'mickeyToy',frozenPalace:'olafSnowman',zootopiaCity:'judyBunny',poohForest:'winnieBear',stitchBeach:'stitchBlue',
  lionPride:'simbaCub',aladdinLamp:'magicLamp',mermaidLagoon:'arielShell',bigheroLab:'baymaxWhite',tangledLantern:'floatingLantern',
  toyStoryRoom:'buzzLightyear',carsRadiator:'mcqueenCar',nemoReef:'nemoFish',monstersInc:'sulleyBlue',wallePlanet:'walleBot',
  upBalloons:'balloonHouse',insideOutHQ:'joyOrb',cocoFiesta:'cocoGuitar',ratatouilleCafe:'remyChef',redPandaMei:'meiRedPanda',
};

export const DP_TRUCK_KINDS=new Set(['clubhouseCar','zooCruiser','sanFranTram','seaHorseCar','mcqueenCar','materTruck','sallyCar','luigiTire','axiomPod']);
export const DP_ANIMAL_KINDS=new Set(['mickeyToy','minnieToy','donaldDuck','goofyDog','plutoPup','olafSnowman','svenReindeer','snowFlurry','judyBunny','nickFox','flashSloth','clawhauser','winnieBear','pigletPink','tiggerBounce','eeyoreDonkey','stitchBlue','angelPink','scrumpDoll','simbaCub','nalaCub','timonMeerkat','pumbaaBoar','genieBlue','abuMonkey','rajahTiger','flounderFish','sebastianCrab','mochiCat','pascalChameleon','maximusHorse','alienGreen','hammPiggy','nemoFish','doryFish','crushTurtle','hankOctopus','sulleyBlue','mikeGreen','littleMikey','dugDog','kevinBird','bingBong','angerRed','danteDog','pepitaCat','remyChef','meiRedPanda']);
export const DP_DINO_KINDS=new Set(['rexDino']);
export const DP_BOT_KINDS=new Set(['baymaxWhite','baymaxArmor','microBot','buzzLightyear','walleBot','eveBot','moCleaner','controlDeck','tamagotchiToy']);
export const DP_CAKE_KINDS=new Set(['pawpsicle','coconutDrink','honeyPot','ratatouilleDish','cheeseWedge','baguetteBasket','bobaCupMei']);
export const DP_FRUIT_KINDS=new Set(['sunFlower','bootPlant','marigoldPetal']);
export const DP_STAR_KINDS=new Set(['elsaCrown','jasmineTiara','tridentGold','floatingLantern','pistonCup','russellBadge','grapeSoda','joyOrb','sadnessBlue','starBracelet']);
