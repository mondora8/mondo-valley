// AI opponents: they loot, heal, rotate with the zone, pick fights they can win and use their ability on purpose.
import {WEAPONS,ANIMALS,B,HALF} from './data.js';
const hyp=Math.hypot,C=1.5,N=Math.ceil(HALF*2/C),idx=(x,z)=>{const i=Math.min(N-1,Math.max(0,Math.floor((x+HALF)/C))),j=Math.min(N-1,Math.max(0,Math.floor((z+HALF)/C)));return i+j*N};
const cx=i=>(i%N+.5)*C-HALF,cz=i=>(Math.floor(i/N)+.5)*C-HALF;
function navOf(M){const m=M.map;if(m.nav)return m.nav;const c=new Uint8Array(N*N);for(let i=0;i<N*N;i++){const x=cx(i),z=cz(i);if(!m.inside(x,z,1.4)||m.blocked(x,z,.62)){c[i]=255;continue}const br=m.onBridge(x,z);c[i]=br?1:m.waterDist(x,z)<.3?(m.liquid==='lava'?90:m.liquid==='water'?3:1):1}return m.nav={c,g:new Float32Array(N*N),from:new Int32Array(N*N),seen:new Uint32Array(N*N),run:0}}
export function findPath(M,x,z,X,Z){const n=navOf(M),{c,g,from,seen}=n,s=idx(x,z);let e=idx(X,Z);if(c[e]===255){let b=-1,bd=99;for(let r=1;r<5&&b<0;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const k=e+i+j*N;if(k<0||k>=N*N||c[k]===255)continue;const d=i*i+j*j;if(d<bd){bd=d;b=k}}if(b<0)return null;e=b}
  if(s===e)return[[X,Z]];const run=++n.run,ei=e%N,ej=Math.floor(e/N),h=k=>{const a=Math.abs(k%N-ei),b=Math.abs(Math.floor(k/N)-ej);return Math.max(a,b)+.41*Math.min(a,b)};
  const H=[[h(s),s]],push=(f,k)=>{let i=H.length;H.push([f,k]);while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let a=2*i+1;if(a>=H.length)break;if(a+1<H.length&&H[a+1][0]<H[a][0])a++;if(H[i][0]<=H[a][0])break;[H[a],H[i]]=[H[i],H[a]];i=a}}return t};
  g[s]=0;seen[s]=run;from[s]=-1;let it=0;while(H.length&&it++<5200){const k=pop()[1];if(k===e)break;const ki=k%N,kj=Math.floor(k/N);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const i=ki+a,j=kj+b;if(i<0||j<0||i>=N||j>=N)continue;const q=i+j*N;if(c[q]===255||(a&&b&&(c[k+a]===255||c[k+b*N]===255)))continue;const t=g[k]+(a&&b?1.41:1)*c[q];if(seen[q]!==run||t<g[q]-1e-4){g[q]=t;seen[q]=run;from[q]=k;push(t+h(q),q)}}}
  if(seen[e]!==run)return null;const P=[];for(let k=e;k!==-1&&k!==s;k=from[k])P.push([cx(k),cz(k)]);P.reverse();P[P.length-1]=[X,Z];return P}
const straight=(M,x,z,X,Z)=>{const m=M.map,L=hyp(X-x,Z-z),n=Math.ceil(L/.8);for(let i=1;i<=n;i++){const a=x+(X-x)*i/n,b=z+(Z-z)*i/n;if(m.blocked(a,b,.6)||(m.liquid==='lava'&&m.surface(a,b)==='lava'))return false}return true};
const SKILL={easy:{err:.26,react:.55,think:.42,ag:.55,ab:.35},normal:{err:.15,react:.32,think:.3,ag:.8,ab:.65},hard:{err:.07,react:.16,think:.2,ag:1,ab:1}};
function go(M,p,x,z){const b=p.b;if(b.gx!==undefined&&hyp(b.gx-x,b.gz-z)<1.4&&b.path&&b.pt>0)return;b.gx=x;b.gz=z;b.pt=1.6+M.R()*.5;b.path=straight(M,p.x,p.z,x,z)?[[x,z]]:findPath(M,p.x,p.z,x,z);b.pi=0}
export function weaponValue(w){if(!w)return .6;const v={club:2,hammer:2.6,spear:2.5,blades:2.5,bow:3.1,slingshot:2.5,shotgun:3.1,blaster:3.3,bomb:2.7}[w.w];return v+w.tier*.7-(WEAPONS[w.w].mag&&!w.mag&&!w.res?2.5:0)}
export function botThink(M,p,dt){const S=SKILL[M.o.skill]||SKILL.normal,R=M.R,b=p.b??={t:R()*.4,sd:R()<.5?1:-1,st:0,alert:-1,pt:0,ang:p.aim,seen:0,tgt:null,path:null,pi:0,stuck:0,lx:p.x,lz:p.z,brave:.75+R()*.5},z=M.zone,m=M.map;b.t-=dt;b.st-=dt;b.pt-=dt;let but=0;
  if(b.t<=0){b.t=S.think*(.8+R()*.4);
    // who can I actually see?
    let best=null,bs=1e9,threat=0;for(const q of M.foes(p)){if(q.down&&M.ps.some(m=>m.team===q.team&&!m.dead&&!m.down&&hyp(m.x-q.x,m.z-q.z)<22))continue;const d=hyp(q.x-p.x,q.z-p.z);if(d>21||!M.canSee(p,q))continue;if(d<13)threat++;const s=d+q.hp*.05-(q.i===b.alert?5:0)-(q===b.tgt?3:0)+(q.fly?6:0);if(s<bs){bs=s;best=q}}
    if(best!==b.tgt)b.seen=0;b.tgt=best;b.threat=threat;const hp=p.hp/p.max,td=best?hyp(best.x-p.x,best.z-p.z):99;
    // keep the better weapon for the distance in hand
    const val=(w)=>{if(!w)return 0;const W=WEAPONS[w.w];if(W.mag&&!w.mag&&!w.res)return-1;let v=weaponValue(w);if(best){if(W.melee)v+=td<3.6?1.4:-1.6;else if(w.w==='shotgun')v+=td<7?1.5:-1.5;else v+=td>4?1:-.4}return v},o=1-p.cur;if(p.w[o]&&val(p.w[o])>val(p.w[p.cur])+.5&&p.rl<=0)but|=o?B.W2:B.W1;
    const wt=p.w[p.cur],W=M.wp(p),dz=hyp(p.x-z.x,p.z-z.z),dn=hyp(p.x-z.tx,p.z-z.tz),late=!M.practice&&(dz>z.r-3||(dn>z.tr-2&&(z.st===1||z.left<dn-z.tr+4)));
    const mate=M.mode.team>1?M.ps.find(q=>q.team===p.team&&q!==p&&!q.dead&&q.down):null,lead=M.mode.team>1?M.ps.find(q=>q.team===p.team&&q!==p&&!q.dead&&!q.bot)||M.ps.find(q=>q.team===p.team&&q!==p&&!q.dead&&q.i<p.i):null;
    b.mode='roam';let gx,gz;
    if(late){b.mode='zone';const d=dn||1,r=Math.max(0,z.tr*.55);gx=z.tx+(p.x-z.tx)/d*r;gz=z.tz+(p.z-z.tz)/d*r}
    else if(mate&&hyp(mate.x-p.x,mate.z-p.z)<28&&!(best&&td<7)){b.mode='revive';gx=mate.x+.8;gz=mate.z}
    else if(best&&hp<.34/b.brave&&hp<best.hp/best.max&&!(best.down)){b.mode='flee';let bx=0,bz=0,bv=-1e9;for(let i=0;i<9;i++){const a=i/9*6.28,x=p.x+Math.sin(a)*11,y=p.z+Math.cos(a)*11;if(!m.inside(x,y,3)||m.blocked(x,y,1))continue;const v=hyp(x-best.x,y-best.z)-(M.practice?0:Math.max(0,hyp(x-z.x,y-z.z)-z.r+2)*4)+(m.inBush(x,y)?5:0)+(m.clear(best.x,best.z,x,y)?0:5);if(v>bv){bv=v;bx=x;bz=y}}gx=bx;gz=bz}
    else if(best&&(td<6.5||((wt&&weaponValue(wt)>1.5)&&(b.brave>1.02||best.i===b.alert||td<9||M.time>130)&&S.ag*b.brave>.45))){b.mode='fight'}
    if(b.mode==='roam'||(b.mode==='fight'&&!wt&&td>5)){let it=null,iv=.02;for(const q of M.items.values()){const d=hyp(q.x-p.x,q.z-p.z);if(d>34||q.stay||q.id===b.bad||(!M.practice&&hyp(q.x-z.tx,q.z-z.tz)>Math.max(z.tr,z.st?0:z.r*.8)))continue;let v=0;if(q.k==='w'){const e=!p.w[0]||!p.w[1],me=Math.min(weaponValue(p.w[0]),weaponValue(p.w[1])),g=weaponValue(q)-me;v=e?(p.w[0]||p.w[1]?1.6:4):g>.6?g:0}else v={small:hp<.8?2.4:p.heal[0]<3?.8:0,large:p.heal[1]<3?hp<.7?3:1.4:0,ammo:p.w.some(w=>w&&WEAPONS[w.w].mag&&w.res<WEAPONS[w.w].mag)?2:.0,shield:p.shield<30?2:0,speed:.5,damage:.8,energy:p.ab>6?1:0}[q.k];v/=d+4;if(v>iv){iv=v;it=q}}
      let cr=null;if(!it||iv<.12)for(const c of M.crates){const d=hyp(c.x-p.x,c.z-p.z);if(d<22&&(M.practice||hyp(c.x-z.tx,c.z-z.tz)<z.tr)&&1.2/(d+4)>iv){iv=1.2/(d+4);cr=c;it=null}}b.crate=cr;b.item=it;
      if(cr){gx=cr.x;gz=cr.z;b.mode='crate'}else if(it){gx=it.x;gz=it.z;b.mode='loot'}
      else if(lead&&hyp(lead.x-p.x,lead.z-p.z)>8){gx=lead.x+(R()-.5)*5;gz=lead.z+(R()-.5)*5}
      else if(!b.path||b.pi>=b.path.length){for(let i=0;i<12;i++){const l=m.loot[Math.floor(R()*m.loot.length)];gx=l.x;gz=l.z;if(M.practice?hyp(l.x-p.x,l.z-p.z)<30:hyp(l.x-z.tx,l.z-z.tz)<Math.max(4,z.tr*.85))break}if(!M.practice&&hyp(gx-z.tx,gz-z.tz)>z.tr){const a=R()*6.28,r=z.tr*.6*R();gx=z.tx+Math.cos(a)*r;gz=z.tz+Math.sin(a)*r}}}
    if(p.nearItem&&!best){const it=M.items.get(p.nearItem);if(it&&weaponValue(it)>weaponValue(p.w[p.cur])+.6)but|=B.PICK;else if(it&&b.item===it)b.bad=it.id}
    // healing when it is safe enough
    if(hp<.7&&(p.heal[0]||p.heal[1])&&p.chan<=0&&(td>10||b.mode==='flee'&&td>7||(best&&!m.clear(p.x,p.z,best.x,best.z))))but|=B.HEAL;
    if(gx!==undefined)go(M,p,gx,gz);else if(b.mode==='fight'){const rg=W.melee?W.range*.7:W.lob?7:W.range*.62;if(!straight(M,p.x,p.z,best.x,best.z)||(W.melee&&td>rg))go(M,p,best.x,best.z);else b.path=null;b.rg=rg}
    b.but=but;
    // ability, used for a reason
    if(p.ab<=0&&p.act<=0&&R()<S.ab){const a=p.animal,c=best&&m.clear(p.x,p.z,best.x,best.z);let u=0;if(a==='lion')u=best&&td<6.5&&(threat>1||hp<.6||R()<.4);if(a==='gorilla')u=td<4.6;if(a==='hippo')u=td<3.8;if(a==='fox')u=b.mode==='flee'||(b.mode==='fight'&&td>7&&td<16);if(a==='croc')u=b.mode==='flee'||(best&&hp<.7);if(a==='elephant'||a==='rhino')u=c&&td<12&&td>2.5;if(a==='cheetah')u=b.mode==='flee'||b.mode==='zone'&&dz>z.r||(b.mode==='fight'&&td<9);if(a==='hyena')u=td<5;if(a==='zebra')u=best&&td<12&&hp<.8;if(a==='leopard')u=(best&&td<9.5&&td>3)||b.mode==='flee';if(a==='eagle')u=b.mode==='flee'||(b.mode==='zone'&&dz>z.r+4);if(u)b.but|=B.ABILITY}
  }else b.but&=~(B.W1|B.W2|B.PICK|B.HEAL|B.ABILITY);
  but=b.but||0;let mx=0,mz=0;const t=b.tgt;
  // dodge falling rocks and blasts
  for(const h of[...M.haz,...M.bombs.map(q=>({x:q.tx,z:q.tz,r:q.r,t:q.t}))]){const dx=p.x-h.x,dz=p.z-h.z,d=hyp(dx,dz);if(d<h.r+1&&h.t<1.4){mx+=dx/(d||1)*2.5;mz+=dz/(d||1)*2.5;if(h.t<.5&&S.ag>.7&&p.dc<=0&&R()<.1)but|=B.DASH}}
  if(b.path&&b.pi<b.path.length){while(b.pi<b.path.length-1&&hyp(b.path[b.pi][0]-p.x,b.path[b.pi][1]-p.z)<1.15)b.pi++;const[x,y]=b.path[b.pi],d=hyp(x-p.x,y-p.z);if(d<.7)b.pi++;else{mx+=(x-p.x)/d;mz+=(y-p.z)/d}}
  let aim=mx||mz?Math.atan2(mx,mz):p.aim,rr=1;
  if(t&&!t.dead&&M.canSee(p,t)){const W=M.wp(p),dx=t.x-p.x,dz=t.z-p.z,d=hyp(dx,dz)||1e-3;b.seen+=dt;const lead=W.speed?d/W.speed:W.lob?.6:.1;b.er=(b.er||0)*.95+(R()-.5)*S.err*.35;const want=Math.atan2(dx+(t.vx||0)*lead*.8,dz+(t.vz||0)*lead*.8)+b.er;
    if(b.mode==='fight'||d<5||(b.mode==='flee'&&R()<.6)||b.mode==='zone'){aim=want;rr=W.lob?Math.min(1,d/W.lob):1;const los=m.clear(p.x,p.z,t.x,t.z);if(b.seen>S.react&&los&&d<(W.melee?W.range+.4:W.lob?W.lob+1:W.range*.95)){but|=B.ATTACK;if(p.pcd<=0&&R()<.03*S.ag)but|=B.POWER}
      if(b.mode==='fight'&&!b.path){if(b.st<=0){b.st=.6+R()*1.1;if(R()<.5)b.sd=-b.sd}const k=d>b.rg+1?1:d<b.rg-1.5?-1:0;mx+=dx/d*k+dz/d*b.sd*.75;mz+=dz/d*k-dx/d*b.sd*.75;const nx=p.x+mx*1.6,nz=p.z+mz*1.6;if(m.blocked(nx,nz,.6)||m.surface(nx,nz)==='lava'||(!M.practice&&hyp(nx-M.zone.x,nz-M.zone.z)>M.zone.r-1)){b.sd=-b.sd;mx=-mx*.4;mz=-mz*.4}if(S.ag>.7&&p.dc<=0&&R()<.012)but|=B.DASH}}}
  else if(b.mode==='crate'&&b.crate&&M.crates.includes(b.crate)){const d=hyp(b.crate.x-p.x,b.crate.z-p.z);if(d<2.4){aim=Math.atan2(b.crate.x-p.x,b.crate.z-p.z);but|=B.ATTACK;if(d<1.5){mx=mz=0}}}
  if(b.mode==='revive'&&hyp(b.gx-p.x,b.gz-p.z)<1.6){mx=mz=0;but&=~3}
  if(p.chan>0)but&=~3;
  // unstick
  b.sk=(b.sk||0)+dt;if(b.sk>1){if((mx||mz)&&hyp(p.x-b.lx,p.z-b.lz)<.5){b.pt=0;b.gx=undefined;b.path=null;b.jx=(R()-.5)*2;b.jz=(R()-.5)*2;b.jt=.5;if(b.item)b.bad=b.item.id}b.sk=0;b.lx=p.x;b.lz=p.z}if(b.jt>0){b.jt-=dt;mx=b.jx;mz=b.jz}
  const da=Math.atan2(Math.sin(aim-b.ang),Math.cos(aim-b.ang)),mt=(M.o.skill==='hard'?13:M.o.skill==='easy'?6:9)*dt;b.ang+=Math.min(mt,Math.max(-mt,da));p.inp={mx,mz,a:b.ang,b:but,s:0,r:rr}}
