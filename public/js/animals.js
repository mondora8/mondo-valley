// Animal rigs: one skinned mesh per animal, fur shells, eyes, arm IK and procedural animation.
import * as T from 'three';
import {weaponMesh,gearMesh} from './gear.js';
let META,BIN;const geoCache={},V=(x,y,z)=>new T.Vector3(x,y,z);
export async function loadAnimals(onProgress){
  const [m,b]=await Promise.all([fetch('assets/animals.json').then(r=>r.json()),window.MV_TEXT_ASSETS?fetch('assets/animals_b64.json').then(r=>r.json()).then(([t])=>{const b=atob(t),o=new Uint8Array(b.length);for(let i=0;i<o.length;i++)o[i]=b.charCodeAt(i);return o.buffer}):fetch('assets/animals.bin').then(async r=>{
    if(!r.ok)throw Error('assets missing');const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;onProgress?.(n)}
    const o=new Uint8Array(n);let k=0;for(const p of parts){o.set(p,k);k+=p.length}return o.buffer})]);META=m;BIN=b}
export const VARIANTS={natural:null,frost:c=>{const l=c.l;c.s*=.35;c.h=.58;c.l=Math.min(1,l*.55+.42)},midnight:c=>{c.h=.7+c.h*.1;c.s=c.s*.45+.12;c.l*=.42},sunset:c=>{if(c.s>.12||c.l<.8){c.h=(.96+c.l*.11)%1;c.s=Math.min(1,c.s*.6+.4)}},mint:c=>{if(c.l>.12){c.h=.44+c.h*.08;c.s=c.s*.5+.18;c.l=c.l*.8+.12}}};
function geometry(name,lod,variant){const key=name+lod+variant;if(geoCache[key])return geoCache[key];
  const r=META.animals[name].lod[lod],n=r.nv,d=new DataView(BIN,r.off),g=new T.BufferGeometry(),P=new Float32Array(n*3),N=new Int8Array(n*4),K=new Uint16Array(n*4),A=new Uint8Array(n*4),I=new Uint8Array(n*4),W=new Uint8Array(n*4),c=new T.Color(),hsl={},fn=VARIANTS[variant];
  for(let i=0;i<n;i++){const o=i*24;for(let k=0;k<3;k++){P[i*3+k]=d.getInt16(o+k*2,true)/12000;N[i*4+k]=d.getInt8(o+6+k)}
    c.setRGB(d.getUint8(o+9)/255,d.getUint8(o+10)/255,d.getUint8(o+11)/255,T.SRGBColorSpace);
    if(fn){c.getHSL(hsl,T.SRGBColorSpace);fn(hsl);c.setHSL((hsl.h+1)%1,T.MathUtils.clamp(hsl.s,0,1),T.MathUtils.clamp(hsl.l,0,1),T.SRGBColorSpace)}
    K[i*4]=c.r*65535;K[i*4+1]=c.g*65535;K[i*4+2]=c.b*65535;K[i*4+3]=65535;
    for(let k=0;k<4;k++){A[i*4+k]=d.getUint8(o+12+k);I[i*4+k]=d.getUint8(o+16+k);W[i*4+k]=d.getUint8(o+20+k)}}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('color',new T.BufferAttribute(K,4,true));g.setAttribute('aux',new T.BufferAttribute(A,4,true));
  g.setAttribute('skinIndex',new T.BufferAttribute(I,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(BIN,r.off+n*24,r.ni),1));
  g.boundingSphere=new T.Sphere(V(0,1,0),2.2);return geoCache[key]=g}
function shellGeo(name,lod,variant,n){const key='s'+n+name+lod+variant;if(geoCache[key])return geoCache[key];const s=geometry(name,lod,variant),g=new T.InstancedBufferGeometry();for(const k in s.attributes)g.setAttribute(k,s.attributes[k]);g.setIndex(s.index);const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=(i+1)/n;g.setAttribute('shell',new T.InstancedBufferAttribute(a,1));g.instanceCount=n;g.boundingSphere=s.boundingSphere;return geoCache[key]=g}

const PATTERN={zebra:1,leopard:2,cheetah:3,hyena:4,croc:5,rhino:6,elephant:6,hippo:6};
const PCOL={zebra:0x221f28,leopard:0x2f2850,cheetah:0x2c1d14,hyena:0x4a3226};
const GLSL=`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 cell(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.;float id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=h33(i+g)*.7+.15;float e=length(g+o-f);if(e<d){d=e;id=h13(i+g+7.);}}return vec2(d,id);}
float pat(vec3 p){
#if PATTERN==1
 float w=vn(p*5.)*1.6+vn(p*13.)*.35;vec3 q=vec3(abs(p.x),p.yz);float a=q.y*36.+q.z*(q.y>1.42?20.:-7.)+q.x*(q.y>1.42?-14.:15.);return smoothstep(-.12,.22,sin(a+w*2.4)-.02);
#elif PATTERN==2
 vec2 c=cell(p*8.6+vn(p*9.)*.5);float r=.22+c.y*.14;float ring=smoothstep(.13,.07,abs(c.x-r))*step(.28,vn(p*31.));return max(ring,smoothstep(r,.0,c.x)*.28);
#elif PATTERN==3
 vec2 c=cell(p*vec3(13.));return smoothstep(.36,.27,c.x+c.y*.06);
#elif PATTERN==4
 vec2 c=cell(p*8.);return smoothstep(.36,.2,c.x+c.y*.14)*.8;
#else
 return 0.;
#endif
}`;
function patch(m,name,shell){
  const u=m.userData.u={uFlash:{value:0},uGhost:{value:0},uGlow:{value:new T.Color(0)},uPat:{value:new T.Color(PCOL[name]||0)},uLen:{value:.021},uTime:{value:0},uSway:{value:V(0,0,0)}};
  m.defines={...m.defines,PATTERN:PATTERN[name]||0};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aux;varying vec3 vRest;varying vec4 vAux;${shell?'attribute float shell;varying float vShell;uniform float uLen;uniform float uTime;uniform vec3 uSway;':''}`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
vRest=position;vAux=aux;${shell?'vShell=shell;float fl=max(0.,aux.y*4.25-.12)*uLen;transformed+=(normal+vec3(0.,-.45,0.)*shell+(uSway+vec3(sin(uTime*2.+position.y*9.)*.12,0.,0.))*shell*shell*min(1.6,aux.y*4.25))*fl*shell;':''}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRest;varying vec4 vAux;uniform float uFlash;uniform float uGhost;uniform vec3 uGlow;uniform vec3 uPat;${shell?'varying float vShell;':''}${GLSL}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
${shell?`float fr=vAux.y*4.25;if(fr<.25)discard;vec3 sp=vRest*(fr>1.8?70.:115.);vec3 si=floor(sp);float sh=h13(si);vec2 sd=fract(sp.xy+sp.z*.5)-.5;if(sh<vShell*vShell*.93+.04||dot(sd,sd)>.26*(1.1-vShell))discard;diffuseColor.rgb*=.62+.55*vShell+.22*(sh-.5);`:''}
#if PATTERN>0 && PATTERN<5
 diffuseColor.rgb=mix(diffuseColor.rgb,uPat,pat(vRest)*vAux.z);
#elif PATTERN==5
 {vec2 c=cell(vRest*17.);diffuseColor.rgb*=.74+.36*smoothstep(.62,.2,c.x)+.1*c.y;}
#elif PATTERN==6
 {float w=vn(vRest*vec3(16.,34.,16.));diffuseColor.rgb*=.86+.24*smoothstep(.2,.55,w);}
#endif
 ${shell?'':'{float st=vn(vRest*vec3(95.,34.,95.));diffuseColor.rgb*=mix(1.,.84+.32*st,clamp(vAux.y*4.25,0.,1.));}'}
 float ao=vAux.x;diffuseColor.rgb*=mix(vec3(.42,.36,.46),vec3(1.),ao);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(mix(.62,.86,clamp(vAux.y*4.25,0.,1.)),.22,vAux.w);`)
    .replace('#include <opaque_fragment>',`
{float f=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=f*(diffuseColor.rgb*.75+.06)*(.4+.6*vAux.x)*(normal.y*.5+.6);
outgoingLight=mix(outgoingLight,vec3(1.,.93,.86),uFlash*.75);outgoingLight+=uGlow*(.18+f*1.5);
if(uGhost>0.){vec2 g=gl_FragCoord.xy;float d=fract(dot(floor(g),vec2(.75,.5))+h13(vec3(floor(g*.5),1.))*.25);if(d<uGhost-f*.35)discard;outgoingLight=mix(outgoingLight,vec3(.55,.9,1.),uGhost*.35+f*uGhost*.6);}}
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'animal'+(PATTERN[name]||0)+(shell?'s':'');return m}

// ----- eyes -----
const eyeTex={};
function eyeTexture(iris,slit){const k=iris+(slit||0);if(eyeTex[k])return eyeTex[k];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fffdf6';g.fillRect(0,0,128,128);const x=64,y=60;
  const col='#'+new T.Color(iris).getHexString(),r=g.createRadialGradient(x,y,6,x,y,43);r.addColorStop(0,col);r.addColorStop(.75,col);r.addColorStop(1,'#1a100c');g.fillStyle=r;g.beginPath();g.arc(x,y,42,0,7);g.fill();
  g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(x,y+16,22,0,7);g.fill();g.fillStyle='#0c0709';g.beginPath();g.ellipse(x,y,slit?9:25,slit?34:25,0,0,7);g.fill();
  g.fillStyle='#fff';g.beginPath();g.arc(x-14,y-15,10,0,7);g.fill();g.beginPath();g.arc(x+11,y+10,4,0,7);g.fill();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return eyeTex[k]=t}
let eyeGeo,lidGeo;const eyeMat={},lidMat={};
function eyes(head,info,joint,variant){eyeGeo??=(()=>{const g=new T.SphereGeometry(1,20,14),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getZ(i)>0?.5+p.getX(i)*.5:.02,p.getZ(i)>0?.5+p.getY(i)*.5:.02);return g})();
  lidGeo??=new T.SphereGeometry(1.09,18,8,0,Math.PI*2,0,Math.PI*.5);const k=info.iris+(info.slit||0);
  eyeMat[k]??=new T.MeshStandardMaterial({map:eyeTexture(info.iris,info.slit),roughness:.12,envMapIntensity:.9,emissive:0xffffff,emissiveMap:eyeTexture(info.iris,info.slit),emissiveIntensity:.18});
  const lk=info.lid+variant;if(!lidMat[lk]){const c=new T.Color(info.lid),h={};if(VARIANTS[variant]){c.getHSL(h,T.SRGBColorSpace);VARIANTS[variant](h);c.setHSL((h.h+1)%1,h.s,h.l,T.SRGBColorSpace)}c.multiplyScalar(.8);lidMat[lk]=new T.MeshStandardMaterial({color:c,roughness:.8})}
  const [x,y,z,r]=info.eye,out=[];for(const s of[1,-1]){const g=new T.Group();g.position.set(s*x-joint[0],y-joint[1],z-joint[2]);const yaw=Math.atan2(x,z+.12)*s*.55;g.rotation.y=yaw;const e=new T.Mesh(eyeGeo,eyeMat[k]);e.scale.setScalar(r);const l=new T.Mesh(lidGeo,lidMat[lk]);l.scale.setScalar(r);g.add(e,l);head.add(g);out.push({g,l,e,s})}return out}

// ----- animation helpers -----
const q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),v1=V(),v2=V(),v3=V(),v4=V(),v5=V(),eu=new T.Euler(0,0,0,'YXZ');
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
function keys(K,t,out){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],f=sm((t-a[0])/(b[0]-a[0]));for(let k=0;k<6;k++)out[k]=lerp(a[k+1],b[k+1],f);return out}
// holder pose: x,y,z in chest space (metres), yaw, pitch (+ = down), roll. right hand is -x
const HOLD={
  one:{grip2:null,idle:[-.44,-.12,.26,.15,-1.0,0],run:[-.46,-.1,.2,.1,-1.25,0],atk:[[0,-.44,-.05,.26,.15,-1,0],[.22,-.46,.36,-.02,.3,-2.5,.3],[.42,-.1,.0,.62,.55,.55,.2],[.6,.12,-.2,.5,1.0,.8,.2],[1,-.44,-.12,.26,.15,-1,0]]},
  two:{grip2:.34,idle:[-.3,-.1,.32,.75,-.75,0],run:[-.32,-.08,.3,.8,-.9,0],atk:[[0,-.3,-.05,.32,.75,-.75,0],[.35,-.2,.42,.0,.1,-2.5,0],[.52,-.06,.02,.62,.05,.45,0],[.7,-.06,-.05,.6,.05,.55,0],[1,-.3,-.05,.32,.75,-.75,0]]},
  spear:{grip2:.42,idle:[-.34,-.08,.12,.28,-.22,0],run:[-.34,-.06,.12,.3,-.45,0],atk:[[0,-.34,-.08,.12,.28,-.22,0],[.25,-.36,.02,-.25,.1,-.05,0],[.42,-.12,.04,.72,.02,.02,0],[.55,-.12,.04,.68,.02,.02,0],[1,-.34,-.08,.12,.28,-.22,0]]},
  dual:{idle:[-.42,-.14,.3,.35,-.7,0],run:[-.46,-.12,.1,.1,-.4,0],atk:[[0,-.42,-.14,.3,.35,-.7,0],[.2,-.5,.25,.0,-.5,-1.8,.6],[.45,.08,-.02,.62,1.1,.15,1.2],[.6,.2,-.12,.45,1.6,.4,1.2],[1,-.42,-.14,.3,.35,-.7,0]]},
  gun:{grip2:.34,idle:[-.2,-.02,.24,.12,.06,0],run:[-.22,-.03,.22,.5,.2,0],atk:[[0,-.16,.04,.3,.02,0,0],[.06,-.16,.08,.16,.02,-.2,0],[.35,-.16,.04,.3,.02,0,0],[1,-.16,.04,.3,.02,0,0]]},
  bow:{idle:[.1,.02,.5,0,.1,.35],run:[.14,-.04,.46,.3,.2,.5],atk:[[0,.06,.12,.56,0,0,.12],[.1,.06,.12,.5,0,0,.12],[1,.06,.12,.56,0,0,.12]]},
  sling:{idle:[.1,-.02,.5,0,.05,0],run:[.14,-.06,.46,.2,.1,0],atk:[[0,.06,.02,.56,0,0,0],[.1,.06,.03,.48,0,-.15,0],[1,.06,.02,.56,0,0,0]]},
  bomb:{idle:[-.34,.0,.34,0,-.1,0],run:[-.4,.04,.22,0,-.2,0],atk:[[0,-.4,.2,.0,0,-.6,0],[.2,-.4,.42,-.22,0,-1.2,0],[.42,-.2,.32,.55,0,.4,0],[.7,-.24,-.05,.5,0,.4,0],[1,-.34,0,.34,0,-.1,0]]},
};
export const HOLDOF={club:'one',hammer:'two',spear:'spear',blades:'dual',bow:'bow',slingshot:'sling',shotgun:'gun',blaster:'gun',bomb:'bomb'};
const PUNCH=[[0,-.36,-.1,.3,0,0,0],[.2,-.42,.02,-.08,0,0,0],[.42,-.1,.02,.74,0,0,0],[.55,-.1,.0,.68,0,0,0],[1,-.36,-.1,.3,0,0,0]];
// gait personality: step rate, stride, bounce, hip sway, forward lean, arm swing, chest roll
const GAIT={lion:[1,1,1,.8,.1,1,.7],gorilla:[.82,.85,1.2,1.7,.34,1.3,1.6],fox:[1.25,1.05,.8,1.1,.16,.8,.5],elephant:[.68,.8,1.5,1.7,.04,.7,1.3],cheetah:[1.22,1.35,.75,.5,.32,1.1,.4],croc:[.95,.8,.6,2.3,.22,.7,1.5],rhino:[.8,.85,1.4,1.4,.24,.8,1],hyena:[1.1,.95,1.5,1.3,.28,.9,1.2],zebra:[1.12,1.1,1.6,.6,.04,1,.4],leopard:[1.05,1.15,.4,1.1,.3,.7,.4],hippo:[.78,.75,1.5,2.1,.0,.8,1.6],eagle:[1.15,.85,1.2,.9,.08,.5,.6]};
export const POSES=['roar','flex','spin','bow'];
export class Animal{
  constructor(name,o={}){this.name=name;this.o={lod:0,variant:'natural',shells:0,...o};const info=this.info=META.animals[name].info,J=info.joints;
    this.group=new T.Group();this.root=new T.Group();this.group.add(this.root);
    const B=this.b={},bones=META.bones.map((n,i)=>{const b=new T.Bone();b.name=n;B[n]=b;const p=META.parent[i];b.position.fromArray(J[i]);if(p>=0)b.position.sub(V(...J[p]));b.userData.rest=b.position.clone();return b});
    META.parent.forEach((p,i)=>p>=0?bones[p].add(bones[i]):this.root.add(bones[i]));
    this.J=Object.fromEntries(META.bones.map((n,i)=>[n,V(...J[i])]));
    this.skel=new T.Skeleton(bones,J.map(j=>new T.Matrix4().makeTranslation(-j[0],-j[1],-j[2])));
    this.mat=patch(new T.MeshStandardMaterial({vertexColors:true}),name);this.mesh=new T.SkinnedMesh(geometry(name,this.o.lod,this.o.variant),this.mat);
    this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.mesh.bind(this.skel,new T.Matrix4());this.mesh.frustumCulled=false;this.root.add(this.mesh);this.mats=[this.mat];
    if(this.o.shells){const m=patch(new T.MeshStandardMaterial({vertexColors:true}),name,true),s=this.fur=new T.SkinnedMesh(shellGeo(name,this.o.lod,this.o.variant,this.o.shells),m);s.bind(this.skel,new T.Matrix4());s.frustumCulled=false;s.receiveShadow=true;this.root.add(s);this.mats.push(m)}
    this.eyes=eyes(B.head,info,J[2],this.o.variant);
    this.holder=new T.Group();this.holder.rotation.order='YXZ';B.chest.add(this.holder);this.holder2=new T.Group();this.holder2.rotation.order='YXZ';B.chest.add(this.holder2);
    this.gait=GAIT[name];this.ph=Math.random()*6;this.t=Math.random()*9;this.s={run:0,lean:0,side:0,hit:0,hx:0,hz:0,atk:0,down:0,dead:0,fly:0,sub:0,dash:0,charge:0,air:0,dir:0,ready:0,aim:0,stun:0};this.pose=[0,0,0,0,0,0];this.hold=null;this.reach=1/Math.max(.9,1);this.set(o.outfit||{})}
  // ---- outfit & weapon
  set(f){this.outfit=f;for(const k of['hat','glasses','armour']){this['_'+k]?.removeFromParent();this['_'+k]=null;const g=f[k]&&gearMesh(k,f[k]);if(!g)continue;const I=this.info,j=k==='armour'?this.J.chest:this.J.head;
      if(k==='hat'){g.position.set(I.hat[0]-j.x,I.hat[1]-j.y-.03,I.hat[2]-j.z);g.scale.setScalar(I.hw*.86)}
      else if(k==='glasses'){g.position.set(0,I.gl[1]-j.y,I.gl[2]-j.z+.045);g.scale.set(I.ey*2.3,I.ey*2.1,I.hw*.95)}
      else{const w=Math.max(.27,Math.abs(this.J.armL.x)*1.06);g.position.set(0,.12,0);g.scale.set(w,.27,w*.86)}
      (k==='armour'?this.b.chest:this.b.head).add(g);this['_'+k]=g}}
  weapon(id,skin='classic'){if(this.wid===id&&this.wsk===skin)return;this.wid=id;this.wsk=skin;this.holder.clear();this.holder2.clear();this.hold=id?HOLDOF[id]:null;this.swap=0;if(id){this.holder.add(this.w=weaponMesh(id,skin));if(id==='blades')this.holder2.add(weaponMesh(id,skin))
      if(id==='bow'){const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,.56,-.1,0,0,-.1,0,-.56,-.1],3));this.string=new T.Line(g,this.strMat??=new T.LineBasicMaterial({color:0xfff4dc}));this.holder.add(this.string);this.arrow=new T.Group();const a=new T.Mesh(new T.CylinderGeometry(.012,.012,.62,6),new T.MeshStandardMaterial({color:0xe8d3a0}));a.rotation.x=1.5708;a.position.z=.2;const h=new T.Mesh(new T.ConeGeometry(.03,.09,6),new T.MeshStandardMaterial({color:0xcfd6e0,metalness:.8,roughness:.3}));h.rotation.x=1.5708;h.position.z=.54;this.arrow.add(a,h);this.holder.add(this.arrow)}}}
  attack(dur=.4,kind='atk'){this.at={t:0,dur,kind};this.alt=!this.alt;this.s.ready=1.6}
  hurt(dx=0,dz=1,p=1){this.s.hit=Math.min(1.4,this.s.hit+p);this.s.hx=dx;this.s.hz=dz}
  flash(v=1){this.fl=v}
  act(name,dur=1){this.ac={name,t:0,dur}}
  dispose(){this.group.removeFromParent();this.mats.forEach(m=>m.dispose());this.skel.dispose()}
  ik(side,target,pole=1){ // target in chest space; two-bone arm solve
    const J=this.J,sgn=side==='L'?1:-1,S=v1.copy(J['arm'+side]).sub(J.chest),d0=v2.copy(J['fore'+side]).sub(J['arm'+side]),f0=v3.copy(J['hand'+side]).sub(J['fore'+side]),a=d0.length(),b=f0.length()+.05;
    const D=v4.copy(target).sub(S);let L=D.length();const m=a+b-.01;if(L>m){D.multiplyScalar(m/L);L=m}if(L<.12){D.setLength(.12);L=.12}
    const x=(a*a-b*b+L*L)/(2*L),h=Math.sqrt(Math.max(0,a*a-x*x)),n=D.clone().divideScalar(L),p=v5.set(sgn*.9*pole,-1,-.35);p.addScaledVector(n,-p.dot(n)).normalize();
    const E=n.clone().multiplyScalar(x).addScaledVector(p,h);q1.setFromUnitVectors(d0.normalize(),E.clone().normalize());this.b['arm'+side].quaternion.copy(q1);
    q2.setFromUnitVectors(f0.normalize(),D.sub(E).normalize());this.b['fore'+side].quaternion.copy(q1.invert().multiply(q2))}
  // st: {speed, dir (move angle relative to facing), aiming, reload(0..1), charge, fly, sub, stun, down, dead, dash, eat, lift}
  update(dt,st={}){dt=Math.min(dt,.05);const s=this.s,b=this.b,[rate,stride,bounce,sway,lean,swing,roll]=this.gait,k=(n,v,r=12)=>s[n]=lerp(s[n],v,1-Math.exp(-r*dt));this.t+=dt;const t=this.t;
    for(const n in b)b[n].quaternion.identity();b.hips.position.copy(b.hips.userData.rest);this.root.position.set(0,0,0);this.root.rotation.set(0,0,0);this.root.scale.setScalar(1);
    const R=(n,x=0,y=0,z=0)=>{eu.set(x,y,z,'YXZ');b[n].quaternion.multiply(q3.setFromEuler(eu))};
    const sp=st.speed||0,run=k('run',cl(sp/6.2,0,1.5),14);let dir=st.dir||0,back=Math.abs(dir)>1.9;if(back)dir=dir>0?dir-Math.PI:dir+Math.PI;k('dir',run>.08?dir:0,10);
    k('charge',st.charge?1:0,12);k('fly',st.fly?1:0,6);k('sub',st.sub?1:0,7);k('down',st.down?1:0,8);k('dead',st.dead?1:0,st.dead?7:20);k('dash',st.dash?1:0,18);k('stun',st.stun?1:0,10);s.hit*=Math.exp(-7*dt);s.ready=Math.max(0,s.ready-dt);
    this.ph+=dt*(back?-1:1)*(5.2+run*7.5)*rate*(run>.03?1:0);const p=this.ph,S=Math.sin(p),Cc=Math.cos(p),r=Math.min(1,run*1.15),br=Math.sin(t*2.1*(.7+rate*.3));
    // idle breathing + weight shift
    const idle=1-r,shift=Math.sin(t*.7)*idle;R('hips',0,0,shift*.03);R('chest',br*.018*idle,shift*.05,-shift*.035);b.hips.position.y+=br*.006*idle;b.hips.position.x+=shift*.018;
    // locomotion
    const A=.82*stride*r;b.hips.position.y+=(Math.abs(Cc)-.55)*.065*bounce*r-.03*r;R('hips',.08*r*lean*3,s.dir*.75-S*.12*r*sway,Cc*.055*sway*r);R('chest',lean*r*.55,-s.dir*.75+S*.16*r*sway*.7,-Cc*.05*roll*r);
    for(const [d,q] of[['L',1],['R',-1]]){const th=-S*q*A,kn=Math.max(0,Cc*q)*1.35*r+.12*r;R('leg'+d,th-.12*r,0,-shift*.03);R('shin'+d,kn);R('foot'+d,-th*.35-kn*.25+Math.max(0,S*q)*.25*r)}
    R('head',-lean*r*.4+Math.sin(p*2)*.03*r-br*.012,st.look||Math.sin(t*.53)*.12*idle,Cc*.03*roll*r);
    // tail, ears, trunk follow through
    const tw=Math.sin(t*(1.6+r*5));R('tail1',-.1+r*.25,tw*.22+S*.16*r*sway,0);R('tail2',Math.sin(t*1.3)*.08,Math.sin(t*(1.6+r*5)-.8)*.28,0);R('tail3',.0,Math.sin(t*(1.6+r*5)-1.6)*.34,0);
    const fk=Math.max(0,Math.sin(t*1.7+3)-.93)*9,big=this.name==='elephant';R('earL',r*-.25,big?-.3+Math.sin(t*2.2)*.22-r*.4:0,-fk*.35-r*.2);R('earR',r*-.25,big?.3-Math.sin(t*2.2+.3)*.22+r*.4:0,fk*.25+r*.2);
    if(big){R('trunk1',.05+Math.sin(t*1.4)*.07-r*.2,Math.sin(t*1.1)*.1);R('trunk2',Math.sin(t*1.4-.6)*.12,Math.sin(t*1.1-.5)*.16);R('trunk3',Math.sin(t*1.4-1.2)*.2,0)}
    // free arms
    const free=(d,q)=>{R('arm'+d,S*q*.75*swing*r+(this.name==='gorilla'?-.12:0),0,q*(-.08+br*.02*idle+.1*r));R('fore'+d,-.25-.75*r-Math.max(0,-S*q)*.4*r)};
    let jaw=0,brow=.35,blink=0,wide=0;const H=HOLD[this.hold];let at=this.at,ap=0;if(at){at.t+=dt/at.dur;if(at.t>=1)this.at=at=null;else ap=at.t}
    const reach=this.J.armL.x/.28,P=this.pose;const emo=this.ac&&/^(emote|pose|roar|smash|bite)/.test(this.ac.name);
    if(H&&!emo&&!st.down&&!st.dead&&s.fly<.5&&!st.stow){const aim=(st.aiming||s.ready>0)&&/gun|bow|sling/.test(this.hold)?1:0;k('aim',aim,14);
      if(at)keys(H.atk,ap,P);else for(let i=0;i<6;i++){const base=lerp(H.idle[i],H.run[i],r);P[i]=lerp(P[i],lerp(base,H.atk[0][i+1],s.aim),1-Math.exp(-16*dt))}
      const pw=at?.kind==='power'?1.25:1;this.holder.visible=true;this.holder.position.set(P[0]*reach,P[1]+.12+br*.008,P[2]*pw+(reach-1)*.12);this.holder.rotation.set(P[4]+S*.05*r,P[3]-(at||s.aim>.5?0:s.dir*.2),P[5]);
      const tw2=at&&!/gun|bow|sling/.test(this.hold)?Math.sin(cl((ap-.1)/.6)*Math.PI*2)*-.55*pw:0;R('chest',at?Math.sin(ap*Math.PI)*.16:0,tw2,0);if(at&&!/gun|bow|sling/.test(this.hold)){R('hips',0,tw2*.35);jaw=Math.sin(ap*Math.PI)*.5;brow=.75}
      const g=v4.clone().set(0,0,0).add(this.holder.position);this.ik('R',this.hold==='bow'||this.hold==='sling'?this.pull(st,ap,at):g);
      if(this.hold==='bow'||this.hold==='sling')this.ik('L',V(0,this.hold==='bow'?0:-.04,this.hold==='bow'?.1:0).applyEuler(this.holder.rotation).add(this.holder.position));
      else if(H.grip2){let z=H.grip2;const rl=st.reload;if(rl>0&&rl<1){const u=Math.sin(rl*Math.PI);z-=u*.25;this.holder.rotation.x-=u*.45;this.holder.rotation.z+=u*.5;R('head',.25*u)}this.ik('L',V(0,rl>0&&rl<1?-.16*Math.sin(rl*Math.PI*3)**2:0,z).applyEuler(this.holder.rotation).add(this.holder.position))}
      else if(this.hold==='dual'){const u=at?keys(H.atk,cl(ap*1.15-.18),[0,0,0,0,0,0]):P;this.holder2.position.set(-u[0]*reach,u[1]+.12,u[2]*pw);this.holder2.rotation.set(u[4]-S*.05*r,-u[3],-u[5]);this.ik('L',v4.clone().copy(this.holder2.position))}
      else free('L',1)
      if(this.hold==='bomb')this.holder.visible=!at||ap<.42||ap>.85;
    }else{this.holder.visible=!(st.down||st.dead||st.stow||s.fly>.5||emo);this.holder2.visible=this.holder.visible;
      if(at&&!st.down){keys(PUNCH,ap,P);const d=this.alt?'L':'R',o=this.alt?'R':'L',x=(this.alt?-1:1)*P[0]*reach;this.ik(d,V(x,P[1]+.1,P[2]));free(o,o==='L'?1:-1);R('chest',.1,(this.alt?-1:1)*Math.sin(cl((ap-.1)/.6)*6.28)*-.5);jaw=.4*Math.sin(ap*3.14);brow=.8}
      else{free('L',1);free('R',-1)}}
    if(this.hold==='dual'&&H)this.holder2.visible=this.holder.visible;
    if(this.string){const pl=this.pl||0;const a=this.string.geometry.attributes.position;a.setZ(1,-.1-pl*.32);a.needsUpdate=true;this.arrow.position.z=-.1-pl*.32;this.arrow.visible=!at||ap>.55}
    // special movement states
    if(s.charge>.01){const c=s.charge;R('hips',c*.45);R('chest',c*.35);R('head',c*(this.name==='elephant'?-.5:.15));brow=1;jaw=Math.max(jaw,.2)}
    if(s.dash>.01){const c=s.dash;this.root.position.y+=Math.sin(cl(st.dashT??.5)*Math.PI)*.75*c;R('hips',c*.5);for(const d of['L','R']){R('leg'+d,-1.0*c);R('shin'+d,1.4*c)}R('head',-.4*c)}
    if(s.fly>.01){const f=s.fly,w=Math.sin(t*9);this.root.position.y+=f*(2.1+w*.09+(st.lift||0));R('hips',f*(.35+.55*r));R('head',-f*(.3+.45*r));for(const[d,q]of[['L',1],['R',-1]]){b['arm'+d].quaternion.slerp(q3.setFromEuler(eu.set(.1,q*-.25,q*(1.05+w*.75),'YXZ')),f);b['fore'+d].quaternion.slerp(q3.setFromEuler(eu.set(0,q*-.2,q*(.35+Math.sin(t*9-.7)*.45),'YXZ')),f);R('leg'+d,.5*f);R('shin'+d,.5*f)}}
    if(s.sub>.01){this.root.position.y-=s.sub*(.95+Math.sin(t*3)*.03);R('hips',s.sub*.5);R('head',-s.sub*.6)}
    if(s.stun>.02){R('head',.15*s.stun,0,Math.sin(t*7)*.25*s.stun);R('chest',.15*s.stun,0,Math.sin(t*7-1)*.1*s.stun);wide=s.stun}
    if(s.hit>.02){const h=s.hit;R('chest',s.hz*.38*h,0,-s.hx*.35*h);R('head',s.hz*.35*h,0,-s.hx*.3*h);b.hips.position.y-=.05*h;blink=Math.max(blink,h*.8);jaw=Math.max(jaw,h*.5)}
    if(s.down>.01){const d=s.down;R('hips',1.25*d);b.hips.position.y-=.42*d;R('head',-.85*d);for(const[a,q]of[['L',1],['R',-1]]){R('arm'+a,-1.7*d+Math.sin(t*2+q)*.18*d);R('leg'+a,.1*d)}blink=Math.max(blink,.35*d);jaw=.15}
    if(s.dead>.01){const d=s.dead;st.deadT=(st.deadT||0)+dt;R('hips',-1.42*d);b.hips.position.y=lerp(b.hips.position.y,.24,d);b.hips.position.z-=.3*d;for(const[a,q]of[['L',1],['R',-1]]){R('arm'+a,-.6*d,0,q*1.15*d);R('leg'+a,-.45*d,0,q*.28*d);R('shin'+a,.5*d)}blink=1;jaw=.4*d}
    // named actions
    const a=this.ac;if(a){a.t+=dt/a.dur;const u=cl(a.t);if(a.t>=1&&!a.loop)this.ac=null;else{if(a.loop&&a.t>1)a.t=0;const e=Math.min(1,u*8,(1-u)*8),both=(x,y,z,f)=>{for(const[d,q]of[['L',1],['R',-1]]){b['arm'+d].quaternion.slerp(q3.setFromEuler(eu.set(x,q*y,q*z,'YXZ')),e);b['fore'+d].quaternion.slerp(q3.setFromEuler(eu.set(f,0,0,'YXZ')),e)}};
      const q=t*8;switch(a.name){
      case'roar':case'pose:roar':{const g=Math.sin(u*Math.PI);R('chest',-.2*g);R('head',-.28*g+Math.sin(t*40)*.03*g);both(-.35,0,.95,-.7);jaw=1.1*g;brow=1;R('trunk1',-1.4*g);R('trunk2',-.8*g);R('trunk3',-.6*g);break}
      case'smash':{const g=u<.4?sm(u/.4):1-sm((u-.4)/.18),h=u<.4?g:0;both(u<.4?-2.9*g:-2.9*g-.7*(1-u),.0,.15,-.2);R('hips',u<.4?-.2*g:.55*(1-sm((u-.55)/.4)));this.root.position.y+=Math.sin(cl(u/.45)*Math.PI)*.9;jaw=.8;brow=1;break}
      case'bite':{const g=Math.sin(u*Math.PI);R('hips',.5*g);R('head',-.5*g*(u<.45?1:-.3));both(-.8,.2,.5,-.5);jaw=u<.45?1.3*sm(u/.4):0;brow=1;break}
      case'pose:flex':both(-.15,0,1.45+Math.sin(q*.5)*.05,0);b.foreL.quaternion.slerp(q3.setFromEuler(eu.set(0,0,1.75,'YXZ')),e);b.foreR.quaternion.slerp(q3.setFromEuler(eu.set(0,0,-1.75,'YXZ')),e);R('chest',-.12,Math.sin(q*.35)*.35);R('hips',0,0,Math.sin(q*.35)*.05);jaw=.35;break;
      case'pose:spin':{this.root.rotation.y=sm(cl(u*1.6))*Math.PI*4;this.root.position.y+=Math.abs(Math.sin(u*Math.PI*3))*.4;both(-2.6,.1,.35,-.3);jaw=.6;break}
      case'pose:bow':{const g=Math.sin(cl(u*1.2)*Math.PI);R('hips',.75*g);R('head',.25*g);b.armR.quaternion.slerp(q3.setFromEuler(eu.set(-.9,.7,0,'YXZ')),e);b.foreR.quaternion.slerp(q3.setFromEuler(eu.set(-1.1,0,0,'YXZ')),e);b.armL.quaternion.slerp(q3.setFromEuler(eu.set(.5,0,.5,'YXZ')),e);break}
      case'emote:dance':{R('hips',0,Math.sin(q)*.35,Math.sin(q)*.14);b.hips.position.y+=Math.abs(Math.sin(q))*.07;both(-1.4+Math.sin(q)*.9,0,.4,-1.0);R('head',Math.sin(q*2)*.12,0,Math.sin(q)*.18);jaw=.35;break}
      case'emote:wave':b.armR.quaternion.slerp(q3.setFromEuler(eu.set(-.2,0,-2.2,'YXZ')),e);b.foreR.quaternion.slerp(q3.setFromEuler(eu.set(0,0,-.35+Math.sin(t*11)*.45,'YXZ')),e);R('head',0,0,.12);jaw=.3;break;
      case'emote:laugh':R('chest',-.2+Math.sin(t*17)*.06);R('head',-.3+Math.sin(t*17)*.06);both(-.9,-.55,.1,-1.6);jaw=.7+Math.sin(t*17)*.2;blink=.75;break;
      case'emote:cry':R('chest',.3);R('head',.4+Math.sin(t*9)*.05);both(-1.7,-.5,.1,-1.7);blink=.85;brow=0;break;
      case'emote:taunt':both(-1.35,.2,0,-.5+Math.sin(t*9)*.6);R('head',0,Math.sin(t*5)*.25);brow=1;jaw=.2;break;
      case'emote:jump':this.root.position.y+=Math.abs(Math.sin(q*.6))*.65;both(-2.7,0,.3,-.2);jaw=.5;for(const d of['L','R'])R('shin'+d,.6*Math.abs(Math.sin(q*.6)));break;
      case'pose:sad':R('hips',.15);R('chest',.32+Math.sin(t*2)*.03);R('head',.5,Math.sin(t*1.2)*.2);both(.05,0,-.06,-.1);blink=.45;brow=0;break;
      case'pick':R('hips',.7*Math.sin(u*Math.PI));b.hips.position.y-=.18*Math.sin(u*Math.PI);break;
      case'eat':b.armL.quaternion.slerp(q3.setFromEuler(eu.set(-1.9,-.5,0,'YXZ')),e);b.foreL.quaternion.slerp(q3.setFromEuler(eu.set(-1.3,0,0,'YXZ')),e);R('head',-.35);jaw=.3;break}}}
    // face
    const bk=(t%3.7)<.14||(t%6.1>4&&t%6.1<4.12)?1:0;blink=Math.max(blink,bk,s.dead);R('jaw',jaw*.42);
    for(const e of this.eyes){const o=cl(blink)*1.45+(.28+brow*.34)*(1-cl(blink))-wide*.3;e.l.rotation.set(-1.02+o,0,0);e.g.rotation.z=e.s*(brow-.35)*-.42;e.e.rotation.y=(st.look||0)*.6;e.e.scale.y=e.e.scale.x}
    this.fl=Math.max(0,(this.fl||0)-dt*6);for(const m of this.mats){const u=m.userData.u;u.uFlash.value=this.fl;u.uGhost.value=lerp(u.uGhost.value,st.ghost||0,1-Math.exp(-10*dt));u.uGlow.value.set(st.glow||0).multiplyScalar(st.glow?.8+.3*Math.sin(t*9):0);u.uTime.value=t;u.uSway.value.set(-Math.sin(s.dir)*r*.5,r*.25,-Math.cos(s.dir)*r*.7)}
    const gh=(st.ghost||0)>.5;this.eyes.forEach(e=>e.g.visible=!gh);if(st.scale)this.root.scale.setScalar(st.scale)}
  pull(st,ap,at){const want=(st.aiming||this.s.ready>0)?1:0;this.pl=at&&ap<.55?0:lerp(this.pl||0,want*(at?sm((ap-.55)/.45):1),.25);return V(0,this.hold==='sling'?.27:0,-.12-this.pl*.32).applyEuler(this.holder.rotation).add(this.holder.position)}
}
export const animalInfo=n=>META.animals[n].info;
