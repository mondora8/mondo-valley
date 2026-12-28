// Weapon and wardrobe models, built from code. Weapons point along +Z with the main grip at the origin.
import * as T from 'three';
const C=h=>new T.Color(h);
const M={};
const mat=(k)=>M[k]??=({
  matte:()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.72}),
  metal:()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.85,envMapIntensity:1.3}),
  glow:()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.4,emissive:0xffffff,emissiveIntensity:0}),
}[k])();
class Kit{
  constructor(){this.g={matte:[],metal:[],glow:[]}}
  add(geo,color,m='matte',p=[0,0,0],r=[0,0,0],s=[1,1,1]){
    geo=geo.index?geo.toNonIndexed():geo;geo.deleteAttribute('uv');
    geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s)));
    const n=geo.attributes.position.count,c=C(color),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);
    geo.setAttribute('color',new T.BufferAttribute(a,3));this.g[m].push(geo);return this}
  // rod between two points
  rod(a,b,r1,r2,color,m='matte',seg=10){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r2,r1,d.length(),seg);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));A.add(B).multiplyScalar(.5);return this.add(g,color,m,A.toArray())}
  ball(p,r,color,m='matte',s=[1,1,1],q=[0,0,0]){return this.add(new T.SphereGeometry(r,14,10),color,m,p,q,s)}
  box(p,s,color,m='matte',r=[0,0,0],bev=.18){return this.add(rbox(...s,Math.min(...s)*bev),color,m,p,r)}
  tor(p,R,r,color,m='matte',q=[0,0,0],arc=6.2832){return this.add(new T.TorusGeometry(R,r,8,24,arc),color,m,p,q)}
  done(){const G=new T.Group();for(const k in this.g){if(!this.g[k].length)continue;const g=merge(this.g[k]),o=new T.Mesh(g,mat(k));o.castShadow=true;o.userData.kind=k;G.add(o)}return G}
}
export function merge(list){let n=0;for(const g of list)n+=g.attributes.position.count;const out=new T.BufferGeometry();
  for(const k of['position','normal','color']){const a=new Float32Array(n*3);let o=0;for(const g of list){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}out.setAttribute(k,new T.BufferAttribute(a,3))}return out}
function rbox(w,h,d,b){const s=new T.Shape(),x=w/2-b,y=h/2-b;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:1});g.translate(0,0,-d/2+b);return g}
function plate(pts,depth,bev){const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2});g.translate(0,0,-depth/2);return g}

// skins: [main, accent, metal, glow]
export const SKINS={classic:null,coral:[0xff6b57,0xffe1b8,0xf7a48f,0xff8a6b],lagoon:[0x1a8fa3,0xd8fff4,0x7fd6e0,0x5effe6],ember:[0x3b2a33,0xff7a1a,0xb04a2a,0xffa030],royal:[0x5b3fa8,0xffd257,0xffcf5a,0xc48bff],frost:[0x9cc7ea,0xffffff,0xe6f4ff,0x9fe8ff]};
export const TIER=[0xd9d4c4,0x3fb8ff,0xc65bff];
const W={
club(k,[w,a,m]){k.rod([0,0,-.16],[0,0,.32],.034,.05,w).rod([0,0,.32],[0,0,.72],.05,.12,w).ball([0,0,.73],.125,w,'matte',[1,1,.8]);
  k.rod([0,0,-.12],[0,0,.1],.045,.045,a);for(const z of[.44,.6])k.tor([0,0,z],.085+(z-.44)*.15,.016,m,'metal');for(let i=0;i<9;i++){const t=i*2.1;k.add(new T.ConeGeometry(.024,.08,6),m,'metal',[Math.cos(t)*.12,Math.sin(t)*.12,.5+i*.028],[0,0,t-1.57])}},
hammer(k,[w,a,m]){k.rod([0,0,-.3],[0,0,.75],.036,.036,w).rod([0,0,-.22],[0,0,-.02],.046,.046,a).rod([0,0,.3],[0,0,.42],.044,.044,a);k.box([0,0,.86],[.26,.52,.27],0x8a8f9c,'metal');k.box([0,.27,.86],[.31,.08,.32],m,'metal');k.box([0,-.27,.86],[.31,.08,.32],m,'metal');k.tor([0,0,.72],.055,.02,m,'metal');k.box([0,0,.86],[.28,.12,.29],a)},
spear(k,[w,a,m]){k.rod([0,0,-.6],[0,0,.95],.026,.026,w).rod([0,0,-.12],[0,0,.06],.035,.035,a).rod([0,0,.42],[0,0,.55],.034,.034,a);k.add(plate([[0,.42],[.09,.1],[.035,0],[-.035,0],[-.09,.1]],.02,.014),m,'metal',[0,0,.93],[Math.PI/2,0,0]);k.tor([0,0,.93],.036,.016,a);
  for(let i=0;i<4;i++)k.rod([0,-.02,.88],[(i-1.5)*.05,-.2,.82],.018,.004,i%2?0xff6b57:0xffd257);k.ball([0,0,-.62],.036,m,'metal')},
blades(k,[w,a,m]){k.rod([0,0,-.1],[0,0,.1],.034,.034,w);k.box([0,0,.12],[.19,.05,.05],a,'metal');k.add(plate([[-.035,0],[.05,0],[.085,.25],[.05,.48],[-.02,.62],[.0,.4],[-.045,.2]],.012,.012),m,'metal',[0,0,.14],[Math.PI/2,0,0]);k.ball([0,0,-.12],.044,a,'metal')},
bow(k,[w,a,m]){const pts=[];for(let i=0;i<=16;i++){const t=(i/16-.5)*2;pts.push(new T.Vector3(0,t*.56,.1-Math.abs(t)**1.8*.3+(Math.abs(t)>.85?(Math.abs(t)-.85)*.7:0)))}
  k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.03,8),w);k.rod([0,-.11,.1],[0,.11,.1],.042,.042,a);for(const s of[-1,1]){k.tor([0,s*.36,.0],.034,.014,m,'metal',[1.2*s,0,0]);k.ball([0,s*.56,-.1],.034,a)}},
slingshot(k,[w,a,m]){k.rod([0,-.12,0],[0,.12,.02],.042,.036,w);k.rod([0,.1,.02],[.12,.3,.03],.034,.028,w).rod([0,.1,.02],[-.12,.3,.03],.034,.028,w);k.tor([.12,.28,.03],.034,.013,a,'matte',[1.57,0,0]).tor([-.12,.28,.03],.034,.013,a,'matte',[1.57,0,0]);k.rod([.12,.29,.03],[.02,.27,-.2],.012,.014,0x7a2f2a).rod([-.12,.29,.03],[-.02,.27,-.2],.012,.014,0x7a2f2a);k.box([0,.27,-.21],[.08,.06,.03],0x5a3420);k.ball([0,.27,-.19],.04,m,'metal')},
shotgun(k,[w,a,m]){k.box([0,-.03,-.3],[.075,.15,.32],w,'matte',[.18,0,0]);k.box([0,.02,0],[.095,.13,.28],m,'metal');k.rod([-.034,.045,.1],[-.034,.045,.72],.034,.034,0x4a505e,'metal').rod([.034,.045,.1],[.034,.045,.72],.034,.034,0x4a505e,'metal');k.box([0,-.02,.36],[.11,.075,.26],w);k.rod([0,-.06,.02],[0,-.17,-.05],.034,.03,w);for(const z of[.22,.52,.71])k.box([0,.045,z],[.15,.082,.03],a,'metal');k.ball([0,.09,.7],.014,0xff6b57)},
blaster(k,[w,a,m,g]){k.box([0,.03,.05],[.13,.17,.42],w);k.box([0,.05,-.22],[.1,.1,.18],a);k.rod([0,.04,.24],[0,.04,.58],.055,.075,m,'metal',14);k.tor([0,.04,.58],.072,.018,a,'matte');for(const z of[.31,.39,.47])k.tor([0,.04,z],.075,.014,g,'glow');k.ball([0,.13,.03],.075,g,'glow',[1,.8,1.5]);k.rod([0,-.04,-.03],[0,-.17,-.08],.036,.032,a);k.rod([0,-.04,.2],[0,-.13,.2],.032,.028,a);k.box([.075,.02,.06],[.02,.05,.22],g,'glow').box([-.075,.02,.06],[.02,.05,.22],g,'glow')},
bomb(k,[w,a,m]){k.ball([0,.02,.05],.135,w,'metal');k.tor([0,.02,.05],.136,.018,a,'matte',[1.57,0,0]);k.rod([0,.14,.05],[0,.19,.05],.045,.04,m,'metal');k.rod([0,.19,.05],[.05,.27,.04],.013,.01,0xd8c49a);k.ball([.055,.28,.04],.025,0xffb040,'glow')},
};
const BASE={club:[0x8a5a34,0x4c3022,0x9aa0aa],hammer:[0x7a4c2c,0xe0503a,0xb8bdc8],spear:[0x9a6a3c,0x3f7f78,0xd5dae2],blades:[0x3e2f3f,0xe8a93a,0xdfe6ee],bow:[0x8f4f2c,0x2f8f7d,0xe8b84a],slingshot:[0x9c6b3c,0xe0503a,0x9aa0aa],shotgun:[0x7c4526,0xe8b84a,0x6d7482],blaster:[0xf1ece0,0xff7a3c,0x5f6a80,0x49e8ff],bomb:[0x343a4a,0xff5a3c,0xc9a24a]};
const wc={};
export function weaponMesh(id,skin='classic'){const key=id+skin;if(!wc[key]){const k=new Kit(),b=BASE[id],s=SKINS[skin];W[id](k,s?[s[0],s[1],s[2],s[3]]:[b[0],b[1],b[2],b[3]??0xffb040]);wc[key]=k.done()}return wc[key].clone()}

// ---------- wardrobe: hats sit at the origin with a head half-width of 1 unit --------------
const HATS={
ranger(k){k.add(new T.CylinderGeometry(1.75,1.85,.12,28),0xb98148,'matte',[0,.05,0]);k.add(new T.LatheGeometry([[1.05,0],[1.02,.5],[.9,.95],[.55,1.08],[0,.98]].map(p=>new T.Vector2(...p)),24),0xc98f54);k.add(new T.CylinderGeometry(1.07,1.09,.26,24),0x4a2a1e,'matte',[0,.24,0]);k.box([.0,.3,1.05],[.3,.3,.08],0xf2c14a,'metal')},
crown(k){k.add(new T.CylinderGeometry(1.0,.92,.42,28,1,true),0xffc83a,'metal',[0,.2,0]);k.tor([0,.02,0],.93,.09,0xffd866,'metal',[1.57,0,0]);k.tor([0,.4,0],1.0,.06,0xffd866,'metal',[1.57,0,0]);for(let i=0;i<8;i++){const a=i/8*6.283;k.add(new T.ConeGeometry(.24,.62,4),0xffc83a,'metal',[Math.sin(a)*.98,.66,Math.cos(a)*.98]);k.ball([Math.sin(a)*.98,1.0,Math.cos(a)*.98],.1,i%2?0xff4f6a:0x3fd0ff,'metal')}k.ball([0,.2,.98],.17,0xff3f5c,'metal')},
headband(k){k.tor([0,-.1,0],1.12,.13,0xe5383f,'matte',[1.57,0,0]);k.tor([0,-.1,0],1.14,.06,0xffffff,'matte',[1.57,0,0]);k.rod([0,-.1,-1.15],[.45,-.55,-1.7],.14,.05,0xe5383f).rod([0,-.1,-1.15],[-.3,-.7,-1.75],.14,.05,0xc92d35)},
flowers(k){const c=[0xff7a9a,0xffd257,0xffffff,0xff9a4a,0xc48bff];k.tor([0,0,0],1.08,.1,0x3f8f46,'matte',[1.57,0,0]);for(let i=0;i<9;i++){const a=i/9*6.283+.2,x=Math.sin(a)*1.1,z=Math.cos(a)*1.1;for(let j=0;j<5;j++){const b=j/5*6.283;k.ball([x+Math.cos(b)*.17,.12+Math.sin(b)*.17,z],.13,c[i%5],'matte',[1,1,.5])}k.ball([x*1.05,.12,z*1.05],.1,i%5===1?0xd9742a:0xffe27a)}},
viking(k){k.add(new T.SphereGeometry(1.1,24,12,0,6.283,0,1.5),0x9aa3b2,'metal');k.tor([0,.05,0],1.1,.13,0xc98a3a,'metal',[1.57,0,0]);k.box([0,.55,0],[.2,1.1,2.1],0xc98a3a,'metal',[0,0,0],.3);for(const s of[-1,1]){k.rod([s*1.0,.35,0],[s*1.65,.7,.05],.27,.2,0xfff0d2).rod([s*1.65,.7,.05],[s*1.75,1.45,.1],.2,.03,0xfff0d2)}},
beanie(k){k.add(new T.SphereGeometry(1.13,24,12,0,6.283,0,1.6),0x2f8f9d);k.tor([0,.02,0],1.1,.2,0xfff0d2,'matte',[1.57,0,0]);k.ball([0,1.28,0],.32,0xfff0d2);for(let i=0;i<8;i++){const a=i/8*6.283;k.ball([Math.sin(a)*1.0,.55,Math.cos(a)*1.0],.12,0xff7a5a,'matte',[1,1.4,1])}},
pilot(k){k.add(new T.SphereGeometry(1.13,24,12,0,6.283,0,1.75),0x7c4a2a);for(const s of[-1,1]){k.tor([s*.42,.45,1.0],.33,.09,0xd8a13a,'metal',[-.35,0,0]);k.ball([s*.42,.45,.98],.3,0x66d6e8,'metal',[1,1,.35]);k.ball([s*1.08,-.25,0],.34,0x6a3d22,'matte',[.4,1.2,.9])}k.box([0,.4,.0],[2.32,.16,.6],0x4c2c1a)},
wizard(k){k.add(new T.CylinderGeometry(1.7,1.85,.1,28),0x4c3aa0,'matte',[0,0,0]);k.rod([0,0,0],[.05,.9,-.1],1.05,.62,0x5a45b8,'matte',20).rod([.05,.9,-.1],[-.1,1.7,-.45],.62,.26,0x5a45b8,'matte',18).rod([-.1,1.7,-.45],[.12,2.1,-.95],.26,.03,0x5a45b8);k.tor([0,.12,0],1.05,.11,0xffd257,'metal',[1.57,0,0]);for(let i=0;i<6;i++){const a=i/6*6.283;k.ball([Math.sin(a)*.86,.62,Math.cos(a)*.86],.09,0xffd257,'glow')}},
};
const GLASSES={
shades(k){for(const s of[-1,1])k.box([s*.46,0,0],[.72,.44,.1],0x15161d,'metal');k.box([0,.12,0],[.3,.1,.08],0xffc83a,'metal');for(const s of[-1,1])k.rod([s*.82,.1,0],[s*1.06,.12,-1.0],.04,.03,0xffc83a,'metal')},
aviator(k){for(const s of[-1,1]){k.ball([s*.44,-.04,0],.37,0xff9a3c,'metal',[1,.86,.18]);k.tor([s*.44,-.04,0],.36,.04,0xffe08a,'metal');k.rod([s*.8,.1,0],[s*1.06,.12,-1.0],.03,.03,0xffe08a,'metal')}k.rod([-.12,.12,.02],[.12,.12,.02],.035,.035,0xffe08a,'metal')},
star(k){for(const s of[-1,1]){const p=[];for(let i=0;i<10;i++){const a=i/10*6.283+1.57,r=i%2?.24:.5;p.push([Math.cos(a)*r,Math.sin(a)*r])}k.add(plate(p,.05,.03),0xff4f8a,'metal',[s*.48,0,0]);k.ball([s*.48,0,.05],.19,0x3a1230,'metal',[1,1,.3]);k.rod([s*.88,.1,0],[s*1.06,.12,-1.0],.035,.03,0xff4f8a)}k.box([0,.04,0],[.2,.08,.06],0xff4f8a)},
patch(k){k.ball([.44,0,-.02],.38,0x1c1a22,'matte',[1,1,.3]);k.tor([0,.16,-.95],1.12,.05,0x1c1a22,'matte',[1.57+.12,0,0])},
};
// body pieces in chest units: origin at chest centre, 1 unit = chest half-width
const ARMOUR={
chestplate(k){k.add(new T.SphereGeometry(1.1,24,14,0,6.283,.5,1.55),0xb9c2d2,'metal',[0,.05,0],[0,0,0],[1,.95,.86]);k.add(new T.ConeGeometry(.3,.12,6),0xffc83a,'metal',[0,.2,.96],[1.57,0,0]);for(const s of[-1,1]){k.add(new T.SphereGeometry(.52,16,8,0,6.283,0,1.6),0xb9c2d2,'metal',[s*1.02,.42,-.02],[0,0,-s*.5]);k.tor([s*1.03,.42,-.02],.52,.06,0xffc83a,'metal',[1.57,-s*.5,0])}k.tor([0,-.72,0],.93,.09,0xffc83a,'metal',[1.57,0,0])},
vest(k){k.add(new T.SphereGeometry(1.1,24,14,Math.PI/2+.45,6.283-.9,.55,1.75),0x3f7f58,'matte',[0,0,0],[0,0,0],[1,1,.88]);for(const s of[-1,1]){k.box([s*.52,-.32,.82],[.42,.36,.2],0x2f6446,'matte',[0,s*.5,0]);k.box([s*.52,-.18,.9],[.42,.1,.16],0xf2c14a,'matte',[0,s*.5,0])}},
scarf(k){k.tor([0,.72,.06],.66,.24,0xe5483f,'matte',[1.45,0,0]);k.tor([0,.72,.06],.7,.1,0xffe1b8,'matte',[1.45,0,0]);k.box([.3,.1,.86],[.36,1.0,.13],0xe5483f,'matte',[-.12,.1,.1]);k.box([.35,-.32,.9],[.38,.14,.15],0xffe1b8,'matte',[-.12,.1,.1])},
cape(k){const g=new T.PlaneGeometry(2.1,2.7,8,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),t=(1.35-y)/2.7;p.setX(i,x*(.8+t*.35));p.setZ(i,-1.0-t*.75+Math.cos(x*2.4)*.13*t+x*x*.22)}g.computeVertexNormals();const b=g.clone();b.index.array.reverse();b.computeVertexNormals();k.add(g,0xb3203a,'matte',[0,-.55,0]).add(b,0xd8304c,'matte',[0,-.55,0]);k.tor([0,.72,0],.7,.13,0xffc83a,'metal',[1.5,0,0]);k.ball([0,.6,.72],.17,0xffc83a,'metal')},
};
export const WARDROBE={hat:Object.keys(HATS),glasses:Object.keys(GLASSES),armour:Object.keys(ARMOUR)};
const gc={};
export function gearMesh(kind,id){const src={hat:HATS,glasses:GLASSES,armour:ARMOUR}[kind];if(!src[id])return null;if(!gc[kind+id]){const k=new Kit();src[id](k);gc[kind+id]=k.done()}return gc[kind+id].clone()}

// pickups & trophy
const P={
small(k){k.ball([0,.2,0],.2,0xff4f5e,'glow');k.rod([0,.36,0],[0,.48,0],.075,.075,0xfff4dc);k.rod([0,.48,0],[0,.56,0],.09,.08,0x9a6a3c);k.tor([0,.36,0],.09,.025,0xffc83a,'metal',[1.57,0,0])},
large(k){k.add(new T.CylinderGeometry(.24,.28,.42,8),0xff3f5c,'glow',[0,.24,0]);k.rod([0,.45,0],[0,.6,0],.11,.1,0xfff4dc);k.rod([0,.6,0],[0,.72,0],.13,.11,0x9a6a3c);k.box([0,.26,.25],[.24,.075,.05],0xffffff).box([0,.26,.25],[.075,.24,.05],0xffffff);k.tor([0,.44,0],.2,.03,0xffc83a,'metal',[1.57,0,0])},
speed(k){k.add(plate([[.05,.36],[-.2,-.02],[-.02,-.02],[-.07,-.36],[.2,.06],[.02,.06]],.1,.03),0x35d6ff,'glow',[0,.36,0])},
shield(k){k.add(plate([[0,.34],[.27,.24],[.25,-.05],[0,-.34],[-.25,-.05],[-.27,.24]],.1,.03),0x4a8cff,'glow',[0,.36,0]);k.add(plate([[0,.2],[.14,.14],[.13,-.02],[0,-.2],[-.13,-.02],[-.14,.14]],.16,.02),0xffffff,'metal',[0,.36,0])},
ammo(k){k.box([0,.17,0],[.46,.3,.32],0x5f7f3c);k.box([0,.31,0],[.5,.06,.36],0x4a6630);k.box([0,.17,.17],[.18,.14,.03],0xffc83a,'metal');for(const x of[-.12,0,.12])k.rod([x,.3,0],[x,.48,0],.042,.034,0xffb82e,'metal')},
energy(k){k.add(new T.OctahedronGeometry(.26,0),0xb45cff,'glow',[0,.36,0],[0,0,0],[.8,1.4,.8]);k.tor([0,.36,0],.32,.026,0xffc83a,'metal',[1.3,0,0])},
damage(k){k.add(new T.IcosahedronGeometry(.2,0),0xff8a1e,'glow',[0,.34,0]);for(let i=0;i<7;i++){const a=i/7*6.283;k.add(new T.ConeGeometry(.075,.24,5),0xff4a1e,'glow',[Math.sin(a)*.24,.34+Math.cos(a)*.24,0],[0,0,-a])}},
trophy(k){k.add(new T.LatheGeometry([[0,0],[.34,0],[.34,.1],[.12,.18],[.09,.4],[.2,.52],[.42,.72],[.48,1.1],[.43,1.1],[.36,.76],[0,.6]].map(p=>new T.Vector2(...p)),32),0xffc42e,'metal');k.box([0,-.12,0],[.8,.26,.8],0x3c2333);k.box([0,-.12,.41],[.44,.12,.03],0xffd866,'metal');for(const s of[-1,1])k.tor([s*.5,.86,0],.17,.04,0xffc42e,'metal',[0,0,s>0?-1.57:1.57],3.6);k.ball([0,1.2,0],.17,0xffd866,'metal')},
crate(k){k.box([0,.42,0],[.86,.84,.86],0xa8703c,'matte',[0,0,0],.05);for(const s of[-1,1])for(const t of[-1,1]){k.box([s*.4,.42,t*.4],[.14,.9,.14],0x6f4523);k.box([0,.42+s*.38,t*.42],[.9,.13,.09],0x7f5229);k.box([t*.42,.42+s*.38,0],[.09,.13,.9],0x7f5229)}k.box([0,.42,.45],[.26,.26,.05],0xffc83a,'metal')},
};
export function pickupMesh(id){if(!gc['p'+id]){const k=new Kit();P[id](k);gc['p'+id]=k.done()}return gc['p'+id].clone()}
export function pickupParts(id){return pickupMesh(id).children.map(m=>({geometry:m.geometry,material:m.material}))}
export {Kit,plate};
