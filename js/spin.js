/* cultchick 360° spin viewer + product modal.
   Frames: img/spin/<product>/01.webp … 36.webp, made with tools/make-spin.py (see SPIN-GUIDE.md).
   Set n below to the number of frames you export. Until a product's frames exist, the viewer
   falls back to the product photo with a drag-to-tilt effect, so the page never breaks.
   Load after js/site.js. */
(()=>{
const {P,money,add,openBag,clear}=CC;
const SPIN={
 cleanser:{n:36},
 serum:{n:36},
 spf:{n:36}
};
const DIR='img/spin/',EXT='.webp',pad=i=>String(i+1).padStart(2,'0');
const src=(id,i)=>SPIN[id].src?SPIN[id].src(i):`${DIR}${id}/${pad(i)}${EXT}`;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the viewer ---------- */
function spin(box,id){
 const cfg=SPIN[id];box.classList.add('spinv');
 box.innerHTML=`<img class="sp-img" alt="${P[id].name}, 360° view" draggable="false"><div class="sp-ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16"/><circle class="sp-p" cx="18" cy="18" r="16"/></svg><span>0%</span></div><div class="sp-hint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 15.5-6.2M21 12a9 9 0 0 1-15.5 6.2"/><path d="M18.5 2v4h-4M5.5 22v-4h4"/></svg><span>Drag to rotate</span></div><div class="sp-floor" aria-hidden="true"></div>`;
 box.tabIndex=0;box.setAttribute('role','img');box.setAttribute('aria-label',`${P[id].name}. Drag or use the arrow keys to rotate.`);
 const img=box.querySelector('.sp-img'),ring=box.querySelector('.sp-ring'),hint=box.querySelector('.sp-hint');
 let alive=true,frames=[],n=cfg?cfg.n:0,f=0,vel=0,drag=null,auto=!reduce,idleT=0,raf=0,mode='';
 const show=i=>{f=((i%n)+n)%n;const im=frames[Math.round(f)%n];if(im&&im.complete&&im.naturalWidth)img.src=im.src};
 const loop=()=>{if(!alive)return;
  if(!drag){if(Math.abs(vel)>.02){f+=vel;vel*=.94;show(f)}else if(auto){f+=n/36*.12;show(f)}}
  raf=requestAnimationFrame(loop)};
 const kick=()=>{auto=false;clearTimeout(idleT);idleT=setTimeout(()=>{if(!reduce)auto=true},3500);box.classList.add('used')};

 /* fallback: product photo that tilts as you drag (used until real frames are added) */
 const fallback=()=>{mode='tilt';box.classList.add('tilt');ring.remove();hint.querySelector('span').textContent='Drag to tilt';
  img.src=P[id].img;let rx=0,tx=0;
  const set=()=>{img.style.transform=`perspective(900px) rotateY(${rx}deg)`;box.style.setProperty('--hx',(50+rx*1.6)+'%')};
  const back=()=>{if(drag||!alive)return;rx*=.85;set();if(Math.abs(rx)>.1)requestAnimationFrame(back)};
  box.onpointerdown=e=>{drag={x:e.clientX,r:rx};box.setPointerCapture(e.pointerId);box.classList.add('used')};
  box.onpointermove=e=>{if(!drag)return;rx=Math.max(-28,Math.min(28,drag.r+(e.clientX-drag.x)*.18));set()};
  box.onpointerup=box.onpointercancel=()=>{drag=null;back()};
  box.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){rx=e.key==='ArrowLeft'?-18:18;set();setTimeout(back,250)}}};

 if(!cfg)fallback();
 else{
  const probe=new Image();probe.onerror=()=>alive&&fallback();
  probe.onload=()=>{if(!alive)return;mode='spin';frames[0]=probe;img.src=probe.src;let done=1;
   const prog=()=>{const p=done/n;ring.querySelector('.sp-p').style.strokeDashoffset=100-p*100;ring.querySelector('span').textContent=Math.round(p*100)+'%';if(done>=n){ring.classList.add('done');box.classList.add('ready')}};
   for(let i=1;i<n;i++){const im=new Image();im.decoding='async';im.onload=im.onerror=()=>{done++;prog()};im.src=src(id,i);frames[i]=im}prog();
   box.onpointerdown=e=>{drag={x:e.clientX,f,t:performance.now(),lx:e.clientX};vel=0;kick();box.setPointerCapture(e.pointerId)};
   box.onpointermove=e=>{if(!drag)return;const per=box.clientWidth*1.4/n,now=performance.now();
    show(drag.f-(e.clientX-drag.x)/per);vel=-(e.clientX-drag.lx)/per*.6;drag.lx=e.clientX;drag.t=now};
   box.onpointerup=box.onpointercancel=()=>{drag=null};
   box.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();kick();show(f+(e.key==='ArrowLeft'?1:-1)*n/36)}};
   loop()};
  probe.src=src(id,0)}
 return{destroy(){alive=false;cancelAnimationFrame(raf);clearTimeout(idleT)},get mode(){return mode}}}

/* ---------- product modal: spin + buy ---------- */
document.body.insertAdjacentHTML('beforeend','<div class="spinm" id="spinm" role="dialog" aria-modal="true" aria-label="Product 360° view" aria-hidden="true"><div class="spinm-bg" data-close></div><div class="spinm-card" id="spinmCard"></div></div>');
const m=document.getElementById('spinm'),card=document.getElementById('spinmCard');let viewer=null,last=null;
function openSpin(id){const p=P[id];if(!p)return;last=document.activeElement;
 card.innerHTML=`<button class="x" data-close aria-label="Close">×</button>
 <div class="spinm-view"><div class="spinm-stage" id="spinStage"></div><div class="spinm-tag">360°</div></div>
 <div class="spinm-info"><div class="kicker">${p.step}</div><h3>${p.name}</h3><div class="sz">${p.size}</div>
  <div class="pr">${money(p.price)}${p.was?`<s>${money(p.was)}</s>`:''}</div>
  <p class="desc">${p.desc}</p><ul>${p.ben.map(b=>`<li>${b}</li>`).join('')}</ul>
  <div class="acts"><button class="btn" id="spAdd">Add to bag · ${money(p.price)}</button><button class="btn express" id="spBuy">Buy now</button></div>
  <a class="full" href="product.html?p=${id}">View full details →</a></div>`;
 viewer=spin(card.querySelector('#spinStage'),id);
 CC.trolley(card.querySelector('#spAdd'),()=>({id,add:()=>add(id,1,false,true),after:()=>{closeSpin();openBag()}}));
 CC.depot(card.querySelector('#spBuy'),()=>()=>{clear();add(id,1,false,true);location.href='checkout.html'});
 m.classList.add('on');m.setAttribute('aria-hidden','false');document.body.classList.add('lock');card.querySelector('.x').focus()}
function closeSpin(){if(!m.classList.contains('on'))return;m.classList.remove('on');m.setAttribute('aria-hidden','true');document.body.classList.remove('lock');if(viewer){viewer.destroy();viewer=null}if(last&&last.focus)last.focus()}
m.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSpin()});
addEventListener('keydown',e=>{if(e.key==='Escape')closeSpin()});
document.addEventListener('click',e=>{const s=e.target.closest('[data-spin]');if(s){e.preventDefault();e.stopPropagation();openSpin(s.dataset.spin)}},true);

Object.assign(CC,{SPIN,spin,openSpin,closeSpin});
})();
