shell('planner');
const D=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];let view='day';
const SS={get:()=>S.get(key('plan'),[]),set:v=>S.set(key('plan'),v)},EX={get:()=>S.get(key('exams'),[]),set:v=>S.set(key('exams'),v)};
const t12=s=>{const H=+s.slice(0,2);return `${H%12||12}:${s.slice(3,5)} ${H>=12?'PM':'AM'}`};
const to24=(h,m,p)=>{let H=+h%12;if(p==='PM')H+=12;return `${pad(H)}:${m}`};
const iso=d=>`${dstr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const opt=a=>a.map(x=>`<option>${x}</option>`).join('');
$$('.tp').forEach(e=>e.innerHTML=`<select name="${e.dataset.n}h" aria-label="Hour">${opt([...Array(12)].map((_,i)=>i+1))}</select><select name="${e.dataset.n}m" aria-label="Minute">${opt([...Array(60)].map((_,i)=>pad(i)))}</select><select name="${e.dataset.n}p" aria-label="AM or PM">${opt(['AM','PM'])}</select>`);
$('#pd').value=todayStr();
function items(ds){const wd=new Date(ds+'T00:00').getDay();
const a=SS.get().filter(s=>s.day==wd).map(s=>({t:s.start,h:`${t12(s.start)}, ${s.mins} min`,n:s.subject,k:'Study session'}));
Tasks.all().filter(t=>!t.done&&t.due.slice(0,10)==ds).forEach(t=>a.push({t:t.due.slice(11,16),h:`Due ${t12(t.due.slice(11,16))}`,n:t.title,k:'Assignment'}));
EX.get().filter(x=>x.date==ds).forEach(x=>a.push({t:x.time,h:`Exam at ${t12(x.time)}`,n:x.subject,k:'Exam'}));
return a.sort((x,y)=>x.t.localeCompare(y.t))}
const row=i=>`<div class="dl"><div><b>${esc(i.n)}</b><small>${i.h}</small></div><span class="chip ${i.k=='Exam'?'late':''}">${i.k}</span></div>`;
function plan(){let h;
if(view=='day'){const l=items($('#pd').value||todayStr());h=l.length?l.map(row).join(''):'<p class="empty">Nothing planned for this day. Add a study session below.</p>'}
else{const m=new Date();m.setDate(m.getDate()-(m.getDay()+6)%7);
h='<div class="wk">'+[...Array(7)].map((_,i)=>{const x=new Date(m);x.setDate(m.getDate()+i);const l=items(dstr(x));return `<div class="day"><b>${D[x.getDay()]} ${x.getDate()}</b>${l.map(row).join('')||'<p class="empty">Free</p>'}</div>`}).join('')+'</div>'}
$('#plan').innerHTML=h}
function render(){plan();
const order=[1,2,3,4,5,6,0];
$('#tt').innerHTML=SS.get().sort((a,b)=>order.indexOf(+a.day)-order.indexOf(+b.day)||a.start.localeCompare(b.start)).map(s=>`<div class="dl"><div><b>${esc(s.subject)}</b><small>${D[s.day]}, ${t12(s.start)}, ${s.mins} min</small></div><button class="btn sm danger" data-ds="${s.id}">Delete</button></div>`).join('')||'<p class="empty">No sessions yet.</p>';
$('#exl').innerHTML=EX.get().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(x=>{const d=Math.round((new Date(x.date)-new Date(todayStr()))/864e5);
return `<div class="dl"><div><b>${esc(x.subject)}</b><small>${fmt(x.date+'T'+x.time)}, reminder ${x.lead} day${x.lead>1?'s':''} before${x.notified?' (sent)':''}</small></div><span class="chip ${d<0?'late':''}">${d<0?'Past':d+' day'+(d==1?'':'s')}</span><button class="btn sm danger" data-dx="${x.id}">Delete</button></div>`}).join('')||'<p class="empty">No exams added.</p>';
$('#asg').innerHTML=rank(Tasks.all().filter(t=>!t.done)).map(t=>`<div class="dl"><div><b>${esc(t.title)}</b><small>Due ${fmt(t.due)}. ${t.remind?'Reminder '+fmt(t.remind)+(t.notified?' (sent)':''):'No reminder'}</small></div><select data-r="${t.id}" aria-label="Set reminder" style="max-width:150px"><option value="">Set reminder</option><option value="1h">1 hour before</option><option value="1d">1 day before</option><option value="2d">2 days before</option></select></div>`).join('')||'<p class="empty">No pending assignments.</p>';
const P=Prefs.get(),st='Notification' in window?Notification.permission:'not supported';
$('#ns').innerHTML=`<p>Browser notifications: <b>${st}</b></p><div class="tools"><button class="btn sm" id="en">Enable notifications</button><button class="btn sm ghost" id="test">Send test reminder</button></div><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="pa" style="width:auto" ${P.assign?'checked':''}> Assignment reminders</label><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="pe" style="width:auto" ${P.exam?'checked':''}> Exam reminders</label><p class="empty">Reminders fire while the app or site is open. Change the sound in Profile &amp; Settings.</p>`}
$$('.f[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;$$('.f[data-v]').forEach(x=>x.classList.toggle('on',x==b));$('#pd').hidden=view=='week';plan()});
$('#pd').onchange=plan;
$('#ttf').addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(!d.sub.trim()||!(+d.mins>0))return toast('Enter a subject and duration.','err');
SS.set([...SS.get(),{id:uid(),subject:d.sub.trim(),day:+d.day,start:to24(d.sh,d.sm,d.sp),mins:+d.mins}]);e.target.reset();toast('Session added.');render()});
$('#exf').addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(!d.sub.trim()||!d.date)return toast('Enter the exam subject and date.','err');
EX.set([...EX.get(),{id:uid(),subject:d.sub.trim(),date:d.date,time:to24(d.eh,d.em,d.ep),lead:+d.lead,notified:false}]);e.target.reset();toast('Exam reminder added.');
if('Notification' in window&&Notification.permission==='default')Notify.ask();render()});
document.addEventListener('click',e=>{const a=e.target.closest('[data-ds]'),b=e.target.closest('[data-dx]');
if(a){SS.set(SS.get().filter(s=>s.id!=a.dataset.ds));render()}if(b){EX.set(EX.get().filter(x=>x.id!=b.dataset.dx));render()}
if(e.target.id=='en')Notify.ask().then(render);if(e.target.id=='test')Notify.fire('This is a test reminder.','test')});
document.addEventListener('change',e=>{const r=e.target.dataset.r;
if(r&&e.target.value){const t=Tasks.all().find(t=>t.id==r),ms={'1h':36e5,'1d':864e5,'2d':1728e5}[e.target.value],at=new Date(new Date(t.due)-ms);
if(at<=new Date()){toast('That time has already passed. Choose a shorter lead time.','err');return render()}
Tasks.update(r,{remind:iso(at),notified:false});toast('Reminder set.');if('Notification' in window&&Notification.permission==='default')Notify.ask();render()}
if(e.target.id=='pa'||e.target.id=='pe'){const P=Prefs.get();P[e.target.id=='pa'?'assign':'exam']=e.target.checked;Prefs.set(P)}});
render();
