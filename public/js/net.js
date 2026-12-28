// Link to the game server. If there is no server, `state` stays "offline" and the game says so plainly.
import {decode} from '../shared/codec.js';
const K='mv-token',st=(k,v)=>{try{return v===undefined?localStorage.getItem(k):v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
export class Net{
  constructor(on){this.on=on;this.state='offline';this.ping=0;this.tries=0;this.wait=new Map;this.n=0}
  async probe(){const base=window.MV_SERVER||location.origin;if(!/^https?:/.test(base))return false;try{const r=await fetch(base+'/api/health',{cache:'no-store',signal:AbortSignal.timeout(6000)});const j=await r.json();if(j.game!=='mondo-valley')return false;this.url=base.replace(/^http/,'ws')+'/api/ws';return true}catch{return false}}
  async start(quiet){if(this.state!=='offline')return true;clearTimeout(this.rt);if(!quiet)this.set('connecting');let ok=false;for(let i=0;i<(quiet?1:3)&&!ok;i++){if(i)await new Promise(r=>setTimeout(r,900));ok=await this.probe()}if(!ok){this.set('offline');this.rt=setTimeout(()=>this.start(1),(this.back=Math.min(6e5,(this.back||3e4)*2)));return false}this.back=0;this.tries=0;this.dial();return true}
  set(s){if(this.state!==s){this.state=s;this.on.state?.(s)}}
  dial(){this.set(this.tries?'reconnecting':'connecting');const w=this.ws=new WebSocket(this.url);w.binaryType='arraybuffer';let up=0;w.onopen=()=>{up=1;w.send(JSON.stringify({t:'hello',token:st(K)||undefined,match:this.match||undefined}))};
    w.onmessage=e=>{if(typeof e.data!=='string'){if(this.game)this.game.snap(decode(e.data));return}const m=JSON.parse(e.data);if(m.re){const f=this.wait.get(m.re);this.wait.delete(m.re);f?.(m);return}
      if(m.t==='you'){if(m.token)st(K,m.token);this.tries=0;this.set('online');this.on.you?.(m)}else if(m.t==='pong')this.ping=Math.round(this.ping?this.ping*.7+(performance.now()-m.c)*.3:performance.now()-m.c);
      else if(m.t==='ev')this.game?.events(m.L);else if(m.t==='world')this.game?.world(m.w);else if(m.t==='result'){this.match=null;this.game?.finish(m.r,m.w);this.on.you?.(m)}else{if(m.t==='match')this.match=m.id;if(m.t==='gone')this.match=null;this.on[m.t]?.(m)}};
    w.onclose=()=>{if(this.ws!==w)return;clearInterval(this.pt);for(const f of this.wait.values())f({err:'Connection lost'});this.wait.clear();if(!up&&this.tries>5){this.set('offline');this.on.lost?.();return}this.tries++;this.set('reconnecting');this.on.drop?.();setTimeout(()=>this.dial(),Math.min(8000,400*1.7**this.tries))};
    clearInterval(this.pt);this.pt=setInterval(()=>w.readyState===1&&w.send(JSON.stringify({t:'ping',c:performance.now()})),2500)}
  send(o){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(o))}
  ask(o){return new Promise(r=>{if(this.ws?.readyState!==1)return r({err:'Not connected to the server'});const id=++this.n;this.wait.set(id,r);this.ws.send(JSON.stringify({...o,re:id}));setTimeout(()=>{if(this.wait.delete(id))r({err:'The server did not answer'})},9000)})}
  logout(){st(K,null);this.match=null;this.tries=0;const w=this.ws;this.ws=null;w?.close();this.dial()}
  token(t){st(K,t)}
}
export class NetHost{
  constructor(net,info){this.net=net;this.info=info;this.acc=0;this.b=new DataView(new ArrayBuffer(12))}
  open(g){this.g=g;this.net.game=g;this.net.send({t:'ready'})}
  update(dt){this.acc=Math.min(this.acc+dt,.15);while(this.acc>=1/30){this.acc-=1/30;this.g.step()}}
  send(i){const b=this.b,w=this.net.ws;if(w?.readyState!==1)return;b.setUint8(0,2);b.setUint32(1,i.s);b.setInt8(5,Math.round(i.mx*127));b.setInt8(6,Math.round(i.mz*127));b.setUint16(7,Math.round((((i.a/6.28318530718)%1+1)%1)*65535));b.setUint16(9,i.b);b.setUint8(11,Math.round(i.r*255));w.send(b.buffer.slice(0));i.mx=Math.round(i.mx*127)/127;i.mz=Math.round(i.mz*127)/127}
  say(k,v){this.net.send({t:k,v})}
  close(){if(this.net.game===this.g)this.net.game=null;this.net.match=null;this.net.send({t:'leave'})}
}
