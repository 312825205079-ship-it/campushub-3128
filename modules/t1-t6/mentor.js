// CampusHub Mentor Connect (T1-T6 workspace) - uses the CampusHub server (same accounts as the main app).
const $ = id => document.getElementById(id);
const status = (msg, bad = false) => { $('mentorStatus').textContent = msg; $('mentorStatus').classList.toggle('error-text', bad); };
const hide = id => $(id).classList.add('hidden'), show = id => $(id).classList.remove('hidden');
const safe = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const call = async (url, body) => {
  const r = await fetch(url, body === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Request failed'), { status: r.status }); return j;
};
let me = null, poll = null, lastSig = '', saveT = null;
const wsKey = () => 'spai_t16_' + me.email;

window.CampusHubCloud = {
  uid: () => me ? me.email : null,
  save: data => { if (!me) return Promise.resolve(); clearTimeout(saveT);
    return new Promise((ok, no) => { saveT = setTimeout(() => call('/api/set', { key: wsKey(), value: JSON.stringify({ ...data, updatedAt: Date.now() }) }).then(ok, no), 400); }); }
};
async function loadWorkspace() {
  try { const d = await call('/api/data'); const v = d[wsKey()]; if (v) window.dispatchEvent(new CustomEvent('campushub-cloud-load', { detail: JSON.parse(v) })); } catch {}
}
async function refreshRoom() {
  if (!me) return;
  try {
    const { messages } = await call('/api/room'), sig = messages.length + ':' + (messages.at(-1) || {}).id; if (sig === lastSig) return; lastSig = sig;
    $('mentorMessages').innerHTML = messages.map(m => `<div class="mentor-message ${m.email === me.email ? 'mine' : ''}"><b>${safe(m.name)} <small>${safe(m.role)}</small></b><p>${safe(m.text)}</p><time>${new Date(m.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></div>`).join('') || '<p class="empty">No messages yet. Say hello!</p>';
    $('mentorMessages').scrollTop = $('mentorMessages').scrollHeight;
  } catch (e) { if (e.status === 401) enter(null); else status('Chat connection error: ' + e.message, true); }
}
function enter(user) {
  me = user; clearInterval(poll); lastSig = '';
  if (!user) { hide('mentorChat'); hide('mentorPending'); show('mentorAuth'); status('Sign in or create an account.'); return; }
  hide('mentorAuth'); hide('mentorPending'); show('mentorChat'); $('mentorComposer').classList.remove('hidden');
  $('mentorIdentity').textContent = `${user.name} · ${user.role.toUpperCase()}`;
  $('mentorRoleLabel').textContent = user.role === 'mentor' ? 'Mentor workspace' : 'Student workspace';
  status('Connected · live messages are enabled.'); loadWorkspace(); refreshRoom(); poll = setInterval(refreshRoom, 3000);
}
call('/api/me').then(r => enter(r.user)).catch(() => enter(null));

$('mentorRole')?.addEventListener('change', () => { const m = $('mentorRole').value === 'mentor'; if ($('mentorInviteWrap')) $('mentorInviteWrap').hidden = !m; });
$('mentorRegister')?.addEventListener('click', async () => {
  const name = $('mentorName').value.trim(), email = $('mentorEmail').value.trim(), password = $('mentorPassword').value, role = $('mentorRole').value;
  if (!name || !email || password.length < 8) return status('Enter your name, a valid email and a password of at least 8 characters.', true);
  try {
    await call('/api/register', { name, email, password, role, inviteCode: $('mentorInvite') ? $('mentorInvite').value : '' });
    const r = await call('/api/login', { email, password, remember: true }); enter(r.user);
    status(role === 'mentor' ? 'Mentor account created.' : 'Student account created successfully.');
  } catch (e) { status(e.message, true); }
});
$('mentorLogin')?.addEventListener('click', async () => {
  const email = $('mentorEmail').value.trim(), password = $('mentorPassword').value;
  if (!email || !password) return status('Enter your email and password.', true);
  try { const r = await call('/api/login', { email, password, remember: true }); enter(r.user); } catch (e) { status(e.message, true); }
});
async function logout() { try { await call('/api/logout', {}); } catch {} enter(null); }
$('mentorLogout')?.addEventListener('click', logout);
$('mentorPendingLogout')?.addEventListener('click', logout);
$('mentorSend')?.addEventListener('click', async () => {
  const text = $('mentorMessageInput').value.trim(); if (!text || !me) return;
  $('mentorSend').disabled = true;
  try { await call('/api/room', { text }); $('mentorMessageInput').value = ''; await refreshRoom(); }
  catch (e) { status('Message could not be sent: ' + e.message, true); }
  finally { $('mentorSend').disabled = false; }
});
$('mentorMessageInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('mentorSend').click(); } });
