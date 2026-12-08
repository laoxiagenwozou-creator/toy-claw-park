import {THREE,box,group,oval,paint,part,rod,singleUseGeometry,torus,tube} from './parts.js';
import {bead} from './sculpt.js';
import {collectable} from './models.js';

const ink=paint('#242a36','rubber'),white=paint('#fffaf2'),cream=paint('#f7ebd6');
const gold=paint('#f4c438','chrome'),red=paint('#df3c38'),blue=paint('#3884d6'),green=paint('#52b852'),purple=paint('#8a52c8'),pink=paint('#ff7ea8');

function cuteEyes(p,y,z,sep=.085,r=.028){
  for(const s of [-1,1]){
    bead(p,ink,r,r*1.16,r*.7,s*sep,y,z);
    bead(p,white,r*.35,r*.35,r*.3,s*sep-r*.24,y+r*.32,z+r*.55);
  }
}

// 68) Up Balloons (飞屋环游气球)
function balloonHouse(p){
  const wall=paint('#f4cc62'),roof=paint('#62849e');
  box(p,wall,.46,.34,.38,0,.18,0,.03);
  tube(p,roof,.04,.34,.22,0,.44,0,4).rotation.y=Math.PI/4;
  rod(p,white,[0,.46,0],[0,.70,0],.024,8);
  const cols=[red,gold,blue,green,pink,purple];
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    oval(p,cols[i],.14,.16,.14,Math.cos(a)*.18,.78+(i%2)*.08,Math.sin(a)*.16);
  }
  oval(p,paint('#ff9638'),.15,.17,.15,0,.92,0);
}
function dugDog(p){
  const fur=paint('#e6b258');
  oval(p,fur,.28,.22,.24,0,.28,0);
  torus(p,red,.14,.032,.14,.38,0).rotation.x=Math.PI/2;
  oval(p,fur,.22,.20,.22,.22,.54,0);
  oval(p,fur,.13,.10,.13,.34,.50,0);
  bead(p,ink,.045,.035,.045,.44,.52,0);
  for(const s of [-1,1]){
    oval(p,paint('#c48c3c'),.06,.16,.05,.16,.46,s*.20);
    tube(p,fur,.055,.065,.20,-.14,.10,s*.12,10);
    tube(p,fur,.055,.065,.20,.14,.10,s*.12,10);
    bead(p,ink,.025,.028,.025,.32,.58,s*.085);
  }
}
function kevinBird(p){
  const body=paint('#3a92d8'),beak=paint('#f4c438');
  oval(p,body,.24,.22,.20,0,.32,0);
  tube(p,body,.05,.06,.34,.10,.56,0,10);
  oval(p,body,.14,.14,.14,.14,.76,0);
  const b=tube(p,beak,.015,.045,.18,.28,.76,0,10);b.rotation.z=-Math.PI/2;
  for(const s of [-1,1]){
    oval(p,paint('#e65448'),.10,.14,.05,-.20,.38,s*.10);
    tube(p,beak,.03,.035,.22,0,.11,s*.09,8);
    bead(p,ink,.022,.025,.022,.20,.80,s*.08);
  }
}
function russellBadge(p){
  tube(p,gold,.32,.32,.12,0,.40,0,22).rotation.x=Math.PI/2;
  tube(p,green,.24,.24,.14,0,.40,0,22).rotation.x=Math.PI/2;
  oval(p,gold,.12,.12,.08,0,.40,.06);
  box(p,paint('#8a5c32'),.40,.08,.24,0,.04,0,.02);
}
function adventureBook(p){
  const cover=paint('#9a623c');
  box(p,cover,.66,.16,.50,0,.12,0,.03);
  box(p,cream,.60,.12,.44,.02,.12,0,.02);
  box(p,gold,.46,.04,.14,0,.21,0,.01);
  oval(p,red,.10,.04,.10,0,.21,.12);
}
function grapeSoda(p){
  tube(p,purple,.32,.32,.12,0,.40,0,22).rotation.x=Math.PI/2;
  tube(p,paint('#c498ec'),.24,.24,.14,0,.40,0,22).rotation.x=Math.PI/2;
  box(p,gold,.44,.08,.24,0,.04,0,.02);
}

// 69) Inside Out HQ (头脑特工队站)
function joyOrb(p){
  const yel=paint('#ffe04c');
  tube(p,paint('#64b8f4'),.22,.26,.10,0,.05,0,20);
  oval(p,yel,.34,.34,.34,0,.42,0);
  oval(p,white,.10,.14,.05,-.12,.52,.26);
  cuteEyes(p,.42,.32,.09,.028);
}
function sadnessBlue(p){
  const blu=paint('#4a92e2');
  tube(p,paint('#9cc8f8'),.22,.26,.10,0,.05,0,20);
  oval(p,blu,.34,.34,.34,0,.42,0);
  for(const s of [-1,1])torus(p,ink,.08,.018,s*.09,.44,.32);
  cuteEyes(p,.44,.32,.09,.024);
}
function angerRed(p){
  box(p,red,.46,.42,.34,0,.38,0,.05);
  box(p,white,.44,.16,.35,0,.20,0,.03);
  box(p,paint('#a82626'),.08,.18,.04,0,.20,.18,.01);
  for(const x of [-.12,0,.12])tube(p,paint('#ff9832'),.015,.07,.24,x,.68,0,8);
  cuteEyes(p,.44,.18,.09,.026);
}
function bingBong(p){
  const coat=paint('#9a623c');
  oval(p,coat,.26,.24,.24,0,.28,0);
  oval(p,pink,.24,.22,.24,0,.60,0);
  rod(p,pink,[0,.58,.20],[.08,.48,.36],.045,10);
  tube(p,paint('#3b2d42'),.12,.14,.14,0,.84,0,14);
  for(const s of [-1,1]){
    oval(p,pink,.16,.14,.05,s*.24,.62,-.04);
    oval(p,pink,.09,.06,.12,s*.11,.05,.04);
  }
  cuteEyes(p,.66,.22,.075,.025);
}
function memoryShelf(p){
  const rack=paint('#7a62b4');
  box(p,rack,.74,.10,.26,0,.06,0,.02);
  box(p,rack,.74,.08,.24,0,.36,0,.02);
  for(const x of [-.32,.32])box(p,rack,.08,.66,.22,x,.34,0,.02);
  const cols=[gold,blue,red,green,purple,pink];
  for(let i=0;i<3;i++){
    oval(p,cols[i],.10,.10,.10,-.20+i*.20,.20,0);
    oval(p,cols[i+3],.10,.10,.10,-.20+i*.20,.50,0);
  }
}
function controlDeck(p){
  const desk=paint('#6a7a96');
  box(p,desk,.78,.26,.44,0,.16,0,.04);
  const cols=[gold,blue,red,green,purple];
  cols.forEach((c,i)=>oval(p,c,.065,.08,.065,-.28+i*.14,.32,0));
}

// 70) Coco Fiesta (寻梦环游广场)
function cocoGuitar(p){
  oval(p,white,.28,.32,.14,0,.32,0);
  oval(p,white,.20,.20,.14,0,.58,0);
  oval(p,gold,.09,.09,.03,0,.38,.13);
  box(p,white,.09,.48,.07,0,.86,0,.015);
  oval(p,gold,.10,.12,.06,0,1.12,0);
  box(p,paint('#e67838'),.42,.08,.26,0,.04,0,.02);
}
function danteDog(p){
  const fur=paint('#4a4444');
  oval(p,fur,.30,.22,.22,0,.28,0);
  oval(p,fur,.20,.18,.20,.24,.50,0);
  oval(p,pink,.08,.12,.04,.38,.42,.04);
  for(const s of [-1,1]){
    tube(p,fur,.02,.06,.16,.18,.64,s*.10,8).rotation.x=s*.35;
    tube(p,fur,.05,.06,.20,-.16,.10,s*.12,10);
    tube(p,fur,.05,.06,.20,.14,.10,s*.12,10);
    bead(p,white,.026,.028,.026,.34,.54,s*.085);
  }
}
function pepitaCat(p){
  const body=paint('#48b878'),wing=paint('#f27a28');
  oval(p,body,.30,.22,.24,0,.28,0);
  oval(p,body,.20,.20,.20,.22,.54,0);
  for(const s of [-1,1]){
    oval(p,wing,.28,.16,.05,-.04,.44,s*.24).rotation.x=s*.45;
    tube(p,body,.05,.06,.20,-.14,.10,s*.12,10);
    tube(p,body,.05,.06,.20,.14,.10,s*.12,10);
    bead(p,gold,.028,.030,.028,.32,.58,s*.085);
  }
}
function marigoldPetal(p){
  const org=paint('#f69422');
  oval(p,org,.34,.22,.34,0,.26,0);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    oval(p,gold,.12,.14,.12,Math.cos(a)*.24,.32,Math.sin(a)*.24);
  }
  tube(p,green,.26,.30,.08,0,.05,0,18);
}
function papelBanner(p){
  const cols=[pink,gold,paint('#4cc8b8')];
  box(p,paint('#7a4468'),.76,.08,.24,0,.04,0,.02);
  for(const x of [-.34,.34])tube(p,gold,.03,.03,.66,x,.36,0,8);
  cols.forEach((c,i)=>box(p,c,.20,.28,.05,-.22+i*.22,.52,0,.02));
}
function sombreroHat(p){
  const brim=paint('#e69a3c');
  oval(p,brim,.48,.09,.48,0,.14,0);
  torus(p,red,.46,.032,0,.14,0).rotation.x=Math.PI/2;
  tube(p,brim,.14,.24,.36,0,.32,0,18);
  torus(p,gold,.22,.032,0,.22,0).rotation.x=Math.PI/2;
}

// 71) Ratatouille Cafe (美食总动员馆)
function remyChef(p){
  const fur=paint('#6e86a4');
  oval(p,fur,.22,.24,.22,0,.26,0);
  oval(p,fur,.18,.18,.20,0,.54,0);
  bead(p,pink,.038,.03,.038,0,.52,.20);
  // Big white chef toque on top!
  tube(p,white,.14,.12,.18,0,.74,0,16);
  oval(p,white,.20,.14,.20,0,.88,0);
  for(const s of [-1,1]){
    oval(p,pink,.10,.10,.04,s*.16,.64,-.04);
    oval(p,fur,.08,.05,.12,s*.10,.05,.04);
  }
  cuteEyes(p,.58,.18,.065,.024);
}
function chefToque(p){
  tube(p,white,.24,.26,.28,0,.18,0,20);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    oval(p,white,.18,.18,.18,Math.cos(a)*.14,.44,Math.sin(a)*.14);
  }
  oval(p,white,.22,.20,.22,0,.50,0);
  torus(p,red,.26,.028,0,.08,0).rotation.x=Math.PI/2;
}
function ratatouilleDish(p){
  tube(p,white,.38,.32,.14,0,.10,0,22);
  const cols=[red,gold,green,purple];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    oval(p,cols[i%4],.12,.06,.12,Math.cos(a)*.18,.20,Math.sin(a)*.18);
  }
  oval(p,green,.09,.05,.09,0,.26,0);
}
function cheeseWedge(p){
  const chs=paint('#ffd238'),hole=paint('#e29c24');
  tube(p,chs,.38,.38,.28,0,.18,0,3);
  for(const [x,y,z] of [[.10,.20,.20],[-.12,.22,.16],[0,.32,0]])oval(p,hole,.07,.07,.05,x,y,z);
}
function baguetteBasket(p){
  const basket=paint('#b8783c'),bread=paint('#e2a654');
  tube(p,basket,.26,.22,.28,0,.16,0,18);
  for(const x of [-.10,0,.10])oval(p,bread,.09,.28,.09,x,.40,0).rotation.z=x*.8;
}
function copperPot(p){
  const cop=paint('#d47842','chrome');
  tube(p,cop,.30,.28,.34,0,.20,0,20);
  oval(p,cop,.28,.09,.28,0,.38,0);
  oval(p,gold,.07,.07,.07,0,.48,0);
  for(const s of [-1,1])torus(p,gold,.08,.024,s*.32,.28,0);
}

// 72) Turning Red Panda (青春变形记屋)
function meiRedPanda(p){
  const fur=paint('#e25c34');
  oval(p,fur,.32,.28,.28,0,.32,0);
  oval(p,fur,.26,.24,.24,0,.68,0);
  oval(p,cream,.18,.12,.10,0,.64,.18);
  bead(p,ink,.042,.032,.04,0,.66,.26);
  for(const s of [-1,1]){
    oval(p,cream,.09,.09,.05,s*.18,.88,0);
    oval(p,fur,.10,.14,.09,s*.32,.36,0);
    oval(p,ink,.11,.07,.14,s*.14,.06,.05);
  }
  // Big fluffy striped red panda tail!
  oval(p,fur,.15,.15,.30,0,.24,-.30);
  oval(p,cream,.14,.14,.10,0,.24,-.36);
  cuteEyes(p,.72,.23,.085,.028);
}
function tamagotchiToy(p){
  const shell=paint('#ff78a8'),scr=paint('#d8f8e4');
  oval(p,shell,.28,.34,.14,0,.38,0);
  box(p,scr,.28,.22,.05,0,.42,.12,.02);
  for(const x of [-.10,0,.10])oval(p,gold,.04,.04,.04,x,.22,.13);
  box(p,paint('#68d4b8'),.38,.08,.22,0,.04,0,.02);
}
function pandaBeanie(p){
  const hat=paint('#e2643c');
  oval(p,hat,.34,.28,.34,0,.26,0);
  torus(p,paint('#44b888'),.33,.065,0,.10,0).rotation.x=Math.PI/2;
  for(const s of [-1,1])oval(p,cream,.10,.10,.08,s*.22,.50,0);
  cuteEyes(p,.28,.32,.09,.026);
}
function bambooTemple(p){
  const pillar=paint('#d83e38');
  box(p,paint('#f4d8a2'),.72,.10,.40,0,.06,0,.02);
  for(const x of [-.24,.24])tube(p,pillar,.055,.06,.48,x,.32,0,12);
  box(p,pillar,.78,.14,.32,0,.62,0,.03);
  box(p,gold,.54,.08,.26,0,.74,0,.02);
}
function starBracelet(p){
  torus(p,purple,.26,.065,0,.16,0).rotation.x=Math.PI/2;
  oval(p,gold,.14,.14,.10,0,.22,.26);
  for(const s of [-1,1])oval(p,pink,.09,.09,.09,s*.26,.18,0);
}
function bobaCupMei(p){
  const tea=paint('#e4b884'),lid=paint('#e25c34');
  tube(p,tea,.24,.18,.48,0,.26,0,20);
  oval(p,lid,.25,.10,.25,0,.52,0);
  tube(p,pink,.036,.036,.32,0,.68,0,10);
  for(let i=0;i<5;i++)bead(p,ink,.04,.04,.04,-.12+i*.06,.10,.18);
}

export const PIXAR_B={
  // 68 upBalloons
  balloonHouse:{name:'气球飞屋',make:collectable(balloonHouse,{height:1.64,width:1.48,grip:[0,.52,0,.26,.24]})},
  dugDog:{name:'逗逗金毛犬',make:collectable(dugDog,{height:1.40,width:1.86,grip:[0,.42,0,.32,.24]})},
  kevinBird:{name:'凯文彩色鸟',make:collectable(kevinBird,{height:1.62,width:1.48,grip:[0,.50,0,.26,.22]})},
  russellBadge:{name:'探险家徽章',make:collectable(russellBadge,{height:1.48,width:1.46,grip:[0,.46,0,.26,.20]})},
  adventureBook:{name:'探险日记本',make:collectable(adventureBook,{height:1.12,width:1.86,grip:[0,.16,0,.32,.26]})},
  grapeSoda:{name:'葡萄汽水章',make:collectable(grapeSoda,{height:1.48,width:1.46,grip:[0,.46,0,.26,.20]})},
  // 69 insideOutHQ
  joyOrb:{name:'乐乐金球',make:collectable(joyOrb,{height:1.48,width:1.46,grip:[0,.46,0,.28,.28]})},
  sadnessBlue:{name:'忧忧蓝球',make:collectable(sadnessBlue,{height:1.48,width:1.46,grip:[0,.46,0,.28,.28]})},
  angerRed:{name:'怒怒小火人',make:collectable(angerRed,{height:1.54,width:1.44,grip:[0,.48,0,.26,.24]})},
  bingBong:{name:'冰棒粉象',make:collectable(bingBong,{height:1.58,width:1.52,grip:[0,.48,0,.28,.26]})},
  memoryShelf:{name:'记忆光球架',make:collectable(memoryShelf,{height:1.48,width:1.72,grip:[0,.46,0,.30,.22]})},
  controlDeck:{name:'情绪控制台',make:collectable(controlDeck,{height:1.22,width:1.92,grip:[0,.34,0,.34,.24]})},
  // 70 cocoFiesta
  cocoGuitar:{name:'白色吉他',make:collectable(cocoGuitar,{height:1.64,width:1.38,grip:[0,.52,0,.24,.20]})},
  danteDog:{name:'丹丹小黑狗',make:collectable(danteDog,{height:1.40,width:1.86,grip:[0,.42,0,.32,.24]})},
  pepitaCat:{name:'彩虹翼猫',make:collectable(pepitaCat,{height:1.44,width:1.86,grip:[0,.44,0,.32,.26]})},
  marigoldPetal:{name:'万寿菊花环',make:collectable(marigoldPetal,{height:1.34,width:1.64,grip:[0,.40,0,.30,.30]})},
  papelBanner:{name:'剪纸彩旗',make:collectable(papelBanner,{height:1.52,width:1.74,grip:[0,.48,0,.30,.20]})},
  sombreroHat:{name:'彩绘宽檐帽',make:collectable(sombreroHat,{height:1.34,width:1.88,grip:[0,.40,0,.34,.34]})},
  // 71 ratatouilleCafe
  remyChef:{name:'小米小厨鼠',make:collectable(remyChef,{height:1.62,width:1.38,grip:[0,.50,0,.24,.24]})},
  chefToque:{name:'雪白厨师帽',make:collectable(chefToque,{height:1.48,width:1.48,grip:[0,.46,0,.28,.28]})},
  ratatouilleDish:{name:'普罗旺斯杂烩',make:collectable(ratatouilleDish,{height:1.12,width:1.76,grip:[0,.30,0,.32,.32]})},
  cheeseWedge:{name:'大孔奶酪块',make:collectable(cheeseWedge,{height:1.22,width:1.78,grip:[0,.36,0,.32,.30]})},
  baguetteBasket:{name:'法棍面包篮',make:collectable(baguetteBasket,{height:1.52,width:1.42,grip:[0,.48,0,.26,.26]})},
  copperPot:{name:'闪亮铜汤锅',make:collectable(copperPot,{height:1.38,width:1.64,grip:[0,.42,0,.30,.28]})},
  // 72 redPandaMei
  meiRedPanda:{name:'美美大红熊猫',make:collectable(meiRedPanda,{height:1.56,width:1.60,grip:[0,.48,0,.28,.28]})},
  tamagotchiToy:{name:'电子宠物机',make:collectable(tamagotchiToy,{height:1.50,width:1.38,grip:[0,.46,0,.26,.20]})},
  pandaBeanie:{name:'熊猫毛线帽',make:collectable(pandaBeanie,{height:1.36,width:1.56,grip:[0,.42,0,.30,.30]})},
  bambooTemple:{name:'红柱小门楼',make:collectable(bambooTemple,{height:1.54,width:1.72,grip:[0,.48,0,.30,.22]})},
  starBracelet:{name:'星月手链盒',make:collectable(starBracelet,{height:1.18,width:1.64,grip:[0,.34,0,.30,.30]})},
  bobaCupMei:{name:'珍珠奶茶杯',make:collectable(bobaCupMei,{height:1.58,width:1.34,grip:[0,.50,0,.24,.24]})},
};
