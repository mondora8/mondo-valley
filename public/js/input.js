// Keyboard, mouse and touch. Every key and every on-screen control can be changed in Settings.
import {B} from '../shared/data.js';
export const KEYS={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',ability:'KeyQ',pick:'KeyE',w1:'Digit1',w2:'Digit2',dash:'Space',heal:'KeyF',swap:'KeyR',emote:'KeyT',map:'KeyM'};
export const KEYNAMES={up:'Move up',down:'Move down',left:'Move left',right:'Move right',ability:'Special ability',pick:'Pick up',w1:'Weapon 1',w2:'Weapon 2',dash:'Dash',heal:'Drink potion',swap:'Swap weapon',emote:'Emotes and calls',map:'Large map'};
export const keyLabel=k=>k==='Mouse0'?'Left mouse':k==='Mouse2'?'Right mouse':k?.replace(/^Key|^Digit/,'').replace('Arrow','')||'–';
export class Input{
  constructor(root,set){this.root=root;this.set=set;this.k=new Set();this.mouse={x:innerWidth/2,y:innerHeight/2,l:0,r:0};this.touch=false;this.L=null;this.R=null;this.tap=0;this.btn=0;this.once=0;this.on=false;this.aimA=0;this.cb={};
    const w=(e,f,o)=>addEventListener(e,f,o);
    w('keydown',e=>{if(!this.on||e.target.matches?.('input,select,textarea'))return;const K=set().keys;if(Object.values(K).includes(e.code)||/^Arrow|^Tab$/.test(e.code))e.preventDefault();if(e.repeat)return;this.k.add(e.code);if(e.code===K.emote)this.cb.emote?.();if(e.code===K.map)this.cb.map?.();if(e.code==='Escape')this.cb.menu?.();if(e.code===K.swap)this.once|=this.cb.other?.()||0});
    w('keyup',e=>this.k.delete(e.code));w('blur',()=>this.clear());
    w('mousemove',e=>{this.mouse.x=e.clientX;this.mouse.y=e.clientY});root.addEventListener('mousedown',e=>{if(this.touch||!this.on||e.target.closest('button'))return;if(e.button===0)this.mouse.l=1;if(e.button===2)this.mouse.r=1});w('mouseup',e=>{if(e.button===0)this.mouse.l=0;if(e.button===2)this.mouse.r=0});root.addEventListener('contextmenu',e=>e.preventDefault());
    root.addEventListener('wheel',e=>{if(this.on&&Math.abs(e.deltaY)>4)this.once|=this.cb.other?.()||0},{passive:true});
    w('touchstart',()=>{if(!this.touch){this.touch=true;document.body.classList.add('touch')}},{passive:true})}
  clear(){this.k.clear();this.mouse.l=this.mouse.r=0;this.L=this.R=null;this.btn=0;this.once=0;this.draw?.()}
  // builds the on-screen sticks and buttons inside the HUD
  mount(h){this.h=h;const zone=h.querySelector('#zoneL'),q=s=>h.querySelector(s),stick=q('#stick'),knob=q('#stick i'),atk=q('#bAtk'),ak=q('#bAtk i');
    this.draw=()=>{const l=this.L;stick.classList.toggle('on',!!l);stick.classList.toggle('fl',!!l&&!l.fixed);if(l){if(!l.fixed){stick.style.left=l.x0+'px';stick.style.top=l.y0+'px'}knob.style.transform=`translate(${l.dx*46}px,${l.dy*46}px)`}else{knob.style.transform='';stick.style.left=stick.style.top=''}const r=this.R;atk.classList.toggle('on',!!r);ak.style.transform=r?`translate(${r.dx*34}px,${r.dy*34}px)`:''};
    const vec=(o,e,R)=>{let x=(e.clientX-o.x0)/R,y=(e.clientY-o.y0)/R;const m=Math.hypot(x,y);if(m>1){if(o.follow){o.x0+=(x-x/m)*R;o.y0+=(y-y/m)*R}x/=m;y/=m}o.dx=x;o.dy=y;o.m=Math.min(1,m)};
    zone.onpointerdown=e=>{if(this.L||document.body.classList.contains('layout'))return;e.preventDefault();zone.setPointerCapture(e.pointerId);const b=stick.getBoundingClientRect(),fx=this.set().fixedStick;this.L={id:e.pointerId,x0:fx?b.left+b.width/2:e.clientX,y0:fx?b.top+b.height/2:e.clientY,dx:0,dy:0,m:0,fixed:fx,follow:!fx};if(fx)vec(this.L,e,56);this.draw()};
    zone.onpointermove=e=>{if(this.L?.id===e.pointerId){vec(this.L,e,56/this.set().sens);this.draw()}};zone.onpointerup=zone.onpointercancel=e=>{if(this.L?.id===e.pointerId){this.L=null;this.draw()}};
    atk.onpointerdown=e=>{if(this.R||document.body.classList.contains('layout'))return;e.preventDefault();e.stopPropagation();atk.setPointerCapture(e.pointerId);const b=atk.getBoundingClientRect();this.R={id:e.pointerId,x0:b.left+b.width/2,y0:b.top+b.height/2,dx:0,dy:0,m:0,t:performance.now()};this.draw()};
    atk.onpointermove=e=>{if(this.R?.id===e.pointerId){vec(this.R,e,58/this.set().sens);if(this.R.m>.3)this.R.drag=1;this.draw()}};
    atk.onpointerup=atk.onpointercancel=e=>{const r=this.R;if(r?.id!==e.pointerId)return;this.tap=r.drag?0:.16;if(r.drag&&this.cb.lob?.()){this.rel={a:Math.atan2(r.dx,r.dy),r:r.m,t:.1}}this.R=null;this.draw()};
    for(const[s,b]of[['#bPow',B.POWER],['#bAb',B.ABILITY],['#bDash',B.DASH],['#bHeal',B.HEAL],['#bPick',B.PICK],['#w0',B.W1],['#w1',B.W2]]){const el=q(s);el.onpointerdown=e=>{if(document.body.classList.contains('layout'))return;e.preventDefault();e.stopPropagation();el.setPointerCapture?.(e.pointerId);this.btn|=b;this.once|=b;el.classList.add('dn')};el.onpointerup=el.onpointercancel=()=>{this.btn&=~b;el.classList.remove('dn')}}}
  // called once per simulation step. aimAt(x,y) turns a screen point into {a,r}; auto() finds a target
  sample(dt,aimAt,auto){const K=this.set().keys,k=c=>this.k.has(c),S=this.set();let mx=(k(K.right)||k('ArrowRight')?1:0)-(k(K.left)||k('ArrowLeft')?1:0),mz=(k(K.down)||k('ArrowDown')?1:0)-(k(K.up)||k('ArrowUp')?1:0),b=this.once|this.btn,a=this.aimA,r=1,aiming=0;this.once=0;const m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m}
    if(this.L&&this.L.m>.12){const s=Math.min(1,(this.L.m-.12)/.7),l=Math.hypot(this.L.dx,this.L.dy)||1;mx=this.L.dx/l*s;mz=this.L.dy/l*s}
    if(k(K.ability))b|=B.ABILITY;if(k(K.pick))b|=B.PICK;if(k(K.w1))b|=B.W1;if(k(K.w2))b|=B.W2;if(k(K.dash))b|=B.DASH;if(k(K.heal))b|=B.HEAL;
    if(this.touch){const t=S.autoAim?auto():null;if(this.R?.drag){a=Math.atan2(this.R.dx,this.R.dy);r=this.R.m;aiming=1;if(!this.cb.lob?.()&&this.R.m>.45)b|=B.ATTACK;if(t&&Math.abs(Math.atan2(Math.sin(t.a-a),Math.cos(t.a-a)))<.2)a=t.a}
      else if(this.rel){a=this.rel.a;r=this.rel.r;b|=B.ATTACK;this.rel.t-=dt;if(this.rel.t<=0)this.rel=null}
      else if(this.R||this.tap>0||(b&(B.POWER|B.ABILITY))){if(this.R||this.tap>0)b|=B.ATTACK;this.tap-=dt;if(t){a=t.a;r=t.r}else if(m||this.L)a=Math.atan2(mx,mz)}
      else if(mx||mz)a=Math.atan2(mx,mz)}
    else{const p=aimAt(this.mouse.x,this.mouse.y);a=p.a;r=p.r;aiming=1;if(this.mouse.l)b|=B.ATTACK;if(this.mouse.r)b|=B.POWER}
    this.aimA=a;this.aimR=r;this.aiming=aiming;return{mx,mz,a,b,r:Math.max(.15,r)}}
}
