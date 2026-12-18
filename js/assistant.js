const u=shell('assistant');const first=u.name.split(' ')[0];
// To connect a real AI: set AI_ENDPOINT to YOUR backend route (it holds the API key). Never put API keys in frontend code.
const AI_ENDPOINT='/api/ai';
const log=$('#log');
const TIPS={'Time management':['Plan tomorrow tonight and pick 3 must-do tasks.','Use 45-minute study blocks with short breaks.'],'Concentration':['Put your phone in another room.','Study in the same quiet spot each day.'],
'Study techniques':['Test yourself with flashcards instead of rereading.','Explain a topic aloud in your own words.'],'Exam preparation':['Work backwards from the exam date and schedule revision.','Practise past papers under timed conditions.'],
'Avoid procrastination':['Start with just 5 minutes, momentum follows.','Do the hardest task first while you are fresh.'],'Consistency':['Study at the same time daily.','Track a streak and never skip two days in a row.']};
const pending=()=>rank(Tasks.all().filter(t=>!t.done));
const when=t=>isOverdue(t)?'overdue':daysLeft(t)==0?'due today':`due in ${daysLeft(t)} day${daysLeft(t)==1?'':'s'}`;
const tipsText=k=>Object.entries(TIPS).filter(([n])=>!k||k.test(n.toLowerCase())).map(([n,a])=>`<b>${n}</b><br>${a.join('<br>')}`).join('<br><br>');
/* ---- answers about the student's own tasks ---- */
const stT=t=>t.done?'completed':when(t);
const line=(t,i)=>`${i==null?'•':(i+1)+'.'} <b>${esc(t.title)}</b> (${esc(t.subject)}, ${t.priority} priority, ${stT(t)})`;
const list=(a,n=6)=>a.slice(0,n).map((t,i)=>line(t,i)).join('<br>')+(a.length>n?`<br>...and ${a.length-n} more.`:'');
const words=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2);
function findTask(q,T){const qw=new Set(words(q));let best=null,bn=0;
T.forEach(t=>{const tw=words(t.title),n=tw.filter(w=>qw.has(w)).length,ok=q.includes(t.title.toLowerCase())||n>=2||(tw.length&&tw.length<=2&&n==tw.length);if(ok&&n>=bn){best=t;bn=n}});return best}
function findSubject(q,T){const qw=[...new Set(words(q))];return [...new Set(T.map(t=>t.subject))].find(s=>{const l=s.toLowerCase();return q.includes(l)||qw.some(w=>w.length>=4&&l.startsWith(w))})}
function detail(t){const h=t.hours?`<br>Estimated time: ${t.hours} hour${t.hours==1?'':'s'}`:'';
const adv=t.done?'Nice work, this one is finished.':isOverdue(t)?'This is overdue. Start it now, even a 25-minute block gets you moving.':daysLeft(t)<=1?'Do this next. Block 45 minutes today and finish the hardest part first.':'Schedule a 45-minute block for it before the deadline so it does not pile up.';
return `<b>${esc(t.title)}</b><br>Subject: ${esc(t.subject)}<br>Priority: ${t.priority}<br>Due: ${fmt(t.due)} (${stT(t)})${h}${t.remind&&!t.done?`<br>Reminder: ${fmt(t.remind)}`:''}<br>Status: ${t.done?'completed'+(t.doneAt?' '+fmt(t.doneAt):''):'pending'}<br><br>${adv}`}
function rules(m){const q=m.toLowerCase(),T=Tasks.all(),p=pending();
if(/^(hi|hello|hey)\b/.test(q))return `Hi ${esc(first)}! Ask me about your tasks, what is overdue or due soon, which one to start first, your progress, or for a timetable.`;
const ht=findTask(q,T);if(ht&&!/timetable|schedule/.test(q))return detail(ht);
if(/overdue|\blate\b|missed|behind/.test(q)){const o=T.filter(isOverdue);return o.length?`You have <b>${o.length}</b> overdue task${o.length==1?'':'s'}:<br>${list(rank(o))}<br><br>Start with the first one.`:'You have no overdue tasks. Great job staying on top of things!'}
if(/tomorrow/.test(q)){const d=p.filter(t=>daysLeft(t)==1);return d.length?`Due tomorrow:<br>${list(d)}`:'Nothing is due tomorrow.'}
if(/(due|deadline)s?\b.*\btoday|today.*\b(due|deadline)/.test(q)){const d=p.filter(isToday);return d.length?`Due today:<br>${list(d)}`:'Nothing is due today.'}
if(/week|upcoming|deadline|coming up|next few days|soon/.test(q)){const d=p.filter(t=>!isOverdue(t)&&daysLeft(t)<=7);return d.length?`Due in the next 7 days:<br>${list(d,8)}`:'Nothing is due in the next 7 days.'}
const sj=findSubject(q,T);if(sj){const a=T.filter(t=>t.subject==sj),pe=rank(a.filter(t=>!t.done)),dn=a.filter(t=>t.done);
return `<b>${esc(sj)}</b>: ${pe.length} pending, ${dn.length} completed.${pe.length?`<br>${list(pe)}`:'<br>Everything in this subject is done.'}`}
if(/high priority|urgent|most important/.test(q)){const h=p.filter(t=>t.priority=='high');return h.length?`High priority tasks:<br>${list(h)}`:'You have no pending high priority tasks.'}
if(/completed|finished|done\b|progress|how am i|how many|statistic|summary|status|overview/.test(q)){const s=stats(),n=p[0];
return `You have <b>${s.total}</b> tasks: <b>${s.done}</b> completed (${s.pct}%), <b>${s.pending}</b> pending and <b>${s.overdue}</b> overdue. Study hours logged so far: ${s.hours}.${n?`<br><br>Next up: <b>${esc(n.title)}</b> (${when(n)}).`:'<br><br>Everything is done. Great work!'}`}
if(/hours|workload|how long|how much time/.test(q)){const h=p.reduce((a,t)=>a+(+t.hours||0),0);return p.length?`Your pending work adds up to about <b>${Math.round(h*10)/10} hours</b> across ${p.length} task${p.length==1?'':'s'}. At 2 hours a day that is roughly ${Math.ceil(h/2)} day${Math.ceil(h/2)==1?'':'s'}.`:'You have no pending work, so no study hours are needed right now.'}
if(/exam|\btests?\b|quiz/.test(q)){const ex=S.get(key('exams'),[]).filter(x=>new Date(x.date)>=new Date(todayStr())).sort((a,b)=>a.date.localeCompare(b.date)),et=p.filter(t=>/exam|test|quiz|midterm/i.test(t.title));
const parts=[];if(ex.length)parts.push('Upcoming exams:<br>'+ex.slice(0,4).map(x=>`• <b>${esc(x.subject)}</b> on ${fmt(x.date+'T'+x.time)}`).join('<br>'));if(et.length)parts.push('Exam tasks:<br>'+list(et,4));
return (parts.length?parts.join('<br><br>')+'<br><br>':'')+tipsText(/exam/)}
if(/timetable|schedule/.test(q))return 'Use the <b>Study Timetable</b> builder on this page: add your hours, subjects and break length, and I will plan your session.';
if(/first|which task|priorit/.test(q)){if(!p.length)return 'You have no pending tasks. Enjoy the break!';return `Start with <b>${esc(p[0].title)}</b> (${p[0].priority} priority, ${when(p[0])}).`+(p[1]?` Then do <b>${esc(p[1].title)}</b>.`:'')}
if(/study today|what should|today/.test(q)){const t=p.filter(t=>isToday(t)||isOverdue(t)).slice(0,3),l=t.length?t:p.slice(0,3);return l.length?'Here is your focus list:<br>'+l.map((x,i)=>`${i+1}. ${esc(x.title)} (${when(x)})`).join('<br>'):'Nothing pending. Review a past topic or get ahead on next week.'}
if(/mentor|feedback|review/.test(q)){const rv=S.get('spai_rev_'+u.email,{}),last=Object.entries(rv).sort((a,b)=>(b[1].at||'').localeCompare(a[1].at||''))[0],t=last&&T.find(x=>x.id==last[0]);
return last&&t?`Your latest mentor review is on <b>${esc(t.title)}</b> (${last[1].rating}/5): ${esc(last[1].feedback)}<br><br>See everything on the <a href="feedback.html" style="color:var(--p);font-weight:600">Mentor Feedback</a> page.`:'No mentor reviews yet. Open the <a href="feedback.html" style="color:var(--p);font-weight:600">Mentor Feedback</a> page to chat with your mentor.'}
if(/procrastinat|motivat/.test(q))return tipsText(/procrast/);
if(/focus|concentrat/.test(q))return tipsText(/concentr/);
if(/productiv|improve|tip/.test(q))return tipsText(/time|techniq|consist/);
return 'I can answer questions about your tasks: what is overdue or due this week, a subject or a specific task, your progress, priorities and study hours. I can also help with a timetable, exam prep and productivity tips.'}
const fmtAI=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');const HIST=[];
async function askAI(m){if(AI_ENDPOINT){try{const j=await API(AI_ENDPOINT,{message:m,history:HIST.slice(-8)});if(j.reply){HIST.push({role:'user',text:m},{role:'assistant',text:j.reply});return fmtAI(j.reply)}}catch(x){toast(x.status===429?'Please wait a moment before asking again.':'AI service unavailable. Using built-in replies.','err')}}return rules(m)}
function bubble(t,who){const d=document.createElement('div');d.className='msg-b '+who;d.innerHTML=who=='ai'?t:esc(t);log.append(d);log.scrollTop=log.scrollHeight;return d}
async function send(m){m=m.trim();if(!m)return;bubble(m,'me');$('#msg').value='';const ty=bubble('<span class="dots" aria-label="Typing"><i></i><i></i><i></i></span>','ai');
const [r]=await Promise.all([askAI(m),new Promise(r=>setTimeout(r,700))]);ty.innerHTML=r;log.scrollTop=log.scrollHeight}
function greet(){bubble(`Hi ${esc(first)}! I'm your study mentor. What would you like help with?`,'ai')}
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();send($('#msg').value)});
$('#clear').onclick=()=>{log.innerHTML='';greet()};
$$('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));
$('#ttForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target,h=+f.hours.value,brk=+f.brk.value;
const subs=f.subjects.value.split(',').map(s=>s.trim()).filter(Boolean).map(s=>{const[n,d]=s.split(':');return{n:n.trim(),w:1/(d&&!isNaN(new Date(d))?Math.max(1,Math.ceil((new Date(d)-new Date())/864e5)):14)}});
if(!subs.length||h<=0)return toast('Enter study hours and at least one subject.','err');
const len=45,n=Math.max(1,Math.floor(h*60/(len+brk))),tw=subs.reduce((a,x)=>a+x.w,0),c=subs.map(()=>0),rows=[];let t=16*60;
for(let k=0;k<n;k++){let bi=0,bs=-9;subs.forEach((s,i)=>{const sc=s.w/tw*(k+1)-c[i];if(sc>bs){bs=sc;bi=i}});c[bi]++;
const hm=m=>`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`;rows.push(`<tr><td>${hm(t)} to ${hm(t+len)}</td><td>${esc(subs[bi].n)}</td><td>${brk} min break</td></tr>`);t+=len+brk}
$('#ttOut').innerHTML=`<table class="tt"><tr><th>Time</th><th>Subject</th><th>After</th></tr>${rows.join('')}</table><p class="empty">Subjects with closer exam dates get more sessions. Starts at 16:00.</p>`});
$('#recs').innerHTML=pending().slice(0,4).map(t=>`<li class="dl"><div><b>${esc(t.title)}</b><small>${esc(t.subject)}, ${when(t)}</small></div><span class="pri ${t.priority}">${t.priority}</span></li>`).join('')||'<li class="empty">No pending tasks. Nice work!</li>';
$('#tips').innerHTML=Object.entries(TIPS).map(([n,a])=>`<div><b>${n}</b><br>${a.join(' ')}</div>`).join('');
greet();
