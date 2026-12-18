const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const say=(f,t,c)=>{const m=$('.msg',f);m.textContent=t;m.className='msg '+c};
const roleNow=()=>($('#roleSw input:checked')||{}).value||'student';
// Installed app / WebView: keep the person signed in so reminders keep working and the app opens straight to the dashboard.
const isApp=()=>{try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true||/; wv\)/.test(navigator.userAgent)||/[?&]source=(app|pwa)\b/.test(location.search)}catch{return false}};
{const a=Auth.session();if(a&&window.SYNC_ONLINE&&SYNC_ONLINE())location.replace(a.role==='mentor'?'mentor-dashboard.html':'dashboard.html')}
$('#burger').onclick=()=>$('.links').classList.toggle('open');
const busy=(f,b)=>{const x=$('button:not([type=button])',f);if(x)x.disabled=b};
$('#regForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,v=n=>f[n].value.trim(),em=v('email').toLowerCase();
if(v('fullname').length<2)return say(f,'Enter your full name.','err');
if(!validEmail(em))return say(f,'Enter a valid email address, like name@example.com.','err');
if(f.password.value.length<8)return say(f,'Use a password with at least 8 characters.','err');
if(f.password.value!==f.confirm.value)return say(f,'Passwords do not match.','err');
busy(f,true);try{await API('/api/register',{name:v('fullname'),email:em,password:f.password.value,role:roleNow(),inviteCode:f.invite?f.invite.value:''});
f.reset();$('#loginForm').email.value=em;say(f,(roleNow()==='mentor'?'Mentor account':'Account')+' created. Log in with your new details.','ok')}
catch(x){say(f,x.message||'Could not register. Try again.','err')}busy(f,false)});
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,em=f.email.value.trim().toLowerCase();
if(!em||!f.password.value)return say(f,'Enter your email and password.','err');
if(!validEmail(em))return say(f,'Enter a valid email address.','err');
busy(f,true);try{const r=await API('/api/login',{email:em,password:f.password.value,role:roleNow(),remember:f.remember.checked||isApp()}),u=r.user,isM=u.role==='mentor';
sessionStorage.removeItem('spai_s');localStorage.removeItem('spai_s');(f.remember.checked||isApp()?localStorage:sessionStorage).setItem('spai_s',JSON.stringify(isM?{name:u.name,email:u.email,role:'mentor'}:{name:u.name,email:u.email}));
say(f,isM?'Login successful. Opening your mentor dashboard...':'Login successful. Opening your dashboard...','ok');setTimeout(()=>location.href=isM?'mentor-dashboard.html':'dashboard.html',400)}
catch(x){say(f,x.message||'Could not log in. Try again.','err');busy(f,false)}});
$('#forgot').onclick=e=>{e.preventDefault();toast('Password reset by email is not set up yet. Ask your administrator to help you.','warn')};
const roleUI=()=>{const m=roleNow()==='mentor';$('h3',$('#loginForm')).textContent=m?'Mentor login':'Login';$('h3',$('#regForm')).textContent=m?'Create mentor account':'Create account';
$('.sub',$('#regForm')).textContent=m?'For verified mentors guiding students.':'Free for students.';$('#invWrap').hidden=!m;say($('#loginForm'),'','');say($('#regForm'),'','')};
$$('#roleSw [name=role]').forEach(r=>r.addEventListener('change',roleUI));roleUI();
