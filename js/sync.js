/* Shared-data sync with the CampusHub server. The server decides what this signed-in person may see or change;
   LocalStorage is only a per-browser cache of that data. Must load before storage.js. */
(()=>{const ls=window.localStorage,P=Storage.prototype,rawSet=P.setItem,rawRem=P.removeItem;
const isIndex=/(^|\/)(index\.html)?$/.test(location.pathname);
const cache=k=>/^spai_/.test(k)&&k!=='spai_s'&&!/^spai_nbar_/.test(k);
const SERVER_ONLY=k=>k==='spai_users'||k==='spai_assign';           // read-only mirrors, never pushed
const sync=k=>cache(k)&&!SERVER_ONLY(k);
const pending={};let online=false;
const post=(u,b)=>fetch(u,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),keepalive:true});
function signedOut(){try{sessionStorage.removeItem('spai_s');ls.removeItem('spai_s');for(let i=ls.length-1;i>=0;i--){const k=ls.key(i);if(k&&cache(k))rawRem.call(ls,k)}}catch{}
if(!isIndex)location.replace('index.html')}
function push(k,v){pending[k]=(pending[k]||0)+1;
post('/api/set',{key:k,value:v}).then(r=>{if(r.status===401){online=false;signedOut();throw 0}return r.json()}).then(r=>{if(pending[k]===1&&typeof r.value==='string'&&ls.getItem(k)!==r.value){rawSet.call(ls,k,r.value);fire(k)}}).catch(()=>{}).finally(()=>{pending[k]--;if(!pending[k])delete pending[k]})}
function fire(k){try{dispatchEvent(new StorageEvent('storage',{key:k,storageArea:ls}))}catch{}}
P.setItem=function(k,v){rawSet.call(this,k,v);if(this===ls&&online&&sync(k))push(k,String(v))};
P.removeItem=function(k){rawRem.call(this,k);if(this===ls&&online&&sync(k)){pending[k]=(pending[k]||0)+1;post('/api/remove',{key:k}).catch(()=>{}).finally(()=>{pending[k]--;if(!pending[k])delete pending[k]})}};
function apply(d){const ch=[];
for(const k in d){if(!cache(k)||pending[k])continue;if(ls.getItem(k)!==d[k]){rawSet.call(ls,k,d[k]);ch.push(k)}}
for(let i=ls.length-1;i>=0;i--){const k=ls.key(i);if(k&&cache(k)&&!(k in d)&&!pending[k]){rawRem.call(ls,k);ch.push(k)}}
return ch}
try{const m=new XMLHttpRequest();m.open('GET','/api/me',false);m.send();
if(m.status===401){signedOut()}
else if(m.status===200){const u=JSON.parse(m.responseText).user,s=JSON.parse(sessionStorage.getItem('spai_s')||ls.getItem('spai_s')||'null');
if(s&&s.email!==u.email){signedOut()}else if(s&&(s.name!==u.name||(s.role||'student')!==u.role)){const st=sessionStorage.getItem('spai_s')?sessionStorage:ls;rawSet.call(st,'spai_s',JSON.stringify(u.role==='mentor'?{name:u.name,email:u.email,role:'mentor'}:{name:u.name,email:u.email}))}
const x=new XMLHttpRequest();x.open('GET','/api/data',false);x.send();
if(x.status===200){online=true;apply(JSON.parse(x.responseText))}}}catch{}
if(online){const poll=()=>{if(document.hidden)return;fetch('/api/data',{cache:'no-store',credentials:'same-origin'}).then(r=>{if(r.status===401){online=false;signedOut();throw 0}return r.json()}).then(d=>apply(d).forEach(fire)).catch(()=>{})};
setInterval(poll,2500);document.addEventListener('visibilitychange',poll)}
window.SYNC_ONLINE=()=>online;
window.API=(u,b)=>post(u,b||{}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'Request failed'),{status:r.status});return j})})();
