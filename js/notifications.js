const Prefs={get:()=>({assign:true,exam:true,chat:true,sound:true,tone:'chime',vol:.6,...S.get(key('prefs'),{})}),set:p=>S.set(key('prefs'),p)};
/* Reminder schedule shared with the service worker (IndexedDB), so reminders can still be delivered
   when the installed app is in the background. Cleared on logout. */
const RemDB={open:()=>new Promise((res,rej)=>{const r=indexedDB.open('spai-rem',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}),
async get(){const d=await this.open();return new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get('list');q.onsuccess=()=>{d.close();res(q.result)};q.onerror=()=>rej(q.error)})},
async put(v){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,'list');t.oncomplete=()=>{d.close();res()};t.onerror=()=>rej(t.error)})}};
const Notify={role:'student',sig:'',
async ask(){if(!('Notification' in window)){toast('This browser does not support notifications.','err');return}
const p=await Notification.requestPermission();toast(p==='granted'?'Browser reminders enabled.':'Notifications are blocked. In-app alerts still work.',p==='granted'?'ok':'err');if(p==='granted'){this.sig='';this.sync();this.background();this.subscribe()}return p},
chime(tone,vol){try{const C=this.ctx||(this.ctx=new(window.AudioContext||window.webkitAudioContext)());C.resume&&C.resume();
const N={chime:[[784,0],[988,.18],[1175,.36]],bell:[[523,0],[659,.25],[784,.5],[1047,.75]],soft:[[392,0],[523,.3]]}[tone]||[[784,0]];
N.forEach(([f,t])=>{const o=C.createOscillator(),g=C.createGain(),s=C.currentTime+t;o.type=tone=='soft'?'triangle':'sine';o.frequency.value=f;
g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(Math.max(.002,vol*.5),s+.03);g.gain.exponentialRampToValueAtTime(.0001,s+1.1);o.connect(g);g.connect(C.destination);o.start(s);o.stop(s+1.2)})}catch{}},
/* Real Web Push: the server sends reminders and chat alerts even when the app/tab is closed. */
async subscribe(){try{if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)||Notification.permission!=='granted')return;
const r=await this.reg();if(!r||!window.API)return;const k=await fetch('/api/push/key',{credentials:'same-origin'}).then(x=>x.json()).catch(()=>({}));if(!k.key)return;
const b=k.key.replace(/-/g,'+').replace(/_/g,'/'),raw=atob(b+'='.repeat((4-b.length%4)%4)),key=Uint8Array.from(raw,c=>c.charCodeAt(0));
let s=await r.pushManager.getSubscription();if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
await API('/api/push/subscribe',{sub:s.toJSON(),tz:new Date().getTimezoneOffset()})}catch{}},
async reg(){if(!('serviceWorker' in navigator))return null;try{return await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(()=>r(null),4000))])}catch{return null}},
/* System notification (works in browsers and installed apps that support the Notification API). */
async show(m,id,url){if(!('Notification' in window)||Notification.permission!=='granted')return;
const o={body:m,icon:'assets/images/icon-192.png',badge:'assets/images/icon-192.png',tag:'rem-'+id,requireInteraction:true,vibrate:[200,100,200],silent:Prefs.get().sound,data:{url:url||'tasks.html'}};
try{const r=await this.reg();if(r){const ex=await r.getNotifications({tag:o.tag});if(ex.length)return;return await r.showNotification('CampusHub',o)}}catch{}
try{new Notification('CampusHub',o)}catch{}},
/* In-app alert that stays on screen until dismissed, so a reminder is never missed even where system notifications are unavailable (e.g. some WebView apps). */
alert(m){let c=$('#toasts');if(!c){c=document.createElement('div');c.id='toasts';c.setAttribute('role','status');document.body.append(c)}
const e=document.createElement('div');e.className='toast warn sticky';e.setAttribute('role','alert');const s=document.createElement('span');s.textContent=m;const b=document.createElement('button');b.type='button';b.className='x';b.setAttribute('aria-label','Dismiss');b.innerHTML='&times;';b.onclick=()=>e.remove();e.append(s,b);c.append(e)},
fire(m,id,url){const P=Prefs.get();this.alert(m);this.show(m,id,url);if(P.sound)this.chime(P.tone,P.vol);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch{}},
check(){const P=Prefs.get(),now=new Date(),all=Tasks.all();let ch=false;const due=[];
all.forEach(t=>{if(!t.done&&t.remind&&!t.notified&&new Date(t.remind)<=now){t.notified=true;ch=true;if(P.assign)due.push(t)}});
if(ch)Tasks.save(all);
if(due.length>2)this.fire(`You have ${due.length} task reminders: ${due.slice(0,3).map(t=>'"'+t.title+'"').join(', ')}${due.length>3?' and more':''}.`,'multi','tasks.html');
else due.forEach(t=>this.fire(`Reminder: "${t.title}" is due ${fmt(t.due)}.`,t.id,'tasks.html'));
const ex=S.get(key('exams'),[]);let ec=false;
ex.forEach(x=>{const at=new Date(x.date+'T'+x.time);if(!x.notified&&at-x.lead*864e5<=now){x.notified=true;ec=true;if(P.exam&&at>now)this.fire(`Exam reminder: ${x.subject} on ${fmt(x.date+'T'+x.time)}.`,x.id,'planner.html')}});
if(ec)S.set(key('exams'),ex);if((ch||ec)&&window.render)setTimeout(()=>window.render&&render(),0);this.sync()},// deferred: pages define render() after shell() returns

/* Push the upcoming reminder schedule to the service worker so it can notify while the app is in the background. */
async sync(){if(this.role!=='student')return;const all=Tasks.all(),ex=S.get(key('exams'),[]),P=Prefs.get(),list=[];
if(P.assign)all.forEach(t=>{if(!t.done&&t.remind&&!t.notified)list.push({id:'t'+t.id,at:new Date(t.remind).getTime(),body:`Reminder: "${t.title}" is due ${fmt(t.due)}.`,url:'tasks.html'})});
if(P.exam)ex.forEach(x=>{const at=new Date(x.date+'T'+x.time).getTime();if(!x.notified&&at>Date.now())list.push({id:'x'+x.id,at:at-x.lead*864e5,body:`Exam reminder: ${x.subject} on ${fmt(x.date+'T'+x.time)}.`,url:'planner.html'})});
const sig=JSON.stringify(list.map(x=>[x.id,x.at]));if(sig===this.sig)return;this.sig=sig;
try{const old=await RemDB.get(),shown=new Set(((old&&old.list)||[]).filter(x=>x.shown).map(x=>x.id));list.forEach(x=>{if(shown.has(x.id))x.shown=true});
await RemDB.put({email:(Auth.session()||{}).email,list});const r=await this.reg();if(!r)return;
if(r.sync)r.sync.register('spai-reminders').catch(()=>{});
if('TimestampTrigger' in window&&'Notification' in window&&Notification.permission==='granted'){// scheduled notifications where the browser supports them
const ids=new Set(list.map(x=>'rem-'+x.id));(await r.getNotifications({includeTriggered:true})).forEach(n=>{if(n.showTrigger&&!ids.has(n.tag))n.close()});
list.filter(x=>x.at>Date.now()).forEach(x=>r.showNotification('CampusHub',{tag:'rem-'+x.id,body:x.body,icon:'assets/images/icon-192.png',badge:'assets/images/icon-192.png',requireInteraction:true,vibrate:[200,100,200],data:{url:x.url},showTrigger:new TimestampTrigger(x.at)}).catch(()=>{}))}}catch{}},
async background(){const r=await this.reg();try{if(r&&r.periodicSync&&'Notification' in window&&Notification.permission==='granted')await r.periodicSync.register('spai-reminders',{minInterval:15*60*1000})}catch{}},
/* Alert about new messages, feedback and study material. */
chatCheck(){const a=Auth.session();if(!a||typeof Chat==='undefined')return;const mentor=this.role==='mentor',reader=mentor?'mentor':'student',P=Prefs.get(),emails=mentor?Assign.of(a.email):[a.email];
const seen=S.get(key('announced'),[]),fresh=[];
emails.forEach(e=>Chat.get(e).forEach(m=>{if(m.from!==reader&&!m.read&&!seen.includes(m.id))fresh.push({m,e})}));
if(!mentor){const n=$('#nbadge');if(n){const u=Chat.unread(a.email,'student');n.textContent=u;n.hidden=!u}}
if(!fresh.length)return;S.set(key('announced'),[...seen,...fresh.map(x=>x.m.id)].slice(-300));
if(!P.chat||(window.NO_CHAT_ALERT&&!document.hidden))return;
const nm=e=>{const u=S.get('spai_users',[]).find(x=>x.email===e);return u?u.name:e},who=mentor?nm(fresh[fresh.length-1].e):'your mentor',last=fresh[fresh.length-1].m;
const lab={feedback:'New feedback',guidance:'New guidance',material:'New study material'}[last.kind]||'New message';
const txt=fresh.length>1?`${fresh.length} new messages from ${mentor&&new Set(fresh.map(x=>x.e)).size>1?'your students':who}.`:`${lab} from ${who}: ${String(last.title||last.text||'').slice(0,80)}`;
this.fire(txt,'chat-'+last.id,mentor?'mentor-chat.html?s='+encodeURIComponent(fresh[fresh.length-1].e):'feedback.html')},
/* Ask for permission with a clear button (browsers and apps only allow the prompt after a tap). */
banner(){if(!('Notification' in window)||Notification.permission!=='default')return;const k='spai_nbar_'+((Auth.session()||{}).email),t=+localStorage.getItem(k)||0;if(Date.now()-t<3*864e5)return;
const m=$('.main'),top=$('#top');if(!m||$('#nbar'))return;const d=document.createElement('div');d.className='notice';d.id='nbar';d.setAttribute('role','region');d.setAttribute('aria-label','Notifications');
d.innerHTML='<i class="fa-solid fa-bell"></i> Turn on notifications to get task reminders and mentor messages, even when the app is in the background. <button type="button" class="btn sm" id="nbOn">Turn on</button> <button type="button" class="btn sm ghost" id="nbNo">Not now</button>';
(top&&top.after?top.after(d):m.prepend(d));$('#nbOn').onclick=()=>this.ask().then(()=>d.remove());$('#nbNo').onclick=()=>{localStorage.setItem(k,Date.now());d.remove()}},
start(role){this.role=role||'student';this.subscribe();const run=()=>{if(this.role==='student')this.check();this.chatCheck()};run();this.banner();this.background();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)run()});addEventListener('focus',run);addEventListener('online',run);setInterval(run,5000);
addEventListener('storage',e=>{if(/^spai_chat|^spai_assign/.test(e.key||''))this.chatCheck()})}};
