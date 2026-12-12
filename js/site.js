/* cultchick shared script: products, persistent bag, header, footer, drawer, quick view, cursor, reveal.
   Every page loads this file, then uses window.CC for its own logic. */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- products (prices in INR: placeholders until the client confirms) ---------- */
const P={
 ritual:{name:'The Complete Ritual',short:'The Ritual set',step:'Set of three',cat:'set',size:'Cleanser + Serum + Sunscreen',price:1899,was:2147,img:'img/trio.png',box:'img/lineup-crop.png',alt:'img/trio.png',gal:['img/lineup-crop.png','img/cleanser-box.png','img/serum-box.png','img/spf-box.png','img/trio.png'],
  desc:'All three essentials together: cleanse, treat and protect, for less than buying them separately.',ben:['Acne Control Gentle Cleanser, 100 ml','Anti Pigmentation Serum, 30 ml','Sunscreen SPF 50 PA++++, 50 ml'],how:'Morning: cleanse, serum, sunscreen. Night: cleanse, serum.',
  facts:['Acne-control cleanser','3% tranexamic acid serum','SPF 50 PA++++ sunscreen','Blue light defense'],concern:'Clear, even, protected skin'},
 cleanser:{name:'Acne Control Gentle Cleanser',short:'Cleanser',step:'Cleanse',cat:'cleanse',size:'100 ml · 3.4 fl oz',price:549,img:'img/cleanser.png',box:'img/cleanser-box.png',alt:'img/cleanser.png',gal:['img/cleanser-box.png','img/cleanser.png','img/cleanser-clear-box.png'],
  desc:'A clear, gentle gel cleanser for breakout-prone skin. It lifts oil and the day away without leaving skin tight.',ben:['Made for acne-prone skin','Gentle enough for morning and night','Leaves skin fresh, never stripped'],how:'Massage 1–2 pumps onto damp skin, then rinse well. Morning and night.',
  facts:['Acne control','Gentle gel texture','Morning and night'],concern:'Breakouts and oil'},
 serum:{name:'Anti Pigmentation Serum',short:'Serum',step:'Treat',cat:'treat',size:'30 ml · 1.01 fl oz',price:899,img:'img/serum.png',box:'img/serum-box.png',alt:'img/serum.png',gal:['img/serum-box.png','img/serum.png','img/trio.png'],
  desc:'A weightless serum with 3% tranexamic acid, made to work on dark spots and uneven tone.',ben:['Fades dark spots','Evens skin tone','Brightens complexion'],how:'Press 3–4 drops into clean skin, morning and/or night. Follow with SPF in the day.',
  facts:['3% tranexamic acid','Dropper dosing','Morning and/or night'],concern:'Dark spots and uneven tone'},
 spf:{name:'Sunscreen SPF 50 PA++++',short:'Sunscreen',step:'Protect',cat:'protect',size:'50 ml · 1.69 fl oz',price:699,img:'img/spf.png',box:'img/spf-box.png',alt:'img/spf.png',gal:['img/spf-box.png','img/spf.png'],
  desc:'Broad-spectrum daily protection with blue light defense, in a lightweight, non-greasy matte finish.',ben:['Broad spectrum UVA/UVB','Blue light defense','Lightweight, non-greasy, matte finish'],how:'Apply generously as the last step every morning. Reapply every two hours in the sun.',
  facts:['SPF 50 PA++++','Broad spectrum UVA/UVB','Blue light defense','Matte finish'],concern:'Daily sun protection'}
};
const ORDER=['ritual','cleanser','serum','spf'];
const money=n=>'₹'+Math.round(n).toLocaleString('en-IN'),SUB=.85,unit=(id,sub)=>sub?Math.round(P[id].price*SUB):P[id].price;
const FREE=999,SHIP={standard:{name:'Standard',eta:'3–5 business days',cost:s=>s>=FREE?0:79},express:{name:'Express',eta:'1–2 business days',cost:()=>149}};
const COUPONS={WELCOME10:.10,PUNCH20:.20,PUNCH25:.25,PUNCH30:.30}; /* PUNCH codes are won in the Fill the sheet game (js/punch.js) */ /* demo code: replace with the store platform's discounts */
const page=document.body.dataset.page||'';

/* ---------- bag (persists across pages in localStorage) ---------- */
let bag={};
const load=()=>{try{const b=JSON.parse(localStorage.getItem('cc-bag')||'{}');bag={};for(const k in b){const id=k.split('|')[0];if(P[id]&&b[k]>0)bag[k]=Math.min(9,b[k]|0)}}catch(e){bag={}}};
const save=()=>{try{localStorage.setItem('cc-bag',JSON.stringify(bag))}catch(e){}renderBag();document.dispatchEvent(new CustomEvent('cc:bag'))};
load();
const key=(id,sub)=>id+(sub?'|s':'');
const entries=()=>Object.entries(bag).map(([k,q])=>{const[id,s]=k.split('|');return{k,id,sub:!!s,q,u:unit(id,!!s)}});
const count=()=>entries().reduce((a,e)=>a+e.q,0),subtotal=()=>entries().reduce((a,e)=>a+e.u*e.q,0);
let memCoupon='';
const getCoupon=()=>{let c=memCoupon;try{c=localStorage.getItem('cc-coupon')||memCoupon}catch(e){}return COUPONS[c]?c:''};
const setCoupon=c=>{c=(c||'').trim().toUpperCase();memCoupon=COUPONS[c]?c:'';try{if(memCoupon)localStorage.setItem('cc-coupon',c);else localStorage.removeItem('cc-coupon')}catch(e){}return !!memCoupon};
const totals=(method='standard')=>{const s=subtotal(),c=getCoupon(),d=c?Math.round(s*COUPONS[c]):0,sh=s?SHIP[method].cost(s):0;return{sub:s,code:c,disc:d,ship:sh,total:s-d+sh}};
const setQty=(k,q)=>{if(q<=0)delete bag[k];else bag[k]=Math.min(9,q);save()};
const clear=()=>{bag={};save()};

/* ---------- header, menu, footer, overlays ---------- */
const bagIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>';
const userIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
const lockIcon='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const LINKS=[['shop.html','Shop','shop'],['about.html','About','about'],['contact.html','Contact','contact']];
const BADGES='<ul class="badges"><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>Dermatologically tested</li><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/></svg>Cruelty-free</li><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M5 5l14 14"/></svg>Paraben-free</li><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>Made in India</li></ul>';

const minimal=document.body.classList.contains('minimal');
if(minimal){
 document.body.insertAdjacentHTML('afterbegin',`<header class="minih"><a href="index.html" aria-label="cultchick home"><img src="img/word.png" alt="cultchick"></a><span class="sec">${lockIcon} Secure checkout</span><a class="back" href="cart.html">← Bag</a></header>`);
}else{
 document.body.insertAdjacentHTML('afterbegin',`<div class="cur" id="cur" aria-hidden="true"></div>
<nav class="nav" aria-label="Main">
 <a class="logo" href="index.html" aria-label="cultchick home"><img src="img/word.png" alt="cultchick"></a>
 <div class="links">${LINKS.map(([h,t,p])=>`<a href="${h}"${p===page?' aria-current="page"':''}>${t}</a>`).join('')}</div>
 <a class="shopnow" href="product.html?p=ritual">Shop now <span>Set ${money(P.ritual.price)}</span></a>
 <a class="bagb acct" href="account.html" aria-label="Account">${userIcon}</a>
 <button class="bagb" id="openBag" aria-label="Open bag">${bagIcon}<b id="count">0</b></button>
 <button class="menub" id="menuBtn" aria-label="Open menu" aria-expanded="false" aria-controls="mmenu"><i></i><i></i></button>
</nav>
<div class="mmenu" id="mmenu" aria-hidden="true"><a href="shop.html">Shop all</a><a href="product.html?p=ritual">The Ritual set</a><a href="about.html">Our story</a><a href="contact.html">Contact</a><a href="account.html">Account</a><a class="btn" href="product.html?p=ritual">Shop the ritual · ${money(P.ritual.price)}</a></div>`);
 if(!document.body.classList.contains('nofoot')){
 const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
 const SERV=[[ic('<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),'Free shipping','On orders over '+money(FREE)],
  [ic('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>'),'30-day returns','Easy, no-fuss returns'],
  [ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),'Secure checkout','UPI, cards and COD'],
  [ic('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),'Dermatologically tested','Made in India']];
 const SOC=[['Instagram','<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>'],
  ['Facebook','<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>'],
  ['YouTube','<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/>'],
  ['LinkedIn','<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.8v.1M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.4-2.6S16 11.4 16 13v3"/>']];
 const col=(h,links)=>`<nav class="fcol" aria-label="${h}"><h3>${h}</h3>${links.map(([u,t,tag])=>`<a href="${u}">${t}${tag?`<i>${tag}</i>`:''}</a>`).join('')}</nav>`;
 /* footer: checkered edge, one oversized line, a slim row of links */
 const FL=[['shop.html','Shop all'],['product.html?p=ritual','The Ritual set'],['product.html?p=cleanser','Cleanser'],['product.html?p=serum','Serum'],['product.html?p=spf','Sunscreen'],['index.html#finder','Routine finder'],['index.html#faq','FAQ'],['contact.html','Contact']];
 document.body.insertAdjacentHTML('beforeend',`<footer class="ft">
 <div class="ft-check" aria-hidden="true"></div>
 <div class="ft-in">
  <div class="ft-top">
   <nav class="ft-links" aria-label="Footer">${FL.map(([u,t])=>`<a href="${u}">${t}</a>`).join('')}</nav>
   <svg class="ft-star" viewBox="0 0 100 100" aria-hidden="true"><g>${[0,60,120].map(r=>`<rect x="43" y="4" width="14" height="92" rx="7" transform="rotate(${r} 50 50)"/>`).join('')}</g></svg>
  </div>
  <a class="ft-big" href="shop.html" aria-label="Shop cultchick"><span class="ft-s">Let's</span> <span class="ft-r">glow</span></a>
  <div class="ft-base">
   <span class="ft-l"><span>©2026 cultchick</span><a href="contact.html">Contact us</a></span>
   <span class="ft-l"><!-- Social links: replace # with the brand's real profile URLs --><a href="#">Instagram</a><a href="about.html">About</a><a href="policies.html#shipping">Shipping</a><a href="policies.html#returns">Returns</a><a href="policies.html#privacy">Privacy</a><button class="totop" type="button" aria-label="Back to top">${ic('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button></span>
  </div>
 </div>
</footer>`);
 document.querySelector('footer .totop').onclick=()=>scrollTo({top:0,behavior:reduce?'auto':'smooth'});
}
}
document.body.insertAdjacentHTML('beforeend',`<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" aria-label="Bag" aria-hidden="true"><div class="dh"><h3 id="bagTitle">Your bag</h3><button class="x" id="closeBag" aria-label="Close bag">×</button></div><div class="freebar" id="freebar"></div><div class="items" id="items"></div><div class="df" id="df"></div></aside>
<div class="qv" id="qv" role="dialog" aria-label="Product details" aria-hidden="true"></div>
<div class="toast" id="toast" role="status"></div>`);

const scrim=$('#scrim'),drawer=$('#drawer'),qv=$('#qv');
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),1800)};
const freebar=s=>s>=FREE?'You\'ve unlocked free shipping.<i><b style="width:100%"></b></i>':`${money(FREE-s)} away from free shipping.<i><b style="width:${s/FREE*100}%"></b></i>`;
function add(id,q=1,sub=false,silent){if(!P[id])return;const k=key(id,sub);bag[k]=Math.min(9,(bag[k]||0)+q);save();const b=$('#openBag');if(b){b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}if(!silent)toast(`${P[id].name} added to bag`)}
function renderBag(){const n=count(),s=subtotal(),c=$('#count');if(c)c.textContent=n;if(!drawer)return;$('#bagTitle').textContent=`Your bag (${n})`;
 $('#freebar').innerHTML=freebar(s);
 if(!n){$('#items').innerHTML='<div class="empty">Your bag is empty.<br><br><a class="btn" href="shop.html">Shop the essentials</a></div>';$('#df').innerHTML='';return}
 $('#items').innerHTML=entries().map(e=>`<div class="item"><img src="${P[e.id].box}" alt=""><div class="nm">${P[e.id].name}<small>${e.sub?'Subscribe & save · every 2 months':P[e.id].size}</small><div class="qty"><button data-dec="${e.k}" aria-label="Decrease">−</button><output>${e.q}</output><button data-inc="${e.k}" aria-label="Increase">+</button></div><button class="rm" data-rm="${e.k}">Remove</button></div><b class="price" style="font-size:15px">${money(e.u*e.q)}</b></div>`).join('');
 $('#df').innerHTML=`<div class="l"><span>Subtotal</span><b>${money(s)}</b></div><div class="l"><span>Shipping</span><b>${s>=FREE?'Free':'From ₹79'}</b></div><a class="btn" href="checkout.html">Checkout · ${money(s)}</a><a class="viewbag" href="cart.html">View bag</a>`}
let drawerReady=false;
const drawerEvents=()=>{if(drawerReady)return;drawerReady=true;$('#items').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(d.inc)setQty(d.inc,bag[d.inc]+1);if(d.dec)setQty(d.dec,bag[d.dec]-1);if(d.rm)setQty(d.rm,0)})};
function closeQV(){qv.classList.remove('on');qv.setAttribute('aria-hidden','true')}
function closeAll(){scrim.classList.remove('on');drawer.classList.remove('on');drawer.setAttribute('aria-hidden','true');closeQV();document.body.classList.remove('lock')}
function openBag(){closeQV();setMenu(false);renderBag();scrim.classList.add('on');drawer.classList.add('on');drawer.setAttribute('aria-hidden','false');document.body.classList.add('lock');$('#closeBag').focus()}
function openQV(id){const p=P[id];if(!p)return;
 qv.innerHTML=`<div class="g"><img src="${p.gal[0]}" alt="${p.name}"></div><div class="info"><button class="x" data-close aria-label="Close">×</button><div class="kicker">${p.step}</div><h3>${p.name}</h3><div class="sz">${p.size} · ${money(p.price)}</div><p class="desc">${p.desc}</p><ul>${p.ben.map(b=>`<li>${b}</li>`).join('')}</ul><div class="how"><b>How to use.</b> ${p.how}</div><button class="btn" id="qvAdd">Add to bag · ${money(p.price)}</button><a class="full" href="product.html?p=${id}">View full details →</a></div>`;
 if(CC.trolley)CC.trolley($('#qvAdd'),()=>({id,add:()=>add(id,1,false,true),after:openBag}));else $('#qvAdd').onclick=()=>{add(id,1,false,true);openBag()};qv.querySelector('[data-close]').onclick=closeAll;
 scrim.classList.add('on');qv.classList.add('on');qv.setAttribute('aria-hidden','false');document.body.classList.add('lock');qv.querySelector('.x').focus()}

const mm=$('#mmenu'),mb=$('#menuBtn');
function setMenu(o){if(!mm)return;mm.classList.toggle('on',o);mm.setAttribute('aria-hidden',!o);mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?'Close menu':'Open menu');document.body.classList.toggle('lock',o)}
if(mb){mb.onclick=()=>setMenu(!mm.classList.contains('on'));mm.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)})}
const ob=$('#openBag');if(ob)ob.onclick=openBag;
$('#closeBag').onclick=closeAll;scrim.onclick=closeAll;drawerEvents();
addEventListener('keydown',e=>{if(e.key==='Escape'){closeAll();setMenu(false)}});
document.addEventListener('click',e=>{const a=e.target.closest('[data-add]'),v=e.target.closest('[data-view]');if(a){e.preventDefault();const k=a.dataset.add;if(CC.fly)CC.fly(a,k,()=>add(k));else add(k)}else if(v){e.preventDefault();openQV(v.dataset.view)}});
/* footer word: "cultchick" drawn as a grid of dots that part around the pointer and spring back */
const fw=$('#fword');
if(fw){
 const cv=document.createElement('canvas'),c=cv.getContext('2d');cv.setAttribute('aria-hidden','true');fw.appendChild(cv);
 const FAR=[154,211,209],NEAR=[255,255,255],BANDS=8; /* --aqua at rest, white nearest the pointer */
 const shade=Array.from({length:BANDS},(_,i)=>`rgb(${FAR.map((v,k)=>Math.round(v+(NEAR[k]-v)*i/(BANDS-1))).join(',')})`);
 let dots=[],W=0,H=0,rad=2,R=60,px=0,py=0,on=false,raf=0;
 /* write the word off screen, then keep one dot for every grid cell the letters cover */
 const build=()=>{const w=fw.clientWidth;if(!w)return;W=w;
  const dpr=Math.min(2,devicePixelRatio||1),o=document.createElement('canvas'),t=o.getContext('2d',{willReadFrequently:true});
  const set=size=>{t.font=`900 ${size}px "Arial Black",Arial,sans-serif`;if('letterSpacing' in t)t.letterSpacing=`${-size*.015}px`};
  set(200);let m=t.measureText('cultchick');const size=200*(W-4)/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight);
  set(size);m=t.measureText('cultchick');
  const top=Math.round(W*.04)+8;H=Math.ceil(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)+top+6;
  o.width=W;o.height=H;set(size);t.fillStyle='#000';t.fillText('cultchick',2+m.actualBoundingBoxLeft,top+m.actualBoundingBoxAscent);
  const step=Math.max(3,W/215),data=t.getImageData(0,0,W,H).data;rad=step*.4;R=Math.max(46,W*.065);dots=[];
  for(let y=step/2;y<H;y+=step)for(let x=step/2;x<W;x+=step)if(data[(Math.floor(y)*W+Math.floor(x))*4+3]>128)dots.push({hx:x,hy:y,x,y,vx:0,vy:0,k:0});
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.height=H+'px';c.setTransform(dpr,0,0,dpr,0,0);draw()};
 const draw=()=>{c.clearRect(0,0,W,H);
  const bands=shade.map(()=>[]);for(const d of dots)bands[Math.round(d.k*(BANDS-1))].push(d);
  bands.forEach((list,i)=>{if(!list.length)return;const r=rad*(1+.55*i/(BANDS-1));c.fillStyle=shade[i];c.beginPath();
   for(const d of list){c.moveTo(d.x+r,d.y);c.arc(d.x,d.y,r,0,6.2832)}c.fill()});
  if(on){c.fillStyle='#fff';c.beginPath();c.arc(px,py,Math.max(4,R*.1),0,6.2832);c.fill()}};
 /* inside the radius a dot is squeezed outwards, from [0,R] into [.42R,R], which opens the hole with a crowded rim */
 const tick=()=>{let busy=false;
  for(const d of dots){let tx=d.hx,ty=d.hy,k=0;
   if(on){const dx=d.hx-px,dy=d.hy-py,l=Math.hypot(dx,dy);if(l<R){const to=R*.42+l*.58,u=l||1;tx=px+dx/u*to;ty=py+dy/u*to;k=1-l/R}}
   d.vx=(d.vx+(tx-d.x)*.14)*.72;d.vy=(d.vy+(ty-d.y)*.14)*.72;d.x+=d.vx;d.y+=d.vy;d.k+=(k-d.k)*.2;
   if(Math.abs(d.vx)+Math.abs(d.vy)>.04||Math.abs(tx-d.x)+Math.abs(ty-d.y)>.1||Math.abs(k-d.k)>.01)busy=true;
   else{d.x=tx;d.y=ty;d.k=k}}
  draw();raf=busy?requestAnimationFrame(tick):0};
 const kick=()=>{if(!raf)raf=requestAnimationFrame(tick)};
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ring=v=>{const el=$('#cur');if(el)el.style.opacity=v}; /* the site's ring cursor steps aside for the dot */
 const move=e=>{if(still)return;const b=cv.getBoundingClientRect();px=e.clientX-b.left;py=e.clientY-b.top;on=true;ring('0');kick()};
 const leave=()=>{if(!on)return;on=false;ring('');kick()};
 cv.addEventListener('pointermove',move);cv.addEventListener('pointerdown',move);
 cv.addEventListener('pointerleave',leave);cv.addEventListener('pointercancel',leave);
 cv.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()});
 build();new ResizeObserver(()=>{if(fw.clientWidth!==W)build()}).observe(fw);
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(build);
}
const nf=$('#newsForm');if(nf)nf.onsubmit=e=>{e.preventDefault();$('#newsMsg').textContent='Thanks, you\'re on the list. (Demo: connect your email platform.)';e.target.reset()};
addEventListener('storage',e=>{if(e.key==='cc-bag'){load();renderBag();document.dispatchEvent(new CustomEvent('cc:bag'))}});
renderBag();

/* ---------- reveal + cursor ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
const watch=()=>$$('.rv:not(.in),#vs:not(.in)').forEach(el=>io.observe(el));watch();
const cur=$('#cur');
if(cur){if(matchMedia('(pointer:fine)').matches&&!reduce){let x=-100,y=-100,cx=x,cy=y;
 addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;cur.classList.toggle('big',!!e.target.closest('a,button,summary,.hs,label,select'))});
 const tick=()=>{cx+=(x-cx)*.2;cy+=(y-cy)*.2;cur.style.transform=`translate(${cx}px,${cy}px)`;requestAnimationFrame(tick)};tick()}else cur.remove()}

/* ---------- shared card markup ---------- */
/* ---------- card gallery: each product card flips through its own 3-4 photos with left / right arrows ----------
   cgal(id, srcs, linkClass, extra) returns the markup; one listener below drives every gallery on the page. */
const chevIc='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const cgal=(id,srcs,cls='ph',extra='')=>{const list=[...new Set(srcs.filter(Boolean))],n=list.length;
 return`<div class="cgal" data-n="${n}" data-i="0"><a class="${cls}" href="product.html?p=${id}" tabindex="-1" aria-hidden="true">${extra}${list.map((s,i)=>`<img class="cg-img${i?'':' on'}" loading="lazy" decoding="async" src="${s}" alt="">`).join('')}</a>${n>1?`<button type="button" class="garr prev" data-cg="-1" aria-label="Previous image of ${P[id].name}" disabled>${chevIc}</button><button type="button" class="garr next" data-cg="1" aria-label="Next image of ${P[id].name}">${chevIc}</button><div class="cg-dots" aria-hidden="true">${list.map((_,i)=>`<i${i?'':' class="on"'}></i>`).join('')}</div>`:''}</div>`};
const cgGo=(g,i)=>{const n=+g.dataset.n;i=Math.max(0,Math.min(n-1,i));g.dataset.i=i;
 g.querySelectorAll('.cg-img').forEach((m,j)=>m.classList.toggle('on',j===i));g.querySelectorAll('.cg-dots i').forEach((d,j)=>d.classList.toggle('on',j===i));
 const pv=g.querySelector('.garr.prev'),nx=g.querySelector('.garr.next');if(pv){pv.disabled=i===0;nx.disabled=i===n-1}};
document.addEventListener('click',e=>{const b=e.target.closest('.cgal .garr');if(!b)return;e.preventDefault();e.stopPropagation();const g=b.closest('.cgal');cgGo(g,+g.dataset.i+ +b.dataset.cg)});
/* swipe a card's photo on touch screens; a sideways swipe does not open the product */
let cgX=null,cgY=null;document.addEventListener('touchstart',e=>{if(e.target.closest('.cgal')){cgX=e.touches[0].clientX;cgY=e.touches[0].clientY}},{passive:true});
/* skip it inside a row that itself scrolls sideways (the home page range on phones), so the two swipes don't fight */
const cgInRow=g=>{for(let el=g.parentElement;el;el=el.parentElement){if(el.scrollWidth>el.clientWidth+2&&/(auto|scroll)/.test(getComputedStyle(el).overflowX))return true}return false};
document.addEventListener('touchend',e=>{const g=e.target.closest('.cgal');if(!g||cgX==null||cgInRow(g)){cgX=null;return}const dx=e.changedTouches[0].clientX-cgX,dy=e.changedTouches[0].clientY-cgY;cgX=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5){cgGo(g,+g.dataset.i+(dx<0?1:-1));if(e.cancelable)e.preventDefault()}});

const card=id=>{const p=P[id];return`<article class="pcard rv" data-cat="${p.cat}" data-price="${p.price}">
 ${cgal(id,p.gal,'ph',p.was?`<span class="tagl">Save ${money(p.was-p.price)}</span>`:'')}
 <button class="qvb" data-view="${id}" aria-label="Quick view ${p.name}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>
 <div class="meta"><div class="stp">${p.step}</div><h3><a href="product.html?p=${id}">${p.name}</a></h3><div class="sz">${p.size}</div>
 <div class="row"><span class="pr">${money(p.price)}${p.was?`<s>${money(p.was)}</s>`:''}</span><button class="btn" data-add="${id}">Add</button></div></div></article>`};

/* ---------- offers: ONE list drives the top offer bar and the strip under each product's price ----------
   Edit offers here only. A code must exist in COUPONS above; free shipping follows FREE. */
const OFFERS=[
 {text:'Extra <b>10% off</b> with code',code:'WELCOME10'},
 {text:`<b>Free shipping</b> on orders over ${money(FREE)}`,link:'shop.html',cta:'Shop now'},
 {text:`Save <b>${money(P.ritual.was-P.ritual.price)}</b> on the Ritual set`,link:'product.html?p=ritual',cta:'Get the set'}
].filter(o=>!o.code||COUPONS[o.code]);
const tagIc='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg>';
const truckIc='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>';
const applyCode=(code,btn)=>{setCoupon(code);toast(`${code} applied: ${Math.round(COUPONS[code]*100)}% off your bag`);if(btn)btn.textContent='Applied ✓';document.dispatchEvent(new CustomEvent('cc:bag'))};

/* top offer bar: one offer at a time, rotating; scrolls away with the page and the nav moves up with it */
let obClosed=false;try{obClosed=!!sessionStorage.getItem('cc-ob-x')}catch(e){}
if(!minimal&&OFFERS.length&&!obClosed){
 document.body.insertAdjacentHTML('afterbegin',`<div class="obar" id="obar" role="region" aria-label="Offers"><div class="ob-msgs" aria-live="polite">${OFFERS.map((o,i)=>`<p class="ob-m${i?'':' on'}"${i?' aria-hidden="true"':''}><span>${o.text}${o.code?` <code>${o.code}</code>`:''}</span>${o.code?`<button type="button" data-code="${o.code}">${getCoupon()===o.code?'Applied ✓':'Apply'}</button>`:o.link?`<a href="${o.link}">${o.cta||'Shop'} →</a>`:''}</p>`).join('')}</div><button class="ob-x" type="button" aria-label="Close offers">×</button></div>`);
 const ob=$('#obar'),msgs=[...ob.querySelectorAll('.ob-m')],root=document.documentElement;let oi=0,pause=false;
 const H=()=>ob.offsetHeight,setOff=()=>root.style.setProperty('--ob',Math.max(0,H()-scrollY)+'px');
 root.classList.add('has-ob');setOff();addEventListener('scroll',setOff,{passive:true});addEventListener('resize',setOff);
 const show=i=>{msgs[oi].classList.remove('on');msgs[oi].setAttribute('aria-hidden','true');oi=i;msgs[oi].classList.add('on');msgs[oi].removeAttribute('aria-hidden')};
 const tm=msgs.length>1&&!reduce?setInterval(()=>{if(!pause)show((oi+1)%msgs.length)},4500):0;
 ob.addEventListener('mouseenter',()=>pause=true);ob.addEventListener('mouseleave',()=>pause=false);ob.addEventListener('focusin',()=>pause=true);ob.addEventListener('focusout',()=>pause=false);
 ob.addEventListener('click',e=>{const b=e.target.closest('[data-code]');if(b)applyCode(b.dataset.code,b)});
 ob.querySelector('.ob-x').onclick=()=>{clearInterval(tm);ob.remove();root.classList.remove('has-ob');root.style.removeProperty('--ob');removeEventListener('scroll',setOff);try{sessionStorage.setItem('cc-ob-x','1')}catch(e){}};
}

/* offer strip under a product's price: the code's price, and how close this order is to free shipping */
function offerStrip(el,amount){if(!el)return;const o=OFFERS.find(x=>x.code),cur=getCoupon();let h='';
 if(cur)h+=`<li>${tagIc}<span><b>${cur}</b> applied · ${Math.round(COUPONS[cur]*100)}% off at checkout</span></li>`;
 else if(o)h+=`<li>${tagIc}<span>Get it for <b>${money(amount*(1-COUPONS[o.code]))}</b> with code <code>${o.code}</code></span><button type="button" data-code="${o.code}">Apply</button></li>`;
 const tot=amount+subtotal();
 h+=`<li>${truckIc}<span>${tot>=FREE?'<b>Free shipping</b> on this order':`Add <b>${money(FREE-tot)}</b> more for <b>free shipping</b>`}</span></li>`;
 el.innerHTML=`<ul class="ostrip">${h}</ul>`;
 const b=el.querySelector('[data-code]');if(b)b.onclick=()=>applyCode(b.dataset.code,b)}

window.CC={P,ORDER,money,unit,SUB,FREE,SHIP,BADGES,add,openBag,openQV,closeAll,toast,watch,entries,count,subtotal,totals,setQty,clear,getCoupon,setCoupon,freebar,card,cgal,setMenu,OFFERS,offerStrip,applyCode,reduce,$,$$};
/* the Fill the sheet discount game sits under the footer */
if(document.querySelector('footer')){const ps=document.createElement('script');ps.src='js/punch.js';document.body.appendChild(ps)}
})();
