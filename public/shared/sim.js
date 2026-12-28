// The match itself. Runs on the server for online games and in the page for offline games.
import {ANIMALS,ANIMAL_IDS,WEAPONS,WEAPON_IDS,TIERS,PICKUPS,MODES,ZONES,ZONE_START,B,F,DT,BOT_NAMES} from './data.js';
import {buildMap,rng} from './maps.js';
import {botThink} from './bots.js';
const hyp=Math.hypot,cl=(x,a,b)=>x<a?a:x>b?b:x;
export const angD=(a,b)=>{let d=(a-b)%6.28318530718;if(d>Math.PI)d-=6.28318530718;if(d<-Math.PI)d+=6.28318530718;return d};
export const LIQ_Y=-.42;
// movement is shared with the browser's own-player prediction. s:{x,z,vx,vz,kx,kz,fx,fz,ft,fk,dc,sm,animal,fly}
export function moveStep(M,s,inp,dt){
  const a=ANIMALS[s.animal],sf=s.fly?'air':M.surface(s.x,s.z);let sp=a.sp*s.sm;
  if(sf==='water')sp*=s.animal==='croc'?1.3:s.animal==='hippo'?1.12:.66;
  let mx=inp.mx,mz=inp.mz;const l=hyp(mx,mz);if(l>1){mx/=l;mz/=l}
  s.dc=Math.max(0,s.dc-dt);
  if(inp.b&B.DASH&&!s.pd&&s.dc<=0&&s.ft<=0&&s.sm>.05&&!s.nodash){const d=l>.15?Math.atan2(mx,mz):inp.a;s.fx=Math.sin(d)*17;s.fz=Math.cos(d)*17;s.ft=.27;s.fk=1;s.dc=3}
  s.pd=inp.b&B.DASH?1:0;
  if(s.ft>0){s.ft-=dt;s.vx=s.fx;s.vz=s.fz;if(s.ft<=0){s.fk=0;s.vx*=.35;s.vz*=.35}}
  else{const k=1-Math.exp(-(sf==='ice'?1.9:16)*dt);s.vx+=(mx*sp-s.vx)*k;s.vz+=(mz*sp-s.vz)*k}
  s.x+=(s.vx+s.kx)*dt;s.z+=(s.vz+s.kz)*dt;const f=Math.exp(-(sf==='ice'?3.5:7)*dt);s.kx*=f;s.kz*=f;
  M.resolve(s,.55,s.fly||s.fk===3);return sf}
let UID=1;
export class Match{
  constructor(o={}){this.o={map:'jungle',mode:'solo',zone:'standard',skill:'normal',seed:Date.now()&0xffffff,...o};const O=this.o;
    this.map=buildMap(O.map);this.R=rng(O.seed);this.mode=MODES[O.mode];this.practice=O.mode==='practice';this.ps=[];this.items=new Map();this.crates=[];this.shots=[];this.bombs=[];this.haz=[];this.ev=[];this.tick=0;this.time=0;this.state='wait';this.cd=O.countdown??4;this.nid=1;this.endT=0;
    const lim=this.map.circle||ZONE_START;this.zone={x:0,z:0,r:lim,sx:0,sz:0,sr:lim,tx:0,tz:0,tr:lim,ph:-1,st:0,left:0,dps:2};this.storm=0;this.stormT=25+this.R()*15;this.erT=14;this.drops=[]}
  emit(e,o={}){o.e=e;this.ev.push(o);return o}
  add(o){const an=ANIMALS[o.animal]||ANIMALS.lion,i=this.ps.length;const p={i,uid:UID++,id:o.id??'bot'+i,name:o.name||BOT_NAMES[(i*7+this.o.seed)%BOT_NAMES.length],animal:ANIMALS[o.animal]?o.animal:'lion',outfit:o.outfit||{},bot:!!o.bot,team:o.team??-1,x:0,z:0,vx:0,vz:0,kx:0,kz:0,fx:0,fz:0,ft:0,fk:0,dc:0,sm:1,fly:0,pd:0,aim:0,hp:an.hp,max:an.hp,shield:0,w:[null,null],cur:0,cd:0,pcd:0,rl:0,rlm:1,ab:an.cd*.35,act:0,fast:0,strong:0,heal:[1,0],chan:0,chk:0,stun:0,slow:0,burn:0,burnBy:null,down:0,downHp:0,rev:0,dead:0,place:0,kills:0,dmg:0,items:0,revives:0,life:0,reveal:0,bush:0,hit:null,lastBy:null,lastT:-99,strike:null,inp:{mx:0,mz:0,a:0,b:0,s:0,r:1},pb:0,charged:null,dummy:!!o.dummy};this.ps.push(p);return p}
  // fill empty seats with clearly labelled AI, then place everyone
  start(){const m=this.mode,n=Math.min(m.max,this.o.count||m.max),R=this.R;if(!this.practice)while(this.ps.length<n)this.add({bot:true,animal:ANIMAL_IDS[Math.floor(R()*12)],outfit:this.botOutfit()});
    const sz={};this.ps.forEach(p=>{if(p.team>=0)sz[p.team]=(sz[p.team]||0)+1});let t=0;for(const p of this.ps)if(p.team<0){while((sz[t]||0)>=m.team)t++;p.team=t;sz[t]=(sz[t]||0)+1}
    const S=[...this.map.spawns];for(let i=S.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[S[i],S[j]]=[S[j],S[i]]}
    for(const p of this.ps){const s=m.team>1?S[p.team%S.length]:S[p.i%S.length],k=m.team>1?p.i%m.team:0;p.x=s.x+(k?Math.sin(k*2.1)*2:0);p.z=s.z+(k?Math.cos(k*2.1)*2:0);this.map.resolve(p);p.aim=Math.atan2(-p.x,-p.z)}
    for(const c of this.map.crates)this.crate(c.x,c.z);this.map.loot.forEach((l,i)=>{const r=R();if(l.hid?r<.72:r<.5)this.item({k:'w',w:WEAPON_IDS[Math.floor(R()*9)],tier:R()<(l.hid?.34:.14)?(R()<.25?2:1):0},l.x,l.z);else this.item({k:this.rk()},l.x,l.z)});
    if(this.practice){const p=this.ps[0];this.map.resolve(p);WEAPON_IDS.forEach((w,i)=>{const a=i/9*6.283,q={x:p.x+Math.sin(a)*5,z:p.z+Math.cos(a)*5};this.map.resolve(q,.8);this.item({k:'w',w,tier:i%3,stay:1},q.x,q.z)});for(let i=0;i<(this.o.bots??5);i++)this.add({bot:true,animal:ANIMAL_IDS[Math.floor(R()*12)],team:50+i,outfit:this.botOutfit()});for(let i=0;i<3;i++)this.add({bot:true,dummy:true,name:'Target '+(i+1),animal:['hippo','gorilla','elephant'][i],team:90+i});for(const q of this.ps.slice(1)){const d=q.dummy?9:22,a=q.i*1.7;q.x=p.x+Math.sin(a)*d;q.z=p.z+Math.cos(a)*d;this.map.resolve(q);if(q.dummy)q.aim=a+Math.PI}}
    this.state='count';this.left=this.cd}
  botOutfit(){const R=this.R,o={};if(R()<.35)o.hat=['ranger','headband','beanie','viking','flowers','pilot'][Math.floor(R()*6)];if(R()<.2)o.glasses=['shades','aviator','star'][Math.floor(R()*3)];if(R()<.25)o.armour=['vest','scarf','chestplate','cape'][Math.floor(R()*4)];if(R()<.25)o.variant=['frost','midnight','sunset','mint'][Math.floor(R()*4)];return o}
  rk(){const r=this.R();return r<.28?'small':r<.4?'large':r<.6?'ammo':r<.71?'shield':r<.81?'speed':r<.91?'energy':'damage'}
  item(o,x,z,pop){const q={x,z};this.map.resolve(q,.4);const it={id:this.nid++,x:+q.x.toFixed(2),z:+q.z.toFixed(2),t:this.time,...o};if(it.k==='w'){const w=WEAPONS[it.w];it.tier||=0;if(w.mag){it.mag??=w.mag;it.res??=w.mag*2}}this.items.set(it.id,it);this.emit('item',{it,pop:pop?1:0});return it}
  crate(x,z,big){const c={id:this.nid++,x,z,hp:big?60:26,big:big?1:0};this.crates.push(c);this.emit('crate',{c});return c}
  live(p){return!p.dead}
  setInput(p,i){const f=v=>Number.isFinite(v)?v:0;p.inp={mx:cl(f(i.mx),-1,1),mz:cl(f(i.mz),-1,1),a:f(i.a),b:i.b|0,s:i.s|0,r:cl(f(i.r??1),.15,1)}}
  canSee(v,t){if(v.team===t.team)return true;const d=hyp(v.x-t.x,v.z-t.z);if(this.o.reveal)return true;if(t.reveal>0)return d<48;const g=this.ghost(t);if(g)return d<1.9;if(v.fly&&d<40)return true;if(t.bush&&!(v.bush&&d<5))return d<3.2;return d<(this.storm?17:48)}
  ghost(p){return p.act>0&&(p.animal==='fox'||p.animal==='croc')||p.stealth>0}
  wp(p){const w=p.w[p.cur];return w?WEAPONS[w.w]:WEAPONS.fists}
  mult(p,melee){const a=ANIMALS[p.animal];return(melee?a.melee:a.ranged)*(p.strong>0?1.35:1)*(p.act>0&&p.animal==='hyena'?1.25:1)*TIERS[p.w[p.cur]?.tier||0].m}

  step(dt=DT){this.tick++;const m=this.map;
    if(this.state==='count'){this.left-=dt;if(this.left<=0){this.state='play';this.emit('go')}for(const p of this.ps)if(!p.bot)p.aim=p.inp.a;return}
    if(this.state==='wait')return;this.time+=dt;
    if(this.state==='end')this.endT+=dt;
    if(!this.practice)this.stepZone(dt);this.stepHaz(dt);
    for(const p of this.ps){if(p.dead){if(this.practice){p.dead+=dt;if(p.dead>3)this.respawn(p)}continue}
      if(p.bot&&!p.dummy&&this.state==='play')botThink(this,p,dt);this.stepPlayer(p,dt)}
    this.separate();this.stepShots(dt);this.stepRevive(dt);if(this.state==='play'&&!this.practice)this.checkEnd()}
  stepPlayer(p,dt){const i=p.inp,an=ANIMALS[p.animal],now=k=>i.b&k,edge=k=>(i.b&k)&&!(p.pb&k);p.life+=dt;
    for(const k of['cd','pcd','fast','strong','stun','slow','reveal','stealth','inv'])if(p[k]>0)p[k]-=dt;
    if(p.act>0){p.act-=dt;if(p.act<=0){p.fly=0;p.evade=0}}if(p.ab>0&&p.act<=0)p.ab=Math.max(0,p.ab-dt);
    const stun=p.stun>0;p.sm=stun?0:(p.down?.32:1)*(p.fast>0?1.3:1)*(p.slow>0?.6:1)*(p.act>0?{fox:1.15,cheetah:1.65,zebra:1.35,eagle:1.35,croc:1.1,hyena:1.1}[p.animal]||1:1)*(p.chan>0?.5:1)*(now(B.ATTACK)&&!this.wp(p).melee?.82:1);p.nodash=p.down?1:0;
    if(p.fk!==2||p.animal==='x')p.aim=i.a;
    const fk0=p.fk,ft0=p.ft;p.surf=moveStep(this.map,p,i,dt);if(p.fk===1&&fk0!==1){this.emit('dash',{p:p.i,x:p.x,z:p.z});p.inv=.2;p.chan=0}
    if(this.storm&&!p.fly&&!this.map.blocked(p.x-2,p.z,1.5)){p.kx+=2.2*dt*7*.5}
    if(p.dummy){p.sm=0}
    p.bush=!p.fly&&this.map.inBush(p.x,p.z)?1:0;
    // charge hits
    if((fk0===2||p.fk===2)&&p.charged){const c=p.charged;for(const q of this.foes(p))if(!c.hit.has(q.i)&&hyp(q.x-p.x,q.z-p.z)<1.9){c.hit.add(q.i);const l=hyp(p.fx,p.fz)||1;this.hurt(q,p,c.dmg,p.fx/l,p.fz/l,c.kb,'charge');q.stun=Math.max(q.stun,.45)}for(const k of[...this.crates])if(hyp(k.x-p.x,k.z-p.z)<1.8)this.hitCrate(k,99,p);if(p.ft<=0)p.charged=null}
    if(fk0===3&&p.fk!==3){this.map.resolve(p);this.emit('slam',{p:p.i,x:p.x,z:p.z,r:3.2});for(const q of this.foes(p)){const d=hyp(q.x-p.x,q.z-p.z);if(d<3.3)this.hurt(q,p,38,(q.x-p.x)/(d||1),(q.z-p.z)/(d||1),7,'pounce')}p.stealth=1.8;p.reveal=0}
    // surfaces
    if(p.surf==='lava'&&p.fk!==3){p.burn=1.5;p.burnBy=null;this.tickDmg(p,19*dt,'lava')}else if(p.burn>0){p.burn-=dt;this.tickDmg(p,6*dt,'fire')}
    const z=this.zone;if(!this.practice&&hyp(p.x-z.x,p.z-z.z)>z.r&&this.state==='play'){p.out=1;this.tickDmg(p,z.dps*dt,'zone')}else p.out=0;
    if(p.dead)return;if(p.down){p.downHp-=4.5*dt;if(p.downHp<=0)this.kill(p,this.ps[p.lastBy]);p.pb=i.b;return}
    if(p.animal==='croc'&&p.act>0)p.hp=Math.min(p.max,p.hp+9*dt);
    // slots
    if(edge(B.W1)&&p.cur!==0)this.swap(p,0);if(edge(B.W2)&&p.cur!==1)this.swap(p,1);
    this.pickup(p,edge(B.PICK));
    // healing channel
    if(edge(B.HEAL)&&!p.chan&&p.hp<p.max&&(p.heal[0]||p.heal[1])&&!stun){p.chk=p.heal[1]&&(p.max-p.hp>45||!p.heal[0])?1:0;p.chan=p.chk?1.5:.9;this.emit('eat',{p:p.i,x:p.x,z:p.z,d:p.chan})}
    if(p.chan>0){p.chan-=dt;if(p.chan<=0){p.chan=0;p.heal[p.chk]--;this.mend(p,p.chk?80:35)}}
    // reload
    const cw=p.w[p.cur],W=this.wp(p);if(p.rl>0){p.rl-=dt*(p.act>0&&p.animal==='cheetah'?2:1);if(p.rl<=0&&cw&&W.mag){const n=Math.min(W.mag-cw.mag,cw.res);cw.mag+=n;cw.res-=n;p.rl=0}}
    else if(cw&&W.mag&&cw.mag<=0&&cw.res>0){p.rl=p.rlm=W.reload;p.chan=0;this.emit('reload',{p:p.i,x:p.x,z:p.z,d:W.reload})}
    if(!stun&&p.ft<=0&&this.state!=='count'){if(edge(B.ABILITY)&&p.ab<=0&&p.act<=0&&this.state==='play')this.ability(p);
      else if(p.cd<=0&&!(p.fly&&W.melee)&&(now(B.ATTACK)||(now(B.POWER)&&p.pcd<=0)))this.attack(p,!!(now(B.POWER)&&p.pcd<=0))}
    if(p.strike){p.strike.t-=dt;if(p.strike.t<=0){const s=p.strike;p.strike=null;if(!stun)this.swing(p,s)}}
    p.pb=i.b}
  foes(p){return this.ps.filter(q=>!q.dead&&q.team!==p.team&&!(q.dummy&&p.bot))}
  swap(p,n){p.cur=n;p.rl=0;p.chan=0;p.strike=null;p.cd=Math.max(p.cd,.22);this.emit('swap',{p:p.i,x:p.x,z:p.z})}
  unhide(p){p.reveal=1.1;if(p.stealth>0)p.stealth=0;if(p.act>0&&(p.animal==='fox'||p.animal==='croc')){p.act=0;return p.animal==='fox'?1.4:1}return 1}
  attack(p,pow){const cw=p.w[p.cur],W=this.wp(p),need=pow&&W.mag?(W===WEAPONS.blaster?4:W.mag>2?2:1):1;if(W.mag){if(p.rl>0||cw.mag<=0)return;if(cw.mag<need)pow=false}
    p.chan=0;const croc=p.act>0&&p.animal==='croc',am=this.unhide(p);let D=W.dmg*this.mult(p,W.melee)*am*(pow?1.6:1)+(croc?30:0);p.cd=W.cd*(pow?1.45:1);if(pow)p.pcd=3.2;
    this.emit('atk',{p:p.i,x:p.x,z:p.z,w:cw?cw.w:'fists',pw:pow?1:0});
    if(W.melee){p.strike={t:Math.min(.3,W.cd*.36),D,W,pow};if(!p.inp.b||1){const l=pow?6.5:2.2;p.kx+=Math.sin(p.aim)*l;p.kz+=Math.cos(p.aim)*l}return}
    cw.mag-=pow?need:1;
    if(W.lob){const d=W.lob*p.inp.r*(pow?1.35:1),tx=p.x+Math.sin(p.aim)*d,tz=p.z+Math.cos(p.aim)*d,T=W.time*(.55+.45*d/W.lob);const b={id:this.nid++,o:p.i,x:p.x,z:p.z,tx,tz,t:T,D,r:W.radius*(pow?1.25:1),kb:W.kb};this.bombs.push(b);this.emit('bomb',{id:b.id,p:p.i,x:p.x,z:p.z,tx,tz,t:T,r:b.r});return}
    const sh=(da,o={})=>{const a=p.aim+da,s={id:this.nid++,o:p.i,w:cw.w,x:p.x+Math.sin(a)*.7,z:p.z+Math.cos(a)*.7,dx:Math.sin(a),dz:Math.cos(a),sp:W.speed,left:W.range,D,kb:W.kb,r:W.r,pierce:0,hits:null,...o};this.shots.push(s);this.emit('shot',{id:s.id,p:p.i,w:cw.w,x:+s.x.toFixed(2),z:+s.z.toFixed(2),a:+a.toFixed(3),v:s.sp,l:s.left,pw:pow?1:0,t:cw.tier})};
    const R=()=>(this.R()-.5)*W.spread*2;
    if(W===WEAPONS.shotgun)for(let i=0;i<W.pel;i++)sh(((i/(W.pel-1))-.5)*W.spread*(pow?.45:1)*1.7+(this.R()-.5)*.05,pow?{left:W.range*1.35}:{});
    else if(W===WEAPONS.slingshot&&pow)for(const a of[-.16,0,.16])sh(a,{D:D/1.35});else if(W===WEAPONS.blaster&&pow)for(let i=0;i<4;i++)sh((i-1.5)*.06,{D:D/1.3});
    else sh(R(),pow?{pierce:1,left:W.range*1.3,sp:W.speed*1.25}:{})}
  swing(p,s){const{W,D,pow}=s,rg=W.range*(pow?1.2:1);let n=0;for(const q of this.foes(p)){if(q.fly)continue;const dx=q.x-p.x,dz=q.z-p.z,d=hyp(dx,dz);if(d>rg+.5)continue;if(d>1&&Math.abs(angD(Math.atan2(dx,dz),p.aim))>W.arc/2+.35/d)continue;if(!this.map.clear(p.x,p.z,q.x,q.z,0))continue;this.hurt(q,p,D,dx/(d||1),dz/(d||1),W.kb*(pow?1.6:1),'melee');n++}
    for(const c of[...this.crates]){const dx=c.x-p.x,dz=c.z-p.z,d=hyp(dx,dz);if(d<rg+.6&&Math.abs(angD(Math.atan2(dx,dz),p.aim))<W.arc/2+.5)this.hitCrate(c,D,p)}
    if(W===WEAPONS.hammer)this.emit('thud',{x:p.x+Math.sin(p.aim)*2,z:p.z+Math.cos(p.aim)*2})}
  hitCrate(c,D,p){c.hp-=D;this.emit('chit',{id:c.id,x:c.x,z:c.z});if(c.hp>0)return;const i=this.crates.indexOf(c);if(i<0)return;this.crates.splice(i,1);this.emit('cbreak',{id:c.id,x:c.x,z:c.z});const R=this.R,n=c.big?5:2;for(let k=0;k<n;k++){const a=R()*6.28,d=c.big?1.6:.9;this.item(k===0||(c.big&&k===1)?(R()<.6||c.big?{k:'w',w:WEAPON_IDS[Math.floor(R()*9)],tier:c.big?2:R()<.35?1:0}:{k:this.rk()}):{k:c.big&&k===2?'large':this.rk()},c.x+Math.sin(a)*d,c.z+Math.cos(a)*d,1)}}
  mend(p,n){const h=Math.min(n,p.max-p.hp);if(h<=0)return;p.hp+=h;this.emit('heal',{p:p.i,x:p.x,z:p.z,n:Math.round(h)})}
  hurt(q,p,D,dx,dz,kb,src){if(q.dead||this.state==='end')return;if(q.inv>0){return}
    if(q.act>0&&q.animal==='zebra'&&this.R()<.75){this.emit('miss',{p:q.i,x:q.x,z:q.z});return}
    if(p.bot)D*=q.bot?.27:{easy:.6,normal:.8,hard:1}[this.o.skill]??.8; // AI go easier on each other so matches build up
    if(q.fk===2||(q.animal==='gorilla'&&q.act>0))D*=.5;D=Math.round(D);q.chan=0;q.lastBy=p.i;q.lastT=this.time;q.revp=0;q.reveal=Math.max(q.reveal,.5);if(q.act>0&&q.animal==='croc'){q.act=0}
    let ab=0;if(q.shield>0){ab=Math.min(q.shield,D);q.shield-=ab}const hp0=q.down?q.downHp:q.hp;if(q.down)q.downHp-=D-ab;else q.hp-=D-ab;p.dmg+=Math.min(D,ab+Math.max(0,hp0));
    if(!q.dummy){q.kx+=dx*kb;q.kz+=dz*kb}if(p.act>0&&p.animal==='hyena')this.mend(p,D*.5);
    this.emit('hit',{p:q.i,o:p.i,n:D,x:+q.x.toFixed(2),z:+q.z.toFixed(2),dx:+dx.toFixed(2),dz:+dz.toFixed(2),s:src,sh:ab>=D?1:0});if(q.bot&&q.b)q.b.alert=p.i;this.check(q,p)}
  tickDmg(p,d,src){if(this.state==='end')return;if(p.down)p.downHp-=d;else p.hp-=d;p.acc=(p.acc||0)+d;if(p.acc>=5){this.emit('tick',{p:p.i,x:p.x,z:p.z,n:Math.round(p.acc),s:src});p.acc=0;p.chan=0}this.check(p,this.time-p.lastT<8?this.ps[p.lastBy]:null,src)}
  check(q,p,src){if(q.down?q.downHp>0:q.hp>0)return;const mates=this.ps.some(m=>m!==q&&m.team===q.team&&!m.dead&&!m.down);
    if(!q.down&&mates&&!this.practice){q.down=1;q.hp=0;q.downHp=100;q.act=0;q.fly=0;q.stealth=0;q.rev=0;q.ft=0;q.fk=0;q.strike=null;this.emit('down',{p:q.i,o:p?.i??-1,x:q.x,z:q.z});return}this.kill(q,p,src)}
  kill(q,p,src='zone'){if(q.dead)return;q.dead=1e-3;q.hp=0;q.down=0;q.act=0;q.fly=0;const real=p&&p!==q;if(real)p.kills++;q.killer=real?p.i:-1;
    this.emit('kill',{p:q.i,o:real?p.i:-1,x:q.x,z:q.z,s:real?0:src});
    if(!q.dummy){let k=0;const D=(o)=>{const a=k++*1.9+q.i;this.item(o,q.x+Math.sin(a)*1.3,q.z+Math.cos(a)*1.3,1)};for(const w of q.w)if(w)D({k:'w',...w});if(!this.practice||this.R()<.5)D({k:q.heal[1]?'large':'small'});if(this.R()<.5)D({k:'ammo'})}
    q.w=[null,null];
    if(!this.practice){const T=new Set(this.ps.filter(a=>!a.dead).map(a=>a.team));if(!T.has(q.team))for(const m of this.ps)if(m.team===q.team)m.place=T.size+1;
      // a team with nobody standing is out
      if(T.has(q.team)&&!this.ps.some(m=>m.team===q.team&&!m.dead&&!m.down))for(const m of this.ps)if(m.team===q.team&&!m.dead)this.kill(m,p)}
  }
  respawn(p){const an=ANIMALS[p.animal];Object.assign(p,{dead:0,hp:an.hp,shield:0,stun:0,burn:0,kx:0,kz:0,vx:0,vz:0,ab:2,w:p.dummy?[null,null]:p.w});if(!p.dummy){const h=this.ps[0],a=this.R()*6.28,d=p===h?0:20;p.x=h.x+Math.sin(a)*d;p.z=h.z+Math.cos(a)*d;this.map.resolve(p)}this.emit('spawn',{p:p.i,x:p.x,z:p.z})}
  checkEnd(){const T=[...new Set(this.ps.filter(p=>!p.dead).map(p=>p.team))];if(T.length>1)return;this.state='end';this.endT=0;this.win=T[0]??this.ps.reduce((a,b)=>b.life>a.life?b:a).team;for(const p of this.ps)if(p.team===this.win)p.place=1;this.emit('end',{team:this.win})}
  pickup(p,want){let near=null,nd=2.1;p.nearItem=0;
    for(const it of this.items.values()){const d=hyp(it.x-p.x,it.z-p.z);if(d>2.1||p.fly)continue;
      if(it.k!=='w'){if(d<1.5&&this.time-it.t>.25)this.take(p,it);continue}
      if(it.dby===p.i&&this.time-it.t<1.5&&!want)continue;const same=p.w.find(w=>w&&w.w===it.w),W=WEAPONS[it.w];
      if(d<1.5&&same){if(it.tier>same.tier){same.tier=it.tier;if(W.mag)same.res=Math.min(same.res+it.mag+it.res,W.mag*6);this.take(p,it);continue}if(W.mag&&!it.stay&&same.res<W.mag*6){same.res=Math.min(same.res+it.mag+it.res,W.mag*6);this.take(p,it);continue}continue}
      const e=p.w.indexOf(null);if(d<1.5&&e>=0){p.w[e]={w:it.w,tier:it.tier,mag:it.mag,res:it.res};if(!p.w[p.cur]||p.w[p.cur]===p.w[e])p.cur=e;this.take(p,it);continue}
      if(d<nd){nd=d;near=it}}
    if(near){p.nearItem=near.id;if(want){const o=p.w[p.cur],c=p.cur;p.w[c]={w:near.w,tier:near.tier,mag:near.mag,res:near.res};p.rl=0;this.take(p,near);if(o){const n=this.item({k:'w',...o},p.x+Math.sin(p.aim+2.5)*1.2,p.z+Math.cos(p.aim+2.5)*1.2,1);n.dby=p.i}}}}
  take(p,it){const k=it.k;if(k==='small'||k==='large'){const j=k==='large'?1:0;if(k==='small'&&p.max-p.hp>=20)this.mend(p,35);else if(p.heal[j]<3)p.heal[j]++;else return}
    else if(k==='ammo'){let any=0;for(const w of p.w)if(w&&WEAPONS[w.w].mag){const m=WEAPONS[w.w].mag;if(w.res<m*6){w.res=Math.min(m*6,w.res+m*2);any=1}}if(!any)return}
    else if(k==='shield'){if(p.shield>=60)return;p.shield=60}else if(k==='speed')p.fast=8;else if(k==='damage')p.strong=9;else if(k==='energy'){if(p.ab<=0)return;p.ab=Math.max(0,p.ab-ANIMALS[p.animal].cd*.6)}
    p.items++;if(!it.stay)this.items.delete(it.id);this.emit('take',{id:it.id,p:p.i,k,w:it.w,x:it.x,z:it.z,tier:it.tier||0,stay:it.stay?1:0})}
  ability(p){const a=p.animal,an=ANIMALS[a],near=(r)=>this.foes(p).map(q=>[q,hyp(q.x-p.x,q.z-p.z)]).filter(q=>q[1]<r&&!q[0].fly);p.ab=an.cd;p.chan=0;p.strike=null;let r=0;const go=(sp,t,k)=>{p.fx=Math.sin(p.aim)*sp;p.fz=Math.cos(p.aim)*sp;p.ft=t;p.fk=k};
    if(a==='lion'){r=8;p.reveal=1;for(const[q,d]of near(r)){this.hurt(q,p,28,(q.x-p.x)/(d||1),(q.z-p.z)/(d||1),20*(1.15-d/r*.5),'roar');q.slow=2.2}}
    if(a==='gorilla'){r=5.8;p.reveal=1;p.shield=Math.max(p.shield,35);p.act=1.2;p.sm=0;for(const[q,d]of near(r)){this.hurt(q,p,36,(q.x-p.x)/(d||1),(q.z-p.z)/(d||1),8,'smash');q.stun=.8}for(const c of[...this.crates])if(hyp(c.x-p.x,c.z-p.z)<r)this.hitCrate(c,50,p)}
    if(a==='fox'){p.act=5;p.reveal=0}if(a==='croc'){p.act=5;p.reveal=0}
    if(a==='elephant'){go(15,.95,2);p.charged={dmg:36,kb:15,hit:new Set};p.reveal=1}if(a==='rhino'){go(19,1.0,2);p.charged={dmg:42,kb:22,hit:new Set};p.reveal=1}
    if(a==='cheetah')p.act=4;if(a==='hyena')p.act=5;if(a==='zebra')p.act=3.5;
    if(a==='leopard'){const d=9*cl(p.inp.r,.4,1);go(d/.42,.42,3)}
    if(a==='hippo'){r=4.4;p.reveal=1;for(const[q,d]of near(r)){if(d>1.2&&Math.abs(angD(Math.atan2(q.x-p.x,q.z-p.z),p.aim))>1.15)continue;this.hurt(q,p,40,(q.x-p.x)/(d||1),(q.z-p.z)/(d||1),6,'bite');q.stun=.9;this.mend(p,25)}for(const c of[...this.crates])if(hyp(c.x-p.x,c.z-p.z)<3.5)this.hitCrate(c,50,p)}
    if(a==='eagle'){p.act=5;p.fly=1}
    this.emit('abil',{p:p.i,a,x:p.x,z:p.z,r,d:+p.aim.toFixed(2)})}
  separate(){const P=this.ps;for(let i=0;i<P.length;i++){const a=P[i];if(a.dead||a.fly||a.fk)continue;for(let j=i+1;j<P.length;j++){const b=P[j];if(b.dead||b.fly||b.fk)continue;let dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);if(d<1e-3){dx=.01;d=.01}if(d<1.05){const k=(1.05-d)*.25/d,ma=a.dummy?0:1,mb=b.dummy?0:1;a.x-=dx*k*ma;a.z-=dz*k*ma;b.x+=dx*k*mb;b.z+=dz*k*mb}}}}
  stepShots(dt){const S=this.shots;for(let i=S.length-1;i>=0;i--){const s=S[i],o=this.ps[s.o];let end=0,tot=Math.min(s.sp*dt,s.left);const n=Math.ceil(tot/.5);for(let k=0;k<n&&!end;k++){s.x+=s.dx*tot/n;s.z+=s.dz*tot/n;if(this.map.blocked(s.x,s.z,.05,1)){end=2;break}
        for(const c of this.crates)if(hyp(c.x-s.x,c.z-s.z)<.75){this.hitCrate(c,s.D,o);end=2;break}if(end)break;
        for(const q of this.ps){if(q.dead||q.team===o.team||(q.dummy&&o.bot))continue;if(hyp(q.x-s.x,q.z-s.z)<.62+s.r){if(s.hits?.has(q.i))continue;this.hurt(q,o,s.D,s.dx,s.dz,s.kb,s.w);if(s.pierce){(s.hits??=new Set).add(q.i)}else{end=1;break}}}}
      s.left-=tot;if(end||s.left<=.01){S.splice(i,1);this.emit('send',{id:s.id,x:+s.x.toFixed(2),z:+s.z.toFixed(2),h:end})}}
    for(let i=this.bombs.length-1;i>=0;i--){const b=this.bombs[i];b.t-=dt;if(b.t<=0){this.bombs.splice(i,1);this.boom(b.tx,b.tz,b.r,b.D,this.ps[b.o],b.kb,b.id)}}}
  boom(x,z,r,D,o,kb,id=0){this.emit('boom',{id,x:+x.toFixed(2),z:+z.toFixed(2),r});for(const q of this.ps){if(q.dead||(o&&q.team===o.team&&q!==o))continue;const d=hyp(q.x-x,q.z-z);if(d>r+.4)continue;const f=(1-.5*d/r)*(q===o?.35:1);if(o&&q!==o)this.hurt(q,o,D*f,(q.x-x)/(d||1),(q.z-z)/(d||1),kb,'bomb');else{this.tickDmg(q,D*f,'blast');q.kx+=(q.x-x)/(d||1)*kb*.6;q.kz+=(q.z-z)/(d||1)*kb*.6}}for(const c of[...this.crates])if(hyp(c.x-x,c.z-z)<r)this.hitCrate(c,40,o)}
  stepRevive(dt){if(this.mode.team<2)return;for(const q of this.ps){if(!q.down||q.dead)continue;const h=this.ps.find(m=>m!==q&&m.team===q.team&&!m.dead&&!m.down&&hyp(m.x-q.x,m.z-q.z)<2.3&&!(m.inp.b&3));if(h){q.rev+=dt/3;q.revBy=h.i;q.downHp+=4.5*dt;if(q.rev>=1){q.down=0;q.hp=q.max*.4;q.rev=0;q.inv=1;h.revives++;this.emit('revive',{p:q.i,o:h.i,x:q.x,z:q.z})}}else q.rev=Math.max(0,q.rev-dt*.6)}}
  stepZone(dt){if(this.state==='end')return;const z=this.zone,P=ZONES[this.o.zone]||ZONES.standard;z.left-=dt;
    if(z.ph<0||(z.st===1&&z.left<=0)){if(z.ph<P.length-1){z.ph++;z.st=0;z.left=P[z.ph][0];z.dps=P[Math.max(0,z.ph-1)][3];z.sx=z.x=z.ph?z.tx:0;z.sz=z.z=z.ph?z.tz:0;z.sr=z.r=z.ph?z.tr:z.r;const nr=Math.min(P[z.ph][2],z.r),a=this.R()*6.28,d=Math.sqrt(this.R())*Math.max(0,Math.min(z.r,60)-nr)*.72;let tx=z.x+Math.cos(a)*d,tz=z.z+Math.sin(a)*d;
          for(let i=0;i<30&&nr<20&&(this.map.blocked(tx,tz,1.5)||this.map.waterDist(tx,tz)<1);i++){const b=this.R()*6.28,e=this.R()*Math.max(0,z.r-nr)*.8;tx=z.x+Math.cos(b)*e;tz=z.z+Math.sin(b)*e}z.tx=tx;z.tz=tz;z.tr=nr;this.emit('zone',{s:0,ph:z.ph,l:z.left});if(z.ph===1||z.ph===3)this.drop()}else{z.left=0;z.st=0}}
    else if(z.st===0&&z.left<=0){z.st=1;z.left=z.dur=P[z.ph][1];z.dps=P[z.ph][3];this.emit('zone',{s:1,ph:z.ph,l:z.left})}
    if(z.st===1){const t=1-Math.max(0,z.left)/z.dur;z.x=z.sx+(z.tx-z.sx)*t;z.z=z.sz+(z.tz-z.sz)*t;z.r=z.sr+(z.tr-z.sr)*t}}
  drop(){const z=this.zone;for(let i=0;i<60;i++){const a=this.R()*6.28,d=this.R()*z.tr*.8,x=z.tx+Math.cos(a)*d,z2=z.tz+Math.sin(a)*d;if(this.map.blocked(x,z2,1.6)||this.map.surface(x,z2)!=='ground')continue;this.drops.push({x,z:z2,t:5});this.emit('drop',{x:+x.toFixed(1),z:+z2.toFixed(1),t:5});return}}
  stepHaz(dt){for(let i=this.drops.length-1;i>=0;i--){const d=this.drops[i];d.t-=dt;if(d.t<=0){this.drops.splice(i,1);this.crate(d.x,d.z,1)}}
    if(this.map.id==='volcano'){this.erT-=dt;if(this.erT<=0){this.erT=9+this.R()*6;const L=this.ps.filter(p=>!p.dead);this.emit('rumble');for(let i=0;i<6&&L.length;i++){const p=L[Math.floor(this.R()*L.length)],h={x:p.x+(this.R()-.5)*13,z:p.z+(this.R()-.5)*13,t:1.7+this.R()*.9,r:2.7};this.haz.push(h);this.emit('erupt',{x:+h.x.toFixed(1),z:+h.z.toFixed(1),t:h.t,r:h.r})}}
      for(let i=this.haz.length-1;i>=0;i--){const h=this.haz[i];h.t-=dt;if(h.t<=0){this.haz.splice(i,1);this.emit('boom',{id:0,x:h.x,z:h.z,r:h.r,lava:1});for(const p of this.ps)if(!p.dead&&!p.fly&&hyp(p.x-h.x,p.z-h.z)<h.r+.4){this.tickDmg(p,28,'rock');p.burn=1.5}}}}
    if(this.map.id==='frozen'){this.stormT-=dt;if(this.stormT<=0){this.storm=this.storm?0:1;this.stormT=this.storm?14:32+this.R()*14;this.emit('storm',{on:this.storm})}}
    this.map.bridges.forEach((b,i)=>{if(!b.weak)return;if(b.down){b.t-=dt;if(b.t<=0){b.down=0;this.emit('bridge',{i,s:0})}return}if(b.shake){b.t-=dt;if(b.t<=0){b.shake=0;b.down=1;b.t=9;this.emit('bridge',{i,s:2})}return}if(this.ps.some(p=>!p.dead&&!p.fly&&this.map.onBridge(p.x,p.z)===b)){b.shake=1;b.t=2.4;this.emit('bridge',{i,s:1})}})}
  // ---- what one player is allowed to know -----------------------------------------------
  flags(p){return(p.down?F.DOWN:0)|(p.stun>0?F.STUN:0)|(this.ghost(p)?F.GHOST:0)|(p.act>0?F.ACTIVE:0)|(p.fast>0?F.FAST:0)|(p.strong>0?F.STRONG:0)|(p.fk===1?F.DASH:0)|(p.fk===2?F.CHARGE:0)|(p.fk===3?F.DASH:0)|(p.fly?F.FLY:0)|(p.act>0&&p.animal==='croc'?F.SUB:0)|(p.rl>0?F.RELOAD:0)|(p.surf==='water'?F.WATER:0)|(p.chan>0?F.HEAL:0)|(p.bush?F.BUSH:0)|(p.burn>0?F.BURN:0)|(p.dead?F.DEAD:0)}
  view(p){if(!p.dead)return p;const m=this.ps.find(q=>q.team===p.team&&!q.dead);if(m)return m;let k=this.ps[p.killer];for(let i=0;k&&k.dead&&i<20;i++)k=this.ps[k.killer];return k&&!k.dead?k:this.ps.find(q=>!q.dead)||p}
  snapshot(me){const v=this.view(me),w=me.w,z=this.zone,L=this.ps.filter(p=>!p.dead);
    return{t:this.tick,time:this.time,ack:me.inp.s,st:['wait','count','play','end'].indexOf(this.state),cd:Math.max(0,this.left||0),alive:L.length,teams:new Set(L.map(p=>p.team)).size,storm:this.storm,v:v.i,
      me:{x:me.x,z:me.z,vx:me.vx,vz:me.vz,kx:me.kx,kz:me.kz,fx:me.fx,fz:me.fz,ft:Math.max(0,me.ft),fk:me.fk,dc:me.dc,sm:me.sm,pd:me.pd,ab:me.ab,act:Math.max(0,me.act),rl:me.rl>0?1-me.rl/me.rlm:0,cur:me.cur,w:w.map(a=>a&&{w:a.w,tier:a.tier,mag:a.mag||0,res:a.res||0}),h0:me.heal[0],h1:me.heal[1],near:me.nearItem||0,fast:Math.max(0,me.fast),strong:Math.max(0,me.strong),kills:me.kills,out:me.out||0,pcd:Math.max(0,me.pcd),chan:me.chan,downHp:Math.max(0,me.downHp)},
      z:{x:z.x,z:z.z,r:z.r,tx:z.tx,tz:z.tz,tr:z.tr,st:z.st,left:Math.max(0,z.left),ph:Math.max(0,z.ph)},
      ps:this.ps.filter(p=>p===me||(!p.dead&&this.canSee(v,p))).map(p=>({i:p.i,x:p.x,z:p.z,a:p.aim,hp:p.down?p.downHp:p.hp,sh:p.shield,f:this.flags(p),w:p.w[p.cur]?.w||null,tier:p.w[p.cur]?.tier||0,rev:p.rev}))}}
  sees(me,e){const v=this.view(me);if(/^(item|crate|take|cbreak|zone|end|kill|down|revive|bridge|storm|rumble|erupt|drop|go|spawn)$/.test(e.e))return true;if(e.p===me.i||e.o===me.i)return true;return e.x===undefined||hyp(e.x-v.x,e.z-v.z)<46&&!(e.e==='abil'&&/fox|croc/.test(e.a)&&hyp(e.x-v.x,e.z-v.z)>20)}
  roster(){return this.ps.map(p=>({i:p.i,name:p.name,animal:p.animal,outfit:p.outfit,team:p.team,max:p.max,bot:p.bot?1:0,dummy:p.dummy?1:0}))}
  world(){return{items:[...this.items.values()],crates:this.crates,bridges:this.map.bridges.map(b=>b.down?2:b.shake?1:0)}}
  result(p){return{place:p.place||1+new Set(this.ps.filter(q=>!q.dead&&q.team!==p.team).map(q=>q.team)).size,teams:new Set(this.ps.map(q=>q.team)).size,kills:p.kills,dmg:Math.round(p.dmg),items:p.items,revives:p.revives,time:Math.round(p.life),mode:this.o.mode,map:this.o.map,animal:p.animal,players:this.ps.length,humans:this.ps.filter(q=>!q.bot).length}}
}
