/* CampusHub server: real accounts, per-user authorization, shared data, AI proxy and Web Push reminders.
   Run:  npm install && node server.js        (needs Node 18+)
   Env:  PORT, DATA_DIR, ANTHROPIC_API_KEY, ANTHROPIC_MODEL, MENTOR_INVITE_CODE, COOKIE_SECURE=1, DEMO=1 */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
let webpush = null; try { webpush = require('web-push'); } catch { console.warn('web-push not installed: push reminders disabled (run npm install).'); }

const PORT = process.env.PORT || 3000, ROOT = __dirname;
const DIR = process.env.DATA_DIR || ROOT, DB = path.join(DIR, 'data.json');
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const SESSION_DAYS = 30;

/* ---------------- storage (JSON file, atomic writes) ---------------- */
let db = { users: {}, sessions: {}, kv: {}, assign: {}, push: {}, meta: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB, 'utf8')) }; } catch {}
let timer = null;
const save = () => { clearTimeout(timer); timer = setTimeout(flush, 200); };
function flush() { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(DB + '.tmp', JSON.stringify(db)); fs.renameSync(DB + '.tmp', DB); } catch (e) { console.error('save failed', e.message); } }
process.on('SIGINT', () => { flush(); process.exit(0); }); process.on('SIGTERM', () => { flush(); process.exit(0); });

if (!db.meta.invite) { db.meta.invite = crypto.randomBytes(4).toString('hex'); save(); }
const INVITE = process.env.MENTOR_INVITE_CODE || db.meta.invite;
if (webpush) {
  if (!db.meta.vapid) { db.meta.vapid = webpush.generateVAPIDKeys(); save(); }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@campushub.local', db.meta.vapid.publicKey, db.meta.vapid.privateKey);
}
db.meta.pushed = db.meta.pushed || {};

/* ---------------- helpers ---------------- */
const json = (res, code, o, extra = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra }); res.end(JSON.stringify(o)); };
const readBody = req => new Promise((ok, no) => { let b = '', n = 0; req.on('data', c => { n += c.length; if (n > 4e6) { no(new Error('too big')); req.destroy(); } else b += c; }); req.on('end', () => ok(b)); });
const parse = v => { try { return JSON.parse(v); } catch { return undefined; } };
const validEmail = e => typeof e === 'string' && e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) => ({ salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') });
const checkPw = (pw, u) => { const a = Buffer.from(crypto.scryptSync(pw, u.salt, 64).toString('hex')), b = Buffer.from(u.hash); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(x => x[0]).map(([k, ...v]) => [k, v.join('=')]));
const ip = req => (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const publicUser = u => ({ name: u.name, email: u.email, role: u.role });

/* rate limiting */
const hits = new Map();
function limited(key, max, windowMs) { const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < windowMs); a.push(now); hits.set(key, a); return a.length > max; }
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (!a.some(t => now - t < 36e5)) hits.delete(k); }, 6e5).unref();

/* sessions */
function startSession(res, req, email, remember = true) {
  const sid = crypto.randomBytes(32).toString('hex');
  db.sessions[sha(sid)] = { email, exp: Date.now() + SESSION_DAYS * 864e5 }; save();
  const secure = process.env.COOKIE_SECURE === '1' || req.headers['x-forwarded-proto'] === 'https';
  return `sid=${sid}; Path=/; HttpOnly; SameSite=Lax${remember ? `; Max-Age=${SESSION_DAYS * 86400}` : ''}${secure ? '; Secure' : ''}`;
}
function sessionUser(req) {
  const sid = cookies(req).sid; if (!sid) return null;
  const s = db.sessions[sha(sid)]; if (!s) return null;
  if (s.exp < Date.now()) { delete db.sessions[sha(sid)]; save(); return null; }
  return db.users[s.email] || null;
}

/* ---------------- data authorization ---------------- */
const OWN = new Set(['tasks', 'goals', 'profile', 'photo', 'exams', 'plan', 'prefs', 'announced', 't16']);   // owner read/write
const MENTOR_WRITES = new Set(['rev', 'mg']);                                                                   // about a student, written by assigned mentor
const MENTOR_READS = new Set(['tasks', 'goals', 'profile', 'photo', 'exams', 'plan', 'rev', 'mg', 'chat']);     // assigned mentor may read these of a student
const keyInfo = k => { const m = /^spai_([a-z0-9]+)_(.+)$/.exec(k); return m ? { type: m[1], email: m[2] } : null; };
const mentorOf = e => db.assign[e] || null;

function canRead(u, k) {
  const i = keyInfo(k); if (!i) return false;
  if (i.email === u.email) return i.type !== 'rp' || u.role === 'mentor';
  if (u.role === 'mentor') return mentorOf(i.email) === u.email && MENTOR_READS.has(i.type);
  return false;
}
function canWrite(u, k) {
  const i = keyInfo(k); if (!i) return false;
  if (i.type === 'rp') return u.role === 'mentor' && i.email === u.email;
  if (i.type === 'chat') return i.email === u.email || (u.role === 'mentor' && mentorOf(i.email) === u.email);
  if (OWN.has(i.type)) return i.email === u.email;
  if (MENTOR_WRITES.has(i.type)) return u.role === 'mentor' && mentorOf(i.email) === u.email;
  return false;
}
function visibleData(u) {
  const out = {};
  for (const k in db.kv) if (canRead(u, k)) out[k] = db.kv[k];
  const users = Object.values(db.users);
  let list;
  if (u.role === 'mentor') list = users.filter(x => x.role === 'student' || x.email === u.email);
  else { const m = mentorOf(u.email); list = users.filter(x => x.email === u.email || x.email === m); }
  out.spai_users = JSON.stringify(list.map(publicUser));
  const asg = {};
  if (u.role === 'mentor') { for (const e in db.assign) asg[e] = db.assign[e] === u.email ? u.email : 'other'; }   // do not reveal other mentors' names
  else if (mentorOf(u.email)) asg[u.email] = mentorOf(u.email);
  out.spai_assign = JSON.stringify(asg);
  return out;
}

/* chat messages: append-only; the server decides who sent a message and who may mark it read */
function mergeChat(u, oldS, newS) {
  const o = parse(oldS) || [], n = parse(newS);
  if (!Array.isArray(n)) return oldS;
  const role = u.role === 'mentor' ? 'mentor' : 'student', m = new Map(o.map(x => [x.id, x]));
  for (const x of n.slice(-500)) {
    if (!x || typeof x.id !== 'string') continue;
    const p = m.get(x.id);
    if (p) { if (x.read && p.from !== role) p.read = true; continue; }
    if (x.from !== role) continue;                                  // cannot post as the other side
    const msg = { id: x.id.slice(0, 40), at: new Date().toISOString(), read: false, kind: ['msg', 'guidance', 'feedback', 'material'].includes(x.kind) ? x.kind : 'msg', from: role, text: String(x.text || '').slice(0, 2000) };
    if (x.title) msg.title = String(x.title).slice(0, 200);
    if (x.url && /^https?:\/\//i.test(x.url)) msg.url = String(x.url).slice(0, 500);
    m.set(msg.id, msg);
  }
  return JSON.stringify([...m.values()].sort((a, b) => (a.at || '').localeCompare(b.at || '')));
}

/* ---------------- push ---------------- */
async function pushTo(email, payload) {
  if (!webpush) return;
  const subs = db.push[email] || [];
  for (const s of [...subs]) {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payload)); }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { db.push[email] = (db.push[email] || []).filter(x => x !== s); save(); } }
  }
}
const naiveToEpoch = (s, tz) => { const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(s || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) + tz * 60000 : NaN; };
const fmtWhen = (s) => (s || '').replace('T', ' ').slice(0, 16);
function reminderTick() {
  const now = Date.now();
  for (const email in db.push) {
    const u = db.users[email]; if (!u || u.role === 'mentor' || !(db.push[email] || []).length) continue;
    const tz = (db.push[email][0] || {}).tz || 0;
    const prefs = parse(db.kv['spai_prefs_' + email]) || {}, tasks = parse(db.kv['spai_tasks_' + email]) || [], exams = parse(db.kv['spai_exams_' + email]) || [];
    if (prefs.assign !== false) for (const t of tasks) {
      if (t.done || !t.remind) continue; const id = `t:${email}:${t.id}:${t.remind}`, at = naiveToEpoch(t.remind, tz);
      if (at <= now && now - at < 864e5 && !db.meta.pushed[id]) { db.meta.pushed[id] = now; pushTo(email, { title: 'CampusHub', body: `Reminder: "${t.title}" is due ${fmtWhen(t.due)}.`, tag: 'rem-' + t.id, url: 'tasks.html' }); save(); }
    }
    if (prefs.exam !== false) for (const x of exams) {
      const at = naiveToEpoch(x.date + 'T' + (x.time || '09:00'), tz), id = `x:${email}:${x.id}:${x.date}`, fire = at - (+x.lead || 0) * 864e5;
      if (fire <= now && at > now && !db.meta.pushed[id]) { db.meta.pushed[id] = now; pushTo(email, { title: 'CampusHub', body: `Exam reminder: ${x.subject} on ${fmtWhen(x.date + 'T' + (x.time || ''))}.`, tag: 'rem-' + x.id, url: 'planner.html' }); save(); }
    }
  }
  for (const k in db.meta.pushed) if (now - db.meta.pushed[k] > 30 * 864e5) delete db.meta.pushed[k];
}
setInterval(reminderTick, 30000).unref();

/* ---------------- AI (Claude) ---------------- */
async function claude(system, messages) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 700, system, messages }), signal: AbortSignal.timeout(30000)
  });
  if (!r.ok) throw new Error('AI HTTP ' + r.status);
  const d = await r.json();
  return (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
}
const todayISO = () => new Date().toISOString().slice(0, 10);
function studentContext(email) {
  const tasks = (parse(db.kv['spai_tasks_' + email]) || []).slice(0, 80).map(t => ({ title: t.title, subject: t.subject, priority: t.priority, due: t.due, done: t.done, hours: t.hours }));
  const exams = (parse(db.kv['spai_exams_' + email]) || []).slice(0, 20);
  return { tasks, exams };
}

/* ---------------- request handling ---------------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain' };
const BLOCK = /^\/(server\.js|data\.json.*|package(-lock)?\.json|node_modules|capacitor\.config\.json|scripts|tests|android|www|\.)/;
const PUBLIC_PAGES = new Set(['/', '/index.html']);

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Referrer-Policy', 'same-origin');
  if (u.pathname.startsWith('/api/')) return api(req, res, u);
  let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, path.normalize(p));
  if (!f.startsWith(ROOT + path.sep) || BLOCK.test(p)) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end('Not found'); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(b); });
}).listen(PORT, '0.0.0.0', () => {
  console.log(`CampusHub running at http://localhost:${PORT}`);
  console.log(`Mentor invite code (give only to verified mentors): ${INVITE}`);
  console.log(process.env.ANTHROPIC_API_KEY ? `AI: Claude (${MODEL})` : 'AI: no ANTHROPIC_API_KEY set -> built-in rule-based replies');
});

async function api(req, res, u) {
  try {
    const post = req.method === 'POST';
    if (post) {                                                   // CSRF: same-origin JSON only
      const o = req.headers.origin; if (o && new URL(o).host !== req.headers.host) return json(res, 403, { error: 'bad origin' });
      if (!/application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'json only' });
    }
    const body = post ? (parse(await readBody(req)) || {}) : {};
    const route = u.pathname;

    if (route === '/api/register' && post) {
      if (limited('reg:' + ip(req), 20, 36e5)) return json(res, 429, { error: 'Too many sign-ups. Try again later.' });
      const name = String(body.name || '').trim(), email = String(body.email || '').trim().toLowerCase(), pw = String(body.password || '');
      const role = body.role === 'mentor' ? 'mentor' : 'student';
      if (name.length < 2 || name.length > 80) return json(res, 400, { error: 'Enter your full name.' });
      if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email address, like name@example.com.' });
      if (pw.length < 8 || pw.length > 200) return json(res, 400, { error: 'Use a password with at least 8 characters.' });
      if (role === 'mentor' && String(body.inviteCode || '').trim() !== INVITE) return json(res, 403, { error: 'Mentor accounts need a valid invite code from the administrator.' });
      if (db.users[email]) return json(res, 409, { error: 'This email is already registered. Log in instead.' });
      db.users[email] = { name, email, role, ...hashPw(pw), createdAt: Date.now() }; save();
      return json(res, 200, { ok: true });
    }
    if (route === '/api/login' && post) {
      const email = String(body.email || '').trim().toLowerCase(), k = 'login:' + ip(req) + ':' + email;
      if (limited('l:' + k, 10, 15 * 6e4)) return json(res, 429, { error: 'Too many attempts. Wait 15 minutes and try again.' });
      const user = db.users[email];
      if (!user || !checkPw(String(body.password || ''), user)) return json(res, 401, { error: 'Email or password is incorrect.' });
      if (body.role && body.role !== user.role) return json(res, 403, { error: user.role === 'mentor' ? 'This is a mentor account. Choose Mentor to log in.' : 'This is a student account. Choose Student to log in.' });
      return json(res, 200, { user: publicUser(user) }, { 'Set-Cookie': startSession(res, req, email, !!body.remember) });
    }
    if (route === '/api/logout' && post) {
      const sid = cookies(req).sid; if (sid) { delete db.sessions[sha(sid)]; save(); }
      return json(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; Path=/; HttpOnly; Max-Age=0' });
    }

    const me = sessionUser(req);
    if (!me) return json(res, 401, { error: 'Not signed in' });

    if (route === '/api/me') return json(res, 200, { user: publicUser(me) });
    if (route === '/api/data') return json(res, 200, visibleData(me));

    if (route === '/api/set' && post) {
      const { key, value } = body;
      if (typeof key !== 'string' || typeof value !== 'string' || value.length > 3e6 || !canWrite(me, key)) return json(res, 403, { error: 'Not allowed' });
      const i = keyInfo(key);
      if (i.type === 'chat') {
        const before = parse(db.kv[key]) || [], ids = new Set(before.map(x => x.id));
        db.kv[key] = mergeChat(me, db.kv[key] || '[]', value);
        const fresh = (parse(db.kv[key]) || []).filter(x => !ids.has(x.id));
        if (fresh.length) {
          const to = me.role === 'mentor' ? i.email : mentorOf(i.email);
          if (to) pushTo(to, { title: me.role === 'mentor' ? 'Message from your mentor' : 'Message from ' + me.name, body: String(fresh[fresh.length - 1].title || fresh[fresh.length - 1].text).slice(0, 100), tag: 'chat-' + fresh[fresh.length - 1].id, url: me.role === 'mentor' ? 'feedback.html' : 'mentor-chat.html?s=' + encodeURIComponent(i.email) });
        }
      } else if (parse(value) === undefined) return json(res, 400, { error: 'bad value' });
      else db.kv[key] = value;
      save(); return json(res, 200, { value: db.kv[key] });
    }
    if (route === '/api/remove' && post) {
      if (typeof body.key === 'string' && canWrite(me, body.key) && keyInfo(body.key).type !== 'chat') { delete db.kv[body.key]; save(); }
      return json(res, 200, {});
    }

    if (route === '/api/assign' && post) {                       // mentor claims / releases a student
      if (me.role !== 'mentor') return json(res, 403, { error: 'Mentors only' });
      const e = String(body.email || '').toLowerCase(), s = db.users[e];
      if (!s || s.role !== 'student') return json(res, 404, { error: 'Student not found' });
      if (body.mentor) { if (mentorOf(e) && mentorOf(e) !== me.email) return json(res, 409, { error: 'Already assigned to another mentor' }); db.assign[e] = me.email; }
      else { if (mentorOf(e) !== me.email) return json(res, 403, { error: 'Not your student' }); delete db.assign[e]; }
      save(); return json(res, 200, { ok: true });
    }

    if (route === '/api/account' && post) {                      // change display name
      const name = String(body.name || '').trim(); if (name.length < 2 || name.length > 80) return json(res, 400, { error: 'Enter your full name.' });
      me.name = name; save(); return json(res, 200, { user: publicUser(me) });
    }
    if (route === '/api/password' && post) {
      if (limited('pw:' + me.email, 10, 15 * 6e4)) return json(res, 429, { error: 'Too many attempts.' });
      if (!checkPw(String(body.current || ''), me)) return json(res, 400, { error: 'Current password is incorrect.' });
      const nw = String(body.next || ''); if (nw.length < 8 || nw.length > 200) return json(res, 400, { error: 'New password must be at least 8 characters.' });
      Object.assign(me, hashPw(nw));
      const keep = cookies(req).sid ? sha(cookies(req).sid) : null;                 // sign out other devices
      for (const h in db.sessions) if (db.sessions[h].email === me.email && h !== keep) delete db.sessions[h];
      save(); return json(res, 200, { ok: true });
    }

    if (route === '/api/room') {                                   // shared student+mentor group chat (T1-T6 workspace)
      db.room = db.room || [];
      if (post) {
        if (limited('room:' + me.email, 30, 6e4)) return json(res, 429, { error: 'Slow down a little.' });
        const text = String(body.text || '').trim().slice(0, 1000); if (!text) return json(res, 400, { error: 'empty' });
        db.room.push({ id: crypto.randomBytes(6).toString('hex'), email: me.email, name: me.name, role: me.role, text, at: Date.now() });
        if (db.room.length > 1000) db.room = db.room.slice(-1000); save();
      }
      return json(res, 200, { messages: db.room.slice(-150) });
    }
    if (route === '/api/push/key') return json(res, 200, { key: webpush ? db.meta.vapid.publicKey : null });
    if (route === '/api/push/subscribe' && post) {
      if (!webpush || !body.sub || !body.sub.endpoint) return json(res, 400, { error: 'unsupported' });
      const list = (db.push[me.email] || []).filter(s => s.sub.endpoint !== body.sub.endpoint);
      list.push({ sub: body.sub, tz: Number(body.tz) || 0 }); db.push[me.email] = list.slice(-5); save(); return json(res, 200, { ok: true });
    }
    if (route === '/api/push/unsubscribe' && post) { db.push[me.email] = (db.push[me.email] || []).filter(s => s.sub.endpoint !== (body.endpoint || '')); save(); return json(res, 200, { ok: true }); }

    if (route === '/api/ai' && post) {
      if (limited('ai:' + me.email, 15, 6e4)) return json(res, 429, { error: 'Slow down a little.' });
      if (!process.env.ANTHROPIC_API_KEY) return json(res, 200, { fallback: true });
      const msg = String(body.message || '').slice(0, 1500); if (!msg) return json(res, 400, { error: 'empty' });
      const hist = (Array.isArray(body.history) ? body.history : []).slice(-8).filter(h => h && ['user', 'assistant'].includes(h.role) && typeof h.text === 'string').map(h => ({ role: h.role, content: h.text.slice(0, 1500) }));
      let system, messages = [...hist, { role: 'user', content: msg }];
      while (messages.length && messages[0].role !== 'user') messages.shift();
      if (me.role === 'mentor') {
        const mine = Object.keys(db.assign).filter(e => db.assign[e] === me.email);
        const rows = (Array.isArray(body.students) ? body.students : []).filter(s => mine.includes(s.email)).slice(0, 40);
        const sel = mine.includes(body.student) ? body.student : null;
        system = `You are CampusHub's mentor assistant helping a mentor support their assigned students. Today is ${todayISO()}. Be concise, practical and kind. Plain text, short paragraphs or "- " bullets. Only use the data below; never invent students or numbers.\nStudents (summary metrics): ${JSON.stringify(rows)}\n` + (sel ? `Selected student detail: ${JSON.stringify(studentContext(sel))}` : '');
      } else {
        system = `You are CampusHub's study assistant for a student named ${me.name}. Today is ${todayISO()}. Give practical, encouraging study help: prioritising tasks, planning revision, explaining topics simply, time management. Be concise. Plain text, short paragraphs or "- " bullets. Use the student's real data below when relevant and never invent tasks.\nStudent data: ${JSON.stringify(studentContext(me.email))}`;
      }
      try { return json(res, 200, { reply: await claude(system, messages) }); }
      catch (e) { console.error('AI error', e.message); return json(res, 200, { fallback: true }); }
    }
    return json(res, 404, { error: 'Not found' });
  } catch (e) { console.error(e); return json(res, 400, { error: 'bad request' }); }
}
