/* Delivery-van order button: plain-JS port of "Depot", a free piece by Code and Chill (https://codeandchill.store/components/depot),
   recoloured for cultchick. Use: CC.depot(button, () => { ...read choices at press time...; return () => { ...runs when the van has left... } })
   One channel owns one moving number, and the van, wheels and parcel all read the same one. */
(()=>{
const SPEED=.65; /* 1 = original pace; lower is faster */
const OFF_LEFT=-130,PARKED=50,OFF_RIGHT=350,BAY_X=PARKED+46,ROAD_X=89,ROAD_Y=36.5,FLOOR_Y=24.5,PARCEL_START_Y=-12,WHEEL_DEG=7.639,SHUTTER_TOP=8,BAY_H=24;
/* cubic-bezier(), solved for x by bisection then sampled for y */
const bezier=(x1,y1,x2,y2)=>{const f=(a,b,t)=>((1-3*b+3*a)*t+(3*b-6*a))*t*t+3*a*t;
 return x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,t=x;for(let i=0;i<24;i++){t=(lo+hi)/2;if(f(x1,x2,t)<x)lo=t;else hi=t}return f(y1,y2,t)}};
const LINEAR=t=>t,EASE_OUT=bezier(0,0,.58,1),BRAKE=bezier(.24,.62,.3,1),LAUNCH=bezier(.5,0,.74,.52),SETTLE=bezier(.22,1,.36,1),DROP=bezier(.42,0,.72,1),
 SHUTTER_UP=bezier(.3,.85,.35,1),SHUTTER_DOWN=bezier(.45,0,.4,1),HOP_RISE=bezier(.2,.72,.4,1),HOP_FALL=bezier(.5,0,.85,.6);
class Channel{
 constructor(v,speed=SPEED){this.s=speed;this.set(v)}
 set(v){this.v=this.a=this.b=v;this.t=1}
 to(b,d,e){this.a=this.v;this.b=b;this.d=d*this.s;this.e=e;this.t=0}
 tick(dt){if(this.t>=1)return false;this.t=Math.min(1,this.t+dt/this.d);this.v=this.a+(this.b-this.a)*this.e(this.t);return true}
}

document.head.insertAdjacentHTML('beforeend',`<style>
.dp-cta{position:relative;display:grid;place-items:center;width:100%;height:58px;padding:0;border:0;border-radius:999px;overflow:hidden;isolation:isolate;font:inherit;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .22s cubic-bezier(.22,1,.36,1)}
.dp-cta::before,.dp-cta::after{content:"";position:absolute;inset:0;z-index:0;border-radius:inherit;transition:opacity .32s}
.dp-cta::before{background:linear-gradient(180deg,#26262b,var(--night))}
.dp-cta::after{background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,0) 44%),linear-gradient(180deg,var(--aqua-d),#215956)}
.dp-cta[data-phase=idle]::after,.dp-cta[data-phase=done]::after{opacity:1}
.dp-cta[data-phase=running]::after{opacity:0}
@media(hover:hover){.dp-cta:hover{transform:translateY(-1px)}}
.dp-cta:focus-visible{outline:2px solid var(--aqua-d);outline-offset:3px;border-radius:999px}
.dp-cta[aria-disabled=true]{cursor:default;transform:none}
.dp-labels{position:relative;z-index:3;display:grid;grid-template-areas:"l";place-items:center}
.dp-label{grid-area:l;display:flex;align-items:center;gap:9px;font-size:15px;font-weight:600;white-space:nowrap;transition:opacity .18s linear,transform .32s cubic-bezier(.22,1,.36,1),visibility .18s linear}
.dp-label--done{opacity:0;visibility:hidden;transform:translateY(9px)}
.dp-cta[data-phase=running] .dp-label--go,.dp-cta[data-phase=done] .dp-label--go{opacity:0;visibility:hidden;transform:translateY(-9px)}
.dp-cta[data-phase=done] .dp-label--done{opacity:1;visibility:visible;transform:none}
.dp-tick{width:19px;height:19px;flex:none;fill:none;stroke:#bfeceb;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .42s .12s}
.dp-cta[data-phase=done] .dp-tick{stroke-dashoffset:0}
.dp-scene{position:absolute;inset:0;z-index:1;opacity:0;transition:opacity .24s linear}
.dp-scene svg{display:block;width:100%;height:100%}
.dp-cta[data-phase=running] .dp-scene{opacity:1}
.dp-road-edge{stroke:rgba(255,255,255,.17);stroke-width:1}
.dp-road-ticks{stroke:rgba(154,211,209,.22);stroke-width:1.6;stroke-linecap:round}
.dp-tyre{fill:#050506}.dp-rim,.dp-shell{fill:#f0eff4}.dp-roof{fill:#fff}.dp-stripe{fill:var(--aqua)}.dp-shade{fill:rgba(18,18,20,.1)}.dp-glass{fill:#2a2a30}
.dp-spokes{stroke:#121214;stroke-width:1.1;stroke-linecap:round;fill:none}
.dp-seam{stroke:rgba(18,18,20,.22);stroke-width:.8}.dp-handle{stroke:rgba(18,18,20,.35);stroke-width:1.1;stroke-linecap:round}.dp-mirror{stroke:#2a2a30;stroke-width:1.4;stroke-linecap:round}
.dp-mark{fill:#121214;font-family:"Cormorant Garamond",serif;font-size:6.6px;font-weight:600}
.dp-bay{fill:#0e0e11}.dp-bay-floor{fill:#45454d}.dp-bay-frame{fill:none;stroke:rgba(18,18,20,.3);stroke-width:1}
.dp-slat{fill:#d3d2da}.dp-slat-line,.dp-rail{fill:#a5a4ae}
.dp-lamp{fill:#fff1cf;opacity:.34}.dp-lamp--head{opacity:.5}.dp-beam{opacity:0;transition:opacity .26s}
.is-driving .dp-beam,.is-driving .dp-lamp--head,.is-braking .dp-lamp--tail{opacity:1}
.dp-speed{stroke:#f0eff4;stroke-width:1.4;stroke-linecap:round;opacity:0;transition:opacity .14s}
.is-launching .dp-speed{opacity:.5;transition-delay:90ms}
.dp-dust{fill:#f0eff4;opacity:0}
.is-launching .dp-dust{animation:dp-dust .62s cubic-bezier(.22,1,.36,1) 40ms 1}
@keyframes dp-dust{0%{opacity:0;transform:translate(0,0) scale(.4)}22%{opacity:.2;transform:translate(-3px,-1px) scale(.85)}100%{opacity:0;transform:translate(-18px,-5px) scale(1.6)}}
.dp-parcel-box{fill:#fff}.dp-parcel-tape{stroke:var(--aqua);stroke-width:2.4}.dp-parcel-label{fill:#121214}
.dp-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(prefers-reduced-motion:reduce){.dp-scene{display:none}.dp-cta,.dp-cta:hover{transform:none}}
</style>`);

const BODY='M4 34 L4 9 Q4 4 9 4 L80 4 L80 12 L97 12 L107 22 L112 22 Q117 22 117 28 L117 34 Z';
const wheel=x=>`<g transform="translate(${x} 36.5)"><g class="dp-wheel"><circle class="dp-tyre" r="7.5"/><circle class="dp-rim" r="4.2"/><path class="dp-spokes" d="M0 -4.2 L0 4.2 M-3.64 -2.1 L3.64 2.1 M-3.64 2.1 L3.64 -2.1"/><circle class="dp-tyre" r="1.5"/></g></g>`;
const scene=id=>`<span class="dp-scene" aria-hidden="true"><svg viewBox="0 0 332 62" preserveAspectRatio="xMidYMid slice" focusable="false">
<defs><clipPath id="${id}body" clipPathUnits="userSpaceOnUse"><path d="${BODY}"/></clipPath>
<pattern id="${id}slats" width="4" height="3.4" patternUnits="userSpaceOnUse"><rect class="dp-slat" width="4" height="3.4"/><rect class="dp-slat-line" width="4" height="1.1" y="2.3"/></pattern>
<linearGradient id="${id}beam"><stop offset="0" stop-color="#fff1cf" stop-opacity=".5"/><stop offset="1" stop-color="#fff1cf" stop-opacity="0"/></linearGradient>
<radialGradient id="${id}pool" cx=".5" cy="1" r=".72"><stop offset="0" stop-color="#9ad3d1" stop-opacity=".2"/><stop offset="1" stop-color="#9ad3d1" stop-opacity="0"/></radialGradient>
<clipPath id="${id}cut" clipPathUnits="userSpaceOnUse"><rect class="dp-cut" x="-20" y="-47.5" width="40" height="60"/></clipPath></defs>
<ellipse cx="128" cy="47.5" rx="86" ry="15" fill="url(#${id}pool)"/><line class="dp-road-edge" x1="-20" y1="47.5" x2="352" y2="47.5"/>
<g class="dp-road-ticks">${[6,46,86,126,166,206,246,286].map(x=>`<line x1="${x}" y1="53" x2="${x+18}" y2="53"/>`).join('')}</g>
<g class="dp-van"><g class="dp-speed"><line x1="-24" y1="12" x2="-6" y2="12"/><line x1="-30" y1="21" x2="-8" y2="21"/><line x1="-22" y1="30" x2="-5" y2="30"/></g>
<g class="dp-dust"><circle cx="10" cy="41" r="3.4"/><circle cx="1" cy="38" r="2.6"/><circle cx="-6" cy="42" r="2"/></g>
<g class="dp-lift"><g class="dp-pitch"><path class="dp-shell" d="${BODY}"/>
<g clip-path="url(#${id}body)"><rect class="dp-stripe" x="0" y="26.5" width="122" height="4"/><rect class="dp-shade" x="0" y="30.5" width="122" height="4"/><rect class="dp-roof" x="0" y="4" width="82" height="2.6"/></g>
<rect class="dp-bay" x="30" y="8" width="32" height="24" rx="1.2"/><rect class="dp-bay-floor" x="30" y="30.6" width="32" height="1.4"/>
<rect class="dp-curtain" x="30" y="8" width="32" height="24" fill="url(#${id}slats)"/><rect class="dp-rail" x="29.4" y="30" width="33.2" height="2.2" rx="1.1"/><rect class="dp-bay-frame" x="29.4" y="7.4" width="33.2" height="25.2" rx="1.6"/>
<path class="dp-glass" d="M82.5 14 L89.4 14 L89.4 21 L82.5 21 Z"/><path class="dp-glass" d="M91 14 L96 14 L103.6 21 L91 21 Z"/><line class="dp-seam" x1="80.8" y1="12.4" x2="80.8" y2="33"/><line class="dp-handle" x1="83.6" y1="24.4" x2="87.4" y2="24.4"/><path class="dp-mirror" d="M96.6 12.6 L100.4 10.4"/>
<text class="dp-mark" x="6.5" y="19.6" textLength="21.5" lengthAdjust="spacingAndGlyphs">cultchick</text>
<rect class="dp-lamp dp-lamp--tail" x="4.4" y="24" width="2.6" height="4.4" rx="1.2"/><rect class="dp-lamp dp-lamp--head" x="113.6" y="23.8" width="3.4" height="3.6" rx="1.4"/><path class="dp-beam" d="M116 24 L155 16 L155 34 L116 29 Z" fill="url(#${id}beam)"/></g></g>
${wheel(22)}${wheel(99)}
<g class="dp-parcel"><g clip-path="url(#${id}cut)"><rect class="dp-parcel-box" x="-7.5" y="-7.5" width="15" height="15" rx="1.4"/><path class="dp-parcel-tape" d="M-7.5 -1.4 L7.5 -1.4 M1.2 -7.5 L1.2 7.5"/><rect class="dp-parcel-label" x="-5.4" y="-6" width="5.2" height="3.6" rx=".8"/></g></g>
</g></svg></span>`;

let uid=0;
function depot(btn,onPress,{label=btn.textContent.trim(),doneLabel='Opening checkout'}={}){
 const id=`dp${++uid}-`;
 btn.classList.remove('btn');btn.classList.add('dp-cta');btn.type='button';
 btn.innerHTML=scene(id)+`<span class="dp-labels"><span class="dp-label dp-label--go">${label}</span><span class="dp-label dp-label--done"><svg class="dp-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 12.7 L9.6 17.6 L19.4 7.2" pathLength="1"/></svg>${doneLabel}</span></span>`;
 const status=document.createElement('span');status.className='dp-sr';status.setAttribute('role','status');btn.after(status);
 const q=s=>btn.querySelector(s),van=q('.dp-van'),lift=q('.dp-lift'),pitchEl=q('.dp-pitch'),curtain=q('.dp-curtain'),rail=q('.dp-rail'),parcel=q('.dp-parcel'),cut=q('.dp-cut'),wheels=[...btn.querySelectorAll('.dp-wheel')];
 const vx=new Channel(OFF_LEFT),shutter=new Channel(1),pitch=new Channel(0),bob=new Channel(0),px=new Channel(ROAD_X),py=new Channel(PARCEL_START_Y),all=[vx,shutter,pitch,bob,px,py];
 let state='idle',aboard=false,raf=0,last=0,timers=[];
 const draw=()=>{const x=vx.v,s=shutter.v,spin=`rotate(${(x*WHEEL_DEG).toFixed(2)})`;
  van.setAttribute('transform',`translate(${x.toFixed(2)} 3.5)`);wheels.forEach(w=>w.setAttribute('transform',spin));
  lift.setAttribute('transform',`translate(0 ${bob.v.toFixed(3)})`);pitchEl.setAttribute('transform',`rotate(${pitch.v.toFixed(3)} 77.5 34.5)`);
  curtain.setAttribute('transform',`translate(0 ${SHUTTER_TOP}) scale(1 ${s.toFixed(4)}) translate(0 ${-SHUTTER_TOP})`);
  rail.setAttribute('transform',`translate(0 ${((s-1)*BAY_H).toFixed(3)})`);
  parcel.setAttribute('transform',`translate(${(px.v-x).toFixed(2)} ${py.v.toFixed(2)})`);
  cut.setAttribute('y',(-7.5+(aboard?Math.max(0,s*BAY_H-9):-40)).toFixed(3))};
 const loop=t=>{const dt=last?Math.min(64,t-last):16.7;last=t;let moving=false;for(const c of all)moving=c.tick(dt)||moving;draw();
  if(moving)raf=requestAnimationFrame(loop);else{raf=0;last=0}};
 const kick=()=>{if(!raf){last=0;raf=requestAnimationFrame(loop)}};
 const cls=(add,remove=[])=>{van.classList.remove(...remove);van.classList.add(...add)};
 const phase=p=>{state=p;btn.dataset.phase=p;const busy=p==='running';btn.toggleAttribute('aria-disabled',busy);if(busy)btn.setAttribute('aria-disabled','true');
  if(p==='idle'){btn.removeAttribute('aria-label');status.textContent=''}else btn.setAttribute('aria-label',busy?'Placing your order':doneLabel)};
 const reset=()=>{timers.forEach(clearTimeout);timers=[];cls([],['is-driving','is-braking','is-launching']);aboard=false;
  vx.set(OFF_LEFT);shutter.set(1);pitch.set(0);bob.set(0);px.set(ROAD_X);py.set(PARCEL_START_Y);draw();phase('idle')};
 const at=(ms,fn)=>timers.push(setTimeout(()=>{fn();kick()},ms*SPEED));
 /* the score: milliseconds from the press */
 const run=finish=>{phase('running');status.textContent='Placing your order…';
  at(80,()=>py.to(ROAD_Y,300,DROP));
  at(260,()=>{cls(['is-driving']);vx.to(PARKED,880,BRAKE)});
  at(940,()=>cls(['is-braking']));
  at(1140,()=>pitch.to(1.8,150,EASE_OUT));
  at(1300,()=>{cls([],['is-driving','is-braking']);pitch.to(0,360,SETTLE)});
  at(1380,()=>shutter.to(0,300,SHUTTER_UP));
  at(1810,()=>{px.to(93,210,LINEAR);py.to(17.5,210,HOP_RISE)});
  at(2020,()=>{px.to(BAY_X,160,LINEAR);py.to(FLOOR_Y,160,HOP_FALL)});
  at(2180,()=>{aboard=true;bob.to(1.5,90,EASE_OUT)});
  at(2270,()=>bob.to(0,320,SETTLE));
  at(2420,()=>shutter.to(1,280,SHUTTER_DOWN));
  at(2760,()=>pitch.to(-2,160,EASE_OUT));
  at(2920,()=>{cls(['is-driving','is-launching']);vx.to(OFF_RIGHT,760,LAUNCH);pitch.to(.5,340,SETTLE)});
  at(3260,()=>pitch.to(0,300,EASE_OUT));
  at(3700,()=>done(finish))};
 const done=finish=>{cls([],['is-driving','is-launching']);phase('done');status.textContent=doneLabel;timers.push(setTimeout(finish,350))};
 btn.addEventListener('click',()=>{if(state!=='idle')return;const finish=onPress()||(()=>{});
  const go=()=>{if(!btn.isConnected||getComputedStyle(btn).visibility==='hidden'){reset();return}finish()};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)done(go);else run(go)});
 /* coming back with the browser's Back button: start fresh */
 addEventListener('pageshow',e=>{if(e.persisted)reset()});
 reset();
}
window.CC.depot=depot;

/* ======================================================================
   Add to bag, large buttons: a shop trolley rolls in from the right, the product drops into its basket,
   and it rolls out to the left. Use: CC.trolley(button, () => ({id, add, after}))
     id     product id, so the right bottle(s) fall in
     add    runs as the product lands (put it in the bag here)
     after  optional, runs once the tick is showing (e.g. open the bag drawer)
   Set the label later with CC.label(button, text): it keeps the scene intact.
   ====================================================================== */
const T_SPEED=1; /* 1 = about 1.7 s per add; lower is faster */
const T_PARK=133,T_IN=345,T_OUT=-90,T_WHEEL=360/(2*Math.PI*4.5);
const CUT={cleanser:['img/cut/cleanser.png',.48],serum:['img/cut/serum.png',.43],spf:['img/cut/spf.png',.37]};
/* bottles standing in the basket, in trolley coordinates; the basket's middle is x=26, its floor y=34 */
const bottles=id=>{const one=(k,x,h)=>{const[src,r]=CUT[k],w=h*r;return`<image href="${src}" x="${(x-w/2).toFixed(1)}" y="${34-h}" width="${w.toFixed(1)}" height="${h}"/>`};
 return id==='ritual'?one('cleanser',15,22)+one('spf',38,21)+one('serum',26,26):CUT[id]?one(id,26,27):''};
const reduceQ=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const tick='<svg class="tr-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 12.7 L9.6 17.6 L19.4 7.2" pathLength="1"/></svg>';

document.head.insertAdjacentHTML('beforeend',`<style>
.tr-cta{position:relative;overflow:hidden;isolation:isolate}
.tr-scene{position:absolute;inset:0;z-index:1;opacity:0;pointer-events:none;background:linear-gradient(180deg,#26262b,var(--night));transition:opacity .2s linear}
.tr-scene svg{display:block;width:100%;height:100%}
.tr-cta[data-phase=running] .tr-scene{opacity:1}
.tr-labels{position:relative;z-index:2;display:grid;grid-template-areas:"l";place-items:center}
.tr-go,.tr-done{grid-area:l;display:flex;align-items:center;gap:8px;white-space:nowrap;transition:opacity .18s linear,transform .3s cubic-bezier(.22,1,.36,1),visibility .18s}
.tr-done{opacity:0;visibility:hidden;transform:translateY(8px)}
.tr-cta[data-phase=running] .tr-go,.tr-cta[data-phase=done] .tr-go{opacity:0;visibility:hidden;transform:translateY(-8px)}
.tr-cta[data-phase=done] .tr-done{opacity:1;visibility:visible;transform:none}
.tr-tick{width:18px;height:18px;fill:none;stroke:var(--aqua);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .4s .1s}
.tr-cta.line .tr-tick,.tr-cta.light .tr-tick{stroke:var(--aqua-d)}
.tr-cta[data-phase=done] .tr-tick{stroke-dashoffset:0}
.tr-cta[aria-disabled=true]{cursor:default}
.tr-floor{stroke:rgba(255,255,255,.16);stroke-width:1}.tr-tiles{stroke:rgba(154,211,209,.2);stroke-width:1.4;stroke-linecap:round}
.tr-back{fill:rgba(240,239,244,.1)}.tr-wire{fill:none;stroke:#e4e3ea;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round}
.tr-mesh{stroke:rgba(228,227,234,.55);stroke-width:.7}.tr-rim{stroke:var(--aqua);stroke-width:2.2;stroke-linecap:round}
.tr-grip{fill:var(--aqua)}.tr-tyre{fill:#050506;stroke:#3a3a42;stroke-width:1}.tr-hub{fill:#e4e3ea}.tr-spoke{stroke:#050506;stroke-width:.9}
.tr-shadow{fill:rgba(0,0,0,.45)}
.tr-speed{stroke:#f0eff4;stroke-width:1.3;stroke-linecap:round;opacity:0;transition:opacity .12s}
.tr-moving .tr-speed{opacity:.45}
/* fly-to-bag (small buttons) */
.tr-fly{position:fixed;left:0;top:0;z-index:140;pointer-events:none}
.tr-fly img{display:block;width:auto;max-width:none;filter:drop-shadow(0 10px 14px rgba(18,18,20,.3))}
.bagb .tr-mini{display:none}
.bagb.catch>svg:first-child{display:none}
.bagb.catch .tr-mini{display:block;animation:trrock .7s cubic-bezier(.3,1.6,.5,1)}
@keyframes trrock{0%{transform:translateX(-6px) rotate(-14deg)}45%{transform:translateX(2px) rotate(8deg)}100%{transform:none}}
@media(prefers-reduced-motion:reduce){.tr-scene{display:none}}
</style>`);

const trWheel=x=>`<g transform="translate(${x} 47.5)"><g class="tr-wheel"><circle class="tr-tyre" r="4.5"/><circle class="tr-hub" r="1.7"/><path class="tr-spoke" d="M0 -1.7V1.7M-1.7 0H1.7"/></g></g>`;
const trScene=id=>`<span class="tr-scene" aria-hidden="true"><svg viewBox="0 0 332 62" focusable="false">
<defs><clipPath id="${id}bk"><path d="M1 14 H51 L45.5 36 H6.5 Z"/></clipPath></defs>
<line class="tr-floor" x1="-20" y1="52.5" x2="2000" y2="52.5"/>
<g class="tr-tiles">${Array.from({length:40},(_,i)=>i*40).map(x=>`<line x1="${x}" y1="57" x2="${x+16}" y2="57"/>`).join('')}</g>
<g class="tr-cart">
 <ellipse class="tr-shadow" cx="28" cy="52.5" rx="26" ry="2"/>
 <g class="tr-speed"><line x1="72" y1="18" x2="88" y2="18"/><line x1="74" y1="27" x2="94" y2="27"/><line x1="70" y1="36" x2="85" y2="36"/></g>
 <g class="tr-body"><g class="tr-pitch">
  <path class="tr-back" d="M1 14 H51 L45.5 36 H6.5 Z"/>
  <g class="tr-prod"></g>
  <g clip-path="url(#${id}bk)" class="tr-mesh">${[7,13,19,25,31,37,43,49].map(x=>`<line x1="${x}" y1="14" x2="${x-1}" y2="36"/>`).join('')}<line x1="0" y1="21.5" x2="52" y2="21.5"/><line x1="0" y1="29" x2="52" y2="29"/></g>
  <path class="tr-wire" d="M1 14 H51 L45.5 36 H6.5 Z"/>
  <line class="tr-rim" x1="1" y1="14" x2="51" y2="14"/>
  <path class="tr-wire" d="M51 14 L58 6.5 M8.5 36 L9.5 41.5 M44 36 L47 41.5 M5 41.5 H51 M12 41.5 V47.5 M44 41.5 V47.5"/>
  <rect class="tr-grip" x="56" y="4" width="10" height="5" rx="2.5"/>
 </g></g>
 ${trWheel(12)}${trWheel(44)}
</g></svg></span>`;

let tUid=0;
function label(btn,text){const s=btn.querySelector('.tr-go');(s||btn).textContent=text}
function trolley(btn,onPress,{doneLabel='Added to bag'}={}){
 const id=`tr${++tUid}-`,text=btn.textContent.trim();
 btn.classList.add('tr-cta');btn.type='button';
 btn.innerHTML=trScene(id)+`<span class="tr-labels"><span class="tr-go">${text}</span><span class="tr-done">${tick}${doneLabel}</span></span>`;
 const status=document.createElement('span');status.className='dp-sr';status.setAttribute('role','status');btn.after(status);
 const q=s=>btn.querySelector(s),cart=q('.tr-cart'),body=q('.tr-body'),pitchEl=q('.tr-pitch'),prod=q('.tr-prod'),wheels=[...btn.querySelectorAll('.tr-wheel')];
 let pIn=T_IN,pPark=T_PARK;const svg=q('.tr-scene svg');
 /* match the scene to the button's shape, so it is never cropped and the trolley stops in the middle */
 const fit=()=>{const r=btn.getBoundingClientRect();if(!r.height)return;const vw=62*r.width/r.height;svg.setAttribute('viewBox',`0 0 ${vw.toFixed(1)} 62`);pIn=vw+15;pPark=vw/2-31};
 const vx=new Channel(T_IN,T_SPEED),pitch=new Channel(0,T_SPEED),bob=new Channel(0,T_SPEED),py=new Channel(-80,T_SPEED),all=[vx,pitch,bob,py];
 let state='idle',raf=0,last=0,timers=[];
 const draw=()=>{const x=vx.v,spin=`rotate(${(x*T_WHEEL).toFixed(1)})`;
  cart.setAttribute('transform',`translate(${x.toFixed(2)} 0)`);wheels.forEach(w=>w.setAttribute('transform',spin));
  body.setAttribute('transform',`translate(0 ${bob.v.toFixed(2)})`);pitchEl.setAttribute('transform',`rotate(${pitch.v.toFixed(2)} 28 47)`);
  prod.setAttribute('transform',`translate(0 ${py.v.toFixed(2)})`)};
 const loop=t=>{const dt=last?Math.min(64,t-last):16.7;last=t;let moving=false;for(const c of all)moving=c.tick(dt)||moving;draw();
  if(moving)raf=requestAnimationFrame(loop);else{raf=0;last=0}};
 const kick=()=>{if(!raf){last=0;raf=requestAnimationFrame(loop)}};
 const phase=p=>{state=p;btn.dataset.phase=p;if(p==='running')btn.setAttribute('aria-disabled','true');else btn.removeAttribute('aria-disabled')};
 const reset=()=>{timers.forEach(clearTimeout);timers=[];cart.classList.remove('tr-moving');vx.set(pIn);pitch.set(0);bob.set(0);py.set(-80);draw();phase('idle')};
 const at=(ms,fn)=>timers.push(setTimeout(()=>{fn();kick()},ms*T_SPEED));
 const finish=job=>{phase('done');status.textContent=doneLabel;
  timers.push(setTimeout(()=>{if(job.after&&btn.isConnected&&getComputedStyle(btn).visibility!=='hidden')job.after()},420*T_SPEED));
  timers.push(setTimeout(reset,1700))};
 btn.addEventListener('click',()=>{if(state==='running')return;reset();const job=onPress()||{};
  if(reduceQ()){job.add&&job.add();finish(job);return}
  fit();vx.set(pIn);prod.innerHTML=bottles(job.id);phase('running');status.textContent='Adding to your bag…';
  at(30,()=>{cart.classList.add('tr-moving');vx.to(pPark,560,BRAKE)});
  at(470,()=>cart.classList.remove('tr-moving'));
  at(520,()=>pitch.to(3,110,EASE_OUT));                       // nose dips as it stops
  at(630,()=>{pitch.to(0,280,SETTLE);py.to(0,300,DROP)});     // the product falls in
  at(930,()=>{bob.to(2.2,80,EASE_OUT);job.add&&job.add()});   // lands: the springs take it, and it is in the bag
  at(1010,()=>bob.to(0,300,SETTLE));
  at(1180,()=>{cart.classList.add('tr-moving');pitch.to(-2.5,120,EASE_OUT);vx.to(T_OUT,480,LAUNCH)});
  at(1330,()=>pitch.to(0,260,SETTLE));
  at(1660,()=>{cart.classList.remove('tr-moving');finish(job)})});
 addEventListener('pageshow',e=>{if(e.persisted)reset()});
 reset();
}

/* ======================================================================
   Add to bag, small buttons: the bottle lifts off and arcs into the nav bag, which turns into a trolley to catch it.
   Use: CC.fly(fromElement, id or [ids], whenLanded)
   ====================================================================== */
const MINI='<svg class="tr-mini" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 11.6a1.6 1.6 0 0 0 1.6 1.3h8.7a1.6 1.6 0 0 0 1.6-1.2L21 7H6"/></svg>';
function fly(from,ids,landed=()=>{}){
 ids=[].concat(ids);const bag=document.getElementById('openBag');
 if(reduceQ()||!bag||!bag.getClientRects().length||!from){landed();return}
 if(!bag.querySelector('.tr-mini'))bag.insertAdjacentHTML('beforeend',MINI);
 const src=(from.closest('.pcard')&&from.closest('.pcard').querySelector('.ph img'))||from;
 const a=src.getBoundingClientRect(),b=bag.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2,bx=b.left+b.width/2,by=b.top+b.height/2;
 const size=Math.max(56,Math.min(110,a.height*.55)),D=780,peak=Math.min(0,by-ay)-Math.max(50,size*.6);
 let left=ids.length;
 ids.forEach((id,i)=>{const pic=CUT[id]?CUT[id][0]:'img/trio.png',el=document.createElement('div');el.className='tr-fly';
  el.innerHTML=`<img src="${pic}" alt="" style="height:${size}px">`;document.body.appendChild(el);
  const img=el.firstChild,w=size*(CUT[id]?CUT[id][1]:1);el.style.transform=`translate(${ax-w/2}px,${ay-size/2}px)`;
  const opt={duration:D,delay:i*120,fill:'both'};
  /* x and y on separate elements: steady sideways, while up-then-down gives the arc */
  el.animate([{transform:`translate(${ax-w/2}px,${ay-size/2}px)`},{transform:`translate(${bx-w/2}px,${ay-size/2}px)`}],{...opt,easing:'cubic-bezier(.4,0,.6,1)'});
  const anim=img.animate([{transform:'translateY(0) scale(1) rotate(0)',easing:'cubic-bezier(.2,.7,.4,1)'},
   {transform:`translateY(${peak}px) scale(.75) rotate(-12deg)`,offset:.45,easing:'cubic-bezier(.5,0,.9,.6)'},
   {transform:`translateY(${by-ay}px) scale(.18) rotate(10deg)`,opacity:.9}],opt);
  let hit=false;
  const land=()=>{if(hit)return;hit=true;el.remove();bag.classList.remove('catch');void bag.offsetWidth;bag.classList.add('catch');
   clearTimeout(bag._tr);bag._tr=setTimeout(()=>bag.classList.remove('catch'),900);if(!--left)landed()};
  anim.onfinish=land;setTimeout(land,D+i*120+400)}); /* the timer makes sure the item is added even if the animation stalls */
}
Object.assign(window.CC,{trolley,label,fly});
})();
