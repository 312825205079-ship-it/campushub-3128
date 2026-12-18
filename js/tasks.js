shell('tasks');let filter='all',q='',editing=null;const f=$('#taskForm');
function render(){const s=stats();
$('#stats').innerHTML=cards([['Total Tasks',s.total,'fa-layer-group'],['Completed',s.done,'fa-circle-check'],['Pending',s.pending,'fa-hourglass-half'],['Overdue',s.overdue,'fa-triangle-exclamation']]);
const F={all:()=>true,today:isToday,upcoming:t=>!t.done&&new Date(t.due)>new Date(),completed:t=>t.done,overdue:isOverdue};
const l=rank(Tasks.all()).filter(F[filter]).filter(t=>(t.title+' '+t.subject).toLowerCase().includes(q)).sort((a,b)=>a.done-b.done);
$('#list').innerHTML=l.length?l.map(t=>taskRow(t,true)).join(''):'<li class="empty">No tasks match. Add one above or change the filter.</li>'}
function setTime(p,iso){const H=iso?+iso.slice(11,13):null;f[p+'h'].value=iso?String(H%12||12):'';f[p+'m'].value=iso?iso.slice(14,16):'00';f[p+'p'].value=iso&&H>=12?'PM':'AM'}
function resetForm(){f.reset();editing=null;$('#saveBtn').textContent='Add Task';$('#cancel').hidden=true}
f.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));
if(!d.title.trim()||!d.dueD)return toast('Add a task title and a due date.','err');
const to24=(h,m,p)=>{if(!h)return null;let H=+h%12;if(p==='PM')H+=12;return `${pad(H)}:${m||'00'}`};
const due=`${d.dueD}T${to24(d.dh,d.dm,d.dp)||'23:59'}`;let remind='';
if(d.remD){const r=to24(d.rh,d.rm,d.rp);if(!r)return toast('Choose a reminder time.','err');remind=`${d.remD}T${r}`}
if(remind&&remind>due)return toast('Set the reminder before the due time.','err');
const t={title:d.title.trim(),desc:d.desc.trim(),subject:d.subject.trim()||'General',priority:d.priority,due,remind,hours:+d.hours||0,notified:false};
editing?Tasks.update(editing,t):Tasks.add(t);toast(editing?'Task updated.':'Task added.');if(remind&&'Notification' in window&&Notification.permission==='default')Notify.ask();resetForm();render()});
$('#cancel').onclick=resetForm;
$('#list').addEventListener('click',e=>{const ed=e.target.closest('[data-edit]'),dl=e.target.closest('[data-del]');
if(ed){const t=Tasks.all().find(t=>t.id==ed.dataset.edit);editing=t.id;
f.elements.title.value=t.title;f.desc.value=t.desc||'';f.subject.value=t.subject;f.priority.value=t.priority;f.dueD.value=t.due.slice(0,10);setTime('d',t.due);f.remD.value=t.remind?t.remind.slice(0,10):'';setTime('r',t.remind);f.hours.value=t.hours||'';
$('#saveBtn').textContent='Save changes';$('#cancel').hidden=false;f.scrollIntoView({behavior:'smooth'});f.elements.title.focus()}
if(dl&&confirm('Delete this task?')){Tasks.remove(dl.dataset.del);toast('Task deleted.');render()}});
$$('.f').forEach(b=>b.onclick=()=>{filter=b.dataset.f;$$('.f').forEach(x=>x.classList.toggle('on',x==b));render()});
$('#search').oninput=e=>{q=e.target.value.toLowerCase().trim();render()};
$('#enableNotif2').onclick=()=>Notify.ask();
render();if(location.hash==='#add')f.elements.title.focus();
