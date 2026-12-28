// Accounts, rewards and unlocks. The same rules run on the server (signed-in players) and in the page (offline).
import {ANIMALS,ANIMAL_IDS} from './data.js';
export const SHOP={
  hat:{ranger:['Ranger hat',250],headband:['Fighter band',150],beanie:['Bobble hat',200],flowers:['Flower crown',300],pilot:['Pilot cap',450],viking:['Horned helm',600],wizard:['Star hat',800],crown:['Valley crown',1500]},
  glasses:{shades:['Shades',200],patch:['Eyepatch',150],aviator:['Aviators',350],star:['Star specs',500]},
  armour:{scarf:['Racing scarf',250],vest:['Scout vest',400],cape:['Hero cape',800],chestplate:['Steel plate',1000]},
  variant:{frost:['Frost coat',500],midnight:['Midnight coat',500],sunset:['Sunset coat',700],mint:['Mint coat',700]},
  wskin:{coral:['Coral',300],lagoon:['Lagoon',300],ember:['Ember',500],frost:['Glacier',500],royal:['Royal',900]},
  pose:{flex:['Strongman',200],spin:['Whirlwind',350],bow:['Encore',250]},
  emote:{dance:['Dance',150],laugh:['Laugh',150],taunt:['Come on!',200],cry:['Boo hoo',150],jump:['Jump for joy',200]},
};
export const FREE={hat:[],glasses:[],armour:[],variant:['natural'],wskin:['classic'],pose:['roar'],emote:['wave']};
export const KINDS={hat:'Hats',glasses:'Glasses',armour:'Armour',variant:'Coats',wskin:'Weapon skins',pose:'Victory poses',emote:'Emotes'};
const DAILY=[['kills',4,'Knock out {n} rivals',60],['play',3,'Play {n} matches',50],['items',15,'Collect {n} items',50],['dmg',600,'Deal {n} damage',60],['time',420,'Survive {n} seconds in total',50],['top5',1,'Finish in the top 5',60]];
const WEEKLY=[['kills',30,'Knock out {n} rivals',260],['wins',3,'Win {n} matches',300],['play',18,'Play {n} matches',240],['dmg',6000,'Deal {n} damage',280],['items',120,'Collect {n} items',240],['animals',5,'Play as {n} different animals',260]];
export const BADGES={first:['First blood','Knock out a rival',p=>p.st.kills>=1],win1:['Top of the food chain','Win a match',p=>p.st.wins>=1],win10:['Valley legend','Win 10 matches',p=>p.st.wins>=10],k50:['Hunter','50 knockouts',p=>p.st.kills>=50],k250:['Apex','250 knockouts',p=>p.st.kills>=250],multi:['Rampage','6 knockouts in one match',p=>p.st.best>=6],surv:['Survivor','Last 4 minutes in one match',p=>p.st.long>=240],medic:['Good friend','Revive 5 teammates',p=>p.st.revives>=5],tour:['Tourist','Play all five maps',p=>Object.keys(p.st.maps).length>=5],zoo:['Zookeeper','Unlock all 12 animals',p=>p.animals.length>=12],coll:['Dressed up','Own 10 wardrobe items',p=>Object.values(p.own).flat().length>=14],lvl10:['Double digits','Reach level 10',p=>levelOf(p.xp).lvl>=10]};
export const LOGIN=[50,75,100,125,150,200,400];
export const SEASON=Array.from({length:20},(_,i)=>({need:(i+1)*220,...(i===4?{item:['hat','flowers']}:i===9?{item:['wskin','lagoon']}:i===14?{item:['armour','cape']}:i===19?{item:['variant','sunset']}:{coins:60+i*10})}));
export const day=(t=Date.now())=>Math.floor(t/864e5),week=(t=Date.now())=>Math.floor((day(t)+3)/7),season=(t=Date.now())=>{const d=new Date(t);return d.getUTCFullYear()*4+Math.floor(d.getUTCMonth()/3)};
export const levelOf=xp=>{let l=1,n=100;while(xp>=n&&l<99){xp-=n;l++;n=100+(l-1)*45}return{lvl:l,xp,need:n}};
export const newProfile=(name='Guest')=>({v:1,name,xp:0,coins:200,animals:ANIMAL_IDS.slice(0,5),own:JSON.parse(JSON.stringify(FREE)),sel:'lion',fit:{},wskin:'classic',pose:'roar',emotes:['wave'],st:{play:0,wins:0,kills:0,deaths:0,dmg:0,items:0,time:0,long:0,best:0,revives:0,top5:0,maps:{}},badges:[],login:{d:0,n:0},season:{id:season(),xp:0,got:[]},daily:null,weekly:null});
const pick=(L,seed,n)=>{const a=[...L],o=[];let s=seed*9301+49297;for(let i=0;i<n;i++){s=(s*9301+49297)%233280;o.push(...a.splice(Math.floor(s/233280*a.length),1))}return o.map(m=>({k:m[0],n:m[1],t:m[2].replace('{n}',m[1]),r:m[3],p:0,c:0}))};
export function refresh(p,t=Date.now()){const d=day(t),w=week(t);if(p.daily?.id!==d)p.daily={id:d,m:pick(DAILY,d,3)};if(p.weekly?.id!==w)p.weekly={id:w,m:pick(WEEKLY,w,3),an:[]};if(p.season.id!==season(t))p.season={id:season(t),xp:0,got:[]};return p}
export function rewards(r){if(r.mode==='practice')return{xp:0,coins:0,lines:[]};const L=[['Survival',Math.min(120,Math.round(r.time/3))],['Knockouts',Math.min(20,r.kills)*18],['Damage',Math.min(100,Math.round(r.dmg/12))],['Items collected',Math.min(40,r.items*2)],['Revives',Math.min(5,r.revives)*15]],q=1-(r.place-1)/Math.max(1,r.teams-1);L.push([r.place===1?'Victory':'Placement',r.place===1?160:Math.round(q*70)]);const xp=L.reduce((a,b)=>a+b[1],0);return{xp,coins:Math.round(xp*.42)+(r.place===1?40:0),lines:L.filter(l=>l[1])}}
export function applyMatch(p,r,online){refresh(p);const w=rewards(r),lv=levelOf(p.xp).lvl;if(r.mode==='practice')return{...w,up:0,badges:[]};const s=p.st;p.xp+=w.xp;p.season.xp+=w.xp;s.play++;s.kills+=r.kills;s.dmg+=r.dmg;s.items+=r.items;s.time+=r.time;s.revives+=r.revives;s.long=Math.max(s.long,r.time);s.best=Math.max(s.best,r.kills);s.maps[r.map]=1;if(r.place===1)s.wins++;else s.deaths++;const t5=r.place<=(r.teams>10?5:2);if(t5)s.top5++;
  if(online){const o=p.on??={play:0,wins:0,kills:0,long:0};o.play++;o.kills+=r.kills;o.wins+=r.place===1?1:0;o.long=Math.max(o.long,r.time)}
  if(!p.weekly.an.includes(r.animal))p.weekly.an.push(r.animal);const g={kills:r.kills,play:1,items:r.items,dmg:r.dmg,time:r.time,top5:t5?1:0,wins:r.place===1?1:0};for(const m of[...p.daily.m,...p.weekly.m])m.p=Math.min(m.n,m.k==='animals'?p.weekly.an.length:m.p+(g[m.k]||0));
  const nl=levelOf(p.xp).lvl,up=nl-lv;w.levelCoins=up*50;p.coins+=w.coins+w.levelCoins;return{...w,up,lvl:nl,badges:badges(p)}}
export function badges(p){const n=[];for(const k in BADGES)if(!p.badges.includes(k)&&BADGES[k][2](p)){p.badges.push(k);p.coins+=100;n.push(k)}return n}
const owns=(p,k,id)=>!id||p.own[k]?.includes(id);
// every change to a profile goes through here; returns an error text or null
export function act(p,a,t=Date.now()){refresh(p,t);const e=(()=>{switch(a?.a){
  case'buy':{const s=SHOP[a.k]?.[a.id];if(!s||!Object.hasOwn(SHOP[a.k],a.id))return'Not for sale';if(owns(p,a.k,a.id))return'Already yours';if(p.coins<s[1])return'Not enough coins';p.coins-=s[1];p.own[a.k].push(a.id);return}
  case'animal':{const n=Object.hasOwn(ANIMALS,a.id)&&ANIMALS[a.id];if(!n)return'Unknown animal';if(p.animals.includes(a.id))return'Already unlocked';if(levelOf(p.xp).lvl<n.lvl&&p.coins<n.cost)return`Reach level ${n.lvl} or save ${n.cost} coins`;if(levelOf(p.xp).lvl<n.lvl)p.coins-=n.cost;p.animals.push(a.id);return}
  case'select':if(!p.animals.includes(a.id))return'Locked';p.sel=a.id;return;
  case'wear':{if(!p.animals.includes(a.an)||!['hat','glasses','armour','variant'].includes(a.k)||!owns(p,a.k,a.id))return'Not owned';(p.fit[a.an]??={})[a.k]=a.id||undefined;return}
  case'wskin':case'pose':if(!owns(p,a.a,a.id))return'Not owned';p[a.a]=a.id;return;
  case'claim':{const m=(a.w?p.weekly:p.daily).m[a.i|0];if(!m||m.c||m.p<m.n)return'Not finished yet';m.c=1;p.coins+=m.r;p.xp+=m.r;p.season.xp+=m.r;return}
  case'login':{const d=day(t);if(p.login.d===d)return'Come back tomorrow';p.login.n=p.login.d===d-1?p.login.n%7+1:1;p.login.d=d;p.coins+=LOGIN[p.login.n-1];return}
  case'season':{const s=SEASON[a.i|0];if(!s||p.season.got.includes(a.i|0)||p.season.xp<s.need)return'Not reached yet';p.season.got.push(a.i|0);if(s.item&&!owns(p,...s.item))p.own[s.item[0]].push(s.item[1]);else p.coins+=s.coins||300;return}
  case'name':{const n=cleanName(a.id);if(!n)return'Use 3 to 14 letters or numbers';p.name=n;return}
  default:return'Unknown action'}})();if(!e)badges(p);return e||null}
export const cleanName=n=>{n=String(n??'').normalize('NFKC').replace(/[^\p{L}\p{N} _-]/gu,'').replace(/\s+/g,' ').trim().slice(0,14);return n.length>=3?n:null};
export const outfitOf=p=>({...p.fit[p.sel],wskin:p.wskin,pose:p.pose});
