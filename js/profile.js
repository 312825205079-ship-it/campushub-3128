shell('profile');
const PR=()=>S.get(key('profile'),{});
function render(){const a=Auth.session(),p=PR(),s=stats(),f=$('#infoForm'),P=Prefs.get();
$('#av').textContent=a.name.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();$('#pn').textContent=a.name;applyPhoto();$('#pe').textContent=a.email;
$('#pi').textContent=[p.school,p.course].filter(Boolean).join(', ')||'Add your institution and course below';
$('#pstats').innerHTML=cards([['Tasks',s.total,'fa-layer-group'],['Completed',s.done,'fa-circle-check'],['Pending',s.pending,'fa-hourglass-half']]);
f.fullname.value=a.name;f.email.value=a.email;f.phone.value=p.phone||'';f.school.value=p.school||'';f.course.value=p.course||'';
$('#snd').checked=P.sound;$('#chat').checked=P.chat!==false;$('#tone').value=P.tone;$('#vol').value=Math.round(P.vol*100);$('#nst').textContent='Notification' in window?Notification.permission:'not supported'}
function applyPhoto(){const img=S.get(key('photo'),''),av=$('#av');if(img){av.style.backgroundImage='url('+img+')';av.textContent=''}else av.style.backgroundImage='';$('#photoRm').hidden=!img}
$('#photoBtn').onclick=()=>$('#photoIn').click();
$('#photoIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!f.type.startsWith('image/'))return toast('Please choose an image file.','err');
const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const z=256,c=document.createElement('canvas'),m=Math.min(im.width,im.height);c.width=c.height=z;c.getContext('2d').drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,z,z);
try{S.set(key('photo'),c.toDataURL('image/jpeg',.85));toast('Photo updated.');render()}catch(x){toast('Could not save the photo.','err')}};im.onerror=()=>toast('Could not read that image.','err');im.src=r.result};r.readAsDataURL(f)});
$('#photoRm').onclick=()=>{localStorage.removeItem(key('photo'));toast('Photo removed.');render()};
$('#infoForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target,name=f.fullname.value.trim();if(name.length<2)return toast('Enter your full name.','err');
const a=Auth.session();S.set(key('profile'),{phone:f.phone.value.trim(),school:f.school.value.trim(),course:f.course.value.trim()});
API('/api/account',{name}).then(r=>{(sessionStorage.getItem('spai_s')?sessionStorage:localStorage).setItem('spai_s',JSON.stringify({name:r.user.name,email:a.email}));toast('Profile saved.');shell('profile');render()}).catch(x=>toast(x.message,'err'))});
$('#pwForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target;
if(f.nw.value.length<8)return toast('New password must be at least 8 characters.','err');
if(f.nw.value!==f.cf.value)return toast('New passwords do not match.','err');
API('/api/password',{current:f.cur.value,next:f.nw.value}).then(()=>{f.reset();toast('Password changed.')}).catch(x=>toast(x.message,'err'))});
const save=()=>{const P=Prefs.get();P.sound=$('#snd').checked;P.chat=$('#chat').checked;P.tone=$('#tone').value;P.vol=$('#vol').value/100;Prefs.set(P)};
['#snd','#chat','#tone','#vol'].forEach(i=>$(i).addEventListener('change',()=>{save();if(i=='#tone')Notify.chime($('#tone').value,$('#vol').value/100)}));
$('#prev').onclick=()=>{save();Notify.chime($('#tone').value,$('#vol').value/100)};
$('#en').onclick=()=>Notify.ask().then(render);
$('#out').onclick=()=>Auth.logout();
$('#reset').onclick=()=>{if(confirm('Delete all your tasks, plans, exams and goals? This cannot be undone.')){['tasks','goals','plan','exams'].forEach(k=>localStorage.removeItem(key(k)));location.reload()}};
render();
