'use strict';
const CRITERIA = [
  { id: 'eff', e: '💪', name: 'Старание' },
  { id: 'toes', e: '🩰', name: 'Натянутые носки' },
  { id: 'tech', e: '🤸', name: 'Техника' },
  { id: 'conc', e: '👀', name: 'Концентрация' },
];
const LEVELS = [[0, 'Новичок'], [20, 'Грация'], [60, 'Звёздочка'], [120, 'Мастер'], [250, 'Чемпионка']];

/* награды начисляются сами по данным ребёнка */
const AWARDS = [
  { id: 'a10', e: '🌟', n: 'Первые 10 звёзд', f: (s) => s.total >= 10 },
  { id: 'a50', e: '💫', n: '50 звёзд', f: (s) => s.total >= 50 },
  { id: 'a100', e: '✨', n: '100 звёзд', f: (s) => s.total >= 100 },
  { id: 'a250', e: '🌈', n: '250 звёзд', f: (s) => s.total >= 250 },
  { id: 'tr10', e: '📅', n: '10 тренировок', f: (s) => s.pres >= 10 },
  { id: 'tr30', e: '🗓️', n: '30 тренировок', f: (s) => s.pres >= 30 },
  { id: 'row5', e: '🔥', n: '5 тренировок подряд', f: (s) => s.row >= 5 },
  { id: 'perf', e: '🏆', n: 'Идеальная тренировка', f: (s) => s.perf >= 1 },
  { id: 'perf5', e: '💎', n: '5 идеальных тренировок', f: (s) => s.perf >= 5 },
  { id: 'toes', e: '🩰', n: 'Носочки балерины', f: (s) => s.toes >= 10 },
  { id: 'queen', e: '👑', n: 'Гимнастка месяца', f: (s) => s.koms >= 1 },
  { id: 'year', e: '🎂', n: 'Год в зале', f: (s) => s.days >= 365 },
];

/* наклейки вешает тренер вручную; id должны совпадать со списком в server.js */
const STICKERS = [
  { id: 'bow', e: '🎀', n: 'Красивая причёска' },
  { id: 'flower', e: '🌸', n: 'Молодец' },
  { id: 'heart', e: '💖', n: 'Очень старалась' },
  { id: 'cup', e: '🏆', n: 'Победа на турнире' },
  { id: 'gold', e: '🥇', n: 'Первое место' },
  { id: 'shoes', e: '🎯', n: 'Чистая техника' },
  { id: 'fly', e: '🦋', n: 'Лёгкость' },
  { id: 'rainbow', e: '🌞', n: 'Хорошее настроение' },
  { id: 'cake', e: '🧁', n: 'С днём рождения' },
  { id: 'rocket', e: '🚀', n: 'Большой прогресс' },
  { id: 'help', e: '🤝', n: 'Помогала подругам' },
  { id: 'bulb', e: '💡', n: 'Быстро учится' },
];
// те же пороги, что на сервере
const MIN_PW = { coach: 10, parent: 8 };
const minPw = (role) => MIN_PW[role] || MIN_PW.coach;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = (s) => Object.values(s.r).reduce((a, b) => a + b, 0);
const fmt = (d) => new Date(d + 'T00:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'long' });
const trainers = (g) => (g && g.coaches && g.coaches.length) ? g.coaches.map(esc).join(', ') : '';
const byName = (a, b) => a.localeCompare(b, LOC());
const pad = (n) => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const emptyBox = (txt) => `<div class="empty">${gym('leap')}<p>${txt}</p></div>`;
/* сводка по ребёнку для наград */
function kidStats(c) {
  const ss = [...c.sessions].sort((a, b) => a.date.localeCompare(b.date));
  let row = 0, best = 0, perf = 0, toes = 0, pres = 0;
  for (const s of ss) {
    if (s.present === false) { row = 0; continue; }
    pres++; row++; if (row > best) best = row;
    if (CRITERIA.every((x) => s.r[x.id] === 5)) perf++;
    if (s.r.toes === 5) toes++;
  }
  const days = ss.length ? Math.floor((Date.now() - new Date(ss[0].date + 'T00:00')) / 864e5) : 0;
  const koms = typeof c.koms === 'number' ? c.koms : Object.values(state.kom || {}).filter((v) => v === c.id).length;
  return { total: ss.reduce((a, s) => a + sum(s), 0), pres, row: best, perf, toes, days, koms };
}
function awardsCard(c, isP) {
  const st = kidStats(c);
  const got = new Set(c.stickers || []);
  const mine = STICKERS.filter((s) => got.has(s.id));
  const slots = mine.map((s) => `<div class="bd"><i>${s.e}</i><p>${T(s.n)}</p></div>`).join('');
  return `<div class="card">
    <h3>${ic('star', 'hi fl')}${T('Награды')}</h3>
    <div class="bdl">${AWARDS.map((a) => `<div class="bd ${a.f(st) ? '' : 'off'}"><i>${a.e}</i><p>${T(a.n)}</p></div>`).join('')}</div>
    <div class="bdh">${T('Наклейки от тренера')}</div>
    ${isP && !mine.length ? `<div class="nost">${T('Пока ни одной — их ставит тренер.')}</div>`
    : `<div class="bdl">${slots}${isP ? '' : `<button class="bd add" id="stkAdd" type="button"><i>+</i><p>${T('Поставить')}</p></button>`}</div>`}
  </div>`;
}
function renderStickers() {
  const c = state.kids[state.active];
  if (!c) return;
  const got = new Set(c.stickers || []);
  $('#stkTitle').textContent = T('Наклейки · {n}', { n: c.name });
  $('#stkList').innerHTML = STICKERS.map((s) =>
    `<button class="bd ${got.has(s.id) ? '' : 'off'}" type="button" data-stk="${s.id}"><i>${s.e}</i><p>${T(s.n)}</p></button>`).join('');
}
const starsRO = (n) => '<div class="stars small">' + [1, 2, 3, 4, 5].map((i) => `<span class="star ${i <= Math.round(n) ? 'f' : ''}">${ic('star')}</span>`).join('') + '</div>';
function rid() {
  const a = new Uint8Array(8); crypto.getRandomValues(a);
  return 'k' + Array.from(a, (x) => (x % 36).toString(36)).join('');
}
function genPw(role) {
  const al = 'abcdefghjkmnpqrstuvwxyz23456789';
  const a = new Uint8Array(minPw(role) + 2); crypto.getRandomValues(a);
  return Array.from(a, (x) => al[x % al.length]).join('');
}

const photoUrl = (id) => '/api/photos/' + id;
const PHONE_RE = /^[0-9+()\-\s]*$/;
function ageText(b) {
  if (!b) return '';
  const d = new Date(b + 'T00:00'), n = new Date();
  let y = n.getFullYear() - d.getFullYear();
  if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) y--;
  if (y < 0) return '';
  return yearsText(y);
}
async function compress(file, max, square) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(T('Не удалось открыть фото'))); i.src = url; });
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    if (square) {
      const side = Math.min(iw, ih), size = Math.min(max, side);
      cv.width = cv.height = size;
      ctx.drawImage(img, (iw - side) / 2, (ih - side) / 2, side, side, 0, 0, size, size);
    } else {
      const k = Math.min(1, max / Math.max(iw, ih));
      cv.width = Math.max(1, Math.round(iw * k)); cv.height = Math.max(1, Math.round(ih * k));
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
    }
    return cv.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
async function uploadPhoto(kidId, file, max, square) {
  const data = await compress(file, max, square);
  return (await api('POST', '/api/photos', { kidId, data })).id;
}

/* ---------- состояние ---------- */
let state = {
  kids: [], groups: [], kom: {}, parents: [], coaches: [], rev: 0, session: null,
  active: 0, group: 'all', view: 'kids', month: todayStr().slice(0, 7),
};
let ready = false;
let status = { setup: false, needCode: false };
let draft = {};
let draftPhotos = [];
let draftDate = '', draftNote = '', draftHere = true, loadedKey = null, lastKid = null;
const sessOn = (c, d) => (c ? c.sessions.find((x) => x.date === d) : null);
function loadDraft() {
  const s = sessOn(state.kids[state.active], draftDate);
  draft = s && s.present !== false ? { ...s.r } : {};
  draftPhotos = s ? (s.photos || []).slice() : [];
  draftNote = s ? s.note || '' : '';
  draftHere = s ? s.present !== false : true;
}
let uploading = 0;
let freshC = {}, coachSure = null;
let fresh = {}; // только что созданные пароли (kidId -> пароль), живут до перезагрузки
let toastT;
function toast(t, ms) {
  const e = $('#toast'); e.textContent = t; e.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms || 1800);
}

/* ---------- сервер ---------- */
async function api(method, url, body) {
  const opt = { method, credentials: 'same-origin', headers: {} };
  if (method !== 'GET') { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body || {}); }
  let r;
  try { r = await fetch(url, opt); } catch { throw Object.assign(new Error(T('Нет связи с сервером')), { status: 0 }); }
  let j = null;
  try { j = await r.json(); } catch { /* пусто */ }
  if (!r.ok) throw Object.assign(new Error(T((j && j.error) || 'Ошибка {n}', { n: r.status })), { status: r.status, data: j });
  return j;
}
function applyServer(j) {
  if (j.role === 'coach') {
    fresh = {}; freshC = {};
    for (const p of j.parents) if (p.password) fresh[p.kidId] = p.password;
    for (const c of (j.coaches || [])) if (c.password) freshC[c.login] = c.password;
    Object.assign(state, { kids: j.kids, groups: j.groups, kom: j.kom, parents: j.parents, rev: j.rev, coaches: j.coaches || [], session: { role: 'coach', login: j.login, admin: !!j.admin } });
  } else {
    Object.assign(state, { kids: [j.kid], groups: j.group ? [j.group] : [], kom: {}, parents: [], session: { role: 'parent', kidId: j.kid.id } });
    state.active = 0;
  }
  if (!(state.active >= 0 && state.active < state.kids.length)) state.active = 0;
}
const loadState = async () => applyServer(await api('GET', '/api/state'));

/* автосохранение тренера */
let dirty = false, pushing = null, saveT = null, cst = 'ok';
function setCst(s) {
  if (s) cst = s;
  const e = $('#cst');
  const coach = state.session && state.session.role === 'coach';
  e.hidden = !coach;
  if (coach) e.textContent = T({ ok: 'Сохранено', wait: 'Сохраняю…', err: 'Не сохранено, нажми, чтобы повторить' }[cst]);
}
function save() {
  if (!state.session || state.session.role !== 'coach') return;
  dirty = true; setCst('wait');
  clearTimeout(saveT); saveT = setTimeout(flush, 500);
}
async function flush() {
  clearTimeout(saveT);
  if (pushing) await pushing;
  if (!dirty) return true;
  dirty = false;
  pushing = (async () => {
    try {
      const j = await api('PUT', '/api/state', { rev: state.rev, kids: state.kids, groups: state.groups, kom: state.kom });
      state.rev = j.rev; return true;
    } catch (e) {
      if (e.status === 409) {
        await loadState().catch(() => {});
        toast(T('Данные изменились на другом устройстве — обновил. Повтори действие.'), 4000);
        render(); return false;
      }
      if (e.status === 401) { state.session = null; render(); return false; }
      dirty = true; setCst('err'); return false;
    }
  })();
  const ok = await pushing;
  pushing = null;
  if (ok && dirty) return flush();
  if (ok) setCst('ok');
  return ok;
}
function openLegal(kind) {
  $('#legalDlg').dataset.kind = kind;
  $('#legalTitle').textContent = T(kind === 'terms' ? 'Условия использования' : 'Политика данных');
  $('#legalBody').innerHTML = LEGAL[kind][lang] || LEGAL[kind].ru;
  if (!$('#legalDlg').open) $('#legalDlg').showModal();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-legal]');
  if (b) { menuOpen(false); kOpen(false); bOpen(false); openLegal(b.dataset.legal); }
});
$('#legalClose').onclick = () => $('#legalDlg').close();

// оформление: 'auto' — сезон по текущему месяцу, 'def' — как было, без сезона
let season = (() => {
  try { if (localStorage.getItem('gym-season') === 'def') return 'def'; } catch { /* без хранилища */ }
  return 'auto';
})();
function applySeason() {
  const key = season === 'auto' ? byDate() : season;
  document.documentElement.dataset.season = key;
  const h = document.querySelector('header');
  h.querySelector('.sezd')?.remove();
  if (SEASONS[key].emo.length) h.insertAdjacentHTML('afterbegin', seaDecor(key));
  const chip = $('#schip');
  chip.hidden = season === 'def';
  chip.textContent = season === 'def' ? '' : T(SEASONS[key].chip);
  if ($('#fsea').innerHTML) $('#fsea').innerHTML = seaBar(season);
  if (!$('#menu').hidden) renderMenu();
}
function setSeason(v) {
  if ((v !== 'auto' && v !== 'def') || v === season) return;
  season = v;
  try { localStorage.setItem('gym-season', v); } catch { /* без хранилища */ }
  applySeason();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-sea]'); if (b) setSeason(b.dataset.sea); });

function setLang(l) {
  if (!LANGS[l] || l === lang) return;
  lang = l;
  try { localStorage.setItem('gym-lang', l); } catch { /* без хранилища */ }
  applyStatic(); applySeason(); render();
  if ($('#legalDlg').open) openLegal($('#legalDlg').dataset.kind || 'privacy');
  if (!$('#menu').hidden) renderMenu();
  if (!$('#kmenu').hidden) renderKeys();
  if (!$('#bmenu').hidden) renderBell();
  if ($('#chatDlg').open) { chatTitle(); if (chat.kidId) renderThread(false); else renderChatList(); }
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
$('#cst').onclick = () => { if (cst === 'err') flush(); };

/* ---------- отрисовка ---------- */
function render() {
  const sess = state.session;
  document.querySelector('main').hidden = !sess;
  $('#burger').hidden = !sess || sess.role !== 'coach';
  $('#keys').hidden = !sess || sess.role !== 'coach';
  $('#logout').hidden = !sess;
  $('#bell').hidden = !sess || sess.role !== 'coach';
  $('#chatBtn').hidden = !sess;
  $('#auth').hidden = !!sess;
  $('#foot').hidden = !sess;
  setCst();
  updateBadges();
  if (!sess) { renderAuth(); return; }
  const k = state.kids;
  const isP = sess.role === 'parent';
  if (isP) state.active = 0;
  if (state.group !== 'all' && state.group !== 'none' && !state.groups.some((g) => g.id === state.group)) state.group = 'all';
  const inG = (c) => state.group === 'all' || (state.group === 'none' ? !c.gid : c.gid === state.group);
  const vis = isP ? [0] : k.map((c, i) => i).filter((i) => inG(k[i])).sort((a, b) => byName(k[a].name, k[b].name));
  if (!vis.includes(state.active)) state.active = vis[0] ?? 0;
  const curG = state.groups.find((g) => g.id === state.group);
  $('#gname').textContent = isP ? T('Кабинет родителя') : T('Группа: {g}', { g: gnTitle(true) }) + (curG && curG.coaches && curG.coaches.length ? ' · ' + T('Тренеры: {c}', { c: curG.coaches.join(', ') }) : '');
  $('#hlang').innerHTML = langBar();
  $('#fsea').innerHTML = isP ? seaBar(season) : '';
  $('#seg').hidden = isP;
  $('#seg').innerHTML = `<button data-view="kids" class="${state.view === 'kids' ? 'on' : ''}">${ic('bow', 'hi fl')}${T('Дети')}</button><button data-view="rank" class="${state.view === 'rank' ? 'on' : ''}">${ic('crown', 'hi')}${T('Рейтинг месяца')}</button>`;
  if (!isP && state.view === 'rank') { $('#tabs').innerHTML = ''; renderRank(vis); return; }
  $('#tabs').innerHTML = isP ? '' : vis.map((i) => `<button class="tab ${i === state.active ? 'on' : ''}" data-i="${i}"><span>${esc(k[i].name)}</span>${sessOn(k[i], todayStr()) ? '<i class="ok"></i>' : ''}</button>`).join('') + `<button class="tab add" id="addBtn">${T('Добавить')}</button>`;
  const v = $('#view');
  if (!k.length || !vis.length) { v.innerHTML = `<div class="card">${emptyBox(T('В этой группе пока никого. Нажми «Добавить».'))}</div>`; return; }
  const c = k[state.active];
  if (c.id !== lastKid) { lastKid = c.id; draftDate = todayStr(); loadedKey = null; }
  if (!draftDate) draftDate = todayStr();
  if (!isP && loadedKey !== c.id + '|' + draftDate) { loadedKey = c.id + '|' + draftDate; loadDraft(); }
  const rated = sessOn(c, draftDate);
  const total = c.sessions.reduce((a, s) => a + sum(s), 0);
  const pres = c.sessions.filter((s) => s.present !== false);
  const avg = pres.length ? pres.reduce((a, s) => a + sum(s) / CRITERIA.length, 0) / pres.length : 0;
  let lvl = LEVELS[0], next = null;
  LEVELS.forEach((l, i) => { if (total >= l[0]) { lvl = l; next = LEVELS[i + 1] || null; } });
  const prog = next ? Math.round((total - lvl[0]) / (next[0] - lvl[0]) * 100) : 100;
  const gname = (state.groups.find((g) => g.id === c.gid) || { name: T('Без группы') }).name;
  v.innerHTML = `
  ${isP ? '' : `<div class="card">
    <h3>${ic('star', 'hi fl')}${T('Оценить тренировку')} · ${esc(c.name)}</h3>
    <input type="date" id="date" value="${draftDate}">
    ${rated ? `<div class="done">${draftDate === todayStr() ? T('Сегодня уже оценена, можно изменить') : T('На {d} уже оценена, можно изменить', { d: fmt(draftDate) })}</div>` : ''}
    <label class="row here${draftHere ? ' on' : ''}" style="cursor:pointer;flex-wrap:nowrap"><span>${hereMark(draftHere)}</span><input type="checkbox" class="sw" id="here" ${draftHere ? 'checked' : ''}></label>
    <div id="crits" ${draftHere ? '' : 'hidden'}>${CRITERIA.map((cr) => `<div class="row"><span><em class="cem">${cr.e}</em>${T(cr.name)}</span>
      <div class="stars" data-c="${cr.id}">${[1, 2, 3, 4, 5].map((i) => `<button class="star ${i <= (draft[cr.id] || 0) ? 'f' : ''}" data-v="${i}" aria-label="${i}">${ic('star')}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="row" style="border:0"><button class="btn sec" id="phBtn" type="button" style="margin:0;width:auto;padding:11px 16px">${T('Добавить фото')}</button><span class="up" id="upl"></span></div>
    <div class="thumbs" id="dph">${draftThumbs()}</div>
    <input type="text" id="note" placeholder="${T('Комментарий (необязательно)')}" maxlength="120" value="${esc(draftNote)}">
    <button class="btn" id="saveS">${T(rated ? 'Обновить оценки' : 'Сохранить оценки')}</button>
  </div>`}
  <div class="card">
    <div class="top">
      ${avatarHtml(c, isP)}
      <div style="flex:1;min-width:0"><h2>${esc(c.name)}</h2><div class="lvl main">🌱 ${T(lvl[1])}</div>
        ${isP ? `<div class="lvl">${esc(gname)}</div>${trainers(state.groups.find((g) => g.id === c.gid)) ? `<div class="lvl">${esc(T('Тренеры: {c}', { c: trainers(state.groups.find((g) => g.id === c.gid)) }))}</div>` : ''}` : `<select class="sel" id="kg">${isAdmin() ? `<option value="">${T('Без группы')}</option>` : ''}${state.groups.map((g) => `<option value="${esc(g.id)}" ${c.gid === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`}</div>
      ${isP ? '' : `<button class="btn ghost" id="del">${T('удалить')}</button>`}
    </div>
    <div class="stats">
      <div class="stat"><b>${total}</b><span>${T('звёзд всего')}</span></div>
      <div class="stat"><b>${pres.length}</b><span>${T('тренировок')}</span></div>
      <div class="stat"><b>${avg ? avg.toFixed(1) : '–'}</b><span>${T('средняя')}</span></div>
    </div>
    ${next ? `<div class="prog"><div class="pl">${T('До уровня «{l}» ещё {s}', { l: T(next[1]), s: starsText(next[0] - total) })}</div>
      <div class="pb"><i style="width:${prog}%"></i></div></div>` : `<div class="prog"><div class="pl" style="color:var(--accent)">${T('Максимальный уровень')}</div></div>`}
  </div>
  ${awardsCard(c, isP)}
  ${infoCard(c, isP)}
  ${isP ? '' : accessCard(c)}
  <div class="card">
    <h3>${ic('heart', 'hi fl')}${T('История')}</h3>
    ${c.sessions.length ? [...c.sessions].reverse().map((s, ri) => {
      const i = c.sessions.length - 1 - ri;
      return `<div class="hist"><div class="hh"><b>${fmt(s.date)}</b>${s.present === false ? `<span class="badge end">${T('не была')}</span>` : starsRO(sum(s) / CRITERIA.length)}</div>
      <div class="crit">${s.present === false ? '' : CRITERIA.map((cr) => T(cr.name) + ' ' + s.r[cr.id]).join(' · ')}</div>
      ${s.note ? `<div class="note">${esc(s.note)}</div>` : ''}
      ${(s.photos || []).length ? `<div class="thumbs">${s.photos.map((id) => `<img class="thumb" loading="lazy" data-full="${id}" src="${photoUrl(id)}" alt="${T('Фото тренировки')}">`).join('')}</div>` : ''}
      ${isP ? '' : `<button class="btn ghost" data-rm="${i}">${T('убрать')}</button>`}</div>`;
    }).join('') : emptyBox(T('Пока нет оценок'))}
  </div>`;
}

const hereMark = (on) => (on ? '✅ ' : '⬜ ') + T('Была на тренировке');
function avatarHtml(c, isP) {
  const inner = c.avatar ? `<img src="${photoUrl(c.avatar)}" alt="">` : esc(c.name[0].toUpperCase());
  return isP ? `<div class="ava">${inner}</div>`
    : `<button class="ava avab" id="avBtn" aria-label="${T('Сменить фото ребёнка')}">${inner}<span class="cam">${ic('camera')}</span></button>`;
}
function infoCard(c, isP) {
  const phone = (c.phone || '').trim();
  if (isP) {
    const rows = [];
    if (c.birth) rows.push([T('Дата рождения'), fmt(c.birth) + ' ' + new Date(c.birth + 'T00:00').getFullYear() + (ageText(c.birth) ? ' · ' + ageText(c.birth) : '')]);
    if (c.parent) rows.push([T('Родитель'), esc(c.parent)]);
    if (phone) rows.push([T('Телефон'), esc(phone)]);
    return rows.length ? `<div class="card"><h3>${ic('flower', 'hi fl')}${T('О ребёнке')}</h3>` + rows.map((r) => `<div class="irow"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('') + '</div>' : '';
  }
  return `<div class="card"><h3>${ic('flower', 'hi fl')}${T('О ребёнке')}</h3>
    <div class="lab" style="margin-top:0">${T('Имя')}</div><input type="text" id="iName" value="${esc(c.name)}" maxlength="40">
    <div class="lab">${T('Дата рождения')}${c.birth && ageText(c.birth) ? ' · ' + ageText(c.birth) : ''}</div><input type="date" id="iBirth" value="${esc(c.birth || '')}">
    <div class="lab">${T('Имя родителя')}</div><input type="text" id="iParent" value="${esc(c.parent || '')}" maxlength="60">
    <div class="lab">${T('Телефон родителя')}${phone ? ` · <a class="lnk" href="tel:${esc(phone.replace(/[^0-9+]/g, ''))}">${T('позвонить')}</a>` : ''}</div><input type="tel" id="iPhone" value="${esc(phone)}" maxlength="30">
    ${c.avatar ? `<button class="btn ghost" id="avRm" style="margin-top:14px">${T('убрать фото профиля')}</button>` : ''}
  </div>`;
}
function draftThumbs() {
  return draftPhotos.map((id, i) => `<div class="tb"><img class="thumb" data-full="${id}" src="${photoUrl(id)}" alt=""><button class="x" data-dx="${i}" aria-label="${T('Убрать фото')}">${ic('close')}</button></div>`).join('');
}
function refreshDraft() {
  const d = $('#dph'); if (d) d.innerHTML = draftThumbs();
  const u = $('#upl'); if (u) u.textContent = uploading ? T('Загружаю…') : '';
}

function gnTitle(cap) {
  if (state.group === 'all') return T(cap ? 'Все дети' : 'все дети');
  if (state.group === 'none') return T(cap ? 'Без группы' : 'без группы');
  return (state.groups.find((g) => g.id === state.group) || { name: '' }).name;
}

/* ---------- доступ родителя ---------- */
function accessCard(c) {
  const p = state.parents.find((x) => x.kidId === c.id);
  const attrs = 'maxlength="100" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"';
  return `<div class="card"><h3>${ic('key', 'hi')}${T('Доступ родителя')}</h3>` + (p
    ? `<div style="font-size:15px">${T('Логин: ')}<b>${esc(p.login)}</b></div>
       ${fresh[c.id] ? `<div class="cred">${T('Пароль: ')}<b>${esc(fresh[c.id])}</b></div>` : ''}
       <input type="text" id="pNew" placeholder="${T('Новый пароль (от {n} символов)', { n: minPw('parent') })}" ${attrs}>
       <button class="btn ghost" id="pGenNew">${T('Придумать пароль')}</button>
       <button class="btn sec" id="pPw">${T('Сменить пароль')}</button><button class="btn red" id="pDel">${T('Удалить доступ')}</button>`
    : `<div class="note">${T('Родитель увидит только оценки своего ребёнка. Передай ему логин и пароль сам.')}</div>
       <input type="text" id="pLogin" placeholder="${T('Логин')}" maxlength="30" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">
       <input type="text" id="pPass" placeholder="${T('Пароль (от {n} символов)', { n: minPw('parent') })}" ${attrs}>
       <button class="btn ghost" id="pGen">${T('Придумать пароль')}</button>
       <button class="btn" id="pAdd">${T('Создать доступ')}</button>`) + '</div>';
}
async function mkParent(c, l, p) {
  if (!l || p.length < minPw('parent')) { toast(T('Нужны логин и пароль (от {n} символов)', { n: minPw('parent') })); return false; }
  if (!(await flush())) { toast(T('Данные ещё не сохранены, попробуй позже')); return false; }
  try {
    await api('POST', '/api/parents', { kidId: c.id, login: l, password: p });
    state.parents.push({ kidId: c.id, login: l }); fresh[c.id] = p;
    render(); toast(T('Доступ создан. Логин: {l} · пароль: {p}', { l, p }), 8000); return true;
  } catch (e) { toast(e.message, 3500); return false; }
}

/* ---------- вход ---------- */
// какая страница входа открыта: родительская по умолчанию, тренерская — по кнопке
let authRole = 'parent';
function renderAuth() {
  if (!ready) {
    $('#auth').innerHTML = `<div class="authc"><div class="mark">RSG Star System</div><div class="sub">${T('Художественная гимнастика')}</div>
      <div style="margin-top:26px"><div class="sk t" style="width:60%"></div><div class="sk b"></div><div class="sk b"></div></div></div>`;
    return;
  }
  const first = status.setup;
  const coachPage = authRole === 'coach';
  const at = 'autocapitalize="none" autocorrect="off" spellcheck="false"';
  $('#auth').innerHTML = `<span class="deco al">${gym('ribbon')}</span><span class="deco ar">${gym('balance')}</span>
   <form class="authc" id="authForm"><div class="mark">RSG Star System</div><div class="sub">${T('Художественная гимнастика')}</div>
   <h3>${T(first ? 'Создайте аккаунт тренера' : coachPage ? 'Вход для тренера' : 'Вход для родителей')}</h3>
   <input type="text" id="aLogin" placeholder="${T('Логин')}" autocomplete="username" ${at}>
   <input type="password" id="aPass" placeholder="${T('Пароль')}" ${at} autocomplete="${first ? 'new-password' : 'current-password'}">
   ${first ? `<input type="password" id="aPass2" placeholder="${T('Повторите пароль')}" ${at} autocomplete="new-password">` : ''}
   ${first && status.needCode ? `<input type="password" id="aCode" placeholder="${T('Код установки (из настроек сервера)')}" ${at} autocomplete="off">` : ''}
   <div class="err" id="aErr"></div>
   <button class="btn" type="submit">${T(first ? 'Создать и войти' : 'Войти')}</button>
   <div class="note" style="margin-top:14px;text-align:center">${T(first ? 'Тренер создаёт доступ родителям в карточке ребёнка.'
     : coachPage ? 'Тренер входит по своему логину и паролю.' : 'Логин и пароль выдаёт тренер.')}</div>
   ${first ? '' : `<div class="aswitch"><button type="button" class="arole" data-arole="${coachPage ? 'parent' : 'coach'}">${T(coachPage ? 'Я родитель' : 'Я тренер')}</button></div>`}
   ${langBar()}
   <div class="foot" style="border:0;padding:18px 0 0;margin-top:10px"><button type="button" data-legal="privacy">${T('Политика данных')}</button><button type="button" data-legal="terms">${T('Условия использования')}</button></div></form>`;
}
const aErr = (t) => { const e = $('#aErr'); if (e) e.textContent = T(t); };
$('#auth').addEventListener('click', (e) => {
  const b = e.target.closest('[data-arole]');
  if (b) { authRole = b.dataset.arole; renderAuth(); }
});
$('#auth').addEventListener('submit', async (e) => {
  e.preventDefault();
  const l = $('#aLogin').value.trim(), p = $('#aPass').value;
  if (!l || !p) { aErr(T('Введите логин и пароль')); return; }
  try {
    if (status.setup) {
      if (p !== $('#aPass2').value) { aErr(T('Пароли не совпадают')); return; }
      await api('POST', '/api/setup', { login: l, password: p, code: $('#aCode') ? $('#aCode').value : '' });
      status.setup = false;
    } else {
      await api('POST', '/api/login', { login: l, password: p, role: authRole });
    }
    await loadState(); state.view = 'kids'; state.group = 'all'; loadedKey = null; lastKid = null; render(); schedule(0);
  } catch (err) { aErr(err.message); }
});

/* ---------- рейтинг за месяц ---------- */
function shiftMonth(m, n) { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
function renderRank(vis) {
  const kids = vis.map((i) => state.kids[i]), m = state.month, pm = shiftMonth(m, -1);
  const nowM = todayStr().slice(0, 7);
  const label = new Date(m + '-01T00:00').toLocaleDateString(LOC(), { month: 'long', year: 'numeric' });
  const ses = (c, mm) => { const o = {}; c.sessions.filter((s) => s.date.slice(0, 7) === mm).forEach((s) => { o[s.date] = s; }); return Object.values(o); };
  const sesP = (c, mm) => ses(c, mm).filter((s) => s.present !== false);
  const dates = new Set(); kids.forEach((c) => ses(c, m).forEach((s) => dates.add(s.date)));
  const total = dates.size, key = state.group + '|' + m;
  const rows = kids.map((c) => {
    const ss = sesP(c, m), ps = sesP(c, pm), st = ss.reduce((a, s) => a + sum(s), 0), pst = ps.reduce((a, s) => a + sum(s), 0);
    return { c, stars: st, n: ss.length, aw: Object.values(state.kom).filter((v) => v === c.id).length, delta: ss.length && ps.length ? st / ss.length - pst / ps.length : null };
  }).sort((a, b) => b.stars - a.stars || b.n - a.n);
  const best = (f) => { const r = [...rows].sort((a, b) => f(b) - f(a))[0]; return r && f(r) > 0 ? r : null; };
  const top = best((r) => r.stars), reg = best((r) => r.n), imp = best((r) => r.delta ?? 0), awd = best((r) => r.aw);
  const king = kids.find((c) => c.id === state.kom[key]);
  const card = (t, r, sub) => `<div class="aw"><small>${t}</small><div class="awv"><b>${r ? esc(r.c.name) : '—'}</b><i>${r ? sub(r) : ''}</i></div></div>`;
  $('#view').innerHTML = `
  <div class="card"><div class="mo">
    <button class="mb" data-mo="-1" aria-label="${T('Назад')}">${ic('left')}</button>
    <h2>${label}</h2>
    <span class="badge ${m < nowM ? 'end' : ''}">${T(m === nowM ? 'идёт' : m < nowM ? 'завершён' : 'скоро')}</span>
    <button class="mb" data-mo="1" aria-label="${T('Вперёд')}">${ic('right')}</button></div>
   ${rows.length ? `<div class="awards">
    ${card(T('Больше всех звёзд'), top, (r) => starsText(r.stars))}
    ${card(T('Чаще всех ходит'), reg, (r) => T('{n} из {t} тренировок', { n: r.n, t: total }))}
    ${card(T('Самый большой прогресс'), imp, (r) => T('+{n} за тренировку', { n: r.delta.toFixed(1) }))}
    ${card(T('Больше всех наград'), awd, (r) => T('{n} раза', { n: r.aw }))}</div>
    <div class="queen">${gym('balance', 'qg')}<small>${esc(T('Гимнастка месяца · {g}', { g: gnTitle(false) }))}</small>
     <b>${king ? esc(king.name) : T('пока не выбрана')}</b>
     <i>${king ? T('Поздравляем') : top ? esc(T('По звёздам подходит: {n}', { n: top.c.name })) : T('Нет оценок за этот месяц')}</i></div>` : ''}
  </div>
  <div class="card">${rows.length ? `<table class="rk"><tr><th>#</th><th>${T('Имя')}</th><th>${T('Звёзды')}</th><th>${T('Трен.')}</th><th></th></tr>
   ${rows.map((r, i) => `<tr><td>${i + 1}</td><td><b style="font-weight:500">${esc(r.c.name)}</b></td><td>${r.stars}</td><td>${r.n}/${total}</td>
    <td><button class="cr ${king && king.id === r.c.id ? 'on' : ''}" data-crown="${esc(r.c.id)}" aria-label="${T('Гимнастка месяца')}">${ic('trophy')}</button></td></tr>`).join('')}</table>` : emptyBox(T('В этой группе пока нет детей'))}</div>`;
}

/* ---------- меню групп ---------- */
let editG = null;
function ovSync() { $('#ov').hidden = $('#menu').hidden && $('#kmenu').hidden && $('#bmenu').hidden; }
function menuOpen(o) { $('#menu').hidden = !o; ovSync(); if (o) renderMenu(); }
function renderMenu() {
  const k = state.kids, cnt = (id) => k.filter((c) => c.gid === id).length, none = k.filter((c) => !c.gid).length;
  $('#menu').innerHTML = `<h4>${ic('bow', 'hi fl')}${T('Группы')}</h4>
   <div class="gi"><button class="gb ${state.group === 'all' ? 'on' : ''}" data-g="all">${T('Все дети')} <span>${k.length}</span></button></div>
   ${state.groups.map((g) => `<div class="gi"><button class="gb ${state.group === g.id ? 'on' : ''}" data-g="${esc(g.id)}"><div>${esc(g.name)}${trainers(g) ? `<small class="gt">${trainers(g)}</small>` : ''}</div> <span>${cnt(g.id)}</span></button>${isAdmin() ? `<button class="ge" data-ge="${esc(g.id)}" aria-label="${T('Изменить')}">${ic('edit')}</button>` : ''}</div>`).join('')}
   ${none ? `<div class="gi"><button class="gb ${state.group === 'none' ? 'on' : ''}" data-g="none">${T('Без группы')} <span>${none}</span></button></div>` : ''}
   ${isAdmin() ? `<button class="gnew" id="gNew">${T('Новая группа')}</button>` : ''}
   <div class="mh">${T('Оформление')}</div>${seaBar(season)}`;
}
function openG(id) {
  editG = id; const g = state.groups.find((x) => x.id === id);
  $('#gTitle').textContent = T(g ? 'Изменить группу' : 'Новая группа');
  $('#gInput').value = g ? g.name : ''; $('#gDel').hidden = !g;
  const adm = state.session.admin;
  $('#gCoachBox').hidden = !adm;
  if (adm) {
    const sel = new Set(g ? (g.coaches || []) : []);
    $('#gCoachList').innerHTML = state.coaches.map((c) => `<label class="gc"><input type="checkbox" value="${esc(c.login)}" ${sel.has(c.login) ? 'checked' : ''}><span>${esc(c.login)}${c.admin ? ` <small style="color:var(--ink2)">${T('главный')}</small>` : ''}</span></label>`).join('');
  }
  menuOpen(false); $('#gdlg').showModal();
}
/* ---------- облачко доступов ---------- */
function coachesHtml() {
  const at = 'maxlength="100" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"';
  const others = state.coaches.filter((c) => !c.admin);
  return `<h5>${T('Тренеры')}</h5>`
    + others.map((c) => `<div class="kr"><div class="kn"><b>${esc(c.login)}</b>${freshC[c.login] ? `<div class="cred">${esc(freshC[c.login])}</div>` : ''}</div>
      ${freshC[c.login] ? `<button class="ge" data-ccopy="${esc(c.login)}" aria-label="${T('Копировать')}">${ic('copy')}</button>` : `<button class="ge" data-cgen="${esc(c.login)}" aria-label="${T('Новый пароль')}" title="${T('Новый пароль')}">${ic('refresh')}</button>`}
      <button class="ge" data-cdel="${esc(c.login)}" aria-label="${T('Удалить')}"${coachSure === c.login ? ' style="color:var(--accent)"' : ''}>${ic('trash')}</button></div>`).join('')
    + `<input type="text" id="cLogin" placeholder="${T('Логин тренера')}" maxlength="30" ${at.replace('maxlength="100" ', '')}>
       <input type="text" id="cPass" placeholder="${T('Пароль (от {n} символов)', { n: minPw('coach') })}" ${at}>
       <div class="row2"><button class="gnew" id="cGen" type="button" aria-label="${T('Новый пароль')}">${ic('refresh')}</button><button class="gnew" id="cAdd" type="button">${T('Добавить тренера')}</button></div>`;
}
async function coachApi(method, url, body, ok) {
  try { await api(method, url, body); await loadState(); ok && ok(); renderKeys(); }
  catch (err) { toast(err.message, 3500); }
}
function kOpen(o) { $('#kmenu').hidden = !o; ovSync(); if (o) renderKeys(); }
function renderKeys() {
  const kids = [...state.kids].sort((a, b) => byName(a.name, b.name));
  $('#kmenu').innerHTML = `<h4>${ic('key', 'hi')}${T('Доступы')}</h4>
   <div class="kr"><div class="kn"><b>${T(state.session.admin ? 'Главный тренер' : 'Тренер')}</b><div class="cred">${esc(state.session.login)}</div></div></div>`
  + (state.session.admin ? coachesHtml() : '')
  + `<h5>${T('Родители')}</h5>`
  + (kids.length ? kids.map((c) => {
    const p = state.parents.find((x) => x.kidId === c.id);
    return `<div class="kr"><div class="kn"><b data-open="${esc(c.id)}">${esc(c.name)}</b>
      ${!p ? `<div class="cred mut">${T('нет доступа')}</div>` : `<div class="cred">${esc(p.login)}${fresh[c.id] ? ' · ' + esc(fresh[c.id]) : ''}</div>${fresh[c.id] ? '' : `<div class="cred mut">${T('пароль не сохранён — задай в карточке ребёнка')}</div>`}`}</div>
      ${p && fresh[c.id] ? `<button class="ge" data-copy="${esc(c.id)}" aria-label="${T('Копировать')}">${ic('copy')}</button>` : ''}</div>`;
  }).join('') : `<div class="cred mut" style="margin-top:8px">${T('Детей пока нет')}</div>`)
  + `<button class="gnew" id="myPw">${T('Сменить мой пароль')}</button>`;
}

/* ---------- события ---------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'), t = b || e.target, id = t.id;
  const c = state.kids[state.active];
  if (t.closest('.tab[data-i]')) { state.active = +t.closest('.tab').dataset.i; render(); return; }
  if (id === 'addBtn') { $('#newName').value = ''; $('#nBirth').value = ''; $('#nParent').value = ''; $('#nPhone').value = ''; $('#nLogin').value = ''; $('#nPass').value = ''; $('#dlg').showModal(); return; }
  if (t.classList.contains('star') && t.dataset.v) {
    draft[t.parentNode.dataset.c] = +t.dataset.v;
    t.parentNode.querySelectorAll('.star').forEach((s) => s.classList.toggle('f', +s.dataset.v <= +t.dataset.v)); return;
  }
  if (id === 'saveS') {
    const here = $('#here').checked;
    if (here && CRITERIA.some((x) => !draft[x.id])) { toast(T('Поставь звёзды за все пункты')); return; }
    if (uploading) { toast(T('Фото ещё загружается…')); return; }
    const date = $('#date').value;
    if (!date) { toast(T('Выбери дату')); return; }
    const was = !!sessOn(c, date);
    c.sessions = c.sessions.filter((s) => s.date !== date);
    c.sessions.push({ date, present: here, r: here ? { ...draft } : {}, note: $('#note').value.trim(), photos: draftPhotos.slice() });
    c.sessions.sort((a, z) => a.date.localeCompare(z.date));
    const n = here ? sum({ r: draft }) : 0; draftDate = date; loadedKey = null; save(); render();
    toast(here ? T(was ? 'Обновлено, {s}' : 'Сохранено, +{s}', { s: starsText(n) }) : T('Отмечено: не была')); return;
  }
  if (t.dataset.rm !== undefined) { c.sessions.splice(+t.dataset.rm, 1); loadedKey = null; save(); render(); return; }
  if (id === 'del') {
    if (t.dataset.sure) {
      state.kids.splice(state.active, 1);
      state.parents = state.parents.filter((p) => state.kids.some((k) => k.id === p.kidId));
      state.active = 0; loadedKey = null; save(); render();
    } else { t.dataset.sure = 1; t.textContent = T('точно удалить?'); }
    return;
  }
  if (id === 'stkAdd') { renderStickers(); $('#stkDlg').showModal(); return; }
  if (b && b.dataset.stk) {
    const set = new Set(c.stickers || []);
    if (set.has(b.dataset.stk)) set.delete(b.dataset.stk);
    else if (set.size >= STICKERS.length) { toast(T('Больше наклеек не поместится')); return; }
    else { set.add(b.dataset.stk); toast(T('Наклейка поставлена')); }
    c.stickers = STICKERS.filter((s) => set.has(s.id)).map((s) => s.id);
    save(); renderStickers(); render(); return;
  }
  if (id === 'avBtn') { $('#fAvatar').click(); return; }
  if (id === 'avRm') { c.avatar = null; save(); render(); toast(T('Фото профиля убрано')); return; }
  if (id === 'phBtn') { $('#fPhotos').click(); return; }
  if (t.dataset.dx !== undefined) { draftPhotos.splice(+t.dataset.dx, 1); refreshDraft(); return; }
  if (t.classList.contains('thumb') && t.dataset.full) { $('#imgBig').src = photoUrl(t.dataset.full); $('#imgDlg').showModal(); return; }
  if (id === 'pGen') { $('#pPass').value = genPw('parent'); return; }
  if (id === 'pGenNew') { $('#pNew').value = genPw('parent'); return; }
  if (id === 'pAdd') { await mkParent(c, $('#pLogin').value.trim(), $('#pPass').value.trim()); return; }
  if (id === 'pDel') {
    try { await api('DELETE', '/api/parents/' + c.id); state.parents = state.parents.filter((x) => x.kidId !== c.id); delete fresh[c.id]; render(); toast(T('Доступ удалён')); }
    catch (err) { toast(err.message); }
    return;
  }
  if (id === 'pPw') {
    const p = $('#pNew').value.trim();
    if (p.length < minPw('parent')) { toast(T('Пароль — минимум {n} символов', { n: minPw('parent') })); return; }
    try { await api('PUT', '/api/parents/' + c.id + '/password', { password: p }); fresh[c.id] = p; render(); toast(T('Пароль изменён: {p}', { p }), 6000); }
    catch (err) { toast(err.message); }
    return;
  }
  if (!b) return;
  if (b.dataset.view) { state.view = b.dataset.view; render(); }
  else if (b.dataset.mo) { state.month = shiftMonth(state.month, +b.dataset.mo); render(); }
  else if (b.dataset.crown) {
    const k = state.group + '|' + state.month;
    if (state.kom[k] === b.dataset.crown) delete state.kom[k]; else { state.kom[k] = b.dataset.crown; toast(T('Гимнастка месяца выбрана')); }
    save(); render();
  }
});
document.addEventListener('change', async (e) => {
  const tid = e.target.id, kc = state.kids[state.active];
  if (tid === 'iName') {
    const v = e.target.value.trim(); if (!v) { e.target.value = kc.name; return; }
    kc.name = v; save(); render(); return;
  }
  if (tid === 'iBirth') { kc.birth = e.target.value || ''; save(); render(); return; }
  if (tid === 'iParent') { kc.parent = e.target.value.trim(); save(); return; }
  if (tid === 'iPhone') {
    const v = e.target.value.trim();
    if (!PHONE_RE.test(v)) { toast(T('Телефон: только цифры, +, пробелы, скобки и дефис'), 3000); e.target.value = kc.phone || ''; return; }
    kc.phone = v; save(); render(); return;
  }
  if (tid === 'fAvatar') {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    toast(T('Загружаю фото…'), 5000);
    try { kc.avatar = await uploadPhoto(kc.id, f, 320, true); save(); render(); toast(T('Фото профиля обновлено')); }
    catch (err) { toast(err.message, 3500); }
    return;
  }
  if (tid === 'fPhotos') {
    const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
    const kid = kc.id;
    for (const f of files) {
      if (draftPhotos.length + uploading >= 6) { toast(T('Не больше 6 фото за тренировку')); break; }
      uploading++; refreshDraft();
      try { const pid = await uploadPhoto(kid, f, 1280, false); if (state.kids[state.active] && state.kids[state.active].id === kid) draftPhotos.push(pid); }
      catch (err) { toast(err.message, 3500); }
      finally { uploading--; refreshDraft(); }
    }
    return;
  }
  if (e.target.id === 'date') { if (e.target.value) { draftDate = e.target.value; render(); } return; }
  if (e.target.id === 'here') {
    draftHere = e.target.checked;
    $('#crits').hidden = !draftHere;
    const row = e.target.closest('.here');
    row.classList.toggle('on', draftHere);            // зелёной строка становится только с галочкой
    row.querySelector('span').textContent = hereMark(draftHere);
  }
  if (e.target.id === 'kg') { state.kids[state.active].gid = e.target.value || null; save(); render(); toast(T('Группа изменена')); }
});

document.addEventListener('input', (e) => { if (e.target.id === 'note') draftNote = e.target.value; });
$('#addForm').addEventListener('submit', async () => {
  const n = $('#newName').value.trim(), l = $('#nLogin').value.trim(), p = $('#nPass').value.trim();
  if (!n) return;
  const ph = $('#nPhone').value.trim();
  if (!PHONE_RE.test(ph)) { toast(T('Телефон: только цифры, +, пробелы, скобки и дефис'), 3000); return; }
  const kid = {
    id: rid(), name: n,
    gid: (state.group !== 'all' && state.group !== 'none') ? state.group
      : (isAdmin() ? null : (state.groups[0] || {}).id || null),
    birth: $('#nBirth').value || '', parent: $('#nParent').value.trim(), phone: ph, avatar: null, sessions: [],
  };
  state.kids.push(kid); state.active = state.kids.length - 1; loadedKey = null; save(); render();
  if (l || p) await mkParent(kid, l, p);
});
$('#nGen').onclick = () => { $('#nPass').value = genPw('parent'); };
$('#addCancel').onclick = () => $('#dlg').close();
$('#imgClose').onclick = () => $('#imgDlg').close();
['#dlg', '#gdlg', '#stkDlg', '#pwDlg', '#outDlg', '#imgDlg', '#chatDlg', '#legalDlg'].forEach((s) => $(s).addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }));

$('#burger').onclick = () => { kOpen(false); bOpen(false); menuOpen($('#menu').hidden); };
$('#keys').onclick = () => { menuOpen(false); bOpen(false); kOpen($('#kmenu').hidden); };
$('#bell').onclick = () => { menuOpen(false); kOpen(false); bOpen($('#bmenu').hidden); };
$('#ov').onclick = () => { $('#menu').hidden = true; $('#kmenu').hidden = true; $('#bmenu').hidden = true; $('#ov').hidden = true; };
$('#menu').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.g) { state.group = b.dataset.g; menuOpen(false); render(); }
  else if (b.dataset.ge) openG(b.dataset.ge);
  else if (b.id === 'gNew') openG(null);
});
$('#kmenu').addEventListener('click', async (e) => {
  const b = e.target.closest('button,[data-open]'); if (!b) return;
  if (b.dataset.open) {
    const i = state.kids.findIndex((c) => c.id === b.dataset.open); if (i < 0) return;
    state.active = i; state.view = 'kids'; state.group = 'all'; kOpen(false); render();
  } else if (b.dataset.gen) {
    const p = genPw('parent');
    try { await api('PUT', '/api/parents/' + b.dataset.gen + '/password', { password: p }); fresh[b.dataset.gen] = p; renderKeys(); }
    catch (err) { toast(err.message); }
  } else if (b.dataset.copy) {
    const k = state.kids.find((c) => c.id === b.dataset.copy), pr = state.parents.find((x) => x.kidId === b.dataset.copy);
    try { await navigator.clipboard.writeText(T('{k}\nЛогин: {l}\nПароль: {p}', { k: k.name, l: pr.login, p: fresh[k.id] })); toast(T('Скопировано')); }
    catch { toast(T('Не удалось скопировать')); }
  } else if (b.id === 'cGen') { $('#cPass').value = genPw('coach');
  } else if (b.id === 'cAdd') {
    const l = $('#cLogin').value.trim(), p = $('#cPass').value.trim();
    if (!l || p.length < minPw('coach')) { toast(T('Нужны логин и пароль (от {n} символов)', { n: minPw('coach') })); return; }
    await coachApi('POST', '/api/coaches', { login: l, password: p }, () => { freshC[l] = p; toast(T('Тренер добавлен. Логин: {l} · пароль: {p}', { l, p }), 8000); });
  } else if (b.dataset.cgen) {
    const p = genPw('coach'), l = b.dataset.cgen;
    await coachApi('PUT', '/api/coaches/' + encodeURIComponent(l) + '/password', { password: p }, () => { freshC[l] = p; });
  } else if (b.dataset.cdel) {
    const l = b.dataset.cdel;
    if (coachSure !== l) { coachSure = l; renderKeys(); return; }
    coachSure = null;
    await coachApi('DELETE', '/api/coaches/' + encodeURIComponent(l), null, () => { delete freshC[l]; toast(T('Тренер удалён')); });
  } else if (b.dataset.ccopy) {
    const l = b.dataset.ccopy;
    try { await navigator.clipboard.writeText(T('{k}\nЛогин: {l}\nПароль: {p}', { k: T('Тренер'), l, p: freshC[l] })); toast(T('Скопировано')); }
    catch { toast(T('Не удалось скопировать')); }
  } else if (b.id === 'myPw') { kOpen(false); $('#oldP').value = ''; $('#newP').value = ''; $('#pwErr').textContent = ''; $('#pwDlg').showModal(); }
});

$('#gCancel').onclick = () => $('#gdlg').close();
$('#gForm').addEventListener('submit', (e) => {
  e.preventDefault(); const n = $('#gInput').value.trim(); if (!n) return;
  const cs = state.session.admin ? [...document.querySelectorAll('#gCoachList input:checked')].map((i) => i.value) : null;
  if (editG) { const g = state.groups.find((x) => x.id === editG); g.name = n; if (cs) g.coaches = cs; }
  else { const id = 'g' + rid().slice(1); state.groups.push({ id, name: n, coaches: cs || [] }); state.group = id; }
  save(); $('#gdlg').close(); render(); toast(T('Группа сохранена'));
});
$('#gDel').onclick = () => {
  if (!$('#gDel').dataset.sure) { $('#gDel').dataset.sure = 1; $('#gDel').textContent = T('Точно удалить? Дети останутся без группы'); return; }
  state.groups = state.groups.filter((x) => x.id !== editG);
  state.kids.forEach((c) => { if (c.gid === editG) c.gid = null; });
  state.group = 'all'; save(); $('#gdlg').close(); render(); toast(T('Группа удалена'));
};
$('#gdlg').addEventListener('close', () => { const b = $('#gDel'); delete b.dataset.sure; b.textContent = T('Удалить группу'); });

$('#pwCancel').onclick = () => $('#pwDlg').close();
$('#pwForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api('PUT', '/api/me/password', { oldPassword: $('#oldP').value, password: $('#newP').value }); $('#pwDlg').close(); toast(T('Пароль изменён')); }
  catch (err) { $('#pwErr').textContent = err.message; }
});

$('#logout').onclick = () => { menuOpen(false); kOpen(false); bOpen(false); $('#outDlg').showModal(); };
$('#outNo').onclick = () => $('#outDlg').close();
$('#outYes').onclick = async () => {
  $('#outDlg').close();
  await flush();
  try { await api('POST', '/api/logout'); } catch { /* всё равно выходим */ }
  state.session = null; state.kids = []; state.parents = []; state.coaches = []; state.groups = []; state.kom = {}; fresh = {}; freshC = {}; coachSure = null; draft = {}; draftPhotos = []; loadedKey = null; lastKid = null;
  try { status = await api('GET', '/api/status'); } catch { /* оставляем прежний */ }
  render();
};


/* ---------- напоминания о днях рождения ---------- */
const SEEN_KEY = 'gym-seen';
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
function seenSet() { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')); } catch { return new Set(); } }
function markSeen(keys) {
  const s = seenSet(); keys.forEach((k) => s.add(k));
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-300))); } catch { /* без хранилища */ }
}
function birthdays() {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), out = [];
  for (const k of state.kids) {
    if (!k.birth) continue;
    const [y, m, d] = k.birth.split('-').map(Number);
    let next = new Date(today.getFullYear(), m - 1, d);
    if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
    out.push({ kid: k, date: next, days: Math.round((next - today) / 864e5), turns: next.getFullYear() - y });
  }
  return out.sort((a, b) => a.days - b.days || byName(a.kid.name, b.kid.name));
}
const bKey = (r) => r.kid.id + '|' + ymd(r.date) + '|' + r.days;
const activeRem = () => birthdays().filter((r) => r.days <= 1);
const activeUnseen = () => { const s = seenSet(); return activeRem().filter((r) => !s.has(bKey(r))); };

function setBadge(el, n) { el.hidden = !n; el.textContent = n > 99 ? '99+' : String(n); }
function updateBadges() {
  const coach = !!state.session && state.session.role === 'coach';
  const msgs = state.session ? (chat.sum.unread || 0) : 0, rem = coach ? activeUnseen().length : 0;
  setBadge($('#chatN'), msgs); setBadge($('#bellN'), rem);
  document.title = (msgs + rem ? `(${msgs + rem}) ` : '') + T('RSG Star System — художественная гимнастика');
}
function bOpen(o) {
  $('#bmenu').hidden = !o; ovSync();
  if (!o) return;
  renderBell();
  markSeen(activeRem().map(bKey)); updateBadges();
}
function renderBell() {
  const seen = seenSet(), rem = activeRem(), all = birthdays(), soon = all.filter((r) => r.days > 1 && r.days <= 30);
  const hasAcc = (id) => state.parents.some((p) => p.kidId === id);
  $('#bmenu').innerHTML = `<h4>${ic('cake', 'hi')}${T('Напоминания')}</h4>`
    + (rem.length ? rem.map((r) => {
      const ph = (r.kid.phone || '').replace(/[^0-9+]/g, '');
      return `<div class="rm ${seen.has(bKey(r)) ? '' : 'new'}"><b>${esc(T('{w} день рождения — {n}', { w: T(r.days === 0 ? 'Сегодня' : 'Завтра'), n: r.kid.name }))}</b>
        <div class="sub">${T('Исполнится {y}', { y: yearsText(r.turns) })}${r.kid.parent ? esc(T(' · родитель: {p}', { p: r.kid.parent })) : ''}</div>
        <div class="acts">${ph ? `<a href="tel:${esc(ph)}">${T('Позвонить')}</a>` : ''}${hasAcc(r.kid.id) ? `<button data-chat="${esc(r.kid.id)}">${T('Написать')}</button>` : ''}<button data-open="${esc(r.kid.id)}">${T('Открыть')}</button></div></div>`;
    }).join('') : `<div class="note">${T('Сейчас напоминаний нет')}</div>`)
    + (soon.length ? `<h5>${T('Ближайшие 30 дней')}</h5>` + soon.map((r) => `<div class="soon"><span>${esc(r.kid.name)}</span><span>${r.date.toLocaleDateString(LOC(), { day: 'numeric', month: 'long' })} · ${T('{n} дн.', { n: r.days })}</span></div>`).join('') : '')
    + (all.length ? '' : `<div class="note">${T('Укажи дату рождения в карточке ребёнка, и я напомню за день.')}</div>`);
}
$('#bmenu').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.chat) { bOpen(false); openChat(b.dataset.chat); }
  else if (b.dataset.open) {
    const i = state.kids.findIndex((c) => c.id === b.dataset.open); if (i < 0) return;
    state.active = i; state.view = 'kids'; state.group = 'all'; bOpen(false); render();
  }
});

/* ---------- мини-мессенджер ---------- */
let chat = { sum: { unread: 0, threads: [] }, kidId: null, to: '', msgs: [], sig: '' };
let tickT = null;
const isCoach = () => state.session && state.session.role === 'coach';
const isAdmin = () => isCoach() && state.session.admin;
const fmtT = (ts) => new Date(ts).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' });
function fmtD(ts) {
  const d = new Date(ts), n = new Date(), y = new Date(); y.setDate(n.getDate() - 1);
  if (ymd(d) === ymd(n)) return T('Сегодня');
  if (ymd(d) === ymd(y)) return T('Вчера');
  return d.toLocaleDateString(LOC(), { day: 'numeric', month: 'long' });
}
function schedule(ms) { clearTimeout(tickT); tickT = setTimeout(tick, ms); }
async function tick() {
  const open = $('#chatDlg').open;
  if (state.session && !document.hidden) {
    try {
      await chatSummary();
      if (open && chat.kidId) await loadThread(false);
    } catch (e) { if (e.status === 401) { state.session = null; render(); } }
  }
  schedule(open ? 3000 : 12000);
}
async function chatSummary() {
  chat.sum = await api('GET', '/api/chat/summary');
  updateBadges();
  if ($('#chatDlg').open && !chat.kidId) renderChatList();
}
// заголовок зависит от роли и выбранной ветки
function chatTitle() {
  const t = $('#chTitle');
  if (!chat.kidId) { t.textContent = T(isCoach() ? 'Сообщения' : 'Выбери тренера'); return; }
  if (isCoach()) { const k = state.kids.find((c) => c.id === chat.kidId); t.textContent = k ? k.name : T('Переписка'); return; }
  t.textContent = chat.to ? T('Тренер {c}', { c: chat.to }) : T('Сообщения тренеру');
}
function chatAva(k) {
  return `<div class="ava">${k.avatar ? `<img src="${photoUrl(k.avatar)}" alt="">` : esc(k.name[0].toUpperCase())}</div>`;
}
async function openChat(kidId) {
  if (!state.session) return;
  $('#chatDlg').showModal();
  if (isCoach()) { if (kidId) openThread(kidId, ''); else showChatList(); return; }
  if (!chat.sum.threads.length) {
    $('#chBody').innerHTML = `<div class="empty">${T('Загрузка…')}</div>`;
    await chatSummary().catch(() => {});
  }
  const th = chat.sum.threads;
  if (th.length > 1) showChatList(); else openThread(state.session.kidId, th[0] ? th[0].to : '');
}
function showChatList() {
  chat.kidId = null; chat.to = ''; chat.msgs = []; chat.sig = '';
  chatTitle(); $('#chBack').hidden = true; $('#chForm').hidden = true;
  renderChatList();
  chatSummary().catch(() => {});
}
const thPrev = (t, mineRole) => (t.last
  ? (t.last.from === mineRole ? T('Вы: ') : '') + esc(t.last.body) : T('Сообщений пока нет'));
const thMeta = (t) => `<div class="tm">${t.last ? fmtT(t.last.at) : ''}${t.unread ? `<br><span class="bdg">${t.unread}</span>` : ''}</div>`;
function renderChatList() {
  if (!isCoach()) {
    // у родителя ветка на каждого тренера группы
    $('#chBody').innerHTML = chat.sum.threads.map((t) => {
      const n = t.to || T('Тренер');
      return `<button class="th" data-th="${esc(t.to)}"><div class="ava">${esc(n[0].toUpperCase())}</div>
        <div class="tt"><b>${esc(n)}</b><span>${thPrev(t, 'parent')}</span></div>${thMeta(t)}</button>`;
    }).join('');
    return;
  }
  const th = new Map(chat.sum.threads.map((t) => [t.kidId, t]));
  const kids = state.kids.filter((k) => state.parents.some((p) => p.kidId === k.id) || th.has(k.id))
    .sort((a, b) => ((th.get(b.id) || {}).last || { at: 0 }).at - ((th.get(a.id) || {}).last || { at: 0 }).at || byName(a.name, b.name));
  $('#chBody').innerHTML = kids.length ? kids.map((k) => {
    const t = th.get(k.id) || { unread: 0, last: null };
    return `<button class="th" data-th="${esc(k.id)}">${chatAva(k)}<div class="tt"><b>${esc(k.name)}</b><span>${thPrev(t, 'coach')}</span></div>${thMeta(t)}</button>`;
  }).join('') : emptyBox(T('Пока нет детей с доступом родителя.<br>Создай доступ в карточке ребёнка, и родитель сможет писать тебе.'));
}
async function openThread(kidId, to) {
  chat.kidId = kidId; chat.to = to || ''; chat.msgs = []; chat.sig = '';
  chatTitle();
  $('#chBack').hidden = isCoach() ? false : chat.sum.threads.length < 2;
  $('#chForm').hidden = false;
  $('#chBody').innerHTML = `<div class="empty">${T('Загрузка…')}</div>`;
  await loadThread(true);
  $('#chText').focus();
}
const thQ = () => (chat.to ? '?to=' + encodeURIComponent(chat.to) : '');
async function loadThread(force) {
  const kid = chat.kidId, to = chat.to; if (!kid) return;
  const j = await api('GET', '/api/chat/' + kid + thQ());
  if (chat.kidId !== kid || chat.to !== to) return;
  chat.msgs = j.messages;
  chat.to = j.to; // сервер мог выбрать ветку за нас
  const mine = isCoach() ? 'coach' : 'parent';
  if (chat.msgs.some((m) => m.from !== mine && !m.read)) {
    await api('POST', '/api/chat/' + kid + '/read' + thQ()).catch(() => {});
    chatSummary().catch(() => {});
  }
  const sig = chat.msgs.map((m) => m.id + ':' + (m.read ? 1 : 0)).join(',');
  if (force || sig !== chat.sig) { chat.sig = sig; renderThread(force); }
}
function renderThread(toBottom) {
  const body = $('#chBody'), near = body.scrollHeight - body.scrollTop - body.clientHeight < 80, mine = isCoach() ? 'coach' : 'parent';
  let day = '';
  let lastMine = -1;
  chat.msgs.forEach((m, i) => { if (m.from === mine) lastMine = i; });
  body.innerHTML = chat.msgs.length ? chat.msgs.map((m, i) => {
    const d = fmtD(m.at), sep = d !== day ? `<div class="dsep">${d}</div>` : ''; day = d;
    const mark = i === lastMine ? ' · ' + T(m.read ? 'Прочитано' : 'Отправлено') : '';
    return sep + `<div class="msg ${m.from === mine ? 'me' : 'them'}">${esc(m.body)}<small>${fmtT(m.at)}${mark}</small></div>`;
  }).join('') : emptyBox(T(isCoach() ? 'Напиши первое сообщение родителю.' : 'Здесь можно написать тренеру. Он ответит сюда же.'));
  if (toBottom || near) body.scrollTop = body.scrollHeight;
}
$('#chatBtn').onclick = () => openChat(null);
$('#chClose').onclick = () => $('#chatDlg').close();
$('#chBack').onclick = () => showChatList();
$('#chatDlg').addEventListener('close', () => { chat.kidId = null; chat.to = ''; schedule(500); });
$('#chBody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-th]');
  if (b) openThread(isCoach() ? b.dataset.th : state.session.kidId, isCoach() ? '' : b.dataset.th);
});
$('#chText').addEventListener('input', (e) => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'; });
$('#chText').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); $('#chForm').requestSubmit(); }
});
$('#chForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const t = $('#chText'), text = t.value.trim(); if (!text || !chat.kidId) return;
  t.disabled = true;
  try {
    const m = await api('POST', '/api/chat/' + chat.kidId, chat.to ? { body: text, to: chat.to } : { body: text });
    chat.msgs.push(m); chat.sig = ''; t.value = ''; t.style.height = 'auto'; renderThread(true);
  } catch (err) { toast(err.message, 3500); }
  finally { t.disabled = false; t.focus(); }
});

/* обновление данных при возвращении на вкладку */
document.addEventListener('visibilitychange', async () => {
  if (!state.session) return;
  if (document.hidden) { if (dirty) flush(); return; }
  schedule(0); updateBadges();
  if (dirty || pushing) return;
  try { await loadState(); render(); } catch (e) { if (e.status === 401) { state.session = null; render(); } }
});
window.addEventListener('online', () => { if (dirty) flush(); });

applyStatic();
applySeason();
$('#decoL').innerHTML = gym('ribbon');
$('#decoR').innerHTML = gym('hoop');
(async () => {
  try { status = await api('GET', '/api/status'); } catch { /* офлайн */ }
  try { await loadState(); } catch { state.session = null; }
  ready = true; render(); schedule(0);
})();
render();
