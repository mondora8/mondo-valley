// Everything that defines balance and content. Used by the browser and the server.
export const TICK=30,DT=1/TICK,HALF=72;
export const ANIMALS={
  lion:{n:'Sunder',s:'Lion',hp:152,sp:6.2,melee:1.2,ranged:1,ab:'Pride Roar',abd:'A shockwave throws nearby rivals back, hurts and slows them.',cd:13,cost:0,vo:[95,'roar'],role:'Bruiser'},
  gorilla:{n:'Boulder',s:'Gorilla',hp:144,sp:5.7,melee:1.18,ranged:.95,ab:'Ground Smash',abd:'Leap and slam: heavy damage all round, a stun, and a shield for you.',cd:14,cost:0,vo:[80,'grunt'],role:'Defender'},
  fox:{n:'Ember',s:'Fox',hp:112,sp:6.8,melee:1.1,ranged:1.12,ab:'Vanish',abd:'Turn invisible for 5 seconds. Your first strike ends it and hits 40% harder.',cd:15,cost:0,vo:[420,'yip'],role:'Trickster'},
  elephant:{n:'Tusker',s:'Elephant',hp:180,sp:5.4,melee:1.15,ranged:.95,ab:'Stampede',abd:'Charge straight ahead, flattening everyone in the way. Takes half damage while charging.',cd:14,cost:0,vo:[210,'trumpet'],role:'Tank'},
  cheetah:{n:'Dart',s:'Cheetah',hp:104,sp:7.3,melee:1,ranged:1.05,ab:'Overdrive',abd:'Run 65% faster and reload twice as fast for 4 seconds.',cd:13,cost:0,vo:[330,'chirp'],role:'Runner'},
  croc:{n:'Snapjaw',s:'Crocodile',hp:138,sp:5.8,melee:1.18,ranged:.95,ab:'Sink',abd:'Slip out of sight and heal. Never slowed by water, and quick in it. The next bite adds 30 damage.',cd:15,cost:600,lvl:3,vo:[70,'hiss'],role:'Ambusher'},
  rhino:{n:'Ram',s:'Rhino',hp:165,sp:5.6,melee:1.18,ranged:.95,ab:'Horn Rush',abd:'A long, very fast rush that launches the first rivals it meets.',cd:13,cost:900,lvl:5,vo:[75,'snort'],role:'Tank'},
  hyena:{n:'Cackle',s:'Hyena',hp:128,sp:6.5,melee:1.18,ranged:1,ab:'Feeding Frenzy',abd:'For 5 seconds hit 25% harder and heal for half the damage you deal.',cd:15,cost:1200,lvl:7,vo:[380,'laugh'],role:'Bruiser'},
  zebra:{n:'Razzle',s:'Zebra',hp:112,sp:7,melee:1.05,ranged:1.02,ab:'Dazzle',abd:'Stripes blur: 3 out of 4 attacks miss you for 3.5 seconds, and you run faster.',cd:14,cost:1500,lvl:9,vo:[480,'bray'],role:'Runner'},
  leopard:{n:'Shade',s:'Leopard',hp:118,sp:6.8,melee:1.15,ranged:1,ab:'Pounce',abd:'Leap over anything to where you aim, slash on landing, then fade from view.',cd:11,cost:1900,lvl:11,vo:[150,'growl'],role:'Ambusher'},
  hippo:{n:'Gulp',s:'Hippo',hp:164,sp:5.4,melee:1.14,ranged:.92,ab:'Jaw Crush',abd:'A huge bite in front of you: big damage, a stun, and health back for each rival bitten.',cd:12,cost:2400,lvl:13,vo:[62,'grunt'],role:'Tank'},
  eagle:{n:'Talon',s:'Eagle',hp:100,sp:6.7,melee:.95,ranged:1.12,ab:'Skyward',abd:'Fly for 5 seconds over walls, water and lava, out of melee reach, and see rivals on the map.',cd:16,cost:3000,lvl:15,vo:[900,'screech'],role:'Scout'},
};
export const ANIMAL_IDS=Object.keys(ANIMALS);
export const WEAPONS={
  fists:{n:'Claws',melee:1,dmg:13,cd:.42,range:2.1,arc:1.9,kb:3},
  club:{n:'Wooden Club',melee:1,dmg:25,cd:.56,range:2.7,arc:2.1,kb:6,d:'Quick to swing and wide. A good first find.'},
  hammer:{n:'Heavy Hammer',melee:1,dmg:46,cd:1.05,range:3.1,arc:1.8,kb:12,d:'Slow, crushing, and sends rivals flying.'},
  spear:{n:'Spear',melee:1,dmg:29,cd:.66,range:4.2,arc:.6,kb:5,d:'The longest melee reach, in a narrow line.'},
  blades:{n:'Double Blades',melee:1,dmg:16,cd:.27,range:2.5,arc:2.2,kb:2,d:'Very fast cuts for staying close.'},
  bow:{n:'Bow',dmg:35,cd:.82,mag:6,reload:1.5,speed:31,range:18,spread:.02,kb:4,r:.32,d:'Accurate and long-ranged. Power shot pierces.'},
  slingshot:{n:'Slingshot',dmg:18,cd:.4,mag:10,reload:1.3,speed:25,range:13.5,spread:.05,kb:3,r:.32,d:'Steady pebbles. Power shot fires three.'},
  shotgun:{n:'Shotgun',dmg:9,pel:7,cd:.92,mag:4,reload:1.9,speed:32,range:8.5,spread:.46,kb:3,r:.28,d:'Brutal up close, weak at a distance.'},
  blaster:{n:'Blaster',dmg:10.5,cd:.15,mag:24,reload:1.7,speed:34,range:14,spread:.09,kb:1,r:.28,d:'A stream of bolts. Watch the magazine.'},
  bomb:{n:'Throwing Bombs',dmg:54,cd:1.0,mag:3,reload:1.7,lob:11,time:.75,radius:3.6,kb:11,d:'Lobs over cover and hits everyone nearby.'},
};
export const WEAPON_IDS=['club','hammer','spear','blades','bow','slingshot','shotgun','blaster','bomb'];
export const TIERS=[{n:'Common',m:1},{n:'Rare',m:1.14},{n:'Epic',m:1.3}];
export const PICKUPS={small:{n:'Small potion',heal:35},large:{n:'Large potion',heal:80},speed:{n:'Speed boost'},shield:{n:'Shield'},ammo:{n:'Ammo'},energy:{n:'Ability energy'},damage:{n:'Damage boost'}};
export const MODES={solo:{n:'Solo',team:1,max:20,d:'20 animals, everyone for themselves.'},duo:{n:'Duo',team:2,max:20,d:'10 teams of two. Revive your partner.'},squad:{n:'Squad',team:4,max:20,d:'5 teams of four. Fight and win together.'},practice:{n:'Practice',team:1,max:9,d:'Every weapon to try, no closing zone, targets that respawn.'}};
// zone phases: [wait, shrink, radius, damage per second]
const Z=[[32,22,48,3],[22,18,31,5],[18,16,18,8],[13,13,9,12],[9,10,3.5,17],[6,8,0,24]];
export const ZONES={quick:Z.map(p=>[p[0]*.62,p[1]*.7,p[2],p[3]*1.15]),standard:Z,long:Z.map(p=>[p[0]*1.6,p[1]*1.4,p[2],p[3]])};
export const ZONE_START=96;
export const B={ATTACK:1,POWER:2,ABILITY:4,DASH:8,W1:16,W2:32,PICK:64,HEAL:128};
// flags sent with each animal
export const F={DOWN:1,STUN:2,GHOST:4,ACTIVE:8,FAST:16,STRONG:32,DASH:64,CHARGE:128,FLY:256,SUB:512,RELOAD:1024,WATER:2048,HEAL:4096,BUSH:8192,BURN:16384,DEAD:32768};
export const CALLS=['Attack!','Help me!','Need healing','Loot here','Regroup','Nice one!'];
export const EMOTES=['wave','dance','laugh','taunt','cry','jump'];
export const MAPS={jungle:{n:'African Jungle',d:'Rivers, rope bridges, ruins and grass deep enough to vanish in.'},savannah:{n:'Savannah Plains',d:'Long sight lines between acacias, kopjes and waterholes.'},island:{n:'Lost Island',d:'Beaches, coastal caves and a wreck full of loot.'},volcano:{n:'Volcano Valley',d:'Lava burns, bridges collapse and the mountain throws rocks.'},frozen:{n:'Frozen Wilderness',d:'Slippery lakes, ice caves and sudden snowstorms.'}};
export const MAP_IDS=Object.keys(MAPS);
export const BOT_NAMES=['Pebble','Mango','Thistle','Biscuit','Rumble','Clover','Pickle','Ziggy','Truffle','Bongo','Waffles','Nettle','Sprout','Turbo','Marble','Cinder','Noodle','Gravel','Juniper','Moss','Cactus','Dumpling','Rocket','Fig'];
