'use strict';
/**
 * Звёздочки — сервер (без зависимостей, нужен Node.js >= 22.13).
 * Данные: SQLite-файл в DATA_DIR. Пароли: scrypt с солью. Сессии: случайный токен в HttpOnly-cookie.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { DatabaseSync } = require('node:sqlite');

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
const MIN_PW = { coach: 10, parent: 8 };
// самые ходовые пароли и клавиатурные ряды: их подбирают первыми
const WEAK = new Set(['password', 'passwort', 'qwertyui', 'qwertyuiop', 'qwerty123', 'qwertz123',
  '12345678', '123456789', '1234567890', '11111111', '87654321', 'iloveyou', 'princess', 'sunshine',
  'football', 'baseball', 'superman', 'trustno1', 'starwars', 'whatever', 'computer', 'michelle',
  'jennifer', 'parol123', 'parolparol', 'gymnastics', 'gimnastika', 'admin123', 'administrator',
  'letmein123', 'welcome123', 'passw0rd', 'p@ssword', 'zxcvbnm123', 'qazwsxedc']);

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'gym.db'));
db.exec(`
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
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created INTEGER NOT NULL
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
`);
// переписка идёт по веткам «ребёнок — тренер»; '' — общая ветка (старые сообщения и группы без тренеров)
const msgCols = db.prepare('PRAGMA table_info(messages)').all();
if (!msgCols.some((c) => c.name === 'thread')) db.exec("ALTER TABLE messages ADD COLUMN thread TEXT NOT NULL DEFAULT ''");
if (!msgCols.some((c) => c.name === 'author')) db.exec('ALTER TABLE messages ADD COLUMN author TEXT');
// пароли больше не хранятся в обратимом виде: вычищаем копии из старых баз
if (db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'pw_enc')) db.exec('UPDATE users SET pw_enc=NULL');
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'is_admin')) {
  db.exec('ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0');
  // уже существующий первый тренер становится главным
  db.exec("UPDATE users SET is_admin=1 WHERE id=(SELECT MIN(id) FROM users WHERE role='coach')");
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
const STICKERS = ['bow', 'flower', 'heart', 'cup', 'gold', 'shoes', 'fly', 'rainbow', 'cake', 'rocket', 'help', 'bulb'];
const PID = /^[a-f0-9]{32}$/;
const isStr = (v, max) => typeof v === 'string' && v.length <= max;

async function hashPw(pw, saltHex) {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const h = await scrypt(pw, salt, 64);
  return { salt: salt.toString('hex'), hash: h.toString('hex') };
}
const DUMMY = { salt: '00'.repeat(16), hash: '00'.repeat(64) };
async function checkPw(user, pw) {
  const u = user || DUMMY; // одинаковое время ответа для несуществующего логина
  const h = await scrypt(pw, Buffer.from(u.salt, 'hex'), 64);
  const ok = crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex'));
  return !!user && ok;
}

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
  if (/^(?:0?1?2?3?4?5?6?7?8?9?)+$/.test(p) && /^\d+$/.test(p)) throw bad('Такой пароль слишком простой, придумай другой');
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
const photoOk = (id, kidId) => typeof id === 'string' && PID.test(id)
  && (db.prepare('SELECT kid_id FROM photos WHERE id=?').get(id) || {}).kid_id === kidId;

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
function cookie(req, value, maxAge) {
  return `sid=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}
function startSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token,user_id,created) VALUES(?,?,?)').run(sha(token), userId, Date.now());
  return token;
}
function currentUser(req) {
  const t = parseCookies(req).sid;
  if (!t) return null;
  const row = db.prepare(
    'SELECT u.id,u.role,u.login,u.kid_id,u.is_admin,s.created FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?'
  ).get(sha(t));
  if (!row) return null;
  if (Date.now() - row.created > SESSION_MS) {
    db.prepare('DELETE FROM sessions WHERE token=?').run(sha(t));
    return null;
  }
  return row;
}
function clientIp(req) {
  const direct = req.socket.remoteAddress || '';
  if (!TRUST_PROXY) return direct;
  const chain = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  return chain.length >= TRUST_PROXY ? chain[chain.length - TRUST_PROXY] : direct;
}

/* ---------- данные приложения ---------- */
const getApp = () => {
  const r = db.prepare('SELECT rev,data FROM app WHERE id=1').get();
  return { rev: r.rev, data: JSON.parse(r.data) };
};
const hasCoach = () => !!db.prepare("SELECT 1 FROM users WHERE role='coach'").get();

function cleanState(b) {
  if (!b || typeof b !== 'object') throw bad('Неверные данные');
  if (!Array.isArray(b.groups) || b.groups.length > 50) throw bad('Неверные группы');
  const gids = new Set();
  const groups = b.groups.map((g) => {
    if (!g || !ID.test(g.id) || !isStr(g.name, 40) || !g.name.trim() || gids.has(g.id)) throw bad('Неверная группа');
    gids.add(g.id);
    return { id: g.id, name: g.name.trim() };
  });
  if (!Array.isArray(b.kids) || b.kids.length > 300) throw bad('Неверный список детей');
  const kids = [];
  const kidIds = new Set();
  for (const k of b.kids) {
    if (!k || !ID.test(k.id) || !isStr(k.name, 40) || !k.name.trim() || kidIds.has(k.id)) throw bad('Неверные данные ребёнка');
    if (!Array.isArray(k.sessions) || k.sessions.length > 3000) throw bad('Слишком много тренировок');
    kidIds.add(k.id);
    const sessions = k.sessions.map((s) => {
      if (!s || !DATE.test(s.date)) throw bad('Неверная дата');
      const note = isStr(s.note, 200) ? s.note.trim() : '';
      const photos = Array.isArray(s.photos) ? s.photos.filter((id) => photoOk(id, k.id)).slice(0, 6) : [];
      if (s.present === false) return { date: s.date, present: false, r: {}, note, photos };
      const r = {};
      for (const c of CRIT) {
        const v = s.r && s.r[c];
        if (!Number.isInteger(v) || v < 1 || v > 5) throw bad('Оценка должна быть от 1 до 5');
        r[c] = v;
      }
      return { date: s.date, present: true, r, note, photos };
    });
    kids.push({
      id: k.id, name: k.name.trim(), gid: gids.has(k.gid) ? k.gid : null,
      birth: cleanBirth(k.birth), parent: cleanText(k.parent, 60, 'Имя родителя'), phone: cleanPhone(k.phone),
      avatar: photoOk(k.avatar, k.id) ? k.avatar : null, sessions,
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
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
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
  const ip = clientIp(req);
  const name = String(login).slice(0, 100).toLowerCase();
  const k1 = `ip|${ip}`;
  const k2 = `lg|${ip}|${name}`;
  const k3 = `ac|${name}`; // перебор одного аккаунта с разных адресов
  if (blocked(k1, 40) || blocked(k2, 8) || blocked(k3, 25)) throw httpErr(429, 'Слишком много попыток. Подожди 10 минут.');
  // засчитываем попытку ДО долгого scrypt, иначе параллельная пачка проходит мимо лимита
  addFail(k2); addFail(k1); addFail(k3);
  const user = db.prepare('SELECT * FROM users WHERE login=?').get(String(login));
  const ok = await checkPw(user, String(password));
  if (!ok) throw httpErr(401, 'Неверный логин или пароль');
  fails.delete(k2); unFail(k1); unFail(k3);
  // вход разделён на страницы тренера и родителя: подсказываем, если человек не на своей
  if (role && user.role !== role) {
    throw httpErr(403, user.role === 'coach'
      ? 'Это аккаунт тренера — войди через «Я тренер»'
      : 'Это аккаунт родителя — войди на странице для родителей');
  }
  const token = startSession(user.id);
  send(res, 200, { role: user.role }, { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) });
}

// Вырезаем APPn и COM: там живут EXIF с координатами съёмки и прочие следы.
function stripJpegMeta(buf) {
  const out = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 3 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    if (marker === 0xda) { out.push(buf.subarray(i)); return Buffer.concat(out); } // пошли пиксели
    const len = buf.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > buf.length) break;
    const meta = (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
    if (!meta) out.push(buf.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return buf; // разобрать не вышло — отдаём как есть, формат уже проверен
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
function scopeKid(u, kidId) {
  const { data } = getApp();
  const kid = data.kids.find((k) => k.id === kidId);
  if (!kid) throw bad('Ребёнок не найден');
  if (!inScope(coachGroups(u, data), kid.gid)) throw httpErr(403, 'Этот ребёнок не в твоей группе');
  return kid;
}

/* ---------- ветки переписки ---------- */
// С кем у ребёнка можно переписываться: тренеры его группы, а если их нет — общая ветка.
// Старые сообщения общей ветки остаются доступны, пока они есть.
function chatThreads(kidId) {
  const { data } = getApp();
  const kid = data.kids.find((k) => k.id === kidId);
  const group = kid && data.groups.find((g) => g.id === kid.gid);
  const list = group && (group.coaches || []).length ? [...group.coaches] : [''];
  if (!list.includes('') && db.prepare("SELECT 1 FROM messages WHERE kid_id=? AND thread=''").get(kidId)) list.push('');
  return list;
}
// Тренер читает переписку, только пока ребёнок в его группе: ушёл из группы —
// доступ к истории закрыт. Главный видит всё.
function canThread(u, kidId, thread) {
  if (u.is_admin) return true;
  const { data } = getApp();
  const kid = data.kids.find((k) => k.id === kidId);
  if (!kid || !inScope(coachGroups(u, data), kid.gid)) return false;
  return !thread || thread === u.login;
}
function pickThread(u, kidId, asked) {
  const all = chatThreads(kidId);
  if (u.role === 'parent') {
    const t = asked === undefined ? (all.length === 1 ? all[0] : null) : asked;
    if (t === null) throw bad('Выбери тренера');
    if (!all.includes(t)) throw httpErr(404, 'Не найдено');
    return t;
  }
  if (asked === undefined) {
    const t = all.includes(u.login) ? u.login : all.length === 1 ? all[0] : u.is_admin ? all[0] : null;
    if (t === null) throw httpErr(403, 'Это переписка другого тренера');
    asked = t;
  }
  // у тренера есть ветки, даже если ребёнок уже вышел из группы — только не чужие
  if (!canThread(u, kidId, asked)) throw httpErr(403, 'Это переписка другого тренера');
  if (!all.includes(asked) && !db.prepare('SELECT 1 FROM messages WHERE kid_id=? AND thread=?').get(kidId, asked)) throw httpErr(404, 'Не найдено');
  return asked;
}

async function route(req, res, url) {
  const m = req.method;
  const p = url.pathname;

  if (p === '/healthz') return send(res, 200, { ok: true });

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
    return send(res, 200, { setup: !hasCoach(), needCode: !!SETUP_CODE });
  }

  if (p === '/api/setup' && m === 'POST') {
    const b = await readBody(req);
    if (hasCoach()) throw httpErr(409, 'Тренер уже создан');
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
    let id;
    db.exec('BEGIN IMMEDIATE');
    try {
      // проверка и вставка в одной транзакции: иначе два запроса создадут двух главных
      if (hasCoach()) { db.exec('ROLLBACK'); throw httpErr(409, 'Тренер уже создан'); }
      id = Number(db.prepare("INSERT INTO users(role,login,salt,hash,is_admin) VALUES('coach',?,?,?,1)").run(l, salt, hash).lastInsertRowid);
      db.prepare('UPDATE app SET rev=rev+1,data=? WHERE id=1').run(JSON.stringify({
        kids: [], groups: [{ id: gid(), name: 'Младшая' }, { id: gid(), name: 'Старшая' }], kom: {},
      }));
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch { /* уже закрыто */ }
      throw e;
    }
    return send(res, 200, { role: 'coach' }, { 'Set-Cookie': cookie(req, startSession(id), SESSION_MS / 1000) });
  }

  if (p === '/api/login' && m === 'POST') {
    const b = await readBody(req);
    if (typeof b.login !== 'string' || typeof b.password !== 'string') throw bad('Введите логин и пароль');
    if (b.login.length > 100 || b.password.length > 200) throw bad('Введите логин и пароль');
    const role = b.role === 'coach' || b.role === 'parent' ? b.role : '';
    return login(req, res, b, b.login.trim(), b.password, role);
  }

  if (p === '/api/logout' && m === 'POST') {
    const t = parseCookies(req).sid;
    if (t) db.prepare('DELETE FROM sessions WHERE token=?').run(sha(t));
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, '', 0) });
  }

  if (p === '/api/state' && m === 'GET') {
    const u = currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const { rev, data } = getApp();
    if (u.role === 'coach') {
      const mine = coachGroups(u, data);
      const seen = mine === null ? data : {
        groups: data.groups.filter((g) => mine.has(g.id)),
        kids: data.kids.filter((k) => inScope(mine, k.gid)),
        kom: Object.fromEntries(Object.entries(data.kom || {}).filter(([key]) => komScope(mine, key))),
      };
      const ids = new Set(seen.kids.map((k) => k.id));
      // пароли не отдаём никогда: тренер видит новый пароль только в момент его создания
      const parents = db.prepare("SELECT kid_id AS kidId, login FROM users WHERE role='parent'").all()
        .filter((r) => ids.has(r.kidId))
        .map((r) => ({ kidId: r.kidId, login: r.login }));
      const coaches = u.is_admin
        ? db.prepare("SELECT login, is_admin AS admin FROM users WHERE role='coach' ORDER BY is_admin DESC, id").all().map((r) => ({ login: r.login, admin: !!r.admin }))
        : undefined;
      return send(res, 200, { role: 'coach', login: u.login, admin: !!u.is_admin, rev, ...seen, parents, coaches });
    }
    const kid = data.kids.find((k) => k.id === u.kid_id);
    if (!kid) throw httpErr(404, 'Ребёнок не найден');
    const group = data.groups.find((g) => g.id === kid.gid) || null;
    // сколько раз ребёнка выбирали гимнасткой месяца — нужно для награды
    const koms = Object.values(data.kom || {}).filter((v) => v === kid.id).length;
    return send(res, 200, { role: 'parent', kid: { ...kid, koms }, group });
  }

  if (p === '/api/state' && m === 'PUT') {
    const me = needCoach(currentUser(req));
    const b = await readBody(req);
    const clean = cleanState(b);
    db.exec('BEGIN IMMEDIATE');
    try {
      const cur = getApp();
      if (b.rev !== cur.rev) {
        db.exec('ROLLBACK');
        return send(res, 409, { error: 'conflict', rev: cur.rev });
      }
      const logins = new Map(db.prepare("SELECT login FROM users WHERE role='coach'").all().map((r) => [r.login.toLowerCase(), r.login]));
      const mine = coachGroups(me, cur.data);
      let next;
      if (mine === null) {
        // главный тренер меняет всё, включая состав тренеров в группах
        clean.groups.forEach((g, i) => {
          const src = Array.isArray(b.groups[i].coaches) ? b.groups[i].coaches : [];
          g.coaches = [...new Set(src.filter((x) => typeof x === 'string' && logins.has(x.toLowerCase())).map((x) => logins.get(x.toLowerCase())))].slice(0, 20);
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
          if (s2) kids.push({ ...s2, gid: inScope(mine, s2.gid) ? s2.gid : k.gid }); // увести из своей группы нельзя
        }
        for (const k of clean.kids) {
          if (known.has(k.id)) continue;
          if (!inScope(mine, k.gid)) throw httpErr(403, 'Добавлять детей можно только в свою группу');
          kids.push(k);
        }
        const kom = Object.fromEntries(Object.entries(cur.data.kom || {}).filter(([key]) => !komScope(mine, key)));
        const seenIds = new Set(cur.data.kids.filter((k) => inScope(mine, k.gid)).map((k) => k.id));
        clean.kids.forEach((k) => { if (inScope(mine, k.gid)) seenIds.add(k.id); });
        // наградить можно только ребёнка из своей группы
        for (const [key, val] of Object.entries(clean.kom)) if (komScope(mine, key) && seenIds.has(val)) kom[key] = val;
        const live = new Set(kids.map((k) => k.id));
        next = { groups: cur.data.groups, kids, kom: Object.fromEntries(Object.entries(kom).filter(([, v]) => live.has(v))) };
      }
      db.prepare('UPDATE app SET rev=rev+1,data=? WHERE id=1').run(JSON.stringify(next));
      const ids = next.kids.map((k) => k.id);
      const parents = db.prepare("SELECT id,kid_id FROM users WHERE role='parent'").all();
      for (const pr of parents) {
        if (!ids.includes(pr.kid_id)) db.prepare('DELETE FROM users WHERE id=?').run(pr.id);
      }
      for (const r of db.prepare('SELECT DISTINCT kid_id FROM messages').all()) {
        if (!ids.includes(r.kid_id)) db.prepare('DELETE FROM messages WHERE kid_id=?').run(r.kid_id);
      }
      db.exec('COMMIT');
      return send(res, 200, { rev: cur.rev + 1 });
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch { /* уже закрыто */ }
      throw e;
    }
  }

  if (p === '/api/parents' && m === 'POST') {
    const me = needCoach(currentUser(req));
    const b = await readBody(req);
    const l = checkLogin(b.login);
    const pw = checkPass(b.password, 'parent', l);
    if (!isStr(b.kidId, 40)) throw bad('Ребёнок не найден');
    scopeKid(me, b.kidId);
    if (db.prepare("SELECT 1 FROM users WHERE role='parent' AND kid_id=?").get(b.kidId)) throw httpErr(409, 'Доступ для этого ребёнка уже есть');
    if (db.prepare('SELECT 1 FROM users WHERE login=?').get(l)) throw httpErr(409, 'Такой логин уже занят');
    const { salt, hash } = await hashPw(pw);
    db.prepare("INSERT INTO users(role,login,salt,hash,kid_id) VALUES('parent',?,?,?,?)").run(l, salt, hash, b.kidId);
    return send(res, 200, { ok: true });
  }

  if (p === '/api/coaches' && m === 'POST') {
    needAdmin(currentUser(req));
    const b = await readBody(req);
    const l = checkLogin(b.login);
    const pw = checkPass(b.password, 'coach', l);
    if (db.prepare('SELECT 1 FROM users WHERE login=?').get(l)) throw httpErr(409, 'Такой логин уже занят');
    const { salt, hash } = await hashPw(pw);
    db.prepare("INSERT INTO users(role,login,salt,hash) VALUES('coach',?,?,?)").run(l, salt, hash);
    return send(res, 200, { ok: true });
  }

  const com = p.match(/^\/api\/coaches\/([^/]{3,30})(\/password)?$/);
  if (com) {
    const me = needAdmin(currentUser(req));
    let login; try { login = decodeURIComponent(com[1]); } catch { throw bad('Неверный путь'); }
    const row = db.prepare("SELECT id,is_admin,login FROM users WHERE role='coach' AND login=?").get(login);
    if (!row) throw httpErr(404, 'Тренер не найден');
    if (row.id === me.id || row.is_admin) throw httpErr(403, 'Главного тренера менять нельзя');
    if (m === 'DELETE' && !com[2]) {
      db.prepare('DELETE FROM users WHERE id=?').run(row.id);
      // логин могут выдать заново — его переписки не должны достаться тёзке
      db.prepare("UPDATE messages SET thread='' WHERE thread=?").run(row.login);
      const cur = getApp();
      if (cur.data.groups.some((g) => (g.coaches || []).includes(row.login))) {
        cur.data.groups.forEach((g) => { g.coaches = (g.coaches || []).filter((x) => x !== row.login); });
        db.prepare('UPDATE app SET rev=rev+1,data=? WHERE id=1').run(JSON.stringify(cur.data));
      }
      return send(res, 200, { ok: true });
    }
    if (m === 'PUT' && com[2]) {
      const b = await readBody(req);
      const { salt, hash } = await hashPw(checkPass(b.password, 'coach', row.login));
      db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').run(salt, hash, row.id);
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.id);
      return send(res, 200, { ok: true });
    }
  }

  if (p === '/api/chat/summary' && m === 'GET') {
    const u = currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const last = (row) => row && { from: row.from_role, body: row.body.slice(0, 120), at: row.created };
    const stat = db.prepare(
      `SELECT SUM(CASE WHEN from_role=? AND read=0 THEN 1 ELSE 0 END) AS unread, MAX(id) AS last_id
       FROM messages WHERE kid_id=? AND thread=?`);
    if (u.role === 'parent') {
      const threads = chatThreads(u.kid_id).map((to) => {
        const r = stat.get('coach', u.kid_id, to);
        return { kidId: u.kid_id, to, unread: r.unread || 0, last: last(r.last_id && db.prepare('SELECT * FROM messages WHERE id=?').get(r.last_id)) || null };
      });
      return send(res, 200, { unread: threads.reduce((a, t) => a + t.unread, 0), threads });
    }
    const threads = db.prepare('SELECT DISTINCT kid_id, thread FROM messages').all()
      .filter((r) => canThread(u, r.kid_id, r.thread))
      .map((r) => {
        const x = stat.get('parent', r.kid_id, r.thread);
        return { kidId: r.kid_id, to: r.thread, unread: x.unread || 0, last: last(db.prepare('SELECT * FROM messages WHERE id=?').get(x.last_id)) };
      });
    return send(res, 200, { unread: threads.reduce((a, t) => a + t.unread, 0), threads });
  }

  const cm = p.match(/^\/api\/chat\/([A-Za-z0-9_-]{2,40})(\/read)?$/);
  if (cm) {
    const u = currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const kidId = cm[1];
    if (u.role === 'parent' && u.kid_id !== kidId) throw httpErr(404, 'Не найдено');
    const other = u.role === 'coach' ? 'parent' : 'coach'; // чьи сообщения читаем
    const out = (r) => ({ id: r.id, from: r.from_role, body: r.body, at: r.created, read: !!r.read, by: r.author || undefined });
    let asked; // ветка, которую просит клиент (undefined — выбрать по умолчанию)
    if (m === 'GET') asked = url.searchParams.has('to') ? url.searchParams.get('to') : undefined;
    const b = m === 'POST' && !cm[2] ? await readBody(req) : null;
    if (b && typeof b.to === 'string') asked = b.to;
    const to = pickThread(u, kidId, asked);
    if (m === 'GET' && !cm[2]) {
      const after = Math.max(0, Number(url.searchParams.get('after')) || 0);
      const rows = db.prepare('SELECT * FROM (SELECT * FROM messages WHERE kid_id=? AND thread=? AND id>? ORDER BY id DESC LIMIT 200) ORDER BY id').all(kidId, to, after);
      return send(res, 200, { to, messages: rows.map(out) });
    }
    if (m === 'POST' && cm[2]) {
      db.prepare('UPDATE messages SET read=1 WHERE kid_id=? AND thread=? AND from_role=? AND read=0').run(kidId, to, other);
      return send(res, 200, { ok: true });
    }
    if (m === 'POST' && !cm[2]) {
      const text = typeof b.body === 'string' ? b.body.trim() : '';
      if (!text) throw bad('Пустое сообщение');
      if (text.length > 1000) throw bad('Сообщение длиннее 1000 символов');
      if (u.role === 'coach') {
        if (!getApp().data.kids.some((k) => k.id === kidId)) throw bad('Ребёнок не найден');
        if (!db.prepare("SELECT 1 FROM users WHERE role='parent' AND kid_id=?").get(kidId)) throw httpErr(409, 'У этого ребёнка нет доступа родителя');
      }
      const now = Date.now();
      const hist = (chatRate.get(u.id) || []).filter((t) => now - t < 60000);
      if (hist.length >= 20) throw httpErr(429, 'Слишком часто. Подожди минуту.');
      hist.push(now); chatRate.set(u.id, hist);
      const r = db.prepare('INSERT INTO messages(kid_id,from_role,body,created,thread,author) VALUES(?,?,?,?,?,?)')
        .run(kidId, u.role, text, now, to, u.role === 'coach' ? u.login : null);
      return send(res, 200, out(db.prepare('SELECT * FROM messages WHERE id=?').get(Number(r.lastInsertRowid))));
    }
  }

  if (p === '/api/photos' && m === 'POST') {
    const me = needCoach(currentUser(req));
    const b = await readBody(req, 3_000_000);
    if (!isStr(b.kidId, 40)) throw bad('Ребёнок не найден');
    scopeKid(me, b.kidId);
    const mt = typeof b.data === 'string' && b.data.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    if (!mt) throw bad('Нужна картинка JPEG');
    const buf = Buffer.from(mt[1], 'base64');
    if (buf.length < 100 || buf.length > 1_500_000) throw bad('Фото слишком большое');
    if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) throw bad('Это не JPEG');
    const clean = stripJpegMeta(buf);
    if (db.prepare('SELECT COUNT(*) AS n FROM photos WHERE kid_id=?').get(b.kidId).n >= 500) throw httpErr(429, 'Слишком много фото у одного ребёнка');
    const id = crypto.randomBytes(16).toString('hex');
    db.prepare('INSERT INTO photos(id,kid_id,data,created) VALUES(?,?,?,?)').run(id, b.kidId, clean, Date.now());
    return send(res, 200, { id });
  }

  const ph = p.match(/^\/api\/photos\/([a-f0-9]{32})$/);
  if (ph && m === 'GET') {
    const u = currentUser(req);
    if (!u) throw httpErr(401, 'Нужен вход');
    const row = db.prepare('SELECT kid_id,data FROM photos WHERE id=?').get(ph[1]);
    if (!row || (u.role === 'parent' && u.kid_id !== row.kid_id)) throw httpErr(404, 'Не найдено');
    if (u.role === 'coach' && !u.is_admin) {
      const { data } = getApp();
      const kid = data.kids.find((k) => k.id === row.kid_id);
      if (!kid || !inScope(coachGroups(u, data), kid.gid)) throw httpErr(404, 'Не найдено');
    }
    res.writeHead(200, {
      'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff', 'Content-Length': row.data.length,
    });
    return res.end(Buffer.from(row.data));
  }

  const pm = p.match(/^\/api\/parents\/([A-Za-z0-9_-]{2,40})(\/password)?$/);
  if (pm) {
    scopeKid(needCoach(currentUser(req)), pm[1]);
    const row = db.prepare("SELECT id, login FROM users WHERE role='parent' AND kid_id=?").get(pm[1]);
    if (!row) throw httpErr(404, 'Доступ не найден');
    if (m === 'DELETE' && !pm[2]) {
      db.prepare('DELETE FROM users WHERE id=?').run(row.id);
      return send(res, 200, { ok: true });
    }
    if (m === 'PUT' && pm[2]) {
      const b = await readBody(req);
      const { salt, hash } = await hashPw(checkPass(b.password, 'parent', row.login));
      db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').run(salt, hash, row.id);
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.id); // старые входы закрываем
      return send(res, 200, { ok: true });
    }
  }

  if (p === '/api/me/password' && m === 'PUT') {
    const u = needCoach(currentUser(req));
    const b = await readBody(req);
    const full = db.prepare('SELECT * FROM users WHERE id=?').get(u.id);
    const k = `pw|${u.id}`;
    if (blocked(k, 8)) throw httpErr(429, 'Слишком много попыток. Подожди 10 минут.');
    addFail(k);
    if (!(await checkPw(full, String(b.oldPassword || '')))) throw httpErr(403, 'Старый пароль неверный');
    fails.delete(k);
    const { salt, hash } = await hashPw(checkPass(b.password, u.role, u.login));
    db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').run(salt, hash, u.id);
    // смена пароля выкидывает все прежние входы, включая украденную сессию
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id);
    const token = startSession(u.id);
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) });
  }

  if (p.startsWith('/api/')) throw httpErr(404, 'Не найдено');
  return serveStatic(req, res, p);
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
const SEC = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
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
  try {
    const url = new URL(req.url, 'http://x');
    await route(req, res, url);
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Ошибка сервера' : e.message });
    else res.end();
  }
});

// уборка: старые сессии и записи о неудачных входах
function cleanup() {
  db.prepare('DELETE FROM sessions WHERE created<?').run(Date.now() - SESSION_MS);
  // фото, на которые больше нет ссылок (удалённый ребёнок, убранная тренировка), стираем через час
  const used = new Set();
  for (const k of getApp().data.kids) {
    if (k.avatar) used.add(k.avatar);
    for (const s of k.sessions) for (const id of s.photos || []) used.add(id);
  }
  const old = Date.now() - 3600 * 1000;
  for (const r of db.prepare('SELECT id FROM photos WHERE created<?').all(old)) {
    if (!used.has(r.id)) db.prepare('DELETE FROM photos WHERE id=?').run(r.id);
  }
  for (const [k, f] of fails) if (f.until <= Date.now()) fails.delete(k);
}
cleanup();
setInterval(cleanup, 3600 * 1000).unref();

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`Звёздочки: http://localhost:${PORT}  (данные: ${DATA_DIR})`);
    // без своего SETUP_CODE код виден только тому, кто смотрит лог сервера
    if (SETUP_CODE_MADE && !hasCoach()) console.log(`Код установки (одноразовый, для создания тренера): ${SETUP_CODE}`);
  });
}
module.exports = { server, db };
