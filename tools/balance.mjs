// AI-only matches to compare animals. node tools/balance.mjs [matches]
import {Match} from '../public/shared/sim.js';import {ANIMAL_IDS,MAP_IDS} from '../public/shared/data.js';
import {Worker,isMainThread,workerData as D,parentPort} from 'node:worker_threads';
if(!isMainThread){const r=[];for(let i=D.k;i<D.n;i+=4){const M=new Match({map:MAP_IDS[i%5],seed:100+i,countdown:0});for(let k=0;k<20;k++)M.add({bot:true,animal:ANIMAL_IDS[(k*7+i)%12]});M.start();while(M.state!=='end'){M.step();M.ev.length=0}r.push({t:M.time,p:M.ps.map(p=>[p.animal,p.kills,p.place])})}parentPort.postMessage(r)}
else{const n=+process.argv[2]||60,R=(await Promise.all([0,1,2,3].map(k=>new Promise((ok,no)=>new Worker(new URL(import.meta.url),{workerData:{k,n}}).on('message',ok).on('error',no))))).flat(),W={},P={},K={},L=R.map(r=>r.t).sort((a,b)=>a-b);
for(const r of R)for(const[a,k,pl]of r.p){P[a]=(P[a]||0)+1;K[a]=(K[a]||0)+k;W[a]=(W[a]||0)+(pl===1?1:0)}
console.log('length s: min',L[0]|0,'median',L[n>>1]|0,'max',L[n-1]|0);console.log(ANIMAL_IDS.map(a=>`${a} ${(W[a]/P[a]*100).toFixed(1)}% win ${(K[a]/P[a]).toFixed(2)} KO`).join('\n'))}
