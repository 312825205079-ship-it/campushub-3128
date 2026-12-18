const u=shell('dashboard');
const QUOTES=['Small steps every day add up to big results.','Focus on progress, not perfection.','Start with the hardest task while your mind is fresh.'];
function render(){const T=Tasks.all(),s=stats(),td=T.filter(isToday),pend=td.filter(t=>!t.done);
$('#welcome').textContent=`Welcome back, ${u.name.split(' ')[0]}!`;
$('#date').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'});
$('#quote').textContent=QUOTES[new Date().getDate()%QUOTES.length];
const top=rank(T.filter(t=>!t.done))[0];
$('#mentor').innerHTML=`<i class="fa-solid fa-robot" style="color:var(--p)"></i> Hello ${esc(u.name.split(' ')[0])}! You have <b>${pend.length}</b> task${pend.length==1?'':'s'} pending today. ${top?`Let's complete "${esc(top.title)}" first!`:'Everything is done. Great work!'}`;
$('#today').innerHTML=td.length?td.map(t=>taskRow(t)).join(''):'<li class="empty">No tasks due today. Add one from Task Management.</li>';
const up=T.filter(t=>!t.done&&!isToday(t)).sort((a,b)=>new Date(a.due)-new Date(b.due)).slice(0,6);
$('#upcoming').innerHTML=up.length?up.map(t=>{const d=daysLeft(t);return`<li class="dl"><div><b>${esc(t.title)}</b><small>${esc(t.subject)}, ${fmt(t.due)}</small></div><span class="chip ${d<0?'late':''}">${d<0?'Overdue':d+' day'+(d==1?'':'s')+' left'}</span></li>`}).join(''):'<li class="empty">No upcoming deadlines.</li>';
const p=td.length?Math.round(td.filter(t=>t.done).length/td.length*100):0;
$('#ring').innerHTML=ring(p);$('#ringTxt').textContent=`${td.length-pend.length} completed, ${pend.length} pending today`;
$('#stats').innerHTML=cards([['Total tasks',s.total,'fa-layer-group'],['Completed',s.done,'fa-circle-check'],['Pending',s.pending,'fa-hourglass-half'],['Study hours',s.hours,'fa-clock']]);
const days=lastDays(7);
chart('wk',{type:'bar',data:{labels:days.map(dayLabel),datasets:[{label:'Tasks completed',data:byDay(days).map(x=>x.n),backgroundColor:'#6C63FF',borderRadius:8}]},options:{scales:{y:{beginAtZero:true,ticks:{precision:0}}}}})}
render();
