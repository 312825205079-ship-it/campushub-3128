/* Mentor pages. Each function renders one page into #page. */
const PG=$('#page'),dlg=$('#dlg'),first=me.name.split(' ')[0];
const D7=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],t12=s=>{const H=+s.slice(0,2);return `${H%12||12}:${s.slice(3,5)} ${H>=12?'PM':'AM'}`};
const taskStat=t=>t.done?(t.doneAt&&t.doneAt<=t.due?['Done on time','ok']:['Done late','idle']):isOverdue(t)?['Overdue','late']:['Pending',''];
const chip=([l,c])=>`<span class="chip ${c}">${l}</span>`;
const stChip=m=>chip(status(m));
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const allTasks=emails=>emails.flatMap(e=>{const s=Users.by(e);return tasksOf(e).map(t=>({...t,_e:e,_n:s?s.name:e,_r:RV.get(e)[t.id]}))});
const links=e=>`<a class="btn sm ghost" href="mentor-chat.html?s=${encodeURIComponent(e)}"><i class="fa-solid fa-comment"></i> Message</a>`;
const gchart=(id,labels,n,h)=>chart(id,{type:'bar',data:{labels,datasets:[{label:'Tasks completed',data:n,backgroundColor:'#6C63FF',borderRadius:8},{label:'Study hours',data:h,backgroundColor:'#4285F4',borderRadius:8}]},options:{scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});

/* ===== 1. Dashboard ===== */
function dashboard(){mshell('mentor-dashboard');drawDash(qs('s'))}
function drawDash(sel){if(!getS(sel))sel='';
const R=rowsOf(Assign.of(me.email)),n=R.length,behind=R.filter(x=>x.m.behind),active=R.filter(x=>x.m.active).length,pr=R.reduce((a,x)=>a+x.m.toReview,0),perf=n?Math.round(R.reduce((a,x)=>a+x.m.score,0)/n):0;
const pend=R.flatMap(x=>x.m.done.filter(t=>!RV.get(x.s.email)[t.id]).map(t=>({s:x.s,t}))).sort((a,b)=>(b.t.doneAt||'').localeCompare(a.t.doneAt||'')).slice(0,5);
const msgs=R.map(x=>({s:x.s,u:Chat.unread(x.s.email,'mentor'),l:Chat.get(x.s.email).slice(-1)[0]})).filter(x=>x.u).slice(0,5);
const picker=`<section class="card" style="margin-bottom:16px"><div class="tools" style="margin:0"><h2 style="margin:0">Performance view</h2>${studentSelect('dsel',sel,true)}<span class="empty" style="padding:0">Choose a student to see their performance, or keep all students.</span></div></section>`;
const bindSel=()=>{const x=$('#dsel');if(x)x.onchange=e=>{history.replaceState(null,'',e.target.value?'?s='+encodeURIComponent(e.target.value):location.pathname);drawDash(e.target.value)}};
if(sel){const s=getS(sel),m=metrics(sel),p=profOf(sel),ph=photoOf(sel),dd=dayStats([sel],lastDays(7)),pe=m.done.filter(t=>!RV.get(sel)[t.id]).slice(0,5),op=rank(m.pend).slice(0,6);
PG.innerHTML=`<section class="hero-card"><h1>Welcome back, ${esc(first)}!</h1><p>${new Date().toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p><p>Showing the performance of ${esc(s.name)}.</p></section>${picker}
<section class="card" style="margin-bottom:20px"><div class="pc"><span class="av" ${ph?`style="background-image:url('${ph}')"`:''}>${ph?'':esc(initials(s.name))}</span><div><h2 style="margin:0">${esc(s.name)} ${stChip(m)}</h2><p>${esc(s.email)}</p><p class="empty" style="padding:0">${esc([p.school,p.course].filter(Boolean).join(', ')||'No institution or course added yet')}</p></div><div style="margin-left:auto" class="tools">${links(sel)}<a class="btn sm ghost" href="mentor-progress.html?s=${encodeURIComponent(sel)}">Full progress</a></div></div>${m.reasons.length?`<div class="notice" style="margin:14px 0 0"><b>Needs support:</b> ${esc(m.reasons.join(', '))}</div>`:''}</section>
<div class="stats">${cards([['Total tasks',m.T.length,'fa-layer-group'],['Completed',m.done.length,'fa-circle-check'],['Pending',m.pend.length,'fa-hourglass-half'],['Overdue',m.od.length,'fa-triangle-exclamation'],['Study hours',m.hours,'fa-clock'],['Completion',m.rate+'%','fa-percent'],['On-time rate',m.ot+'%','fa-stopwatch'],['Day streak',m.streak,'fa-fire']])}</div>
<div class="grid g2"><section class="card"><h2>Last 7 days</h2><canvas id="pf" height="170"></canvas></section><section class="card center"><h2>Performance score</h2>${ring(m.score)}<p class="empty">Score = 70% task completion + 30% on-time submission.</p></section>
<section class="card"><h2>Pending reviews</h2>${pe.map(t=>`<div class="dl"><div><b>${esc(t.title)}</b><small>Completed ${fmt(t.doneAt)}</small></div><a class="btn sm" href="mentor-reviews.html?s=${encodeURIComponent(sel)}&f=pending">Review</a></div>`).join('')||'<p class="empty">Nothing is waiting for review.</p>'}</section>
<section class="card"><h2>Pending tasks</h2>${op.map(t=>`<div class="dl"><div><b>${esc(t.title)}</b><small>${esc(t.subject)}, due ${fmt(t.due)}</small></div>${chip(taskStat(t))}</div>`).join('')||'<p class="empty">No pending tasks.</p>'}</section></div>`;
gchart('pf',dd.map(x=>dayLabel(x.d)),dd.map(x=>x.n),dd.map(x=>x.h));bindSel();return}
PG.innerHTML=`<section class="hero-card"><h1>Welcome back, ${esc(first)}!</h1><p>${new Date().toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p><p>${n?`You are mentoring ${n} student${n==1?'':'s'}. ${behind.length?`${behind.length} ${behind.length==1?'needs':'need'} extra support.`:'Everyone is on track.'}`:'No students yet. Assign students to get started.'}</p></section>${picker}
<div class="stats">${cards([['Total assigned students',n,'fa-users'],['Active students',active,'fa-user-check'],['Students falling behind',behind.length,'fa-triangle-exclamation'],['Pending reviews',pr,'fa-clipboard-check'],['Overall student performance',perf+'%','fa-chart-line']])}</div>
<div class="grid g2"><section class="card"><h2>Students falling behind</h2>${behind.map(x=>`<div class="dl"><div><b>${esc(x.s.name)}</b><small>${esc(x.m.reasons.join(', '))}</small></div>${links(x.s.email)}</div>`).join('')||'<p class="empty">No students are falling behind.</p>'}</section>
<section class="card"><h2>Overall student performance</h2>${n?'<canvas id="pf" height="170"></canvas>':'<p class="empty">No data yet.</p>'}<p class="empty">Score = 70% task completion + 30% on-time submission.</p></section>
<section class="card"><h2>Pending reviews</h2>${pend.map(x=>`<div class="dl"><div><b>${esc(x.t.title)}</b><small>${esc(x.s.name)}, completed ${fmt(x.t.doneAt)}</small></div><a class="btn sm" href="mentor-reviews.html?s=${encodeURIComponent(x.s.email)}&f=pending">Review</a></div>`).join('')||'<p class="empty">Nothing is waiting for review.</p>'}${pr>5?`<p class="empty"><a href="mentor-reviews.html?f=pending" style="color:var(--p);font-weight:600">See all ${pr} pending reviews</a></p>`:''}</section>
<section class="card"><h2>New messages</h2>${msgs.map(x=>`<div class="dl"><div><b>${esc(x.s.name)} <span class="chip">${x.u} new</span></b><small>${esc((x.l.text||'').slice(0,70))}</small></div><a class="btn sm" href="mentor-chat.html?s=${encodeURIComponent(x.s.email)}">Reply</a></div>`).join('')||'<p class="empty">No unread messages.</p>'}</section></div>
<section class="card"><h2>Quick actions</h2><div class="stats"><a class="btn" href="mentor-students.html"><i class="fa-solid fa-user-plus"></i>Assign students</a><a class="btn ghost" href="mentor-progress.html">Monitor progress</a><a class="btn ghost" href="mentor-goals.html">Set goals</a><a class="btn ghost" href="mentor-reports.html">Generate report</a></div></section>`;
bindSel();if(n)chart('pf',{type:'bar',data:{labels:R.map(x=>x.s.name.split(' ')[0]),datasets:[{label:'Performance score',data:R.map(x=>x.m.score),backgroundColor:R.map(x=>x.m.behind?'#ef4444':'#6C63FF'),borderRadius:8}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,max:100}}}})}

/* ===== 2. Student Management ===== */
function students(){mshell('mentor-students');let sel=qs('s'),q='',q2='';
PG.innerHTML=`<h1>Student Management</h1><section class="card" style="margin:16px 0"><div class="tools" style="justify-content:space-between"><h2 style="margin:0">My students</h2><input id="q" type="search" placeholder="Search by name, email or course" aria-label="Search my students"></div><div class="tw"><table class="tbl" id="list"></table></div></section>
<section class="card" id="detail" hidden style="margin-bottom:20px"></section>
<section class="card"><div class="tools" style="justify-content:space-between"><h2 style="margin:0">Assign students to me</h2><input id="q2" type="search" placeholder="Search unassigned students" aria-label="Search unassigned students"></div><div id="pool"></div></section>`;
function draw(){const R=rowsOf(Assign.of(me.email)).filter(x=>!q||(x.s.name+x.s.email+(profOf(x.s.email).course||'')).toLowerCase().includes(q));
$('#list').innerHTML=R.length?`<tr><th>Student</th><th>Course</th><th>Completion</th><th>Status</th><th></th></tr>`+R.map(x=>`<tr><td><div class="nm">${avatar(x.s)}<div><b>${esc(x.s.name)}</b><small>${esc(x.s.email)}</small></div></div></td><td>${esc(profOf(x.s.email).course||'Not added')}</td><td style="min-width:120px">${x.m.rate}%${bar(x.m.rate)}</td><td>${stChip(x.m)}</td><td><button class="btn sm" data-v="${esc(x.s.email)}">View details</button></td></tr>`).join(''):`<tr><td class="empty">${q?'No students match your search.':'No students assigned yet. Use the list below.'}</td></tr>`;
const P=unassigned().filter(s=>!q2||(s.name+s.email).toLowerCase().includes(q2));
$('#pool').innerHTML=P.map(s=>`<div class="dl"><div class="nm">${avatar(s)}<div><b>${esc(s.name)}</b><small>${esc(s.email)}${profOf(s.email).course?', '+esc(profOf(s.email).course):''}</small></div></div><button class="btn sm" data-a="${esc(s.email)}"><i class="fa-solid fa-user-plus"></i> Assign</button></div>`).join('')||`<p class="empty">${q2?'No match.':'Every registered student already has a mentor.'}</p>`;
const d=$('#detail'),s=getS(sel);if(!s){d.hidden=true;return}const m=metrics(s.email),p=profOf(s.email),ph=photoOf(s.email);d.hidden=false;
d.innerHTML=`<div class="tools" style="justify-content:space-between"><h2 style="margin:0">Student profile</h2><button class="btn sm ghost" id="cx">Close</button></div>
<div class="pc"><span class="av" ${ph?`style="background-image:url('${ph}')"`:''}>${ph?'':esc(initials(s.name))}</span><div><h3>${esc(s.name)} ${stChip(m)}</h3><p>${esc(s.email)}</p><p class="empty">${esc([p.school,p.course].filter(Boolean).join(', ')||'No institution or course added yet')}${p.phone?', '+esc(p.phone):''}</p></div></div>
${m.reasons.length?`<div class="notice" style="margin:14px 0 0"><b>Needs support:</b> ${esc(m.reasons.join(', '))}</div>`:''}
<div class="stats" style="margin-top:14px">${cards([['Tasks',m.T.length,'fa-layer-group'],['Completed',m.done.length,'fa-circle-check'],['Pending',m.pend.length,'fa-hourglass-half'],['Overdue',m.od.length,'fa-triangle-exclamation'],['Study hours',m.hours,'fa-clock'],['Completion',m.rate+'%','fa-percent'],['On-time',m.ot+'%','fa-stopwatch'],['Day streak',m.streak,'fa-fire']])}</div>
<h3 style="margin:8px 0">Recent tasks</h3><div>${rank(m.T).slice(0,6).map(t=>`<div class="dl"><div><b>${esc(t.title)}</b><small>${esc(t.subject)}, due ${fmt(t.due)}</small></div>${chip(taskStat(t))}</div>`).join('')||'<p class="empty">This student has not added any tasks yet.</p>'}</div>
<div class="tools" style="margin-top:14px">${links(s.email)}<a class="btn sm ghost" href="mentor-progress.html?s=${encodeURIComponent(s.email)}">Progress</a><a class="btn sm ghost" href="mentor-reviews.html?s=${encodeURIComponent(s.email)}">Review work</a><a class="btn sm ghost" href="mentor-goals.html?s=${encodeURIComponent(s.email)}">Goals</a><button class="btn sm danger" data-u="${esc(s.email)}">Unassign</button></div>`}
$('#q').oninput=e=>{q=e.target.value.trim().toLowerCase();draw()};$('#q2').oninput=e=>{q2=e.target.value.trim().toLowerCase();draw()};
PG.addEventListener('click',e=>{const v=e.target.closest('[data-v]'),a=e.target.closest('[data-a]'),u=e.target.closest('[data-u]');
if(v){sel=v.dataset.v;draw();$('#detail').scrollIntoView({behavior:'smooth'})}
if(e.target.id=='cx'){sel='';draw()}
if(a){Assign.set(a.dataset.a,me.email);toast('Student assigned to you.');draw()}
if(u&&confirm('Unassign this student? You will no longer see their data or messages.')){Assign.set(u.dataset.u,null);sel='';toast('Student unassigned.');draw()}});
draw()}

/* ===== 3. Student Progress Monitoring ===== */
function progress(){mshell('mentor-progress');const st=myStudents();
if(!st.length){PG.innerHTML='<h1>Student Progress Monitoring</h1>'+noStudents();return}
let sel=qs('s');if(!getS(sel))sel='';
PG.innerHTML=`<h1>Student Progress Monitoring</h1><section class="card" style="margin:16px 0"><h2>Students who need support</h2><div id="need"></div></section>
<section class="card" style="margin-bottom:20px"><div class="tools"><h2 style="margin:0">Progress for</h2>${studentSelect('ps',sel,true)}</div><div class="stats" id="pst" style="margin:0"></div></section>
<div class="grid g2"><section class="card"><h2>Daily progress (last 7 days)</h2><canvas id="cd" height="150"></canvas></section><section class="card"><h2>Weekly progress (last 4 weeks)</h2><canvas id="cw" height="150"></canvas></section>
<section class="card"><h2>Completed tasks</h2><ul class="tasks" id="cl"></ul></section><section class="card"><h2>Pending tasks</h2><ul class="tasks" id="pl"></ul></section></div>
<section class="card"><h2>Compare students</h2><div class="tw"><table class="tbl" id="cmp"></table></div></section>`;
const R=rowsOf(st.map(s=>s.email)),B=R.filter(x=>x.m.behind);
$('#need').innerHTML=B.map(x=>`<div class="dl"><div><b>${esc(x.s.name)}</b><small>${esc(x.m.reasons.join(', '))}</small></div>${links(x.s.email)}</div>`).join('')||'<p class="empty">Every student is on track right now.</p>';
function draw(){const E=sel?[sel]:st.map(s=>s.email),M=E.map(metrics),T=M.flatMap(m=>m.T),done=T.filter(t=>t.done),all=sum=>M.reduce((a,m)=>a+sum(m),0);
const rate=T.length?Math.round(done.length/T.length*100):0,ot=done.length?Math.round(done.filter(t=>t.doneAt&&t.doneAt<=t.due).length/done.length*100):0,wk=all(m=>m.wkHours);
$('#pst').innerHTML=cards([['Completed tasks',done.length,'fa-circle-check'],['Pending tasks',T.length-done.length,'fa-hourglass-half'],['Overdue',all(m=>m.od.length),'fa-triangle-exclamation'],['Study hours',sumH(done),'fa-clock'],['Study hours this week',wk,'fa-calendar-week'],['Productivity (completion)',rate+'%','fa-gauge-high'],['On-time rate',ot+'%','fa-stopwatch'],[sel?'Day streak':'Active students',sel?M[0].streak:M.filter(m=>m.active).length+'/'+M.length,'fa-fire']]);
const d=dayStats(E,lastDays(7)),w=weekStats(E,4);gchart('cd',d.map(x=>dayLabel(x.d)),d.map(x=>x.n),d.map(x=>x.h));gchart('cw',w.map(x=>'Week of '+x.label),w.map(x=>x.n),w.map(x=>x.h));
const A=allTasks(E),own=t=>sel?'':esc(t._n)+', ';
$('#cl').innerHTML=A.filter(t=>t.done).sort((a,b)=>(b.doneAt||'').localeCompare(a.doneAt||'')).slice(0,8).map(t=>`<li class="task done"><div class="tx"><b>${esc(t.title)}</b><small>${own(t)}${esc(t.subject)}, completed ${fmt(t.doneAt)}</small></div>${chip(taskStat(t))}</li>`).join('')||'<li class="empty">No completed tasks yet.</li>';
$('#pl').innerHTML=rank(A.filter(t=>!t.done)).slice(0,8).map(t=>`<li class="task ${isOverdue(t)?'late':''}"><div class="tx"><b>${esc(t.title)}</b><small>${own(t)}${esc(t.subject)}, due ${fmt(t.due)}</small></div>${chip(taskStat(t))}</li>`).join('')||'<li class="empty">No pending tasks.</li>'}
$('#cmp').innerHTML=`<tr><th>Student</th><th>Done</th><th>Pending</th><th>Overdue</th><th>Hours (week)</th><th>Score</th><th>Status</th></tr>`+R.map(x=>`<tr><td><a href="?s=${encodeURIComponent(x.s.email)}" style="color:var(--p);font-weight:600">${esc(x.s.name)}</a></td><td>${x.m.done.length}</td><td>${x.m.pend.length}</td><td>${x.m.od.length}</td><td>${x.m.wkHours}</td><td>${x.m.score}%</td><td>${stChip(x.m)}</td></tr>`).join('');
$('#ps').onchange=e=>{sel=e.target.value;history.replaceState(null,'',sel?'?s='+encodeURIComponent(sel):location.pathname);draw()};draw()}

/* ===== 4. Task & Assignment Review ===== */
function reviews(){mshell('mentor-reviews');const st=myStudents();
if(!st.length){PG.innerHTML='<h1>Task &amp; Assignment Review</h1>'+noStudents();return}
let sel=getS(qs('s'))?qs('s'):'',f=qs('f')||'all',q='';
const FL=[['all','All'],['pending','Pending review'],['reviewed','Reviewed'],['open','Not completed'],['overdue','Overdue']];
PG.innerHTML=`<h1>Task &amp; Assignment Review</h1><section class="card" style="margin:16px 0"><div class="tools">${studentSelect('rs',sel,true)}<input id="rq" type="search" placeholder="Search by title or subject" aria-label="Search tasks"></div><div class="tools" id="rf"></div><ul class="tasks" id="rl"></ul></section>`;
const pass={all:()=>true,pending:t=>t.done&&!t._r,reviewed:t=>!!t._r,open:t=>!t.done,overdue:isOverdue};
function draw(){const A=allTasks(sel?[sel]:st.map(s=>s.email));
$('#rf').innerHTML=FL.map(([k,l])=>`<button class="f ${k==f?'on':''}" data-f="${k}">${l} (${A.filter(pass[k]).length})</button>`).join('');
const L=A.filter(pass[f]).filter(t=>!q||(t.title+t.subject).toLowerCase().includes(q)).sort((a,b)=>(a.done&&!a._r?0:1)-(b.done&&!b._r?0:1)||(b.doneAt||b.due).localeCompare(a.doneAt||a.due));
$('#rl').innerHTML=L.map(t=>`<li class="task ${t.done?'':isOverdue(t)?'late':''}"><div class="tx"><b>${esc(t.title)}</b><small>${esc(t._n)}, ${esc(t.subject)}, due ${fmt(t.due)}${t.done?', completed '+fmt(t.doneAt):''}</small>${t.desc?`<small>${esc(t.desc)}</small>`:''}${t._r?`<small class="rv">${stars(t._r.rating)} ${esc(t._r.feedback)}</small>`:''}</div><span class="pri ${t.priority}">${t.priority}</span>${chip(taskStat(t))}${t.done?`<button class="btn sm ${t._r?'ghost':''}" data-e="${esc(t._e)}" data-id="${t.id}">${t._r?'Edit review':'Review'}</button>`:''}</li>`).join('')||'<li class="empty">No tasks match.</li>'}
function open(e,id){const t=allTasks([e]).find(x=>x.id==id),r=t._r||{};
dlg.className='wide';dlg.innerHTML=`<h3>${esc(t.title)}</h3><p class="empty">${esc(t._n)}, ${esc(t.subject)}. Completed ${fmt(t.doneAt)} (${taskStat(t)[0].toLowerCase()}).${t.desc?'<br>'+esc(t.desc):''}</p>
<form id="rvf"><label for="rr">Rating</label><select id="rr" name="rating">${[5,4,3,2,1].map(n=>`<option value="${n}" ${(r.rating||4)==n?'selected':''}>${n} - ${['','Needs a lot of work','Below expectations','Good','Very good','Excellent'][n]}</option>`).join('')}</select>
<label for="rfb">Feedback</label><textarea id="rfb" name="feedback" rows="3" placeholder="What was done well and what was missing?">${esc(r.feedback||'')}</textarea>
<label for="rsg">Suggested improvements (optional)</label><textarea id="rsg" name="suggest" rows="3" placeholder="What should the student do next time?">${esc(r.suggest||'')}</textarea>
<p class="empty">The feedback is sent to the student in their chat.</p><button class="btn">Save and send review</button><button type="button" class="btn ghost" id="rcx">Cancel</button></form>`;
dlg.showModal();$('#rcx').onclick=()=>dlg.close();
$('#rvf').onsubmit=ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target)),fb=d.feedback.trim();if(fb.length<3)return toast('Write some feedback first.','err');
RV.set(e,id,{rating:+d.rating,feedback:fb,suggest:d.suggest.trim(),at:new Date().toISOString()});
say2(e,`Review of "${t.title}" (${d.rating}/5)\n${fb}${d.suggest.trim()?'\n\nSuggested improvements:\n'+d.suggest.trim():''}`,'feedback',{rv:id});
dlg.close();toast('Review saved and sent to the student.');draw()}}
PG.addEventListener('click',e=>{const b=e.target.closest('[data-f]'),r=e.target.closest('[data-e]');if(b){f=b.dataset.f;draw()}if(r)open(r.dataset.e,r.dataset.id)});
$('#rs').onchange=e=>{sel=e.target.value;draw()};$('#rq').oninput=e=>{q=e.target.value.trim().toLowerCase();draw()};draw()}

/* ===== 5. Mentor Communication ===== */
function chatPage(){window.NO_CHAT_ALERT=true;mshell('mentor-chat');const st=myStudents();
if(!st.length){PG.innerHTML='<h1>Mentor Communication</h1>'+noStudents();return}
const lastOf=e=>Chat.get(e).slice(-1)[0];
const order=()=>st.slice().sort((a,b)=>{const x=lastOf(a.email),y=lastOf(b.email),pa=(Chat.unread(a.email,'mentor')?2:0)+(x&&x.from==='student'?1:0),pb=(Chat.unread(b.email,'mentor')?2:0)+(y&&y.from==='student'?1:0);return pb-pa||((y&&y.at)||'').localeCompare((x&&x.at)||'')});
let sel=getS(qs('s'))?qs('s'):order()[0].email,kind='msg',sig='';
PG.innerHTML=`<h1>Mentor Communication</h1><div class="cwrap"><aside class="card" id="cl"></aside><section class="card chat" id="cv"><div class="tools" style="justify-content:space-between;margin:0"><h2 style="margin:0" id="ch"></h2><span class="mstat" id="cs"></span></div><div class="log" id="log" aria-live="polite"></div>
<div class="tools" style="margin:8px 0 0"><button class="f on" data-k="msg">Message</button><button class="f" data-k="guidance">Send guidance</button><button class="f" data-k="material">Share study material</button></div>
<form id="cf"><div class="mat" id="mat" hidden><input id="mt" placeholder="Material title, e.g. Calculus formula sheet" aria-label="Material title"><input id="mu" type="url" placeholder="Link, e.g. https://example.com/notes.pdf" aria-label="Material link"></div><div class="send"><input id="mi" placeholder="Write a reply..." aria-label="Message" autocomplete="off"><button class="btn" aria-label="Send"><i class="fa-solid fa-paper-plane"></i></button></div></form></section></div>`;
function draw(force){Chat.markRead(sel,'mentor');const a=Chat.get(sel),s=getS(sel),sg=sel+a.length+st.map(x=>Chat.unread(x.email,'mentor')).join();if(sg===sig&&!force)return;sig=sg;
$('#cl').innerHTML=`<h2>Students</h2>`+order().map(x=>{const l=lastOf(x.email),u=Chat.unread(x.email,'mentor');return `<button class="ci ${x.email==sel?'on':''}" data-s="${esc(x.email)}">${avatar(x)}<span class="ct"><b>${esc(x.name)}</b><small>${l?esc((l.from==='mentor'?'You: ':'')+(l.text||l.title||'').slice(0,34)):'No messages yet'}</small></span>${u?`<span class="nb">${u}</span>`:l&&l.from==='student'?'<span class="chip late">Reply</span>':''}</button>`}).join('');
$('#ch').textContent=s.name;const aw=(()=>{let n=0;for(let i=a.length-1;i>=0&&a[i].from==='student';i--)n++;return n})();
$('#cs').innerHTML=aw?`${aw} message${aw>1?'s':''} awaiting your reply`:`<a href="mentor-progress.html?s=${encodeURIComponent(sel)}" style="color:var(--p);font-weight:600">View progress</a>`;
$('#log').innerHTML=a.length?a.map(x=>bub(x,'mentor')).join(''):'<p class="empty">No messages yet. Say hello, send guidance or share study material.</p>';$('#log').scrollTop=$('#log').scrollHeight;badge()}
PG.addEventListener('click',e=>{const s=e.target.closest('[data-s]'),k=e.target.closest('[data-k]');
if(s){sel=s.dataset.s;history.replaceState(null,'','?s='+encodeURIComponent(sel));draw(true)}
if(k){kind=k.dataset.k;$$('[data-k]').forEach(x=>x.classList.toggle('on',x==k));$('#mat').hidden=kind!=='material';$('#mi').placeholder={msg:'Write a reply...',guidance:'Write guidance for the student...',material:'Add a note (optional)'}[kind]}});
$('#cf').addEventListener('submit',e=>{e.preventDefault();const t=$('#mi').value.trim();
if(kind==='material'){const title=$('#mt').value.trim(),url=$('#mu').value.trim();if(!title)return toast('Enter a title for the material.','err');if(!/^https?:\/\/\S+$/i.test(url))return toast('Enter a link starting with http:// or https://','err');Chat.add(sel,{from:'mentor',kind:'material',title,url,text:t});$('#mt').value=$('#mu').value=''}
else{if(!t)return;Chat.add(sel,{from:'mentor',kind,text:t})}
$('#mi').value='';draw(true)});
addEventListener('storage',e=>{if(/^spai_chat/.test(e.key||''))draw()});setInterval(draw,3000);draw(true)}

/* ===== 6. Goals & Study Planning ===== */
const gprog=(e,g)=>{const T=tasksOf(e).filter(t=>t.done&&t.doneAt&&dOnly(t.doneAt)>=g.start);return g.type==='tasks'?{v:T.length,t:g.target,u:'tasks'}:g.type==='hours'?{v:sumH(T),t:g.target,u:'study hours'}:{v:g.manual||0,t:100,u:'%'}};
const gdone=(e,g)=>{const p=gprog(e,g);return p.v>=p.t};
function goals(){mshell('mentor-goals');const st=myStudents();
if(!st.length){PG.innerHTML='<h1>Goals &amp; Study Planning</h1>'+noStudents();return}
let sel=getS(qs('s'))?qs('s'):st[0].email;
PG.innerHTML=`<h1>Goals &amp; Study Planning</h1><section class="card" style="margin:16px 0"><div class="tools"><h2 style="margin:0">Student</h2>${studentSelect('gs',sel,false)}<label style="display:flex;gap:8px;align-items:center;font-weight:500;margin:0"><input type="checkbox" id="nt" checked style="width:auto"> Tell the student in chat when I add something</label></div></section>
<div class="grid g2"><section class="card"><h2>Student goals</h2><form id="gf"><div class="form-grid"><div class="full"><label for="g1">Goal</label><input id="g1" name="title" placeholder="e.g. Finish all Physics tasks"></div><div><label for="g2">Measured by</label><select id="g2" name="type"><option value="tasks">Tasks completed</option><option value="hours">Study hours</option><option value="custom">Mentor judgement (%)</option></select></div><div><label for="g3">Target</label><input id="g3" name="target" type="number" min="1" value="5"></div><div><label for="g4">Due date</label><input id="g4" name="due" type="date"></div></div><button class="btn" style="margin-top:12px">Set goal</button></form><div id="gl" style="margin-top:14px"></div></section>
<section class="card"><h2>Learning targets</h2><form id="tf"><div class="form-grid"><div class="full"><label for="l1">Learning target</label><input id="l1" name="title" placeholder="e.g. Solve integration by parts without notes"></div><div><label for="l2">Subject</label><input id="l2" name="subject"></div><div><label for="l3">Due date</label><input id="l3" name="due" type="date"></div></div><button class="btn" style="margin-top:12px">Create target</button></form><div id="tl" style="margin-top:14px"></div></section>
<section class="card"><h2>Recommended study schedule</h2><form id="sf"><div class="form-grid"><div><label for="s1">Subject</label><input id="s1" name="subject"></div><div><label for="s2">Day</label><select id="s2" name="day">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}">${D7[d]}</option>`).join('')}</select></div><div><label for="s3">Start time</label><input id="s3" name="start" type="time" value="17:00"></div><div><label for="s4">Minutes</label><input id="s4" name="mins" type="number" min="15" step="5" value="60"></div><div class="full"><label for="s5">Note (optional)</label><input id="s5" name="note" placeholder="e.g. Start with past papers"></div></div><button class="btn" style="margin-top:12px">Recommend session</button></form><div id="sl" style="margin-top:14px"></div></section>
<section class="card"><h2>Goal completion tracker</h2><div id="tr"></div></section></div>`;
const tell=t=>{if($('#nt').checked)say2(sel,t,'guidance')},save=v=>MG.set(sel,v);
function draw(){const d=MG.get(sel),today=todayStr();
$('#gl').innerHTML=d.goals.map(g=>{const p=gprog(sel,g),pc=Math.min(100,Math.round(p.v/p.t*100)),dn=p.v>=p.t,od=!dn&&g.due&&g.due<today;
return `<div class="gi"><div class="dl" style="border:0;padding:0"><div><b>${esc(g.title)}</b><small>${Math.round(p.v*10)/10} of ${p.t} ${p.u}${g.due?', due '+fmtD(g.due):''}</small></div>${chip(dn?['Completed','ok']:od?['Overdue','late']:['In progress',''])}<button class="btn sm danger" data-dg="${g.id}" aria-label="Delete goal">Delete</button></div>${bar(pc)}${g.type==='custom'?`<input type="range" min="0" max="100" step="5" value="${g.manual||0}" data-mg="${g.id}" aria-label="Progress percent">`:''}</div>`}).join('')||'<p class="empty">No goals set yet.</p>';
const SN={todo:'Not started',prog:'In progress',done:'Achieved'};
$('#tl').innerHTML=d.targets.map(x=>`<div class="dl"><div><b>${esc(x.title)}</b><small>${esc(x.subject||'General')}${x.due?', due '+fmtD(x.due):''}</small></div><select data-ts="${x.id}" aria-label="Target status" style="max-width:130px">${Object.entries(SN).map(([k,l])=>`<option value="${k}" ${x.status==k?'selected':''}>${l}</option>`).join('')}</select><button class="btn sm danger" data-dt="${x.id}">Delete</button></div>`).join('')||'<p class="empty">No learning targets yet.</p>';
$('#sl').innerHTML=d.sched.slice().sort((a,b)=>[1,2,3,4,5,6,0].indexOf(+a.day)-[1,2,3,4,5,6,0].indexOf(+b.day)||a.start.localeCompare(b.start)).map(x=>`<div class="dl"><div><b>${esc(x.subject)}</b><small>${D7[x.day]}, ${t12(x.start)}, ${x.mins} min${x.note?'. '+esc(x.note):''}</small></div><button class="btn sm danger" data-ds="${x.id}">Delete</button></div>`).join('')||'<p class="empty">No sessions recommended yet.</p>';
$('#tr').innerHTML=`<div class="tw"><table class="tbl"><tr><th>Student</th><th>Goals done</th><th>Targets achieved</th><th>Completion</th></tr>${st.map(s=>{const m=MG.get(s.email),gd=m.goals.filter(g=>gdone(s.email,g)).length,td=m.targets.filter(x=>x.status=='done').length,tot=m.goals.length+m.targets.length,pc=tot?Math.round((gd+td)/tot*100):0;return `<tr><td><a href="?s=${encodeURIComponent(s.email)}" style="color:var(--p);font-weight:600">${esc(s.name)}</a></td><td>${gd}/${m.goals.length}</td><td>${td}/${m.targets.length}</td><td style="min-width:110px">${tot?pc+'%'+bar(pc):'<span class="empty">None set</span>'}</td></tr>`}).join('')}</table></div>`}
$('#gf').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),n=+f.target;if(!f.title.trim()||!(n>0))return toast('Enter a goal and a target above zero.','err');
const d=MG.get(sel);d.goals.push({id:uid(),title:f.title.trim(),type:f.type,target:f.type==='custom'?100:n,due:f.due,start:todayStr(),manual:0});save(d);
tell(`New goal from your mentor: ${f.title.trim()}\nTarget: ${f.type==='custom'?'as judged by your mentor':n+(f.type==='hours'?' study hours':' tasks completed')}${f.due?'\nDue: '+fmtD(f.due):''}`);e.target.reset();e.target.target.value=5;toast('Goal set.');draw()};
$('#tf').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.title.trim())return toast('Enter a learning target.','err');
const d=MG.get(sel);d.targets.push({id:uid(),title:f.title.trim(),subject:f.subject.trim(),due:f.due,status:'todo'});save(d);
tell(`New learning target: ${f.title.trim()}${f.subject.trim()?' ('+f.subject.trim()+')':''}${f.due?'\nDue: '+fmtD(f.due):''}`);e.target.reset();toast('Learning target created.');draw()};
$('#sf').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.subject.trim()||!f.start||!(+f.mins>0))return toast('Enter a subject, time and duration.','err');
const d=MG.get(sel);d.sched.push({id:uid(),subject:f.subject.trim(),day:+f.day,start:f.start,mins:+f.mins,note:f.note.trim()});save(d);
tell(`Recommended study session: ${f.subject.trim()} on ${D7[f.day]} at ${t12(f.start)} for ${f.mins} minutes${f.note.trim()?'\n'+f.note.trim():''}`);e.target.reset();toast('Study session recommended.');draw()};
PG.addEventListener('click',e=>{const g=e.target.closest('[data-dg]'),t=e.target.closest('[data-dt]'),s=e.target.closest('[data-ds]');const d=MG.get(sel);
if(g){d.goals=d.goals.filter(x=>x.id!=g.dataset.dg)}else if(t){d.targets=d.targets.filter(x=>x.id!=t.dataset.dt)}else if(s){d.sched=d.sched.filter(x=>x.id!=s.dataset.ds)}else return;save(d);draw()});
PG.addEventListener('change',e=>{const d=MG.get(sel);
if(e.target.id=='gs'){sel=e.target.value;history.replaceState(null,'','?s='+encodeURIComponent(sel));return draw()}
if(e.target.dataset.mg){const g=d.goals.find(x=>x.id==e.target.dataset.mg);g.manual=+e.target.value;save(d);if(g.manual>=100)tell(`Goal completed: ${g.title}. Well done!`);draw()}
if(e.target.dataset.ts){const x=d.targets.find(x=>x.id==e.target.dataset.ts);x.status=e.target.value;save(d);if(x.status=='done')tell(`Learning target achieved: ${x.title}. Well done!`);draw()}});
draw()}

/* ===== 7. Reports & Feedback ===== */
function reports(){mshell('mentor-reports');const st=myStudents();
if(!st.length){PG.innerHTML='<h1>Reports &amp; Feedback</h1>'+noStudents();return}
let sel=getS(qs('s'))?qs('s'):st[0].email,days=7;
PG.innerHTML=`<h1>Reports &amp; Feedback</h1><section class="card noprint" style="margin:16px 0"><div class="tools"><h2 style="margin:0">Generate report</h2><select id="rs" aria-label="Student">${st.map(s=>`<option value="${esc(s.email)}" ${s.email==sel?'selected':''}>${esc(s.name)}</option>`).join('')}<option value="*">All students (summary)</option></select><button class="f on" data-p="7">Weekly</button><button class="f" data-p="30">Monthly</button></div></section><div id="rep"></div>`;
const win=(E,n,off)=>{const ds=lastDays(n*(off?2:1)).slice(0,n),c=E.flatMap(e=>ds.flatMap(d=>doneOn(tasksOf(e),d)));return{n:c.length,h:sumH(c),ot:c.length?Math.round(c.filter(t=>t.doneAt<=t.due).length/c.length*100):0}};
const dl=(a,b,u='')=>{const x=Math.round((a-b)*10)/10;return x>0?`<span class="up">▲ ${x}${u}</span>`:x<0?`<span class="dn2">▼ ${Math.abs(x)}${u}</span>`:'<span>No change</span>'};
const PN=()=>days==7?'Weekly':'Monthly',rng=()=>{const l=lastDays(days);return fmtD(l[0])+' to '+fmtD(l[days-1])};
function draw(){const R=$('#rep');
if(sel==='*'){const rows=st.map(s=>{const m=metrics(s.email),c=win([s.email],days);return{s,m,c,p:win([s.email],days,1)}});
R.innerHTML=`<section class="card"><div class="tools" style="justify-content:space-between"><h2 style="margin:0">${PN()} summary, all students (${rng()})</h2><span class="noprint"><button class="btn sm ghost" id="pr">Print</button> <button class="btn sm" id="csv">Download CSV</button></span></div><div class="tw"><table class="tbl"><tr><th>Student</th><th>Tasks done</th><th>vs previous</th><th>Study hours</th><th>On-time</th><th>Score</th><th>Status</th></tr>${rows.map(x=>`<tr><td>${esc(x.s.name)}</td><td>${x.c.n}</td><td>${dl(x.c.n,x.p.n)}</td><td>${x.c.h}</td><td>${x.c.ot}%</td><td>${x.m.score}%</td><td>${stChip(x.m)}</td></tr>`).join('')}</table></div></section>`;
R.dataset.csv=['Student,Email,Period,Tasks done,Previous period,Study hours,On-time %,Score %,Status',...rows.map(x=>[x.s.name,x.s.email,PN(),x.c.n,x.p.n,x.c.h,x.c.ot,x.m.score,status(x.m)[0]].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','))].join('\n');return}
const s=getS(sel),m=metrics(sel),c=win([sel],days),p=win([sel],days,1),hist=RP.get().filter(r=>r.e===sel).sort((a,b)=>a.at.localeCompare(b.at));
const lines=[];if(c.n>p.n)lines.push(`Completed more tasks than the previous ${days==7?'week':'month'} (${c.n} vs ${p.n}).`);else if(c.n<p.n)lines.push(`Completed fewer tasks than the previous ${days==7?'week':'month'} (${c.n} vs ${p.n}).`);else lines.push(`Task output is the same as the previous ${days==7?'week':'month'} (${c.n}).`);
lines.push(`Logged ${c.h} study hours, ${c.n?c.ot+'% of completed work was on time':'no completed work to rate for timeliness'}.`);
if(m.od.length)lines.push(`${m.od.length} task${m.od.length>1?'s are':' is'} overdue right now.`);if(m.toReview)lines.push(`${m.toReview} completed task${m.toReview>1?'s are':' is'} still waiting for your review.`);if(m.reasons.length)lines.push('Needs support: '+m.reasons.join(', ')+'.');
const sumTxt=`${PN()} report (${rng()}): ${c.n} tasks completed, ${c.h} study hours, ${c.ot}% on time, overall score ${m.score}%.`;
R.innerHTML=`<section class="card" style="margin-bottom:20px"><div class="tools" style="justify-content:space-between"><div><h2 style="margin:0">${PN()} performance report: ${esc(s.name)}</h2><small class="empty">${rng()}. Generated ${new Date().toLocaleDateString()}</small></div><span class="noprint"><button class="btn sm ghost" id="pr">Print</button> <button class="btn sm" id="csv">Download CSV</button></span></div>
<div class="stats" style="margin-top:12px">${cards([['Tasks completed',c.n,'fa-circle-check'],['Study hours',c.h,'fa-clock'],['On-time rate',c.ot+'%','fa-stopwatch'],['Overall completion',m.rate+'%','fa-percent'],['Performance score',m.score+'%','fa-chart-line'],['Overdue now',m.od.length,'fa-triangle-exclamation']])}</div>
<p>Compared with the previous ${days==7?'week':'month'}: tasks ${dl(c.n,p.n)}, study hours ${dl(c.h,p.h,' h')}.</p><ul class="sumlist">${lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul><canvas id="rc" height="110" style="margin-top:12px"></canvas></section>
<div class="grid g2"><section class="card noprint"><h2>Performance feedback</h2><label for="fb">Your feedback for ${esc(s.name.split(' ')[0])}</label><textarea id="fb" rows="5" placeholder="Highlight strengths, areas to improve and next steps."></textarea><div class="tools" style="margin-top:12px"><button class="btn" id="sv">Save report</button><button class="btn ghost" id="sd">Save and send to student</button></div></section>
<section class="card"><h2>Student improvement</h2><canvas id="ri" height="140"></canvas><div class="tw" style="margin-top:12px"><table class="tbl"><tr><th>Saved</th><th>Period</th><th>Score</th><th>Change</th></tr>${hist.slice().reverse().map((r,i,a)=>{const pr=a[i+1];return `<tr><td>${new Date(r.at).toLocaleDateString()}</td><td>${r.period}</td><td>${r.score}%</td><td>${pr?dl(r.score,pr.score,' pts'):'First report'}</td></tr>`}).join('')||'<tr><td class="empty" colspan="4">No saved reports yet. Save one to start tracking improvement.</td></tr>'}</table></div></section></div>`;
const dd=days==7?dayStats([sel],lastDays(7)):dayStats([sel],lastDays(30));gchart('rc',dd.map(x=>days==7?dayLabel(x.d):fmtD(x.d)),dd.map(x=>x.n),dd.map(x=>x.h));
const w=weekStats([sel],8);chart('ri',{type:'line',data:{labels:w.map(x=>x.label),datasets:[{label:'Tasks completed per week',data:w.map(x=>x.n),borderColor:'#6C63FF',backgroundColor:'#6C63FF33',fill:true,tension:.3},{label:'Study hours per week',data:w.map(x=>x.h),borderColor:'#4285F4',tension:.3}]},options:{scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});
const savep=send=>{const fb=$('#fb').value.trim();if(send&&!fb)return toast('Write some feedback to send.','err');
RP.set([...RP.get(),{id:uid(),e:sel,period:PN(),at:new Date().toISOString(),score:m.score,rate:m.rate,n:c.n,h:c.h,feedback:fb}]);
if(send)say2(sel,`${sumTxt}\n\n${fb}`,'feedback');toast(send?'Report saved and sent to the student.':'Report saved.');draw()};
$('#sv').onclick=()=>savep(false);$('#sd').onclick=()=>savep(true);
R.dataset.csv=`Student,Email,Period,Tasks done,Previous period,Study hours,On-time %,Overall completion %,Score %\n"${s.name}","${s.email}",${PN()},${c.n},${p.n},${c.h},${c.ot},${m.rate},${m.score}`}
PG.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){days=+b.dataset.p;$$('[data-p]').forEach(x=>x.classList.toggle('on',x==b));draw()}
if(e.target.id=='pr')window.print();
if(e.target.id=='csv'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('#rep').dataset.csv],{type:'text/csv'}));a.download='student-report.csv';a.click();URL.revokeObjectURL(a.href)}});
$('#rs').onchange=e=>{sel=e.target.value;draw()};draw()}

({dashboard,students,progress,reviews,chat:chatPage,goals,reports})[document.body.dataset.p]();
