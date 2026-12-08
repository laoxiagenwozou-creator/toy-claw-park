import {THREE,box,group,oval,paint,part,rod,singleUseGeometry,torus,tube} from './parts.js';
import {bead} from './sculpt.js';
import {collectable} from './models.js';

const ink=paint('#242a36','rubber'),white=paint('#fffaf2'),cream=paint('#f7ebd6');
const tire=paint('#262a34','rubber'),hub=paint('#d4dde6','chrome');
const gold=paint('#f4c438','chrome'),red=paint('#df3c42'),blue=paint('#3884d6'),purple=paint('#8a4ec8'),pink=paint('#ff7aa8');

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

// 58) Lion King Pride Rock (狮子王荣耀石)
function simbaCub(p){
  const fur=paint('#e6a642'),mane=paint('#c86824');
  oval(p,fur,.26,.22,.24,0,.28,0);
  oval(p,mane,.28,.26,.16,0,.64,-.04);
  oval(p,fur,.22,.20,.22,0,.64,.04);
  oval(p,cream,.14,.10,.12,0,.60,.16);
  bead(p,paint('#d86c58'),.042,.032,.04,0,.62,.26);
  for(const s of [-1,1]){
    oval(p,fur,.08,.08,.05,s*.16,.84,0);
    oval(p,fur,.10,.07,.13,s*.12,.06,.05);
  }
  rod(p,fur,[0,.22,-.22],[0,.36,-.38],.028,8);
  oval(p,mane,.06,.06,.06,0,.38,-.40);
  cuteEyes(p,.68,.24,.078,.026);
}
function nalaCub(p){
  const fur=paint('#e8c47e');
  oval(p,fur,.25,.21,.22,0,.28,0);
  oval(p,fur,.21,.20,.21,0,.62,0);
  oval(p,cream,.14,.10,.11,0,.58,.14);
  bead(p,paint('#d87868'),.038,.028,.038,0,.60,.24);
  for(const s of [-1,1]){
    oval(p,fur,.075,.075,.05,s*.15,.82,0);
    oval(p,fur,.09,.065,.12,s*.11,.06,.05);
  }
  cuteEyes(p,.66,.20,.075,.025);
}
function timonMeerkat(p){
  const fur=paint('#c89054'),stripe=paint('#7a4a24');
  oval(p,fur,.17,.28,.16,0,.32,0);
  oval(p,cream,.12,.20,.08,0,.32,.12);
  oval(p,fur,.18,.18,.18,0,.66,0);
  oval(p,stripe,.14,.06,.12,0,.82,-.02);
  bead(p,ink,.038,.03,.038,0,.64,.20);
  for(const s of [-1,1]){
    oval(p,stripe,.06,.06,.04,s*.16,.70,0);
    oval(p,fur,.08,.05,.12,s*.09,.05,.04);
  }
  cuteEyes(p,.69,.17,.065,.024);
}
function pumbaaBoar(p){
  const fur=paint('#9e523a');
  oval(p,fur,.34,.24,.26,0,.30,0);
  oval(p,ink,.24,.10,.08,0,.52,0);
  oval(p,fur,.20,.18,.22,.26,.44,0);
  oval(p,paint('#d47858'),.10,.10,.16,.40,.42,0);
  for(const s of [-1,1]){
    rod(p,cream,[.36,.40,s*.12],[.46,.54,s*.18],.028,8);
    tube(p,fur,.055,.065,.20,-.16,.10,s*.13,10);
    tube(p,fur,.055,.065,.20,.16,.10,s*.13,10);
    bead(p,ink,.026,.028,.026,.34,.52,s*.09);
  }
}
function rafikiStaff(p){
  const wood=paint('#8a5832'),gourd=paint('#e68438');
  tube(p,paint('#c49854'),.20,.24,.08,0,.04,0,16);
  tube(p,wood,.038,.042,.82,0,.44,0,10);
  oval(p,gourd,.14,.16,.14,.14,.74,0);
  oval(p,paint('#f4c438'),.11,.13,.11,-.14,.68,0);
  oval(p,red,.09,.09,.09,0,.88,0);
}
function prideRock(p){
  const stone=paint('#8e765c'),sun=paint('#f4c438');
  box(p,stone,.76,.26,.54,0,.14,0,.05);
  box(p,stone,.58,.20,.38,.12,.34,0,.04).rotation.z=.22;
  oval(p,sun,.20,.20,.08,-.14,.58,-.12);
  oval(p,paint('#e6a642'),.12,.12,.12,.22,.50,0);
}

// 59) Aladdin Lamp (阿拉丁神灯市)
function magicLamp(p){
  tube(p,gold,.16,.24,.10,0,.06,0,18);
  oval(p,gold,.32,.20,.22,0,.28,0);
  rod(p,gold,[.24,.30,0],[.48,.46,0],.052,12);
  torus(p,gold,.11,.032,-.32,.32,0);
  oval(p,gold,.10,.12,.10,0,.48,0);
  oval(p,paint('#56c8f8'),.08,.08,.08,.48,.52,0);
}
function genieBlue(p){
  const gen=paint('#3a92e2');
  tube(p,gen,.24,.08,.32,0,.18,0,16);
  oval(p,gen,.28,.24,.24,0,.46,0);
  torus(p,red,.24,.055,0,.32,0).rotation.x=Math.PI/2;
  oval(p,gen,.20,.22,.20,0,.76,0);
  rod(p,ink,[0,.94,-.04],[0,1.08,-.10],.032,8);
  for(const s of [-1,1]){
    oval(p,gen,.10,.14,.10,s*.30,.46,0);
    torus(p,gold,.065,.022,s*.30,.38,0).rotation.x=Math.PI/2;
  }
  cuteEyes(p,.80,.19,.07,.025);
}
function magicCarpet(p){
  box(p,purple,.78,.10,.56,0,.16,0,.03);
  box(p,gold,.62,.11,.42,0,.165,0,.02);
  box(p,red,.44,.12,.26,0,.17,0,.02);
  for(const x of [-.38,.38])for(const z of [-.26,.26])oval(p,gold,.06,.06,.06,x,.12,z);
  tube(p,paint('#58b8e6'),.24,.28,.12,0,.06,0,18);
}
function abuMonkey(p){
  const fur=paint('#965c36'),vest=paint('#7c38a8');
  oval(p,vest,.22,.24,.20,0,.30,0);
  oval(p,fur,.21,.20,.21,0,.62,0);
  oval(p,cream,.16,.13,.10,0,.60,.14);
  tube(p,red,.08,.10,.12,0,.84,0,12);
  for(const s of [-1,1]){
    oval(p,fur,.075,.075,.045,s*.22,.64,0);
    oval(p,fur,.08,.055,.12,s*.10,.05,.04);
  }
  cuteEyes(p,.66,.21,.07,.025);
}
function jasmineTiara(p){
  const aqua=paint('#42c2c2');
  torus(p,gold,.30,.046,0,.16,0).rotation.x=Math.PI/2;
  tube(p,paint('#3b6e8c'),.32,.34,.08,0,.05,0,22);
  oval(p,aqua,.13,.18,.08,0,.30,.28);
  for(const s of [-1,1])oval(p,gold,.08,.14,.06,s*.18,.24,.24);
}
function rajahTiger(p){
  const fur=paint('#ee8832');
  oval(p,fur,.32,.22,.24,0,.28,0);
  oval(p,fur,.22,.20,.22,.24,.54,0);
  oval(p,cream,.14,.10,.14,.36,.50,0);
  bead(p,pink,.04,.03,.04,.44,.52,0);
  for(const s of [-1,1]){
    oval(p,fur,.075,.075,.05,.20,.72,s*.14);
    box(p,ink,.04,.16,.24,-.06+s*.10,.34,0,.01);
    tube(p,fur,.06,.07,.20,-.16,.10,s*.13,10);
    tube(p,fur,.06,.07,.20,.16,.10,s*.13,10);
    bead(p,ink,.026,.028,.026,.36,.58,s*.085);
  }
}

// 60) Mermaid Lagoon (小美人鱼海湾)
function arielShell(p){
  const shell=paint('#a668d4'),teal=paint('#4cc2a8');
  oval(p,shell,.34,.28,.16,0,.34,0);
  for(let i=-2;i<=2;i++)oval(p,paint('#c488ec'),.09,.28,.14,i*.11,.36,.04).rotation.z=-i*.14;
  oval(p,teal,.40,.10,.26,0,.08,0);
  oval(p,white,.12,.12,.12,0,.34,.14);
}
function flounderFish(p){
  const yel=paint('#ffd638'),stripe=paint('#429ae2');
  oval(p,yel,.36,.28,.24,0,.36,0);
  for(const x of [-.12,.08])oval(p,stripe,.07,.27,.25,x,.36,0);
  oval(p,stripe,.16,.10,.08,-.38,.36,0);
  oval(p,stripe,.18,.12,.06,-.04,.64,0);
  for(const s of [-1,1]){
    oval(p,stripe,.12,.06,.06,.02,.32,s*.24);
    bead(p,ink,.032,.036,.028,.26,.42,s*.14);
  }
}
function sebastianCrab(p){
  const crab=paint('#e4443c');
  oval(p,crab,.34,.22,.28,0,.26,0);
  for(const s of [-1,1]){
    rod(p,crab,[s*.26,.30,.10],[s*.44,.48,.16],.042,8);
    oval(p,crab,.13,.11,.10,s*.46,.52,.18);
    for(let i=0;i<2;i++)rod(p,crab,[s*.26,.18,-.08+i*.16],[s*.42,.06,-.12+i*.22],.028,8);
    bead(p,ink,.03,.034,.03,s*.10,.46,.16);
  }
}
function tridentGold(p){
  tube(p,paint('#42a8b8'),.22,.26,.08,0,.04,0,18);
  tube(p,gold,.042,.042,.86,0,.48,0,12);
  box(p,gold,.42,.07,.07,0,.74,0,.02);
  for(const x of [-.18,0,.18])tube(p,gold,.015,.045,.28,x,.88,0,8);
}
function pearlClam(p){
  const clam=paint('#f6b4cc');
  oval(p,clam,.38,.12,.34,0,.14,0);
  const top=oval(p,clam,.38,.12,.34,0,.44,-.14);top.rotation.x=-.72;
  oval(p,white,.18,.18,.18,0,.28,.04);
}
function seaHorseCar(p){
  const aqua=paint('#48b8c4');
  oval(p,gold,.32,.26,.34,-.12,.34,0);
  oval(p,aqua,.16,.24,.14,.32,.40,0);
  oval(p,aqua,.12,.10,.12,.42,.52,0);
  for(const z of [-.24,.24])wheel(p,-.12,.16,z,.16,.08);
  bead(p,ink,.024,.026,.024,.44,.56,.08);
}

// 61) Big Hero Lab (超能陆战队舱)
function baymaxWhite(p){
  oval(p,white,.32,.34,.28,0,.36,0);
  oval(p,white,.18,.15,.16,0,.76,0);
  for(const s of [-1,1]){
    oval(p,white,.11,.24,.10,s*.34,.40,0);
    oval(p,white,.11,.12,.12,s*.14,.10,0);
    bead(p,ink,.028,.028,.02,s*.075,.77,.15);
  }
  box(p,ink,.14,.014,.014,0,.77,.15,.003);
}
function baymaxArmor(p){
  oval(p,red,.33,.34,.29,0,.36,0);
  box(p,purple,.28,.16,.06,0,.42,.26,.02);
  oval(p,red,.19,.16,.17,0,.76,0);
  for(const s of [-1,1]){
    oval(p,red,.12,.24,.11,s*.35,.40,0);
    oval(p,purple,.26,.14,.06,s*.36,.52,-.20).rotation.z=s*.28;
    oval(p,red,.11,.12,.12,s*.14,.10,0);
    bead(p,white,.026,.026,.02,s*.075,.77,.16);
  }
  box(p,ink,.14,.016,.014,0,.77,.16,.003);
}
function microBot(p){
  const dark=paint('#323846'),glow=paint('#68c8f4');
  box(p,dark,.44,.22,.44,0,.22,0,.04);
  box(p,glow,.34,.06,.34,0,.36,0,.015);
  for(const x of [-.24,.24])for(const z of [-.24,.24])tube(p,dark,.05,.06,.24,x,.12,z,8);
  oval(p,glow,.14,.14,.14,0,.46,0);
}
function mochiCat(p){
  const spot=paint('#e68a3c');
  oval(p,white,.30,.26,.28,0,.28,0);
  oval(p,spot,.16,.14,.12,-.12,.38,.18);
  oval(p,white,.22,.20,.22,0,.62,0);
  oval(p,spot,.12,.10,.10,.10,.70,.08);
  for(const s of [-1,1]){
    tube(p,s<0?ink:spot,.02,.07,.14,s*.14,.80,0,8);
    oval(p,white,.09,.06,.12,s*.12,.05,.05);
  }
  cuteEyes(p,.64,.21,.075,.025);
}
function healthChip(p){
  const chip=paint('#44b868');
  box(p,chip,.54,.62,.14,0,.40,0,.05);
  box(p,white,.12,.32,.16,0,.42,0,.02);
  box(p,white,.32,.12,.16,0,.42,0,.02);
  box(p,paint('#266e3c'),.44,.08,.24,0,.04,0,.02);
}
function sanFranTram(p){
  box(p,red,.94,.34,.46,0,.30,0,.04);
  box(p,gold,.96,.08,.48,0,.48,0,.02);
  box(p,cream,.76,.14,.48,0,.34,0,.02);
  for(const x of [-.28,.28])for(const z of [-.24,.24])wheel(p,x,.12,z,.12,.08);
}

// 62) Tangled Lantern River (乐佩天灯河)
function floatingLantern(p){
  const glow=paint('#ffd658'),trim=paint('#d88628');
  tube(p,paint('#3b326c'),.22,.26,.08,0,.04,0,18);
  tube(p,glow,.24,.20,.56,0,.40,0,18);
  torus(p,trim,.24,.03,0,.68,0).rotation.x=Math.PI/2;
  torus(p,trim,.20,.03,0,.12,0).rotation.x=Math.PI/2;
  oval(p,paint('#ffe884'),.14,.14,.05,0,.42,.22);
}
function pascalChameleon(p){
  const grn=paint('#52b858'),lime=paint('#9ce264');
  oval(p,grn,.30,.20,.20,0,.24,0);
  oval(p,grn,.20,.18,.20,.22,.40,0);
  oval(p,lime,.09,.14,.06,.16,.54,0);
  torus(p,grn,.11,.038,-.30,.22,0);
  for(const s of [-1,1]){
    oval(p,lime,.075,.075,.065,.28,.44,s*.16);
    bead(p,ink,.032,.032,.032,.30,.44,s*.21);
    tube(p,grn,.045,.05,.16,-.10,.08,s*.12,8);
    tube(p,grn,.045,.05,.16,.10,.08,s*.12,8);
  }
}
function maximusHorse(p){
  const mane=paint('#f4d272'),saddle=paint('#7c4698');
  oval(p,white,.34,.22,.22,0,.32,0);
  box(p,saddle,.22,.08,.24,0,.44,0,.02);
  oval(p,white,.18,.18,.18,.28,.62,0);
  oval(p,mane,.12,.22,.10,.18,.58,0);
  for(const s of [-1,1]){
    tube(p,white,.05,.06,.24,-.18,.12,s*.11,10);
    tube(p,white,.05,.06,.24,.18,.12,s*.11,10);
    bead(p,ink,.025,.028,.025,.36,.66,s*.085);
  }
}
function goldenBrush(p){
  box(p,paint('#8e54c4'),.44,.08,.26,0,.04,0,.02);
  tube(p,gold,.055,.06,.42,0,.28,0,12);
  oval(p,gold,.24,.28,.10,0,.68,0);
  oval(p,purple,.18,.22,.11,0,.68,.03);
}
function sunFlower(p){
  const stem=paint('#52a854'),petal=paint('#ffd238');
  tube(p,paint('#b47842'),.18,.22,.24,0,.12,0,16);
  tube(p,stem,.04,.045,.34,0,.36,0,10);
  oval(p,gold,.16,.16,.12,0,.60,0);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    oval(p,petal,.09,.15,.06,Math.cos(a)*.20,.60+Math.sin(a)*.20,0).rotation.z=a-Math.PI/2;
  }
}
function fryingPan(p){
  const pan=paint('#4c5664');
  tube(p,pan,.32,.30,.14,0,.16,0,22);
  tube(p,paint('#6e7a8a'),.26,.26,.04,0,.23,0,20);
  rod(p,pan,[.28,.18,0],[.66,.28,0],.048,10);
  oval(p,gold,.09,.09,.05,0,.26,0);
}

export const DISNEY_B={
  // 58 lionPride
  simbaCub:{name:'小辛巴',make:collectable(simbaCub,{height:1.52,width:1.52,grip:[0,.48,0,.28,.26]})},
  nalaCub:{name:'小娜娜',make:collectable(nalaCub,{height:1.48,width:1.44,grip:[0,.46,0,.26,.24]})},
  timonMeerkat:{name:'丁满猫鼬',make:collectable(timonMeerkat,{height:1.58,width:1.34,grip:[0,.50,0,.24,.22]})},
  pumbaaBoar:{name:'彭彭疣猪',make:collectable(pumbaaBoar,{height:1.36,width:1.86,grip:[0,.40,0,.32,.26]})},
  rafikiStaff:{name:'拉飞奇木杖',make:collectable(rafikiStaff,{height:1.62,width:1.42,grip:[0,.52,0,.24,.22]})},
  prideRock:{name:'荣耀石摆件',make:collectable(prideRock,{height:1.42,width:1.86,grip:[0,.42,0,.32,.26]})},
  // 59 aladdinLamp
  magicLamp:{name:'黄金神灯',make:collectable(magicLamp,{height:1.28,width:2.04,grip:[0,.38,0,.34,.22]})},
  genieBlue:{name:'蓝色灯神',make:collectable(genieBlue,{height:1.64,width:1.48,grip:[0,.52,0,.26,.24]})},
  magicCarpet:{name:'飞天魔毯',make:collectable(magicCarpet,{height:1.12,width:1.96,grip:[0,.16,0,.34,.26]})},
  abuMonkey:{name:'阿布小猴',make:collectable(abuMonkey,{height:1.52,width:1.40,grip:[0,.48,0,.26,.24]})},
  jasmineTiara:{name:'茉莉宝石冠',make:collectable(jasmineTiara,{height:1.34,width:1.58,grip:[0,.40,0,.30,.30]})},
  rajahTiger:{name:'乐雅小虎',make:collectable(rajahTiger,{height:1.42,width:1.88,grip:[0,.42,0,.32,.26]})},
  // 60 mermaidLagoon
  arielShell:{name:'人鱼贝壳',make:collectable(arielShell,{height:1.40,width:1.68,grip:[0,.44,0,.30,.24]})},
  flounderFish:{name:'小比目鱼',make:collectable(flounderFish,{height:1.38,width:1.84,grip:[0,.44,0,.32,.24]})},
  sebastianCrab:{name:'塞巴斯蒂安',make:collectable(sebastianCrab,{height:1.26,width:1.94,grip:[0,.38,0,.34,.26]})},
  tridentGold:{name:'海王三叉戟',make:collectable(tridentGold,{height:1.66,width:1.40,grip:[0,.54,0,.24,.20]})},
  pearlClam:{name:'珍珠大贝',make:collectable(pearlClam,{height:1.36,width:1.64,grip:[0,.42,0,.30,.28]})},
  seaHorseCar:{name:'海马马车',make:collectable(seaHorseCar,{height:1.38,width:1.92,grip:[0,.42,0,.32,.24]})},
  // 61 bigheroLab
  baymaxWhite:{name:'大白机器人',make:collectable(baymaxWhite,{height:1.56,width:1.54,grip:[0,.48,0,.28,.26]})},
  baymaxArmor:{name:'红色装甲大白',make:collectable(baymaxArmor,{height:1.58,width:1.68,grip:[0,.48,0,.30,.26]})},
  microBot:{name:'微型磁力机',make:collectable(microBot,{height:1.32,width:1.58,grip:[0,.40,0,.30,.30]})},
  mochiCat:{name:'麻糬三花猫',make:collectable(mochiCat,{height:1.48,width:1.46,grip:[0,.46,0,.28,.26]})},
  healthChip:{name:'健康绿芯片',make:collectable(healthChip,{height:1.52,width:1.42,grip:[0,.48,0,.26,.20]})},
  sanFranTram:{name:'旧京山电车',make:collectable(sanFranTram,{height:1.34,width:2.04,grip:[0,.42,0,.34,.24]})},
  // 62 tangledLantern
  floatingLantern:{name:'金色天灯',make:collectable(floatingLantern,{height:1.58,width:1.40,grip:[0,.50,0,.26,.26]})},
  pascalChameleon:{name:'帕斯卡变色龙',make:collectable(pascalChameleon,{height:1.32,width:1.86,grip:[0,.38,0,.32,.24]})},
  maximusHorse:{name:'马克西姆斯',make:collectable(maximusHorse,{height:1.54,width:1.86,grip:[0,.46,0,.32,.24]})},
  goldenBrush:{name:'魔法长发梳',make:collectable(goldenBrush,{height:1.62,width:1.36,grip:[0,.52,0,.24,.20]})},
  sunFlower:{name:'魔法金花',make:collectable(sunFlower,{height:1.58,width:1.48,grip:[0,.50,0,.26,.24]})},
  fryingPan:{name:'勇敢平底锅',make:collectable(fryingPan,{height:1.12,width:2.04,grip:[0,.32,0,.34,.26]})},
};
