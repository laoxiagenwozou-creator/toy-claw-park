import {CATALOG,toyModel} from './vehicles.js';
import {PUPS,pupModel} from './pups.js';
import {PLANTS} from './garden.js';
import {REEF} from './reef.js';
import {SPACE} from './space.js';
import {HEELERS} from './heelers.js';
import {PLUSH} from './plush.js';
import {PONIES} from './ponies.js';
import {PEPPA} from './peppa-family.js';
import {POLICE} from './forest-police.js';
import {KATURI} from './katuri.js';
import {SPIDEY} from './spider-friends.js';
import {ECO_DINO} from './toys-eco-dino.js';
import {FOOD_NATURE} from './toys-food-nature.js';
import {WILD_FANTASY} from './toys-wild-fantasy.js';
import {FUN_PLAY} from './toys-fun-play.js';
import {CITY_RESCUE} from './toys-city-rescue.js';
import {WORLD_CULTURE} from './toys-world-culture.js';
import {CRAFT_HOME} from './toys-craft-home.js';
import {DREAM_ADVENTURE} from './toys-dream-adventure.js';
import {DISNEY_A} from './toys-disney-a.js';
import {DISNEY_B} from './toys-disney-b.js';
import {PIXAR_A} from './toys-pixar-a.js';
import {PIXAR_B} from './toys-pixar-b.js';
import {externalModel,prepareModel} from './imported.js';
const grips={fire:[.05,.99,0],racer:[-.07,.43,0],plane:[-.024,.47,0],scooter:[.06,.25,0],crane:[-.12,.63,0],
 bus:[0,.79,0],tipper:[-.08,.64,0],icecream:[-.04,.74,0],helicopter:[.12,.51,0],convertible:[-.045,.47,0]};
const vehicles=Object.fromEntries(Object.entries(CATALOG).map(([id,spec])=>[id,{name:spec.name,make:()=>{
  const model=toyModel(id),[x,y,z]=grips[id];
  model.userData.grip={x:x*spec.scale,y:Math.min(y*spec.scale,model.userData.height*.92),z,rx:id==='scooter'?.245:.315,rz:id==='scooter'?.156:.235};
  return model;
}}]));
const pups=Object.fromEntries(Object.entries(PUPS).map(([id,spec])=>[id,{...spec,make:()=>id==='skye'?externalModel(id):pupModel(id)}]));
export const PRIZES={...vehicles,...PLANTS,...pups,...HEELERS,...REEF,...SPACE,...PLUSH,...PONIES,...PEPPA,...POLICE,...KATURI,...SPIDEY,
  ...ECO_DINO,...FOOD_NATURE,...WILD_FANTASY,...FUN_PLAY,...CITY_RESCUE,...WORLD_CULTURE,...CRAFT_HOME,...DREAM_ADVENTURE,
  ...DISNEY_A,...DISNEY_B,...PIXAR_A,...PIXAR_B,
  bluey:{name:'布鲁伊',make:()=>externalModel('bluey')},bingo:{name:'宾果',make:()=>externalModel('bingo')}};
export const POOLS={
  snow:Object.keys(PLUSH),
  town:['fire','racer','plane','scooter','crane','bus','tipper','icecream','helicopter','convertible'],
  lookout:['chase','marshall','skye','rubble','rocky','zuma'],yard:['bluey','bingo','chilli','bandit','muffin','socks'],
  garden:Object.keys(PLANTS),reef:Object.keys(REEF),space:Object.keys(SPACE),
  pony:Object.keys(PONIES),peppa:Object.keys(PEPPA),sheriff:Object.keys(POLICE),chicks:Object.keys(KATURI),spidey:Object.keys(SPIDEY),
  recycle:['binBlue','binGreen','binRed','binGray','truckGreen','truckYellow'],
  dino:['dinoTrex','dinoTricera','dinoBrachio','dinoStego','dinoPtero','dinoEgg'],
  construct:['excavator','bulldozer','mixerTruck','roller','hardHat','coneCart'],
  train:['steamEngine','coachCar','coalCar','bulletTrain','railCrane','signalTower'],
  farm:['farmCow','farmSheep','farmPig','farmRooster','farmTractor','farmBarn'],
  bakery:['shortcake','donutPink','croissant','macaronTower','bearCookie','matchaCupcake'],
  fruit:['strawberry','watermelon','pineapple','redApple','bananaBoat','grapeCluster'],
  kitchen:['shrimpSushi','ramenBowl','burger','pizzaSlice','fryPanEgg','teaPot'],
  bamboo:['giantPanda','redPanda','bambooShoot','redLantern','porcelainCup','bambooFan'],
  insect:['ladybug','butterfly','honeyBee','beetle','mantis','snail'],
  safari:['giraffe','lionCub','babyElephant','zebra','hippo','croc'],
  polar:['polarBear','orcaWhale','babySeal','blueWhale','snowFox','igloo'],
  castle:['unicorn','babyDragon','crownPrince','magicWand','pumpkinCoach','fairyTower'],
  pirate:['treasureChest','pirateShip','parrot','octopusCap','goldAnchor','spyglassBarrel'],
  robot:['retroBot','sphereAI','mechWalker','quadDrone','hoverCar','powerCore'],
  music:['miniPiano','acousticGuitar','jazzDrum','goldTrumpet','miniViolin','xylophone'],
  sports:['soccerBall','basketball','goldTrophy','shuttleSet','skateboard','boxingGlove'],
  camp:['campTent','campfire','campLantern','backpack','marshmallow','compass'],
  circus:['circusBear','clownHat','circusTent','unicycle','magicHatRabbit','hotBalloon'],
  amusement:['ferrisWheel','carouselHorse','coasterCar','popcornTub','cottonCandy','bumperCar'],
  airport:['airliner','luggageCart','controlTower','boardingStair','suitcase','pilotBear'],
  hospital:['ambulance','nurseRabbit','medKit','stethoscope','thermometer','capsuleToy'],
  firehouse:['ladderTruck','fireBoat','fireHydrant','fireHelmet','extinguisher','fireDog'],
  harbor:['cargoShip','tugBoat','lighthouse','harborCrane','lifeBuoy','sailBoat'],
  school:['schoolBus','schoolBag','globeToy','crayonBox','deskLamp','owlTeacher'],
  festival:['lionDance','goldIngot','tanghulu','dragonHead','fortuneCat','drumToy'],
  egypt:['pyramid','sphinxCat','camelToy','pharaohMask','scarabGem','oasisPalm'],
  sakura:['daruma','shibaInu','dangoStick','toriiGate','koinobori','sakuraMochi'],
  desert:['cowboyHat','cactusPot','wagonCart','westernHorse','sheriffStar','guitarBoot'],
  aquarium:['jellyfish','mantaRay','seahorse','submarine','hermitCrab','clownFish'],
  artstudio:['easelBoard','paletteToy','paintTube','origamiCrane','clayJar','crayonRocket'],
  icecreamshop:['softServe','popsicle','sundaeCup','shavedIce','bobaTea','waffleCone'],
  petshop:['corgiPup','calicoCat','hamsterWheel','lopBunny','parakeet','catHouse'],
  greenhouse:['succulentRose','sunflowerPot','mushroomHouse','wateringCan','bonsaiTree','tulipPot'],
  library:['bookStack','storyClock','retroRadio','teddyReader','featherQuill','globeLamp'],
  cloudland:['cloudPillow','rainbowArch','sunBuddy','crescentMoon','raindropToy','windMill'],
  halloween:['pumpkinLantern','cuteGhost','witchHat','blackCat','candyBucket','batBuddy'],
  christmas:['santaClaus','christmasTree','reindeer','giftBox','gingerbread','sleighCar'],
  gemmine:['mineCart','amethyst','rubyHeart','emeraldGem','goldPickaxe','minerMole'],
  superhero:['f1Racer','driftCar','monsterTruck','checkeredFlag','racingHelmet','podiumCup'],
  mickeyClub:['mickeyToy','minnieToy','donaldDuck','goofyDog','plutoPup','clubhouseCar'],
  frozenPalace:['olafSnowman','elsaCrown','annaCape','svenReindeer','iceCastle','snowFlurry'],
  zootopiaCity:['judyBunny','nickFox','flashSloth','clawhauser','pawpsicle','zooCruiser'],
  poohForest:['winnieBear','pigletPink','tiggerBounce','eeyoreDonkey','honeyPot','poohBalloon'],
  stitchBeach:['stitchBlue','angelPink','scrumpDoll','ukuleleToy','surfBoard','coconutDrink'],
  lionPride:['simbaCub','nalaCub','timonMeerkat','pumbaaBoar','rafikiStaff','prideRock'],
  aladdinLamp:['magicLamp','genieBlue','magicCarpet','abuMonkey','jasmineTiara','rajahTiger'],
  mermaidLagoon:['arielShell','flounderFish','sebastianCrab','tridentGold','pearlClam','seaHorseCar'],
  bigheroLab:['baymaxWhite','baymaxArmor','microBot','mochiCat','healthChip','sanFranTram'],
  tangledLantern:['floatingLantern','pascalChameleon','maximusHorse','goldenBrush','sunFlower','fryingPan'],
  toyStoryRoom:['buzzLightyear','woodyHat','alienGreen','rexDino','hammPiggy','luxoBall'],
  carsRadiator:['mcqueenCar','materTruck','sallyCar','luigiTire','pistonCup','routeSign'],
  nemoReef:['nemoFish','doryFish','crushTurtle','hankOctopus','diverMask','anemoneHome'],
  monstersInc:['sulleyBlue','mikeGreen','booDoor','laughCanister','monsterHat','littleMikey'],
  wallePlanet:['walleBot','eveBot','bootPlant','rubikCube','moCleaner','axiomPod'],
  upBalloons:['balloonHouse','dugDog','kevinBird','russellBadge','adventureBook','grapeSoda'],
  insideOutHQ:['joyOrb','sadnessBlue','angerRed','bingBong','memoryShelf','controlDeck'],
  cocoFiesta:['cocoGuitar','danteDog','pepitaCat','marigoldPetal','papelBanner','sombreroHat'],
  ratatouilleCafe:['remyChef','chefToque','ratatouilleDish','cheeseWedge','baguetteBasket','copperPot'],
  redPandaMei:['meiRedPanda','tamagotchiToy','pandaBeanie','bambooTemple','starBracelet','bobaCupMei'],
};
export const preparePrizes=ids=>Promise.all(ids.map(prepareModel));
