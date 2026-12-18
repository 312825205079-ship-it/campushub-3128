const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const store = {
 get(k, fallback){try{return JSON.parse(localStorage.getItem('campushub_'+k)) ?? fallback}catch{return fallback}},
 set(k,v){localStorage.setItem('campushub_'+k,JSON.stringify(v))}
};
let tasks=store.get('tasks',[]), rules=store.get('rules',[
 {name:'Short Video Feeds',category:'Social Feed',blocked:true},
 {name:'Online Games',category:'Entertainment',blocked:true},
 {name:'Group Chats',category:'Messaging',blocked:false}
]);
let tips=store.get('tips',[]), alerts=store.get('alerts',[
 {title:'Welcome to CampusHub',body:'Your six-module productivity workspace is ready.',time:'Just now',read:false},
 {title:'20-20-20 eye reminder',body:'Remember to rest your eyes during screen time.',time:'Today',read:false},
 {title:'Focus goal',body:'Complete one important task to build momentum.',time:'Today',read:false}
]);
let tipIndex=0, filter='all', lockInterval=null, secondsLeft=900, audioCtx=null, oscillator=null, gainNode=null;
const builtInTips=[
 ['20-20-20 Eye Rule','Every 20 minutes, look at something 20 feet away for 20 seconds.'],
 ['Pomodoro Method','Study for 25 minutes, then take a 5-minute break.'],
 ['Active Recall','Close your notes and try to explain the topic from memory.'],
 ['Plan Tomorrow','Write down your top three priorities before ending your day.']
];
function save(){
 store.set('tasks',tasks);store.set('rules',rules);store.set('tips',tips);store.set('alerts',alerts);
 // When signed in, persist T1–T6 account workspace to Firebase for the same user on every device.
 if(window.CampusHubCloud?.uid()) window.CampusHubCloud.save({tasks,rules,tips,alerts}).catch(err=>console.error('Cloud save failed',err));
}
window.addEventListener('campushub-cloud-load',e=>{
 const d=e.detail||{};
 if(Array.isArray(d.tasks))tasks=d.tasks;
 if(Array.isArray(d.rules))rules=d.rules;
 if(Array.isArray(d.tips))tips=d.tips;
 if(Array.isArray(d.alerts))alerts=d.alerts;
 store.set('tasks',tasks);store.set('rules',rules);store.set('tips',tips);store.set('alerts',alerts);
 renderTasks();renderRules();renderTips();renderAlerts();
});
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderTasks(){
 const visible=tasks.filter(t=>filter==='all'||(filter==='active'&&!t.done)||(filter==='done'&&t.done));
 $('#taskList').innerHTML=visible.length?visible.map(t=>`<div class="task-row ${t.done?'done':''}"><input type="checkbox" data-check="${t.id}" ${t.done?'checked':''}><div class="task-text"><b>${escapeHTML(t.text)}</b><small>Added to your task list</small></div><span class="priority ${t.priority}">${t.priority}</span><button class="mini-btn" data-delete="${t.id}">✕</button></div>`).join(''):'<div class="empty">No tasks here yet. Add your first task above.</div>';
 $('#taskCount').textContent=`${tasks.filter(t=>!t.done).length} pending`;
 $('#statDone').textContent=tasks.filter(t=>t.done).length;
 $('#statXP').textContent=120+tasks.filter(t=>t.done).length*10;
}
$('#taskForm').addEventListener('submit',e=>{e.preventDefault();tasks.unshift({id:Date.now(),text:$('#taskInput').value.trim(),priority:$('#taskPriority').value,done:false});$('#taskInput').value='';save();renderTasks()});
$('#taskList').addEventListener('change',e=>{if(e.target.dataset.check){let t=tasks.find(x=>x.id==e.target.dataset.check);t.done=e.target.checked;save();renderTasks()}});
$('#taskList').addEventListener('click',e=>{if(e.target.dataset.delete){tasks=tasks.filter(t=>t.id!=e.target.dataset.delete);save();renderTasks()}});
$$('.filter').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));renderTasks()});
const pages=[...document.querySelectorAll('.page')].map(p=>p.id.slice(5));
let pageIndex=0;
function showPage(name){
 const index=pages.indexOf(name);if(index<0)return;
 pageIndex=index;
 $$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+name));
 document.body.classList.toggle('workspace-first',index===0);
 $('#pageSelect').value=name;
 $('#pagePosition').textContent='Page '+(index+1)+' of '+pages.length;
 $('#prevPage').disabled=index===0;$('#nextPage').disabled=index===pages.length-1;
 window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
$('#prevPage').onclick=()=>showPage(pages[pageIndex-1]);
$('#nextPage').onclick=()=>showPage(pages[pageIndex+1]);
$('#pageSelect').onchange=e=>showPage(e.target.value);
showPage(pages[0]);
function addAlert(title,body){alerts.unshift({title,body,time:new Date().toLocaleString(),read:false});save();renderAlerts()}
function renderRules(){$('#ruleList').innerHTML=rules.map((r,i)=>`<div class="rule-row"><div class="rule-info"><b>${escapeHTML(r.name)}</b><small>${escapeHTML(r.category)} · ${r.blocked?'Blocked':'Allowed'}</small></div><button class="outline" data-toggle="${i}">Toggle</button><button class="danger" data-remove="${i}">Remove</button></div>`).join('')}
$('#ruleForm').onsubmit=e=>{e.preventDefault();rules.push({name:$('#ruleName').value.trim(),category:$('#ruleCategory').value,blocked:true});$('#ruleName').value='';save();renderRules()};
$('#ruleList').onclick=e=>{if(e.target.dataset.toggle!==undefined){rules[+e.target.dataset.toggle].blocked=!rules[+e.target.dataset.toggle].blocked;save();renderRules()}if(e.target.dataset.remove!==undefined){rules.splice(+e.target.dataset.remove,1);save();renderRules()}};
function renderTips(){let all=[...builtInTips,...tips.map(t=>['Your saved tip',t])];tipIndex=(tipIndex+all.length)%all.length;$('#tipTitle').textContent=all[tipIndex][0];$('#tipText').textContent=all[tipIndex][1];$('#tipIndex').textContent=`${tipIndex+1} / ${all.length}`}
$('#nextTip').onclick=()=>{tipIndex++;renderTips()};
$('#tipForm').onsubmit=e=>{e.preventDefault();tips.push($('#customTip').value.trim());$('#customTip').value='';save();renderTips();addAlert('Study tip saved','Your custom study tip was added.')};
function renderAlerts(){let unread=alerts.filter(a=>!a.read).length;$('#unreadCount').textContent=`${unread} new`;$('#alertList').innerHTML=alerts.map((a,i)=>`<div class="alert-row ${a.read?'read':''}"><span class="alert-dot"></span><div class="alert-content"><b>${escapeHTML(a.title)}</b><p>${escapeHTML(a.body)}</p><small>${escapeHTML(a.time)}</small></div></div>`).join('')||'<p>No notifications yet.</p>'}
$('#markRead').onclick=()=>{alerts.forEach(a=>a.read=true);save();renderAlerts()};
$('#reminderForm').onsubmit=e=>{e.preventDefault();let dt=new Date($('#reminderTime').value);addAlert('Reminder: '+$('#reminderText').value,`Scheduled for ${dt.toLocaleString()}`);$('#reminderText').value='';$('#reminderTime').value='';showPage('alerts')};
const peers=[['AM','Ananya','860 XP'],['RK','Rahul','720 XP'],['SK','Sneha','650 XP'],['YOU','You','120 XP'],['JD','Jeeva','90 XP']];
$('#leaderboard').innerHTML=peers.map((p,i)=>`<div class="leader-row"><span class="rank">#${i+1}</span><span class="avatar">${p[0]}</span><span class="leader-name">${p[1]}<small>${i===3?'Your progress':'Study partner'}</small></span><span class="xp">${p[2]}</span></div>`).join('');
$$('.join').forEach(b=>b.onclick=()=>{b.textContent=b.textContent==='Joined'?'Join group':'Joined';b.classList.toggle('primary')});
function answerFor(q){let s=q.toLowerCase();if(s.includes('plan'))return 'Try this simple plan: (1) List your topics, (2) study the hardest topic first, (3) use 25-minute focus sessions, (4) take short breaks, and (5) review what you learned.';if(s.includes('quiz'))return 'Quick quiz: Which HTML element creates a hyperlink? A) <link>  B) <a>  C) <href>. The correct answer is B) <a>.';if(s.includes('explain'))return 'Sure! Tell me the exact topic and I will break it into a definition, key points, a simple example and a short recap.';if(s.includes('html'))return 'HTML (HyperText Markup Language) structures a web page. Common elements include headings, paragraphs, links, images, lists and forms.';if(s.includes('css'))return 'CSS (Cascading Style Sheets) controls how a page looks: colours, spacing, layout, typography and responsive design.';if(s.includes('javascript')||s.includes(' js'))return 'JavaScript adds behaviour to web pages. It can respond to clicks, validate forms, update page content and work with browser storage.';return 'Good question! Start by splitting it into smaller parts. Write down what you already know, identify the confusing point, and practise with one example. For a more specific answer, include your subject and topic.'}
function sendChat(q){let box=$('#chatBox');box.insertAdjacentHTML('beforeend',`<div class="message user"><b>You</b><p>${escapeHTML(q)}</p></div>`);box.insertAdjacentHTML('beforeend',`<div class="message bot"><b>CampusHub</b><p>${escapeHTML(answerFor(q))}</p></div>`);box.scrollTop=box.scrollHeight}
$('#chatForm').onsubmit=e=>{e.preventDefault();let q=$('#chatInput').value.trim();if(q){sendChat(q);$('#chatInput').value=''}};
$$('.prompt').forEach(b=>b.onclick=()=>sendChat(b.textContent));
function updateTimer(){let m=String(Math.floor(secondsLeft/60)).padStart(2,'0'),s=String(secondsLeft%60).padStart(2,'0'),v=m+':'+s;$('#lockTimer').textContent=v;$('#overlayTimer').textContent=v}
function startLock(){clearInterval(lockInterval);secondsLeft=Number($('#lockDuration').value)*60;updateTimer();$('#lockStatus').textContent='Active';$('#unlockArea').classList.remove('hidden');$('#focusOverlay').classList.remove('hidden');lockInterval=setInterval(()=>{secondsLeft--;updateTimer();if(secondsLeft<=0){clearInterval(lockInterval);$('#overlayMessage').textContent='Timer completed. Enter your PIN to finish.';addAlert('Focus break completed','Your screen-time break has ended.')}},1000)}
function unlock(){let pin=$('#unlockPin').value;if($('#overlayPin').value!==pin&&$('#pinEntry').value!==pin){$('#overlayMessage').textContent='Incorrect PIN. Please try again.';return}clearInterval(lockInterval);$('#focusOverlay').classList.add('hidden');$('#unlockArea').classList.add('hidden');$('#lockStatus').textContent='Unlocked';$('#overlayPin').value='';$('#pinEntry').value='';}
$('#startLock').onclick=startLock;$('#unlockBtn').onclick=unlock;$('#overlayUnlock').onclick=unlock;$('#lockDuration').onchange=()=>{secondsLeft=Number($('#lockDuration').value)*60;updateTimer()};
$('#themeQuick').onclick=()=>setTheme(document.body.classList.contains('dark')?'light':'dark');
function setTheme(t){document.body.classList.toggle('dark',t==='dark');$$('.theme-choice').forEach(b=>b.classList.toggle('selected',b.dataset.theme===t));store.set('theme',t)}
$$('.theme-choice').forEach(b=>b.onclick=()=>setTheme(b.dataset.theme));
$$('.swatches button').forEach(b=>b.onclick=()=>{document.documentElement.style.setProperty('--primary',b.dataset.color);store.set('accent',b.dataset.color)});
$('#compactMode').onchange=e=>{document.body.classList.toggle('compact',e.target.checked);store.set('compact',e.target.checked)};
$('#soundEffects').onchange=e=>store.set('soundEffects',e.target.checked);
function stopAudio(){if(oscillator){try{oscillator.stop()}catch{}oscillator=null}if(audioCtx){audioCtx.close();audioCtx=null}$('#musicStatus').textContent='Stopped';$('#musicToggle').textContent='▶ Play relaxing sound'}
function playAudio(){try{audioCtx=new(window.AudioContext||window.webkitAudioContext)();oscillator=audioCtx.createOscillator();gainNode=audioCtx.createGain();let type=$('#soundscape').value;oscillator.type=type==='lofi'?'triangle':type==='focus'?'sine':'sawtooth';oscillator.frequency.value=type==='lofi'?110:type==='focus'?220:85;gainNode.gain.value=Number($('#volume').value)/100*.035;oscillator.connect(gainNode);gainNode.connect(audioCtx.destination);oscillator.start();$('#musicStatus').textContent='Playing';$('#musicToggle').textContent='Ⅱ Stop sound'}catch{$('#musicStatus').textContent='Unavailable';}}
$('#musicToggle').onclick=()=>oscillator?stopAudio():playAudio();
$('#soundscape').onchange=()=>{if(oscillator){stopAudio();playAudio()}};
$('#volume').oninput=e=>{$('#volumeLabel').textContent=e.target.value+'%';if(gainNode)gainNode.gain.value=Number(e.target.value)/100*.035};
$('#exportData').onclick=()=>{let data={tasks,rules,tips,alerts,exportedAt:new Date().toISOString()};let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='campushub-data.json';a.click();URL.revokeObjectURL(a.href)};
$('#resetData').onclick=()=>{if(confirm('Reset all saved CampusHub demo data?')){localStorage.clear();location.reload()}};
$('#themeQuick').title='Toggle light/dark theme';
setTheme(store.get('theme','light'));let accent=store.get('accent');if(accent)document.documentElement.style.setProperty('--primary',accent);$('#compactMode').checked=store.get('compact',false);document.body.classList.toggle('compact',$('#compactMode').checked);
renderTasks();renderRules();renderTips();renderAlerts();updateTimer();
