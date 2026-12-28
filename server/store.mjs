// Player storage: Postgres when DATABASE_URL is set, otherwise a JSON file next to the server.
import fs from 'node:fs';import path from 'node:path';
const KEY={xp:u=>u.p.xp,wins:u=>u.p.on?.wins||0,kills:u=>u.p.on?.kills||0,long:u=>u.p.on?.long||0,play:u=>u.p.on?.play||0};
export const BOARDS=Object.keys(KEY);
const row=(u,k)=>({id:u.id,name:u.p.name,animal:u.p.sel,v:KEY[k](u),wins:KEY.wins(u),kills:KEY.kills(u)});
export async function openStore(o={}){const url=o.url??process.env.DATABASE_URL;return url?pgStore(url):fileStore(o.file??process.env.DATA_FILE??path.resolve('data/players.json'))}
function fileStore(file){let U=new Map,L=new Map,T=new Map,dirty=0;try{const d=JSON.parse(fs.readFileSync(file,'utf8'));U=new Map(d.users.map(u=>[u.id,u]));T=new Map(d.tokens)}catch(e){if(e.code!=='ENOENT')throw e}for(const u of U.values())if(u.login)L.set(u.login,u.id);
  const flush=()=>{if(!dirty)return;dirty=0;fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify({users:[...U.values()],tokens:[...T]}));fs.renameSync(file+'.tmp',file)},t=setInterval(flush,3000);t.unref();
  return{kind:'file',get:async id=>U.get(id),byLogin:async l=>U.get(L.get(l)),create:async u=>{if(u.login&&L.has(u.login))return false;U.set(u.id,u);if(u.login)L.set(u.login,u.id);dirty=1;return true},save:async u=>{if(u.login){if(L.has(u.login)&&L.get(u.login)!==u.id)return false;L.set(u.login,u.id)}U.set(u.id,u);dirty=1;return true},token:async(h,id)=>{T.set(h,id);dirty=1},user:async h=>U.get(T.get(h)),drop:async h=>{T.delete(h);dirty=1},top:async(k,n)=>[...U.values()].filter(u=>KEY[k](u)>0).sort((a,b)=>KEY[k](b)-KEY[k](a)).slice(0,n).map(u=>row(u,k)),close:async()=>{clearInterval(t);flush()}}}
async function pgStore(url){const{default:pg}=await import('pg'),P=new pg.Pool({connectionString:url,max:4});P.on('error',e=>console.error('database',e.message));
  await P.query(`create table if not exists mv_users(id text primary key,login text unique,data jsonb not null,xp int not null default 0,wins int not null default 0,kills int not null default 0,long int not null default 0,play int not null default 0);create table if not exists mv_tokens(hash text primary key,id text not null,at timestamptz not null default now())`);
  const cols=u=>[u.id,u.login||null,u,...BOARDS.map(k=>KEY[k](u))],one=async(q,a)=>(await P.query(q,a)).rows[0]?.data;
  return{kind:'postgres',get:id=>one('select data from mv_users where id=$1',[id]),byLogin:l=>one('select data from mv_users where login=$1',[l]),
    create:async u=>(await P.query(`insert into mv_users(id,login,data,${BOARDS}) values($1,$2,$3,$4,$5,$6,$7,$8) on conflict do nothing`,cols(u))).rowCount===1,
    save:async u=>{try{await P.query(`update mv_users set login=$2,data=$3,xp=$4,wins=$5,kills=$6,long=$7,play=$8 where id=$1`,cols(u));return true}catch(e){if(e.code==='23505')return false;throw e}},
    token:(h,id)=>P.query('insert into mv_tokens(hash,id) values($1,$2) on conflict do nothing',[h,id]),user:h=>one('select u.data from mv_tokens t join mv_users u on u.id=t.id where t.hash=$1',[h]),drop:h=>P.query('delete from mv_tokens where hash=$1',[h]),
    top:async(k,n)=>{if(!BOARDS.includes(k))return[];return(await P.query(`select data from mv_users where ${k}>0 order by ${k} desc limit $1`,[n])).rows.map(r=>row(r.data,k))},close:()=>P.end()}}
