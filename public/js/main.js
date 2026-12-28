// Boot, main loop, the 3D menu stage, and moving between menu, match and results.
import * as T from 'three';
import {Engine,autoQuality,isTouch} from './engine.js';import {loadAnimals,Animal,animalInfo} from './animals.js';import {World,U} from './world.js';import {FX} from './fx.js';
import {weaponMesh,gearMesh,pickupMesh} from './gear.js';import {buildMap} from '../shared/maps.js';import {ANIMAL_IDS,WEAPON_IDS,MODES,MAP_IDS,EMOTES} from '../shared/data.js';
import * as meta from '../shared/meta.js';import * as au from './audio.js';import {Input,KEYS} from './input.js';import {Game,LocalHost,tick} from './game.js';import {Net,NetHost} from './net.js';import {makeUI} from './ui.js';
const $=s=>document.querySelector(s),store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
export const DEF={music:.5,sfx:.8,quality:'auto',autoAim:true,sens:1,fixedStick:false,lefty:false,btn:1,opacity:.9,shake:true,vibrate:true,zoom:1,fps:false,lay:{},keys:{...KEYS}};
const app=window.mv={state:'boot',busy:false,room:null,queue:null,id:null,login:null,last:{mode:'solo',map:'any',skill:'normal',zone:'standard',online:false}};
{const s=store.get('mv-set')||{};app.set={...DEF,...s,lay:{...s.lay},keys:{...KEYS,...s.keys}};app.last={...app.last,...store.get('mv-last')}}
app.saveSet=()=>{store.set('mv-set',app.set);au.volume(app.set.music,app.set.sfx);applyLayout()};app.saveLast=()=>store.set('mv-last',app.last);
const local=()=>{const p=store.get('mv-profile');return meta.refresh(p?.v===1&&p.animals&&p.st&&p.own?p:meta.newProfile('Guest'))};
app.localProf=local();app.prof=app.localProf;const saveLocal=()=>store.set('mv-profile',app.localProf);
app.online=()=>app.net.state==='online';
// every profile change: the server decides when signed in, the same rules run here otherwise
app.act=async a=>{if(app.online()){const r=await app.net.ask({t:'act',a});if(r.p)app.prof=r.p;return r.err||null}const e=meta.act(app.prof,a);saveLocal();return e};
function applyLayout(){const L=app.set.lay;for(const e of document.querySelectorAll('#hud .mv')){const d=L[e.id];e.style.setProperty('--dx',d?d[0]+'px':'0px');e.style.setProperty('--dy',d?d[1]+'px':'0px')}}
app.applyLayout=applyLayout;
app.quality=()=>app.set.quality==='auto'?autoQuality():app.set.quality;
const load=(p,t)=>{$('#load').classList.remove('off');$('#load .bar u').style.transform=`scaleX(${p})`;if(t)$('#lt').textContent=t};
const loaded=()=>$('#load').classList.add('off');

// ---- small pictures drawn from the real models
const icons=new Map,V=(...a)=>new T.Vector3(...a);let icS,icC,icV;
function icon(key,hq){if(!hq&&/^(face|gun)\/\w+$/.test(key))return`assets/${key.replace('/','_')}.webp`;if(!hq&&icons.has(key))return icons.get(key);const eng=app.eng,r=eng.r;if(!icS){icS=new T.Scene;const h=new T.HemisphereLight(0xffffff,0x8a7860,2),d=new T.DirectionalLight(0xfff0d8,3);d.position.set(3,5,6);icS.add(h,d);icC=new T.PerspectiveCamera(24,1.1,.05,60);icV=document.createElement('canvas')}
  icS.environment=eng.env;icS.environmentIntensity=.5;const[k,id,x]=key.split('/'),w=(hq?2:1)*198,h=(hq?2:1)*(k==='gun'?132:180);let o,kill,bg=null;const box=(m,dx=.35,dy=.25,pad=1.12)=>{const b=new T.Box3().setFromObject(m),c=b.getCenter(V()),s=b.getBoundingSphere(new T.Sphere).radius*pad;icC.aspect=w/h;icC.position.copy(c).add(V(dx,dy,1).normalize().multiplyScalar(s/Math.sin(12*Math.PI/180)/Math.min(1,icC.aspect)));icC.lookAt(c)};
  if(k==='act'){const a=new Animal(id,{lod:1,shells:0});a.t=2;a.ph=0;a.act(x,2);for(let i=0;i<(x==='pose:bow'?26:20);i++)a.update(.04,{});o=a.group;kill=()=>a.dispose();icS.add(o);o.updateMatrixWorld(true);icC.aspect=w/h;icC.position.set(1.5,1.6,6.6);icC.lookAt(0,1.12,0);bg='#2f7673'}
  else if(k==='face'||k==='coat'){const a=new Animal(id,{lod:hq?0:1,shells:hq?10:0,variant:x||'natural'});a.t=2;a.ph=0;for(let i=0;i<4;i++)a.update(.03,{});o=a.group;kill=()=>a.dispose();icS.add(o);o.updateMatrixWorld(true);icC.aspect=w/h;const p=a.b.head.getWorldPosition(V()),q=animalInfo(id).hw*8;p.y+=animalInfo(id).hw*.78;icC.position.set(p.x+q*.42,p.y+q*.16,p.z+q);icC.lookAt(p.x,p.y,p.z+.05);bg={face:'#3b8a80',coat:'#2f7673'}[k]}
  else{o=k==='gun'?weaponMesh(id,x||'classic'):k==='pick'?pickupMesh(id):gearMesh(k,id);if(!o){icons.set(key,'');return''}icS.add(o);if(k==='gun'){const lg=!/bow|sling|bomb/.test(id);o.rotation.order='ZYX';o.rotation.set(0,lg?1.35:.5,lg&&!/gun|blast/.test(id)?.55:0);o.updateMatrixWorld(true);box(o,.05,.12,.86)}else{o.updateMatrixWorld(true);box(o,.45,.35,.92)}kill=()=>o.removeFromParent()}
  icC.updateProjectionMatrix();const pr=r.getPixelRatio(),cv=r.domElement,cut=U.uCut.value,sh=r.shadowMap.enabled;U.uCut.value=0;r.setRenderTarget(null);r.setClearColor(0,0);r.setViewport(0,0,w/pr,h/pr);r.setScissor(0,0,w/pr,h/pr);r.setScissorTest(true);r.clear();r.render(icS,icC);r.setScissorTest(false);r.setViewport(0,0,eng.w,eng.h);U.uCut.value=cut;
  icV.width=w;icV.height=h;const g=icV.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}g.drawImage(cv,0,cv.height-h,w,h,0,0,w,h);const url=icV.toDataURL('image/webp',.9);kill();icons.set(key,url);return url}
app.icon=icon;
// pictures for panels are made a few per frame so opening one never stalls
const jobs=[];app.lazy=root=>{for(const i of root.querySelectorAll('img[data-i]')){const k=i.dataset.i;if(icons.has(k)){i.src=icons.get(k);delete i.dataset.i}else jobs.push(i)}};
const runJobs=()=>{const t=performance.now();while(jobs.length&&performance.now()-t<9){const i=jobs.shift();if(i.isConnected&&i.dataset.i){i.src=icon(i.dataset.i);delete i.dataset.i}}};

// ---- the menu stage: your animal standing in the last map you played
const SPOT={jungle:[-3,31,.35],savannah:[8,26,.2],island:[-4,24,-.4],volcano:[-24,22,.3],frozen:[8,26,.2]};
const stage=app.stage={yaw:.25,spin:0,shift:0,sx:0,zoom:1,z:1,t:0,key:''};
async function openStage(id,prog=()=>{}){const eng=app.eng;prog(.3);await tick();if(!app.world||app.world.map.id!==id||app.world.q!==eng.q){app.world?.dispose();eng.light(id);app.world=new World(buildMap(id),eng);app.world.q=eng.q}else eng.light(id);eng.scene.background=new T.Color(eng.scene.fog.color);U.uCut.value=0;prog(.8);await tick();
  const m=app.world.map,s=SPOT[id],p={x:s[0],z:s[1]};const bad=()=>[0,2,4,6].some(k=>{const x=p.x+Math.sin(s[2])*k,z=p.z+Math.cos(s[2])*k;return m.bushes.some(b=>Math.hypot(b.x-x,b.z-z)<b.r+1.2)||m.blocked(x,z,1.2)});for(let i=0,a=0;i<400&&(m.surface(p.x,p.z)!=='ground'||bad());i++){a+=2.4;const r=Math.sqrt(i)*1.6;p.x=s[0]+Math.sin(a)*r;p.z=s[1]+Math.cos(a)*r}
  stage.p=V(p.x,m.height(p.x,p.z),p.z);stage.dir=s[2];stage.fx?.dispose();stage.fx=new FX(eng.scene,eng.Q.parts);stage.on=1;stage.key='';stage.hero(app.prof);prog(1)}
stage.hero=(p,o={})=>{const an=o.animal||p.sel,fit={...p.fit[an],...o.fit},w=o.weapon??'spear',sk=o.wskin||p.wskin,key=an+'|'+(fit.variant||'natural');stage.look={an,fit,w,sk};if(!stage.on)return;if(stage.key!==key){stage.a?.dispose();const Q=app.eng.Q;stage.a=new Animal(an,{lod:0,shells:Q.shells||(app.eng.q==='medium'?5:0),variant:fit.variant||'natural',outfit:fit});app.eng.scene.add(stage.a.group);stage.key=key}else stage.a.set(fit);if(o.weapon===null)stage.a.weapon(null);else stage.a.weapon(w,sk)};
stage.close=()=>{stage.a?.dispose();stage.a=null;stage.key='';stage.fx?.dispose();stage.fx=null;stage.on=0;stage.tro?.removeFromParent();stage.tro=null;app.eng.cam.clearViewOffset()};
stage.play=(n,d=2.2)=>stage.a?.act(n,d);
stage.frame=dt=>{const e=app.eng,c=e.cam,a=stage.a;stage.t+=dt;if(!a)return;const por=innerWidth<innerHeight,p=stage.p;stage.yaw+=stage.spin*dt;if(!stage.drag)stage.spin*=Math.exp(-3*dt);
  if(stage.state==='win'){stage.n=(stage.n||0)-dt;if(stage.n<=0){stage.n=2.9;a.act('pose:'+(app.prof.pose||'roar'),2.4);au.voice(stage.vo,.35)}stage.cf=(stage.cf||0)-dt;if(stage.cf<=0){stage.cf=.7;stage.fx.confetti(p.x+Math.random()*5-2.5,p.y+3.4,p.z+Math.random()*2-1,26)}}
  else if(stage.state==='lose'){stage.n=(stage.n||0)-dt;if(stage.n<=0){stage.n=3.2;a.act('pose:sad',3.2)}}
  else if(stage.t>9&&!stage.still){stage.t=0;a.act(['emote:wave','pose:roar','pose:'+(app.prof.pose||'roar')][Math.floor(Math.random()*3)],2.2)}
  a.group.position.copy(p);a.group.rotation.y=stage.dir+stage.yaw;a.update(dt,{});if(stage.tro){stage.tro.rotation.y+=dt*1.2}
  const want=stage.shift;stage.sx+=(want-stage.sx)*(1-Math.exp(-9*dt));stage.z+=(stage.zoom-stage.z)*(1-Math.exp(-8*dt));const d=(por?9.6:7.1)/stage.z,y=p.y+(por?1.05:1.15);c.position.set(p.x+Math.sin(stage.dir)*d,y+d*.13,p.z+Math.cos(stage.dir)*d);c.lookAt(p.x,y,p.z);c.updateMatrixWorld();
  const ox=por?0:Math.round(stage.sx*e.w),oy=por?Math.round(e.h*(stage.state?.06:stage.shift?.27:.12)):0;c.setViewOffset(e.w,e.h,ox,oy,e.w,e.h);
  stage.fx.update(dt);app.world.update(dt,performance.now()/1000,p,c.position,[]);e.follow(p)};
{const c=$('#c');let x=0;c.addEventListener('pointerdown',e=>{if(app.state==='game')return;c.setPointerCapture(e.pointerId);x=e.clientX;stage.drag=1;stage.spin=0});c.addEventListener('pointermove',e=>{if(!stage.drag)return;const d=(e.clientX-x)*.011;x=e.clientX;stage.yaw+=d;stage.spin=d*30});c.addEventListener('pointerup',()=>stage.drag=0);c.addEventListener('pointercancel',()=>stage.drag=0)}

// ---- matches
const me=()=>({name:app.prof.name,animal:app.prof.sel,outfit:meta.outfitOf(app.prof)});
app.start=async()=>{const L=app.last;app.saveLast();if(L.online&&L.mode!=='practice'){if(!app.online())return app.ui.note('Not connected to the game server',1);const r=await app.net.ask({t:'queue',mode:L.mode,map:L.map});if(r.err)return app.ui.note(r.err,1);app.queue={n:1,max:20,left:15,mode:L.mode};app.ui.queue();return}
  const map=L.map==='any'?MAP_IDS[Math.floor(Math.random()*MAP_IDS.length)]:L.map;return enter(new LocalHost({mode:L.mode,map,skill:L.skill,zone:L.zone,seed:Math.floor(Math.random()*1e9)},me()))};
app.again=()=>app.start();
async function enter(host){if(app.busy)return app.next=host;app.busy=true;app.queue=null;app.ui.clear();const re=app.world;if(app.game){if(!host.info.local&&!app.game.host.info.local)app.game.host.close=()=>{};app.game.dispose(true)}app.game=null;stage.close();stage.state=null;app.state='load';au.music(null);load(.05,`${MODES[host.info.mode].n} · ${app.ui.mapName(host.info.map)}`);await tick();
  const g=new Game(app.eng,host,{face:a=>icon('face/'+a),gun:w=>icon('gun/'+w)},app.input,()=>app.set,(r,rw)=>finished(g,r,rw));
  try{await g.build(p=>load(p),re);app.world=g.w}catch(e){console.error(e);app.busy=false;app.world=null;app.ui.note('The match could not be loaded',1);return menu()}
  app.game=g;app.state='game';app.busy=false;$('#hud').hidden=false;g.resize();app.input.clear();app.input.on=true;app.paused=false;loaded();au.ambience(host.info.map);au.music('battle');if(app.next){const h=app.next;app.next=null;enter(h)}}
app.leave=()=>{const g=app.game;if(!g)return;app.ui.clear();if(g.done)return;const h=g.host;if(h.info.local){if(g.mode==='practice'){g.done=1;return menu()}h.done=1;g.finish(h.m.result(h.me))}else{app.net.send({t:'leave'});setTimeout(()=>{if(app.game===g&&!g.done)menu()},4000)}};
app.pause=v=>{const g=app.game;if(!g||app.state!=='game')return;app.paused=v;app.input.on=!v;app.input.clear();if(g.host.info.local)g.host.pause=v;v?app.ui.pause():app.ui.clear()};
async function finished(g,r,w){const local=g.host.info.local,before=meta.levelOf(app.prof.xp);let note='';if(local){if(app.online()){const a=await app.net.ask({t:'offline',r});if(a.p)app.prof=a.p;w=a.w;note=a.err||''}else{w=meta.applyMatch(app.prof,r,false);saveLocal()}}
  if(app.game!==g||app.state!=='game')return;if(app.paused){app.paused=false;app.input.on=false;g.host.pause=false;app.ui.clear()}const quit=!g.me.dead&&r.place>1;setTimeout(()=>{if(app.game===g)results(g,r,w,note)},r.place===1?3600:quit?50:2300)}
async function results(g,r,w,note){app.state='result';app.input.on=false;$('#hud').hidden=true;g.dispose(true);app.game=null;const id=g.map.id;stage.state=r.place===1?'win':'lose';stage.n=.2;stage.yaw=0;stage.vo=undefined;await openStage(id);stage.vo=app.ui.vo(app.prof.sel);if(r.place===1){stage.tro=pickupMesh('trophy');stage.tro.position.copy(stage.p).add(V(-1.25,0,.1));stage.tro.scale.setScalar(.85);app.eng.scene.add(stage.tro)}au.music(r.place===1?'win':'lose');app.ui.results(r,w||{xp:0,coins:0,lines:[]},note)}
async function menu(){if(app.game){app.game.dispose(true);app.game=null}$('#hud').hidden=true;app.input.on=false;stage.state=null;stage.tro?.removeFromParent();stage.tro=null;app.paused=false;if(!stage.on||app.world?.q!==app.eng.q){load(.3,'Back to camp');stage.a&&stage.close();await openStage(app.world?.map.id||'jungle')}else stage.hero(app.prof);stage.yaw=.25;app.state='menu';app.ui.home();loaded();au.ambience(null);au.music('menu')}
app.menu=menu;app.setQuality=async()=>{const q=app.quality();if(q===app.eng.q)return;load(.2,'Changing quality');await tick();app.eng.setQuality(q);if(app.state==='menu'){stage.close();await openStage(app.world.map.id)}loaded()};

// ---- boot
const M=app.net=new Net({state:s=>app.ui?.net(s),you:m=>{app.id=m.id;app.login=m.login;app.prof=m.p;app.ui?.refresh()},queue:m=>{app.queue=m;app.ui.queue()},room:m=>{app.room=m;app.ui.room()},match:m=>{app.room=null;app.queue=null;enter(new NetHost(app.net,{you:m.you,mode:m.mode,map:m.map,roster:m.roster}))},
  gone:()=>{if(app.game&&!app.game.done&&!app.game.host.info.local){app.game.done=1;menu();app.ui.note('That match is over')}},friends:m=>{if(m.note)app.ui.note(m.note);app.ui.friends()},invite:m=>app.ui.invite(m),kicked:()=>{const w=M.ws;M.ws=null;clearInterval(M.pt);M.set('offline');offline();app.ui.note('You signed in somewhere else',1)},drop:()=>{app.room=null;app.queue=null;app.ui.dropped()},lost:()=>{offline();if(app.game&&!app.game.host.info.local){app.game.done=1;menu()}}});
const offline=()=>{app.prof=app.localProf;app.id=app.login=null;app.room=app.queue=null;app.ui?.refresh()};
app.reconnect=()=>M.start();
async function boot(){load(.05);const t=isTouch();if(t&&matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');app.eng=new Engine($('#c'),app.quality());app.eng.light(app.last.map in SPOT?app.last.map:'jungle');app.input=new Input($('#hud'),()=>app.set);if(document.body.classList.contains('touch'))app.input.touch=true;app.input.mount($('#hud'));app.ui=makeUI(app);
  await Promise.all([loadAnimals(n=>load(.05+.5*Math.min(1,n/5.7e6))),document.fonts.load('20px Paytone'),document.fonts.load('800 16px Nunito')]);load(.6,'Growing the grass');await tick();
  await openStage(app.last.map in SPOT?app.last.map:'jungle',p=>load(.65+p*.33));au.volume(app.set.music,app.set.sfx);applyLayout();app.state='menu';app.ui.home();requestAnimationFrame(loop);loaded();
  const un=()=>{au.unlock();if(app.state==='menu')au.music('menu')};for(const e of['pointerdown','keydown','touchend'])addEventListener(e,un,{passive:true});M.start()}
let last=0,fpsT=0,fpsN=0;
function loop(t){requestAnimationFrame(loop);const ms=Math.min(100,t-last||16);last=t;if(document.hidden)return;const dt=ms/1000,g=app.game;fpsN++;if(t-fpsT>1000){app.fps=Math.round(fpsN*1000/(t-fpsT));fpsT=t;fpsN=0;app.ui.fps(app.fps)}
  if(app.state==='game'&&g?.E){g.host.update(dt);if(app.game===g&&g.fx){g.frame(app.paused&&g.host.info.local?0:dt);app.eng.adapt(ms);app.eng.render()}}
  else if(stage.on&&stage.a&&app.state!=='load'){runJobs();stage.frame(dt);app.eng.adapt(ms);app.eng.render()}}
addEventListener('resize',()=>{app.eng?.resize();app.game?.resize?.()});
document.addEventListener('visibilitychange',()=>{const h=document.hidden;au.suspend(h);if(h&&app.state==='game'&&app.game?.host.info.local&&!app.paused&&!app.game.done)app.pause(true)});
boot().catch(e=>{console.error(e);$('#lt').textContent='The game could not start: '+(/webgl/i.test(e.message)?'this browser has 3D graphics (WebGL) turned off.':e.message)});
