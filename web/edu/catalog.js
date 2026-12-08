// Complete toddler-friendly English learning metadata for all 316 toys in PRIZES.
// Structure: { en, zh, color, category, phrase, level, audio }
// level: 1 = 4.5yo high-frequency core word, 2 = expanding vocab, 3 = rich theme vocab.
import voiceManifest from './voice-manifest.json' with {type:'json'};

const e=(en,zh,color,category,phrase,level=1)=>({en,zh,color,category,phrase,level,audio:null});

export const EDU_CATALOG={
  // 01 snow
  snowPenguin:e('blue penguin','蓝帽企鹅','blue','animal','Blue penguin! Waddle, waddle!',1),
  lemonChick:e('yellow chick','柠檬小鸡','yellow','animal','Yellow chick! Peep, peep!',1),
  lilacCat:e('purple cat','葡萄小猫','purple','animal','Purple cat! Meow, meow!',1),
  skyPenguin:e('baby penguin','冰蓝企鹅','blue','animal','Baby penguin! Slide on ice!',1),
  peachChick:e('pink chick','蜜桃小鸡','pink','animal','Pink chick! Chirp, chirp!',1),
  violetCat:e('kitty cat','蓝莓小猫','purple','animal','Kitty cat! Soft and cute!',1),

  // 02 town
  fire:e('fire truck','消防车','red','vehicle','Fire truck! Wee-oo, wee-oo!',1),
  racer:e('race car','赛车','red','vehicle','Race car! Vroom, vroom!',1),
  plane:e('airplane','螺旋桨飞机','blue','vehicle','Airplane! Fly up high!',1),
  scooter:e('scooter','滑板车','yellow','vehicle','Scooter! Zoom, zoom!',1),
  crane:e('crane truck','吊车','yellow','vehicle','Crane truck! Lift it up!',1),
  bus:e('bus','小巴士','yellow','vehicle','Bus! Beep, beep!',1),
  tipper:e('dump truck','翻斗车','orange','vehicle','Dump truck! Tip it out!',1),
  icecream:e('ice cream truck','冰淇淋车','pink','vehicle','Ice cream truck! Yummy treat!',1),
  helicopter:e('helicopter','直升机','blue','vehicle','Helicopter! Spin, spin, fly!',1),
  convertible:e('open car','敞篷车','red','vehicle','Open car! Sunny drive!',2),

  // 03 lookout
  chase:e('police dog','阿奇','blue','character','Chase is on the case!',1),
  marshall:e('fire dog','毛毛','red','character','Fire pup! Ready to help!',1),
  skye:e('pilot dog','天天','pink','character','Fly high in the sky!',1),
  rubble:e('builder dog','小砾','yellow','character','Dig, dig, dig! Good job!',1),
  rocky:e('green dog','灰灰','green','character','Green means go! Recycle!',1),
  zuma:e('water dog','路马','orange','character','Splash in the water!',1),

  // 04 yard
  bluey:e('blue puppy','布鲁伊','blue','character','Bluey! Let us play!',1),
  bingo:e('orange puppy','宾果','orange','character','Bingo! Jump and laugh!',1),
  chilli:e('mommy dog','妈妈','orange','character','Mommy! Big warm hug!',1),
  bandit:e('daddy dog','爸爸','blue','character','Daddy! Play with me!',1),
  muffin:e('white puppy','松饼','white','character','Little puppy! So silly!',1),
  socks:e('baby puppy','小袜子','blue','character','Baby puppy! Woof, woof!',1),

  // 05 garden
  fern:e('green leaf','翡翠蕨','green','nature','Green leaf! Fresh and bright!',1),
  honey:e('yellow flower','蜜蜡花','yellow','nature','Yellow flower! Smell so sweet!',1),
  coralBud:e('pink flower','珊瑚芽','pink','nature','Pink flower! Bloom, bloom!',1),
  bells:e('blue flower','雾铃','blue','nature','Blue bell! Ring, ring!',2),
  moss:e('little plant','潮汐苔','green','nature','Little plant! Grow, grow!',1),
  moon:e('white flower','月白苗','white','nature','White flower! Soft and pretty!',2),

  // 06 reef
  turtle:e('sea turtle','小海龟','green','animal','Sea turtle! Swim, swim!',1),
  clown:e('orange fish','小丑鱼','orange','animal','Orange fish! Blub, blub!',1),
  octopus:e('octopus','小章鱼','purple','animal','Octopus! Eight wiggly arms!',1),
  whale:e('blue whale','小蓝鲸','blue','animal','Blue whale! Big splash!',1),
  ray:e('stingray','蝠鲼','blue','animal','Stingray! Glide in the sea!',2),
  seal:e('baby seal','小海豹','gray','animal','Baby seal! Clap, clap!',1),

  // 07 space
  rocket:e('rocket','小火箭','red','space','Rocket! Three, two, one, go!',1),
  astronaut:e('astronaut','宇航员','white','space','Astronaut! Float in space!',2),
  rover:e('moon car','月球车','yellow','space','Moon car! Roll on rocks!',1),
  satellite:e('satellite','人造卫星','silver','space','Satellite! Beep in space!',2),
  lander:e('spaceship','登月舱','gold','space','Spaceship! Land on the moon!',1),
  robot:e('space robot','探险机器人','blue','space','Space robot! Beep, boop!',1),

  // 08 pony
  ponyTwilight:e('purple pony','紫悦','purple','character','Purple pony! Magic sparkle!',1),
  ponyDash:e('rainbow pony','云宝','blue','character','Rainbow pony! Fly so fast!',1),
  ponyPie:e('pink pony','碧琪','pink','character','Pink pony! Party time!',1),
  ponyApple:e('orange pony','苹果嘉儿','orange','character','Orange pony! Sweet apple!',1),
  ponyRarity:e('white pony','珍奇','white','character','White pony! Shiny gem!',1),
  ponyShy:e('yellow pony','柔柔','yellow','character','Yellow pony! Kind and sweet!',1),

  // 09 peppa
  peppaPig:e('pink pig','佩奇','pink','character','Peppa Pig! Oink, oink!',1),
  peppaGeorge:e('baby pig','乔治','blue','character','George loves dinosaurs!',1),
  peppaMum:e('mommy pig','猪妈妈','orange','character','Mommy Pig! Happy smile!',1),
  peppaDad:e('daddy pig','猪爸爸','green','character','Daddy Pig! Funny glasses!',1),
  peppaSuzy:e('little sheep','小羊苏西','white','character','Little sheep! Baa, baa!',1),
  peppaRebecca:e('little rabbit','小兔瑞贝卡','white','character','Little rabbit! Hop, hop!',1),

  // 10 sheriff
  sheriffLab:e('police sheriff','啦咘啦哆警长','yellow','character','Sheriff! Keep us safe!',1),
  sheriffDobie:e('police helper','杜兵警员','brown','character','Helper dog! Good work!',2),
  sheriffPapillon:e('pink officer','小蝶警员','pink','character','Smart officer! Ready to go!',2),
  sheriffCar:e('police car','森林巡逻车','blue','vehicle','Police car! Wee-oo, wee-oo!',1),
  sheriffGlass:e('magnifying glass','侦探放大镜','gold','toy','Look closely! Find a clue!',2),
  sheriffRadio:e('walkie talkie','巡逻对讲机','blue','toy','Beep! Over and out!',2),

  // 11 chicks
  chickChip:e('yellow bird','麦奇','yellow','animal','Little chick! Cheep, cheep!',1),
  chickBobby:e('blue bird','大宇','blue','animal','Blue bird! Flap your wings!',1),
  chickDuri:e('pink bird','朵朵','pink','animal','Pink bird! Sing a song!',1),
  chickJack:e('green bird','欢欢','green','animal','Green bird! Jump and play!',1),
  chickMother:e('mommy hen','美佳妈妈','orange','animal','Mommy hen! Cluck, cluck!',1),
  chickLadybug:e('red ladybug','瓢虫朋友','red','animal','Red ladybug! Little spots!',1),

  // 12 spidey
  webPeter:e('spider hero','蜘蛛侠','red','character','Spider hero! Shoot a web!',1),
  webMiles:e('black spider','迈尔斯','black','character','Super hero! Swing up high!',1),
  webGwen:e('white spider','幽灵蜘蛛侠','white','character','Ghost spider! Leap and spin!',1),
  webTrace:e('spider bot','蛛蛛机器人','red','toy','Spider bot! Click, clack!',1),
  webHulk:e('green giant','浩克','green','character','Big green hero! So strong!',1),
  webPanther:e('black panther','黑豹','black','character','Black panther! Fast and brave!',2),

  // 13 recycle
  binBlue:e('blue bin','蓝色可回收桶','blue','eco','Blue bin! Paper and bottles!',1),
  binGreen:e('green bin','绿色厨余桶','green','eco','Green bin! Food goes here!',1),
  binRed:e('red bin','红色有害桶','red','eco','Red bin! Keep Earth safe!',1),
  binGray:e('gray bin','灰色其他桶','gray','eco','Gray bin! Sort it right!',1),
  truckGreen:e('garbage truck','绿色垃圾车','green','vehicle','Garbage truck! Clean the street!',1),
  truckYellow:e('recycle truck','分类清运车','yellow','vehicle','Recycle truck! Go, go, go!',1),

  // 14 dino
  dinoTrex:e('T-Rex','霸王龙','green','dino','T-Rex! Roar, roar!',1),
  dinoTricera:e('triceratops','三角龙','orange','dino','Three big horns! Stomp, stomp!',2),
  dinoBrachio:e('long neck dino','长颈腕龙','blue','dino','Tall dinosaur! Eat the leaves!',1),
  dinoStego:e('stegosaurus','剑龙','green','dino','Spiky back! Walk, walk!',2),
  dinoPtero:e('flying dino','小翼龙','purple','dino','Flying dino! Flap, flap!',1),
  dinoEgg:e('dino egg','恐龙蛋宝宝','white','dino','Dino egg! Crack, peek-a-boo!',1),

  // 15 construct
  excavator:e('excavator','黄色挖掘机','yellow','vehicle','Excavator! Scoop the dirt!',1),
  bulldozer:e('bulldozer','履带推土机','yellow','vehicle','Bulldozer! Push, push, push!',1),
  mixerTruck:e('mixer truck','水泥搅拌车','orange','vehicle','Mixer truck! Spin around!',1),
  roller:e('road roller','压路机','yellow','vehicle','Road roller! Flat and smooth!',1),
  hardHat:e('hard hat','安全小黄帽','yellow','toy','Hard hat! Safety first!',1),
  coneCart:e('traffic cone','路障小推车','orange','toy','Orange cone! Be careful!',1),

  // 16 train
  steamEngine:e('steam train','红色蒸汽机车','red','vehicle','Steam train! Choo, choo!',1),
  coachCar:e('train car','绿皮客车厢','green','vehicle','Train car! All aboard!',1),
  coalCar:e('coal car','煤炭货车','gray','vehicle','Coal car! Chug, chug!',2),
  bulletTrain:e('fast train','流线高铁头','white','vehicle','Fast train! Whoosh, zoom!',1),
  railCrane:e('rail crane','轨道检修车','yellow','vehicle','Rail crane! Fix the track!',2),
  signalTower:e('signal light','铁路信号塔','red','toy','Red means stop, green means go!',2),

  // 17 farm
  farmCow:e('cow','斑点小奶牛','white','animal','Cow! Moo, moo!',1),
  farmSheep:e('sheep','云朵小绵羊','white','animal','Fluffy sheep! Baa, baa!',1),
  farmPig:e('pig','粉红小猪仔','pink','animal','Pink pig! Oink, oink!',1),
  farmRooster:e('rooster','红冠大公鸡','orange','animal','Rooster! Cock-a-doodle-doo!',1),
  farmTractor:e('tractor','红色拖拉机','red','vehicle','Red tractor! Chug on the farm!',1),
  farmBarn:e('red barn','红顶小谷仓','red','toy','Red barn! Farm animals live here!',1),

  // 18 bakery
  shortcake:e('cake','草莓奶油蛋糕','pink','food','Yummy cake! Happy birthday!',1),
  donutPink:e('donut','草莓甜甜圈','pink','food','Pink donut! Sweet and round!',1),
  croissant:e('bread','金黄牛角包','yellow','food','Warm bread! Crunch, crunch!',1),
  macaronTower:e('macaron','三层马卡龙','pink','food','Colorful macarons! Sweet treat!',2),
  bearCookie:e('cookie','小熊曲奇','brown','food','Bear cookie! Munch, munch!',1),
  matchaCupcake:e('cupcake','抹茶纸杯蛋糕','green','food','Green cupcake! So yummy!',1),

  // 19 fruit
  strawberry:e('strawberry','大草莓宝宝','red','food','Red strawberry! Sweet and juicy!',1),
  watermelon:e('watermelon','西瓜切块','red','food','Watermelon! Cool and yummy!',1),
  pineapple:e('pineapple','金黄小菠萝','yellow','food','Yellow pineapple! Crown on top!',1),
  redApple:e('apple','红彤彤苹果','red','food','Red apple! Crunch, crunch!',1),
  bananaBoat:e('banana','香蕉小船','yellow','food','Yellow banana! Peel and eat!',1),
  grapeCluster:e('grapes','紫葡萄串','purple','food','Purple grapes! Pop, pop!',1),

  // 20 kitchen
  shrimpSushi:e('sushi','鲜虾寿司','orange','food','Yummy sushi! Little rice roll!',1),
  ramenBowl:e('noodles','热气拉面碗','red','food','Hot noodles! Slurp, slurp!',1),
  burger:e('burger','双层芝士汉堡','brown','food','Big burger! Open wide!',1),
  pizzaSlice:e('pizza','拉丝披萨角','yellow','food','Cheesy pizza! Yummy slice!',1),
  fryPanEgg:e('egg','荷包蛋煎锅','white','food','Sunny egg! Sizzle in the pan!',1),
  teaPot:e('teapot','圆滚滚茶壶','green','toy','Little teapot! Pour the tea!',1),

  // 21 bamboo
  giantPanda:e('panda','大熊猫滚滚','white','animal','Giant panda! Munch bamboo!',1),
  redPanda:e('red panda','小熊猫','orange','animal','Red panda! Fluffy tail!',1),
  bambooShoot:e('bamboo','鲜嫩竹笋','green','nature','Green bamboo! Grow so tall!',1),
  redLantern:e('red lantern','吉祥红灯笼','red','toy','Red lantern! Glow so bright!',1),
  porcelainCup:e('tea cup','青花小茶杯','blue','toy','Blue tea cup! Sip, sip!',1),
  bambooFan:e('fan','竹韵小团扇','green','toy','Green fan! Cool breeze!',1),

  // 22 insect
  ladybug:e('ladybug','七星瓢虫','red','animal','Ladybug! Count the dots!',1),
  butterfly:e('butterfly','蓝闪蝴蝶','blue','animal','Butterfly! Flutter, flutter!',1),
  honeyBee:e('bee','胖胖小蜜蜂','yellow','animal','Busy bee! Buzz, buzz!',1),
  beetle:e('beetle','独角仙','brown','animal','Big beetle! Strong horn!',2),
  mantis:e('mantis','翠绿小螳螂','green','animal','Green mantis! Snap, snap!',2),
  snail:e('snail','彩壳小蜗牛','orange','animal','Little snail! Slow and steady!',1),

  // 23 safari
  giraffe:e('giraffe','长颈鹿','yellow','animal','Tall giraffe! Long neck!',1),
  lionCub:e('lion','小狮子王','yellow','animal','Lion cub! Roar, roar!',1),
  babyElephant:e('elephant','小象宝宝','gray','animal','Baby elephant! Spray water!',1),
  zebra:e('zebra','条纹小斑马','white','animal','Zebra! Black and white stripes!',1),
  hippo:e('hippo','紫灰小河马','purple','animal','Big hippo! Open mouth wide!',1),
  croc:e('crocodile','微笑小鳄鱼','green','animal','Green crocodile! Snap, snap!',1),

  // 24 polar
  polarBear:e('polar bear','北极熊','white','animal','Polar bear! Play in the snow!',1),
  orcaWhale:e('orca whale','大虎鲸','black','animal','Orca whale! Jump and splash!',2),
  babySeal:e('white seal','白白小海豹','white','animal','White seal! Arf, arf!',1),
  blueWhale:e('big whale','蓝鲸宝宝','blue','animal','Big whale! Swim in the sea!',1),
  snowFox:e('snow fox','蓬松雪狐','white','animal','Snow fox! Fluffy white tail!',1),
  igloo:e('igloo','冰雪圆顶屋','white','toy','Ice igloo! Cozy snow house!',2),

  // 25 castle
  unicorn:e('unicorn','彩虹独角兽','pink','character','Rainbow unicorn! Sparkle!',1),
  babyDragon:e('dragon','小萌喷火龙','green','character','Baby dragon! Puff, puff!',1),
  crownPrince:e('crown','皇冠小骑士','gold','toy','Gold crown! Shiny and bright!',1),
  magicWand:e('magic wand','星光魔法杖','purple','toy','Magic wand! Abracadabra!',1),
  pumpkinCoach:e('pumpkin car','金色南瓜车','orange','vehicle','Pumpkin coach! Off to the ball!',2),
  fairyTower:e('castle','尖顶童话塔','purple','toy','Fairy castle! Tall pink tower!',1),

  // 26 pirate
  treasureChest:e('treasure box','黄金宝箱','gold','toy','Treasure box! Shiny gold!',1),
  pirateShip:e('pirate ship','双桅海盗船','brown','vehicle','Pirate ship! Ahoy, matey!',1),
  parrot:e('parrot','红羽鹦鹉','red','animal','Red parrot! Squawk, squawk!',1),
  octopusCap:e('purple octopus','章鱼船长','purple','animal','Captain octopus! Sail away!',1),
  goldAnchor:e('anchor','航海大铁锚','gold','toy','Gold anchor! Drop it down!',2),
  spyglassBarrel:e('barrel','望远镜木桶','brown','toy','Look far away! Land ahoy!',2),

  // 27 robot
  retroBot:e('robot','铁皮机器人','blue','toy','Tin robot! Beep, boop, walk!',1),
  sphereAI:e('ball robot','球形智脑','white','toy','Round robot! Roll and glow!',1),
  mechWalker:e('mech robot','双足小机甲','blue','toy','Mech walker! Stomp, stomp!',2),
  quadDrone:e('drone','四旋翼无人机','blue','vehicle','Flying drone! Buzz up high!',2),
  hoverCar:e('flying car','磁悬浮飞车','blue','vehicle','Flying car! Zoom in the sky!',1),
  powerCore:e('energy star','星能反应核','blue','toy','Glowing energy! Power up!',2),

  // 28 music
  miniPiano:e('piano','三角小钢琴','black','music','Piano! Do, re, mi!',1),
  acousticGuitar:e('guitar','原木小吉他','brown','music','Guitar! Strum, strum!',1),
  jazzDrum:e('drum','红白小军鼓','red','music','Red drum! Boom, boom, tap!',1),
  goldTrumpet:e('trumpet','金色小号','gold','music','Gold trumpet! Toot, toot!',1),
  miniViolin:e('violin','典雅小提琴','brown','music','Violin! Sweet music!',2),
  xylophone:e('xylophone','彩虹木琴','red','music','Rainbow xylophone! Ding, dong!',2),

  // 29 sports
  soccerBall:e('soccer ball','黑白足球','white','sport','Soccer ball! Kick a goal!',1),
  basketball:e('basketball','橙色篮球','orange','sport','Basketball! Bounce, bounce!',1),
  goldTrophy:e('trophy','冠军金奖杯','gold','sport','Gold trophy! You are a star!',1),
  shuttleSet:e('badminton','羽毛球套装','white','sport','Hit it high! Swing, swing!',2),
  skateboard:e('skateboard','涂鸦滑板','blue','sport','Skateboard! Roll and glide!',1),
  boxingGlove:e('red glove','红色拳击套','red','sport','Red glove! Strong punch!',2),

  // 30 camp
  campTent:e('tent','三角小帐篷','orange','camp','Orange tent! Sleep under stars!',1),
  campfire:e('campfire','温暖篝火堆','orange','camp','Warm fire! Crackle and glow!',1),
  campLantern:e('lantern','复古露营灯','green','camp','Camp lantern! Light the night!',1),
  backpack:e('backpack','户外双肩包','green','camp','Green backpack! Pack your bag!',1),
  marshmallow:e('marshmallow','烤棉花糖串','white','food','Sweet marshmallow! Soft and yummy!',1),
  compass:e('compass','黄铜指南针','gold','camp','Gold compass! Find the way!',2),

  // 31 circus
  circusBear:e('circus bear','踩球小熊','brown','animal','Circus bear! Balance on the ball!',1),
  clownHat:e('clown hat','红鼻小丑帽','red','toy','Funny hat! Ha, ha, ha!',1),
  circusTent:e('circus tent','红白马戏帐','red','toy','Big top tent! Show time!',1),
  unicycle:e('unicycle','杂技独轮车','blue','vehicle','One wheel bike! Pedal, pedal!',2),
  magicHatRabbit:e('magic rabbit','礼帽魔术兔','white','animal','Magic rabbit! Ta-da!',1),
  hotBalloon:e('hot air balloon','彩虹热气球','red','vehicle','Balloon! Float up to the clouds!',1),

  // 32 amusement
  ferrisWheel:e('ferris wheel','迷你摩天轮','pink','toy','Ferris wheel! Go round and round!',1),
  carouselHorse:e('merry horse','旋转木马','white','toy','Carousel horse! Up and down!',1),
  coasterCar:e('roller coaster','过山车座舱','red','vehicle','Roller coaster! Wheee!',1),
  popcornTub:e('popcorn','焦糖爆米花','red','food','Popcorn! Pop, pop, munch!',1),
  cottonCandy:e('cotton candy','彩虹棉花糖','pink','food','Cotton candy! Sweet like a cloud!',1),
  bumperCar:e('bumper car','游乐碰碰车','blue','vehicle','Bumper car! Bump and giggle!',1),

  // 33 airport
  airliner:e('big plane','彩虹大客机','white','vehicle','Big plane! Ready for takeoff!',1),
  luggageCart:e('bag truck','行李牵引车','yellow','vehicle','Luggage truck! Carry the bags!',2),
  controlTower:e('airport tower','机场塔台','blue','toy','Airport tower! Clear to fly!',2),
  boardingStair:e('stair truck','登机梯车','blue','vehicle','Stair truck! Climb on board!',2),
  suitcase:e('suitcase','贴纸行李箱','blue','toy','Blue suitcase! Let us travel!',1),
  pilotBear:e('pilot bear','机长小熊','brown','animal','Pilot bear! Fly the plane!',1),

  // 34 hospital
  ambulance:e('ambulance','急救救护车','white','vehicle','Ambulance! Wee-oo, help is here!',1),
  nurseRabbit:e('nurse bunny','护士小兔','white','animal','Nurse bunny! Feel all better!',1),
  medKit:e('doctor bag','红十字医药箱','white','toy','Doctor bag! Bandage and care!',1),
  stethoscope:e('stethoscope','彩色听诊器','blue','toy','Thump, thump! Hear your heart!',2),
  thermometer:e('thermometer','乖乖体温计','white','toy','Beep, beep! Check temperature!',2),
  capsuleToy:e('vitamin','微笑维生素','red','toy','Happy vitamin! Stay strong!',2),

  // 35 firehouse
  ladderTruck:e('ladder truck','云梯消防车','red','vehicle','Ladder truck! Reach up high!',1),
  fireBoat:e('fire boat','水上消防艇','red','vehicle','Fire boat! Spray the water!',1),
  fireHydrant:e('fire hydrant','红色消防栓','red','toy','Red hydrant! Water splash!',2),
  fireHelmet:e('fire hat','英雄消防盔','red','toy','Fire helmet! Brave hero!',1),
  extinguisher:e('fire bottle','迷你灭火器','red','toy','Whoosh! Put out the fire!',2),
  fireDog:e('spotted dog','消防斑点狗','white','animal','Spotted dog! Woof, woof!',1),

  // 36 harbor
  cargoShip:e('cargo ship','集装箱货轮','blue','vehicle','Cargo ship! Sail on the sea!',1),
  tugBoat:e('tugboat','大力拖船','red','vehicle','Tugboat! Pull, pull, toot!',1),
  lighthouse:e('lighthouse','红白灯塔','red','toy','Lighthouse! Shine in the dark!',1),
  harborCrane:e('port crane','港口龙门吊','blue','toy','Port crane! Lift the box!',2),
  lifeBuoy:e('life ring','橙白救生圈','red','toy','Life ring! Float on water!',1),
  sailBoat:e('sailboat','蓝帆小游艇','blue','vehicle','Sailboat! Catch the wind!',1),

  // 37 school
  schoolBus:e('school bus','黄色校车','yellow','vehicle','School bus! Wheels go round!',1),
  schoolBag:e('school bag','卡通小书包','red','toy','School bag! Time to learn!',1),
  globeToy:e('earth globe','旋转地球仪','blue','toy','Earth globe! Spin the world!',1),
  crayonBox:e('crayons','彩虹蜡笔盒','yellow','toy','Rainbow crayons! Draw and color!',1),
  deskLamp:e('lamp','护眼小台灯','green','toy','Little lamp! Turn on the light!',1),
  owlTeacher:e('owl','猫头鹰老师','brown','animal','Wise owl! Hoo, hoo!',1),

  // 38 festival
  lionDance:e('dancing lion','喜庆醒狮','red','character','Dancing lion! Happy New Year!',1),
  goldIngot:e('gold boat','金元宝','gold','toy','Shiny gold! Good luck!',1),
  tanghulu:e('candy stick','冰糖葫芦','red','food','Sweet candy stick! Crunchy berries!',1),
  dragonHead:e('red dragon','祥瑞小龙头','red','character','Red dragon! Dance and cheer!',1),
  fortuneCat:e('lucky cat','招财小猫','white','animal','Lucky cat! Wave hello!',1),
  drumToy:e('rattle drum','拨浪小鼓','red','music','Rattle drum! Shake, shake, tap!',1),

  // 39 egypt
  pyramid:e('pyramid','黄金金字塔','gold','toy','Gold pyramid! Big triangle!',1),
  sphinxCat:e('sand cat','狮身人面猫','yellow','animal','Desert cat! Guard the sand!',2),
  camelToy:e('camel','沙漠小骆驼','brown','animal','Camel! Walk in the desert!',1),
  pharaohMask:e('gold mask','法老金面具','gold','toy','Gold mask! Ancient king!',2),
  scarabGem:e('blue bug','蓝宝石甲虫','blue','animal','Blue beetle! Shiny gem!',2),
  oasisPalm:e('palm tree','绿洲椰子树','green','nature','Palm tree! Cool green shade!',1),

  // 40 sakura
  daruma:e('red doll','不倒达摩','red','toy','Red doll! Wobble and stand up!',2),
  shibaInu:e('shiba dog','微笑柴犬','orange','animal','Happy dog! Wag your tail!',1),
  dangoStick:e('sweet balls','三色团子串','pink','food','Pink, white, green! Yummy treat!',1),
  toriiGate:e('red gate','朱红小鸟居','red','toy','Red gate! Walk right through!',2),
  koinobori:e('fish flag','鲤鱼旗','red','toy','Fish flag! Swim in the wind!',1),
  sakuraMochi:e('pink mochi','樱花大福','pink','food','Pink mochi! Soft and sweet!',1),

  // 41 desert
  cowboyHat:e('cowboy hat','棕色牛仔帽','brown','toy','Cowboy hat! Yee-haw!',1),
  cactusPot:e('cactus','开花仙人掌','green','nature','Green cactus! Pink flower on top!',1),
  wagonCart:e('wagon','蓬布大马车','brown','vehicle','Wagon! Roll across the west!',2),
  westernHorse:e('horse','棕色骏马','brown','animal','Brown horse! Neigh, gallop!',1),
  sheriffStar:e('gold star','金色牛仔星','gold','toy','Gold star! Twinkle, twinkle!',1),
  guitarBoot:e('cowboy boot','彩绘牛仔靴','brown','toy','Cowboy boot! Stomp, stomp!',1),

  // 42 aquarium
  jellyfish:e('jellyfish','发光水母','purple','animal','Jellyfish! Float and glow!',1),
  mantaRay:e('blue ray','蓝背魔鬼鱼','blue','animal','Blue ray! Fly under water!',2),
  seahorse:e('seahorse','卷尾小海马','orange','animal','Seahorse! Curly little tail!',1),
  submarine:e('submarine','黄色潜水艇','yellow','vehicle','Yellow submarine! Dive down deep!',1),
  hermitCrab:e('crab','贝壳寄居蟹','red','animal','Little crab! Pinch, pinch!',1),
  clownFish:e('clownfish','橙白小丑鱼','orange','animal','Clownfish! Swim in the sea!',1),

  // 43 artstudio
  easelBoard:e('painting','木质小画架','brown','toy','Painting! Make pretty art!',1),
  paletteToy:e('paint palette','彩虹调色盘','white','toy','Colors! Red, yellow, blue!',1),
  paintTube:e('blue paint','颜料挤压管','blue','toy','Blue paint! Squeeze, squeeze!',1),
  origamiCrane:e('paper bird','千纸鹤摆件','pink','toy','Paper bird! Fold and fly!',1),
  clayJar:e('clay pot','彩陶小花瓶','orange','toy','Clay pot! Handmade art!',2),
  crayonRocket:e('red crayon','画笔小精灵','red','toy','Red crayon! Draw a star!',1),

  // 44 icecreamshop
  softServe:e('ice cream','双旋甜筒','pink','food','Ice cream cone! Lick, lick!',1),
  popsicle:e('popsicle','西瓜冰棒','red','food','Cold popsicle! So sweet!',1),
  sundaeCup:e('sundae','圣代冰淇淋杯','pink','food','Ice cream cup! Cherry on top!',1),
  shavedIce:e('shaved ice','蓝莓刨冰山','blue','food','Blue shaved ice! Cool and frosty!',2),
  bobaTea:e('milk tea','珍珠奶茶杯','brown','food','Bubble tea! Sip with a straw!',1),
  waffleCone:e('waffle','华夫冰淇淋','yellow','food','Warm waffle! Crispy and sweet!',1),

  // 45 petshop
  corgiPup:e('corgi dog','短腿小柯基','orange','animal','Corgi puppy! Short little legs!',1),
  calicoCat:e('cat','三花布偶猫','white','animal','Cute cat! Purr, purr!',1),
  hamsterWheel:e('hamster','滚轮小仓鼠','orange','animal','Little hamster! Run, run, run!',1),
  lopBunny:e('bunny','垂耳小兔','white','animal','Floppy bunny! Hop, hop!',1),
  parakeet:e('green bird','虎皮小鹦鹉','green','animal','Green parrot! Tweet, tweet!',1),
  catHouse:e('cat house','粉色猫爬架','pink','toy','Pink cat house! Climb and nap!',1),

  // 46 greenhouse
  succulentRose:e('green plant','莲花小多肉','green','nature','Little succulent! Plump green leaves!',2),
  sunflowerPot:e('sunflower','微笑向日葵','yellow','nature','Sunflower! Face the sun!',1),
  mushroomHouse:e('mushroom','红点蘑菇屋','red','nature','Red mushroom! White spots!',1),
  wateringCan:e('watering can','绿叶洒水壶','green','toy','Watering can! Pour, pour, grow!',1),
  bonsaiTree:e('little tree','迎客小松树','green','nature','Little tree! Green and calm!',1),
  tulipPot:e('pink tulip','郁金香花盆','pink','nature','Pink tulip! Spring is here!',1),

  // 47 library
  bookStack:e('books','彩色绘本叠','red','toy','Story books! Read together!',1),
  storyClock:e('clock','布谷鸟挂钟','brown','toy','Clock! Tick, tock, cuckoo!',1),
  retroRadio:e('radio','复古收音机','green','toy','Radio! Listen to music!',1),
  teddyReader:e('teddy bear','戴眼镜小熊','brown','animal','Teddy bear! Loves to read!',1),
  featherQuill:e('feather pen','羽毛墨水瓶','pink','toy','Feather pen! Write a story!',2),
  globeLamp:e('star lamp','星空小夜灯','blue','toy','Star lamp! Sweet dreams!',1),

  // 48 cloudland
  cloudPillow:e('white cloud','微笑白云朵','white','nature','White cloud! Soft and fluffy!',1),
  rainbowArch:e('rainbow','七色彩虹桥','red','nature','Rainbow! Pretty colors in the sky!',1),
  sunBuddy:e('sun','暖暖太阳公公','yellow','nature','Happy sun! Warm and bright!',1),
  crescentMoon:e('moon','弯弯月牙船','yellow','nature','Yellow moon! Good night!',1),
  raindropToy:e('raindrop','撑伞小雨滴','blue','nature','Raindrop! Drip, drop, splash!',1),
  windMill:e('pinwheel','七彩小风车','red','toy','Pinwheel! Blow and spin!',1),

  // 49 halloween
  pumpkinLantern:e('pumpkin','笑脸南瓜灯','orange','toy','Orange pumpkin! Happy smile!',1),
  cuteGhost:e('little ghost','软萌小幽灵','white','character','Cute ghost! Boo, peek-a-boo!',1),
  witchHat:e('magic hat','星星魔法帽','purple','toy','Purple hat! Magic party!',1),
  blackCat:e('black cat','戴帽小黑猫','black','animal','Black cat! Meow in the night!',1),
  candyBucket:e('candy bucket','彩虹糖果桶','orange','toy','Candy bucket! Trick or treat!',1),
  batBuddy:e('purple bat','紫翼小蝙蝠','purple','animal','Little bat! Flap at night!',1),

  // 50 christmas
  santaClaus:e('Santa','圣诞老爷爷','red','character','Santa! Ho, ho, ho!',1),
  christmasTree:e('Christmas tree','星星圣诞树','green','nature','Christmas tree! Shiny star!',1),
  reindeer:e('reindeer','红鼻小驯鹿','brown','animal','Red nose reindeer! Jingle bells!',1),
  giftBox:e('gift box','蝴蝶结礼盒','red','toy','Gift box! Open the surprise!',1),
  gingerbread:e('gingerbread','微笑姜饼人','brown','food','Gingerbread man! Run, run!',1),
  sleighCar:e('red sleigh','红色雪橇车','red','vehicle','Red sleigh! Slide on snow!',1),

  // 51 gemmine
  mineCart:e('mine cart','宝石小矿车','gray','vehicle','Mine cart! Full of gems!',2),
  amethyst:e('purple crystal','紫水晶簇','purple','nature','Purple crystal! Sparkle bright!',2),
  rubyHeart:e('red heart','红宝石爱心','red','toy','Red heart! Love you!',1),
  emeraldGem:e('green gem','绿宝石棱晶','green','nature','Green gem! Shiny jewel!',1),
  goldPickaxe:e('gold pickaxe','黄金小矿镐','gold','toy','Gold pickaxe! Tap, tap, dig!',2),
  minerMole:e('little mole','戴灯小鼹鼠','brown','animal','Little mole! Dig underground!',1),

  // 52 superhero
  f1Racer:e('red race car','红色方程式','red','vehicle','Red race car! Super fast!',1),
  driftCar:e('blue car','蓝色漂移车','blue','vehicle','Blue car! Drift and zoom!',1),
  monsterTruck:e('monster truck','大脚越野车','green','vehicle','Monster truck! Big wheels!',1),
  checkeredFlag:e('race flag','格子赛车旗','black','toy','Race flag! Wave at the finish!',1),
  racingHelmet:e('helmet','闪电赛车盔','red','toy','Racing helmet! Ready, set, go!',1),
  podiumCup:e('gold cup','冲刺金奖杯','gold','sport','Gold cup! Number one winner!',1),
};

export const EDU_VOICE_MANIFEST=voiceManifest;

// Resolve an offline HD voice clip URL when running in a native shell or multi-file
// build that bundles generated audio packs; returns null on standalone single-file HTML
// so sound.speak() smoothly falls back to window.speechSynthesis without failed fetches.
export function resolveEduAudioUrl(id,{
  inlinePack=globalThis.__EDU_VOICES__||null,
  voiceBase=globalThis.__EDU_VOICE_BASE__||null,
  manifest=voiceManifest,
  entry=EDU_CATALOG[id]||null,
}={}){
  if(!id)return null;
  if(inlinePack&&typeof inlinePack[id]==='string'&&inlinePack[id])return inlinePack[id];
  const clip=manifest?.clips?.[id];
  if(voiceBase&&clip){
    const preferM4a=/iPad|iPhone|Macintosh|Safari/i.test(globalThis.navigator?.userAgent||'');
    const file=(preferM4a?(clip.m4a||clip.file||clip.ogg):(clip.ogg||clip.file||clip.m4a))||'';
    if(file)return voiceBase.replace(/\/?$/,'/')+file.replace(/^\/+/,'');
  }
  if(entry?.audio)return entry.audio;
  return null;
}

export const eduMeta=id=>{
  const entry=EDU_CATALOG[id]||{en:id,zh:id,color:'blue',category:'toy',phrase:id+'!',level:1,audio:null};
  const audio=resolveEduAudioUrl(id,{entry});
  return audio===entry.audio?entry:{...entry,audio};
};
