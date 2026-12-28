// node tools/shot.mjs out.png WxH "query" [more triples] : renders views in parallel tabs
import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const require=createRequire('/usr/lib/node_modules/');let pw;try{pw=require('playwright')}catch{pw=createRequire(import.meta.url)('playwright')}
const root=new URL('../',import.meta.url).pathname,mt={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const s=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=[root+'public'+u,root+u].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());if(!f){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0);
const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),a=process.argv.slice(2),J=[];
for(let i=0;i<a.length;i+=3)J.push((async()=>{const[w,h]=a[i+1].split('x').map(Number),p=await b.newPage({viewport:{width:w,height:h}});let fail;const bad=new Promise(r=>fail=r);p.on('pageerror',e=>{console.log('ERR',e.message);fail()});p.on('console',m=>m.type()==='error'&&console.log('LOG',m.text().slice(0,900)));
  await p.goto(`http://localhost:${s.address().port}/test/${a[i+2].startsWith('m=')?'map':'view'}.html?${a[i+2]}`);await Promise.race([bad,p.waitForFunction(()=>document.title.startsWith('ok'),null,{timeout:40000}).catch(()=>console.log('timeout',a[i]))]);console.log(a[i],await p.title());await p.screenshot({path:a[i]});await p.close()})());
await Promise.all(J);await b.close();s.close();
