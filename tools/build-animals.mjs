// Sculpts the 12 animals from smooth-blended distance fields into single skinned meshes.
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
const V=(x,y,z)=>[x,y,z], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const BONES=['hips','chest','head','jaw','earL','earR','tail1','tail2','tail3','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','trunk1','trunk2','trunk3'];
const PARENT={hips:null,chest:'hips',head:'chest',jaw:'head',earL:'head',earR:'head',tail1:'hips',tail2:'tail1',tail3:'tail2',armL:'chest',foreL:'armL',handL:'foreL',armR:'chest',foreR:'armR',handR:'foreR',legL:'hips',shinL:'legL',footL:'shinL',legR:'hips',shinR:'legR',footR:'shinR',trunk1:'head',trunk2:'trunk1',trunk3:'trunk2'};

function rotInv(r){ // inverse euler XYZ matrix rows
  const [a,b,c]=r,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
  const m=[[cb*cc,-cb*sc,sb],[ca*sc+cc*sa*sb,ca*cc-sa*sb*sc,-cb*sa],[sa*sc-ca*cc*sb,cc*sa+ca*sb*sc,ca*cb]];
  return [[m[0][0],m[1][0],m[2][0]],[m[0][1],m[1][1],m[2][1]],[m[0][2],m[1][2],m[2][2]]];
}
class Sculpt{
  constructor(){this.p=[];this.j={}}
  add(o){this.p.push(o);if(o.m){const q={...o,m:0,bone:o.bone.replace(/L$/,'R')};
    if(o.t==='e'){q.c=[-o.c[0],o.c[1],o.c[2]];if(o.rot)q.rot=[o.rot[0],-o.rot[1],-o.rot[2]]}
    else{q.a=[-o.a[0],o.a[1],o.a[2]];q.b=[-o.b[0],o.b[1],o.b[2]]}this.p.push(q)}return this}
  // ellipsoid / tapered capsule. opts: m mirror, k blend, fur, pat, gloss, op ('add','cut','paint'), soft
  E(bone,c,r,col,o={}){return this.add({t:'e',bone,c,r,col:hex(col),k:.05,fur:1,pat:1,gloss:0,op:'add',...o})}
  C(bone,a,b,r1,r2,col,o={}){return this.add({t:'c',bone,a,b,r1,r2,col:hex(col),k:.05,fur:1,pat:1,gloss:0,op:'add',...o})}
}
function dist(q,x,y,z){
  if(q.t==='e'){let dx=x-q.c[0],dy=y-q.c[1],dz=z-q.c[2];
    if(q.rot){const m=q._m||(q._m=rotInv(q.rot));const a=m[0][0]*dx+m[0][1]*dy+m[0][2]*dz,b=m[1][0]*dx+m[1][1]*dy+m[1][2]*dz,c=m[2][0]*dx+m[2][1]*dy+m[2][2]*dz;dx=a;dy=b;dz=c}
    const [a,b,c]=q.r,k0=Math.hypot(dx/a,dy/b,dz/c),k1=Math.hypot(dx/(a*a),dy/(b*b),dz/(c*c));
    return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1}
  const a=q.a,b=q.b,bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];
  const h=Math.min(1,Math.max(0,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz||1)));
  return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-(q.r1+(q.r2-q.r1)*h);
}
function field(P,x,y,z){let d=9;
  for(const q of P){if(q.op==='paint')continue;const e=dist(q,x,y,z),k=q.k;
    if(q.op==='cut'){const h=Math.max(k-Math.abs(-e-d),0)/k;d=Math.max(d,-e)+h*h*k*.25}
    else if(e-d<k){const h=Math.max(k-Math.abs(e-d),0)/k;d=Math.min(d,e)-h*h*k*.25}}
  return d}

// ---------- shared body --------------------------------------------------------------
function body(S,o){
  const {main,belly,paw=main,b=1,c=1,a=1,l=1,arm=.098,leg=.12,neck=1,claw=0x2a2420,pat=1,fur=1,hand=1,foot=1,limb=main}=o, G={fur,pat};
  const sx=.27*c, sh=V(sx,1.12,-.01), el=V(sx+.2*a,.9,-.02), wr=V(sx+.29*a,.68,.1);
  const hp=V(.15*b,.6,0), kn=V(.19*b,.34,.05), an=V(.2*b,.12,0);
  S.E('hips',V(0,.64,-.01),V(.25*b,.2,.21*b),main,G).E('hips',V(0,.8,.03),V(.27*b,.23,.24*b),main,G);
  S.E('chest',V(0,1.05,0),V(.29*c,.23,.22*c),main,G).C('chest',V(0,1.16,-.01),V(0,1.36,.03),.16*neck,.15*neck,main,G);
  S.E('chest',V(sx*.96,1.13,-.01),V(arm*1.35,arm*1.3,arm*1.3),limb,{...G,m:1});
  S.C('armL',sh,el,arm*1.14,arm,limb,{...G,m:1}).C('foreL',el,wr,arm*1.02,arm*.95,limb,{...G,m:1});
  S.E('handL',V(wr[0]+.01,wr[1]-.07,wr[2]+.03),V(arm*1.08*hand,arm*1.05*hand,arm*1.1*hand),paw,{m:1,fur:fur*.5,pat:0});
  for(let i=-1;i<2;i++)S.C('handL',V(wr[0]+i*.045*hand,wr[1]-.1,wr[2]+.07),V(wr[0]+i*.05*hand,wr[1]-.16,wr[2]+.11),.036*hand,.03*hand,paw,{m:1,fur:.3,pat:0,k:.02});
  S.C('handL',V(wr[0]-.06*hand,wr[1]-.05,wr[2]+.05),V(wr[0]-.09*hand,wr[1]-.09,wr[2]+.12),.034*hand,.028*hand,paw,{m:1,fur:.3,pat:0,k:.02});
  S.C('legL',hp,kn,leg*1.28,leg,limb,{...G,m:1,k:.07}).C('shinL',kn,an,leg,leg*.82,limb,{...G,m:1});
  S.E('footL',V(an[0],.075,.07),V(.1*foot,.075,.17*foot),paw,{m:1,fur:fur*.5,pat:0});
  if(!o.hoof)for(let i=-1;i<2;i++)S.E('footL',V(an[0]+i*.062*foot,.05,.07+.16*foot-Math.abs(i)*.02),V(.04*foot,.045,.05*foot),paw,{m:1,fur:.3,pat:0,k:.02}).E('footL',V(an[0]+i*.064*foot,.04,.07+.205*foot-Math.abs(i)*.02),V(.016,.016,.028),claw,{m:1,fur:0,pat:0,gloss:1,k:.008});
  if(belly!=null)S.E('chest',V(0,.93,.2*Math.max(b,c)),V(.19*b,.31,.14),belly,{op:'paint',soft:.05,pat:0});
  Object.assign(S.j,{hips:V(0,.66,0),chest:V(0,.92,0),head:V(0,1.33,.02),armL:sh,foreL:el,handL:wr,legL:hp,shinL:kn,footL:an});
}
const H=(s=1,y=1.56,z=.08)=>(x,Y,Z)=>V(x*s,y+Y*s,z+Z*s);
const R=(s,a,b,c)=>V(a*s,b*s,c*s);
const DK=0x231a18;
function tail(S,pts,r1,r2,col,o={}){const n=pts.length-1;S.j.tail1=pts[0];S.j.tail2=pts[Math.round(n/3)]||pts[0];S.j.tail3=pts[Math.round(2*n/3)]||pts[0];
  for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n;S.C('tail'+(1+Math.min(2,Math.floor(i/n*3))),pts[i],pts[i+1],r1+(r2-r1)*t,r1+(r2-r1)*u,col,o)}}
function mouth(S,h,s,w,y,z,curve=.025,col=0x3a1c1c){const n=6;for(let i=0;i<n;i++){const f=t=>{const u=t*2-1;return h(u*w,y+curve*u*u,z-Math.abs(u)**2*w*.55)};S.C('head',f(i/n),f((i+1)/n),.011*s,.011*s,col,{op:'cut',k:.008,fur:0,pat:0})}}
const nose=(S,h,s,y,z,w,col=DK)=>S.E('head',h(0,y,z),R(s,w,w*.62,w*.6),col,{fur:0,pat:0,gloss:1,k:.012});
function ears(S,h,s,x,y,z,r,col,inner,rot=[0,0,-.35],o={}){S.E('earL',h(x,y,z),R(s,...r),col,{m:1,rot,k:.03,pat:0,...o});
  S.E('earL',h(x*1.0,y-.005,z+r[2]*.95),R(s,r[0]*.62,r[1]*.68,r[2]*.6),inner,{m:1,rot,op:'paint',soft:.015,pat:0,fur:.3});S.j.earL=h(x*.92,y-r[1]*.8,z)}

// ---------- species --------------------------------------------------------------------
const A={
lion(S){const m=0xe0a04a,mane=0x8c4a1e,s=1.02,h=H(s,1.58,.1);
  body(S,{main:m,belly:0xf6dba8,b:1.05,c:1.18,arm:.112,paw:0xeab766,neck:1.1});
  S.E('head',h(0,0,0),R(s,.27,.26,.26),m).E('head',h(.085,-.085,.215),R(s,.1,.085,.11),0xf8e6c4,{m:1,k:.03,pat:0,fur:.3}).E('head',h(0,.02,.2),R(s,.075,.09,.15),0xe8b05c,{k:.06});
  S.E('jaw',h(0,-.18,.17),R(s,.1,.065,.11),0xf8e6c4,{k:.035,pat:0,fur:.3});nose(S,h,s,.0,.335,.062,0x6b3027);mouth(S,h,s,.12,-.135,.325);
  for(let i=0;i<14;i++){const t=i/14*Math.PI*2,x=Math.cos(t),y=Math.sin(t);S.E('head',h(x*.3,y*.31+.01,-.07+(i%2)*.03),R(s,.13,.13,.13),i%2?mane:0xa65a24,{fur:3.2,pat:0,k:.045})}
  for(let i=0;i<9;i++){const t=i/9*Math.PI*2;S.E('head',h(Math.cos(t)*.24,Math.sin(t)*.26,-.2),R(s,.17,.17,.15),0x6e3614,{fur:3.2,pat:0,k:.05})}
  S.E('chest',V(0,1.18,.12),V(.25,.2,.16),mane,{fur:3,pat:0}).E('chest',V(0,1.03,.2),V(.13,.17,.09),0xa65a24,{fur:3,pat:0}).E('chest',V(0,1.18,-.13),V(.28,.24,.15),0x6e3614,{fur:3,pat:0});
  ears(S,h,s,.23,.27,.02,[.085,.09,.05],m,0x7a3f24);S.E('head',h(.11,.115,.2),R(s,.075,.03,.05),0xb8742c,{m:1,k:.03});
  tail(S,[V(0,.62,-.2),V(0,.55,-.38),V(0,.58,-.55),V(0,.7,-.68),V(0,.85,-.74)],.05,.036,m);S.E('tail3',V(0,.92,-.75),V(.09,.13,.09),mane,{fur:2.5,pat:0});
  return{eye:[...h(.112,.065,.215),.062*s],iris:0xd98a16,lid:m,hat:h(0,.36,-.02),gl:h(0,.06,.27),hw:.27,ey:.1}},
gorilla(S){const m=0x3a3f4c,f=0x7d6f6e,s=1,h=H(s,1.52,.14);
  body(S,{main:m,belly:0x59606e,b:1.2,c:1.5,a:1.25,arm:.15,leg:.135,paw:0x2b2c34,hand:.98,foot:1.15,neck:1.4});
  S.E('chest',V(0,1.0,-.19),V(.32,.24,.08),0xaab2bd,{op:'paint',soft:.06,pat:0});
  S.E('chest',V(.13,1.07,.2),V(.14,.11,.08),0x6b6466,{m:1,fur:.2,k:.04});
  S.E('head',h(0,.03,-.02),R(s,.26,.26,.25),m).E('head',h(0,.24,-.07),R(s,.14,.15,.18),m,{k:.09,fur:1.5});
  S.E('head',h(0,.01,.14),R(s,.2,.17,.12),f,{fur:0,k:.04}).E('head',h(0,-.12,.2),R(s,.165,.12,.13),0x8b7c79,{fur:0,k:.05}).E('jaw',h(0,-.21,.17),R(s,.13,.06,.11),0x8b7c79,{fur:0,k:.04});
  S.C('head',h(-.13,.115,.215),h(.13,.115,.215),.05,.05,0x4c4549,{fur:0,k:.05});
  S.E('head',h(0,-.045,.315),R(s,.085,.045,.04),0x3a3234,{fur:0,k:.025,gloss:1}).E('head',h(.035,-.045,.35),R(s,.017,.014,.014),0x120c0c,{m:1,op:'cut',k:.01,fur:0});mouth(S,h,s,.13,-.165,.31,.02);
  ears(S,h,s,.265,.03,-.02,[.04,.065,.045],f,0x5d5150,[0,0,-.1],{fur:0});
  tail(S,[V(0,.62,-.2),V(0,.6,-.22)],.05,.04,m);
  return{eye:[...h(.09,.045,.235),.045*s],iris:0x8a4b1c,lid:0x4c4549,hat:h(0,.37,-.06),gl:h(0,.045,.27),hw:.25,ey:.09}},
fox(S){const m=0xe8682a,w=0xfff3e4,b=0x2c2026,s=1.02,h=H(s,1.52,.08);
  body(S,{main:m,belly:w,b:.86,c:.86,arm:.078,leg:.095,paw:b,neck:.85,limb:m});
  S.C('foreL',V(.42,.82,.03),V(.53,.68,.1),.08,.078,b,{m:1,op:'paint',soft:.03}).E('shinL',V(.17,.2,.02),V(.13,.12,.13),b,{m:1,op:'paint',soft:.03});
  S.E('head',h(0,0,0),R(s,.27,.235,.235),m).E('head',h(.19,-.07,.03),R(s,.13,.12,.12),w,{m:1,fur:2.4,k:.06}).C('head',h(0,-.06,.17),h(0,-.075,.37),.105*s,.045*s,m,{k:.07});
  S.E('head',h(.07,-.1,.25),R(s,.075,.06,.15),w,{m:1,op:'paint',soft:.02,fur:.3}).E('head',h(0,-.16,.2),R(s,.16,.08,.22),w,{op:'paint',soft:.02,fur:.3}).E('jaw',h(0,-.13,.22),R(s,.065,.035,.12),w,{k:.03,fur:.3});
  nose(S,h,s,-.055,.41,.042);mouth(S,h,s,.075,-.115,.36,.02);
  S.C('earL',h(.155,.16,-.02),h(.215,.41,-.03),.095*s,.022*s,m,{m:1,k:.03}).C('earL',h(.16,.19,.06),h(.208,.35,.02),.05*s,.015*s,0xffdcc4,{m:1,op:'paint',soft:.012}).E('earL',h(.222,.4,-.03),R(s,.05,.07,.05),b,{m:1,op:'paint',soft:.02});S.j.earL=h(.16,.16,-.02);
  tail(S,[V(0,.62,-.16),V(0,.6,-.34),V(0,.68,-.52),V(0,.84,-.66),V(0,1.02,-.72)],.07,.15,m,{fur:2.6,k:.08});S.C('tail3',V(0,1.05,-.72),V(0,1.2,-.7),.14,.04,w,{fur:2.6,k:.06});
  return{eye:[...h(.108,.035,.195),.056*s],iris:0x4fae3a,lid:m,hat:h(0,.24,-.02),gl:h(0,.03,.235),hw:.25,ey:.1}},
elephant(S){const m=0x8d9bb0,i=0xd9a0a8,s=1.12,h=H(s,1.6,.06);
  body(S,{main:m,belly:0xa9b5c6,b:1.42,c:1.32,arm:.135,leg:.165,paw:0x7e8ca2,fur:0,foot:1.2,hand:1.1,claw:0xe9e2d2,neck:1.3});
  S.E('head',h(0,.02,0),R(s,.27,.27,.26),m,{fur:0}).E('head',h(.09,.17,.02),R(s,.14,.13,.16),m,{m:1,fur:0,k:.07}).E('head',h(.12,-.1,.12),R(s,.12,.1,.12),m,{m:1,fur:0,k:.06});
  const t=[h(0,-.02,.2),h(0,-.12,.36),h(0,-.26,.42),h(0,-.4,.42),h(0,-.51,.46),h(0,-.53,.55)];S.j.trunk1=t[0];S.j.trunk2=t[2];S.j.trunk3=t[4];
  [['trunk1',.125,.11],['trunk1',.11,.095],['trunk2',.095,.082],['trunk2',.082,.072],['trunk3',.072,.068]].forEach(([b,r,q],k)=>S.C(b,t[k],t[k+1],r*s,q*s,m,{fur:0,k:.03}));
  for(let k=0;k<9;k++){const u=k/8*4,a=Math.floor(Math.min(3,u)),p=mix(t[a],t[a+1],u-a),b=a<2?'trunk1':a<4?'trunk2':'trunk3';S.E(b,V(p[0],p[1],p[2]+.03),R(s,.13-k*.006,.012,.13-k*.004),0x6f7d93,{op:'paint',soft:.012,fur:0,rot:[a<1?-.6:.2,0,0]})}
  S.E('trunk3',h(0,-.53,.61),R(s,.035,.03,.03),0x4b4450,{op:'cut',k:.02,fur:0});
  S.E('earL',h(.42,.03,-.06),R(s,.24,.29,.035),m,{m:1,fur:0,k:.05,rot:[0,.35,-.12]}).E('earL',h(.43,.02,-.01),R(s,.17,.22,.05),i,{m:1,op:'paint',soft:.04,fur:0,rot:[0,.35,-.12]});S.j.earL=h(.24,.06,-.03);
  for(let k=0;k<4;k++)S.C('head',h(.13+k*.012,-.13-k*.04,.2+k*.055),h(.142+k*.012,-.17-k*.035,.255+k*.055),(.04-k*.007)*s,(.034-k*.007)*s,0xfff6e0,{m:1,fur:0,gloss:1,k:.012});
  S.E('jaw',h(0,-.21,.14),R(s,.11,.07,.12),m,{fur:0});
  tail(S,[V(0,.66,-.3),V(0,.55,-.42),V(0,.42,-.46),V(0,.32,-.46)],.035,.02,m,{fur:0});S.E('tail3',V(0,.27,-.46),V(.045,.07,.045),0x3c4250,{fur:2});
  return{eye:[...h(.135,.05,.21),.047*s],iris:0x7a4a22,lid:m,hat:h(0,.29,.02),gl:h(0,.05,.25),hw:.26,ey:.13}},
cheetah(S){const m=0xf2bd5a,w=0xfff2d8,s=.96,h=H(s,1.56,.07);
  body(S,{main:m,belly:w,b:.82,c:.9,arm:.077,leg:.1,paw:0xf9dd9c,neck:.85});
  S.E('head',h(0,.01,0),R(s,.25,.24,.24),m).E('head',h(.07,-.085,.2),R(s,.082,.07,.09),w,{m:1,k:.03,pat:0,fur:.3}).E('head',h(0,-.01,.17),R(s,.07,.075,.12),m,{k:.06,pat:0}).E('jaw',h(0,-.16,.16),R(s,.08,.05,.09),w,{k:.03,pat:0,fur:.3});
  nose(S,h,s,-.02,.29,.048);mouth(S,h,s,.09,-.12,.285);
  S.C('head',h(.062,.03,.25),h(.078,-.07,.3),.014,.013,DK,{m:1,op:'paint',soft:.012,pat:0}).C('head',h(.078,-.07,.27),h(.12,-.15,.2),.013,.01,DK,{m:1,op:'paint',soft:.012,pat:0});
  ears(S,h,s,.19,.22,-.01,[.075,.07,.04],m,0x3a2a20,[0,0,-.45]);
  tail(S,[V(0,.62,-.16),V(0,.52,-.36),V(0,.52,-.56),V(0,.62,-.76),V(0,.8,-.9),V(0,.96,-.94)],.05,.042,m);S.E('tail3',V(0,1.0,-.94),V(.06,.07,.06),w,{pat:0}).E('tail3',V(0,.9,-.93),V(.08,.03,.08),DK,{op:'paint',soft:.01,pat:0});
  return{eye:[...h(.1,.05,.2),.055*s],iris:0xe08a12,lid:m,hat:h(0,.25,-.02),gl:h(0,.05,.23),hw:.24,ey:.1}},
croc(S){const m=0x5a9a3c,b=0xe9e3a6,d=0x3c6f2e,s=1.02,h=H(s,1.48,.06);
  body(S,{main:m,belly:b,b:1.1,c:1.05,arm:.1,leg:.125,paw:0x4c8635,fur:0,claw:0xf4ecd2,neck:1.15});
  S.E('head',h(0,.03,-.01),R(s,.24,.19,.23),m,{fur:0}).E('head',h(.12,.17,.05),R(s,.09,.09,.1),m,{m:1,fur:0,k:.05});
  S.C('head',h(0,.0,.12),h(0,-.03,.56),.165*s,.1*s,m,{fur:0,k:.08}).E('head',h(.055,.045,.6),R(s,.05,.045,.055),m,{m:1,fur:0,k:.04}).E('head',h(.052,.082,.625),R(s,.018,.016,.02),DK,{m:1,op:'cut',k:.01,fur:0});
  S.C('jaw',h(0,-.12,.08),h(0,-.145,.53),.13*s,.085*s,b,{fur:0,k:.025});
  for(let i=0;i<7;i++){const z=.2+i*.062,x=.137-i*.0085;S.C('head',h(x,-.07,z),h(x+.004,-.12,z+.004),.019*s,.005,0xfffbe8,{m:1,fur:0,gloss:1,k:.006})}
  for(let i=0;i<8;i++){const y=1.34-i*.095,z=-.17-Math.sin(i/8*3)*.08;S.C(y>.92?'chest':'hips',V(.075,y,z),V(.085,y+.02,z-.065),.045,.012,d,{m:1,fur:0,k:.02})}
  const t=[V(0,.64,-.16),V(0,.5,-.4),V(0,.34,-.64),V(0,.24,-.9),V(0,.22,-1.14),V(0,.3,-1.34)];tail(S,t,.19,.035,m,{fur:0,k:.08});
  for(let i=0;i<9;i++){const u=.4+i/9*4.2,a=Math.floor(u),p=mix(t[a],t[a+1],u-a),r=.19-.155*u/5;S.C('tail'+(1+Math.min(2,Math.floor(u/5*3))),V(0,p[1]+r*.8,p[2]-.02),V(0,p[1]+r+.06,p[2]-.06),.04,.01,d,{fur:0,k:.02})}
  S.E('head',h(0,.13,.0),R(s,.2,.1,.24),d,{op:'paint',soft:.08,fur:0});
  return{eye:[...h(.125,.195,.105),.056*s],iris:0xf2c21a,slit:1,lid:m,hat:h(0,.24,-.06),gl:h(0,.19,.15),hw:.22,ey:.12}},
rhino(S){const m=0x9a9488,d=0x7f796e,s=1.08,h=H(s,1.52,.1);
  body(S,{main:m,belly:0xb1ab9d,b:1.32,c:1.36,arm:.135,leg:.155,paw:d,fur:0,foot:1.15,hand:1.1,claw:0xd9d0bd,neck:1.4});
  S.E('head',h(0,.02,-.02),R(s,.25,.23,.24),m,{fur:0}).C('head',h(0,-.03,.12),h(0,-.1,.36),.18*s,.135*s,m,{fur:0,k:.08}).E('jaw',h(0,-.2,.26),R(s,.12,.06,.14),d,{fur:0,k:.03});
  S.C('head',h(0,.02,.4),h(0,.16,.49),.085*s,.055*s,0xe9dcc0,{fur:0,gloss:1,k:.03}).C('head',h(0,.16,.49),h(0,.34,.5),.055*s,.012*s,0xf7eed8,{fur:0,gloss:1,k:.02}).C('head',h(0,.1,.25),h(0,.23,.28),.055*s,.014*s,0xe9dcc0,{fur:0,gloss:1,k:.02});
  S.E('head',h(.075,-.09,.47),R(s,.022,.018,.02),0x4a443e,{m:1,op:'cut',k:.012,fur:0});mouth(S,h,s,.13,-.165,.46,.015);
  S.C('earL',h(.17,.18,-.05),h(.22,.34,-.05),.06*s,.02*s,m,{m:1,fur:0,k:.03}).E('earL',h(.2,.26,.0),R(s,.03,.06,.04),0xc99a92,{m:1,op:'paint',soft:.01,fur:0});S.j.earL=h(.17,.18,-.05);
  for(const[y,r]of[[1.24,.27],[.98,.33]])S.E('chest',V(0,y,-.09),V(r*1.18,.055,r*.85),d,{fur:0,k:.04});
  S.E('chest',V(.38,1.16,-.02),V(.16,.1,.17),d,{m:1,fur:0,k:.03});
  tail(S,[V(0,.68,-.28),V(0,.56,-.38),V(0,.44,-.41),V(0,.36,-.41)],.032,.02,m,{fur:0});S.E('tail3',V(0,.32,-.41),V(.035,.05,.035),0x3d3833,{fur:2});
  return{eye:[...h(.155,.06,.165),.045*s],iris:0x6b3d1c,lid:d,hat:h(0,.26,-.06),gl:h(0,.065,.225),hw:.26,ey:.13}},
hyena(S){const m=0xb79668,d=0x4a3a34,s=1.0,h=H(s,1.5,.12);
  body(S,{main:m,belly:0xd9bf94,b:.9,c:1.08,arm:.096,leg:.1,paw:d,neck:1.25});
  S.E('head',h(0,.01,0),R(s,.24,.23,.23),m).C('head',h(0,-.05,.14),h(0,-.08,.31),.125*s,.088*s,d,{k:.07,pat:0,fur:.5}).E('jaw',h(0,-.16,.2),R(s,.085,.05,.12),d,{k:.03,pat:0,fur:.5});
  nose(S,h,s,-.03,.385,.055,0x120d0d);mouth(S,h,s,.11,-.125,.36,.045,0x7a2430);
  for(let i=0;i<4;i++)S.C('head',h(.03+i*.022,-.115,.375-i*.02),h(.03+i*.022,-.148,.375-i*.02),.011,.004,0xfff8e6,{m:1,fur:0,gloss:1,k:.004,pat:0});
  ears(S,h,s,.2,.26,-.03,[.1,.13,.045],0x8a6a48,0x3a2a28,[0,0,-.32]);
  for(let i=0;i<9;i++){const t=i/8,y=1.86-t*.85,z=-.02-Math.sin(Math.min(1,t*1.6)*1.57)*.2;S.C(i<4?'head':'chest',V(0,y-.03,z),V(0,y+.07,z-.08),.07,.022,0x5b4032,{fur:2.8,pat:0,k:.03})}
  tail(S,[V(0,.62,-.17),V(0,.52,-.3),V(0,.42,-.38),V(0,.34,-.42)],.05,.05,m);S.E('tail3',V(0,.3,-.43),V(.075,.11,.075),d,{fur:2.6,pat:0});
  return{eye:[...h(.1,.055,.19),.05*s],iris:0xc9d13a,lid:0x8a6a48,hat:h(0,.27,.0),gl:h(0,.055,.225),hw:.23,ey:.1}},
zebra(S){const m=0xf6f3ec,d=0x26242c,s=1.0,h=H(s,1.62,.06);
  body(S,{main:m,belly:null,b:.95,c:.95,arm:.085,leg:.108,paw:d,hoof:1,neck:1.05});
  S.C('chest',V(0,1.2,-.02),V(0,1.5,.04),.16,.14,m);
  S.E('head',h(0,.03,-.01),R(s,.2,.21,.21),m).C('head',h(0,-.01,.1),h(0,-.14,.34),.155*s,.12*s,m,{k:.08}).E('head',h(0,-.17,.39),R(s,.125,.105,.1),d,{k:.05,pat:0,fur:.3}).E('jaw',h(0,-.22,.27),R(s,.09,.055,.14),m,{k:.04});
  S.E('head',h(.055,-.14,.475),R(s,.022,.028,.02),0x0c0a0d,{m:1,op:'cut',k:.012,fur:0,pat:0});mouth(S,h,s,.09,-.215,.47,.02,0x8a4a52);
  S.C('earL',h(.12,.2,-.05),h(.18,.43,-.05),.058*s,.02*s,m,{m:1,k:.03,pat:0}).E('earL',h(.155,.31,.0),R(s,.03,.09,.04),0x51474e,{m:1,op:'paint',soft:.012,pat:0}).E('earL',h(.182,.43,-.05),R(s,.05,.05,.05),d,{m:1,op:'paint',soft:.01,pat:0});S.j.earL=h(.12,.2,-.05);
  for(let i=0;i<11;i++){const t=i/10,y=1.92-t*.68,z=.13-Math.sin(Math.min(1,t*1.9)*1.57)*.32+t*.07;S.C(i<6?'head':'chest',V(0,y-.05,z),V(0,y+.08,z-.05),.055,.035,i%2?d:m,{fur:1.6,pat:0,k:.015})}
  tail(S,[V(0,.68,-.18),V(0,.58,-.32),V(0,.44,-.38),V(0,.34,-.39)],.04,.03,m);S.E('tail3',V(0,.24,-.4),V(.065,.14,.065),d,{fur:3,pat:0});
  return{eye:[...h(.135,.05,.13),.055*s],iris:0x5a3216,lid:0x3b3840,hat:h(0,.25,.02),gl:h(0,.05,.21),hw:.2,ey:.11}},
leopard(S){const m=0x8f86b8,w=0xe9e4f7,s=1.0,h=H(s,1.53,.09);
  body(S,{main:m,belly:w,b:.95,c:1.04,arm:.095,leg:.11,paw:0xb9b1dc,neck:1.05});
  S.E('head',h(0,0,0),R(s,.265,.235,.24),m).E('head',h(.078,-.085,.2),R(s,.095,.08,.1),w,{m:1,k:.03,pat:0,fur:.3}).E('head',h(0,-.005,.17),R(s,.075,.075,.13),m,{k:.06,pat:.4}).E('jaw',h(0,-.165,.16),R(s,.09,.055,.1),w,{k:.03,pat:0,fur:.3});
  nose(S,h,s,-.015,.3,.055,0xc2607a);mouth(S,h,s,.105,-.125,.3);S.E('head',h(.19,-.1,.04),R(s,.1,.09,.11),w,{m:1,fur:2,k:.05,pat:0});
  ears(S,h,s,.2,.22,-.01,[.08,.075,.045],0x4d4570,0xd7b7d4,[0,0,-.4]);
  tail(S,[V(0,.62,-.18),V(0,.5,-.4),V(0,.5,-.62),V(0,.66,-.8),V(0,.88,-.84),V(0,1.02,-.74)],.062,.075,m,{fur:1.6});
  return{eye:[...h(.108,.045,.205),.057*s],iris:0x47d6c0,slit:1,lid:m,hat:h(0,.25,-.02),gl:h(0,.045,.24),hw:.25,ey:.1}},
hippo(S){const m=0xa07f9c,p=0xe7a8ac,s=1.14,h=H(s,1.48,.08);
  body(S,{main:m,belly:p,b:1.52,c:1.32,arm:.135,leg:.155,paw:0x8c6d8a,fur:0,foot:1.15,hand:1.1,claw:0xe9dccd,neck:1.4});
  S.E('head',h(0,.05,-.03),R(s,.24,.22,.23),m,{fur:0}).E('head',h(0,-.06,.22),R(s,.235,.15,.2),m,{fur:0,k:.08}).E('head',h(.12,.0,.33),R(s,.09,.085,.08),m,{m:1,fur:0,k:.05}).E('jaw',h(0,-.19,.2),R(s,.215,.09,.2),p,{fur:0,k:.03});
  S.E('head',h(.1,.055,.385),R(s,.028,.022,.022),0x4b2e44,{m:1,op:'cut',k:.012,fur:0});mouth(S,h,s,.2,-.15,.405,.05);
  S.C('jaw',h(.1,-.16,.375),h(.1,-.085,.392),.03*s,.018*s,0xfff4dc,{m:1,fur:0,gloss:1,k:.008});
  ears(S,h,s,.19,.25,-.06,[.055,.06,.035],m,p,[0,0,-.4],{fur:0});S.E('head',h(.11,.17,.08),R(s,.085,.075,.08),m,{m:1,fur:0,k:.05});
  tail(S,[V(0,.66,-.32),V(0,.58,-.4),V(0,.5,-.43),V(0,.44,-.43)],.04,.03,m,{fur:0});
  return{eye:[...h(.118,.185,.13),.05*s],iris:0x5b2f1d,lid:m,hat:h(0,.27,-.06),gl:h(0,.18,.17),hw:.25,ey:.12}},
eagle(S){const m=0x5a3a28,w=0xfdf9ef,y=0xf7b21c,d=0x3b2519,s=.98,h=H(s,1.56,.07);
  body(S,{main:m,belly:0x7a5236,b:.92,c:1.0,arm:.08,leg:.115,paw:y,neck:1.05,fur:.9,claw:0x241a14,hand:.9});
  S.E('shinL',V(.18,.17,.03),V(.14,.09,.14),y,{m:1,op:'paint',soft:.015,fur:0});
  S.E('head',h(0,.01,0),R(s,.235,.235,.23),w).E('chest',V(0,1.3,.02),V(.21,.12,.19),w,{fur:2,k:.05});
  for(let i=0;i<5;i++)S.C('head',h((i-2)*.07,.15-Math.abs(i-2)*.03,-.12),h((i-2)*.1,.24-Math.abs(i-2)*.06,-.3),.07,.02,w,{fur:1.5,k:.03});
  S.C('head',h(0,-.015,.17),h(0,-.03,.32),.09*s,.07*s,y,{fur:0,gloss:1,k:.025}).C('head',h(0,-.03,.32),h(0,-.135,.385),.066*s,.016*s,y,{fur:0,gloss:1,k:.03}).E('jaw',h(0,-.095,.23),R(s,.055,.03,.09),0xe09a10,{fur:0,gloss:1,k:.012});
  S.C('head',h(.04,.115,.235),h(.17,.15,.15),.03,.025,w,{m:1,k:.02}).E('head',h(.035,.01,.31),R(s,.012,.01,.014),d,{m:1,op:'paint',soft:.006,fur:0});
  // wing feathers fan out from the arm
  const sh=S.j.armL,el=S.j.foreL,wr=S.j.handL;
  for(let i=0;i<7;i++){const t=i/6,p=t<.5?mix(sh,el,t*2):mix(el,wr,t*2-1),L=.3+.26*Math.sin(t*1.9);
    S.add({t:'c',m:1,bone:t<.5?'armL':'foreL',a:V(p[0]+.01,p[1]-.02,p[2]-.07),b:V(p[0]+.05+t*.16,p[1]-L*.55,p[2]-.1-L*.62),r1:.062,r2:.034,col:hex(i%2?d:0x6b4630),k:.018,fur:.4,pat:0,gloss:0,op:'add'})}
  for(let i=-2;i<3;i++)S.C('tail1',V(i*.03,.64,-.15),V(i*.12,.4,-.52+Math.abs(i)*.03),.07,.05,i%2?0xe9e2d2:w,{fur:.5,k:.02,pat:0});
  S.j.tail1=V(0,.64,-.14);S.j.tail2=V(0,.5,-.34);S.j.tail3=V(0,.42,-.46);S.j.earL=h(.15,.1,0);
  return{eye:[...h(.118,.06,.175),.05*s],iris:0xf5a800,lid:w,hat:h(0,.25,-.02),gl:h(0,.06,.21),hw:.22,ey:.12}},
};

// ---------- meshing (surface nets) -------------------------------------------------------
function mesh(P,cell){
  let lo=[9,9,9],hi=[-9,-9,-9];
  for(const q of P){if(q.op!=='add')continue;const pts=q.t==='e'?[[q.c,Math.max(...q.r)]]:[[q.a,q.r1],[q.b,q.r2]];for(const[c,r]of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],c[i]-r-.06);hi[i]=Math.max(hi[i],c[i]+r+.06)}}
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz);
  for(let z=0,i=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,i++)F[i]=field(P,lo[0]+x*cell,lo[1]+y*cell,lo[2]+z*cell);
  const id=new Int32Array(F.length).fill(-1),pos=[],I=(x,y,z)=>x+nx*(y+ny*z);
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    let s=0,v=[];for(let k=0;k<8;k++){const f=F[I(x+(k&1),y+(k>>1&1),z+(k>>2))];v.push(f);if(f<0)s++}
    if(s===0||s===8)continue;let c=0,a=[0,0,0];
    for(let k=0;k<8;k++)for(const b of[1,2,4]){if(k&b)continue;const g=v[k],h=v[k|b];if((g<0)===(h<0))continue;const t=g/(g-h);c++;a[0]+=(k&1)+(b===1?t:0);a[1]+=(k>>1&1)+(b===2?t:0);a[2]+=(k>>2)+(b===4?t:0)}
    id[I(x,y,z)]=pos.length;pos.push([lo[0]+(x+a[0]/c)*cell,lo[1]+(y+a[1]/c)*cell,lo[2]+(z+a[2]/c)*cell])}
  const tri=[];
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const f=F[I(x,y,z)];
    const q=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?tri.push(a,b,c,a,c,d):tri.push(a,c,b,a,d,c)};
    let g=F[I(x+1,y,z)];if((f<0)!==(g<0))q(id[I(x,y-1,z-1)],id[I(x,y,z-1)],id[I(x,y,z)],id[I(x,y-1,z)],f<0);
    g=F[I(x,y+1,z)];if((f<0)!==(g<0))q(id[I(x-1,y,z-1)],id[I(x-1,y,z)],id[I(x,y,z)],id[I(x,y,z-1)],f<0);
    g=F[I(x,y,z+1)];if((f<0)!==(g<0))q(id[I(x-1,y-1,z)],id[I(x,y-1,z)],id[I(x,y,z)],id[I(x-1,y,z)],f<0)}
  const e=.004,grad=p=>{const g=[field(P,p[0]+e,p[1],p[2])-field(P,p[0]-e,p[1],p[2]),field(P,p[0],p[1]+e,p[2])-field(P,p[0],p[1]-e,p[2]),field(P,p[0],p[1],p[2]+e)-field(P,p[0],p[1],p[2]-e)],l=Math.hypot(...g)||1;return g.map(v=>v/l)};
  const N=pos.map(p=>{const g=grad(p),d=Math.max(-cell*.5,Math.min(cell*.5,field(P,...p)));for(let i=0;i<3;i++)p[i]-=g[i]*d*.9;return grad(p)});
  return{pos,N,tri}
}
function enlargeHead(S,info,k=1.24){ // stylised proportions: scale everything on the head around the neck
  const o=[0,1.33,.02],f=p=>p.map((v,i)=>o[i]+(v-o[i])*k),on=b=>/^(head|jaw|ear|trunk)/.test(b);
  for(const q of S.p)if(on(q.bone)){if(q.t==='e'){q.c=f(q.c);q.r=q.r.map(v=>v*k)}else{q.a=f(q.a);q.b=f(q.b);q.r1*=k;q.r2*=k}}
  for(const n in S.j)if(on(n)&&n!=='head')S.j[n]=f(S.j[n]);
  info.eye=[...f(info.eye.slice(0,3)),info.eye[3]*k*1.16];info.hat=f(info.hat);info.gl=f(info.gl);info.hw*=k;info.ey*=k}
function bake(name,cell){
  const S=new Sculpt(),info=A[name](S),P=S.p;enlargeHead(S,info);const {pos,N,tri}=mesh(P,cell),nv=pos.length;
  if(nv>65535)throw Error('too many verts');
  const buf=Buffer.alloc(nv*24+tri.length*2);
  pos.forEach((p,i)=>{let col=[0,0,0],cw=0,fur=0,pat=0,gl=0;const bw={};
    for(const q of P){const d=dist(q,...p);if(q.op!=='add')continue;const w=Math.exp(-Math.max(d,-.01)/.011);col=col.map((c,k)=>c+q.col[k]*w);cw+=w;fur+=q.fur*w;pat+=q.pat*w;gl+=q.gloss*w;
      const b=Math.exp(-Math.max(d,-.03)/.04);bw[q.bone]=Math.max(bw[q.bone]||0,b)}
    col=col.map(c=>c/cw);fur/=cw;pat/=cw;gl/=cw;
    for(const q of P){if(q.op==='add')continue;const d=dist(q,...p),soft=q.soft||.012,t=q.op==='cut'?1-sm(0,.012,d):1-sm(-soft,soft,d);if(t>0){col=mix(col,q.col,t);fur+=(Math.min(q.fur,fur)-fur)*t;pat+=(q.pat*pat-pat)*t}}
    let ao=0;const n=N[i];for(let k=1;k<=5;k++){const s=k*.045;ao+=Math.max(0,s-field(P,p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s))/s/5}ao=Math.max(.25,1-ao*1.15);
    let e=Object.entries(bw).sort((a,b)=>b[1]-a[1]).slice(0,4);const t=e.reduce((a,b)=>a+b[1],0);e=e.map(([b,w])=>[BONES.indexOf(b),Math.round(w/t*255)]);while(e.length<4)e.push([0,0]);e[0][1]+=255-e.reduce((a,b)=>a+b[1],0);
    let o=i*24;for(let k=0;k<3;k++)buf.writeInt16LE(Math.round(p[k]*12000),o+k*2);
    for(let k=0;k<3;k++)buf.writeInt8(Math.round(n[k]*127),o+6+k);
    for(let k=0;k<3;k++)buf[o+9+k]=Math.round(col[k]*255);
    buf[o+12]=ao*255;buf[o+13]=Math.min(255,fur*60);buf[o+14]=pat*255;buf[o+15]=gl*255;
    for(let k=0;k<4;k++){buf[o+16+k]=e[k][0];buf[o+20+k]=e[k][1]}});
  tri.forEach((v,i)=>buf.writeUInt16LE(v,nv*24+i*2));
  const J=S.j;for(const b of BONES)if(b.endsWith('R')&&J[b.slice(0,-1)+'L']){const q=J[b.slice(0,-1)+'L'];J[b]=V(-q[0],q[1],q[2])}
  if(!J.earL){J.earL=V(.15,J.head[1]+.3,0);J.earR=V(-.15,J.head[1]+.3,0)}
  J.jaw??=V(0,J.head[1]+.1,J.head[2]+.08);J.trunk1??=J.head;J.trunk2??=J.trunk1;J.trunk3??=J.trunk2;
  return{buf,nv,ni:tri.length,info:{...info,joints:BONES.map(b=>J[b].map(v=>+v.toFixed(4)))}}
}

if(!isMainThread)parentPort.on('message',([n,cell])=>{const r=bake(n,cell);parentPort.postMessage({n,cell,r})});
else{
  // one job per animal and detail level, spread over the cores; unchanged animals come from the cache
  const src=fs.readFileSync(new URL(import.meta.url),'utf8'),shared=src.replace(/\/\/ ---------- species[\s\S]*\/\/ ---------- meshing/,''),dir=new URL('./.cache/',import.meta.url);fs.mkdirSync(dir,{recursive:true});
  const names=Object.keys(A),cells=[.029,.055],done={},jobs=[];
  for(const n of names)for(const c of cells){const f=new URL(n+'-'+c+'-'+crypto.createHash('md5').update(shared+A[n]).digest('hex').slice(0,10),dir);
    if(fs.existsSync(f)){const b=fs.readFileSync(f),l=b.readUInt32LE(0);done[n+c]={...JSON.parse(b.subarray(4,4+l)),buf:b.subarray(4+l)}}else jobs.push([n,c,f])}
  jobs.sort((a,b)=>a[1]-b[1]);
  await Promise.all(Array.from({length:Math.min(jobs.length,os.cpus().length)},()=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url));let job;
    const next=()=>{job=jobs.shift();if(job)w.postMessage(job.slice(0,2));else{w.terminate();ok()}};
    w.on('error',no);w.on('message',({n,cell,r})=>{r.buf=Buffer.from(r.buf);done[n+cell]=r;const {buf,...m}=r,h=Buffer.from(JSON.stringify(m)),l=Buffer.alloc(4);l.writeUInt32LE(h.length);
      for(const f of fs.readdirSync(dir))if(f.startsWith(n+'-'+cell+'-'))fs.unlinkSync(new URL(f,dir));fs.writeFileSync(job[2],Buffer.concat([l,h,buf]));next()});next()})));
  const out=[],meta={bones:BONES,parent:BONES.map(b=>BONES.indexOf(PARENT[b])),animals:{}};let off=0;
  for(const n of names){const rec={lod:[]};for(const c of cells){const r=done[n+c];rec.info=r.info;rec.lod.push({off,nv:r.nv,ni:r.ni});out.push(r.buf);off+=r.buf.length;const pad=(4-off%4)%4;if(pad){out.push(Buffer.alloc(pad));off+=pad}}meta.animals[n]=rec}
  fs.writeFileSync(new URL('../public/assets/animals.bin',import.meta.url),Buffer.concat(out));fs.writeFileSync(new URL('../public/assets/animals.json',import.meta.url),JSON.stringify(meta));
  console.log(names.map(n=>n+' '+meta.animals[n].lod.map(l=>l.nv).join('/')).join(', '),(off/1e6).toFixed(2)+' MB');
}
