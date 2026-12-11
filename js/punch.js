/* cultchick "Fill the sheet": a play-for-a-discount card just above the footer.
   Shapes are punched out of an aqua sheet laid over a photo. The loose pieces lie scattered on the photo.
   Drag each piece into its matching hole (or Tab to it and press Enter). Finish the sheet to unlock:
     under 30 s -> 30% off (PUNCH30), under 60 s -> 25% (PUNCH25), any time -> 20% (PUNCH20).
   Each placed shape brings the photo to life: colour spreads from that spot, sparkles burst, and the Glow meter climbs
   from Dull to Radiant. Finishing lights up the whole photo.
   The code is applied to the bag automatically. Codes live in COUPONS in js/site.js.
   Loaded by js/site.js on every page that has the footer. It opens as a popup from the gift tab fixed to the right edge.
   Photo: Fleur Kaan on Unsplash (unsplash.com/photos/w4Dj3MshHQ0), free under the Unsplash License. */
(()=>{
const foot=document.querySelector('footer');if(!foot||!window.CC)return;
const {toast,setCoupon}=CC;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TIERS=[[30,30],[60,25],[Infinity,20]],KEY='cc-punch';

/* ---------- shapes, drawn in a 100 x 100 box ---------- */
const star=(n,ro,ri)=>{const p=[];for(let i=0;i<n*2;i++){const r=i%2?ri:ro,a=(-90+i*180/n)*Math.PI/180;p.push((50+r*Math.cos(a)).toFixed(1)+','+(50+r*Math.sin(a)).toFixed(1))}return `<polygon points="${p.join(' ')}"/>`};
const flower=()=>{const p=[];for(let i=0;i<96;i++){const a=i/96*Math.PI*2,r=39+9*Math.cos(6*a);p.push((50+r*Math.cos(a)).toFixed(1)+','+(50+r*Math.sin(a)).toFixed(1))}return `<polygon points="${p.join(' ')}"/>`};
const SHAPES={
 circle:'<circle cx="50" cy="50" r="46"/>',
 star:star(5,49,21),
 heart:'<path d="M50 90C20 68 3 52 3 31 3 15 15 5 29 5c10 0 17 6 21 14 4-8 11-14 21-14 14 0 26 10 26 26 0 21-17 37-47 59z"/>',
 flower:flower(),
 bolt:'<polygon points="60,2 14,57 45,57 35,98 86,39 55,39"/>',
 sparkle:star(4,49,15)
};
const NAMES=Object.keys(SHAPES);
const svg=(k,cls='')=>`<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true">${SHAPES[k]}</svg>`;

/* ---------- markup ---------- */
document.body.insertAdjacentHTML('beforeend',`<button class="pu-gift" id="puGift" type="button" aria-label="Play a game to win up to 30% off" aria-haspopup="dialog" aria-controls="puModal"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5-4-5.5-2S9 8 12 8zm0 0c1.5-3 5-4 5.5-2S15 8 12 8z"/></svg><span>Win up to 30% off</span></button>
<section class="punch-wrap" id="puModal" role="dialog" aria-modal="true" aria-label="Fill the sheet: a game to unlock a discount" aria-hidden="true"><div class="pu-dialog"><button class="pu-x" id="puX" type="button" aria-label="Close game">×</button><div class="punch" id="punch">
 <img class="pu-photo pu-dull" src="img/punch.webp" alt="" loading="lazy" decoding="async">
 <img class="pu-photo pu-color" id="puColor" src="img/punch.webp" alt="" loading="lazy" decoding="async">
 <div class="pu-sweep" aria-hidden="true"></div><div class="pu-fx" id="puFx" aria-hidden="true"></div>
 <svg class="pu-sheet" id="puSheet" aria-hidden="true"><defs><mask id="puMask" maskUnits="userSpaceOnUse"><rect id="puMaskBg" fill="#fff"/><g id="puHoles"></g></mask></defs><rect id="puFill" class="pu-fill" mask="url(#puMask)"/><g id="puRims" class="pu-rims"></g></svg>
 <div class="pu-top">
  <div class="pu-copy"><div class="pu-kick">${svg('sparkle')}Play for <b>up to 30% off</b></div><h2>Fill the <em>sheet.</em></h2><p>Drag every shape into its matching hole. Finish in under 30 seconds for 30% off, under 60 for 25%, or any time for 20%.</p></div>
  <div class="pu-stat"><div><small>Placed</small><b id="puN">0/${NAMES.length}</b></div><div><small>Time</small><b id="puT">0:00</b></div><div class="pu-glow"><small>Glow</small><b id="puG">Dull</b></div><div><small>Best</small><b id="puB">–</b></div></div>
 </div>
 <div class="pu-bar" id="puBar" aria-hidden="true">${NAMES.map(()=>"<i></i>").join("")}</div>
 <div class="pu-hint">Drag a shape &nbsp;·&nbsp; or Tab + Enter</div>
 <div class="pu-pieces" id="puPieces"></div>
 <button class="pu-new" id="puNew" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>New sheet</button>
 <div class="pu-win" id="puWin" role="dialog" aria-modal="false" aria-label="Discount unlocked"></div>
</div></div></section>`);
const sec=document.getElementById('punch'),$p=s=>sec.querySelector(s);
const sheet=$p('#puSheet'),holesG=$p('#puHoles'),rimsG=$p('#puRims'),box=$p('#puPieces'),win=$p('#puWin');
const nEl=$p('#puN'),tEl=$p('#puT'),bEl=$p('#puB'),gEl=$p('#puG'),colorEl=$p('#puColor'),fx=$p('#puFx'),bars=[...$p('#puBar').children];
const MOODS=['Dull','Fresh','Clearer','Even','Bright','Dewy','Radiant'],CHEERS=['Fresh!','Clearer!','Even tone!','Brighter!','So dewy!','Radiant ✦'];

/* ---------- state ---------- */
let W=0,H=0,SH=0,S=0,holes={},pieces=[],placed=0,t0=0,tick=0,done=false,blooms=[],braf=0;
const best=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}').pct||0}catch(e){return 0}};
const showBest=()=>{const b=best();bEl.textContent=b?b+'%':'–'};showBest();
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const start=()=>{if(t0||done)return;t0=performance.now();tick=setInterval(()=>tEl.textContent=fmt((performance.now()-t0)/1000),250)};

/* hole spots as fractions of (width, sheet height): desktop keeps clear of the copy on the left and stats on the right */
const SPOTS_D=[[.5,.34],[.64,.66],[.78,.4],[.38,.76],[.9,.72],[.53,.8]];
const SPOTS_M=[[.18,.72],[.5,.72],[.82,.72],[.18,.91],[.5,.91],[.82,.91]];

/* ---------- the glow: colour spreads into the photo from every filled shape ---------- */
const origin=k=>({x:holes[k].x,y:SH-colorEl.offsetTop});
const paint=()=>{const g=blooms.map(b=>{const o=origin(b.k);return `radial-gradient(circle ${Math.max(1,b.r).toFixed(0)}px at ${o.x.toFixed(0)}px ${o.y.toFixed(0)}px,#000 62%,transparent 100%)`});
 const m=g.length?g.join(','):'linear-gradient(transparent,transparent)';colorEl.style.webkitMaskImage=colorEl.style.maskImage=m};
const grow=()=>{let busy=false;blooms.forEach(b=>{const d=b.t-b.r;if(Math.abs(d)>.6){b.r+=d*.055;busy=true}else b.r=b.t});paint();braf=busy?requestAnimationFrame(grow):0};
const bloom=(k,t)=>{blooms.push({k,r:reduce?t:0,t});if(!braf)braf=requestAnimationFrame(grow)};
const flood=()=>{const R=Math.hypot(W,H)*1.2;blooms.forEach(b=>b.t=R);if(reduce)blooms.forEach(b=>b.r=R);if(!braf)braf=requestAnimationFrame(grow)};
const mood=n=>{gEl.textContent=MOODS[n];gEl.parentElement.classList.remove('up');void gEl.offsetWidth;if(n)gEl.parentElement.classList.add('up');
 bars.forEach((b,i)=>b.classList.toggle('on',i<n));sec.style.setProperty('--glow',n/NAMES.length)};
/* sparkles, a ripple on the photo and a little cheer where the shape lands */
function burst(k,n){if(reduce)return;const h=holes[k],o=origin(k);
 const ring=document.createElement('span');ring.className='pu-ring';ring.style.left=o.x+'px';ring.style.top=(o.y+colorEl.offsetTop)+'px';fx.appendChild(ring);setTimeout(()=>ring.remove(),1400);
 for(let i=0;i<12;i++){const sp=document.createElement('span');sp.className='pu-spark';sp.innerHTML=svg(i%3?'sparkle':'circle');
  const a=Math.random()*Math.PI*2,d=S*(.7+Math.random()*1.1),z=6+Math.random()*10;sp.style.cssText=`left:${h.x}px;top:${h.y}px;width:${z}px;height:${z}px`;fx.appendChild(sp);
  sp.animate([{transform:'translate(-50%,-50%) scale(.2) rotate(0deg)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px)) scale(1) rotate(${180+Math.random()*180}deg)`,opacity:0}],{duration:800+Math.random()*500,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=()=>sp.remove()}
 const c=document.createElement('span');c.className='pu-cheer';c.textContent=CHEERS[Math.min(n,CHEERS.length)-1];c.style.left=h.x+'px';c.style.top=(h.y-S*.75)+'px';fx.appendChild(c);setTimeout(()=>c.remove(),1500)}

function layout(keep){
 W=sec.clientWidth;H=sec.clientHeight;const mob=W<700;
 SH=Math.round(H*(mob?.6:.5));S=Math.round(Math.max(50,Math.min(96,W*.068)));
 sec.style.setProperty('--sh',SH+'px');
 sheet.setAttribute('viewBox',`0 0 ${W} ${SH}`);sheet.setAttribute('width',W);sheet.setAttribute('height',SH);
 ['#puMaskBg','#puFill'].forEach(id=>{const r=$p(id);r.setAttribute('width',W);r.setAttribute('height',SH)});
 const spots=mob?SPOTS_M:SPOTS_D;holes={};let hm='',rm='';
 NAMES.forEach((k,i)=>{const x=spots[i][0]*W,y=spots[i][1]*SH;holes[k]={x,y};
  const g=`transform="translate(${(x-S/2).toFixed(1)} ${(y-S/2).toFixed(1)}) scale(${S/100})"`;
  hm+=`<g ${g} fill="#000">${SHAPES[k]}</g>`;rm+=`<g ${g} class="rim" data-k="${k}">${SHAPES[k]}</g>`});
 holesG.innerHTML=hm;rimsG.innerHTML=rm;
 const R1=Math.hypot(W,H)*(done?1.2:.3);blooms.forEach(b=>{b.t=R1;b.r=R1});paint();
 if(!keep||!pieces.length)build();else{const free=scatterSpots(pieces.filter(p=>!p.in).length);let j=0;pieces.forEach(p=>{if(p.in){p.x=holes[p.k].x;p.y=holes[p.k].y}else{[p.x,p.y]=free[j++]}p.el.style.width=p.el.style.height=S+'px';draw(p)})}
}

/* spread the loose pieces over the photo, one per grid cell with a little jitter */
function scatterSpots(n){
 const mob=W<700,top=SH+S*.85,bottom=H-S*(mob?1.35:.9),left=S*.8,right=W-S*(mob?.8:2.4);
 const cols=mob?3:Math.min(n,6),rows=Math.ceil(n/cols),cw=(right-left)/cols,rh=(bottom-top)/Math.max(rows,1),out=[];
 const cells=[...Array(cols*rows).keys()].sort(()=>Math.random()-.5).slice(0,n);
 cells.forEach(c=>{const cx=c%cols,cy=Math.floor(c/cols);out.push([left+cw*(cx+.5)+(Math.random()-.5)*cw*.4,top+rh*(cy+.5)+(Math.random()-.5)*rh*.35])});
 return out};

function build(){
 box.innerHTML='';placed=0;done=false;t0=0;clearInterval(tick);tEl.textContent='0:00';
 blooms=[];cancelAnimationFrame(braf);braf=0;paint();mood(0);sec.classList.remove('radiant');fx.innerHTML='';
 const spots=scatterSpots(NAMES.length);
 pieces=NAMES.map((k,i)=>{const el=document.createElement('div');el.className='pc';el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',`${k} piece. Press Enter to place it.`);
  el.innerHTML=svg(k);el.style.width=el.style.height=S+'px';box.appendChild(el);
  const p={k,el,x:spots[i][0],y:spots[i][1],r:Math.round((Math.random()-.5)*70),in:false,s:1};
  if(!reduce){el.style.opacity=0;setTimeout(()=>{el.style.opacity=''},60+i*70)}
  draw(p);bind(p);return p});
 rimsG.querySelectorAll('.rim').forEach(r=>r.classList.remove('ok'));
 count()}

const draw=p=>{p.el.style.transform=`translate(${(p.x-S/2).toFixed(1)}px,${(p.y-S/2).toFixed(1)}px) rotate(${p.in?0:p.r}deg) scale(${p.s})`};
const count=()=>nEl.textContent=`${placed}/${NAMES.length}`;

function snap(p){
 const h=holes[p.k];p.in=true;p.x=h.x;p.y=h.y;p.s=1;p.el.classList.remove('drag');p.el.classList.add('in');
 p.el.tabIndex=-1;p.el.setAttribute('aria-label',`${p.k} placed`);draw(p);
 const rim=rimsG.querySelector(`.rim[data-k="${p.k}"]`);if(rim)rim.classList.add('ok');
 placed++;count();bloom(p.k,Math.hypot(W,H)*.3);burst(p.k,placed);mood(placed);if(placed===NAMES.length)finish()}

function bind(p){
 let d=null;const el=p.el;
 el.addEventListener('pointerdown',e=>{if(p.in||done)return;e.preventDefault();start();const r=sec.getBoundingClientRect();
  d={dx:e.clientX-r.left-p.x,dy:e.clientY-r.top-p.y};el.setPointerCapture(e.pointerId);el.classList.add('drag');p.s=1.08;draw(p)});
 el.addEventListener('pointermove',e=>{if(!d)return;const r=sec.getBoundingClientRect();
  p.x=Math.max(S/2,Math.min(W-S/2,e.clientX-r.left-d.dx));p.y=Math.max(S/2,Math.min(H-S/2,e.clientY-r.top-d.dy));p.r*=.85;draw(p)});
 const up=()=>{if(!d)return;d=null;el.classList.remove('drag');p.s=1;
  const h=holes[p.k];if(Math.hypot(p.x-h.x,p.y-h.y)<S*.5){snap(p);return}
  /* dropped on the wrong hole: a little "no" wiggle */
  const wrong=NAMES.some(k=>k!==p.k&&Math.hypot(p.x-holes[k].x,p.y-holes[k].y)<S*.55);
  if(wrong){el.classList.remove('no');void el.offsetWidth;el.classList.add('no')}draw(p)};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 el.addEventListener('keydown',e=>{if(p.in||done)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();start();snap(p);const nx=pieces.find(q=>!q.in);if(nx)nx.el.focus()}})}

function finish(){
 done=true;clearInterval(tick);const secs=(performance.now()-t0)/1000;tEl.textContent=fmt(secs);
 const pct=TIERS.find(([s])=>secs<s)[1],top=Math.max(pct,best()),code='PUNCH'+top;
 try{localStorage.setItem(KEY,JSON.stringify({pct:top}))}catch(e){}
 setCoupon(code);showBest();flood();sec.classList.add('radiant');
 const better=top>pct;
 win.innerHTML=`<div class="pu-card">
  <div class="pu-shapes" aria-hidden="true">${NAMES.map(k=>svg(k)).join('')}</div>
  <div class="pu-kick">Sheet complete in ${Math.max(1,Math.round(secs))} s</div>
  <h3><b>${pct}%</b> off</h3>
  <p>${better?`Nice! Your best is still <b>${top}%</b>, so that code stays on your bag.`:`Your code is already applied to your bag and will show at checkout.`}</p>
  <div class="pu-code"><span>${code}</span><button type="button" id="puCopy">Copy</button></div>
  <div class="pu-acts"><a class="btn" href="shop.html">Shop with ${top}% off</a><button class="btn line" type="button" id="puAgain">Play again</button></div>
 </div>`;
 setTimeout(()=>{win.classList.add('on');$p('#puCopy').focus()},reduce?0:1700);
 toast(`${top}% off applied to your bag`);
 $p('#puCopy').onclick=e=>{const b=e.currentTarget,ok=()=>{b.textContent='Copied ✓'};
  if(navigator.clipboard)navigator.clipboard.writeText(code).then(ok,ok);else ok()};
 $p('#puAgain').onclick=()=>{win.classList.remove('on');build();const f=pieces[0];if(f)f.el.focus()}}

$p('#puNew').onclick=()=>{win.classList.remove('on');build()};
win.addEventListener('click',e=>{if(e.target===win)win.classList.remove('on')});
addEventListener('keydown',e=>{if(e.key==='Escape')win.classList.remove('on')});

/* the game lives in a popup, opened from the gift tab on the right edge; it is built the first time it opens */
let ready=false;const modal=document.getElementById('puModal'),gift=document.getElementById('puGift');
const openGame=()=>{modal.classList.add('on');modal.setAttribute('aria-hidden','false');gift.classList.add('hide');document.documentElement.style.overflow='hidden';
 requestAnimationFrame(()=>{if(!ready){ready=true;layout(false)}else if(sec.clientWidth!==W||Math.abs(sec.clientHeight-H)>60)layout(true);document.getElementById('puX').focus()})};
const closeGame=()=>{if(!modal.classList.contains('on'))return;modal.classList.remove('on');modal.setAttribute('aria-hidden','true');gift.classList.remove('hide');document.documentElement.style.overflow='';gift.focus()};
gift.onclick=openGame;document.getElementById('puX').onclick=closeGame;
modal.addEventListener('click',e=>{if(e.target===modal)closeGame()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!win.classList.contains('on'))closeGame()});
let rz=0;addEventListener('resize',()=>{if(!ready||!modal.classList.contains('on'))return;clearTimeout(rz);rz=setTimeout(()=>{if(sec.clientWidth!==W||Math.abs(sec.clientHeight-H)>60)layout(true)},150)});
})();
