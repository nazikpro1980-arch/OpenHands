import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
let proc, dir;
// TEST_DATABASE_URL=postgres://… — те же тесты на PostgreSQL (в отдельной схеме, которая потом удаляется)
const PG = process.env.TEST_DATABASE_URL || '';
const SCHEMA = 'gymtest_' + process.pid;
const pgUrl = () => {
  const u = new URL(PG);
  u.searchParams.set('options', `-c search_path=${SCHEMA}`);
  return u.toString();
};
async function pgAdmin(fn) {
  const pg = createRequire(import.meta.url)('pg');
  const c = new pg.Client({ connectionString: PG });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
}
// прямой запрос в базу сервера — для проверок, которых нет в API
async function sql(text, ...params) {
  if (PG) {
    let i = 0;
    return pgAdmin(async (c) => {
      await c.query(`SET search_path=${SCHEMA}`);
      return (await c.query(text.replace(/\?/g, () => '$' + ++i), params)).rows;
    });
  }
  const sqlite = new DatabaseSync(join(dir, 'gym.db'));
  try { return sqlite.prepare(text).all(...params); } finally { sqlite.close(); }
}
const serverEnv = (extra = {}) => ({
  ...process.env, PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: dir, SETUP_CODE: 'letmein',
  DATABASE_URL: PG ? pgUrl() : '', ...extra,
});
async function startServer() {
  proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(root, 'server.js')], {
    env: serverEnv(), stdio: 'inherit',
  });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(BASE + '/healthz')).ok) return; } catch { /* ждём */ }
    if (proc.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('сервер не запустился');
}
async function stopServer() {
  if (proc.exitCode === null && !proc.signalCode) await new Promise(resolve => { proc.once('exit', resolve); proc.kill(); });
}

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
  if (PG) await pgAdmin((c) => c.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE; CREATE SCHEMA ${SCHEMA}`));
  await startServer();
});
after(async () => {
  await stopServer();
  if (PG) await pgAdmin((c) => c.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`));
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
});

test('первый запуск: нужен код установки, затем тренер создаётся один раз', async () => {
  const c = client();
  assert.deepEqual((await c('GET', '/api/status')).body, { setup: true, needCode: true });
  assert.equal((await c('GET', '/api/state')).status, 401);
  assert.equal((await c('POST', '/api/setup', { login: 'coach', password: 'coach-secret1', code: 'bad' })).status, 403);
  const ok = await c('POST', '/api/setup', { login: 'coach', password: 'coach-secret1', code: 'letmein' });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('set-cookie'), /HttpOnly/);
  assert.match(ok.headers.get('set-cookie'), /SameSite=Strict/);
  const again = await client()('POST', '/api/setup', { login: 'x1x', password: 'coach-secret1', code: 'letmein' });
  assert.equal(again.status, 409);
  const st = await c('GET', '/api/state');
  assert.equal(st.body.role, 'coach');
  assert.equal(st.body.groups.length, 2);
});

test('вход: неверный пароль и короткие данные отклоняются', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/login', { login: 'coach', password: 'wrong' })).status, 401);
  assert.equal((await c('POST', '/api/login', { login: 'COACH', password: 'coach-secret1' })).status, 200); // логин без учёта регистра
});

test('сохранение состояния, проверка данных и конфликт версий', async () => {
  const c = client();
  await c('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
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

test('звёзды можно ставить по одному пункту, добавлять позже и убирать', async () => {
  const c = client();
  await c('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  let st = (await c('GET', '/api/state')).body;
  st.kids[0].sessions = [{ date: '2026-12-05', present: true, r: { toes: 4 }, note: '' }];
  assert.equal((await c('PUT', '/api/state', st)).status, 200);
  st = (await c('GET', '/api/state')).body;
  assert.deepEqual(st.kids[0].sessions[0].r, { toes: 4 });
  st.kids[0].sessions[0].r = { toes: 4, eff: 5, tech: 3 };
  assert.equal((await c('PUT', '/api/state', st)).status, 200);
  st = (await c('GET', '/api/state')).body;
  assert.deepEqual(st.kids[0].sessions[0].r, { eff: 5, toes: 4, tech: 3 });
  st.kids[0].sessions[0].r = {};
  assert.equal((await c('PUT', '/api/state', st)).status, 200);
  st = (await c('GET', '/api/state')).body;
  assert.deepEqual(st.kids[0].sessions[0], { date: '2026-12-05', present: true, r: {}, note: '', photos: [] });
});

test('журнал действий: всё записывается, читать может только главный тренер', async () => {
  const boss = client(), stranger = client();
  assert.equal((await stranger('POST', '/api/login', { login: 'coach', password: 'wrong-pass1' })).status, 401);
  await boss('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const st = (await boss('GET', '/api/state')).body;
  st.kids[0].sessions.push({ date: '2026-12-06', present: true, r: { toes: 5 }, note: '' });
  assert.equal((await boss('PUT', '/api/state', st)).status, 200);
  assert.equal((await stranger('GET', '/api/audit')).status, 401);
  const { rows } = (await boss('GET', '/api/audit')).body;
  const fail = rows.find((r) => r.action === 'Вход' && r.status === 401);
  assert.ok(fail && fail.who === 'coach' && fail.ip);
  const edit = rows.find((r) => r.action === 'Изменение дневника' && r.status === 200);
  assert.match(edit.detail, /2026-12-06 — Носочки 5★/);
  assert.equal(edit.who, 'coach');
  // через сайт журнал нельзя ни изменить, ни удалить
  assert.equal((await boss('DELETE', '/api/audit')).status, 404);
  assert.equal((await boss('PUT', '/api/audit', {})).status, 404);
});

test('родитель: создание доступа, вход и изоляция данных', async () => {
  const coach = client();
  await coach('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid1', login: 'mama', password: 'korotko' })).status, 400); // короткий пароль
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid1', login: 'mama', password: 'mama-pass1' })).status, 200);
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid1', login: 'mama2', password: 'mama-pass1' })).status, 409); // уже есть
  assert.equal((await coach('POST', '/api/parents', { kidId: 'kid2', login: 'MAMA', password: 'other-pass1' })).status, 409); // логин занят
  assert.equal((await coach('POST', '/api/parents', { kidId: 'nope', login: 'papa', password: 'papa-pass1' })).status, 400);

  // вход разделён на две страницы: роль из формы должна совпасть с ролью аккаунта
  const wrongPage = client();
  assert.equal((await wrongPage('POST', '/api/login', { login: 'mama', password: 'mama-pass1', role: 'coach' })).status, 403);
  assert.equal((await wrongPage('GET', '/api/state')).status, 401); // сессия не выдана
  assert.equal((await wrongPage('POST', '/api/login', { login: 'coach', password: 'coach-secret1', role: 'parent' })).status, 403);

  const parent = client();
  assert.equal((await parent('POST', '/api/login', { login: 'mama', password: 'mama-pass1', role: 'parent' })).status, 200);
  const st = await parent('GET', '/api/state');
  assert.equal(st.body.role, 'parent');
  assert.equal(st.body.kid.name, 'Маша');
  assert.equal(st.body.kids, undefined);
  assert.equal(st.body.parents, undefined);
  assert.equal(JSON.stringify(st.body).includes('Соня'), false); // чужого ребёнка нет в ответе
  // родитель меняет только собственный пароль
  assert.equal((await parent('PUT', '/api/state', goodState(0))).status, 403);
  assert.equal((await parent('POST', '/api/parents', { kidId: 'kid2', login: 'hack1', password: 'hackhack1' })).status, 403);
  assert.equal((await parent('PUT', '/api/me/password', { oldPassword: 'wrong', password: 'newpass12' })).status, 403);
});

test('смена пароля родителя закрывает старые входы; удаление ребёнка удаляет доступ', async () => {
  const coach = client();
  await coach('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const parent = client();
  await parent('POST', '/api/login', { login: 'mama', password: 'mama-pass1' });
  assert.equal((await coach('PUT', '/api/parents/kid1/password', { password: 'brand-new1' })).status, 200);
  assert.equal((await parent('GET', '/api/state')).status, 401); // старая сессия закрыта
  assert.equal((await client()('POST', '/api/login', { login: 'mama', password: 'mama-pass1' })).status, 401);
  assert.equal((await client()('POST', '/api/login', { login: 'mama', password: 'brand-new1' })).status, 200);

  const st = (await coach('GET', '/api/state')).body;
  const rest = { rev: st.rev, groups: st.groups, kom: st.kom, kids: st.kids.filter((k) => k.id !== 'kid1') };
  assert.equal((await coach('PUT', '/api/state', rest)).status, 200);
  assert.equal((await coach('GET', '/api/state')).body.parents.length, 0);
  assert.equal((await client()('POST', '/api/login', { login: 'mama', password: 'brand-new1' })).status, 401);
});

test('защита: нужен JSON, чужой Origin отклоняется, выход закрывает сессию, путь не выходит из public', async () => {
  const c = client();
  await c('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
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
  assert.equal((await c('POST', '/api/login', { login: 'coach', password: 'coach-secret1' })).status, 200); // другой логин не блокируется
});

// ---------- данные ребёнка и фото ----------
const fakeJpeg = () => 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 6, 69, 120, 105, 102, 0xff, 0xda, 0, 2]), Buffer.alloc(300, 7), Buffer.from([255,217])]).toString('base64');
async function rawGet(url, sid) {
  const r = await fetch(BASE + url, { headers: sid ? { Cookie: sid } : {} });
  return { status: r.status, type: r.headers.get('content-type'), len: (await r.arrayBuffer()).byteLength };
}

test('данные ребёнка: дата рождения, родитель, телефон проверяются', async () => {
  const c = client();
  await c('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const st = (await c('GET', '/api/state')).body;
  const mk = (patch) => ({ rev: st.rev, groups: st.groups, kom: st.kom, kids: [{ id: 'kidx', name: 'Лена', gid: null, sessions: [], ...patch }] });
  const ok = await c('PUT', '/api/state', mk({ birth: '2016-05-04', parent: 'Анна', phone: '+49 (170) 123-45' }));
  assert.equal(ok.status, 200);
  const back = (await c('GET', '/api/state')).body.kids[0];
  assert.deepEqual([back.birth, back.parent, back.phone], ['2016-05-04', 'Анна', '+49 (170) 123-45']);
  const rev = ok.body.rev;
  assert.equal((await c('PUT', '/api/state', { ...mk({ phone: 'abc; drop table' }), rev })).status, 400);
  assert.equal((await c('PUT', '/api/state', { ...mk({ birth: '2999-01-01' }), rev })).status, 400);
  assert.equal((await c('PUT', '/api/state', { ...mk({ birth: '2016-02-31' }), rev })).status, 400);
  assert.equal((await c('PUT', '/api/state', { ...mk({ parent: 'x'.repeat(61) }), rev })).status, 400);
});

test('фото: загрузка, доступ родителю только к своему ребёнку, фото привязываются к тренировке', async () => {
  const coach = client();
  await coach('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  let st = (await coach('GET', '/api/state')).body;
  // два ребёнка и доступ родителю первого
  const put = await coach('PUT', '/api/state', {
    rev: st.rev, groups: st.groups, kom: {},
    kids: [{ id: 'ka', name: 'Аня', gid: null, sessions: [] }, { id: 'kb', name: 'Белла', gid: null, sessions: [] }],
  });
  assert.equal(put.status, 200);
  assert.equal((await coach('POST', '/api/parents', { kidId: 'ka', login: 'mamaA', password: 'pass-aaa1' })).status, 200);

  const allow = (kidId, value=true) => ({kidId,allow:value,notice:'photos-1'});
  const consent = '/api/me/photos';
  const picture = {kidId:'ka',data:fakeJpeg()};
  assert.equal((await coach('POST','/api/photos',picture)).status,403);
  assert.equal((await coach('PUT',consent,allow('ka'))).status,403);
  const family = client();
  await family('POST','/api/login',{login:'mamaA',password:'pass-aaa1'});
  assert.equal((await family('PUT',consent,allow('kb'))).status,400);
  assert.equal((await family('PUT',consent,allow('ka'))).status,200);
  await coach('POST','/api/parents',{kidId:'kb',login:'mamaB',password:'pass-bbb1'});
  const familyB = client();
  await familyB('POST','/api/login',{login:'mamaB',password:'pass-bbb1'});
  assert.equal((await familyB('PUT',consent,allow('kb'))).status,200);
  // загрузка: только JPEG, только для существующего ребёнка
  assert.equal((await coach('POST', '/api/photos', { kidId: 'ka', data: 'data:image/png;base64,AAAA' })).status, 400);
  assert.equal((await coach('POST', '/api/photos', { kidId: 'nope', data: fakeJpeg() })).status, 400);
  const notJpeg = 'data:image/jpeg;base64,' + Buffer.alloc(300, 1).toString('base64');
  assert.equal((await coach('POST', '/api/photos', { kidId: 'ka', data: notJpeg })).status, 400);
  const pa = (await coach('POST', '/api/photos', { kidId: 'ka', data: fakeJpeg() })).body.id;
  const pb = (await coach('POST', '/api/photos', { kidId: 'kb', data: fakeJpeg() })).body.id;
  assert.match(pa, /^[a-f0-9]{32}$/);

  // привязка к тренировке и аватару; чужие/выдуманные id вырезаются
  const s2 = (await coach('GET', '/api/state')).body;
  const withPhotos = {
    rev: s2.rev, groups: s2.groups, kom: {},
    kids: [
      { id: 'ka', name: 'Аня', gid: null, avatar: pa, sessions: [{ date: '2026-12-02', present: true, r: crit(4), note: '', photos: [pa, pb, 'f'.repeat(32), 'bad'] }] },
      { id: 'kb', name: 'Белла', gid: null, sessions: [] },
    ],
  };
  assert.equal((await coach('PUT', '/api/state', withPhotos)).status, 200);
  const saved = (await coach('GET', '/api/state')).body.kids[0];
  assert.equal(saved.avatar, pa);
  assert.deepEqual(saved.sessions[0].photos, [pa]); // чужое фото pb и выдуманные не попали

  // доступ к файлам
  const parent = client(); await parent('POST', '/api/login', { login: 'mamaA', password: 'pass-aaa1' });
  assert.equal((await parent('GET', '/api/audit')).status, 403);
  const sid = (await (async () => {
    const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: 'mamaA', password: 'pass-aaa1' }) });
    return r.headers.get('set-cookie').split(';')[0];
  })());
  const own = await rawGet('/api/photos/' + pa, sid);
  assert.deepEqual([own.status, own.type], [200, 'image/jpeg']);
  const jpeg = await fetch(BASE + '/api/photos/' + pa, { headers: { Cookie: sid } });
  assert.equal(Buffer.from(await jpeg.arrayBuffer()).includes('Exif'), false);
  assert.match(jpeg.headers.get('cache-control'), /no-store/);
  assert.equal((await rawGet('/api/photos/' + pb, sid)).status, 404); // чужого ребёнка
  assert.equal((await rawGet('/api/photos/' + pa)).status, 401); // без входа
  // родитель не может загружать
  assert.equal((await parent('POST', '/api/photos', { kidId: 'ka', data: fakeJpeg() })).status, 403);
  // родитель видит свои фото в состоянии
  const ps = (await parent('GET', '/api/state')).body;
  assert.equal(ps.storedPhotos,true);
  assert.equal(ps.kid.sessions[0].photos[0], pa);
  assert.equal((await family('PUT',consent,allow('ka',false))).status,200);
  assert.equal((await family('GET','/api/state')).body.storedPhotos,false);
  assert.equal((await rawGet('/api/photos/'+pa,sid)).status,404);
  assert.equal((await coach('POST','/api/photos',picture)).status,403);
  assert.equal((await family('PUT',consent,allow('ka'))).status,200);
  assert.equal((await rawGet('/api/photos/'+pa,sid)).status,404);
});

// ---------- мессенджер ----------
test('чат: родитель пишет тренеру, счётчики непрочитанных, изоляция переписок', async () => {
  const coach = client();
  await coach('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const st = (await coach('GET', '/api/state')).body;
  assert.equal((await coach('PUT', '/api/state', {
    rev: st.rev, groups: st.groups, kom: {},
    kids: [{ id: 'ca', name: 'Аня', gid: null, sessions: [] }, { id: 'cb', name: 'Белла', gid: null, sessions: [] }, { id: 'cc', name: 'Вера', gid: null, sessions: [] }],
  })).status, 200);
  await coach('POST', '/api/parents', { kidId: 'ca', login: 'chatA', password: 'pass-aaa1' });
  await coach('POST', '/api/parents', { kidId: 'cb', login: 'chatB', password: 'pass-bbb1' });
  const pa = client(), pb = client();
  await pa('POST', '/api/login', { login: 'chatA', password: 'pass-aaa1' });
  await pb('POST', '/api/login', { login: 'chatB', password: 'pass-bbb1' });

  assert.equal((await client()('GET', '/api/chat/summary')).status, 401);
  assert.equal((await pa('POST', '/api/chat/ca', { body: '   ' })).status, 400);
  assert.equal((await pa('POST', '/api/chat/ca', { body: 'x'.repeat(1001) })).status, 400);
  assert.equal((await pa('POST', '/api/chat/cb', { body: 'в чужую переписку' })).status, 404); // чужой ребёнок
  assert.equal((await pa('GET', '/api/chat/cb')).status, 404);

  assert.equal((await pa('POST', '/api/chat/ca', { body: 'Здравствуйте! Завтра придём позже.' })).status, 200);
  await pa('POST', '/api/chat/ca', { body: 'Спасибо!' });
  await pb('POST', '/api/chat/cb', { body: '<b>привет</b>' });

  let sum = (await coach('GET', '/api/chat/summary')).body;
  assert.equal(sum.unread, 3);
  assert.equal(sum.threads.find((t) => t.kidId === 'ca').unread, 2);
  assert.equal((await pa('GET', '/api/chat/summary')).body.unread, 0); // у родителя своё

  // тренер открывает переписку Ани: видит сообщения, помечает прочитанными
  const thread = (await coach('GET', '/api/chat/ca')).body.messages;
  assert.deepEqual(thread.map((x) => x.from), ['parent', 'parent']);
  assert.equal(thread[0].read, false);
  assert.equal((await coach('POST', '/api/chat/ca/read', {})).status, 200);
  sum = (await coach('GET', '/api/chat/summary')).body;
  assert.equal(sum.unread, 1); // осталась только Белла
  assert.equal((await pa('GET', '/api/chat/ca')).body.messages[0].read, true); // родитель видит «прочитано»

  // ответ тренера: родитель видит непрочитанное; чужому родителю не виден
  assert.equal((await coach('POST', '/api/chat/ca', { body: 'Хорошо, ждём.' })).status, 200);
  assert.equal((await pa('GET', '/api/chat/summary')).body.unread, 1);
  assert.equal((await pb('GET', '/api/chat/summary')).body.unread, 0);
  await pa('POST', '/api/chat/ca/read', {});
  assert.equal((await pa('GET', '/api/chat/summary')).body.unread, 0);

  // инкрементальная загрузка
  const lastId = thread[1].id;
  assert.deepEqual((await coach('GET', '/api/chat/ca?after=' + lastId)).body.messages.map((x) => x.body), ['Хорошо, ждём.']);

  // тренер не пишет ребёнку без доступа родителя и несуществующему
  assert.equal((await coach('POST', '/api/chat/cc', { body: 'привет' })).status, 409);
  assert.equal((await coach('POST', '/api/chat/zzzz', { body: 'привет' })).status, 400);
});

test('обычный тренер работает только со своей группой', async () => {
  const boss = client();
  await boss('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  await boss('POST', '/api/coaches', { login: 'lena', password: 'lena-pass123' });
  let st = (await boss('GET', '/api/state')).body;
  const mine = 'glena001', other = 'gother01';
  assert.equal((await boss('PUT', '/api/state', {
    rev: st.rev, kom: {},
    groups: [...st.groups, { id: mine, name: 'Лены', coaches: ['lena'] }, { id: other, name: 'Чужая' }],
    kids: [...st.kids, { id: 'lk', name: 'Лиза', gid: mine, sessions: [] }, { id: 'ok', name: 'Оля', gid: other, sessions: [] }],
  })).status, 200);

  const lena = client();
  await lena('POST', '/api/login', { login: 'lena', password: 'lena-pass123' });
  const ls = (await lena('GET', '/api/state')).body;
  assert.deepEqual(ls.groups.map((g) => g.id), [mine]); // чужих групп не видно
  assert.deepEqual(ls.kids.map((k) => k.id), ['lk']);

  // ставит оценки и добавляет ребёнка в свою группу
  assert.equal((await lena('PUT', '/api/state', {
    rev: ls.rev, groups: ls.groups, kom: { [mine + '|2026-12']: 'lk' },
    kids: [{ ...ls.kids[0], sessions: [{ date: '2026-12-01', present: true, r: { eff: 5, toes: 5, tech: 4, conc: 4 } }] },
      { id: 'nk', name: 'Ника', gid: mine, sessions: [] }],
  })).status, 200);

  // чужая группа и чужой ребёнок уцелели, хотя их не было в запросе
  st = (await boss('GET', '/api/state')).body;
  assert.equal(st.groups.some((g) => g.id === other), true);
  assert.equal(st.kids.some((k) => k.id === 'ok'), true);
  assert.equal(st.kids.find((k) => k.id === 'nk').gid, mine);
  assert.equal(st.kids.find((k) => k.id === 'lk').sessions.length, 1);

  // группы не создаёт, не переименовывает и не удаляет
  const ls2 = (await lena('GET', '/api/state')).body;
  assert.equal((await lena('PUT', '/api/state', {
    rev: ls2.rev, kom: {}, kids: ls2.kids,
    groups: [{ ...ls2.groups[0], name: 'Переименовал' }, { id: 'gnew1234', name: 'Моя новая' }],
  })).status, 200);
  st = (await boss('GET', '/api/state')).body;
  assert.equal(st.groups.find((g) => g.id === mine).name, 'Лены');
  assert.equal(st.groups.some((g) => g.name === 'Моя новая'), false);

  // ребёнка в чужую группу или без группы не заводит
  const ls3 = (await lena('GET', '/api/state')).body;
  assert.equal((await lena('PUT', '/api/state', {
    rev: ls3.rev, groups: ls3.groups, kom: {}, kids: [...ls3.kids, { id: 'bad1', name: 'Чужая', gid: null, sessions: [] }],
  })).status, 403);

  // доступ родителю выдаёт только главный тренер
  assert.equal((await lena('POST', '/api/parents', { kidId: 'lk', login: 'mamaL', password: 'pass-lll1' })).status, 403);
  assert.equal((await lena('POST', '/api/parents', { kidId: 'ok', login: 'mamaO', password: 'pass-ooo1' })).status, 403);
  assert.equal((await lena('DELETE', '/api/parents/ok')).status, 403);

  // уборка
  await boss('DELETE', '/api/coaches/lena');
  const cur = (await boss('GET', '/api/state')).body;
  await boss('PUT', '/api/state', {
    rev: cur.rev, kom: {}, groups: cur.groups.filter((g) => ![mine, other].includes(g.id)),
    kids: cur.kids.filter((k) => !['lk', 'nk', 'ok'].includes(k.id)),
  });
});

test('чат: в группе несколько тренеров — родитель выбирает, кому писать', async () => {
  const boss = client();
  await boss('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  await boss('POST', '/api/coaches', { login: 'sasha', password: 'sasha-pass123' });
  await boss('POST', '/api/coaches', { login: 'eva1', password: 'eva1-pass123' });
  const st = (await boss('GET', '/api/state')).body;
  const gid = st.groups[0].id;
  const groups = st.groups.map((g) => (g.id === gid ? { ...g, coaches: ['sasha', 'coach'] } : g));
  const kids = [...st.kids, { id: 'da', name: 'Даша', gid, sessions: [] }];
  assert.equal((await boss('PUT', '/api/state', { rev: st.rev, groups, kom: st.kom, kids })).status, 200);
  assert.equal((await boss('POST', '/api/parents', { kidId: 'da', login: 'chatD', password: 'pass-ddd1' })).status, 200);
  const sasha = client(), eva = client(), pd = client();
  await sasha('POST', '/api/login', { login: 'sasha', password: 'sasha-pass123' });
  await eva('POST', '/api/login', { login: 'eva1', password: 'eva1-pass123' });
  await pd('POST', '/api/login', { login: 'chatD', password: 'pass-ddd1' });

  // с двумя тренерами адресата нужно указать; чужого и несуществующего нельзя
  assert.equal((await pd('POST', '/api/chat/da', { body: 'кому?' })).status, 400);
  assert.equal((await pd('GET', '/api/chat/da')).status, 400);
  assert.equal((await pd('POST', '/api/chat/da', { body: 'призраку', to: 'ghost' })).status, 404);
  assert.equal((await pd('POST', '/api/chat/da', { body: 'Саша, привет!', to: 'sasha' })).status, 200);

  // родитель видит по ветке на каждого тренера группы
  let ps = (await pd('GET', '/api/chat/summary')).body;
  assert.deepEqual(ps.threads.map((t) => t.to).sort(), ['coach', 'sasha']);
  assert.equal(ps.threads.find((t) => t.to === 'sasha').last.body, 'Саша, привет!');
  assert.deepEqual((await pd('GET', '/api/chat/da?to=coach')).body.messages, []);

  // сообщение видит только выбранный тренер
  const dasha = async (c) => (await c('GET', '/api/chat/summary')).body.threads.filter((t) => t.kidId === 'da');
  assert.equal((await dasha(sasha))[0].unread, 1);
  assert.deepEqual(await dasha(boss), []);
  assert.equal((await boss('GET', '/api/chat/da?to=sasha')).status, 403);
  assert.deepEqual(await dasha(eva), []);
  assert.equal((await eva('GET', '/api/chat/da?to=sasha')).status, 403);
  assert.equal((await eva('POST', '/api/chat/da', { body: 'влезаю', to: 'sasha' })).status, 403);

  // тренер без указания ветки попадает в свою; ответ подписан его логином
  const mine = (await sasha('GET', '/api/chat/da')).body;
  assert.equal(mine.to, 'sasha');
  assert.equal(mine.messages.length, 1);
  assert.equal((await sasha('POST', '/api/chat/da', { body: 'Привет, Даша!' })).status, 200);
  const reply = (await pd('GET', '/api/chat/da?to=sasha')).body.messages.at(-1);
  assert.equal(reply.from, 'coach'); assert.equal(reply.by, 'sasha');
  ps = (await pd('GET', '/api/chat/summary')).body;
  assert.equal(ps.threads.find((t) => t.to === 'sasha').unread, 1);
  assert.equal(ps.threads.find((t) => t.to === 'coach').unread, 0); // у другого тренера тихо

  // уборка: тесты делят одну базу
  await boss('DELETE', '/api/coaches/sasha'); await boss('DELETE', '/api/coaches/eva1');
  const cur = (await boss('GET', '/api/state')).body;
  await boss('PUT', '/api/state', { rev: cur.rev, groups: cur.groups, kom: cur.kom, kids: cur.kids.filter((k) => k.id !== 'da') });
});

test('чат: переписка удаляется вместе с ребёнком, частота сообщений ограничена', async () => {
  const coach = client();
  await coach('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const pb = client();
  await pb('POST', '/api/login', { login: 'chatB', password: 'pass-bbb1' });
  let last;
  for (let i = 0; i < 21; i++) last = await pb('POST', '/api/chat/cb', { body: 'спам ' + i });
  assert.equal(last.status, 429);
  const st = (await coach('GET', '/api/state')).body;
  assert.equal((await coach('PUT', '/api/state', { rev: st.rev, groups: st.groups, kom: {}, kids: st.kids.filter((k) => k.id !== 'cb') })).status, 200);
  assert.equal((await coach('GET', '/api/chat/summary')).body.threads.some((t) => t.kidId === 'cb'), false);
});

test('главный тренер выдаёт доступы другим тренерам', async () => {
  const boss = client();
  await boss('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const st = (await boss('GET', '/api/state')).body;
  assert.equal(st.admin, true);
  assert.deepEqual(st.coaches, [{ login: 'coach', admin: true, pending: false }]);

  assert.equal((await boss('POST', '/api/coaches', { login: 'ab', password: 'coach-secret1' })).status, 400);
  assert.equal((await boss('POST', '/api/coaches', { login: 'anna', password: '123' })).status, 400);
  assert.equal((await boss('POST', '/api/coaches', { login: 'anna', password: 'anna-pass123' })).status, 200);
  assert.equal((await boss('POST', '/api/coaches', { login: 'ANNA', password: 'anna-pass123' })).status, 409);

  const anna = client();
  assert.equal((await anna('POST', '/api/login', { login: 'anna', password: 'anna-pass123' })).status, 200);
  const as = (await anna('GET', '/api/state')).body;
  assert.equal(as.role, 'coach'); assert.equal(as.admin, false); assert.equal(as.coaches, undefined);
  assert.equal((await anna('PUT', '/api/state', { rev: as.rev, groups: as.groups, kom: as.kom, kids: as.kids })).status, 200); // работает с данными
  assert.equal((await anna('POST', '/api/coaches', { login: 'bob1', password: 'coach-secret1' })).status, 403);
  assert.equal((await anna('DELETE', '/api/coaches/coach')).status, 403);
  assert.equal((await anna('PUT', '/api/coaches/coach/password', { password: 'hacked1234' })).status, 403);

  assert.equal((await boss('DELETE', '/api/coaches/coach')).status, 403); // себя и главного удалить нельзя
  assert.equal((await boss('PUT', '/api/coaches/anna/password', { password: 'new-pass1234' })).status, 200);
  assert.equal((await anna('GET', '/api/state')).status, 401); // старый вход закрыт
  assert.equal((await client()('POST', '/api/login', { login: 'anna', password: 'anna-pass123' })).status, 401);
  assert.equal((await client()('POST', '/api/login', { login: 'anna', password: 'new-pass1234' })).status, 200);

  assert.equal((await boss('DELETE', '/api/coaches/anna')).status, 200);
  assert.equal((await client()('POST', '/api/login', { login: 'anna', password: 'new-pass1234' })).status, 401);
  assert.equal((await boss('DELETE', '/api/coaches/anna')).status, 404);
});

test('тренеры групп: назначает главный, остальные не меняют, удаление тренера чистит группы', async () => {
  const boss = client();
  await boss('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  await boss('POST', '/api/coaches', { login: 'dina', password: 'dina-pass123' });
  let st = (await boss('GET', '/api/state')).body;
  const gs = st.groups.map((g, i) => (i === 0 ? { ...g, coaches: ['DINA', 'coach', 'ghost', 5] } : g));
  assert.equal((await boss('PUT', '/api/state', { rev: st.rev, groups: gs, kom: st.kom, kids: st.kids })).status, 200);
  st = (await boss('GET', '/api/state')).body;
  assert.deepEqual(st.groups[0].coaches, ['dina', 'coach']); // только существующие, с правильным регистром

  const dina = client();
  await dina('POST', '/api/login', { login: 'dina', password: 'dina-pass123' });
  let ds = (await dina('GET', '/api/state')).body;
  assert.deepEqual(ds.groups[0].coaches, ['dina', 'coach']);
  const hack = ds.groups.map((g) => ({ ...g, coaches: [] }));
  assert.equal((await dina('PUT', '/api/state', { rev: ds.rev, groups: hack, kom: ds.kom, kids: ds.kids })).status, 200);
  assert.deepEqual((await boss('GET', '/api/state')).body.groups[0].coaches, ['dina', 'coach']); // не изменилось

  assert.equal((await boss('DELETE', '/api/coaches/dina')).status, 200);
  assert.deepEqual((await boss('GET', '/api/state')).body.groups[0].coaches, ['coach']);
});

test('пароли не хранятся в обратимом виде и не отдаются тренеру', async () => {
  const boss = client();
  await boss('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const st = (await boss('GET', '/api/state')).body;
  const kid = st.kids[0];
  if (st.parents.some((p) => p.kidId === kid.id)) await boss('DELETE', '/api/parents/' + kid.id);
  assert.equal((await boss('POST', '/api/parents', { kidId: kid.id, login: 'viewpar', password: 'view-pass1' })).status, 200);
  assert.equal((await boss('POST', '/api/coaches', { login: 'seeme', password: 'see-pass123' })).status, 200);

  const s2 = (await boss('GET', '/api/state')).body;
  assert.equal(s2.parents.find((p) => p.kidId === kid.id).password, undefined);
  assert.equal(s2.coaches.find((c) => c.login === 'seeme').password, undefined);
  assert.equal(JSON.stringify(s2).includes('view-pass1'), false); // пароля нет нигде в ответе

  const other = client();
  await other('POST', '/api/login', { login: 'seeme', password: 'see-pass123' });
  assert.equal((await other('GET', '/api/state')).body.coaches, undefined); // обычный тренер списка тренеров не видит
  assert.equal((await boss('DELETE', '/api/coaches/seeme')).status, 200);
  await boss('DELETE', '/api/parents/' + kid.id);
});

test('пароли: длина по роли, не как логин, не из словаря', async () => {
  const boss = client();
  await boss('POST', '/api/login', { login: 'coach', password: 'coach-secret1' });
  const kid = (await boss('GET', '/api/state')).body.kids[0];
  const parent = (pw) => boss('POST', '/api/parents', { kidId: kid.id, login: 'pwtest', password: pw });
  assert.equal((await parent('korotko')).status, 400); // родителю нужно 8
  assert.equal((await parent('password')).status, 400); // словарный
  assert.equal((await parent('11111111')).status, 400); // одинаковые символы
  assert.equal((await parent('12345678')).status, 400); // подряд идущие цифры
  assert.equal((await parent('pwtest')).status, 400); // совпадает с логином
  assert.equal((await parent('horoshiy-parol')).status, 200);
  await boss('DELETE', '/api/parents/' + kid.id);

  const coach = (pw) => boss('POST', '/api/coaches', { login: 'pwcoach', password: pw });
  assert.equal((await coach('kratkiy1')).status, 400); // тренеру нужно 10
  assert.equal((await coach('qwertyuiop')).status, 400);
  assert.equal((await coach('dlinniy-parol')).status, 200);
  await boss('DELETE', '/api/coaches/pwcoach');
});


test('приглашение родителя выдаётся главным тренером, используется один раз и привязывается к ребёнку', async () => {
  const boss = client(), parent = client();
  await boss('POST','/api/login',{ login:'coach',password:'coach-secret1' });
  const state = (await boss('GET','/api/state')).body;
  const kid = { id:'inviteKid', name:'Яна', gid:state.groups[0].id, sessions:[] };
  assert.equal((await boss('PUT','/api/state',{...state, kids:[...state.kids,kid]})).status,200);
  const input = { role:'parent', login:'Родитель.Я', kidId:kid.id };
  assert.equal((await client()('POST','/api/invites', input)).status,401);
  assert.equal((await boss('POST','/api/invites',{...input,role:'admin'})).status,400);
  const created = await boss('POST','/api/invites', input);
  assert.equal(created.status,201);
  const {token,expires} = created.body;
  assert.ok(expires > Date.now() + 47*3600000 && expires <= Date.now() + 48*3600000);
  assert.ok(!JSON.stringify((await boss('GET','/api/state')).body).includes(token));
  assert.equal((await boss('POST','/api/invites', input)).status,409);
  assert.equal((await parent('POST','/api/login',{login:input.login,password:''})).status,401);
  assert.deepEqual((await parent('POST','/api/invites/check',{token})).body,{role:'parent',login:input.login});
  assert.equal((await parent('POST','/api/invites/accept',{token,password:'weak',agree:'privacy-1'})).status,400);
  // без отметки согласия с политикой данных доступ не активируется
  const noAgree = await parent('POST','/api/invites/accept',{token,password:'first-choice-123'});
  assert.equal(noAgree.status,400);
  assert.match(noAgree.body.error,/политик/);
  const password = 'first-choice-123';
  const accept = c => c('POST','/api/invites/accept',{token,password,agree:'privacy-1',role:'coach',kidId:'other',is_admin:1});
  const clients = [parent,client()];
  const results = await Promise.all(clients.map(accept));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,410]);
  const active = clients[results.findIndex(r=>r.status===200)];
  const own = (await active('GET','/api/state')).body;
  assert.equal(own.role,'parent'); assert.equal(own.kid.id,kid.id);
  const [consent] = await sql('SELECT privacy_at, privacy_ver FROM users WHERE login=?', input.login);
  assert.equal(consent.privacy_ver,'privacy-1');
  assert.ok(Number(consent.privacy_at) > Date.now() - 60000);
  assert.equal(own.kids,undefined);
  assert.equal((await active('POST','/api/invites',input)).status,403);
  const other = client();
  assert.equal((await other('POST','/api/login',{login:'родитель.Я',password})).status,200);
  assert.equal((await active('PUT','/api/me/password',{oldPassword:password,password:'new-choice-123'})).status,200);
  assert.equal((await other('GET','/api/state')).status,401);
  assert.equal((await active('GET','/api/state')).status,200);
  assert.equal((await other('POST','/api/login',{login:input.login,password})).status,401);
  const reset = async () => (await boss('POST','/api/invites',{...input,reset:true})).body.token;
  const old = await reset();
  assert.equal((await active('GET','/api/state')).status,401);
  const next = await reset();
  assert.equal((await other('POST','/api/invites/check',{token:old})).status,410);
  assert.equal((await other('POST','/api/invites/check',{token:next})).status,200);
  await boss('DELETE','/api/parents/'+kid.id);
  assert.equal((await other('POST','/api/invites/accept',{token:next,password,agree:'privacy-1'})).status,410);
});

test('у приглашённого тренера только назначенная группа, нет доступа к учётным записям', async () => {
  const boss = client(), coach = client();
  await boss('POST','/api/login',{ login:'coach',password:'coach-secret1' });
  const gid = (await boss('GET','/api/state')).body.groups[0].id;
  const input = {role:'coach',login:'ТренерАлина',gid};
  assert.equal((await boss('POST','/api/invites',{...input,gid:'none'})).status,400);
  const {token} = (await boss('POST','/api/invites',input)).body;
  assert.equal((await boss('POST','/api/invites',{...input,login:'тренералина'})).status,409);
  assert.equal((await coach('POST','/api/invites/accept',{token,password:'valid123',agree:'privacy-1'})).status,400);
  assert.equal((await coach('POST','/api/invites/accept',{token,password:'coach-demo-valid1',agree:'privacy-1'})).status,200);
  const st = (await coach('GET','/api/state')).body;
  assert.equal((await coach('GET','/api/audit')).status,403);
  assert.equal(st.admin,false);
  assert.deepEqual(st.groups.map(g=>g.id),[gid]);
  assert.ok(st.kids.length && st.kids.every(k=>k.gid===gid));
  assert.ok(st.parents.every(p=>!p.login));
  assert.equal((await coach('PUT','/api/state',{...st,kids:[]})).status,403);
  assert.equal((await coach('POST','/api/invites',{...input,reset:true})).status,403);
  assert.equal((await coach('PUT','/api/parents/inviteKid/password',{password:'replacement123'})).status,403);
  assert.equal((await coach('DELETE','/api/parents/inviteKid')).status,403);
  assert.equal((await boss('POST','/api/invites',{...input,login:'coach',reset:true})).status,403);
  assert.equal((await boss('DELETE','/api/coaches/'+encodeURIComponent(input.login))).status,200);
  assert.equal((await coach('GET','/api/state')).status,401);
});

test('раздельное прочтение диалогов, отзыв доступа при смене группы и повторной выдаче логина', async () => {
  const boss = client(), coach = client(), parent = client();
  await boss('POST','/api/login',{login:'coach',password:'coach-secret1'});
  const auth = {login:'coach-2',password:'test-coach-222'};
  await boss('POST','/api/coaches',auth);
  const st = (await boss('GET','/api/state')).body;
  st.groups[0].coaches = ['coach',auth.login];
  await boss('PUT','/api/state',st);
  const kidId = 'inviteKid', p = {kidId,login:'parent-test',password:'test-1234'};
  await boss('POST','/api/parents',p);
  await parent('POST','/api/login',p);
  await coach('POST','/api/login',auth);
  const path = '/api/chat/'+kidId;
  assert.equal((await boss('POST',path,{body:'first'})).status,200);
  assert.equal((await coach('POST',path,{body:'second'})).status,200);
  assert.equal((await parent('POST',path+'/read?to=coach-2',{})).status,200);
  const stats=(await parent('GET','/api/chat/summary')).body;
  assert.equal(stats.unread,1);
  assert.equal(stats.threads.find(t=>t.to==='coach').unread,1);
  assert.equal((await coach('GET',path+'?to=coach')).status,403);
  const update = async names => {
    const current=(await boss('GET','/api/state')).body;
    current.groups[0].coaches=names;
    assert.equal((await boss('PUT','/api/state',current)).status,200);
  };
  await update(['coach']);
  assert.equal((await coach('GET',path+'?to=coach-2')).status,403);
  await boss('DELETE','/api/coaches/'+auth.login);
  await boss('POST','/api/coaches',auth);
  await update(['coach', auth.login]);
  await coach('POST','/api/login',auth);
  assert.deepEqual((await coach('GET',path)).body.messages,[]);
  await boss('DELETE','/api/parents/'+kidId);
  await boss('POST','/api/parents',p);
  await parent('POST','/api/login',p);
  assert.deepEqual((await parent('GET',path+'?to=coach')).body.messages,[]);
});

test('PWA отдаёт манифест, значки, стили и сервис-воркер', async () => {
  const response = await fetch(BASE+'/site.webmanifest');
  assert.match(response.headers.get('content-type'),/application\/manifest\+json/);
  const manifest = await response.json();
  assert.equal(manifest.display,'standalone');
  assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512']);
  for (const url of ['/', '/diary.css','/style.css','/mark.svg','/icon-180.png','/sw.js','/ribbon.webp',...manifest.icons.map(i=>i.src)]) {
    const asset=await fetch(BASE+url);
    assert.ok(asset.ok,url);
    assert.match(asset.headers.get('content-security-policy'),/frame-ancestors 'none'/);
    assert.match(asset.headers.get('strict-transport-security'),/max-age/);
  }
});

test('истёкшее приглашение не создаёт сеанс, метка старой вкладки не работает с новой cookie', async () => {
  const boss = client(), receiver = client();
  const credentials = {login:'coach',password:'coach-secret1',role:'coach'};
  await boss('POST','/api/login',credentials);
  const old = (await boss('GET','/api/state')).body;
  const {token} = (await boss('POST','/api/invites',{login:'expire-demo',role:'coach',gid:old.groups[0].id})).body;
  const [row] = await sql("SELECT i.token FROM invitations i JOIN users u ON i.user_id=u.id WHERE u.login=?", 'expire-demo');
  assert.notEqual(row.token,token);
  await sql('UPDATE invitations SET expires=? WHERE token=?', Date.now()-1000, row.token);
  assert.equal((await receiver('POST','/api/invites/check',{token})).status,410);
  assert.equal((await receiver('POST','/api/invites/accept',{token,password:'random-password',agree:'privacy-1'})).status,410);
  assert.equal((await receiver('GET','/api/state')).status,401);
  assert.equal((await boss('POST','/api/login',credentials)).status,200);
  assert.equal((await boss('GET','/api/state',undefined,{'X-Diary-Session':old.tag})).status,401);
  const current = (await boss('GET','/api/state')).body;
  assert.notEqual(current.tag,old.tag);
  assert.equal((await boss('PUT','/api/state',current,{'X-Diary-Session':old.tag})).status,401);
  assert.equal((await boss('GET','/api/state',undefined,{'X-Diary-Session':current.tag})).status,200);
});

test('перезапуск сервера: аккаунты, данные, переписка и вход сохраняются', async () => {
  const boss = client();
  const credentials = { login: 'coach', password: 'coach-secret1', role: 'coach' };
  assert.equal((await boss('POST', '/api/login', credentials)).status, 200);
  const before = (await boss('GET', '/api/state')).body;
  const gid = before.groups[0].id;
  const put = await boss('PUT', '/api/state', { ...before, kids: [...before.kids,
    { id: 'restart1', name: 'Лиза', gid, sessions: [{ date: '2026-12-02', present: true, r: crit(4), note: 'до перезапуска' }] }] });
  assert.equal(put.status, 200);
  const keep = (await boss('GET', '/api/state')).body;

  await stopServer();
  await startServer();

  // старая cookie продолжает работать: сессии тоже живут в базе
  const same = await boss('GET', '/api/state');
  assert.equal(same.status, 200);
  assert.equal(same.body.rev, keep.rev);
  assert.deepEqual(same.body.kids, keep.kids);
  assert.deepEqual(same.body.coaches, keep.coaches);
  assert.deepEqual((await client()('GET', '/api/status')).body.setup, false); // форма первого тренера не появляется
  const fresh = client();
  assert.equal((await fresh('POST', '/api/login', credentials)).status, 200);
  assert.ok((await fresh('GET', '/api/state')).body.kids.some((k) => k.id === 'restart1'));
  // убираем за собой
  const after = (await boss('GET', '/api/state')).body;
  assert.equal((await boss('PUT', '/api/state', { ...after, kids: after.kids.filter((k) => k.id !== 'restart1') })).status, 200);
});

test('REQUIRE_DATABASE_URL: без адреса базы сервер не стартует с пустой временной базой', async () => {
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(root, 'server.js')], {
    env: { ...serverEnv({ PORT: String(PORT + 200), DATABASE_URL: '', REQUIRE_DATABASE_URL: '1' }) }, stdio: 'ignore',
  });
  const code = await new Promise((resolve) => child.once('exit', resolve));
  assert.equal(code, 1);
});

test('защита от ботов: потолок запросов с одного адреса, заголовки безопасности', async () => {
  const port = PORT + 300;
  const tmp = mkdtempSync(join(tmpdir(), 'gym-rl-'));
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(root, 'server.js')], {
    env: { ...serverEnv({ PORT: String(port), DATA_DIR: tmp, DATABASE_URL: '' }) }, stdio: 'ignore',
  });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 100; i++) {
      try { if ((await fetch(base + '/healthz')).ok) break; } catch { /* ждём */ }
      await new Promise((r) => setTimeout(r, 100));
    }
    const first = await fetch(base + '/api/status');
    assert.equal(first.headers.get('cross-origin-opener-policy'), 'same-origin');
    assert.match(first.headers.get('content-security-policy'), /object-src 'none'/);
    const statuses = [];
    for (let i = 0; i < 40; i++) {
      statuses.push((await fetch(base + '/api/invites/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"token":"x"}' })).status);
    }
    assert.equal(statuses[0], 410);
    assert.equal(statuses.at(-1), 429);
    let last = 0;
    for (let i = 0; i < 620 && last !== 429; i++) last = (await fetch(base + '/api/status')).status;
    assert.equal(last, 429);
  } finally {
    await new Promise((resolve) => { child.once('exit', resolve); child.kill(); });
    rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
  }
});
