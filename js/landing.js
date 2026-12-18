(()=>{
const pager=document.getElementById('pager'),dots=document.getElementById('dots'),mq=matchMedia('(max-width:900px)');
const pages=[...pager.children],ids=pages.map(p=>p.id),auth=document.querySelector('.auth');
const targets='h1,h2,.tag,.sub,.cta,.role,.fcard,.steps li,.auth,.hero svg,.hero p:not(.tag)';
pages.forEach((p,i)=>{
let n=0;p.querySelectorAll(targets).forEach(el=>{if(!el.classList.contains('rv')&&!el.closest('.rv')){el.classList.add('rv');el.style.setProperty('--i',n++)}});
const b=document.createElement('button');b.className='d';b.setAttribute('aria-label','Go to page '+(i+1));b.onclick=()=>go(i);dots.appendChild(b)});
const hint=document.createElement('div');hint.id='hint';hint.textContent='Swipe \u2192';document.body.appendChild(hint);
auth.dataset.view='login';
const swap=(form,text,link,href)=>{const p=document.createElement('p');p.className='swap';p.innerHTML=text+' <a href="'+href+'">'+link+'</a>';form.appendChild(p)};
swap(document.getElementById('loginForm'),'New here?','Create an account','#register');
swap(document.getElementById('regForm'),'Already registered?','Login','#login');
const go=i=>pager.scrollTo({left:i*pager.clientWidth,behavior:'smooth'});
let cur=-1;
const sync=()=>{const i=Math.round(pager.scrollLeft/pager.clientWidth);if(i===cur)return;cur=i;
[...dots.children].forEach((d,k)=>d.classList.toggle('on',k===i));
if(i>0)hint.classList.add('gone');
try{navigator.vibrate&&navigator.vibrate(8)}catch{}};
let tick=false;
pager.addEventListener('scroll',()=>{if(tick)return;tick=true;requestAnimationFrame(()=>{tick=false;sync()})},{passive:true});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.intersectionRatio>=.4)e.target.classList.add('act');else if(!e.isIntersecting)e.target.classList.remove('act')}),{root:pager,threshold:[0,.4]});
pages.forEach(p=>io.observe(p));
const open=h=>{
let t=h;
if(h==='register'||h==='login'){auth.dataset.view=h==='register'?'reg':'login';t='login'}
const i=ids.indexOf(t);if(i<0)return;
pages[i].scrollTop=0;go(i)};
document.addEventListener('click',e=>{
const a=e.target.closest('a[href^="#"]');if(!a||!mq.matches)return;
const h=a.getAttribute('href').slice(1);if(!h)return;
e.preventDefault();document.querySelector('.links').classList.remove('open');open(h)});
if(mq.matches&&location.hash.length>1)setTimeout(()=>{pager.style.scrollBehavior='auto';open(location.hash.slice(1));pager.style.scrollBehavior=''},0);
sync();
})();
