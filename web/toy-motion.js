const wheels=new Set(['fire','racer','crane','bus','tipper','icecream','convertible','scooter','rover','sheriffCar',
  'truckGreen','truckYellow','excavator','bulldozer','mixerTruck','roller','coneCart','steamEngine','coachCar',
  'coalCar','bulletTrain','railCrane','farmTractor','pumpkinCoach','hoverCar','skateboard','unicycle','coasterCar','bumperCar',
  'luggageCart','boardingStair','ambulance','ladderTruck','schoolBus','wagonCart','sleighCar','mineCart','f1Racer','driftCar','monsterTruck',
  'clubhouseCar','zooCruiser','seaHorseCar','sanFranTram','mcqueenCar','materTruck','sallyCar','luigiTire','walleBot','axiomPod']);
const air=new Set(['plane','helicopter','dinoPtero','quadDrone','hotBalloon','airliner','origamiCrane','mantaRay','batBuddy','poohBalloon','magicCarpet','floatingLantern','eveBot','balloonHouse']);
const hard=new Set(['plane','helicopter','rocket','satellite','robot','lander','astronaut','fern','honey','coralBud','bells','moss','moon','sheriffGlass','sheriffRadio','webTrace',
  'binBlue','binGreen','binRed','binGray','dinoEgg','hardHat','signalTower','farmBarn','ramenBowl','fryPanEgg','teaPot',
  'redLantern','porcelainCup','bambooFan','igloo','crownPrince','magicWand','fairyTower','treasureChest','pirateShip',
  'goldAnchor','spyglassBarrel','retroBot','sphereAI','mechWalker','powerCore','miniPiano','acousticGuitar','jazzDrum',
  'goldTrumpet','miniViolin','xylophone','soccerBall','basketball','goldTrophy','shuttleSet','campLantern','compass',
  'ferrisWheel','carouselHorse','controlTower','suitcase','medKit','stethoscope','thermometer','fireBoat','fireHydrant',
  'fireHelmet','extinguisher','cargoShip','tugBoat','lighthouse','harborCrane','sailBoat','globeToy','crayonBox','deskLamp',
  'goldIngot','drumToy','pyramid','pharaohMask','scarabGem','daruma','toriiGate','sheriffStar','submarine','easelBoard',
  'paletteToy','clayJar','sundaeCup','catHouse','mushroomHouse','wateringCan','bonsaiTree','bookStack','storyClock',
  'retroRadio','featherQuill','globeLamp','windMill','pumpkinLantern','candyBucket','giftBox','amethyst','rubyHeart',
  'emeraldGem','goldPickaxe','checkeredFlag','racingHelmet','podiumCup',
  'elsaCrown','iceCastle','honeyPot','ukuleleToy','surfBoard','coconutDrink','rafikiStaff','prideRock','magicLamp','jasmineTiara',
  'arielShell','tridentGold','pearlClam','microBot','healthChip','goldenBrush','fryingPan','buzzLightyear','luxoBall','pistonCup',
  'routeSign','diverMask','booDoor','laughCanister','monsterHat','rubikCube','moCleaner','russellBadge','adventureBook','grapeSoda',
  'joyOrb','sadnessBlue','memoryShelf','controlDeck','cocoGuitar','ratatouilleDish','copperPot','tamagotchiToy','bambooTemple','starBracelet','bobaCupMei']);
export const motionType=id=>wheels.has(id)?'wheels':air.has(id)?'air':hard.has(id)?'solid':'soft';
export const surfaceSound=id=>motionType(id)==='soft'?'soft':'hard';
export function hangingAngle(toy,arm){
  const yaw=toy.model.rotation.y,dx=arm.x-toy.model.position.x,dz=arm.z-toy.model.position.z;
  const offset=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.2,toy.shape.hx);
  const profile=motionType(toy.kind);
  return Math.max(-1,Math.min(1,offset))*(profile==='air'?.82:profile==='wheels'?.40:.18);
}
export function squash(toy,amount){
  toy.model.scale.set(toy.size*(1+amount*.40),toy.size*(1-amount),toy.size*(1+amount*.48));
}
