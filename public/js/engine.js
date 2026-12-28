// Renderer, quality presets, lighting and post-processing.
import * as T from 'three';
export const QUALITY={
  low:{pr:.8,shadow:0,lod:1,shells:0,grass:.35,post:0,far:46,parts:.45,aniso:1},
  medium:{pr:1.15,shadow:1024,lod:1,shells:0,grass:.65,post:0,far:60,parts:.75,aniso:2},
  high:{pr:1.6,shadow:2048,lod:0,shells:5,grass:1,post:1,far:80,parts:1,aniso:4},
  ultra:{pr:2,shadow:4096,lod:0,shells:9,grass:1.4,post:2,far:110,parts:1.3,aniso:8},
};
export const THEMES={
  jungle:{sky:0xbfe3cf,fog:[34,92],sun:0xffe7b0,si:3.3,dir:[.55,1,.35],hs:0xc8f0ff,hg:0x5c7a34,hi:1.5,a:[0x3f7f2c,0x6fae3a],path:0xa87844,sand:0xc9a868,wet:0x5a5a34,rock:[0x8b9088,0x5f8a3c],w1:0x35c1b4,w2:0x0f5f78,foam:0xf2fff6,leaf:[0x2f7a2c,0x9bd04a],grass:[0x357a26,0xb4dc52]},
  savannah:{sky:0xffe3b0,fog:[42,115],sun:0xffd79a,si:3.6,dir:[.75,.85,.2],hs:0xffeccc,hg:0xb58a4a,hi:1.35,a:[0xbd8a3c,0xd9ae52],path:0xb87440,sand:0xd9b070,wet:0x8a6a3a,rock:[0xb98d68,0xd8a86c],w1:0x5cc7c0,w2:0x1f7285,foam:0xfff6e0,leaf:[0x5f8a32,0xb4c04c],grass:[0xb98a2e,0xf6d878]},
  island:{sky:0xa8e6f5,fog:[46,125],sun:0xfff0c8,si:3.7,dir:[-.5,1,.45],hs:0xd4f6ff,hg:0xc2a56a,hi:1.55,a:[0x5a9f3c,0x8fc04a],path:0xe8cf98,sand:0xeccf94,wet:0xcaa870,rock:[0xa8a49c,0x86ad58],w1:0x4fe0d4,w2:0x0a7fb4,foam:0xffffff,leaf:[0x2f8f3c,0xa4dc58],grass:[0x4a9a34,0xc8e868]},
  volcano:{sky:0x6a3a3a,fog:[30,88],sun:0xffc49a,si:3.3,dir:[-.6,.9,-.3],hs:0xe8b0a8,hg:0x5a4048,hi:1.7,a:[0x4f454e,0x6f5f62],path:0x8f6a58,sand:0x4a3238,wet:0x2a1a20,rock:[0x584b55,0x7a5a58],w1:0xffd23f,w2:0xf0440e,foam:0x2a1216,leaf:[0x3a2c30,0xff6a2a],grass:[0x8a4a2a,0xf0a040]},
  frozen:{sky:0xb4d4f0,fog:[40,125],bl:.1,sun:0xffe9cc,si:2.9,dir:[.5,.8,-.5],hs:0xb8d8ff,hg:0x7f9ccc,hi:1.25,a:[0xb0c6e4,0xdce8f6],path:0x9fb4d2,sand:0xb8d0e8,wet:0xb8d4ec,rock:[0x8c9cb4,0xffffff],w1:0xa8e0f8,w2:0x5aa4d8,foam:0xffffff,leaf:[0x2a6a62,0xf4fbff],grass:[0x7aa4b8,0xf0f8ff]},
};
export class Engine{
  constructor(canvas,quality){this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',stencil:false});const r=this.r;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02;r.shadowMap.type=T.PCFSoftShadowMap;r.info.autoReset=false;
    this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(38,1,.5,220);this.scale=1;this.ft=16;this.setQuality(quality)}
  setQuality(q){this.q=QUALITY[q]?q:'medium';this.Q=QUALITY[this.q];this.r.shadowMap.enabled=!!this.Q.shadow;this.scale=1;this.comp=null;this.sun&&this.light(this.theme);this.resize()}
  resize(){const w=innerWidth,h=innerHeight;this.w=w;this.h=h;this.pr=Math.min(devicePixelRatio||1,this.Q.pr)*this.scale;if(this.Q.pr<1)this.pr=Math.min(devicePixelRatio||1,1.5)*this.Q.pr*this.scale;this.r.setPixelRatio(this.pr);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();if(this.comp){this.comp.setPixelRatio(this.pr);this.comp.setSize(w,h)}}
  async post(){const lv=this.Q.post;if(!lv||this.comp||this.loading)return;this.loading=1;try{const J='three/addons/postprocessing/';const[{EffectComposer},{RenderPass},{UnrealBloomPass},{OutputPass},ao]=await Promise.all([import(J+'EffectComposer.js'),import(J+'RenderPass.js'),import(J+'UnrealBloomPass.js'),import(J+'OutputPass.js'),lv>1?import(J+'GTAOPass.js'):null]);
      const c=new EffectComposer(this.r,new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4}));c.addPass(this.rp=new RenderPass(this.scene,this.cam));if(ao){const g=new ao.GTAOPass(this.scene,this.cam,this.w,this.h);g.updateGtaoMaterial({radius:.7,distanceExponent:1.4,thickness:1,scale:1.1,samples:10});c.addPass(g)}c.addPass(this.bloom=new UnrealBloomPass(new T.Vector2(this.w/2,this.h/2),THEMES[this.theme]?.bl??.3,.55,.95));c.addPass(new OutputPass());if(this.Q.post===lv){this.comp=c;c.setPixelRatio(this.pr);c.setSize(this.w,this.h)}}catch(e){this.Q={...this.Q,post:0}}this.loading=0}
  light(theme){this.theme=theme;const t=THEMES[theme],s=this.scene;if(this.bloom)this.bloom.strength=t.bl??.3;for(const o of[this.sun,this.sun?.target,this.hemi])o&&(s.remove(o),o.dispose?.());s.background=new T.Color(t.sky);s.fog=new T.Fog(t.sky,...t.fog);
    this.hemi=new T.HemisphereLight(t.hs,t.hg,t.hi*.62);const d=this.sun=new T.DirectionalLight(t.sun,t.si*.74);this.sd=new T.Vector3(...t.dir).normalize();if(this.Q.shadow){d.castShadow=true;d.shadow.mapSize.setScalar(this.Q.shadow);const c=d.shadow.camera;this.span=26;c.left=c.bottom=-26;c.right=c.top=26;c.near=1;c.far=90;d.shadow.bias=-.0004;d.shadow.normalBias=.045;d.shadow.radius=2.5}s.add(this.hemi,d,d.target);
    // soft studio-like sky reflection for metal, eyes and water
    const e=new T.Scene(),g=new T.SphereGeometry(10,24,16),p=g.attributes.position,c=[],a=new T.Color(t.hs),b=new T.Color(t.hg),m=new T.Color(t.sky),q=new T.Color();for(let i=0;i<p.count;i++){const y=p.getY(i)/10;q.copy(m).lerp(y>0?a:b,Math.min(1,Math.abs(y)*1.6)).multiplyScalar(y>0?1.15:.55);c.push(q.r,q.g,q.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));e.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));const sb=new T.Mesh(new T.SphereGeometry(1.5),new T.MeshBasicMaterial({color:new T.Color(t.sun).multiplyScalar(14)}));sb.position.copy(this.sd).multiplyScalar(8);e.add(sb);
    const pm=new T.PMREMGenerator(this.r);this.env?.dispose();this.env=pm.fromScene(e,.03).texture;pm.dispose();s.environment=this.env;s.environmentIntensity=.34}
  follow(p){if(!this.sun)return;const k=this.Q.shadow?52/this.Q.shadow*4:1;const x=Math.round(p.x/k)*k,z=Math.round(p.z/k)*k;this.sun.target.position.set(x,0,z);this.sun.position.set(x,0,z).addScaledVector(this.sd,45)}
  // dynamic resolution keeps the frame rate up on slow phones
  adapt(ms){this.ft+=(Math.min(ms,100)-this.ft)*.04;this.ac=(this.ac||0)+ms;if(this.ac<2500||this.fixed)return;this.ac=0;const s=this.scale;if(this.ft>21&&s>.55)this.scale=Math.max(.55,s-.1);else if(this.ft<14.5&&s<1)this.scale=Math.min(1,s+.05);if(s!==this.scale)this.resize()}
  render(){this.r.info.reset();if(this.Q.post&&!this.comp)this.post();if(this.comp)this.comp.render();else this.r.render(this.scene,this.cam)}
}
export const isTouch=()=>matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
export const autoQuality=()=>{const m=navigator.deviceMemory||4,c=navigator.hardwareConcurrency||4;return isTouch()?(m<=3||c<=4?'low':'medium'):(c>=8?'high':'medium')};
export const disposeTree=o=>o.traverse(c=>{if(c.isMesh||c.isPoints){if(!c.userData.keep)c.geometry?.dispose();for(const m of[c.material].flat())if(m&&!c.userData.keep)m.dispose()}});
