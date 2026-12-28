// All sound is synthesised in the browser: no audio files to download.
let c,master,mus,sfx,noiseB,ambN=[],timer=null,V={music:.6,sfx:.8},song=null,step=0,next=0,intensity=0;
export function unlock(){if(!c){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{c=new A()}catch{return}master=c.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=5;master.connect(c.destination);mus=c.createGain();sfx=c.createGain();mus.connect(master);sfx.connect(master);volume(V.music,V.sfx);noiseB=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;if(pend)music(pend);if(pa)ambience(pa)}if(c.state==='suspended')c.resume().catch(()=>{})}
export function volume(m,s){V={music:m,sfx:s};if(c){mus.gain.value=m*m*.55;sfx.gain.value=s*s}}
export const suspend=v=>{if(c)v?c.suspend():c.resume()};
const now=()=>c.currentTime;
function env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,p),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function tone(o){const t=(o.t??now())+(o.w||0),s=c.createOscillator(),g=c.createGain();s.type=o.k||'sine';s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(Math.max(20,o.f2),t+(o.d||.2));if(o.vib){const l=c.createOscillator(),q=c.createGain();l.frequency.value=o.vib[0];q.gain.value=o.vib[1];l.connect(q).connect(s.frequency);l.start(t);l.stop(t+o.d+.1)}env(g,t,o.a||.004,o.v||.3,o.d||.2);let n=s;if(o.lp){const b=c.createBiquadFilter();b.type=o.ft||'lowpass';b.frequency.setValueAtTime(o.lp,t);if(o.lp2)b.frequency.exponentialRampToValueAtTime(o.lp2,t+o.d);b.Q.value=o.q||1;n.connect(b);n=b}n.connect(g).connect(o.out||sfx);s.start(t);s.stop(t+(o.a||.004)+(o.d||.2)+.05)}
function noise(o){const t=(o.t??now())+(o.w||0),s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=noiseB;s.playbackRate.value=o.r||1;b.type=o.ft||'bandpass';b.frequency.setValueAtTime(o.f||1000,t);if(o.f2)b.frequency.exponentialRampToValueAtTime(o.f2,t+o.d);b.Q.value=o.q||1;env(g,t,o.a||.003,o.v||.3,o.d||.15);s.connect(b).connect(g).connect(o.out||sfx);s.start(t,Math.random());s.stop(t+(o.a||.003)+(o.d||.15)+.05)}
const S={
 swing:v=>noise({f:700,f2:2400,q:1.2,d:.16,v:.3*v}),heavy:v=>noise({f:300,f2:1100,q:1,d:.26,v:.42*v}),
 bow:v=>{tone({k:'triangle',f:520,f2:130,d:.13,v:.3*v});noise({f:2600,d:.09,v:.18*v})},slingshot:v=>{tone({k:'triangle',f:260,f2:560,d:.08,v:.3*v});noise({f:1800,d:.05,v:.16*v})},
 shotgun:v=>{noise({ft:'lowpass',f:3800,f2:220,d:.32,v:.85*v});tone({f:160,f2:42,d:.2,v:.6*v})},blaster:v=>tone({k:'sawtooth',f:1250,f2:260,d:.1,v:.17*v,lp:3200}),bombthrow:v=>noise({f:500,f2:1300,d:.2,v:.25*v}),
 hit:v=>{noise({ft:'lowpass',f:1500,f2:300,d:.1,v:.5*v});tone({f:210,f2:75,d:.11,v:.5*v})},smack:v=>{noise({ft:'lowpass',f:2400,f2:260,d:.17,v:.65*v});tone({f:170,f2:48,d:.2,v:.7*v})},shield:v=>{tone({k:'triangle',f:880,f2:620,d:.17,v:.3*v});tone({f:1330,d:.12,v:.15*v})},tock:v=>{noise({f:1900,q:3,d:.05,v:.3*v});tone({k:'triangle',f:330,f2:190,d:.06,v:.25*v})},
 boom:v=>{noise({ft:'lowpass',f:2200,f2:70,d:.75,v:1*v});tone({f:115,f2:28,d:.6,v:.95*v})},thud:v=>{tone({f:105,f2:36,d:.26,v:.75*v});noise({ft:'lowpass',f:700,d:.13,v:.4*v})},
 step:v=>noise({ft:'lowpass',f:420+Math.random()*200,d:.055,v:.17*v}),stepw:v=>noise({f:900+Math.random()*500,q:.8,d:.11,v:.14*v}),steps:v=>noise({f:2600,q:.7,d:.07,v:.09*v}),
 dash:v=>noise({f:500,f2:2000,q:.7,d:.2,v:.3*v}),reload:v=>{tone({k:'square',f:900,d:.03,v:.09*v,lp:2200});tone({k:'square',f:620,d:.04,v:.1*v,lp:2000,w:.16})},swap:v=>tone({k:'triangle',f:440,f2:660,d:.07,v:.16*v}),
 weapon:v=>[392,587,784].forEach((f,i)=>tone({k:'triangle',f,d:.15,v:.2*v,w:i*.05})),pick:v=>[660,990].forEach((f,i)=>tone({f,d:.12,v:.2*v,w:i*.05})),heal:v=>[523,659,784,1047].forEach((f,i)=>tone({f,d:.24,v:.17*v,w:i*.06})),eat:v=>[0,.15,.3].forEach(w=>noise({f:700,q:2.5,d:.07,v:.24*v,w})),
 crate:v=>{noise({ft:'lowpass',f:2300,f2:300,d:.24,v:.6*v});[230,310,180].forEach((f,i)=>tone({k:'triangle',f,f2:f*.6,d:.09,v:.24*v,w:i*.035}))},kill:v=>[523,784,1047].forEach((f,i)=>tone({k:'triangle',f,d:.24,v:.27*v,w:i*.07})),ko:v=>[330,247,165].forEach((f,i)=>tone({k:'triangle',f,d:.28,v:.25*v,w:i*.1})),
 beep:v=>tone({k:'triangle',f:587,d:.16,v:.3*v}),go:v=>[784,1175].forEach(f=>tone({k:'triangle',f,d:.5,v:.26*v})),warn:v=>[0,.24,.48].forEach(w=>tone({k:'square',f:415,d:.13,v:.11*v,lp:1500,w})),click:v=>tone({k:'triangle',f:620,f2:880,d:.055,v:.17*v}),coin:v=>[988,1319].forEach((f,i)=>tone({k:'square',f,d:.13,v:.07*v,lp:4200,w:i*.07})),no:v=>tone({k:'square',f:190,f2:140,d:.16,v:.12*v,lp:900}),
 rumble:v=>noise({ft:'lowpass',f:150,d:1.7,a:.3,v:1*v}),wind:v=>noise({f:500,f2:900,q:.6,a:.9,d:2.2,v:.4*v}),crack:v=>[0,.12,.2].forEach(w=>noise({f:1300,q:1.4,d:.1,v:.42*v,w})),
};
let last={};
export function play(n,v=1,gap=.03){if(!c||c.state!=='running'||v<.03||!S[n])return;const t=now();if(t-(last[n]||0)<gap)return;last[n]=t;S[n](Math.min(1,v))}
// animal voices from one small throat model
export function voice(vo,v=1,k=1){if(!c||c.state!=='running'||v<.03)return;const[f,s]=vo,o={v:.5*v};switch(s){
 case'roar':tone({k:'sawtooth',f:f*1.5*k,f2:f*.6,a:.09,d:.95,v:o.v,lp:900,lp2:260,q:3,vib:[27,24]});noise({ft:'lowpass',f:800,f2:170,a:.08,d:.85,v:o.v*.8});break;
 case'grunt':tone({k:'sawtooth',f:f*1.6*k,f2:f*.8,a:.02,d:.24,v:o.v,lp:620,q:4});tone({k:'sawtooth',f:f*1.9*k,f2:f*.9,a:.02,d:.26,v:o.v*.8,lp:700,q:4,w:.24});break;
 case'yip':[0,.13].forEach(w=>tone({k:'triangle',f:f*1.7*k,f2:f*2.9,d:.09,v:o.v*.7,w}));break;case'chirp':[0,.1,.2].forEach(w=>tone({f:f*3*k,f2:f*4.4,d:.075,v:o.v*.5,w}));break;
 case'trumpet':tone({k:'sawtooth',f:f*1.4*k,f2:f*2.7,a:.06,d:.72,v:o.v*.5,lp:2500,q:5,vib:[21,38]});tone({k:'square',f:f*2.1*k,f2:f*4,a:.06,d:.66,v:o.v*.13,lp:3500});break;
 case'hiss':noise({ft:'highpass',f:2600,a:.09,d:.55,v:o.v*.55});tone({k:'sawtooth',f:f*k,f2:f*.7,d:.42,v:o.v*.6,lp:330});break;case'snort':noise({ft:'lowpass',f:1300,f2:260,a:.02,d:.3,v:o.v*1.1});tone({k:'sawtooth',f:f*1.3*k,f2:f*.7,d:.32,v:o.v*.8,lp:420});break;
 case'laugh':[0,.12,.23,.33,.42].forEach((w,i)=>tone({k:'sawtooth',f:f*(1.5+i*.1)*k,f2:f*(2.1-i*.1),d:.085,v:o.v*.45,lp:2500,q:3,w}));break;case'bray':tone({k:'sawtooth',f:f*1.3*k,f2:f*.75,d:.2,v:o.v*.4,lp:2100,q:4});tone({k:'sawtooth',f:f*1.6*k,f2:f*.8,d:.28,v:o.v*.45,lp:2300,q:4,w:.22});break;
 case'growl':tone({k:'sawtooth',f:f*k,f2:f*.6,a:.06,d:.6,v:o.v*.9,lp:760,q:3,vib:[31,28]});noise({f:900,q:1,a:.05,d:.5,v:o.v*.3});break;case'screech':tone({k:'sawtooth',f:f*2.5*k,f2:f*1.4,a:.02,d:.52,v:o.v*.3,lp:5200,q:2,vib:[34,75]});break}}
// ---- ambience per arena
let pa=null,ambT=null;export function ambience(id){pa=id;if(!c)return;ambN.forEach(n=>{try{n.stop()}catch{}});ambN=[];clearTimeout(ambT);if(!id)return;const P={jungle:[1700,.035],savannah:[700,.03],island:[480,.075],volcano:[130,.17],frozen:[950,.05]}[id]||[800,.03];const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();s.buffer=noiseB;s.loop=true;b.type=id==='volcano'?'lowpass':'bandpass';b.frequency.value=P[0];b.Q.value=.6;g.gain.value=P[1];l.frequency.value=id==='island'?.13:.07;lg.gain.value=P[1]*.65;l.connect(lg).connect(g.gain);s.connect(b).connect(g).connect(sfx);s.start();l.start();ambN=[s,l];
  const call=()=>{if(pa!==id)return;if(c.state==='running'){const r=Math.random();if(id==='jungle'||id==='island'){const f=1700+r*1700,n=2+Math.floor(r*4);for(let i=0;i<n;i++)tone({f:f*(1+(i%2)*.17),f2:f*.88,d:.085,v:.035,w:i*.13})}else if(id==='savannah')for(let i=0;i<9;i++)tone({k:'square',f:4100,d:.022,v:.007,w:i*.055,lp:6500});else if(id==='volcano')noise({ft:'lowpass',f:230,d:.75,a:.1,v:.26});else noise({f:620+r*600,q:4,a:.5,d:1.3,v:.05})}ambT=setTimeout(call,2200+Math.random()*4200)};ambT=setTimeout(call,1600)}
// ---- music: a small pattern sequencer (marimba, bass, drums)
const N=m=>440*2**((m-69)/12),SG={
 menu:{bpm:104,ch:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]],mel:[76,0,72,74,0,72,69,0,72,0,74,76,0,79,76,0],dr:1},
 battle:{bpm:126,ch:[[50,53,57],[50,53,57],[46,50,53],[48,52,55]],mel:[74,0,0,77,0,74,72,0,69,0,72,0,74,0,0,0],dr:2},
 final:{bpm:142,ch:[[50,53,57],[51,55,58],[50,53,57],[45,49,52]],mel:[74,74,0,77,74,0,81,0,79,0,77,0,74,0,73,0],dr:3},
 win:{bpm:120,ch:[[60,64,67],[65,69,72],[67,71,74],[60,64,67]],mel:[79,0,79,79,84,0,0,83,84,0,86,0,88,0,0,0],dr:2},
 lose:{bpm:78,ch:[[57,60,64],[53,57,60],[50,53,57],[52,56,59]],mel:[72,0,0,71,0,0,69,0,0,0,68,0,69,0,0,0],dr:0}};
let pend=null;export function music(n){pend=n;if(!c||song===n)return;song=n;step=0;next=now()+.08;clearInterval(timer);if(!n)return;timer=setInterval(sched,60)}
const mar=(f,t,v,d=.32)=>{tone({f,t,d,v,out:mus});tone({f:f*4,t,d:d*.22,v:v*.28,out:mus})};
function sched(){if(!c||c.state!=='running'||!SG[song])return;const s=SG[song],q=60/s.bpm/4;if(next<now()-.4)next=now()+.05;while(next<now()+.22){const i=step%16,bar=Math.floor(step/16),ch=s.ch[bar%4],t=next;
  if(i%8===0||i===6||(s.dr>1&&i===11))tone({k:'triangle',f:N(ch[0]-12),t,d:.26,v:.42,out:mus,lp:520});if([0,3,6,10,12].includes(i))ch.forEach((m,k)=>mar(N(m+12),t+k*.007,.095));if(bar%8>=2){const m=s.mel[(i+(bar%2)*5)%16];if(m)mar(N(m),t,.17,.38)}
  if(s.dr){if(i%8===0||(s.dr>1&&i===10)||(s.dr>2&&i%4===0))tone({f:125,f2:42,t,d:.17,v:.62,out:mus});if(i%8===4)noise({f:1650,q:.7,t,d:.11,v:.24,out:mus});if(i%2===(s.dr>2?i%2:0))noise({ft:'highpass',f:7000,t,d:.028,v:i%4?.055:.1,out:mus});if(s.dr>1&&[3,7,14].includes(i))tone({f:310,f2:205,t,d:.09,v:.17,out:mus})}
  next+=q;step++}if((song==='win'||song==='lose')&&step>=16*8){step=0}}
