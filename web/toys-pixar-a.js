import {THREE,box,group,oval,paint,part,rod,singleUseGeometry,torus,tube} from './parts.js';
import {bead} from './sculpt.js';
import {collectable} from './models.js';

const ink=paint('#242a36','rubber'),white=paint('#fffaf2'),cream=paint('#f7ebd6');
const skin=paint('#ffd6b4'),tire=paint('#262a34','rubber'),hub=paint('#d4dde6','chrome');
const gold=paint('#f4c438','chrome'),red=paint('#df3c38'),blue=paint('#3884d6'),green=paint('#52b852'),purple=paint('#864ec4');

function wheel(p,x,y,z,r=.145,w=.095){
  const g=group(p,x,y,z);g.name='wheel';
  const t=tube(g,tire,r,r,w,0,0,0,16);t.rotation.x=Math.PI/2;
  const h=tube(g,hub,r*.52,r*.52,w+.016,0,0,0,12);h.rotation.x=Math.PI/2;
}
function cuteEyes(p,y,z,sep=.085,r=.028){
  for(const s of [-1,1]){
    bead(p,ink,r,r*1.16,r*.7,s*sep,y,z);
    bead(p,white,r*.35,r*.35,r*.3,s*sep-r*.24,y+r*.32,z+r*.55);
  }
}

// 63) Toy Story Room (玩具总动员屋)
function buzzLightyear(p){
  const lime=paint('#62c448');
  box(p,white,.42,.34,.28,0,.38,0,.06);
  box(p,lime,.44,.16,.30,0,.46,0,.04);
  oval(p,purple,.20,.20,.20,0,.74,0);
  oval(p,skin,.15,.14,.14,0,.74,.08);
  for(const s of [-1,1]){
    box(p,white,.24,.10,.06,s*.34,.48,-.16,.02).rotation.z=s*.22;
    box(p,purple,.10,.08,.07,s*.44,.52,-.16,.015);
    oval(p,white,.10,.12,.14,s*.12,.10,.04);
  }
  cuteEyes(p,.76,.20,.065,.024);
}
function woodyHat(p){
  const leather=paint('#b4743c'),band=paint('#6e4220');
  oval(p,leather,.44,.08,.40,0,.14,0);
  oval(p,leather,.24,.22,.26,0,.30,0);
  torus(p,band,.23,.032,0,.20,0).rotation.x=Math.PI/2;
  oval(p,gold,.08,.08,.04,0,.24,.24);
}
function alienGreen(p){
  const lime=paint('#76cc44');
  oval(p,blue,.24,.24,.22,0,.28,0);
  torus(p,purple,.16,.038,0,.44,0).rotation.x=Math.PI/2;
  oval(p,lime,.24,.18,.22,0,.62,0);
  rod(p,lime,[0,.78,0],[0,.94,0],.024,8);
  oval(p,lime,.05,.05,.05,0,.96,0);
  for(const s of [-1,1]){
    tube(p,lime,.02,.06,.14,s*.24,.66,0,8).rotation.z=-s*.95;
    oval(p,blue,.09,.06,.12,s*.11,.05,.04);
  }
  // Iconic 3 eyes!
  for(const x of [-.095,0,.095]){
    oval(p,white,.048,.048,.03,x,.64,.20);
    bead(p,ink,.022,.022,.02,x,.64,.23);
  }
}
function rexDino(p){
  const grn=paint('#48b454'),belly=paint('#a4e678');
  oval(p,grn,.26,.24,.24,0,.32,0);
  oval(p,belly,.18,.18,.12,0,.32,.16);
  oval(p,grn,.24,.18,.26,.16,.62,.08);
  oval(p,grn,.14,.14,.32,-.18,.26,-.22);
  for(const s of [-1,1]){
    oval(p,grn,.07,.06,.10,s*.18,.42,.18);
    oval(p,grn,.10,.08,.16,s*.12,.08,.04);
  }
  cuteEyes(p,.68,.30,.08,.025);
}
function hammPiggy(p){
  const pig=paint('#f6a2b6'),snout=paint('#e67a96');
  oval(p,pig,.38,.26,.26,0,.30,0);
  oval(p,snout,.10,.09,.12,.38,.32,0);
  box(p,ink,.14,.03,.04,0,.56,0,.01);
  for(const s of [-1,1]){
    oval(p,pig,.06,.08,.05,.24,.50,s*.14);
    tube(p,pig,.055,.065,.18,-.16,.09,s*.13,10);
    tube(p,pig,.055,.065,.18,.16,.09,s*.13,10);
    bead(p,ink,.026,.028,.026,.32,.40,s*.12);
  }
}
function luxoBall(p){
  const yel=paint('#ffd438');
  oval(p,yel,.36,.36,.36,0,.38,0);
  torus(p,blue,.35,.06,0,.38,0).rotation.x=Math.PI/2;
  oval(p,red,.14,.14,.06,0,.38,.34);
  oval(p,red,.14,.14,.06,0,.38,-.34);
}

// 64) Cars Radiator Springs (赛车总动员镇)
function mcqueenCar(p){
  box(p,red,.98,.22,.50,0,.22,0,.06);
  oval(p,red,.36,.16,.44,-.06,.38,0);
  box(p,white,.22,.11,.40,.14,.39,0,.03);
  box(p,red,.10,.14,.46,-.44,.38,0,.02);
  box(p,gold,.26,.06,.52,.04,.24,0,.01);
  for(const s of [-1,1])bead(p,ink,.025,.028,.025,.26,.40,s*.10);
  for(const x of [-.28,.28])for(const z of [-.26,.26])wheel(p,x,.14,z,.14,.09);
}
function materTruck(p){
  const rust=paint('#a6643a'),teal=paint('#62a8a4');
  box(p,rust,.94,.24,.48,0,.24,0,.04);
  box(p,rust,.36,.28,.44,.18,.44,0,.04);
  box(p,teal,.16,.14,.46,.18,.42,0,.02);
  rod(p,paint('#5a6470'),[-.10,.36,0],[-.44,.64,0],.034,8);
  rod(p,gold,[-.44,.64,0],[-.44,.42,0],.020,8);
  for(const s of [-1,1])bead(p,ink,.026,.028,.026,.36,.48,s*.10);
  for(const x of [-.28,.28])for(const z of [-.26,.26])wheel(p,x,.14,z,.145,.09);
}
function sallyCar(p){
  const car=paint('#4896e2');
  box(p,car,.96,.22,.48,0,.22,0,.06);
  oval(p,car,.34,.16,.42,-.04,.38,0);
  box(p,paint('#d8f0ff'),.22,.11,.38,.12,.39,0,.03);
  for(const s of [-1,1])bead(p,ink,.024,.026,.024,.24,.40,s*.095);
  for(const x of [-.28,.28])for(const z of [-.25,.25])wheel(p,x,.14,z,.14,.09);
}
function luigiTire(p){
  const car=paint('#f4c838');
  box(p,car,.76,.26,.46,0,.24,0,.06);
  oval(p,car,.30,.18,.40,-.02,.44,0);
  box(p,white,.18,.12,.36,.12,.44,0,.03);
  for(const x of [-.22,.22])for(const z of [-.24,.24])wheel(p,x,.13,z,.13,.08);
}
function pistonCup(p){
  tube(p,ink,.24,.28,.16,0,.08,0,18);
  tube(p,gold,.08,.10,.26,0,.28,0,14);
  tube(p,gold,.24,.16,.34,0,.56,0,20);
  for(const s of [-1,1])torus(p,gold,.11,.028,s*.24,.56,0);
}
function routeSign(p){
  tube(p,paint('#5a6470'),.20,.24,.08,0,.04,0,16);
  tube(p,paint('#5a6470'),.04,.04,.40,0,.24,0,10);
  box(p,white,.54,.54,.10,0,.62,0,.06);
  box(p,ink,.44,.12,.12,0,.74,0,.02);
  box(p,ink,.34,.20,.12,0,.50,0,.02);
}

// 65) Finding Nemo Reef (海底总动员礁)
function nemoFish(p){
  const org=paint('#f67426');
  oval(p,org,.38,.26,.22,0,.34,0);
  for(const x of [-.12,.10])oval(p,white,.07,.25,.23,x,.34,0);
  oval(p,org,.16,.14,.07,-.38,.34,0);
  for(const s of [-1,1]){
    oval(p,org,.11,.06,.06,.04,.30,s*.22);
    bead(p,ink,.030,.034,.026,.28,.40,s*.13);
  }
}
function doryFish(p){
  const royal=paint('#2c78d6'),yel=paint('#ffd638');
  oval(p,royal,.38,.28,.20,0,.34,0);
  oval(p,ink,.22,.12,.21,0,.42,0);
  oval(p,yel,.16,.16,.07,-.40,.34,0);
  for(const s of [-1,1]){
    oval(p,yel,.12,.05,.05,.04,.28,s*.20);
    bead(p,ink,.030,.034,.026,.28,.40,s*.12);
  }
}
function crushTurtle(p){
  const shell=paint('#42a85a'),skin=paint('#86d868');
  oval(p,shell,.36,.20,.30,0,.28,0);
  oval(p,skin,.18,.15,.16,.38,.36,0);
  for(const s of [-1,1]){
    oval(p,skin,.22,.06,.12,.12,.18,s*.30).rotation.y=-s*.32;
    oval(p,skin,.14,.06,.09,-.22,.16,s*.24);
    bead(p,ink,.028,.030,.028,.48,.40,s*.085);
  }
}
function hankOctopus(p){
  const oct=paint('#df5438');
  oval(p,oct,.28,.30,.28,0,.44,0);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    oval(p,oct,.10,.08,.18,Math.cos(a)*.26,.14,Math.sin(a)*.26).rotation.y=-a;
  }
  cuteEyes(p,.44,.25,.095,.030);
}
function diverMask(p){
  const rim=paint('#3898d8'),glass=paint('#c8f4ff');
  box(p,rim,.68,.38,.18,0,.34,0,.08);
  box(p,glass,.56,.26,.20,0,.34,.02,.05);
  tube(p,gold,.045,.045,.66,.38,.44,0,10);
  box(p,rim,.46,.08,.24,0,.04,0,.02);
}
function anemoneHome(p){
  const base=paint('#d894a8'),tip=paint('#ff8ab2');
  tube(p,base,.30,.34,.18,0,.10,0,18);
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9;
    rod(p,tip,[Math.cos(a)*.18,.18,Math.sin(a)*.18],[Math.cos(a)*.26,.54,Math.sin(a)*.26],.045,8);
  }
  oval(p,paint('#f67426'),.14,.10,.10,0,.34,0);
}

// 66) Monsters Inc (怪兽电力公司)
function sulleyBlue(p){
  const fur=paint('#48b4dc'),spot=paint('#9862c8');
  oval(p,fur,.32,.32,.28,0,.34,0);
  oval(p,fur,.24,.24,.24,0,.68,0);
  for(const s of [-1,1]){
    rod(p,cream,[s*.16,.84,0],[s*.26,1.00,0],.038,8);
    oval(p,spot,.09,.09,.04,s*.16,.40,.24);
    oval(p,fur,.12,.18,.11,s*.34,.38,0);
    oval(p,fur,.12,.08,.15,s*.14,.06,.05);
  }
  cuteEyes(p,.72,.22,.085,.028);
}
function mikeGreen(p){
  const lime=paint('#68c848');
  oval(p,lime,.30,.32,.28,0,.44,0);
  oval(p,white,.13,.13,.06,0,.50,.24);
  oval(p,paint('#349664'),.075,.075,.05,0,.50,.28);
  bead(p,ink,.04,.04,.03,0,.50,.31);
  for(const s of [-1,1]){
    rod(p,cream,[s*.14,.72,0],[s*.20,.84,0],.028,8);
    tube(p,lime,.055,.06,.22,s*.12,.11,0,10);
    oval(p,lime,.09,.055,.12,s*.12,.04,.04);
  }
}
function booDoor(p){
  const door=paint('#ffa6c4'),frame=paint('#fffaf2');
  box(p,frame,.62,.82,.14,0,.44,0,.04);
  box(p,door,.52,.72,.16,0,.44,0,.03);
  oval(p,paint('#7cd4a8'),.12,.12,.05,-.12,.58,.08);
  oval(p,paint('#ffe058'),.12,.12,.05,.12,.34,.08);
  oval(p,gold,.05,.05,.05,.20,.44,.10);
}
function laughCanister(p){
  const can=paint('#f4c638'),cap=paint('#5a6470');
  tube(p,can,.22,.22,.62,0,.38,0,20);
  tube(p,cap,.24,.24,.10,0,.06,0,20);
  tube(p,cap,.24,.24,.10,0,.72,0,20);
  box(p,paint('#48b878'),.14,.34,.06,0,.38,.20,.02);
}
function monsterHat(p){
  const hat=paint('#3b88d6');
  oval(p,hat,.36,.26,.36,0,.22,0);
  torus(p,hat,.34,.055,0,.10,0).rotation.x=Math.PI/2;
  oval(p,white,.12,.12,.06,0,.26,.32);
  oval(p,hat,.06,.06,.05,0,.26,.36);
}
function littleMikey(p){
  const bear=paint('#9a6642');
  oval(p,bear,.26,.26,.24,0,.28,0);
  oval(p,bear,.22,.22,.22,0,.62,0);
  oval(p,white,.09,.09,.05,0,.64,.20);
  bead(p,ink,.04,.04,.03,0,.64,.24);
  for(const s of [-1,1]){
    oval(p,bear,.08,.08,.05,s*.16,.80,0);
    oval(p,bear,.09,.06,.12,s*.11,.05,.04);
  }
}

// 67) WALL-E Planet (瓦力星际方舟)
function walleBot(p){
  const yel=paint('#e6a634'),metal=paint('#6e7884');
  box(p,yel,.48,.40,.42,0,.34,0,.04);
  for(const s of [-1,1]){
    box(p,tire,.14,.22,.56,s*.30,.12,0,.04);
    oval(p,metal,.11,.10,.16,s*.12,.72,.04);
    oval(p,paint('#263242'),.07,.07,.05,s*.12,.72,.18);
  }
  tube(p,metal,.055,.065,.22,0,.60,0,10);
}
function eveBot(p){
  const screen=paint('#222a38'),cyan=paint('#4ce4ff');
  oval(p,white,.26,.34,.24,0,.36,0);
  oval(p,white,.22,.18,.20,0,.74,0);
  oval(p,screen,.16,.11,.06,0,.74,.16);
  for(const s of [-1,1]){
    oval(p,cyan,.045,.028,.02,s*.065,.74,.21);
    oval(p,white,.07,.22,.08,s*.30,.40,0);
  }
  tube(p,paint('#56b8e8'),.20,.24,.06,0,.04,0,18);
}
function bootPlant(p){
  const boot=paint('#7c583c');
  box(p,boot,.42,.22,.26,.06,.12,0,.04);
  tube(p,boot,.14,.15,.32,-.06,.34,0,14);
  tube(p,green,.03,.035,.32,-.06,.60,0,8);
  for(const s of [-1,1])oval(p,green,.14,.06,.08,-.06+s*.12,.74,0).rotation.z=s*.35;
}
function rubikCube(p){
  const cols=[red,blue,gold,green,white,paint('#f28228')];
  box(p,ink,.52,.52,.52,0,.28,0,.04);
  for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
    box(p,cols[(i+j+4)%6],.20,.20,.04,i*.13,.28+j*.13,.26,.01);
    box(p,cols[(i-j+5)%6],.20,.04,.20,i*.13,.54,j*.13,.01);
  }
}
function moCleaner(p){
  box(p,white,.42,.38,.36,0,.28,0,.06);
  box(p,ink,.34,.14,.06,0,.36,.18,.02);
  oval(p,gold,.06,.04,.03,-.07,.36,.21);
  oval(p,gold,.06,.04,.03,.07,.36,.21);
  tube(p,paint('#f4c438'),.08,.08,.36,0,.10,.22,12).rotation.z=Math.PI/2;
}
function axiomPod(p){
  oval(p,white,.44,.26,.30,0,.30,0);
  oval(p,blue,.24,.14,.20,.14,.36,0);
  for(const z of [-.24,.24])wheel(p,0,.12,z,.12,.08);
}

export const PIXAR_A={
  // 63 toyStoryRoom
  buzzLightyear:{name:'巴斯光年',make:collectable(buzzLightyear,{height:1.60,width:1.68,grip:[0,.50,0,.30,.24]})},
  woodyHat:{name:'胡迪警长帽',make:collectable(woodyHat,{height:1.18,width:1.92,grip:[0,.34,0,.34,.30]})},
  alienGreen:{name:'三眼仔',make:collectable(alienGreen,{height:1.58,width:1.48,grip:[0,.48,0,.26,.24]})},
  rexDino:{name:'抱抱龙',make:collectable(rexDino,{height:1.54,width:1.66,grip:[0,.48,0,.28,.26]})},
  hammPiggy:{name:'火腿猪存钱罐',make:collectable(hammPiggy,{height:1.34,width:1.86,grip:[0,.40,0,.32,.26]})},
  luxoBall:{name:'皮克斯星星球',make:collectable(luxoBall,{height:1.42,width:1.46,grip:[0,.44,0,.28,.28]})},
  // 64 carsRadiator
  mcqueenCar:{name:'闪电麦昆',make:collectable(mcqueenCar,{height:1.22,width:2.06,grip:[0,.36,0,.34,.24]})},
  materTruck:{name:'板牙拖车',make:collectable(materTruck,{height:1.44,width:2.02,grip:[0,.44,0,.34,.24]})},
  sallyCar:{name:'莎莉跑车',make:collectable(sallyCar,{height:1.22,width:2.04,grip:[0,.36,0,.34,.24]})},
  luigiTire:{name:'路易吉小车',make:collectable(luigiTire,{height:1.34,width:1.86,grip:[0,.42,0,.32,.24]})},
  pistonCup:{name:'活塞金杯',make:collectable(pistonCup,{height:1.54,width:1.44,grip:[0,.48,0,.26,.24]})},
  routeSign:{name:'66号公路牌',make:collectable(routeSign,{height:1.60,width:1.46,grip:[0,.52,0,.26,.20]})},
  // 65 nemoReef
  nemoFish:{name:'尼莫小鱼',make:collectable(nemoFish,{height:1.34,width:1.86,grip:[0,.42,0,.32,.24]})},
  doryFish:{name:'多莉蓝鱼',make:collectable(doryFish,{height:1.38,width:1.88,grip:[0,.42,0,.32,.24]})},
  crushTurtle:{name:'龟龟克鲁什',make:collectable(crushTurtle,{height:1.24,width:1.96,grip:[0,.36,0,.34,.26]})},
  hankOctopus:{name:'七条郎章鱼',make:collectable(hankOctopus,{height:1.42,width:1.68,grip:[0,.44,0,.30,.28]})},
  diverMask:{name:'潜水护目镜',make:collectable(diverMask,{height:1.46,width:1.72,grip:[0,.46,0,.30,.22]})},
  anemoneHome:{name:'海葵小窝',make:collectable(anemoneHome,{height:1.40,width:1.58,grip:[0,.42,0,.30,.30]})},
  // 66 monstersInc
  sulleyBlue:{name:'毛怪苏利文',make:collectable(sulleyBlue,{height:1.62,width:1.56,grip:[0,.50,0,.28,.26]})},
  mikeGreen:{name:'大眼仔麦克',make:collectable(mikeGreen,{height:1.52,width:1.44,grip:[0,.48,0,.26,.26]})},
  booDoor:{name:'阿布小花门',make:collectable(booDoor,{height:1.60,width:1.42,grip:[0,.50,0,.26,.20]})},
  laughCanister:{name:'笑声能量罐',make:collectable(laughCanister,{height:1.56,width:1.34,grip:[0,.50,0,.24,.24]})},
  monsterHat:{name:'电力安全帽',make:collectable(monsterHat,{height:1.28,width:1.62,grip:[0,.38,0,.30,.30]})},
  littleMikey:{name:'独眼小熊',make:collectable(littleMikey,{height:1.52,width:1.44,grip:[0,.48,0,.26,.24]})},
  // 67 wallePlanet
  walleBot:{name:'瓦力机器人',make:collectable(walleBot,{height:1.52,width:1.56,grip:[0,.46,0,.28,.26]})},
  eveBot:{name:'伊娃飞行器',make:collectable(eveBot,{height:1.60,width:1.42,grip:[0,.50,0,.26,.24]})},
  bootPlant:{name:'靴子小嫩芽',make:collectable(bootPlant,{height:1.56,width:1.44,grip:[0,.48,0,.26,.24]})},
  rubikCube:{name:'彩色小魔方',make:collectable(rubikCube,{height:1.36,width:1.42,grip:[0,.42,0,.28,.28]})},
  moCleaner:{name:'清洁小萌宝',make:collectable(moCleaner,{height:1.40,width:1.48,grip:[0,.44,0,.28,.26]})},
  axiomPod:{name:'方舟飞艇',make:collectable(axiomPod,{height:1.26,width:1.96,grip:[0,.38,0,.34,.24]})},
};
