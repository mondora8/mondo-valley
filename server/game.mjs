// Authoritative game server: every hit, pickup, reward and purchase is decided here, never by the client.
import crypto from 'node:crypto';import {promisify} from 'node:util';
import {Match} from '../public/shared/sim.js';import {encode} from '../public/shared/codec.js';
import {MODES,MAP_IDS,ZONES,EMOTES,DT,CALLS} from '../public/shared/data.js';
import * as meta from '../public/shared/meta.js';import {BOARDS} from './store.mjs';
const scrypt=promisify(crypto.scrypt),sha=s=>crypto.createHash('sha256').update(s).digest('hex'),rid=(n,A='ABCDEFGHJKMNPQRSTUVWXYZ23456789')=>Array.from(crypto.randomBytes(n),b=>A[b%A.length]).join('');
export function createGame(store,o={}){
  const wait=o.queueWait??15,online=new Map,queues=new Map,rooms=new Map,matches=new Map,fails=new Map;
  const say=(c,m)=>{if(c?.ws.readyState===1)c.ws.send(typeof m==='string'?m:JSON.stringify(m))};
  const pub=u=>({p:u.p,id:u.id,login:u.name||null}),save=u=>store.save(u);
  const clean=s=>String(s??'').trim().toLowerCase();
  function connect(ws,ip='?'){const c={ws,u:null,ip,tok:90,at:Date.now(),room:null,q:null,m:null,busy:Promise.resolve()};ws.binaryType='nodebuffer';
    ws.on('message',(d,bin)=>{const n=Date.now();c.tok=Math.min(120,c.tok+(n-c.at)*.09);c.at=n;if(--c.tok<0){if(c.tok<-400)ws.terminate();return}if(bin)return input(c,d);let m;try{m=JSON.parse(d)}catch{return}if(!m||typeof m!=='object')return;
      if(m.t==='ping')return say(c,{t:'pong',c:+m.c||0});
      // one request at a time per player, so two quick purchases cannot race
      c.busy=c.busy.then(()=>message(c,m)).then(r=>{if(m.re)say(c,{...(r||{}),re:m.re})}).catch(e=>{console.error('message',m.t,e);if(m.re)say(c,{err:'Something went wrong on the server',re:m.re})})});
    ws.on('close',()=>bye(c));ws.on('error',()=>{});return c}
  function input(c,d){if(d.length!==12||d[0]!==2||!c.m||!c.pl)return;const s=d.readUInt32BE(1);if(s<=c.seq)return;c.seq=s;c.iq.push({s,mx:d.readInt8(5)/127,mz:d.readInt8(6)/127,a:d.readUInt16BE(7)/65535*6.28318530718,b:d.readUInt16BE(9),r:d[11]/255});if(c.iq.length>5){const x=c.iq.shift();c.iq[0].b|=x.b}}
  async function enter(c,u,tok){if(online.get(u.id)&&online.get(u.id)!==c){const o=online.get(u.id);u=o.u;say(o,{t:'kicked'});leaveAll(o);o.u=null;o.ws.close()}c.u=u;meta.refresh(u.p);online.set(u.id,c);say(c,{t:'you',...pub(u),token:tok});for(const f of u.friends)say(online.get(f),{t:'friends'})}
  const issue=async u=>{const t=crypto.randomBytes(24).toString('base64url');await store.token(sha(t),u.id);return t};
  const need=['name','pass'];
  async function message(c,m){const u=c.u;switch(m.t){
    case'hello':{if(u)return;let usr=typeof m.token==='string'?await store.user(sha(m.token)):null,t=m.token;if(usr&&online.get(usr.id))usr=online.get(usr.id).u;if(!usr){usr={id:rid(8),login:null,name:null,p:meta.refresh(meta.newProfile('Guest '+rid(4,'0123456789'))),friends:[],req:[]};while(!await store.create(usr))usr.id=rid(8);t=await issue(usr)}await enter(c,usr,t);const M=[...matches.values()].find(x=>x.seats.has(usr.id)&&!x.over);if(M)join(c,M);else if(m.match)say(c,{t:'gone'});return}
    case'register':{if(!u)return;if(u.login)return{err:'You already have an account'};const n=meta.cleanName(m.name),p=String(m.pass??'');if(!n)return{err:'Use 3 to 14 letters or numbers for the name'};if(p.length<8||p.length>100)return{err:'The password needs at least 8 characters'};if(await store.byLogin(clean(n)))return{err:'That name is taken'};const salt=crypto.randomBytes(16).toString('hex');u.pw=salt+':'+(await scrypt(p,salt,32)).toString('hex');u.login=clean(n);u.name=n;u.p.name=n;if(!await save(u)){u.login=u.name=u.pw=null;return{err:'That name is taken'}}return{ok:1,...pub(u)}}
    case'login':{if(!u)return;const k=c.ip,f=fails.get(k)||{n:0,t:0};if(f.n>=8&&Date.now()-f.t<6e5)return{err:'Too many tries. Wait ten minutes'};const a=await store.byLogin(clean(m.name)),[s,h]=(a?.pw||'00:00').split(':'),g=await scrypt(String(m.pass??'').slice(0,100),s,32),ok=a?.pw&&crypto.timingSafeEqual(g,Buffer.from(h,'hex'));if(!ok){fails.set(k,{n:(Date.now()-f.t<6e5?f.n:0)+1,t:Date.now()});return{err:'Wrong name or password'}}fails.delete(k);leaveAll(c);online.delete(u.id);const t=await issue(a);await enter(c,a,t);return{ok:1}}
    case'logout':if(typeof m.token==='string')await store.drop(sha(m.token));return{ok:1};
    case'act':{if(!u)return;if(m.a?.a==='name'&&u.login)return{err:'Account names cannot be changed'};const e=meta.act(u.p,m.a);if(!e)await save(u);return{err:e,p:u.p}}
    case'offline':{ // a match against AI played while signed in: capped, rate-limited, never on the leaderboard
      if(!u)return;const r=m.r||{},n=Date.now(),I=(v,a)=>Math.max(0,Math.min(a,Math.round(+v)||0)),time=I(r.time,900);if(n-(u.off||0)<Math.max(20,time*.8)*1000)return{p:u.p,w:null,err:'Too soon after the last match'};u.off=n;const x={place:Math.max(1,I(r.place,20)),teams:Math.max(2,I(r.teams,20)),kills:I(r.kills,19),dmg:I(r.dmg,3000),items:I(r.items,60),revives:I(r.revives,6),time,mode:MODES[r.mode]?r.mode:'practice',map:MAP_IDS.includes(r.map)?r.map:'jungle',animal:u.p.sel};const w=meta.applyMatch(u.p,x,false);await save(u);return{p:u.p,w}}
    case'board':return{L:BOARDS.includes(m.k)?await store.top(m.k,50):[],me:u?.id};
    case'queue':{if(!u||c.m)return{err:'Already in a match'};leaveAll(c);const mode=['solo','duo','squad'].includes(m.mode)?m.mode:'solo',map=MAP_IDS.includes(m.map)?m.map:'any',k=mode;let q=queues.get(k);if(!q)queues.set(k,q={mode,L:[],t:wait});c.q=q;c.want=map;q.L.push(c);tellQ(q);return{ok:1}}
    case'cancel':leaveAll(c);return{ok:1};
    case'room':return room(c,m);
    case'friends':{if(!u)return;const g=async l=>(await Promise.all(l.map(id=>online.get(id)?.u||store.get(id)))).filter(Boolean).map(f=>({id:f.id,name:f.p.name,animal:f.p.sel,lvl:meta.levelOf(f.p.xp).lvl,on:online.has(f.id)?online.get(f.id).m?2:1:0}));return{code:u.id,L:await g(u.friends),R:await g(u.req)}}
    case'friend':{if(!u)return;const id=String(m.id||'').trim().toUpperCase(),f=online.get(id)?.u||await store.get(id);if(m.a==='remove'){u.friends=u.friends.filter(x=>x!==id);u.req=u.req.filter(x=>x!==id);await save(u);if(f){f.friends=f.friends.filter(x=>x!==u.id);await save(f)}return{ok:1}}if(!f||id===u.id)return{err:'No player has that code'};
      if(m.a==='accept'){if(!u.req.includes(id))return{err:'No request from that player'};u.req=u.req.filter(x=>x!==id);u.friends.push(id);if(!f.friends.includes(u.id))f.friends.push(u.id);await save(u);await save(f);say(online.get(id),{t:'friends',note:u.p.name+' is now your friend'});return{ok:1}}
      if(m.a==='add'){if(u.friends.includes(id))return{err:'You are already friends'};if(u.friends.length>=100||f.req.length>=50)return{err:'That list is full'};if(!f.req.includes(u.id)){f.req.push(u.id);await save(f)}say(online.get(id),{t:'friends',note:u.p.name+' wants to be friends'});return{ok:1}}
      if(m.a==='invite'){if(!c.room)return{err:'Create a room first'};if(!u.friends.includes(id))return{err:'Not on your friends list'};if(!online.has(id))return{err:'That friend is offline'};say(online.get(id),{t:'invite',from:u.p.name,code:c.room.code});return{ok:1}}return}
    case'ready':if(c.m){c.rdy=1;const M=c.m;say(c,{t:'world',w:M.g.world()});snap(c)}return;
    case'leave':leaveMatch(c);return;
    case'emote':if(c.m&&c.pl&&EMOTES.includes(m.v)&&u.p.own.emote.includes(m.v)&&cool(c))c.m.g.emit('emote',{p:c.pl.i,v:m.v,x:c.pl.x,z:c.pl.z});return;
    case'say':if(c.m&&c.pl&&CALLS[m.v|0]&&cool(c))for(const[,s]of c.m.seats)if(s.pl.team===c.pl.team)say(s.c,{t:'ev',L:[{e:'say',p:c.pl.i,v:m.v|0}]});return}}
  const cool=c=>{const n=Date.now();if(n-(c.sa||0)<700)return false;c.sa=n;return true};
  const tellQ=q=>{for(const c of q.L)say(c,{t:'queue',n:q.L.length,max:MODES[q.mode].max,left:Math.ceil(q.t),mode:q.mode})};
  function leaveAll(c){if(c.q){c.q.L=c.q.L.filter(x=>x!==c);const q=c.q;c.q=null;if(!q.L.length)q.t=wait;else tellQ(q)}if(c.room){const r=c.room;c.room=null;r.L=r.L.filter(x=>x!==c);if(!r.L.length)rooms.delete(r.code);else{if(r.host===c)r.host=r.L[0];tellR(r)}}}
  const RD={mode:'solo',map:'jungle',zone:'standard',skill:'normal',bots:true};
  const tellR=r=>{for(const c of r.L)say(c,{t:'room',code:r.code,set:r.set,host:c===r.host,L:r.L.map(x=>({name:x.u.p.name,animal:x.u.p.sel,host:x===r.host,id:x.u.id}))})};
  function room(c,m){const u=c.u;if(!u||c.m)return{err:'Already in a match'};if(m.a==='create'){leaveAll(c);let code=rid(5);while(rooms.has(code))code=rid(5);const r={code,host:c,L:[c],set:{...RD}};rooms.set(code,r);c.room=r;tellR(r);return{ok:1,code}}
    if(m.a==='join'){const r=rooms.get(String(m.code||'').trim().toUpperCase());if(!r)return{err:'No room has that code'};if(r.L.length>=20)return{err:'That room is full'};leaveAll(c);r.L.push(c);c.room=r;tellR(r);return{ok:1}}
    const r=c.room;if(m.a==='leave'){leaveAll(c);return{ok:1}}if(!r)return{err:'You are not in a room'};if(r.host!==c)return{err:'Only the host can do that'};
    if(m.a==='set'){const s=m.set||{};if(['solo','duo','squad'].includes(s.mode))r.set.mode=s.mode;if(MAP_IDS.includes(s.map))r.set.map=s.map;if(Object.hasOwn(ZONES,s.zone||''))r.set.zone=s.zone;if(['easy','normal','hard'].includes(s.skill))r.set.skill=s.skill;if(typeof s.bots==='boolean')r.set.bots=s.bots;tellR(r);return{ok:1}}
    if(m.a==='start'){const tm=MODES[r.set.mode].team;if(!r.set.bots&&r.L.length<=tm)return{err:'You need at least two teams, or turn AI players on'};const L=[...r.L];rooms.delete(r.code);for(const x of L)x.room=null;begin(L,r.set,r.set.bots);return{ok:1}}}
  function begin(L,s,fill=true){const g=new Match({mode:s.mode,map:s.map,zone:s.zone,skill:s.skill||'normal',countdown:o.countdown??5,seed:crypto.randomInt(1e9),count:fill?undefined:L.length});const M={id:rid(10),g,seats:new Map,age:0,n:0,priv:!!s.zone};
    for(const c of L){const pl=g.add({id:c.u.id,name:c.u.p.name,animal:c.u.p.sel,outfit:meta.outfitOf(c.u.p)});M.seats.set(c.u.id,{c,pl,u:c.u,gone:0})}g.start();g.ev=[];const st=g.step.bind(g);M.step=()=>{if(M.hold!==0){M.hold=(M.hold??10)-DT;if(M.hold<=0||[...M.seats.values()].every(s=>s.c?.rdy))M.hold=0;return}st()};matches.set(M.id,M);for(const c of L)join(c,M)}
  function join(c,M){const s=M.seats.get(c.u.id);s.c=c;s.gone=0;s.pl.bot=false;s.pl.b=null;c.m=M;c.pl=s.pl;c.iq=[];c.seq=0;s.pl.inp={mx:0,mz:0,a:s.pl.aim,b:0,s:0,r:1};c.rdy=0;leaveAll(c);say(c,{t:'match',id:M.id,you:s.pl.i,mode:M.g.o.mode,map:M.g.o.map,roster:M.g.roster()})}
  function snap(c){if(c.ws.bufferedAmount<65536)c.ws.send(encode(c.m.g.snapshot(c.pl)))}
  function leaveMatch(c){const M=c.m;if(!M)return;const s=M.seats.get(c.u?.id);c.m=null;c.pl=null;if(s){s.left=1;settle(M,s);s.c=null;if(!s.pl.dead)s.pl.bot=true}}
  function bye(c){leaveAll(c);if(c.m){const s=c.m.seats.get(c.u?.id);if(s&&s.c===c){s.c=null;s.gone=.001}c.m=null}if(c.u&&online.get(c.u.id)===c){online.delete(c.u.id);const u=c.u;for(const f of u.friends)say(online.get(f),{t:'friends'})}}
  function settle(M,s){if(s.done)return;s.done=1;const u=online.get(s.u.id)?.u||s.u,r=M.g.result(s.pl),w=meta.applyMatch(u.p,r,!M.priv);save(u).catch(e=>console.error('save',e.message));say(s.c,{t:'result',r,w,...pub(u)})}
  let last=performance.now(),acc=0,qt=0;const loop=setInterval(()=>{const n=performance.now();acc=Math.min(acc+(n-last)/1000,.25);last=n;while(acc>=DT){acc-=DT;for(const M of matches.values())try{tickMatch(M)}catch(e){console.error('match crashed',M.id,e);for(const s of M.seats.values()){say(s.c,{t:'gone'});if(s.c)s.c.m=null}matches.delete(M.id)}}
    qt+=1;if(qt>=30){qt=0;for(const q of queues.values()){if(!q.L.length)continue;q.t-=1;const max=MODES[q.mode].max;if(q.L.length>=max||q.t<=0){const L=q.L.splice(0,max);q.t=wait;for(const c of L)c.q=null;const V=L.map(c=>c.want).filter(m=>m!=='any'),map=V.length?V[crypto.randomInt(V.length)]:MAP_IDS[crypto.randomInt(MAP_IDS.length)];begin(L,{mode:q.mode,map});}else tellQ(q)}}},1000/30);
  function tickMatch(M){const g=M.g;M.age+=DT;for(const s of M.seats.values()){if(s.c){const q=s.c.iq;if(q.length>3){const x=q.shift();q[0].b|=x.b}const i=q.shift();if(i)g.setInput(s.pl,i)}else if(s.gone){s.gone+=DT;if(s.gone>3)s.pl.bot=true;else s.pl.inp={...s.pl.inp,mx:0,mz:0,b:0}}}
    M.step();M.n++;if(M.n%2===0){const E=g.ev;g.ev=[];for(const s of M.seats.values()){const c=s.c;if(!c?.rdy)continue;const L=E.filter(e=>g.sees(s.pl,e));if(L.length)say(c,{t:'ev',L});snap(c)}}
    for(const s of M.seats.values())if(!s.done&&(g.state==='end'||(s.pl.dead&&!g.ps.some(p=>p.team===s.pl.team&&!p.dead))))settle(M,s);
    if((g.state==='end'&&g.endT>12)||[...M.seats.values()].every(s=>s.done&&!s.c)||M.age>1200){M.over=1;matches.delete(M.id);for(const s of M.seats.values())if(s.c){s.c.m=null;s.c.pl=null}}}
  return{connect,stats:()=>({online:online.size,matches:matches.size,rooms:rooms.size,queued:[...queues.values()].reduce((a,q)=>a+q.L.length,0)}),matches,close(){clearInterval(loop)}}}
