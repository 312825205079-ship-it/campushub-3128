/* Mentor AI assistant: analyses student performance from the same data the mentor pages use.
   To connect a real AI: set AI_ENDPOINT to YOUR backend route (it holds the API key). Never put API keys in frontend code. */
const AI_ENDPOINT='/api/ai';
mshell('mentor-ai');
const PG=$('#page'),st=myStudents(),first0=me.name.split(' ')[0];
if(!st.length){PG.innerHTML='<h1>AI Assistant</h1>'+noStudents()}else{
let sel='';const drafts={};
PG.innerHTML=`<h1>AI Assistant</h1><p class="sub" style="color:var(--mut);margin-bottom:16px">Ask for an analysis of a student's performance, who needs support, or what feedback to give. Answers use your students' real task data.</p>
<div class="grid g2"><section class="card chat ai"><div class="tools" style="justify-content:space-between;margin:0"><h2 style="margin:0">Chat</h2><span class="tools" style="margin:0">${studentSelect('ais','',true)}<button class="btn sm ghost" id="clear">Clear chat</button></span></div>
<div class="log" id="log" aria-live="polite"></div>
<div class="chips"><button class="f">Analyse performance</button><button class="f">Who needs support?</button><button class="f">Strengths and weaknesses</button><button class="f">Draft feedback for the student</button><button class="f">Suggest goals and a study plan</button><button class="f">Compare my students</button><button class="f">Show the weekly trend</button><button class="f">Which reviews are pending?</button></div>
<form class="send" id="chatForm"><input id="msg" placeholder="Ask, e.g. &quot;How is ${esc(st[0].name.split(' ')[0])} doing?&quot;" aria-label="Message" autocomplete="off"><button class="btn" aria-label="Send"><i class="fa-solid fa-paper-plane"></i></button></form></section>
<section class="card"><h2>Priority insights</h2><div id="ins"></div></section></div>`;
const log=$('#log'),nm=e=>(Users.by(e)||{}).name||e,fn=e=>nm(e).split(' ')[0];
const R=()=>rowsOf(st.map(s=>s.email)),avg=r=>r.length?Math.round(r.reduce((a,x)=>a+x.m.score,0)/r.length):0;
const lis=a=>a.map(x=>`• ${x}`).join('<br>'),ol=a=>a.map((x,i)=>`${i+1}. ${x}`).join('<br>');
const riskOf=m=>m.score<50||m.reasons.length>=2?['High','late']:m.behind||m.score<70?['Medium','idle']:['Low','ok'];
const tag=([l,c])=>`<span class="chip ${c}">${l}</span>`;
function subjects(emails){const by={};emails.forEach(e=>tasksOf(e).forEach(t=>{const b=by[t.subject]||(by[t.subject]={n:0,done:0,od:0,late:0});b.n++;if(t.done){b.done++;if(t.doneAt&&t.doneAt>t.due)b.late++}else if(isOverdue(t))b.od++}));
return Object.entries(by).map(([k,v])=>({k,...v,rate:Math.round(v.done/v.n*100)})).sort((a,b)=>a.rate-b.rate||b.od-a.od)}
const subLine=s=>`${esc(s.k)}: ${s.rate}% complete${s.od?`, ${s.od} overdue`:''}${s.late?`, ${s.late} finished late`:''}`;
function trendOf(e){const w=weekStats(e?[e]:st.map(s=>s.email),4),a=w[3].n,b=w[2].n;return{w,a,b,word:a>b?'improving':a<b?'slowing down':'steady'}}
function actions(e,m,sub){const A=[],weak=sub[0],od=rank(m.od);
if(od.length)A.push(`Agree a recovery plan for the ${od.length} overdue task${od.length>1?'s':''}, starting with "${esc(od[0].title)}".`);
if(m.pend.length&&(m.idle===null||m.idle>=5))A.push(`Check in today: ${m.idle===null?'no work has been completed yet':'nothing completed for '+m.idle+' days'}.`);
if(weak&&weak.rate<50&&weak.n>=2)A.push(`Add extra study sessions for ${esc(weak.k)} (only ${weak.rate}% complete).`);
if(m.done.length>=3&&m.ot<60)A.push(`Work on time management: only ${m.ot}% of finished work was on time. Try earlier personal deadlines.`);
if(m.toReview)A.push(`Review the ${m.toReview} completed task${m.toReview>1?'s':''} waiting for feedback. Quick feedback keeps motivation high.`);
if(m.rate>=80&&m.ot>=80)A.push(`Results are strong. Set a stretch goal, for example ${Math.max(4,m.wkDone.length+2)} tasks next week.`);
if(!A.length)A.push('Keep the current routine and check in once a week.');return A}
function draftFor(e){const m=metrics(e),sub=subjects([e]),best=sub[sub.length-1],weak=sub[0],od=rank(m.od),t=trendOf(e),f=fn(e);
let x=`Hi ${f}, I looked at your progress. `;
x+=m.score>=70?`You are doing well (${m.score}% overall)`:`You have completed ${m.rate}% of your tasks so far`;
x+=best&&best.rate>=60?`, and ${best.k} is going especially well. `:'. ';
if(od.length)x+=`The main thing to tackle now is "${od[0].title}"${od.length>1?` and ${od.length-1} other overdue task${od.length>2?'s':''}`:''}. `;
else if(weak&&weak.rate<70&&weak.n>=2)x+=`Let's put a bit more time into ${weak.k}. `;
x+=t.word=='improving'?'Your pace this week is better than last week, keep it up! ':t.word=='slowing down'?'Your pace dipped this week, so aim for one task each day. ':'';
return x+'Message me if anything is unclear.'}
const sendBtn=(e,text)=>{const id=uid();drafts[id]={e,text};return `<div style="margin-top:8px"><b>Suggested message to ${esc(fn(e))}:</b><br><i>${esc(text)}</i><br><button class="btn sm" data-d="${id}" style="margin-top:6px"><i class="fa-solid fa-paper-plane"></i> Send as guidance</button> <a class="btn sm ghost" href="mentor-chat.html?s=${encodeURIComponent(e)}">Open chat</a></div>`};
function analyse(e){const m=metrics(e),sub=subjects([e]),t=trendOf(e),r=riskOf(m),cl=avg(R()),d=m.score-cl,od=rank(m.od).slice(0,3),best=sub[sub.length-1],weak=sub[0];
return `<b>${esc(nm(e))}</b> ${tag(r)} <small>(${r[0]} risk)</small><br>
Performance score <b>${m.score}%</b> (class average ${cl}%, ${d>=0?'+':''}${d}). Completion ${m.rate}% (${m.done.length} of ${m.T.length}), on-time rate ${m.ot}%.<br><br>
${lis([`This week: ${t.a} task${t.a==1?'':'s'}, ${m.wkHours} study hours. Last week: ${t.b}. Trend is <b>${t.word}</b>.`,
od.length?`Overdue (${m.od.length}): ${od.map(x=>esc(x.title)).join('; ')}.`:'No overdue tasks.',
`Activity: ${m.idle===null?'nothing completed yet':m.idle==0?'completed work today':'last completed work '+m.idle+' day'+(m.idle==1?'':'s')+' ago'}, ${m.streak}-day streak.`,
sub.length?`Strongest subject: ${subLine(best)}.${weak&&weak!==best?` Needs attention: ${subLine(weak)}.`:''}`:'No subject data yet.',
m.toReview?`${m.toReview} completed task${m.toReview>1?'s':''} waiting for your review.`:'No reviews waiting.'])}<br><br><b>Recommended actions</b><br>${ol(actions(e,m,sub))}${sendBtn(e,draftFor(e))}`}
function classView(){const r=R(),b=r.filter(x=>x.m.behind),top=r.slice().sort((a,c)=>c.m.score-a.m.score).slice(0,3),sub=subjects(st.map(s=>s.email)),t=trendOf(''),rv=r.reduce((a,x)=>a+x.m.toReview,0),un=st.filter(s=>{const a=Chat.get(s.email),l=a[a.length-1];return l&&l.from==='student'}).length;
return `<b>Class overview</b><br>${r.length} students, average performance <b>${avg(r)}%</b>, ${r.filter(x=>x.m.active).length} active this week. Weekly output is <b>${t.word}</b> (${t.a} tasks vs ${t.b} last week).<br><br>
${lis([b.length?`Needs support (${b.length}): ${b.map(x=>esc(x.s.name)+' ('+esc(x.m.reasons.join(', '))+')').join('; ')}.`:'Nobody is falling behind.',`Top performers: ${top.map(x=>esc(x.s.name)+' '+x.m.score+'%').join(', ')}.`,sub.length?`Weakest subject across the class: ${subLine(sub[0])}.`:'',`${rv} completed task${rv==1?'':'s'} waiting for review.`,un?`${un} student message${un==1?'':'s'} awaiting your reply.`:'No messages waiting.'].filter(Boolean))}<br><br><b>Recommended actions</b><br>${ol([b.length?`Reach out to ${esc(b[0].s.name)} first, then the others who need support.`:'Keep monitoring weekly.',rv?'Clear the review queue so students get timely feedback.':'Review queue is clear.',sub.length&&sub[0].rate<60?`Share extra material for ${esc(sub[0].k)}.`:'Share a short motivational note with the class.'])}`}
function supportView(){const b=R().filter(x=>x.m.behind).sort((a,c)=>a.m.score-c.m.score);if(!b.length)return 'Good news: nobody is falling behind right now. Everyone has completed work recently and has few overdue tasks.';
return `<b>${b.length} student${b.length>1?'s need':' needs'} support</b><br>${ol(b.map(x=>`<b>${esc(x.s.name)}</b> (${x.m.score}%): ${esc(x.m.reasons.join(', '))}. <a href="mentor-chat.html?s=${encodeURIComponent(x.s.email)}" style="color:var(--p);font-weight:600">Message</a>`))}<br><br>Ask me to "analyse ${esc(b[0].s.name.split(' ')[0])}" for a full breakdown and a draft message.`}
function rankView(){const r=R().sort((a,c)=>c.m.score-a.m.score);return `<b>Student ranking by performance score</b><br>${ol(r.map(x=>`${esc(x.s.name)}: <b>${x.m.score}%</b> (completion ${x.m.rate}%, on-time ${x.m.ot}%) ${tag(status(x.m))}`))}<br><br>Class average: ${avg(r)}%.`}
function subjectView(e){const sub=subjects(e?[e]:st.map(s=>s.email));if(!sub.length)return 'There is no subject data yet.';const who=e?nm(e):'the class';
return `<b>Subject analysis for ${esc(who)}</b><br>${ol(sub.map(subLine).map(esc0=>esc0))}<br><br>Strongest: <b>${esc(sub[sub.length-1].k)}</b>. Needs the most attention: <b>${esc(sub[0].k)}</b>.`}
function trendView(e){const t=trendOf(e);return `<b>Weekly trend for ${e?esc(nm(e)):'all students'}</b><br>${lis(t.w.map(x=>`Week of ${x.label}: ${x.n} tasks, ${x.h} study hours`))}<br><br>Output is <b>${t.word}</b> compared with last week (${t.a} vs ${t.b} tasks).`}
function planView(e){const m=metrics(e),sub=subjects([e]),avgW=Math.max(1,Math.round(weekStats([e],4).reduce((a,x)=>a+x.n,0)/4)),tgt=Math.max(3,Math.round(avgW*1.2)),weak=sub.filter(s=>s.rate<70).slice(0,2);
return `<b>Suggested goals and study plan for ${esc(nm(e))}</b><br>${lis([`Weekly goal: complete ${tgt} tasks (recent average is ${avgW} per week).`,`Study hours goal: ${Math.max(6,Math.round(m.wkHours*1.2))} hours this week.`,m.od.length?`Clear the ${m.od.length} overdue task${m.od.length>1?'s':''} in the next 3 days.`:'Keep overdue tasks at zero.'])}<br><br><b>Recommended sessions</b><br>${weak.length?lis(weak.map((s,i)=>`${esc(s.k)}: 2 sessions of 45 minutes (${['Mon and Thu','Tue and Fri'][i]}), ${s.rate}% complete so far.`)):'• Keep one short revision session per subject each week.'}<br><br>Set these on <a href="mentor-goals.html?s=${encodeURIComponent(e)}" style="color:var(--p);font-weight:600">Goals &amp; Study Planning</a>.`}
function reviewView(){const r=R().filter(x=>x.m.toReview).sort((a,c)=>c.m.toReview-a.m.toReview),n=r.reduce((a,x)=>a+x.m.toReview,0);
return n?`<b>${n} completed task${n==1?'':'s'} waiting for review</b><br>${lis(r.map(x=>`${esc(x.s.name)}: ${x.m.toReview} <a href="mentor-reviews.html?s=${encodeURIComponent(x.s.email)}&f=pending" style="color:var(--p);font-weight:600">Review</a>`))}`:'No reviews are waiting. You are all caught up!'}
function rules(m){const q=m.toLowerCase();
const hit=st.find(s=>q.includes(s.name.toLowerCase())||q.split(/\W+/).includes(s.name.split(' ')[0].toLowerCase()));if(hit){sel=hit.email;$('#ais').value=sel}
const need=()=>sel?null:'Choose a student in the list above the chat (or mention their name) and ask again.';
if(/^(hi|hello|hey)\b/.test(q))return `Hi ${esc(first0)}! Ask me to analyse a student, find who needs support, compare students or draft feedback.`;
if(/support|behind|struggl|\brisk|at risk|who needs/.test(q)&&!hit)return supportView();
if(/compare|rank|leaderboard|best|top\b|class/.test(q)&&!hit)return rankView();
if(/review|pending/.test(q)&&!hit)return reviewView();
if(/subject|strength|weak/.test(q))return subjectView(sel);
if(/trend|weekly|improv|progress over|week by week/.test(q))return trendView(sel);
if(/feedback|draft|message|write|tell/.test(q))return need()||sendBtn(sel,draftFor(sel));
if(/goal|plan|schedule|target|recommend/.test(q))return need()||planView(sel);
if(sel&&/analy|perform|how is|how are|doing|summary|report|overview|support|risk/.test(q)||hit)return analyse(sel);
if(/analy|perform|overview|summary|doing/.test(q))return sel?analyse(sel):classView();
return sel?analyse(sel):'I can analyse a student or the whole class, find who needs support, compare students, show weekly trends, suggest goals and draft feedback. Try one of the suggested questions.'}
const fmtAI=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');const HIST=[];
async function askAI(m){if(AI_ENDPOINT){try{const j=await API(AI_ENDPOINT,{message:m,history:HIST.slice(-8),student:sel||null,students:R().map(x=>({email:x.s.email,name:x.s.name,score:x.m.score,rate:x.m.rate,onTime:x.m.ot,overdue:x.m.od.length,reasons:x.m.reasons}))});if(j.reply){HIST.push({role:'user',text:m},{role:'assistant',text:j.reply});return fmtAI(j.reply)}}catch(x){toast(x.status===429?'Please wait a moment before asking again.':'AI service unavailable. Using built-in analysis.','err')}}return rules(m)}
function bubble(t,who){const d=document.createElement('div');d.className='msg-b '+who;d.innerHTML=who=='ai'?t:esc(t);log.append(d);log.scrollTop=log.scrollHeight;return d}
async function send(m){m=m.trim();if(!m)return;bubble(m,'me');$('#msg').value='';const ty=bubble('<span class="dots" aria-label="Typing"><i></i><i></i><i></i></span>','ai');
const [r]=await Promise.all([askAI(m),new Promise(r=>setTimeout(r,600))]);ty.innerHTML=r;log.scrollTop=log.scrollHeight}
const greet=()=>bubble(`Hi ${esc(first0)}! I'm your analysis assistant. Pick a student above and ask me to analyse their performance, or ask about the whole class.`,'ai');
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();send($('#msg').value)});
$('#clear').onclick=()=>{log.innerHTML='';greet()};
$$('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));
$('#ais').onchange=e=>{sel=e.target.value;if(sel)send('Analyse '+nm(sel))};
log.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;const d=drafts[b.dataset.d];if(!d)return;say2(d.e,d.text,'guidance');b.disabled=true;b.textContent='Sent';toast('Guidance sent to '+fn(d.e)+'.')});
const r0=R(),beh=r0.filter(x=>x.m.behind),rv=r0.reduce((a,x)=>a+x.m.toReview,0),un=st.filter(s=>{const a=Chat.get(s.email),l=a[a.length-1];return l&&l.from==='student'});
$('#ins').innerHTML=`<div class="stats">${cards([['Class performance',avg(r0)+'%','fa-chart-line'],['Need support',beh.length,'fa-triangle-exclamation'],['Reviews waiting',rv,'fa-clipboard-check']])}</div>`+
(beh.map(x=>`<div class="dl"><div><b>${esc(x.s.name)}</b><small>${esc(x.m.reasons.join(', '))}</small></div><button class="btn sm" data-an="${esc(x.s.email)}">Analyse</button></div>`).join('')||'<p class="empty">Nobody is falling behind.</p>')+
(un.length?`<div class="dl"><div><b>${un.length} message${un.length==1?'':'s'} awaiting reply</b><small>${esc(un.slice(0,3).map(s=>s.name).join(', '))}</small></div><a class="btn sm ghost" href="mentor-chat.html">Open chat</a></div>`:'')+
(rv?`<div class="dl"><div><b>${rv} review${rv==1?'':'s'} waiting</b></div><a class="btn sm ghost" href="mentor-reviews.html?f=pending">Review</a></div>`:'');
$('#ins').addEventListener('click',e=>{const b=e.target.closest('[data-an]');if(b){sel=b.dataset.an;$('#ais').value=sel;send('Analyse '+nm(sel))}});
greet()}
