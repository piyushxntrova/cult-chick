/* Staggered testimonial cards (plain-JS port of the "stagger-testimonials" React component).
   SAMPLE CONTENT: the quotes are layout placeholders and the portraits are Unsplash stock photos.
   Replace both with real, verified customer reviews (and photos you have permission to use) before launch. */
(()=>{
const stage=document.getElementById('stag');if(!stage)return;
const photo=id=>`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=96&h=112&q=70`;
const T=[
 ['I came for the packaging and stayed because it\'s the first routine I\'ve actually stuck to.','Complete Ritual','1494790108377-be9c29b29330'],
 ['Three products instead of a cluttered shelf. My mornings are calmer and my skin is clearer.','Cleanser + Sunscreen','1438761681033-6461ffad8d80'],
 ['The serum is the step I never skip. A few drops at night and I\'m done.','Anti Pigmentation Serum','1544005313-94ddf0286df2'],
 ['Finally a sunscreen that doesn\'t feel heavy. It sits under makeup without a shine.','Sunscreen SPF 50','1534528741775-53994a69daeb'],
 ['The cleanser leaves my skin clean without that tight, squeaky feeling.','Gentle Cleanser','1517841905240-472988babdf9'],
 ['Two minutes in the morning, two at night. That is the whole routine.','Complete Ritual','1531123897727-8f129e1688ce'],
 ['I like knowing what each bottle is for. No guessing what goes on first.','Complete Ritual','1524504388940-b1c1722653e1']
];

const cards=T.map(([quote,product,img])=>{
 const el=document.createElement('figure');el.className='sc';
 el.innerHTML=`<span class="sc-cut" aria-hidden="true"></span><img loading="lazy" decoding="async" src="${photo(img)}" alt="" width="48" height="56"><blockquote>“${quote}”</blockquote><figcaption>- Customer name, ${product}</figcaption>`;
 stage.insertBefore(el,stage.querySelector('.sc-nav'));return el});

/* cards[] is the running order; the middle slot is the featured card */
const render=()=>{const mid=(cards.length-1)>>1,size=matchMedia('(min-width:640px)').matches?365:290;
 stage.style.setProperty('--card',size+'px');
 cards.forEach((c,i)=>{const pos=i-mid,odd=Math.abs(pos)%2,on=!pos,far=Math.abs(pos)>2;
  c.classList.toggle('on',on);c.classList.toggle('far',far);c.setAttribute('aria-hidden',!on);
  c.style.transform=`translate(-50%,-50%) translateX(${size/1.5*pos}px) translateY(${on?-65:odd?15:-15}px) rotate(${on?0:odd?2.5:-2.5}deg)`})};
const move=n=>{for(;n>0;n--)cards.push(cards.shift());for(;n<0;n++)cards.unshift(cards.pop());render()};

let x0=null,swiped=false;
stage.addEventListener('pointerdown',e=>{x0=e.clientX;swiped=false});
stage.addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>40){swiped=true;move(dx<0?1:-1)}});
stage.addEventListener('pointercancel',()=>x0=null);
stage.addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(b){move(+b.dataset.step);return}
 const c=e.target.closest('.sc');if(c&&!swiped)move(cards.indexOf(c)-((cards.length-1)>>1))});
addEventListener('resize',render);render();
})();
