const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = 3900 + Math.floor(Math.random() * 90);
const BASE = 'http://127.0.0.1:' + PORT;
const INVITE = 'testinvite';
let proc, dir;

const call = async (route, body, cookie) => {
  const r = await fetch(BASE + route, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: r.status, json: await r.json().catch(() => ({})), cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
};

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'campushub-'));
  proc = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dir, MENTOR_INVITE_CODE: INVITE, ANTHROPIC_API_KEY: '' },
    stdio: 'ignore'
  });
  for (let i = 0; i < 50; i++) {
    try { await fetch(BASE + '/'); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('server did not start');
});

after(() => { proc.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

test('register rejects a short name, bad email and weak password', async () => {
  assert.strictEqual((await call('/api/register', { name: 'A', email: 'a@b.com', password: 'longenough1' })).status, 400);
  assert.strictEqual((await call('/api/register', { name: 'Asha K', email: 'nope', password: 'longenough1' })).status, 400);
  assert.strictEqual((await call('/api/register', { name: 'Asha K', email: 'asha@x.com', password: 'short' })).status, 400);
});

test('student can register, log in and read own data', async () => {
  assert.strictEqual((await call('/api/register', { name: 'Asha K', email: 'asha@x.com', password: 'password123', role: 'student' })).status, 200);
  const login = await call('/api/login', { email: 'asha@x.com', password: 'password123', role: 'student' });
  assert.strictEqual(login.status, 200);
  assert.ok(login.cookie.startsWith('sid='));
  const me = await call('/api/me', null, login.cookie);
  assert.strictEqual(me.json.user.email, 'asha@x.com');
});

test('duplicate email and wrong password are refused', async () => {
  assert.strictEqual((await call('/api/register', { name: 'Asha K', email: 'asha@x.com', password: 'password123' })).status, 409);
  assert.strictEqual((await call('/api/login', { email: 'asha@x.com', password: 'wrongpass99' })).status, 401);
});

test('mentor account needs the invite code', async () => {
  assert.strictEqual((await call('/api/register', { name: 'Ravi M', email: 'ravi@x.com', password: 'password123', role: 'mentor', inviteCode: 'bad' })).status, 403);
  assert.strictEqual((await call('/api/register', { name: 'Ravi M', email: 'ravi@x.com', password: 'password123', role: 'mentor', inviteCode: INVITE })).status, 200);
});

test('role mismatch at login is refused', async () => {
  assert.strictEqual((await call('/api/login', { email: 'asha@x.com', password: 'password123', role: 'mentor' })).status, 403);
});

test('data routes need a session', async () => {
  assert.strictEqual((await call('/api/data')).status, 401);
  assert.strictEqual((await call('/api/me')).status, 401);
});

test('AI route falls back cleanly when no key is set', async () => {
  const login = await call('/api/login', { email: 'asha@x.com', password: 'password123' });
  const ai = await call('/api/ai', { message: 'plan my week', history: [] }, login.cookie);
  assert.strictEqual(ai.status, 200);
  assert.strictEqual(ai.json.fallback, true);
});

test('server source and data files are not downloadable', async () => {
  for (const p of ['/server.js', '/data.json', '/package.json']) {
    const r = await fetch(BASE + p);
    assert.strictEqual(r.status, 404);
  }
});

test('POST without JSON content type is refused', async () => {
  const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
  assert.strictEqual(r.status, 415);
});
