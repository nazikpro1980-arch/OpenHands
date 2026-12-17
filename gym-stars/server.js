'use strict';
/**
 * Звёздочки — сервер (нужен Node.js >= 22.13).
 * Данные: PostgreSQL, если задан DATABASE_URL (например, Neon), иначе SQLite-файл в DATA_DIR.
 * Пароли: scrypt с солью. Сессии: случайный токен в HttpOnly-cookie.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { AsyncLocalStorage } = require('node:async_hooks');

const scrypt = promisify(crypto.scrypt);

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
// сколько прокси стоит перед нами: они дописывают адрес справа, поэтому
// клиентским считаем TRUST_PROXY-й элемент с конца, а не первый — тот подделывается
const TRUST_PROXY = Math.max(0, Math.min(10, Number(process.env.TRUST_PROXY) || 0));
// без кода установки первый встречный занял бы свежий сервер; нет своего — делаем сами
const SETUP_CODE = process.env.SETUP_CODE || crypto.randomBytes(9).toString('base64url');
const SETUP_CODE_MADE = !process.env.SETUP_CODE;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUB = path.join(__dirname, 'public');
const MAX_BODY = 1_000_000;
const SESSION_MS = 30 * 24 * 3600 * 1000;
const INVITE_MS = 48 * 3600 * 1000;
// редакция политики данных: при её изменении поднять номер здесь и в public/app.js
const PRIVACY_VER = 'privacy-1';
const MIN_PW = { coach: 10, parent: 8 };
// самые ходовые пароли и клавиатурные ряды: их подбирают первыми
const WEAK = new Set(['password', 'passwort', 'qwertyui', 'qwertyuiop', 'qwerty123', 'qwertz123',
  '12345678', '123456789', '1234567890', '11111111', '87654321', 'iloveyou', 'princess', 'sunshine',
  'football', 'baseball', 'superman', 'trustno1', 'starwars', 'whatever', 'computer', 'michelle',
  'jennifer', 'parol123', 'parolparol', 'gymnastics', 'gimnastika', 'admin123', 'administrator',
  'letmein123', 'welcome123', 'passw0rd', 'p@ssword', 'zxcvbnm123', 'qazwsxedc']);

/* ---------- база данных ---------- */
// Один интерфейс для двух баз: db.get / db.all / db.run и db.tx(async () => …).
// Внутри db.tx все запросы этого запроса HTTP сами идут в открытую транзакцию.
const DATABASE_URL = process.env.DATABASE_URL || '';
// На хостинге без постоянного диска SQLite стирается при каждом перезапуске:
// там сервер лучше не запустится вовсе, чем молча начнёт с пустой базы.
if (!DATABASE_URL && process.env.REQUIRE_DATABASE_URL === '1') {
  console.error('Нет DATABASE_URL: сервер не запущен, чтобы не начать с пустой временной базы.');
  process.exit(1);
}
const inTx = new AsyncLocalStorage();
let db;

const SQLITE_SCHEMA = `
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY,
  role TEXT NOT NULL CHECK(role IN ('coach','parent')),
  login TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  kid_id TEXT
);
CREATE TABLE IF NOT EXISTS photo_permissions(
 kid_id TEXT PRIMARY KEY, parent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 granted_at INTEGER NOT NULL, notice TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS invitations(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS app(
  id INTEGER PRIMARY KEY CHECK(id=1),
  rev INTEGER NOT NULL,
  data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS photos(
  id TEXT PRIMARY KEY,
  kid_id TEXT NOT NULL,
  data BLOB NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS photos_kid ON photos(kid_id);
CREATE TABLE IF NOT EXISTS messages(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kid_id TEXT NOT NULL,
  from_role TEXT NOT NULL CHECK(from_role IN ('coach','parent')),
  body TEXT NOT NULL,
  created INTEGER NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS msg_kid ON messages(kid_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS parent_kid ON users(kid_id) WHERE role='parent';
INSERT OR IGNORE INTO app(id,rev,data) VALUES(1,0,'{"kids":[],"groups":[],"kom":{}}');
CREATE TABLE IF NOT EXISTS audit(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  who TEXT NOT NULL,
  ip TEXT NOT NULL,
  action TEXT NOT NULL,
  status INTEGER NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS audit_at ON audit(at);
`;

// Время в миллисекундах не влезает в INTEGER PostgreSQL, поэтому BIGINT.
const PG_SCHEMA = `
CREATE TABLE IF NOT EXISTS users(
  id BIGSERIAL PRIMARY KEY,
  role TEXT NOT NULL CHECK(role IN ('coach','parent')),
  login TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  kid_id TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS photo_permissions(
  kid_id TEXT PRIMARY KEY,
  parent_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  granted_at BIGINT NOT NULL,
  notice TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS invitations(
  token TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  expires BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS app(
  id INTEGER PRIMARY KEY CHECK(id=1),
  rev INTEGER NOT NULL,
  data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS photos(
  id TEXT PRIMARY KEY,
  kid_id TEXT NOT NULL,
  data BYTEA NOT NULL,
  created BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS photos_kid ON photos(kid_id);
CREATE TABLE IF NOT EXISTS messages(
  id BIGSERIAL PRIMARY KEY,
  kid_id TEXT NOT NULL,
  from_role TEXT NOT NULL CHECK(from_role IN ('coach','parent')),
  body TEXT NOT NULL,
  created BIGINT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  thread TEXT NOT NULL DEFAULT '',
  author TEXT
);
CREATE INDEX IF NOT EXISTS msg_kid ON messages(kid_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS parent_kid ON users(kid_id) WHERE role='parent';
INSERT INTO app(id,rev,data) VALUES(1,0,'{"kids":[],"groups":[],"kom":{}}') ON CONFLICT DO NOTHING;
ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy_at BIGINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy_ver TEXT;
CREATE TABLE IF NOT EXISTS audit(
  id BIGSERIAL PRIMARY KEY,
  at BIGINT NOT NULL,
  who TEXT NOT NULL,
  ip TEXT NOT NULL,
  action TEXT NOT NULL,
  status INTEGER NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS audit_at ON audit(at);
`;

function openSqlite() {
  const { DatabaseSync } = require('node:sqlite');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const conn = new DatabaseSync(path.join(DATA_DIR, 'gym.db'));
  conn.exec(SQLITE_SCHEMA);
  // переписка идёт по веткам «ребёнок — тренер»; '' — общая ветка (старые сообщения и группы без тренеров)
  const msgCols = conn.prepare('PRAGMA table_info(messages)').all();
  if (!msgCols.some((c) => c.name === 'thread')) conn.exec("ALTER TABLE messages ADD COLUMN thread TEXT NOT NULL DEFAULT ''");
  if (!msgCols.some((c) => c.name === 'author')) conn.exec('ALTER TABLE messages ADD COLUMN author TEXT');
  // пароли больше не хранятся в обратимом виде: вычищаем копии из старых баз
  if (conn.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'pw_enc')) conn.exec('UPDATE users SET pw_enc=NULL');
  // когда и с какой редакцией политики данных человек согласился при активации доступа
  for (const [col, type] of [['privacy_at', 'INTEGER'], ['privacy_ver', 'TEXT']]) {
    if (!conn.prepare('PRAGMA table_info(users)').all().some((c) => c.name === col)) conn.exec(`ALTER TABLE users ADD COLUMN ${col} ${type}`);
  }
  if (!conn.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'is_admin')) {
    conn.exec('ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0');
    // уже существующий первый тренер становится главным
    conn.exec("UPDATE users SET is_admin=1 WHERE id=(SELECT MIN(id) FROM users WHERE role='coach')");
  }
  const cache = new Map();
  const st = (sql) => { let q = cache.get(sql); if (!q) { q = conn.prepare(sql); cache.set(sql, q); } return q; };
  const raw = {
    get: (sql, a) => st(sql).get(...a),
    all: (sql, a) => st(sql).all(...a),
    run: (sql, a) => ({ changes: Number(st(sql).run(...a).changes) }),
  };
  // Соединение одно, а обработчики теперь асинхронные: пока идёт транзакция,
  // запросы остальных обращений ждут своей очереди, а не попадают в неё.
  let tail = Promise.resolve();
  const queue = (fn) => { const p = tail.then(fn); tail = p.then(() => {}, () => {}); return p; };
  const call = (kind) => (sql, ...a) => (inTx.getStore() ? Promise.resolve().then(() => raw[kind](sql, a)) : queue(() => raw[kind](sql, a)));
  return {
    kind: 'sqlite', where: DATA_DIR,
    get: call('get'), all: call('all'), run: call('run'),
    tx: (fn) => (inTx.getStore() ? fn() : queue(async () => {
      conn.exec('BEGIN IMMEDIATE');
      try { const r = await inTx.run(raw, fn); conn.exec('COMMIT'); return r; }
      catch (e) { try { conn.exec('ROLLBACK'); } catch { /* уже закрыто */ } throw e; }
    })),
    close: async () => conn.close(),
  };
}

async function openPostgres() {
  const pg = require('pg');
  pg.types.setTypeParser(20, (v) => Number(v)); // BIGINT: id, время, COUNT — всё влезает в Number
  const pool = new pg.Pool({
    connectionString: DATABASE_URL,
    max: Math.max(1, Math.min(20, Number(process.env.PG_POOL) || 5)),
    // Neon засыпает без запросов и рвёт соединения: держим их недолго
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 20_000,
  });
  pool.on('error', (e) => console.error('PostgreSQL: соединение закрыто:', e.message));
  const conv = (sql) => { let i = 0; return sql.replace(/\?/g, () => '$' + ++i); };
  const q = (sql, a) => (inTx.getStore() || pool).query(conv(sql), a);
  const tx = async (fn) => {
    if (inTx.getStore()) return fn();
    const client = await pool.connect();
    let broken;
    try {
      await client.query('BEGIN');
      // записи идут по одной, как в SQLite: проверки «логин свободен», «версия та же»
      // не обгоняют друг друга
      await client.query('SELECT pg_advisory_xact_lock(482117)');
      const r = await inTx.run(client, fn);
      await client.query('COMMIT');
      return r;
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (e2) { broken = e2; }
      throw e;
    } finally {
      client.release(broken);
    }
  };
  const me = {
    kind: 'postgres', where: (() => { try { return new URL(DATABASE_URL).host; } catch { return 'PostgreSQL'; } })(),
    get: async (sql, ...a) => (await q(sql, a)).rows[0],
    all: async (sql, ...a) => (await q(sql, a)).rows,
    run: async (sql, ...a) => ({ changes: (await q(sql, a)).rowCount }),
    tx,
    close: () => pool.end(),
  };
  // база на свежем бесплатном тарифе просыпается не сразу: несколько попыток
  for (let i = 1; ; i++) {
    try { await tx(() => q(PG_SCHEMA, [])); break; }
    catch (e) {
      if (i >= 6) throw e;
      console.error(`PostgreSQL недоступен (${e.message}), попытка ${i}/6`);
      await new Promise((r) => setTimeout(r, 2000 * i));
    }
  }
  return me;
}

/* ---------- утилиты ---------- */
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const httpErr = (status, message) => Object.assign(new Error(message), { status });
const bad = (m) => httpErr(400, m);
const ID = /^[A-Za-z0-9_-]{2,40}$/;
const LOGIN = /^[\p{L}\p{N}._-]{3,30}$/u;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CRIT = ['eff', 'toes', 'tech', 'conc'];
// наклейки, которые тренер вешает вручную; порядок задаёт фронтенд
const STICKERS = ['bow', 'flower', 'heart', 'cup', 'gold', 'shoes', 'fly', 'rainbow', 'cake', 'rocket', 'help', 'bulb', 'spark', 'gem', 'crown', 'arc'];
const PID = /^[a-f0-9]{32}$/;
const isStr = (v, max) => typeof v === 'string' && v.length <= max;

async function hashPw(pw, saltHex) {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const h = await scrypt(pw, salt, 64);
  return { salt: salt.toString('hex'), hash: h.toString('hex') };
}
const DUMMY = { salt: '00'.repeat(16), hash: '00'.repeat(64) };
async function checkPw(user, pw) {
  const u = user?.hash ? user : DUMMY;
  const h = await scrypt(pw, Buffer.from(u.salt, 'hex'), 64);
  const ok = crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex'));
  return u !== DUMMY && ok;
}

// NOCASE в SQLite работает лишь с ASCII. Старые совпадающие имена
// остаются доступны по собственному написанию.
const loginKey = (s) => s.normalize('NFC').toLowerCase();
async function findUser(login) {
  const direct = await db.get('SELECT * FROM users WHERE login=?', login);
  if (direct) return direct;
  const matches = (await db.all('SELECT id,login FROM users')).filter(r => loginKey(r.login) === loginKey(login));
  if (matches.length === 1) return db.get('SELECT * FROM users WHERE id=?', matches[0].id);
}
const transaction = (fn) => db.tx(fn);

function checkLogin(l) {
  if (typeof l !== 'string' || !LOGIN.test(l.trim())) {
    throw bad('Логин: 3–30 символов (буквы, цифры, . _ -)');
  }
  return l.trim();
}
function checkPass(p, role = 'coach', login = '') {
  const min = MIN_PW[role] || MIN_PW.coach;
  if (typeof p !== 'string' || p.length < min || p.length > 100) throw bad(`Пароль: от ${min} символов`);
  const low = p.toLowerCase();
  if (login && low === String(login).toLowerCase()) throw bad('Пароль не должен совпадать с логином');
  if (WEAK.has(low)) throw bad('Такой пароль слишком простой, придумай другой');
  if (/^(.)\1+$/.test(p)) throw bad('Такой пароль слишком простой, придумай другой');
  if (/^\d+$/.test(p) || p.trim().length < min) throw bad('Такой пароль слишком простой, придумай другой');
  return p;
}

function cleanText(v, max, what) {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string' || v.length > max) throw bad(`${what}: слишком длинно`);
  return v.trim();
}
function cleanPhone(v) {
  const t = cleanText(v, 30, 'Телефон');
  if (!/^[0-9+()\-\s]*$/.test(t)) throw bad('Телефон: только цифры, +, пробелы, скобки и дефис');
  return t;
}
function cleanBirth(v) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v !== 'string' || !DATE.test(v)) throw bad('Неверная дата рождения');
  const d = new Date(v + 'T00:00:00Z');
  if (Number.isNaN(+d) || d.toISOString().slice(0, 10) !== v || d > new Date() || v < '1990-01-01') throw bad('Неверная дата рождения');
  return v;
}
const permitted = async kid => !!(await db.get('SELECT 1 FROM photo_permissions WHERE kid_id=?', kid));
const permittedKids = async () => new Set((await db.all('SELECT kid_id FROM photo_permissions')).map(r => r.kid_id));
// какому ребёнку принадлежит каждое фото: cleanState сверяет по этой карте
const photoOwners = async () => new Map((await db.all('SELECT id,kid_id FROM photos')).map(r => [r.id, r.kid_id]));
const photoOk = (owners, id, kidId) => typeof id === 'string' && PID.test(id) && owners.get(id) === kidId;

/* ---------- ограничение попыток входа ---------- */
const fails = new Map();
const blocked = (k, limit) => {
  const f = fails.get(k);
  if (!f) return false;
  if (f.until <= Date.now()) { fails.delete(k); return false; }
  return f.n >= limit;
};
const addFail = (k) => {
  if (fails.size > 20000) for (const [key, v] of fails) { if (v.until <= Date.now()) fails.delete(key); }
  if (fails.size > 20000) return; // под атакой не раздуваем память дальше
  const f = fails.get(k) || { n: 0, until: 0 };
  f.n += 1; f.until = Date.now() + 10 * 60 * 1000;
  fails.set(k, f);
};
const unFail = (k) => {
  const f = fails.get(k);
  if (f && f.n > 0) { f.n -= 1; if (!f.n) fails.delete(k); }
};

const chatRate = new Map();

/* ---------- сессии ---------- */
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) {
      const raw = part.slice(i + 1).trim();
      try { out[part.slice(0, i).trim()] = decodeURIComponent(raw); } catch { out[part.slice(0, i).trim()] = raw; }
    }
  }
  return out;
}
const isHttps = (req) => !!req.socket.encrypted || (TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https');
// На HTTPS cookie называется __Host-sid: браузер примет её только с Secure, с Path=/ и
// без Domain, поэтому поддомен или http-страница не смогут её подменить.
// SameSite=Strict: чужой сайт не отправит запрос от имени вошедшего тренера.
function cookie(req, value, maxAge) {
  const name = isHttps(req) ? '__Host-sid' : 'sid';
  return `${name}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}
const sidOf = (req) => { const c = parseCookies(req); return c['__Host-sid'] || c.sid; };
async function startSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await db.run('INSERT INTO sessions(token,user_id,created) VALUES(?,?,?)', sha(token), userId, Date.now());
  return token;
}
async function replacePassword(id, salt, hash) {
  await db.run('UPDATE users SET salt=?,hash=? WHERE id=?', salt, hash, id);
  await db.run('DELETE FROM sessions WHERE user_id=?', id);
  await db.run('DELETE FROM invitations WHERE user_id=?', id);
}
async function requireUser(req) {
  const u = await currentUser(req);
  if (!u) throw httpErr(401, 'Нужен вход');
  return u;
}
async function ensureCurrent(req, row) {
  if ((await requireUser(req)).id !== row.id) throw httpErr(401, 'Нужен вход');
}
// Сравнение метки удерживает старую вкладку от записи от имени
// другого аккаунта после смены cookie. Сама метка не даёт доступ.
const sessionTag = token => sha('tab:' + token).slice(0, 24);
async function currentUser(req) {
  const t = sidOf(req);
  if (!t || (req.headers['x-diary-session'] && req.headers['x-diary-session'] !== sessionTag(t))) return null;
  const row = await db.get(
    'SELECT u.id,u.role,u.login,u.kid_id,u.is_admin,s.created FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?',
    sha(t));
  if (!row) return null;
  if (Date.now() - row.created > SESSION_MS) {
    await db.run('DELETE FROM sessions WHERE token=?', sha(t));
    return null;
  }
  req.who = row.login;
  return row;
}
function clientIp(req) {
  const direct = req.socket.remoteAddress || '';
  if (!TRUST_PROXY) return direct;
  const chain = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  return chain.length >= TRUST_PROXY ? chain[chain.length - TRUST_PROXY] : direct;
}

/* ---------- данные приложения ---------- */
const getApp = async () => {
  const r = await db.get('SELECT rev,data FROM app WHERE id=1');
  return { rev: r.rev, data: JSON.parse(r.data) };
};
const saveApp = (data) => db.run('UPDATE app SET rev=rev+1,data=? WHERE id=1', JSON.stringify(data));
const hasCoach = async () => !!(await db.get("SELECT 1 FROM users WHERE role='coach'"));

function cleanState(b, owners) {
  if (!b || typeof b !== 'object') throw bad('Неверные данные');
  if (!Array.isArray(b.groups) || b.groups.length > 50) throw bad('Неверные группы');
  const gids = new Set();
  const groups = b.groups.map((g) => {
    if (!g || !isStr(g.id,40) || !ID.test(g.id) || !isStr(g.name, 40) || !g.name.trim() || gids.has(g.id)) throw bad('Неверная группа');
    gids.add(g.id);
    return { id: g.id, name: g.name.trim() };
  });
  if (!Array.isArray(b.kids) || b.kids.length > 300) throw bad('Неверный список детей');
  const kids = [];
  const kidIds = new Set();
  for (const k of b.kids) {
    if (!k || !isStr(k.id,40) || !ID.test(k.id) || !isStr(k.name, 40) || !k.name.trim() || kidIds.has(k.id)) throw bad('Неверные данные ребёнка');
    if (!Array.isArray(k.sessions) || k.sessions.length > 3000) throw bad('Слишком много тренировок');
    kidIds.add(k.id);
    const sessions = k.sessions.map((s) => {
      if (!s || !isStr(s.date,10) || !DATE.test(s.date) || !Number.isFinite(Date.parse(s.date)) || new Date(s.date).toISOString().slice(0,10) !== s.date) throw bad('Неверная дата');
      const note = isStr(s.note, 200) ? s.note.trim() : '';
      const photos = Array.isArray(s.photos) ? s.photos.filter((id) => photoOk(owners, id, k.id)).slice(0, 6) : [];
      if (s.present === false) return { date: s.date, present: false, r: {}, note, photos };
      const r = {};
      // пункты можно оценивать по одному: неоценённого пункта просто нет
      for (const c of CRIT) {
        const v = s.r && s.r[c];
        if (v === undefined || v === null || v === 0) continue;
        if (!Number.isInteger(v) || v < 1 || v > 5) throw bad('Оценка должна быть от 1 до 5');
        r[c] = v;
      }
      return { date: s.date, present: true, r, note, photos };
    });
    kids.push({
      id: k.id, name: k.name.trim(), gid: gids.has(k.gid) ? k.gid : null,
      birth: cleanBirth(k.birth), parent: cleanText(k.parent, 60, 'Имя родителя'), phone: cleanPhone(k.phone),
      avatar: photoOk(owners, k.avatar, k.id) ? k.avatar : null, sessions,
      stickers: Array.isArray(k.stickers)
        ? [...new Set(k.stickers.filter((s) => STICKERS.includes(s)))].slice(0, STICKERS.length) : [],
    });
  }
  const kom = {};
  const entries = Object.entries(b.kom && typeof b.kom === 'object' ? b.kom : {});
  if (entries.length > 2000) throw bad('Слишком много наград');
  for (const [key, val] of entries) {
    if (isStr(key, 80) && kidIds.has(val)) kom[key] = val;
  }
  return { kids, groups, kom };
}

/* ---------- HTTP ---------- */
function send(res, status, body, headers = {}) {
  const isObj = body !== null && typeof body === 'object';
  res.writeHead(status, {
    'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SEC,
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}
function readBody(req, max = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => {
      n += c.length;
      if (n > max) { reject(httpErr(413, 'Слишком большой запрос')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const data = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw bad('Неверный JSON');
        resolve(data);
      }
      catch { reject(bad('Неверный JSON')); }
    });
    req.on('error', reject);
  });
}
const needAdmin = (u) => {
  needCoach(u);
  if (!u.is_admin) throw httpErr(403, 'Только для главного тренера');
  return u;
};
const needCoach = (u) => {
  if (!u) throw httpErr(401, 'Нужен вход');
  if (u.role !== 'coach') throw httpErr(403, 'Только для тренера');
  return u;
};

async function login(req, res, body, login, password, role) {
  req.who = login.slice(0, 40);
  const ip = clientIp(req);
  const name = loginKey(login);
  const k1 = `ip|${ip}`;
  const k2 = `lg|${ip}|${name}`;
  const k3 = `ac|${name}`; // перебор одного аккаунта с разных адресов
  if (blocked(k1, 40) || blocked(k2, 8) || blocked(k3, 25)) throw httpErr(429, 'Слишком много попыток. Подожди 10 минут.');
  // засчитываем попытку ДО долгого scrypt, иначе параллельная пачка проходит мимо лимита
  addFail(k2); addFail(k1); addFail(k3);
  const user = await findUser(login);
  const ok = await checkPw(user, String(password));
  if (!ok || !(await db.get('SELECT 1 FROM users WHERE id=? AND hash=?', user.id, user.hash))) throw httpErr(401, 'Неверный логин или пароль');
  fails.delete(k2); unFail(k1); unFail(k3);
  // вход разделён на страницы тренера и родителя: подсказываем, если человек не на своей
  if (role && user.role !== role) {
    throw httpErr(403, user.role === 'coach'
      ? 'Это аккаунт тренера — войди через «Я тренер»'
      : 'Это аккаунт родителя — войди на странице для родителей');
  }
  const old = sidOf(req);
  if (old) await db.run('DELETE FROM sessions WHERE token=?', sha(old));
  const token = await startSession(user.id);
  send(res, 200, { role: user.role }, { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) });
}

// Вырезаем APPn и COM: там живут EXIF с координатами съёмки и прочие следы.
function stripJpegMeta(buf) {
  const out = [buf.subarray(0, 2)];
  let i = 2, scan = false;
  while (i + 1 < buf.length) {
    if (buf[i] !== 0xff) break;
    const start = i;
    while (buf[i] === 0xff) i++;
    const marker = buf[i++];
    if (marker === 0xd9 && scan) return Buffer.concat([...out, buf.subarray(start, i)]);
    if (!marker || marker === 0xd8 || i + 2 > buf.length) break;
    const len = buf.readUInt16BE(i);
    if (len < 2 || i + len > buf.length) break;
    i += len;
    if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) continue;
    if (marker === 0xda) {
      // Пропускаем экранированные байты и RST, затем обрабатываем и
      // остальные сегменты (включая метаданные между сканами).
      scan = true;
      while (i < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        if (buf[i+1] === 0 || (buf[i+1] >= 0xd0 && buf[i+1] <= 0xd7)) i += 2;
        else break;
      }
    }
    out.push(buf.subarray(start, i));
  }
  throw bad('Это не JPEG');
}

/* ---------- приглашения ---------- */
async function ensureAvailable(login, kidId) {
  if (kidId && await db.get("SELECT 1 FROM users WHERE role='parent' AND kid_id=?", kidId)) {
    throw httpErr(409, 'Доступ для этого ребёнка уже есть');
  }
  if ((await db.all('SELECT login FROM users')).some(r => loginKey(r.login) === loginKey(login))) throw httpErr(409, 'Такой логин уже занят');
}
async function createInvitation(admin, b) {
  const login = checkLogin(b.login);
  let id;
  if (b.reset === true) {
    const target = await findUser(login);
    if (!target || target.login !== login || target.role !== b.role || target.kid_id !== (b.kidId ?? null)) {
      throw httpErr(404, 'Доступ не найден');
    }
    if (target.is_admin) throw httpErr(403, 'Главного тренера менять нельзя');
    id = target.id;
    await replacePassword(id, '', '');
  } else {
    if (!['coach', 'parent'].includes(b.role)) throw bad('Неверные данные');
    const kid = b.role === 'parent' ? (await scopeKid(admin, b.kidId)).id : null;
    await ensureAvailable(login, kid);
    if (b.role === 'coach') {
      const { data } = await getApp();
      const group = data.groups.find(g => g.id === b.gid);
      if (!group || (group.coaches || []).length >= 20) throw bad('Неверная группа');
      group.coaches = [...(group.coaches || []), login];
      await saveApp(data);
    }
    id = (await db.get("INSERT INTO users(login,role,kid_id,salt,hash) VALUES(?,?,?,'','') RETURNING id", login, b.role, kid)).id;
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = Date.now() + INVITE_MS;
  await db.run('INSERT INTO invitations(token,user_id,expires) VALUES(?,?,?)', sha(token), id, expires);
  return { token, expires, login };
}
async function invitation(token) {
  const row = typeof token === 'string' && token.length === 43 && await db.get(
    'SELECT u.id,u.login,u.role FROM invitations i JOIN users u ON i.user_id=u.id WHERE i.token=? AND i.expires>? AND u.is_admin=0',
    sha(token), Date.now());
  if (!row) throw httpErr(410, 'Ссылка недействительна или устарела');
  return row;
}

/* ---------- что видит тренер ---------- */
// Главный тренер распоряжается всем (coachGroups вернёт null). Обычный — только
// группами, в которые его добавил главный.
function coachGroups(u, data) {
  if (u.is_admin) return null;
  return new Set(data.groups.filter((g) => (g.coaches || []).includes(u.login)).map((g) => g.id));
}
const inScope = (mine, gid) => mine === null || (!!gid && mine.has(gid));
const komScope = (mine, key) => mine === null || mine.has(key.split('|')[0]);
// Ребёнок, с которым тренеру разрешено работать.
async function scopeKid(u, kidId) {
  const { data } = await getApp();
  const kid = data.kids.find((k) => k.id === kidId);
  if (!kid) throw bad('Ребёнок не найден');
  if (!inScope(coachGroups(u, data), kid.gid)) throw httpErr(403, 'Этот ребёнок не в твоей группе');
  return kid;
}

/* ---------- ветки переписки ---------- */
// Одна ветка на адресата. Общая ветка старых версий доступна семье
// и главному тренеру. Незавершённое приглашение не принимает сообщения.
// Всё, что нужно для списка веток, одним заходом в базу.
async function chatCtx() {
  const { data } = await getApp();
  const active = new Set((await db.all("SELECT login FROM users WHERE role='coach' AND hash<>''")).map(row => row.login));
  const legacy = new Set((await db.all("SELECT DISTINCT kid_id FROM messages WHERE thread=''")).map(row => row.kid_id));
  return { data, active, legacy };
}
function chatThreads(kidId, { data, active, legacy }) {
  const kid = data.kids.find(k => k.id === kidId);
  const group = data.groups.find(g => g.id === kid?.gid);
  const list = (group?.coaches || []).filter(login => active.has(login));
  if (!list.length || legacy.has(kidId)) list.push('');
  return list;
}
function canThread(u, kidId, thread, data) {
  if (thread === '') return !!u.is_admin;
  if (thread !== u.login) return false;
  const kid = data.kids.find(k => k.id === kidId);
  return data.groups.some(g => g.id === kid?.gid && g.coaches?.includes(u.login));
}
async function pickThread(u, kidId, asked) {
  const ctx = await chatCtx();
  const { data } = ctx;
  const all = chatThreads(kidId, ctx);
  if (u.role === 'parent') {
    const t = asked === undefined ? (all.length === 1 ? all[0] : null) : asked;
    if (t === null) throw bad('Выбери тренера');
    if (!all.includes(t)) throw httpErr(404, 'Не найдено');
    return t;
  }
  const thread = asked ?? (all.includes(u.login) ? u.login : '');
  if (!canThread(u, kidId, thread, data) || !all.includes(thread)) throw httpErr(403, 'Это переписка другого тренера');
  return thread;
}

// Защита от ботов и перебора: общий потолок запросов к API с одного адреса
// и отдельный строгий — для страниц приглашений и первичной установки.
const hits = new Map();
function overLimit(key, limit, windowMs) {
  const now = Date.now();
  let h = hits.get(key);
  if (!h || h.until <= now) {
    if (hits.size > 50000) for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
    if (hits.size > 50000) return true; // под атакой не раздуваем память
    h = { n: 0, until: now + windowMs };
    hits.set(key, h);
  }
  h.n += 1;
  return h.n > limit;
}

/* ---------- журнал действий: пишет сервер, читает только главный тренер ---------- */
const AUDIT_DAYS = 365;
const CNAME = { eff: 'Старание', toes: 'Носочки', tech: 'Техника', conc: 'Внимание' };
const ACTIONS = [
  ['POST', /^\/api\/login$/, 'Вход'],
  ['POST', /^\/api\/logout$/, 'Выход'],
  ['POST', /^\/api\/setup$/, 'Создание главного тренера'],
  ['POST', /^\/api\/invites$/, 'Ссылка-приглашение'],
  ['POST', /^\/api\/invites\/accept$/, 'Активация доступа'],
  ['PUT', /^\/api\/state$/, 'Изменение дневника'],
  ['PUT', /^\/api\/me\/photos$/, 'Согласие на фото'],
  ['PUT', /^\/api\/me\/password$/, 'Смена своего пароля'],
  ['POST', /^\/api\/photos$/, 'Загрузка фото'],
  ['POST', /^\/api\/chat\/[^/]+$/, 'Сообщение в чате'],
  ['DELETE', /^\/api\/(coaches|parents)\//, 'Удаление доступа'],
  ['PUT', /^\/api\/(coaches|parents)\/[^/]+\/password$/, 'Смена пароля аккаунта'],
  ['GET', /^\/api\/audit$/, 'Просмотр журнала'],
];
const SKIP = [/^\/api\/invites\/check$/, /^\/api\/chat\/[^/]+\/read$/];
function auditAction(m, p, status) {
  if (!p.startsWith('/api/') || SKIP.some((r) => r.test(p))) return null;
  const hit = ACTIONS.find(([mm, r]) => mm === m && r.test(p));
  if (hit) return hit[2] + (/\/(coaches|parents)\//.test(p) ? ' · ' + safePath(p).split('/')[3] : '');
  // чтение не пишем, кроме попыток залезть туда, куда нельзя
  if (m === 'GET' || m === 'HEAD') return status === 403 || status === 429 ? `${m} ${safePath(p)}` : null;
  return `${m} ${safePath(p)}`;
}
function safePath(p) { try { return decodeURIComponent(p).slice(0, 120); } catch { return p.slice(0, 120); } }
async function writeAudit(req, status) {
  const action = auditAction(req.method, req.auditPath, status);
  if (!action || !db) return;
  const detail = (req.notes || []).join('\n').slice(0, 8000);
  await db.run('INSERT INTO audit(at,who,ip,action,status,detail) VALUES(?,?,?,?,?,?)',
    Date.now(), String(req.who || '—').slice(0, 60), clientIp(req).slice(0, 64), action.slice(0, 160), status, detail);
}
// что именно поменялось в дневнике, человеческими словами
function diffState(a, b) {
  const out = [];
  const st = (s) => s.present === false ? 'не была' : (CRIT.filter((c) => s.r && s.r[c]).map((c) => `${CNAME[c]} ${s.r[c]}★`).join(', ') || 'была, без звёзд');
  const A = new Map((a.kids || []).map((k) => [k.id, k]));
  const B = new Set((b.kids || []).map((k) => k.id));
  for (const k of b.kids || []) {
    const o = A.get(k.id);
    if (!o) { out.push(`Добавлен ребёнок «${k.name}»`); continue; }
    const os = new Map((o.sessions || []).map((s) => [s.date, s])), ns = new Map((k.sessions || []).map((s) => [s.date, s]));
    for (const [d, s] of ns) {
      const prev = os.get(d);
      if (!prev) out.push(`${k.name}: ${d} — ${st(s)}`);
      else if (JSON.stringify(prev) !== JSON.stringify(s)) {
        const was = st(prev), now = st(s);
        out.push(`${k.name}: ${d} — ` + (was === now ? 'комментарий или фото изменены' : `${was} → ${now}`));
      }
    }
    for (const [d, s] of os) if (!ns.has(d)) out.push(`${k.name}: ${d} — тренировка убрана (было: ${st(s)})`);
    const so = (o.stickers || []).length, sn = (k.stickers || []).length;
    if (so !== sn) out.push(`${k.name}: наклейки ${so} → ${sn}`);
    const fields = { name: 'имя', birth: 'дата рождения', parent: 'родитель', phone: 'телефон', gid: 'группа', avatar: 'фото профиля' };
    const ch = Object.keys(fields).filter((f) => JSON.stringify(o[f] ?? null) !== JSON.stringify(k[f] ?? null)).map((f) => fields[f]);
    if (ch.length) out.push(`${k.name}: изменено — ${ch.join(', ')}${o.name !== k.name ? ` (было «${o.name}»)` : ''}`);
  }
  for (const o of a.kids || []) if (!B.has(o.id)) out.push(`Удалён ребёнок «${o.name}»`);
  const G = new Map((a.groups || []).map((g) => [g.id, g]));
  for (const g of b.groups || []) {
    const o = G.get(g.id);
    if (!o) out.push(`Добавлена группа «${g.name}»`);
    else {
      if (o.name !== g.name) out.push(`Группа «${o.name}» переименована в «${g.name}»`);
      if (JSON.stringify(o.coaches || []) !== JSON.stringify(g.coaches || [])) out.push(`Группа «${g.name}»: тренеры — ${(g.coaches || []).join(', ') || 'нет'}`);
    }
  }
  const bg = new Set((b.groups || []).map((g) => g.id));
  for (const o of a.groups || []) if (!bg.has(o.id)) out.push(`Удалена группа «${o.name}»`);
  const names = new Map([...(a.kids || []), ...(b.kids || [])].map((k) => [k.id, k.name]));
  for (const key of new Set([...Object.keys(a.kom || {}), ...Object.keys(b.kom || {})])) {
    const x = (a.kom || {})[key], y = (b.kom || {})[key];
    if (x !== y) out.push(`Гимнастка месяца ${key.split('|')[1] || key}: ${y ? names.get(y) || y : 'снята'}`);
  }
  return out;
}

async function route(req, res, url) {
  const m = req.method;
  const p = url.pathname;

  if (p === '/healthz') return send(res, 200, { ok: true });

  if (p.startsWith('/api/')) {
    const ip = clientIp(req);
    if (overLimit(`all|${ip}`, 600, 60_000)) throw httpErr(429, 'Слишком много запросов. Подожди минуту.');
    if (m === 'POST' && (p.startsWith('/api/invites/') || p === '/api/setup')
      && overLimit(`inv|${ip}`, 30, 10 * 60_000)) throw httpErr(429, 'Слишком много попыток. Подожди 10 минут.');
  }

  if (m !== 'GET' && m !== 'HEAD') {
    if (!/^application\/json/i.test(req.headers['content-type'] || '')) throw httpErr(415, 'Нужен JSON');
    const origin = req.headers.origin;
    if (origin) {
      let host = '';
      try { host = new URL(origin).host; } catch { /* пусто */ }
      if (host !== req.headers.host) throw httpErr(403, 'Запрещено');
    }
  }

  if (p === '/api/status' && m === 'GET') {
    const {CLUB_NAME:name, CLUB_ADDRESS:address, CLUB_EMAIL:email, CLUB_DETAILS:details, CLUB_PRIVACY:privacy} = process.env;
    const operator = name || address || email || details || privacy ? {name,address,email,details,privacy} : undefined;
    return send(res, 200, { setup: !(await hasCoach()), needCode: !!SETUP_CODE, operator });
  }

  if (p === '/api/setup' && m === 'POST') {
    const b = await readBody(req);
    if (await hasCoach()) throw httpErr(409, 'Тренер уже создан');
    const k = `su|${clientIp(req)}`;
    if (blocked(k, 5)) throw httpErr(429, 'Слишком много попыток. Подожди 10 минут.');
    addFail(k); // код установки подбирать нельзя
    const a = Buffer.from(sha(String(b.code || '')));
    const c = Buffer.from(sha(SETUP_CODE));
    if (!crypto.timingSafeEqual(a, c)) throw httpErr(403, 'Неверный код установки');
    fails.delete(k);
    const l = checkLogin(b.login);
    const pw = checkPass(b.password, 'coach', l);
    const { salt, hash } = await hashPw(pw); // долгое — до транзакции
    const gid = () => 'g' + crypto.randomBytes(4).toString('hex');
    const sid = await transaction(async () => {
      // проверка и вставка в одной транзакции: иначе два запроса создадут двух главных
      if (await hasCoach()) throw httpErr(409, 'Тренер уже создан');
      const { id } = await db.get("INSERT INTO users(role,login,salt,hash,is_admin) VALUES('coach',?,?,?,1) RETURNING id", l, salt, hash);
      await saveApp({ kids: [], groups: [{ id: gid(), name: 'Младшая' }, { id: gid(), name: 'Старшая' }], kom: {} });
      return startSession(id);
    });
    return send(res, 200, { role: 'coach' }, { 'Set-Cookie': cookie(req, sid, SESSION_MS / 1000) });
  }

  if (p === '/api/invites' && m === 'POST') {
    const b = await readBody(req, 2048);
    const admin = needAdmin(await currentUser(req));
    return send(res, 201, await transaction(() => createInvitation(admin, b)));
  }
  if ((p === '/api/invites/check' || p === '/api/invites/accept') && m === 'POST') {
    const b = await readBody(req, 2048);
    const row = await invitation(b.token);
    if (p.endsWith('/check')) return send(res, 200, { login: row.login, role: row.role });
    if (b.agree !== PRIVACY_VER) throw bad('Подтвердите согласие с политикой данных');
    const { salt, hash } = await hashPw(checkPass(b.password, row.role, row.login));
    const sid = await transaction(async () => {
      // Ссылка могла быть отозвана или использована во время scrypt.
      const user = await invitation(b.token);
      await replacePassword(user.id, salt, hash);
      await db.run('UPDATE users SET privacy_at=?, privacy_ver=? WHERE id=?', Date.now(), PRIVACY_VER, user.id);
      const old = sidOf(req);
      if (old) await db.run('DELETE FROM sessions WHERE token=?', sha(old));
      return startSession(user.id);
    });
    return send(res, 200, { role: row.role }, { 'Set-Cookie': cookie(req, sid, SESSION_MS / 1000) });
  }

  if (p === '/api/login' && m === 'POST') {
    const b = await readBody(req);
    if (typeof b.login !== 'string' || typeof b.password !== 'string') throw bad('Введите логин и пароль');
    if (b.login.length > 100 || b.password.length > 200) throw bad('Введите логин и пароль');
    const role = b.role === 'coach' || b.role === 'parent' ? b.role : '';
    return login(req, res, b, b.login.trim(), b.password, role);
  }

  if (p === '/api/logout' && m === 'POST') {
    const t = sidOf(req);
    if (req.headers['x-diary-session'] && !(await currentUser(req))) throw httpErr(401, 'Нужен вход');
    if (t) await db.run('DELETE FROM sessions WHERE token=?', sha(t));
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, '', 0) });
  }

  if (p === '/api/me/photos' && m === 'PUT') {
    const b = await readBody(req);
    const u = await currentUser(req);
    if (!u || u.role !== 'parent') throw httpErr(403, 'Запрещено');
    if (typeof b.allow !== 'boolean' || b.kidId !== u.kid_id || b.notice !== 'photos-1') throw bad('Проверьте данные');
    await transaction(async () => {
      // читаем данные внутри транзакции: иначе затрём то, что тренер сохранил в эту же секунду
      const { data } = await getApp();
      const kid = data.kids.find(k => k.id === u.kid_id);
      if (!kid) throw httpErr(404, 'Ребёнок не найден');
      if (b.allow) {
        await db.run('INSERT INTO photo_permissions(kid_id,parent_id,granted_at,notice) VALUES(?,?,?,?) ON CONFLICT DO NOTHING', kid.id, u.id, Date.now(), b.notice);
      } else {
        await db.run('DELETE FROM photo_permissions WHERE kid_id=?', kid.id);
        await db.run('DELETE FROM photos WHERE kid_id=?', kid.id);
        kid.avatar = null;
        for (const entry of kid.sessions) entry.photos = [];
      }
      await saveApp(data);
    });
    return send(res, 200, {ok:true});
  }

  if (p === '/api/state' && m === 'GET') {
    const u = await currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const { rev, data } = await getApp();
    const tag = sessionTag(sidOf(req));
    const allowed = await permittedKids();
    if (u.role === 'coach') {
      const mine = coachGroups(u, data);
      const seen = mine === null ? data : {
        groups: data.groups.filter((g) => mine.has(g.id)),
        kids: data.kids.filter((k) => inScope(mine, k.gid)),
        kom: Object.fromEntries(Object.entries(data.kom || {}).filter(([key]) => komScope(mine, key))),
      };
      const ids = new Set(seen.kids.map((k) => k.id));
      const parents = (await db.all("SELECT kid_id AS \"kidId\", login, hash='' AS pending FROM users WHERE role='parent'"))
        .filter(r => ids.has(r.kidId) && (u.is_admin || !r.pending))
        .map(r => u.is_admin ? { kidId: r.kidId, login: r.login, pending: !!r.pending } : { kidId: r.kidId });
      const coaches = u.is_admin
        ? (await db.all("SELECT login, is_admin AS admin, hash='' AS pending FROM users WHERE role='coach' ORDER BY is_admin DESC, id")).map((r) => ({ login: r.login, admin: !!r.admin, pending: !!r.pending }))
        : undefined;
      const ctx = { ...(await chatCtx()), data };
      const contacts = seen.kids.filter(k => parents.some(p => p.kidId === k.id && !p.pending))
        .flatMap(k => chatThreads(k.id, ctx).filter(t => canThread(u, k.id, t, data)).map(to => ({ kidId: k.id, to })));
      return send(res, 200, { tag, role: 'coach', contacts, login: u.login, admin: !!u.is_admin, rev, ...seen, parents, coaches, photoKids: seen.kids.filter(k => allowed.has(k.id)).map(k => k.id) });
    }
    const kid = data.kids.find((k) => k.id === u.kid_id);
    if (!kid) throw httpErr(404, 'Ребёнок не найден');
    const grp = data.groups.find((g) => g.id === kid.gid);
    const { active } = await chatCtx();
    const group = grp ? { ...grp, coaches: (grp.coaches || []).filter(c => active.has(c)) } : null;
    // сколько раз ребёнка выбирали гимнасткой месяца — нужно для награды
    const koms = Object.values(data.kom || {}).filter((v) => v === kid.id).length;
    return send(res, 200, { tag, role: 'parent', login: u.login, kid: { ...kid, koms }, group, storedPhotos: !!(await db.get('SELECT 1 FROM photos WHERE kid_id=? LIMIT 1', kid.id)), photoKids: allowed.has(kid.id) ? [kid.id] : [] });
  }

  if (p === '/api/state' && m === 'PUT') {
    needCoach(await currentUser(req));
    const b = await readBody(req, 12_000_000);
    const me = needCoach(await currentUser(req));
    const result = await transaction(async () => {
      const clean = cleanState(b, await photoOwners());
      const cur = await getApp();
      if (b.rev !== cur.rev) return { status: 409, body: { error: 'conflict', rev: cur.rev } };
      const accounts = await db.all("SELECT login FROM users WHERE role='coach'");
      const names = new Set(accounts.map(r => r.login));
      const logins = new Map(accounts.map(r => [loginKey(r.login), r.login]));
      const mine = coachGroups(me, cur.data);
      let next;
      if (mine === null) {
        // главный тренер меняет всё, включая состав тренеров в группах
        clean.groups.forEach((g, i) => {
          const src = Array.isArray(b.groups[i].coaches) ? b.groups[i].coaches : [];
          g.coaches = [...new Set(src.filter(x => isStr(x, 60)).map(x => names.has(x) ? x : logins.get(loginKey(x))).filter(Boolean))];
          if (g.coaches.length > 20) throw bad('Неверная группа');
        });
        next = clean;
      } else {
        // обычный тренер прислал только свою часть данных: вклеиваем её в общую,
        // группы и чужие дети остаются ровно такими, какими были
        const sent = new Map(clean.kids.map((k) => [k.id, k]));
        const known = new Set(cur.data.kids.map((k) => k.id));
        const kids = [];
        for (const k of cur.data.kids) {
          if (!inScope(mine, k.gid)) { kids.push(k); continue; }
          const s2 = sent.get(k.id);
          if (!s2) throw httpErr(403, 'Только для главного тренера');
          kids.push({ ...s2, gid: k.gid });
        }
        for (const k of clean.kids) {
          if (known.has(k.id)) continue;
          if (!inScope(mine, k.gid)) throw httpErr(403, 'Добавлять детей можно только в свою группу');
          kids.push(k);
        }
        const kom = Object.fromEntries(Object.entries(cur.data.kom || {}).filter(([key]) => !komScope(mine, key)));
        const seenIds = new Map(kids.filter(k => inScope(mine, k.gid)).map(k => [k.id, k.gid]));
        // наградить можно только ребёнка из своей группы
        for (const [key, val] of Object.entries(clean.kom)) if (komScope(mine, key) && seenIds.get(val) === key.split('|')[0]) kom[key] = val;
        const live = new Set(kids.map((k) => k.id));
        next = { groups: cur.data.groups, kids, kom: Object.fromEntries(Object.entries(kom).filter(([, v]) => live.has(v))) };
      }
      if (next.kids.length > 300 || Object.keys(next.kom).length > 2000) throw bad('Неверные данные');
      req.notes.push(...diffState(cur.data, next).slice(0, 200));
      await saveApp(next);
      const ids = next.kids.map((k) => k.id);
      for (const old of cur.data.kids) {
        if (!ids.includes(old.id)) await db.run('DELETE FROM photos WHERE kid_id=?', old.id);
      }
      const parents = await db.all("SELECT id,kid_id FROM users WHERE role='parent'");
      for (const pr of parents) {
        if (!ids.includes(pr.kid_id)) await db.run('DELETE FROM users WHERE id=?', pr.id);
      }
      for (const r of await db.all('SELECT DISTINCT kid_id FROM messages')) {
        if (!ids.includes(r.kid_id)) await db.run('DELETE FROM messages WHERE kid_id=?', r.kid_id);
      }
      return { status: 200, body: { rev: cur.rev + 1 } };
    });
    return send(res, result.status, result.body);
  }

  // Совместимость с версией 1. В новом интерфейсе выдаются только ссылки.
  if ((p === '/api/parents' || p === '/api/coaches') && m === 'POST') {
    const b = await readBody(req, 2048);
    const me = needAdmin(await currentUser(req));
    const role = p.endsWith('parents') ? 'parent' : 'coach';
    const l = checkLogin(b.login);
    const kidId = role === 'parent' ? (await scopeKid(me, b.kidId)).id : null;
    await ensureAvailable(l, kidId);
    const { salt, hash } = await hashPw(checkPass(b.password, role, l));
    await transaction(async () => {
      await ensureCurrent(req, me);
      if (kidId) await scopeKid(me, kidId);
      await ensureAvailable(l, kidId);
      await db.run('INSERT INTO users(role,login,salt,hash,kid_id) VALUES(?,?,?,?,?)', role, l, salt, hash, kidId);
    });
    return send(res, 200, { ok: true });
  }
  const account = p.match(/^\/api\/(coaches|parents)\/([^/]+)(\/password)?$/);
  if (account) {
    const b = m === 'PUT' ? await readBody(req, 2048) : {};
    const me = needAdmin(await currentUser(req));
    let name;
    try { name = decodeURIComponent(account[2]); } catch { throw bad('Неверный путь'); }
    const coach = account[1] === 'coaches';
    const row = coach ? await findUser(name) : await db.get("SELECT * FROM users WHERE role='parent' AND kid_id=?", name);
    if (!row || (coach && row.role !== 'coach')) throw httpErr(404, coach ? 'Тренер не найден' : 'Доступ не найден');
    if (row.is_admin) throw httpErr(403, 'Главного тренера менять нельзя');
    if (m === 'DELETE' && !account[3]) {
      await transaction(async () => {
        await db.run('DELETE FROM users WHERE id=?', row.id);
        const archive = 'archive:' + crypto.randomUUID();
        if (coach) {
          await db.run('UPDATE messages SET thread=? WHERE thread=?', archive, row.login);
          const { data } = await getApp();
          if (data.groups.some(g => g.coaches?.includes(row.login))) {
            for (const g of data.groups) g.coaches = (g.coaches || []).filter(x => x !== row.login);
            await saveApp(data);
          }
        } else {
          await db.run('UPDATE messages SET thread=? WHERE kid_id=?', archive, row.kid_id);
        }
      });
      return send(res, 200, { ok: true });
    }
    if (m === 'PUT' && account[3]) {
      const { salt, hash } = await hashPw(checkPass(b.password, row.role, row.login));
      await transaction(async () => {
        await ensureCurrent(req, me);
        if (!(await db.get('SELECT 1 FROM users WHERE id=? AND login=? AND hash=? AND is_admin=0', row.id, row.login, row.hash))) {
          throw httpErr(409, 'Доступ не найден');
        }
        await replacePassword(row.id, salt, hash);
      });
      return send(res, 200, { ok: true });
    }
  }

  if (p === '/api/chat/summary' && m === 'GET') {
    const u = await currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const last = (row) => row && { from: row.from_role, body: row.body.slice(0, 120), at: row.created };
    const stat = (from, kidId, thread) => db.get(
      `SELECT SUM(CASE WHEN from_role=? AND read=0 THEN 1 ELSE 0 END) AS unread, MAX(id) AS last_id
       FROM messages WHERE kid_id=? AND thread=?`, from, kidId, thread);
    const threads = [];
    if (u.role === 'parent') {
      for (const to of chatThreads(u.kid_id, await chatCtx())) {
        const r = await stat('coach', u.kid_id, to);
        threads.push({ kidId: u.kid_id, to, unread: r.unread || 0, last: last(r.last_id && await db.get('SELECT * FROM messages WHERE id=?', r.last_id)) || null });
      }
      return send(res, 200, { unread: threads.reduce((a, t) => a + t.unread, 0), threads });
    }
    const { data } = await getApp();
    const rows = (await db.all("SELECT DISTINCT kid_id, thread FROM messages WHERE thread=? OR (thread='' AND ?=1)", u.login, u.is_admin))
      .filter((r) => canThread(u, r.kid_id, r.thread, data));
    for (const r of rows) {
      const x = await stat('parent', r.kid_id, r.thread);
      threads.push({ kidId: r.kid_id, to: r.thread, unread: x.unread || 0, last: last(await db.get('SELECT * FROM messages WHERE id=?', x.last_id)) });
    }
    return send(res, 200, { unread: threads.reduce((a, t) => a + t.unread, 0), threads });
  }

  const cm = p.match(/^\/api\/chat\/([A-Za-z0-9_-]{2,40})(\/read)?$/);
  if (cm) {
    const b = m === 'POST' ? await readBody(req, 8192) : null;
    const u = await currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const kidId = cm[1];
    if (u.role === 'parent' && u.kid_id !== kidId) throw httpErr(404, 'Не найдено');
    const other = u.role === 'coach' ? 'parent' : 'coach'; // чьи сообщения читаем
    const out = (r) => ({ id: r.id, from: r.from_role, body: r.body, at: r.created, read: !!r.read, by: r.author || undefined });
    let asked; // ветка, которую просит клиент (undefined — выбрать по умолчанию)
    asked = url.searchParams.has('to') ? url.searchParams.get('to') : undefined;
    if (b && typeof b.to === 'string') asked = b.to;
    const to = await pickThread(u, kidId, asked);
    if (m === 'GET' && !cm[2]) {
      const after = Math.max(0, Number(url.searchParams.get('after')) || 0);
      const rows = await db.all('SELECT * FROM (SELECT * FROM messages WHERE kid_id=? AND thread=? AND id>? ORDER BY id DESC LIMIT 200) AS t ORDER BY id', kidId, to, after);
      return send(res, 200, { to, messages: rows.map(out) });
    }
    if (m === 'POST' && cm[2]) {
      await db.run('UPDATE messages SET read=1 WHERE kid_id=? AND thread=? AND from_role=? AND read=0', kidId, to, other);
      return send(res, 200, { ok: true });
    }
    if (m === 'POST' && !cm[2]) {
      const text = typeof b.body === 'string' ? b.body.trim() : '';
      if (!text) throw bad('Пустое сообщение');
      if (text.length > 1000) throw bad('Сообщение длиннее 1000 символов');
      if (u.role === 'coach') {
        if (!(await getApp()).data.kids.some((k) => k.id === kidId)) throw bad('Ребёнок не найден');
        if (!(await db.get("SELECT 1 FROM users WHERE role='parent' AND kid_id=? AND hash<>''", kidId))) throw httpErr(409, 'У этого ребёнка нет доступа родителя');
      }
      const now = Date.now();
      const hist = (chatRate.get(u.id) || []).filter((t) => now - t < 60000);
      if (hist.length >= 20) throw httpErr(429, 'Слишком часто. Подожди минуту.');
      hist.push(now); chatRate.set(u.id, hist);
      const row = await db.get('INSERT INTO messages(kid_id,from_role,body,created,thread,author) VALUES(?,?,?,?,?,?) RETURNING *',
        kidId, u.role, text, now, to, u.role === 'coach' ? u.login : null);
      return send(res, 200, out(row));
    }
  }

  if (p === '/api/photos' && m === 'POST') {
    needCoach(await currentUser(req));
    const b = await readBody(req, 3_000_000);
    const me = needCoach(await currentUser(req));
    if (!isStr(b.kidId, 40)) throw bad('Ребёнок не найден');
    await scopeKid(me, b.kidId);
    if (!(await permitted(b.kidId))) throw httpErr(403,'Нет согласия на фото');
    const mt = typeof b.data === 'string' && b.data.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    if (!mt) throw bad('Нужна картинка JPEG');
    const buf = Buffer.from(mt[1], 'base64');
    if (buf.length < 100 || buf.length > 1_500_000) throw bad('Фото слишком большое');
    if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) throw bad('Это не JPEG');
    const clean = stripJpegMeta(buf);
    if ((await db.get('SELECT COUNT(*) AS n FROM photos WHERE kid_id=?', b.kidId)).n >= 500) throw httpErr(429, 'Слишком много фото у одного ребёнка');
    const id = crypto.randomBytes(16).toString('hex');
    await db.run('INSERT INTO photos(id,kid_id,data,created) VALUES(?,?,?,?)', id, b.kidId, clean, Date.now());
    return send(res, 200, { id });
  }

  const ph = p.match(/^\/api\/photos\/([a-f0-9]{32})$/);
  if (ph && m === 'GET') {
    const u = await currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const row = await db.get('SELECT kid_id,data FROM photos WHERE id=?', ph[1]);
    if (!row || !(await permitted(row.kid_id)) || (u.role === 'parent' && u.kid_id !== row.kid_id)) throw httpErr(404, 'Не найдено');
    if (u.role === 'coach' && !u.is_admin) {
      const { data } = await getApp();
      const kid = data.kids.find((k) => k.id === row.kid_id);
      if (!kid || !inScope(coachGroups(u, data), kid.gid)) throw httpErr(404, 'Не найдено');
    }
    res.writeHead(200, {
      ...SEC, 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff', 'Content-Length': row.data.length,
    });
    return res.end(Buffer.from(row.data));
  }

  if (p === '/api/me/password' && m === 'PUT') {
    const b = await readBody(req, 2048);
    const u = await requireUser(req);
    const full = await db.get('SELECT * FROM users WHERE id=?', u.id);
    const k = `pw|${u.id}`;
    if (blocked(k, 8)) throw httpErr(429, 'Слишком много попыток. Подожди 10 минут.');
    addFail(k);
    if (!(await checkPw(full, String(b.oldPassword || '')))) throw httpErr(403, 'Старый пароль неверный');
    fails.delete(k);
    if (b.password === b.oldPassword) throw bad('Выберите другой пароль');
    const { salt, hash } = await hashPw(checkPass(b.password, u.role, u.login));
    const token = await transaction(async () => {
      await ensureCurrent(req, u);
      await replacePassword(u.id, salt, hash);
      return startSession(u.id);
    });
    return send(res, 200, { ok: true, tag: sessionTag(token) }, { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) });
  }

  if (p === '/api/audit' && m === 'GET') {
    needAdmin(await currentUser(req));
    const before = Number(url.searchParams.get('before')) || Number.MAX_SAFE_INTEGER;
    const rows = await db.all('SELECT id,at,who,ip,action,status,detail FROM audit WHERE id<? ORDER BY id DESC LIMIT 200', before);
    return send(res, 200, { rows });
  }

  if (p.startsWith('/api/')) throw httpErr(404, 'Не найдено');
  return serveStatic(req, res, p);
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json',
};
const SEC = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  // страница не делит окно и ресурсы с чужими сайтами
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Permitted-Cross-Domain-Policies': 'none',
  // год только по https, иначе первый заход по http можно перехватить
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};
function serveStatic(req, res, p) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw httpErr(405, 'Метод не поддерживается');
  let rel;
  try { rel = decodeURIComponent(p); } catch { throw bad('Неверный путь'); }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB + path.sep)) throw httpErr(404, 'Не найдено');
  let st;
  try { st = fs.statSync(file); } catch { throw httpErr(404, 'Не найдено'); }
  if (!st.isFile()) throw httpErr(404, 'Не найдено');
  const type = MIME[path.extname(file)];
  if (!type) throw httpErr(404, 'Не найдено');
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache', ...SEC });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  req.notes = [];
  try {
    const url = new URL(req.url, 'http://x');
    req.auditPath = url.pathname;
    await route(req, res, url);
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    if (status !== 500 && e.message) req.notes.push(e.message);
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Ошибка сервера' : e.message });
    else res.end();
  }
  if (req.auditPath) writeAudit(req, res.statusCode).catch((e) => console.error('Журнал не записан:', e.message));
});

// уборка: старые сессии и записи о неудачных входах
async function cleanup() {
  await db.run('DELETE FROM invitations WHERE expires<=?', Date.now());
  await db.run('DELETE FROM sessions WHERE created<?', Date.now() - SESSION_MS);
  await db.run('DELETE FROM audit WHERE at<?', Date.now() - AUDIT_DAYS * 864e5);
  // фото, на которые больше нет ссылок (удалённый ребёнок, убранная тренировка), стираем через час
  await transaction(async () => {
    const used = new Set();
    for (const k of (await getApp()).data.kids) {
      if (k.avatar) used.add(k.avatar);
      for (const s of k.sessions) for (const id of s.photos || []) used.add(id);
    }
    const old = Date.now() - 3600 * 1000;
    for (const r of await db.all('SELECT id FROM photos WHERE created<?', old)) {
      if (!used.has(r.id)) await db.run('DELETE FROM photos WHERE id=?', r.id);
    }
  });
  for (const [k, f] of fails) if (f.until <= Date.now()) fails.delete(k);
  for (const [k, h] of chatRate) if (h.at(-1) < Date.now() - 60000) chatRate.delete(k);
  for (const [k, h] of hits) if (h.until <= Date.now()) hits.delete(k);
}

async function start() {
  db = DATABASE_URL ? await openPostgres() : openSqlite();
  await cleanup();
  setInterval(() => cleanup().catch((e) => console.error('Уборка не удалась:', e.message)), 3600 * 1000).unref();
  await new Promise((resolve) => server.listen(PORT, HOST, resolve));
  console.log(`Звёздочки: http://localhost:${PORT}  (данные: ${db.kind}, ${db.where})`);
  // без своего SETUP_CODE код виден только тому, кто смотрит лог сервера
  if (SETUP_CODE_MADE && !(await hasCoach())) console.log(`Код установки (одноразовый, для создания тренера): ${SETUP_CODE}`);
}
// Render и Docker останавливают контейнер сигналом: дописываем начатое и закрываем базу.
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.once(sig, () => {
    server.close(() => Promise.resolve(db && db.close()).finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 8000).unref();
  });
}

if (require.main === module) {
  start().catch((e) => { console.error('Сервер не запущен:', e); process.exit(1); });
}
module.exports = { server, start, get db() { return db; } };
