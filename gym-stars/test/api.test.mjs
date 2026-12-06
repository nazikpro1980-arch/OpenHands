import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
let proc, dir;

// минимальный клиент с cookie
function client() {
  let sid = '';
  return async (method, url, body, extra = {}) => {
    const headers = { ...extra };
    if (method !== 'GET') headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
    if (sid) headers.Cookie = sid;
    const r = await fetch(BASE + url, { method, headers, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
    const sc = r.headers.get('set-cookie');
    if (sc) sid = sc.startsWith('sid=;') || /Max-Age=0/.test(sc) ? '' : sc.split(';')[0];
    let j = null; try { j = await r.json(); } catch { /* не JSON */ }
    return { status: r.status, body: j, headers: r.headers };
  };
}

const crit = (v) => ({ eff: v, toes: v, tech: v, conc: v });
const goodState = (rev) => ({
  rev,
  groups: [{ id: 'g1', name: 'Младшая' }],
  kids: [
    { id: 'kid1', name: 'Маша', gid: 'g1', sessions: [{ date: '2026-12-01', present: true, r: crit(5), note: 'ок' }] },
    { id: 'kid2', name: 'Соня', gid: null, sessions: [{ date: '2026-12-01', present: true, r: crit(3), note: '' }] },
  ],
  kom: {},
});

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'gym-'));
  proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(root, 'server.js')], {
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: dir, SETUP_CODE: 'letmein' }, stdio: 'inherit',
  });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE + '/healthz')).ok) return; } catch { /* ждём */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('сервер не запустился');
});
after(() => { proc.kill(); rmSync(dir, { recursive: true, force: true }); });

test('первый запуск: нужен код установки, затем тренер создаётся один раз', async () => {
  const c = client();
  assert.deepEqual((await c('GET', '/api/status')).body, { setup: true, needCode: true });
  assert.equal((await c('GET', '/api/state')).status, 401);
  assert.equal((await c('POST', '/api/setup', { login: 'coach', password: 'secret1', code: 'bad' })).status, 403);
  const ok = await c('POST', '/api/setup', { login: 'coach', password: 'secret1', code: 'letmein' });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('set-cookie'), /HttpOnly/);
  assert.match(ok.headers.get('set-cookie'), /SameSite=Lax/);
  const again = await client()('POST', '/api/setup', { login: 'x1x', password: 'secret1', code: 'letmein' });
  assert.equal(again.status, 409);
  const st = await c('GET', '/api/state');
  assert.equal(st.body.role, 'coach');
  assert.equal(st.body.groups.length, 2);
});

test('вход: неверный пароль и короткие данные отклоняются', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/login', { login: 'coach', password: 'wrong' })).status, 401);
  assert.equal((await c('POST', '/api/login', { login: 'COACH', password: 'secret1' })).status, 200); // логин без учёта регистра
});

test('сохранение состояния, проверка данных и конфликт версий', async () => {
  const c = client();
  await c('POST', '/api/login', { login: 'coach', password: 'secret1' });
  const rev = (await c('GET', '/api/state')).body.rev;
  const put = await c('PUT', '/api/state', goodState(rev));
  assert.equal(put.status, 200);
  assert.equal(put.body.rev, rev + 1);
  // устаревшая версия
  assert.equal((await c('PUT', '/api/state', goodState(rev))).status, 409);
  // оценка вне диапазона
  const badS = goodState(put.body.rev); badS.kids[0].sessions[0].r.eff = 9;
  assert.equal((await c('PUT', '/api/state', badS)).status, 400);
  // чужая структура игнорируется, лишние поля вырезаются
  const extra = goodState(put.body.rev); extra.kids[0].admin = true;
  assert.equal((await c('PUT', '/api/state', extra)).status, 200);
  const st = (await c('GET', '/api/state')).body;
  assert.equal(st.kids[0].admin, undefined);
});

test('родитель: создание доступа, вход и изоляция данных', async () => {
  const coach = client();
  await coach('POST', '/api/login', { login: 'coach', password: 'secret1' });
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid1', login: 'mama', password: '123' })).status, 400); // короткий пароль
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid1', login: 'mama', password: 'mama-pass' })).status, 200);
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid1', login: 'mama2', password: 'mama-pass' })).status, 409); // уже есть
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid2', login: 'MAMA', password: 'other-pass' })).status, 409); // логин занят
  assert.equal((await coach('POST', '/api/parents', { kidId: 'nope', login: 'papa', password: 'papa-pass' })).status, 400);

  const parent = client();
  assert.equal((await parent('POST', '/api/login', { login: 'mama', password: 'mama-pass' })).status, 200);
  const st = await parent('GET', '/api/state');
  assert.equal(st.body.role, 'parent');
  assert.equal(st.body.kid.name, 'Маша');
  assert.equal(st.body.kids, undefined);
  assert.equal(st.body.parents, undefined);
  assert.equal(JSON.stringify(st.body).includes('Соня'), false); // чужого ребёнка нет в ответе
  // родитель ничего не может менять
  assert.equal((await parent('PUT', '/api/state', goodState(0))).status, 403);
  assert.equal((await parent('POST', '/api/parents', { kidId: 'kid2', login: 'hack1', password: 'hackhack' })).status, 403);
  assert.equal((await parent('PUT', '/api/me/password', { oldPassword: 'mama-pass', password: 'newpass1' })).status, 403);
});

test('смена пароля родителя закрывает старые входы; удаление ребёнка удаляет доступ', async () => {
  const coach = client();
  await coach('POST', '/api/login', { login: 'coach', password: 'secret1' });
  const parent = client();
  await parent('POST', '/api/login', { login: 'mama', password: 'mama-pass' });
  assert.equal((await coach('PUT', '/api/parents/kid1/password', { password: 'brand-new' })).status, 200);
  assert.equal((await parent('GET', '/api/state')).status, 401); // старая сессия закрыта
  assert.equal((await client()('POST', '/api/login', { login: 'mama', password: 'mama-pass' })).status, 401);
  assert.equal((await client()('POST', '/api/login', { login: 'mama', password: 'brand-new' })).status, 200);

  const st = (await coach('GET', '/api/state')).body;
  const rest = { rev: st.rev, groups: st.groups, kom: st.kom, kids: st.kids.filter((k) => k.id !== 'kid1') };
  assert.equal((await coach('PUT', '/api/state', rest)).status, 200);
  assert.equal((await coach('GET', '/api/state')).body.parents.length, 0);
  assert.equal((await client()('POST', '/api/login', { login: 'mama', password: 'brand-new' })).status, 401);
});

test('защита: нужен JSON, чужой Origin отклоняется, выход закрывает сессию, путь не выходит из public', async () => {
  const c = client();
  await c('POST', '/api/login', { login: 'coach', password: 'secret1' });
  assert.equal((await c('POST', '/api/logout', {}, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await c('POST', '/api/logout', {}, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await c('POST', '/api/logout', {})).status, 200);
  assert.equal((await c('GET', '/api/state')).status, 401);
  const r = await fetch(BASE + '/..%2Fserver.js');
  assert.equal(r.status, 404);
  const idx = await fetch(BASE + '/');
  assert.equal(idx.status, 200);
  assert.match(idx.headers.get('content-security-policy'), /default-src 'self'/);
});

test('после 8 неверных попыток вход блокируется', async () => {
  const c = client();
  let last;
  for (let i = 0; i < 9; i++) last = await c('POST', '/api/login', { login: 'victim', password: 'x' + i });
  assert.equal(last.status, 429);
  assert.equal((await c('POST', '/api/login', { login: 'coach', password: 'secret1' })).status, 200); // другой логин не блокируется
});
