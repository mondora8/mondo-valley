// Five hand-planned arenas. The same seed gives the browser and the server the same layout.
import {HALF} from './data.js';
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const segD=(x,z,a,b)=>{const bx=b[0]-a[0],bz=b[1]-a[1],h=Math.min(1,Math.max(0,((x-a[0])*bx+(z-a[1])*bz)/(bx*bx+bz*bz||1)));return Math.hypot(x-a[0]-bx*h,z-a[1]-bz*h)};
const PLAN={
jungle(m){m.liquid='water';
  m.river([[8,-80],[4,-58],[-9,-40],[-3,-20],[12,-6],[14,14],[2,30],[-6,48],[4,80]],4.4);m.river([[12,-6],[32,-12],[50,-4],[80,-10]],3.6);
  m.bridge(-6,-46,.25,8.4);m.bridge(3,-13,-.75,8);m.bridge(13,10,0,8);m.bridge(-3,40,.35,8);m.bridge(41,-8,1.57,7);
  m.ruin(-36,-12,1);m.ruin(38,34,1);m.ruin(34,-44,0);m.rock(12,-64,4.2);m.rock(2,-66,3.8);m.rock(16,-58,2.4);
  m.grass(-24,18,6);m.grass(-52,-40,6);m.grass(24,24,5);m.grass(-18,-32,5);m.grass(56,14,6);m.grass(-46,42,7);m.grass(22,-28,5);m.grass(24,58,6);m.grass(-14,8,4);m.grass(58,-32,5);
  m.scatter('tree',62,1.15,3.6);m.scatter('palm',18,.6,3);m.scatter('rock',20,1.6,3.4);m.scatter('fern',46,0,1.6);m.scatter('grass',26,3.2,5);m.scatter('log',9,1.0,3)},
savannah(m){m.liquid='water';
  m.pond(0,4,9);m.pond(-44,38,6.5);m.pond(46,-40,7);
  m.kopje(-32,-34,6);m.kopje(36,30,7);m.kopje(-6,52,5);m.kopje(4,-46,5);
  m.hut(-48,2,.2);m.hut(-40,8,1.8);m.hut(52,2,.1);m.hut(20,-20,.6);m.hut(-18,24,-.3);m.hut(20,58,.9);m.fence(-52,-8,-34,-8);m.fence(46,8,62,8);
  m.grass(-22,-10,7);m.grass(22,14,7);m.grass(-58,-46,7);m.grass(56,54,7);m.grass(14,-34,6);m.grass(-26,56,7);m.grass(60,-18,6);m.grass(-60,24,6);
  m.scatter('acacia',30,.9,8);m.scatter('mound',18,1.2,5);m.scatter('rock',18,1.5,4);m.scatter('dry',14,.7,4);m.scatter('grass',34,3.6,6);m.scatter('fern',30,0,2)},
island(m){m.liquid='water';m.circle=66;m.sea=61;
  m.pond(-6,-2,8.5);m.river([[-6,-2],[-18,14],[-26,34],[-34,80]],2.8);m.bridge(-14,8,.75,7);m.bridge(-24,29,1.15,6.6);
  m.cave(44,-30,-2.3);m.cave(-50,-20,.7);m.cave(20,50,3.4);
  m.hut(16,-14,.3);m.hut(26,-6,1.4);m.hut(14,8,-.4);m.hut(-22,-34,.8);m.hut(-32,-42,2.2);m.wreck(48,16,.6);
  m.grass(32,-48,6);m.grass(-34,2,7);m.grass(2,28,6);m.grass(32,30,6);m.grass(-6,-28,6);m.grass(-46,20,5);m.grass(4,-50,5);
  m.scatter('palm',58,.6,3.4);m.scatter('rock',20,1.5,4);m.scatter('tree',16,1.1,4);m.scatter('grass',30,3.3,5);m.scatter('fern',44,0,1.8);m.scatter('log',7,1,3)},
volcano(m){m.liquid='lava';
  m.pond(0,0,9);m.river([[0,0],[16,-14],[20,-34],[36,-52],[42,-80]],3);m.river([[0,0],[-20,8],[-30,24],[-52,30],[-80,44]],3);m.river([[0,0],[10,18],[8,38],[22,56],[24,80]],3);
  m.bridge(18,-24,.2,6.6,1);m.bridge(31,-45,.9,6.6,1);m.bridge(-25,16,.95,6.6,1);m.bridge(-42,27,.2,6.6,1);m.bridge(9,28,1.5,6.6,1);m.bridge(14,46,.9,6.6,1);
  m.kopje(-34,-32,7);m.kopje(44,8,6);m.kopje(-14,52,6);m.ruin(-50,-4,0);m.ruin(48,42,0);m.cave(-6,-50,.0);
  m.grass(-14,-22,5);m.grass(30,14,5);m.grass(-56,-52,6);m.grass(-34,48,6);m.grass(56,-26,6);m.grass(34,60,5);m.grass(4,-36,4);
  m.scatter('burnt',44,.6,3.6);m.scatter('basalt',34,1.4,4);m.scatter('rock',16,1.6,4);m.scatter('grass',18,3.2,5);m.scatter('fern',20,0,2)},
frozen(m){m.liquid='ice';
  m.pond(2,2,17);m.pond(-46,36,9);m.pond(44,-42,10);m.river([[2,2],[24,18],[44,24],[80,34]],4);
  m.cave(-34,-36,.8);m.cave(34,46,3.6);m.cave(56,2,-1.6);m.hut(-26,6,.2);m.hut(-34,16,1.5);m.hut(18,-34,.7);m.hut(-10,42,-.2);m.fence(-22,14,-22,28);
  m.kopje(-4,-54,6);m.kopje(-56,-10,5);
  m.grass(-20,-22,6);m.grass(24,-14,5);m.grass(-24,54,6);m.grass(12,28,5);m.grass(-58,-52,6);m.grass(56,58,6);m.grass(50,-14,5);
  m.scatter('pine',84,.85,3.2);m.scatter('rock',18,1.5,4);m.scatter('spire',18,1.0,4);m.scatter('grass',22,3.2,5);m.scatter('log',7,1,3)},
};
class Arena{
  constructor(id){this.id=id;this.r=rng(id.length*7919+id.charCodeAt(0)*131);this.polys=[];this.ponds=[];this.bridges=[];this.obs=[];this.boxes=[];this.bushes=[];this.loot=[];this.crates=[];this.decor=[];this.places=[];PLAN[id](this);this.finish()}
  river(p,w){this.polys.push({p,w})} pond(x,z,r){this.ponds.push({x,z,r})}
  bridge(x,z,rot,len,weak=0){this.bridges.push({x,z,rot,hl:len/2+.8,hw:1.75,weak,down:0,shake:0})}
  rock(x,z,r,k='rock'){this.obs.push({x,z,r,k,rot:this.r()*6.28,s:r})}
  grass(x,z,r){for(let i=0;i<Math.ceil(r*r/7);i++){const a=i*2.4,d=Math.sqrt(i/(r*r/7))*(r-1.6);this.bushes.push({x:x+Math.cos(a)*d,z:z+Math.sin(a)*d,r:2.2+this.r()*.5})}this.loot.push({x,z,hid:1})}
  box(x,z,hw,hd,rot,k,h){this.boxes.push({x,z,hw,hd,rot,k,h})}
  wall(cx,cz,rot,x,z,hw,hd,k,h){const c=Math.cos(rot),s=Math.sin(rot);this.box(cx+x*c+z*s,cz-x*s+z*c,hw,hd,rot,k,h)}
  ruin(x,z,big){const r=big?8:5.5,k='ruin',t=.55;for(const[a,b,w,d,h]of[[-r*.55,-r,r*.45,t,2.6],[r*.6,-r,r*.4,t,1.7],[-r,-r*.45,t,r*.5,2.2],[-r,r*.65,t,r*.32,1.3],[r,-r*.3,t,r*.6,2.6],[r*.35,r,r*.62,t,1.9],[0,0,t*1.6,t*1.6,3.4]])this.wall(x,z,.2*this.r(),a,b,w,d,k,h);
    for(const[a,b]of[[-r,r],[r,r],[-r*.4,-r*.4]])this.obs.push({x:x+a,z:z+b,r:.75,k:'pillar',rot:0,s:1});this.loot.push({x:x+2,z:z+2,hid:1},{x:x-3,z:z+2,hid:1},{x:x+3,z:z-3,hid:1});this.crates.push({x:x+r-2.2,z:z-r+2.2},{x:x-r+2.2,z:z+r-2});this.places.push({x,z})}
  hut(x,z,rot){const k='hut',w=3.6,d=3,t=.22;for(const[a,b,p,q]of[[0,-d,w,t],[-w,0,t,d],[w,-.9,t,d-.9],[-w+.9,d,.9,t],[w-.9,d,.9,t]])this.wall(x,z,rot,a,b,p,q,k,2.5);this.decor.push({k:'roof',x,z,rot,s:1,w,d});this.loot.push({x,z,hid:1});this.crates.push({x:x+Math.sin(rot)*(d+2.2)+2,z:z+Math.cos(rot)*(d+2.2)});this.places.push({x,z})}
  cave(x,z,rot){const n=9;for(let i=0;i<n;i++){const a=rot+(i/(n-1)-.5)*4.4,r=6.2;this.obs.push({x:x+Math.sin(a)*r,z:z+Math.cos(a)*r,r:2.1+(i%2)*.3,k:'cave',rot:a,s:2.3})}this.decor.push({k:'caveroof',x:x+Math.sin(rot)*3,z:z+Math.cos(rot)*3,rot,s:1});this.loot.push({x:x+Math.sin(rot)*2.5,z:z+Math.cos(rot)*2.5,hid:1},{x,z,hid:1});this.places.push({x,z})}
  kopje(x,z,r){const n=Math.round(r*1.5);for(let i=0;i<n;i++){const a=i/n*6.28+this.r()*.4;if(i%4===1)continue;this.obs.push({x:x+Math.cos(a)*r*.8,z:z+Math.sin(a)*r*.8,r:1.5+this.r()*.9,k:'rock',rot:a,s:1.9})}this.obs.push({x,z,r:r*.3,k:'rock',rot:1,s:r*.42});this.loot.push({x:x+r*.5,z,hid:1})}
  wreck(x,z,rot){for(const[a,b,w,d,h]of[[-3,0,.4,7,2.6],[3,-2,.4,5,2.2],[0,-7,3,.4,3],[1.6,6.4,1.6,.4,1.6]])this.wall(x,z,rot,a,b,w,d,'wreck',h);this.decor.push({k:'mast',x,z,rot,s:1});this.loot.push({x,z,hid:1},{x:x+1.5,z:z+3,hid:1});this.crates.push({x:x-1,z:z-3},{x:x+1,z:z-4});this.places.push({x,z})}
  fence(x,z,X,Z){const L=Math.hypot(X-x,Z-z);this.box((x+X)/2,(z+Z)/2,L/2,.18,-Math.atan2(Z-z,X-x),'fence',1.1)}
  free(x,z,r){if(!this.inside(x,z,r+1))return false;if(this.waterDist(x,z)<r+.8)return false;for(const b of this.bridges)if(Math.hypot(x-b.x,z-b.z)<b.hl+r+1.6)return false;for(const o of this.obs)if(Math.hypot(x-o.x,z-o.z)<o.r+r+1.5)return false;for(const b of this.boxes)if(Math.hypot(x-b.x,z-b.z)<Math.max(b.hw,b.hd)+r+1.2)return false;for(const p of this.places)if(Math.hypot(x-p.x,z-p.z)<5)return false;return true}
  scatter(k,n,r,gap){const R=this.r;for(let i=0,t=0;i<n&&t<n*30;t++){const x=(R()*2-1)*(HALF-3),z=(R()*2-1)*(HALF-3),s=.8+R()*.5;
      if(k==='grass'){if(!this.free(x,z,1.2)||this.bushes.some(b=>Math.hypot(b.x-x,b.z-z)<gap))continue;this.bushes.push({x,z,r:1.9+R()*.6});i++;continue}
      if(!this.free(x,z,r*s))continue;if([...this.obs,...this.decor].some(o=>o.k===k&&Math.hypot(o.x-x,o.z-z)<gap))continue;
      if(r===0)this.decor.push({k,x,z,rot:R()*6.28,s});else this.obs.push({x,z,r:r*s,k,rot:R()*6.28,s:/rock|basalt/.test(k)?r*s:s,low:k==='log'});i++}}
  inside(x,z,p=0){return this.circle?Math.hypot(x,z)<this.circle-p:Math.abs(x)<HALF-p&&Math.abs(z)<HALF-p}
  waterDist(x,z){let d=99;const w=Math.sin(x*.42+z*.17)*.35+Math.sin(z*.51-x*.23)*.3;for(const r of this.polys)for(let i=0;i<r.p.length-1;i++)d=Math.min(d,segD(x,z,r.p[i],r.p[i+1])-r.w/1.15);for(const p of this.ponds)d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.r);if(this.sea)d=Math.min(d,this.sea-Math.hypot(x,z)+w*1.5);return d+w}
  onBridge(x,z){for(const b of this.bridges){const c=Math.cos(b.rot),s=Math.sin(b.rot),dx=x-b.x,dz=z-b.z,u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<b.hl&&Math.abs(v)<b.hw)return b}return null}
  surface(x,z){const b=this.onBridge(x,z);if(b&&!b.down)return'bridge';return this.waterDist(x,z)<-.35?this.liquid:'ground'}
  finish(){const R=this.r;const G=this.G=6,N=this.N=Math.ceil((HALF*2+24)/G);this.grid=Array.from({length:N*N},()=>[]);
    const put=(o,r)=>{const a=v=>Math.min(N-1,Math.max(0,Math.floor((v+HALF+12)/G)));for(let i=a(o.x-r);i<=a(o.x+r);i++)for(let j=a(o.z-r);j<=a(o.z+r);j++)this.grid[i+j*N].push(o)};
    // plazas must stay open: nothing solid on bridges
    this.obs=this.obs.filter(o=>!this.bridges.some(b=>Math.hypot(o.x-b.x,o.z-b.z)<o.r+b.hl*.9));
    for(const o of this.obs)put(o,o.r+1);for(const b of this.boxes){b.box=1;b.c=Math.cos(b.rot);b.sn=Math.sin(b.rot);put(b,Math.hypot(b.hw,b.hd)+1)}
    this.bg=Array.from({length:N*N},()=>[]);const g=this.grid;this.grid=this.bg;for(const b of this.bushes)put(b,b.r);this.grid=g;
    for(let i=0;i<4000&&this.crates.length<26;i++){const x=(R()*2-1)*66,z=(R()*2-1)*66;if(this.free(x,z,.8)&&!this.crates.some(c=>Math.hypot(c.x-x,c.z-z)<9))this.crates.push({x,z})}
    this.crates=this.crates.filter(c=>!this.blocked(c.x,c.z,.5)&&this.surface(c.x,c.z)==='ground');
    for(let i=0;i<9000&&this.loot.length<92;i++){const x=(R()*2-1)*68,z=(R()*2-1)*68;if(this.free(x,z,.5)&&!this.loot.some(c=>Math.hypot(c.x-x,c.z-z)<7))this.loot.push({x,z})}
    this.loot=this.loot.filter(l=>{for(let i=0;i<40&&(this.blocked(l.x,l.z,.7)||this.surface(l.x,l.z)!=='ground');i++){l.x+=(R()-.5)*2;l.z+=(R()-.5)*2}return!this.blocked(l.x,l.z,.7)});
    this.spawns=[];for(let k=0;k<20;k++){const a=k/20*6.283;let r=k%2?56:42;for(let i=0;i<60;i++){const x=Math.sin(a)*r+(R()-.5)*i*.4,z=Math.cos(a)*r+(R()-.5)*i*.4;if(this.inside(x,z,4)&&!this.blocked(x,z,1)&&this.surface(x,z)==='ground'){this.spawns.push({x,z});break}}}}
  near(x,z){const N=this.N,i=Math.floor((x+HALF+12)/this.G),j=Math.floor((z+HALF+12)/this.G);return i<0||j<0||i>=N||j>=N?[]:this.grid[i+j*N]}
  blocked(x,z,r=0,tall){for(const o of this.near(x,z)){if(tall&&(o.low||o.k==='fence'))continue;if(o.box){const dx=x-o.x,dz=z-o.z,u=Math.abs(dx*o.c-dz*o.sn)-o.hw,v=Math.abs(dx*o.sn+dz*o.c)-o.hd;if(u<r&&v<r)return o}else if(Math.hypot(x-o.x,z-o.z)<o.r+r)return o}return null}
  clear(x,z,X,Z,r=.15){const L=Math.hypot(X-x,Z-z),n=Math.ceil(L/.55);for(let i=1;i<n;i++)if(this.blocked(x+(X-x)*i/n,z+(Z-z)*i/n,r,1))return false;return true}
  inBush(x,z){const N=this.N,i=Math.floor((x+HALF+12)/this.G),j=Math.floor((z+HALF+12)/this.G);for(const b of this.bg[i+j*N]||[])if(Math.hypot(x-b.x,z-b.z)<b.r)return true;return false}
  // push a body out of solid things and keep it in bounds
  resolve(p,r=.55,fly){if(!fly)for(let k=0;k<2;k++)for(const o of this.near(p.x,p.z)){const dx=p.x-o.x,dz=p.z-o.z;if(o.box){let u=dx*o.c-dz*o.sn,v=dx*o.sn+dz*o.c;const cu=Math.min(o.hw,Math.max(-o.hw,u)),cv=Math.min(o.hd,Math.max(-o.hd,v));let eu=u-cu,ev=v-cv,d=Math.hypot(eu,ev);if(d>=r)continue;if(d<1e-5){const pu=o.hw-Math.abs(u),pv=o.hd-Math.abs(v);if(pu<pv){eu=u<0?-1:1;ev=0;u=eu*(o.hw+r)}else{ev=v<0?-1:1;eu=0;v=ev*(o.hd+r)}}else{u=cu+eu/d*r;v=cv+ev/d*r}p.x=o.x+u*o.c+v*o.sn;p.z=o.z-u*o.sn+v*o.c}
      else{const d=Math.hypot(dx,dz),m=o.r+r;if(d<m){const q=d||1;p.x=o.x+(dx||.01)/q*m;p.z=o.z+dz/q*m}}}
    if(this.circle){const d=Math.hypot(p.x,p.z),m=this.circle-1;if(d>m){p.x*=m/d;p.z*=m/d}}else{const m=HALF-1;p.x=Math.min(m,Math.max(-m,p.x));p.z=Math.min(m,Math.max(-m,p.z))}}
  height(x,z){const d=this.waterDist(x,z),g=Math.max(-.24,Math.sin(x*.11)*Math.cos(z*.09)*.32+Math.sin(x*.05+z*.07)*.3);let t=Math.min(1,Math.max(0,(d+1.6)/3.2));t=t*t*(3-2*t);const bed=this.liquid==='ice'?-.12:-1.0;return bed+(g+.1-bed)*t}
}
export const buildMap=id=>new Arena(id);
