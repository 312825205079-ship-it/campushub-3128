/* Student page: everything the mentor has sent back (reviews, reports, guidance, materials, goals) plus the chat. */
const u=shell('feedback');window.NO_CHAT_ALERT=true;
const log=$('#log'),stars=n=>'★'.repeat(n)+'☆'.repeat(5-n),D7=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const mentor=()=>{const m=Assign.mentorOf(u.email);return m&&S.get('spai_users',[]).find(x=>x.email===m)};
const photoOf=e=>{const p=S.get('spai_photo_'+e,'');return typeof p=='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(p)?p:''};
const initials=n=>n.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const t12=s=>{const H=+s.slice(0,2);return `${H%12||12}:${s.slice(3,5)} ${H>=12?'PM':'AM'}`};
const MGs=()=>({goals:[],targets:[],sched:[],...S.get('spai_mg_'+u.email,{})});
const isRv=m=>m.rv||/^Review of "/.test(m.text||'');
let filt='all',sigA='',sigC='';
function reviews(){const rv=S.get('spai_rev_'+u.email,{}),T=Tasks.all();
return Object.entries(rv).map(([id,r])=>({r,t:T.find(t=>t.id==id)})).filter(x=>x.t).sort((a,b)=>(b.r.at||'').localeCompare(a.r.at||''))}
function gprog(g){const T=Tasks.all().filter(t=>t.done&&t.doneAt&&t.doneAt.slice(0,10)>=g.start),h=T.reduce((a,t)=>a+(+t.hours||0),0);
return g.type==='tasks'?{v:T.length,t:g.target,u:'tasks'}:g.type==='hours'?{v:h,t:g.target,u:'study hours'}:{v:g.manual||0,t:100,u:'%'}}
function drawAll(force){const m=mentor(),RV=reviews(),G=MGs(),a=Chat.get(u.email);
const sg=JSON.stringify([m&&m.email,RV.length,RV.map(x=>x.r.at),G,a.length,filt,S.get('spai_photo_'+(m?m.email:''),'').length]);if(sg===sigA&&!force)return;sigA=sg;
const mp=m&&S.get('spai_profile_'+m.email,{}),ph=m&&photoOf(m.email),avg=RV.length?Math.round(RV.reduce((x,y)=>x+(+y.r.rating||0),0)/RV.length*10)/10:0;
$('#mcard').innerHTML=m?`<span class="av" ${ph?`style="background-image:url('${ph}')"`:''}>${ph?'':esc(initials(m.name))}</span><div><h3>${esc(m.name)}</h3><p class="empty" style="padding:0">Your mentor${mp&&(mp.school||mp.course)?', '+esc([mp.course,mp.school].filter(Boolean).join(', ')):''}</p></div>`:`<span class="av"><i class="fa-solid fa-user-tie"></i></span><div><h3>No mentor assigned yet</h3><p class="empty" style="padding:0">Once a mentor adds you, their feedback appears here.</p></div>`;
const done=G.goals.filter(g=>{const p=gprog(g);return p.v>=p.t}).length+G.targets.filter(x=>x.status==='done').length,tot=G.goals.length+G.targets.length;
$('#mstats').innerHTML=cards([['Task reviews',RV.length,'fa-clipboard-check'],['Average rating',avg?avg+'/5':'None yet','fa-star'],['Goals achieved',`${done}/${tot}`,'fa-bullseye'],['Messages received',a.filter(x=>x.from==='mentor').length,'fa-envelope']]);
$('#rvl').innerHTML=RV.map(({r,t})=>`<div class="rvx"><b>${esc(t.title)}</b> <span class="chip">${esc(t.subject)}</span><div><span class="st" aria-label="${r.rating} out of 5">${stars(+r.rating||0)}</span> <small class="empty">${r.at?fmt(r.at):''}</small></div><p>${esc(r.feedback)}</p>${r.suggest?`<div class="sg"><b>Suggested improvements</b><br>${esc(r.suggest).replace(/\n/g,'<br>')}</div>`:''}</div>`).join('')||'<p class="empty">No task reviews yet. When your mentor reviews a completed task, it appears here.</p>';
const FL=[['all','All'],['feedback','Reports'],['guidance','Guidance'],['material','Study material']];
const L=a.filter(x=>x.from==='mentor'&&((x.kind==='feedback'&&!isRv(x))||x.kind==='guidance'||x.kind==='material')).reverse();
$('#ff').innerHTML=FL.map(([k,l])=>`<button class="f ${k==filt?'on':''}" data-f="${k}">${l} (${k=='all'?L.length:L.filter(x=>x.kind==k).length})</button>`).join('');
$('#gl').innerHTML=L.filter(x=>filt=='all'||x.kind==filt).map(x=>`<div class="rvx"><span class="klabel">${{feedback:'Report',guidance:'Guidance',material:'Study material'}[x.kind]}</span> <small class="empty">${fmt(x.at)}</small>${x.kind==='material'&&x.title?`<p><b>${esc(x.title)}</b></p>`:''}<p>${esc(x.text||'').replace(/\n/g,'<br>')}</p>${x.kind==='material'&&/^https?:\/\//i.test(x.url||'')?`<p><a class="mlink" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url)}</a></p>`:''}</div>`).join('')||'<p class="empty">Nothing here yet.</p>';
const SN={todo:'Not started',prog:'In progress',done:'Achieved'};
$('#goals').innerHTML=(G.goals.length||G.targets.length||G.sched.length)?`${G.goals.map(g=>{const p=gprog(g),pc=Math.min(100,Math.round(p.v/p.t*100));return `<div class="rvx"><b>${esc(g.title)}</b> <span class="chip ${pc>=100?'':'late'}" style="${pc>=100?'background:#dcfce7;color:#15803d':''}">${pc>=100?'Completed':g.due&&g.due<todayStr()?'Overdue':'In progress'}</span><br><small class="empty">${Math.round(p.v*10)/10} of ${p.t} ${p.u}${g.due?', due '+new Date(g.due+'T00:00').toLocaleDateString([],{month:'short',day:'numeric'}):''}</small><div class="bar"><i style="width:${pc}%"></i></div></div>`}).join('')}
${G.targets.map(x=>`<div class="rvx"><b>${esc(x.title)}</b> <span class="chip">${SN[x.status]||'Not started'}</span><br><small class="empty">Learning target${x.subject?', '+esc(x.subject):''}${x.due?', due '+new Date(x.due+'T00:00').toLocaleDateString([],{month:'short',day:'numeric'}):''}</small></div>`).join('')}
${G.sched.map(x=>`<div class="rvx"><b>${esc(x.subject)}</b> <span class="chip">Study session</span><br><small class="empty">${D7[x.day]}, ${t12(x.start)}, ${x.mins} min${x.note?'. '+esc(x.note):''}</small></div>`).join('')}`:'<p class="empty">Your mentor has not set any goals or study sessions yet.</p>'}
function drawChat(force){if(!document.hidden)Chat.markRead(u.email,'student');const a=Chat.get(u.email),m=mentor();$('#mstat').textContent=m?`Mentor: ${m.name}`:'No mentor assigned yet';
const sg=a.length+'|'+(m?m.email:'')+a.filter(x=>!x.read).length;if(sg===sigC&&!force)return;sigC=sg;
log.innerHTML=a.length?a.map(x=>bub(x,'student')).join(''):`<p class="empty">${m?'Say hello to your mentor. Your messages go straight to them.':'You have no mentor yet. Messages you send now will be waiting for your mentor once one is assigned.'}</p>`;log.scrollTop=log.scrollHeight;
const n=$('#nbadge');if(n){const c=Chat.unread(u.email,'student');n.textContent=c;n.hidden=!c}}
function send(t){t=t.trim();if(!t)return;Chat.add(u.email,{from:'student',text:t});$('#msg').value='';drawChat(true);drawAll(true)}
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();send($('#msg').value)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){filt=b.dataset.f;drawAll(true)}});
const tick=()=>{drawChat();drawAll()};
addEventListener('storage',e=>{if(/^spai_(chat|rev|mg|assign|photo)/.test(e.key||''))tick()});document.addEventListener('visibilitychange',tick);setInterval(tick,3000);
drawChat(true);drawAll(true);
