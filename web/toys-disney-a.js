import {THREE,box,group,oval,paint,part,rod,singleUseGeometry,torus,tube} from './parts.js';
import {bead} from './sculpt.js';
import {collectable} from './models.js';

const ink=paint('#242a36','rubber'),white=paint('#fffaf2'),cream=paint('#f7ebd6');
const skin=paint('#ffd6b4'),tire=paint('#262a34','rubber'),hub=paint('#d4dde6','chrome');
const gold=paint('#f4c438','chrome'),red=paint('#df3c42'),blue=paint('#3884d6'),pink=paint('#ff7aa8');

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

// 53) Mickey Clubhouse (米奇妙妙屋)
function mickeyToy(p){
  oval(p,red,.24,.22,.22,0,.28,0);
  for(const s of [-1,1])oval(p,gold,.065,.045,.03,s*.075,.30,.21);
  oval(p,ink,.22,.20,.20,0,.50,0);
  oval(p,ink,.24,.24,.24,0,.76,0);
  oval(p,skin,.18,.16,.12,0,.74,.14);
  for(const s of [-1,1]){
    oval(p,ink,.15,.15,.06,s*.22,.98,-.02);
    oval(p,white,.08,.07,.08,s*.26,.46,.04);
    oval(p,gold,.10,.065,.14,s*.11,.06,.05);
  }
  bead(p,ink,.04,.03,.04,0,.72,.26);
  cuteEyes(p,.79,.24,.07,.026);
}
function minnieToy(p){
  const dress=paint('#ff5c8a');
  tube(p,dress,.16,.28,.34,0,.28,0,18);
  oval(p,ink,.23,.23,.23,0,.70,0);
  oval(p,skin,.17,.15,.11,0,.68,.13);
  for(const s of [-1,1]){
    oval(p,ink,.14,.14,.06,s*.21,.92,-.02);
    oval(p,dress,.13,.09,.06,s*.11,.94,.08).rotation.z=s*.22;
    oval(p,dress,.09,.06,.13,s*.10,.06,.05);
  }
  oval(p,dress,.065,.065,.065,0,.93,.10);
  bead(p,ink,.038,.028,.038,0,.66,.24);
  cuteEyes(p,.73,.23,.068,.025);
}
function donaldDuck(p){
  const beak=paint('#f69828');
  oval(p,blue,.24,.24,.22,0,.36,0);
  oval(p,red,.10,.05,.04,0,.46,.21);
  oval(p,white,.23,.22,.22,0,.68,0);
  oval(p,beak,.13,.065,.14,0,.63,.22);
  oval(p,blue,.19,.09,.19,0,.90,-.02).rotation.z=-.15;
  for(const s of [-1,1]){
    oval(p,white,.09,.15,.08,s*.26,.38,0);
    oval(p,beak,.11,.045,.15,s*.10,.05,.06);
  }
  cuteEyes(p,.73,.21,.075,.026);
}
function goofyDog(p){
  const vest=paint('#f09234'),hat=paint('#4cb858');
  oval(p,vest,.22,.26,.20,0,.38,0);
  oval(p,blue,.18,.18,.18,0,.16,0);
  oval(p,ink,.20,.24,.22,0,.72,0);
  oval(p,skin,.15,.12,.16,0,.66,.16);
  bead(p,ink,.048,.038,.048,0,.68,.30);
  for(const s of [-1,1]){
    oval(p,ink,.06,.22,.05,s*.22,.64,-.04);
    oval(p,paint('#8c5a34'),.10,.06,.16,s*.10,.06,.06);
  }
  tube(p,hat,.12,.16,.18,0,.98,0,14);
  cuteEyes(p,.78,.21,.065,.025);
}
function plutoPup(p){
  const body=paint('#f4bc34'),collar=paint('#38a454');
  oval(p,body,.28,.20,.20,0,.28,0);
  oval(p,body,.20,.20,.22,.22,.52,0);
  oval(p,body,.14,.10,.14,.34,.48,0);
  bead(p,ink,.045,.035,.045,.46,.50,0);
  torus(p,collar,.13,.032,.14,.38,0).rotation.x=Math.PI/2;
  for(const s of [-1,1]){
    oval(p,ink,.05,.18,.06,.16,.44,s*.20);
    tube(p,body,.055,.065,.20,-.14,.10,s*.12,10);
    tube(p,body,.055,.065,.20,.14,.10,s*.12,10);
  }
  rod(p,ink,[-.24,.34,0],[-.38,.52,0],.024,8);
  for(const s of [-1,1])bead(p,ink,.025,.03,.025,.34,.58,s*.075);
}
function clubhouseCar(p){
  box(p,red,.94,.24,.50,0,.24,0,.06);
  oval(p,red,.32,.18,.40,-.04,.40,0);
  box(p,paint('#9cd8f8'),.20,.16,.38,.12,.42,0,.03);
  for(const s of [-1,1]){
    oval(p,ink,.12,.12,.05,-.28,.54,s*.16);
    oval(p,gold,.06,.06,.04,.46,.26,s*.16);
  }
  for(const x of [-.28,.28])for(const z of [-.26,.26])wheel(p,x,.14,z,.14,.09);
}

// 54) Frozen Palace (冰雪奇缘宫)
function olafSnowman(p){
  const carrot=paint('#f28228'),twig=paint('#7a5234');
  oval(p,white,.26,.22,.26,0,.22,0);
  oval(p,white,.20,.18,.20,0,.48,0);
  oval(p,white,.17,.22,.17,0,.78,0);
  for(const y of [.24,.46,.56])bead(p,ink,.032,.032,.03,0,y,.20);
  const nose=tube(p,carrot,.015,.04,.16,0,.76,.22,12);nose.rotation.x=Math.PI/2;
  for(const s of [-1,1]){
    rod(p,twig,[s*.16,.50,0],[s*.34,.60,0],.020,8);
    oval(p,white,.08,.05,.10,s*.10,.05,.04);
  }
  rod(p,twig,[0,.96,0],[0,1.10,0],.016,8);
  cuteEyes(p,.84,.16,.062,.024);
}
function elsaCrown(p){
  const ice=paint('#74cef8','chrome'),pale=paint('#d8f4ff','chrome');
  torus(p,ice,.30,.048,0,.14,0).rotation.x=Math.PI/2;
  tube(p,paint('#3b86c8'),.32,.34,.08,0,.05,0,22);
  for(let i=0;i<5;i++){
    const a=-.9+i*.45;
    const h=i===2?.44:i===1||i===3?.32:.22;
    tube(p,i===2?pale:ice,.018,.06,h,Math.sin(a)*.28,.16+h/2,Math.cos(a)*.28,8);
  }
  oval(p,pale,.09,.12,.06,0,.30,.30);
}
function annaCape(p){
  const plum=paint('#8a3e9e'),teal=paint('#2c6296'),trim=paint('#e66894');
  tube(p,plum,.18,.34,.56,0,.32,0,20);
  torus(p,trim,.34,.03,0,.06,0).rotation.x=Math.PI/2;
  oval(p,teal,.18,.22,.16,0,.42,.08);
  oval(p,gold,.07,.07,.04,0,.58,.18);
  oval(p,paint('#c46838'),.16,.16,.16,0,.74,0);
  cuteEyes(p,.76,.15,.06,.022);
}
function svenReindeer(p){
  const fur=paint('#8a6850'),mane=paint('#d8cfc4'),horn=paint('#5e4636');
  oval(p,fur,.32,.22,.22,0,.32,0);
  oval(p,mane,.18,.22,.20,.20,.44,0);
  oval(p,fur,.18,.16,.18,.30,.64,0);
  oval(p,paint('#5a463a'),.12,.10,.12,.42,.60,0);
  for(const s of [-1,1]){
    rod(p,horn,[.28,.76,s*.08],[.24,1.02,s*.22],.026,8);
    rod(p,horn,[.26,.88,s*.14],[.36,.96,s*.20],.020,8);
    tube(p,fur,.055,.065,.22,-.18,.11,s*.12,10);
    tube(p,fur,.055,.065,.22,.16,.11,s*.12,10);
    bead(p,ink,.025,.028,.025,.38,.68,s*.08);
  }
}
function iceCastle(p){
  const ice=paint('#7ccff8','chrome'),tip=paint('#dff6ff','chrome');
  box(p,ice,.66,.36,.52,0,.20,0,.04);
  for(const [x,z,h] of [[0,0,.64],[-.26,.16,.44],[.26,.16,.44],[-.26,-.16,.44],[.26,-.16,.44]]){
    tube(p,ice,.09,.11,h,x,.20+h/2,z,10);
    tube(p,tip,.01,.11,.22,x,.20+h+.11,z,10);
  }
  box(p,paint('#3878b8'),.18,.22,.06,0,.14,.26,.02);
}
function snowFlurry(p){
  const ice=paint('#eef8ff'),glow=paint('#7cccf8');
  oval(p,ice,.24,.24,.24,0,.32,0);
  oval(p,ice,.18,.16,.18,0,.58,0);
  for(const s of [-1,1]){
    oval(p,glow,.09,.06,.06,s*.24,.34,0);
    oval(p,glow,.08,.05,.08,s*.10,.06,.04);
  }
  oval(p,glow,.07,.10,.07,0,.76,0);
  cuteEyes(p,.58,.17,.062,.024);
}

// 55) Zootopia City (疯狂动物城)
function judyBunny(p){
  const fur=paint('#9aa4b4'),vest=paint('#2d5fa8'),earIn=paint('#f6a6bc');
  oval(p,vest,.22,.26,.20,0,.32,0);
  oval(p,gold,.05,.05,.03,.09,.38,.20);
  oval(p,fur,.22,.22,.22,0,.64,0);
  for(const s of [-1,1]){
    oval(p,fur,.075,.28,.055,s*.10,.98,0).rotation.z=-s*.14;
    oval(p,earIn,.042,.20,.025,s*.10,.96,.04).rotation.z=-s*.14;
    oval(p,fur,.09,.06,.13,s*.10,.05,.05);
  }
  bead(p,pink,.036,.026,.036,0,.62,.22);
  cuteEyes(p,.68,.21,.075,.026);
}
function nickFox(p){
  const fur=paint('#e26832'),shirt=paint('#52a45c'),tie=paint('#344c7a');
  oval(p,shirt,.22,.26,.20,0,.32,0);
  box(p,tie,.06,.20,.04,0,.32,.20,.01);
  oval(p,fur,.22,.20,.22,0,.64,0);
  oval(p,cream,.16,.10,.16,0,.60,.14);
  bead(p,ink,.038,.03,.038,0,.62,.28);
  for(const s of [-1,1]){
    tube(p,fur,.02,.08,.20,s*.14,.86,0,8);
    oval(p,fur,.09,.06,.12,s*.10,.05,.05);
  }
  oval(p,fur,.12,.12,.26,0,.22,-.24);
  cuteEyes(p,.69,.20,.072,.025);
}
function flashSloth(p){
  const fur=paint('#9c7c60'),shirt=paint('#4ca262'),tie=paint('#e69c38');
  oval(p,shirt,.24,.26,.22,0,.32,0);
  box(p,tie,.06,.18,.04,0,.32,.21,.01);
  oval(p,fur,.24,.22,.22,0,.66,0);
  oval(p,cream,.19,.15,.12,0,.64,.14);
  for(const s of [-1,1]){
    oval(p,paint('#6e523a'),.07,.05,.04,s*.085,.68,.22);
    oval(p,fur,.08,.16,.08,s*.26,.34,0);
    oval(p,fur,.09,.06,.12,s*.11,.05,.04);
  }
  cuteEyes(p,.68,.24,.085,.022);
}
function clawhauser(p){
  const fur=paint('#e8ae54'),uni=paint('#3864a8'),spot=paint('#6e4822');
  oval(p,uni,.28,.26,.26,0,.32,0);
  oval(p,fur,.24,.22,.24,0,.66,0);
  for(const s of [-1,1]){
    oval(p,fur,.08,.08,.05,s*.16,.84,0);
    bead(p,spot,.03,.03,.02,s*.15,.60,.20);
    oval(p,fur,.10,.06,.12,s*.12,.05,.04);
  }
  // Holding a pink frosted donut!
  torus(p,pink,.09,.036,.24,.36,.18);
  cuteEyes(p,.70,.23,.078,.026);
}
function pawpsicle(p){
  const ice=paint('#e84452'),stick=paint('#e2b878');
  box(p,stick,.12,.34,.05,0,.18,0,.02);
  oval(p,ice,.24,.24,.10,0,.52,0);
  for(const [x,y] of [[-.18,.78],[0,.84],[.18,.78]]){
    oval(p,ice,.095,.11,.09,x,y,0);
  }
  cuteEyes(p,.54,.10,.07,.022);
}
function zooCruiser(p){
  const roof=paint('#2c68b8');
  box(p,white,.96,.24,.50,0,.24,0,.06);
  box(p,roof,.52,.22,.44,-.04,.44,0,.05);
  box(p,red,.12,.07,.16,-.04,.58,-.08,.02);
  box(p,blue,.12,.07,.16,-.04,.58,.08,.02);
  for(const x of [-.28,.28])for(const z of [-.26,.26])wheel(p,x,.14,z,.14,.09);
}

// 56) Pooh Forest (百亩森林屋)
function winnieBear(p){
  const fur=paint('#f4b832');
  oval(p,fur,.28,.26,.26,0,.28,0);
  oval(p,red,.29,.18,.27,0,.42,0);
  oval(p,fur,.24,.23,.24,0,.72,0);
  oval(p,fur,.10,.08,.10,0,.68,.20);
  bead(p,ink,.042,.032,.042,0,.70,.28);
  for(const s of [-1,1]){
    oval(p,fur,.085,.085,.055,s*.18,.92,0);
    oval(p,fur,.09,.15,.09,s*.29,.36,0);
    oval(p,fur,.10,.07,.14,s*.12,.06,.06);
  }
  cuteEyes(p,.76,.22,.078,.026);
}
function pigletPink(p){
  const body=paint('#ff8eb2'),suit=paint('#df4c7e');
  oval(p,suit,.19,.24,.19,0,.28,0);
  oval(p,body,.20,.22,.20,0,.62,0);
  oval(p,paint('#f46894'),.085,.065,.08,0,.60,.20);
  for(const s of [-1,1]){
    oval(p,body,.065,.20,.05,s*.12,.88,0).rotation.z=-s*.20;
    oval(p,body,.07,.14,.07,s*.22,.32,0);
    oval(p,body,.08,.055,.11,s*.09,.05,.04);
  }
  cuteEyes(p,.67,.19,.065,.024);
}
function tiggerBounce(p){
  const fur=paint('#f28428'),belly=paint('#ffe28a');
  oval(p,fur,.24,.26,.22,0,.32,0);
  oval(p,belly,.16,.20,.10,0,.32,.16);
  oval(p,fur,.22,.22,.22,0,.66,0);
  oval(p,belly,.16,.12,.14,0,.62,.14);
  bead(p,pink,.045,.034,.045,0,.64,.26);
  for(const s of [-1,1]){
    oval(p,fur,.08,.08,.05,s*.16,.86,0);
    box(p,ink,.05,.03,.04,s*.16,.66,.16,.005);
    oval(p,fur,.09,.06,.13,s*.11,.05,.05);
  }
  // Bouncy spring tail
  rod(p,fur,[0,.22,-.18],[0,.46,-.34],.055,10);
  cuteEyes(p,.71,.20,.072,.025);
}
function eeyoreDonkey(p){
  const fur=paint('#7c94b8'),muzzle=paint('#d8dce6');
  oval(p,fur,.32,.22,.22,0,.30,0);
  oval(p,fur,.20,.20,.20,.24,.50,0);
  oval(p,muzzle,.14,.12,.14,.36,.46,0);
  for(const s of [-1,1]){
    oval(p,fur,.06,.22,.05,.18,.40,s*.20).rotation.x=s*.18;
    tube(p,fur,.055,.065,.20,-.16,.10,s*.12,10);
    tube(p,fur,.055,.065,.20,.14,.10,s*.12,10);
    bead(p,ink,.024,.026,.024,.34,.55,s*.08);
  }
  oval(p,pink,.08,.05,.05,-.32,.26,0);
}
function honeyPot(p){
  const pot=paint('#d4923a'),honey=paint('#ffd238');
  oval(p,pot,.34,.34,.34,0,.36,0);
  torus(p,pot,.22,.06,0,.66,0).rotation.x=Math.PI/2;
  oval(p,honey,.20,.08,.20,0,.68,0);
  oval(p,honey,.08,.16,.06,.14,.56,.26);
  box(p,cream,.28,.16,.05,0,.38,.31,.02);
}
function poohBalloon(p){
  const base=paint('#f4d278');
  tube(p,base,.18,.22,.10,0,.05,0,18);
  rod(p,white,[0,.10,0],[0,.48,0],.022,8);
  oval(p,red,.28,.34,.28,0,.76,0);
  oval(p,paint('#ff9696'),.08,.14,.05,-.12,.84,.20);
  cuteEyes(p,.76,.26,.08,.024);
}

// 57) Stitch Beach (星际宝贝海滩)
function stitchBlue(p){
  const fur=paint('#3e84d6'),belly=paint('#86caf8'),earIn=paint('#ff86b0');
  oval(p,fur,.26,.24,.24,0,.30,0);
  oval(p,belly,.18,.18,.10,0,.30,.18);
  oval(p,fur,.24,.22,.24,0,.62,0);
  bead(p,paint('#204c8a'),.055,.04,.045,0,.60,.24);
  for(const s of [-1,1]){
    oval(p,fur,.24,.10,.06,s*.30,.72,-.02).rotation.z=s*.32;
    oval(p,earIn,.16,.055,.03,s*.30,.72,.03).rotation.z=s*.32;
    oval(p,fur,.10,.07,.13,s*.12,.06,.05);
  }
  cuteEyes(p,.66,.22,.085,.030);
}
function angelPink(p){
  const fur=paint('#f486b4'),belly=paint('#ffc6de');
  oval(p,fur,.24,.22,.22,0,.28,0);
  oval(p,belly,.16,.16,.09,0,.28,.17);
  oval(p,fur,.22,.20,.22,0,.60,0);
  for(const s of [-1,1]){
    oval(p,fur,.22,.09,.055,s*.28,.68,-.02).rotation.z=s*.28;
    rod(p,fur,[s*.08,.78,-.04],[s*.16,.96,-.12],.028,8);
    oval(p,fur,.09,.06,.12,s*.11,.05,.04);
  }
  cuteEyes(p,.63,.21,.08,.028);
}
function scrumpDoll(p){
  const mint=paint('#78c8a2'),bow=paint('#ff7ca0');
  oval(p,mint,.22,.26,.20,0,.30,0);
  oval(p,mint,.24,.24,.24,0,.66,0);
  oval(p,bow,.12,.06,.05,0,.90,.02);
  oval(p,paint('#f4c842'),.14,.08,.06,0,.96,0);
  bead(p,ink,.045,.045,.03,-.08,.68,.22);
  bead(p,paint('#f4c438'),.035,.035,.03,.09,.68,.22);
  for(const s of [-1,1])oval(p,mint,.08,.06,.11,s*.10,.05,.04);
}
function ukuleleToy(p){
  const wood=paint('#c88444'),neck=paint('#8a5228');
  oval(p,wood,.26,.30,.12,0,.30,0);
  oval(p,wood,.18,.18,.12,0,.56,0);
  oval(p,ink,.09,.09,.03,0,.38,.11);
  box(p,neck,.08,.48,.06,0,.84,0,.015);
  box(p,wood,.12,.14,.07,0,1.08,0,.02);
  box(p,paint('#58b878'),.40,.07,.24,0,.04,0,.02);
}
function surfBoard(p){
  const board=paint('#48b8d8'),stripe=paint('#ff7a68');
  oval(p,board,.24,.56,.08,0,.58,0);
  oval(p,stripe,.09,.48,.09,0,.58,0);
  box(p,paint('#f4d284'),.48,.08,.28,0,.04,0,.02);
  oval(p,paint('#ffe258'),.10,.10,.05,0,.64,.08);
}
function coconutDrink(p){
  const shell=paint('#8a5c38'),straw=paint('#ff7a92'),umb=paint('#48b8d8');
  oval(p,shell,.28,.28,.28,0,.28,0);
  oval(p,white,.22,.08,.22,0,.52,0);
  rod(p,straw,[.08,.46,0],[.18,.84,0],.024,8);
  rod(p,gold,[-.08,.46,0],[-.16,.78,0],.018,8);
  oval(p,umb,.22,.08,.22,-.16,.80,0);
}

export const DISNEY_A={
  // 53 mickeyClub
  mickeyToy:{name:'米奇公仔',make:collectable(mickeyToy,{height:1.58,width:1.42,grip:[0,.50,0,.26,.24]})},
  minnieToy:{name:'米妮蝴蝶结',make:collectable(minnieToy,{height:1.56,width:1.42,grip:[0,.48,0,.26,.24]})},
  donaldDuck:{name:'唐老鸭',make:collectable(donaldDuck,{height:1.54,width:1.42,grip:[0,.48,0,.26,.24]})},
  goofyDog:{name:'高飞狗狗',make:collectable(goofyDog,{height:1.64,width:1.38,grip:[0,.52,0,.24,.24]})},
  plutoPup:{name:'布鲁托',make:collectable(plutoPup,{height:1.38,width:1.88,grip:[0,.40,0,.32,.24]})},
  clubhouseCar:{name:'妙妙屋跑车',make:collectable(clubhouseCar,{height:1.24,width:2.04,grip:[0,.36,0,.34,.24]})},
  // 54 frozenPalace
  olafSnowman:{name:'雪宝',make:collectable(olafSnowman,{height:1.62,width:1.40,grip:[0,.50,0,.26,.24]})},
  elsaCrown:{name:'艾莎冰冠',make:collectable(elsaCrown,{height:1.36,width:1.58,grip:[0,.40,0,.30,.30]})},
  annaCape:{name:'安娜斗篷',make:collectable(annaCape,{height:1.56,width:1.44,grip:[0,.48,0,.26,.26]})},
  svenReindeer:{name:'斯特驯鹿',make:collectable(svenReindeer,{height:1.58,width:1.78,grip:[0,.46,0,.30,.24]})},
  iceCastle:{name:'水晶冰堡',make:collectable(iceCastle,{height:1.60,width:1.56,grip:[0,.48,0,.28,.26]})},
  snowFlurry:{name:'小雪灵',make:collectable(snowFlurry,{height:1.44,width:1.40,grip:[0,.44,0,.26,.24]})},
  // 55 zootopiaCity
  judyBunny:{name:'朱迪警官',make:collectable(judyBunny,{height:1.64,width:1.36,grip:[0,.50,0,.24,.24]})},
  nickFox:{name:'尼克狐狸',make:collectable(nickFox,{height:1.58,width:1.48,grip:[0,.48,0,.26,.26]})},
  flashSloth:{name:'闪电树懒',make:collectable(flashSloth,{height:1.52,width:1.46,grip:[0,.48,0,.26,.24]})},
  clawhauser:{name:'豹警官',make:collectable(clawhauser,{height:1.54,width:1.50,grip:[0,.48,0,.28,.26]})},
  pawpsicle:{name:'爪爪冰棍',make:collectable(pawpsicle,{height:1.56,width:1.32,grip:[0,.52,0,.24,.20]})},
  zooCruiser:{name:'动物城警车',make:collectable(zooCruiser,{height:1.28,width:2.04,grip:[0,.38,0,.34,.24]})},
  // 56 poohForest
  winnieBear:{name:'维尼小熊',make:collectable(winnieBear,{height:1.54,width:1.48,grip:[0,.48,0,.28,.26]})},
  pigletPink:{name:'小猪皮杰',make:collectable(pigletPink,{height:1.54,width:1.34,grip:[0,.48,0,.24,.22]})},
  tiggerBounce:{name:'跳跳虎',make:collectable(tiggerBounce,{height:1.56,width:1.54,grip:[0,.48,0,.26,.26]})},
  eeyoreDonkey:{name:'屹耳小驴',make:collectable(eeyoreDonkey,{height:1.36,width:1.86,grip:[0,.40,0,.32,.24]})},
  honeyPot:{name:'蜂蜜大罐',make:collectable(honeyPot,{height:1.42,width:1.48,grip:[0,.44,0,.28,.28]})},
  poohBalloon:{name:'红气球',make:collectable(poohBalloon,{height:1.62,width:1.38,grip:[0,.54,0,.24,.24]})},
  // 57 stitchBeach
  stitchBlue:{name:'史迪奇',make:collectable(stitchBlue,{height:1.48,width:1.74,grip:[0,.46,0,.30,.24]})},
  angelPink:{name:'安琪宝贝',make:collectable(angelPink,{height:1.50,width:1.68,grip:[0,.46,0,.28,.24]})},
  scrumpDoll:{name:'丑丫头布偶',make:collectable(scrumpDoll,{height:1.56,width:1.38,grip:[0,.48,0,.24,.24]})},
  ukuleleToy:{name:'夏威夷小琴',make:collectable(ukuleleToy,{height:1.62,width:1.38,grip:[0,.52,0,.24,.20]})},
  surfBoard:{name:'冲浪板',make:collectable(surfBoard,{height:1.62,width:1.40,grip:[0,.52,0,.24,.20]})},
  coconutDrink:{name:'椰子果汁',make:collectable(coconutDrink,{height:1.52,width:1.42,grip:[0,.46,0,.26,.26]})},
};
