(()=>{
 const pager=document.getElementById('pager');
 if(!pager)return;
 const pages=[...pager.querySelectorAll(':scope > section')];
 const auth=document.querySelector('.auth');
 const nav=document.createElement('nav');
 nav.className='landing-controls';nav.setAttribute('aria-label','Introduction pages');
 nav.innerHTML='<button type="button" id="landingPrev">← Previous</button><span id="landingCount" aria-live="polite"></span><button type="button" id="landingNext">Next →</button>';
 document.body.append(nav);
 const prev=nav.querySelector('#landingPrev'),next=nav.querySelector('#landingNext'),count=nav.querySelector('#landingCount');
 let current=0;
 function viewAuth(view){auth.dataset.view=view}
 function go(index,view,update=true){
  if(index<0||index>=pages.length)return;
  current=index;
  if(view)viewAuth(view);
  pages.forEach((p,i)=>{p.classList.toggle('page-current',i===index);p.hidden=i!==index});
  prev.disabled=index===0;next.disabled=index===pages.length-1;
  count.textContent='Page '+(index+1)+' of '+pages.length;
  if(update)history.replaceState(null,'','#'+(view==='reg'?'register':pages[index].id));
  document.querySelector('.links')?.classList.remove('open');
  window.scrollTo({top:0,behavior:'instant'});
 }
 function open(hash,update=true){
  const view=hash==='register'?'reg':hash==='login'?'login':null;
  const id=hash==='register'?'login':hash;
  const i=pages.findIndex(p=>p.id===id);
  if(i>=0)go(i,view,update);
 }
 function swap(form,label,text,hash){
  const p=document.createElement('p');p.className='swap';
  const a=document.createElement('a');a.href='#'+hash;a.textContent=text;
  p.append(label+' ',a);form.append(p);
 }
 swap(document.getElementById('loginForm'),'New here?','Create an account','register');
 swap(document.getElementById('regForm'),'Already registered?','Login','login');
 prev.addEventListener('click',()=>go(current-1));
 next.addEventListener('click',()=>go(current+1));
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');if(!a)return;
  const hash=a.getAttribute('href').slice(1);
  if(!hash)return;
  const id=hash==='register'?'login':hash;
  if(!pages.some(p=>p.id===id))return;
  e.preventDefault();open(hash);
 });
 window.addEventListener('hashchange',()=>open(location.hash.slice(1),false));
 viewAuth('login');go(0,null,false);
 if(location.hash.length>1)open(location.hash.slice(1),false);
})();
