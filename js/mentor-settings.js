/* Mentor Profile & Settings: same features as the student settings page. */
mshell('mentor-settings');
const PG=$('#page'),PR=()=>S.get(key('profile'),{});
PG.innerHTML=`<h1>Profile &amp; Settings</h1>
<section class="card" style="margin:16px 0"><h2>Mentor Profile</h2><div class="pc"><div class="av" id="av" aria-hidden="true"></div><div><h3 id="pn"></h3><p id="pe"></p><p class="empty" id="pi"></p><input type="file" id="photoIn" accept="image/*" hidden><button type="button" class="btn sm ghost" id="photoBtn"><i class="fa-solid fa-camera"></i> Upload photo</button> <button type="button" class="btn sm ghost" id="photoRm" hidden>Remove</button></div></div><div class="stats" id="pstats" style="margin:16px 0 0"></div></section>
<div class="grid g2"><section class="card"><h2>Personal Information</h2><form id="infoForm"><label for="i1">Full name</label><input id="i1" name="fullname" autocomplete="name"><label for="i2">Email</label><input id="i2" name="email" readonly>
<label for="i3">Phone</label><input id="i3" name="phone" type="tel"><label for="i4">School, college or organisation</label><input id="i4" name="school"><label for="i5">Designation or subject expertise</label><input id="i5" name="course"><button class="btn" style="margin-top:14px">Save changes</button></form></section>
<section class="card"><h2>Change Password</h2><form id="pwForm"><label for="p1">Current password</label><input id="p1" name="cur" type="password" autocomplete="current-password"><label for="p2">New password</label><input id="p2" name="nw" type="password" autocomplete="new-password"><label for="p3">Confirm new password</label><input id="p3" name="cf" type="password" autocomplete="new-password"><button class="btn" style="margin-top:14px">Update password</button></form>
<p class="empty">Use at least 8 characters. Changing your password signs you out on other devices.</p></section>
<section class="card"><h2>Notification Preferences</h2><p>Browser notifications: <b id="nst"></b> <button class="btn sm ghost" id="en">Enable</button></p>
<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="chat" style="width:auto"> Notify me about new student messages</label>
<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="snd" style="width:auto"> Play a pleasant sound with alerts</label><label for="tone">Alert sound</label><select id="tone"><option value="chime">Gentle chime</option><option value="bell">Calm bells</option><option value="soft">Soft tones</option></select>
<label for="vol">Volume</label><input id="vol" type="range" min="10" max="100"><button class="btn sm ghost" id="prev" style="margin-top:12px"><i class="fa-solid fa-volume-high"></i> Preview sound</button></section>
<section class="card"><h2>Account</h2><div class="qa"><button class="btn" id="out"><i class="fa-solid fa-right-from-bracket"></i> Logout</button><button class="btn ghost" id="reset">Reset demo data</button></div></section></div>`;
function render(){const p=PR(),f=$('#infoForm'),P=Prefs.get(),R=rowsOf(Assign.of(me.email));
$('#av').textContent=initials(me.name);$('#pn').textContent=me.name;applyPhoto();$('#pe').textContent=me.email;
$('#pi').textContent=[p.course,p.school].filter(Boolean).join(', ')||'Add your organisation and expertise below';
$('#pstats').innerHTML=cards([['Assigned students',R.length,'fa-users'],['Active students',R.filter(x=>x.m.active).length,'fa-user-check'],['Pending reviews',R.reduce((a,x)=>a+x.m.toReview,0),'fa-clipboard-check']]);
f.fullname.value=me.name;f.email.value=me.email;f.phone.value=p.phone||'';f.school.value=p.school||'';f.course.value=p.course||'';
$('#snd').checked=P.sound;$('#chat').checked=P.chat!==false;$('#tone').value=P.tone;$('#vol').value=Math.round(P.vol*100);$('#nst').textContent='Notification' in window?Notification.permission:'not supported'}
function applyPhoto(){const img=S.get(key('photo'),''),av=$('#av');if(img){av.style.backgroundImage='url('+img+')';av.textContent=''}else av.style.backgroundImage='';$('#photoRm').hidden=!img}
$('#photoBtn').onclick=()=>$('#photoIn').click();
$('#photoIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!f.type.startsWith('image/'))return toast('Please choose an image file.','err');
const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const z=256,c=document.createElement('canvas'),m=Math.min(im.width,im.height);c.width=c.height=z;c.getContext('2d').drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,z,z);
try{S.set(key('photo'),c.toDataURL('image/jpeg',.85));toast('Photo updated.');render()}catch(x){toast('Could not save the photo.','err')}};im.onerror=()=>toast('Could not read that image.','err');im.src=r.result};r.readAsDataURL(f)});
$('#photoRm').onclick=()=>{localStorage.removeItem(key('photo'));toast('Photo removed.');render()};
$('#infoForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target,name=f.fullname.value.trim();if(name.length<2)return toast('Enter your full name.','err');
S.set(key('profile'),{phone:f.phone.value.trim(),school:f.school.value.trim(),course:f.course.value.trim()});
API('/api/account',{name}).then(r=>{(sessionStorage.getItem('spai_s')?sessionStorage:localStorage).setItem('spai_s',JSON.stringify({name:r.user.name,email:me.email,role:'mentor'}));toast('Profile saved.');setTimeout(()=>location.reload(),500)}).catch(x=>toast(x.message,'err'))});
$('#pwForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target;
if(f.nw.value.length<8)return toast('New password must be at least 8 characters.','err');
if(f.nw.value!==f.cf.value)return toast('New passwords do not match.','err');
API('/api/password',{current:f.cur.value,next:f.nw.value}).then(()=>{f.reset();toast('Password changed.')}).catch(x=>toast(x.message,'err'))});
const save=()=>{const P=Prefs.get();P.sound=$('#snd').checked;P.chat=$('#chat').checked;P.tone=$('#tone').value;P.vol=$('#vol').value/100;Prefs.set(P)};
['#snd','#chat','#tone','#vol'].forEach(i=>$(i).addEventListener('change',()=>{save();if(i=='#tone')Notify.chime($('#tone').value,$('#vol').value/100)}));
$('#prev').onclick=()=>{save();Notify.chime($('#tone').value,$('#vol').value/100)};
$('#en').onclick=()=>Notify.ask().then(render);
$('#out').onclick=()=>Auth.logout();
$('#reset').onclick=()=>{if(confirm('Reset your saved reports, and the goals, targets, study sessions and reviews you set for your students?')){RP.set([]);Assign.of(me.email).forEach(e=>{localStorage.removeItem('spai_mg_'+e);localStorage.removeItem('spai_rev_'+e)});toast('Mentor data reset.');render()}};
render();
