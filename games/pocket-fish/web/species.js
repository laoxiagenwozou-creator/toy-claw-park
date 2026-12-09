/** Dimensions are the collectible's mass (kg) and length (cm).
 * They describe individual game specimens, including juveniles. */
const catalog = [
  ['koi','锦鲤','Cyprinus carpio',0,1,2,[0.8,6.4],[32,74],'#e59454','成群穿过水草间的光斑，喜欢中层缓缓摆动的拟饵。'],
  ['goldfish','金鱼','Carassius auratus',0,0,1,[0.05,0.55],[9,28],'#ffb43d','金红的鱼尾掠过浮叶边缘，浅水里的一点动静就会引来它。'],
  ['turtle','中华草龟','Mauremys reevesii',0,2,3,[0.3,1.7],[13,27],'#798450','惯于贴近池底沉木，探头寻找时能看见它缓缓划动的四肢。'],
  ['trout','虹鳟','Oncorhynchus mykiss',1,1,2,[0.4,3.8],[29,64],'#c19399','银色鱼侧带一抹虹彩，受惊时会跃出水面。'],
  ['bass','大口黑鲈','Micropterus salmoides',1,0,2,[0.45,4.5],[25,61],'#81964f','常在溪湾浅石的背流处等待，一次抖竿就可能触发伏击。'],
  ['crab','中华绒螯蟹','Eriocheir sinensis',1,2,2,[0.08,0.45],[6,12],'#ac7658','横行于河床卵石之间，稍微下沉的饵最易进入它的视野。'],
  ['clownfish','眼斑双锯鱼','Amphiprion ocellaris',2,0,2,[0.01,0.04],[5,11],'#ee8c40','也叫小丑鱼。喜欢在珊瑚与海葵之间短距离巡游。'],
  ['butterflyfish','铜带蝶鱼','Chelmon rostratus',2,1,3,[0.08,0.35],[11,20],'#efc855','扁平的身体穿过狭窄礁缝，铜橙色条纹在海蓝色中很醒目。'],
  ['sea_turtle','绿海龟','Chelonia mydas',2,1,4,[12,66],[46,96],'#709567','伸展长鳍在礁缘滑翔，转向时会用厚重的身体持续拉线。'],
  ['manta','礁蝠鲼','Mobula alfredi',2,2,4,[35,260],[110,280],'#617b85','宽大的胸鳍像双翼一样舒展，通常盘旋在珊瑚礁下方。'],
  ['jellyfish','海月水母','Aurelia aurita',3,0,2,[0.12,0.75],[12,32],'#ba9ce6','透明伞体随节律收缩，浅水中的微光勾勒出它的轮廓。'],
  ['lanternfish','灯笼鱼','Myctophum asperum',3,1,3,[0.01,0.045],[6,12],'#71d7ca','腹侧的发光器在夜水中排列成珠链，缓慢的拟饵容易引起它的注意。'],
  ['tuna','黄鳍金枪鱼','Thunnus albacares',3,2,4,[9,52],[72,142],'#749fac','流线形身体在暗水中加速，横向冲刺时要及时松开渔轮。'],
  ['shark','大白鲨','Carcharodon carcharias',3,2,5,[110,540],[180,371],'#9dacb8','极少造访码头深水处。巨大的背影会在冷光中一闪而过。'],
];
export const SPECIES = Object.fromEntries(catalog.map(([id,name,latin,spot,depth,stars,weights,lengths,color,description]) => [
  id, {id,name,latin,spot,depth,stars,weights,lengths,minWeight:weights[0],maxWeight:weights[1],color,description},
]));
export const SPOTS = [
  {id:'pond',name:'荷塘锦鲤池',species:['koi','goldfish','turtle']},
  {id:'stream',name:'溪谷鳟鱼湾',species:['trout','bass','crab']},
  {id:'reef',name:'珊瑚海湾',species:['clownfish','butterflyfish','sea_turtle','manta']},
  {id:'pier',name:'星空深海码头',species:['jellyfish','lanternfish','tuna','shark']},
];
