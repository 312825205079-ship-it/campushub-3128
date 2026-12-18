/* Service worker: keeps the app installable and delivers reminders while the app is in the background.
   The page writes its upcoming reminders to IndexedDB (see js/notifications.js); this worker shows the due ones
   on periodic/background sync, on any wake-up, and on a real Web Push message if a push service is connected. */
const ICON='assets/images/icon-192.png';
const DB=()=>new Promise((res,rej)=>{const r=indexedDB.open('spai-rem',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const getList=async()=>{const d=await DB();return new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get('list');q.onsuccess=()=>{d.close();res(q.result)};q.onerror=()=>rej(q.error)})};
const putList=async v=>{const d=await DB();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,'list');t.oncomplete=()=>{d.close();res()};t.onerror=()=>rej(t.error)})};
let last=0;
async function due(force){if(!force&&Date.now()-last<20000)return;last=Date.now();
try{const v=await getList();if(!v||!v.list)return;const now=Date.now();let ch=false;
for(const x of v.list){if(!x.shown&&x.at<=now){x.shown=true;ch=true;
await self.registration.showNotification('CampusHub',{body:x.body,icon:ICON,badge:ICON,tag:'rem-'+x.id,requireInteraction:true,vibrate:[200,100,200],data:{url:x.url||'tasks.html'}})}}
if(ch)await putList(v)}catch{}}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim().then(()=>due(true))));
self.addEventListener('fetch',e=>{e.waitUntil(due())});
self.addEventListener('periodicsync',e=>{if(e.tag==='spai-reminders')e.waitUntil(due(true))});
self.addEventListener('sync',e=>{if(e.tag==='spai-reminders')e.waitUntil(due(true))});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='check')e.waitUntil(due(true))});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch{try{d={body:e.data.text()}}catch{}}
e.waitUntil(Promise.all([self.registration.showNotification(d.title||'CampusHub',{body:d.body||'You have a new reminder.',icon:ICON,badge:ICON,tag:d.tag||'push-'+Date.now(),requireInteraction:true,vibrate:[200,100,200],data:{url:d.url||'tasks.html'}}),due(true)]))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'tasks.html';
e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{for(const c of l){if('focus' in c){try{await c.focus();if('navigate' in c)await c.navigate(url)}catch{}return}}return self.clients.openWindow(url)}))});
