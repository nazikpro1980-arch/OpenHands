'use strict';
const CRITERIA = [
  { id: 'eff', e: '💪', name: 'Старание' },
  { id: 'toes', e: '🩰', name: 'Носочки' },
  { id: 'tech', e: '🤸', name: 'Техника' },
  { id: 'conc', e: '👀', name: 'Внимание' },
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
STICKERS.push(...[['spark','Звезда тренировки'],['gem','Точность'],['crown','Артистизм'],['arc','Красивый прыжок']].map(([id,n])=>({id,n})));
const centers = [[181,187],[484,181],[779,188],[1080,190],[178,493],[475,484],[774,490],[1081,484],[177,781],[475,785],[772,787],[1073,790],[173,1072],[466,1072],[758,1066],[1069,1070]];
function charm(i) {
  const [x,y]=centers[i], size=i===15?317:298;
  return `<span aria-hidden="true" class="charm" style="background-size:${1263/size*100}% ${1245/size*100}%;background-position:${(x-size/2)/(1263-size)*100}% ${(y-size/2)/(1245-size)*100}%"></span>`;
}
const prizeIcons=[12,4,13,15,1,6,9,3,13,5,14,8];
// те же пороги, что на сервере
const MIN_PW = { coach: 10, parent: 8 };
const minPw = (role) => MIN_PW[role] || MIN_PW.coach;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = (s) => Object.values(s.r || {}).reduce((a, b) => a + b, 0);
// средняя звезда за тренировку — только по оценённым пунктам
const avgOf = (s) => { const n = Object.values(s.r || {}).filter(Boolean).length; return n ? sum(s) / n : 0; };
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
  const slots = mine.map((s) => `<div class="bd"><i>${charm(STICKERS.indexOf(s))}</i><p>${T(s.n)}</p></div>`).join('');
  return `<div class="card prizes">
    <h3>${ic('star', 'hi fl')}${T('Награды')} <small class="collected">${AWARDS.filter(a=>a.f(st)).length} / ${AWARDS.length}</small></h3>
    <div class="bdl">${AWARDS.map((a) => `<div class="bd ${a.f(st) ? '' : 'off'}"><i>${charm(prizeIcons[AWARDS.indexOf(a)])}</i><p>${T(a.n)}</p></div>`).join('')}</div>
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
    `<button class="bd ${got.has(s.id) ? '' : 'off'}" type="button" aria-pressed="${got.has(s.id)}" data-stk="${s.id}"><i>${charm(STICKERS.indexOf(s))}</i><p>${T(s.n)}</p></button>`).join('');
}
const starsRO = (n) => '<div class="stars small">' + [1, 2, 3, 4, 5].map((i) => `<span class="star ${i <= Math.round(n) ? 'f' : ''}">${ic('star')}</span>`).join('') + '</div>';
function rid() {
  const a = new Uint8Array(8); crypto.getRandomValues(a);
  return 'k' + Array.from(a, (x) => (x % 36).toString(36)).join('');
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
/* записать черновик оценки в дневник сразу: звёзды не теряются, даже если не нажать «Сохранить» */
function commitDraft(keepEmpty) {
  const c = state.kids[state.active];
  const date = ($('#date') && $('#date').value) || draftDate;
  if (!c || !date) return null;
  const here = $('#here') ? $('#here').checked : draftHere;
  const r = {};
  for (const x of CRITERIA) if (draft[x.id]) r[x.id] = draft[x.id];
  const note = ($('#note') ? $('#note').value : draftNote).trim();
  c.sessions = c.sessions.filter((s) => s.date !== date);
  const empty = here && !Object.keys(r).length && !note && !draftPhotos.length;
  if (!empty || keepEmpty) c.sessions.push({ date, present: here, r: here ? r : {}, note, photos: draftPhotos.slice() });
  c.sessions.sort((a, z) => a.date.localeCompare(z.date));
  draftDate = date; draftNote = note; draftHere = here;
  save();
  return here ? sum({ r }) : 0;
}
function loadDraft() {
  const s = sessOn(state.kids[state.active], draftDate);
  draft = s && s.present !== false ? { ...s.r } : {};
  draftPhotos = s ? (s.photos || []).slice() : [];
  draftNote = s ? s.note || '' : '';
  draftHere = s ? s.present !== false : true;
}
let uploading = 0;
let toastT;
function toast(t, ms) {
  const e = $('#toast'); e.textContent = t; e.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms || 1800);
}

/* ---------- сервер ---------- */
async function api(method, url, body) {
  const opt = { method, credentials: 'same-origin', headers: {} };
  const tag = state.tag;
  if (tag) opt.headers['X-Diary-Session'] = tag;
  if (method !== 'GET') { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body || {}); }
  let r;
  try { r = await fetch(url, opt); } catch { throw Object.assign(new Error(T('Нет связи с сервером')), { status: 0 }); }
  let j = null;
  try { j = await r.json(); } catch { /* пусто */ }
  if (tag && tag !== state.tag) throw Object.assign(new Error(T('Нужен вход')), {status: 409});
  if (tag && r.status === 401) clearSession();
  if (!r.ok) throw Object.assign(new Error(T((j && j.error) || 'Ошибка {n}', { n: r.status })), { status: r.status, data: j });
  return j;
}
/* последняя версия с сервера — от неё считаем, что поменяли на этом устройстве */
let base = null;
const snap = () => JSON.parse(JSON.stringify({ kids: state.kids, groups: state.groups, kom: state.kom }));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// вклеить свои правки в свежие данные сервера: чужие изменения остаются, свои не теряются
function mergeList(srv, loc, bas, key, item) {
  const S = new Map(srv.map((x) => [x[key], x])), L = new Map(loc.map((x) => [x[key], x])), B = new Map(bas.map((x) => [x[key], x]));
  const out = [];
  for (const x of srv) {
    const k = x[key];
    if (!B.has(k)) { out.push(L.get(k) || x); continue; }
    if (!L.has(k)) { if (same(x, B.get(k))) continue; out.push(x); continue; }
    out.push(same(L.get(k), B.get(k)) ? x : item ? item(x, L.get(k), B.get(k)) : L.get(k));
  }
  for (const x of loc) if (!S.has(x[key]) && !B.has(x[key])) out.push(x);
  return out;
}
function mergeKid(srv, loc, bas) {
  const out = { ...srv };
  for (const f of new Set([...Object.keys(loc), ...Object.keys(bas)])) {
    if (f !== 'sessions' && !same(loc[f], bas[f])) { if (f in loc) out[f] = loc[f]; else delete out[f]; }
  }
  out.sessions = mergeList(srv.sessions || [], loc.sessions || [], bas.sessions || [], 'date').sort((a, z) => a.date.localeCompare(z.date));
  return out;
}
function mergeState(srv, loc, bas) {
  const kom = { ...(srv.kom || {}) };
  for (const k of new Set([...Object.keys(loc.kom || {}), ...Object.keys(bas.kom || {})])) {
    if (same((loc.kom || {})[k], (bas.kom || {})[k])) continue;
    if (k in (loc.kom || {})) kom[k] = loc.kom[k]; else delete kom[k];
  }
  return {
    kids: mergeList(srv.kids || [], loc.kids, bas.kids, 'id', mergeKid),
    groups: same(loc.groups, bas.groups) ? srv.groups : mergeList(srv.groups || [], loc.groups, bas.groups, 'id'),
    kom,
  };
}
function applyServer(j) {
  state.photoKids = j.photoKids || [];
  state.storedPhotos = !!j.storedPhotos;
  state.tag = j.tag;
  if (j.role === 'coach') {
    state.contacts = j.contacts || [];
    Object.assign(state, { kids: j.kids, groups: j.groups, kom: j.kom, parents: j.parents, rev: j.rev, coaches: j.coaches || [], session: { role: 'coach', login: j.login, admin: !!j.admin } });
  } else {
    Object.assign(state, { kids: [j.kid], groups: j.group ? [j.group] : [], kom: {}, parents: [], coaches: [], contacts: [], session: { role: 'parent', kidId: j.kid.id, login: j.login } });
    state.active = 0;
  }
  if (!(state.active >= 0 && state.active < state.kids.length)) state.active = 0;
  base = snap();
}
const loadState = async () => applyServer(await api('GET', '/api/state'));

/* автосохранение тренера */
let dirty = false, pushing = null, saveT = null, cst = 'ok';
function setCst(s) {
  if (s) cst = s;
  const e = $('#cst'); e.dataset.mode = cst;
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
  if (pushing && !await pushing) return false;
  if (!dirty) return true;
  dirty = false;
  let merged = false;
  pushing = (async () => {
    for (let tries = 0; ; tries++) {
    const sent = snap();
    try {
      const j = await api('PUT', '/api/state', { rev: state.rev, ...sent });
      state.rev = j.rev; base = sent; return true;
    } catch (e) {
      if (e.status === 409 && tries < 3 && base) {
        // кто-то сохранил раньше (другое устройство или вкладка): берём свежие данные и докладываем свои правки
        let j;
        try { j = await api('GET', '/api/state'); } catch (e2) { if (e2.status === 401) { clearSession(); return false; } dirty = true; setCst('err'); return false; }
        if (j.role !== 'coach') return false;
        const mine = snap(), was = base, kidId = state.kids[state.active]?.id;
        applyServer(j);
        Object.assign(state, mergeState(j, mine, was));
        const i = state.kids.findIndex((k) => k.id === kidId);
        if (i >= 0) state.active = i;
        merged = true;
        continue;
      }
      if (e.status === 409) {
        await loadState().catch(() => {});
        toast(T('Данные изменились на другом устройстве — обновил. Повтори действие.'), 4000);
        render(); return false;
      }
      if (e.status === 401) { clearSession(); return false; }
      dirty = true; setCst('err'); return false;
    }
    }
  })();
  const ok = await pushing;
  pushing = null;
  if (ok && merged) { loadedKey = null; render(); }
  if (ok && dirty) return flush();
  if (ok || !dirty) setCst('ok');
  return ok;
}
const photosOn = c => state.photoKids?.includes(c.id);
function remember() { try { return localStorage.getItem('gym-prefs') === 'yes'; } catch { return false; } }
function openLegal(kind) {
  const box = $('#legalBody'), dlg = $('#legalDlg'), op = status.operator || {};
  const labels = {privacy:T('Политика данных'),terms:T('Условия использования'),photos:T('Фото и данные'),cookies:'Cookies',imprint:'Impressum'};
  dlg.dataset.kind = kind;
  $('#legalTitle').textContent = labels[kind];
  box.innerHTML = legalText()[kind];
  const add = (tag, text, click) => {
    const el = document.createElement(tag); el.textContent = text;
    if (click) { el.className='btn sec'; el.onclick=click; }
    box.append(el); return el;
  };
  if (kind==='cookies') {
    const label=add('label',' '+tr('Запомнить язык и тему','Remember language and theme','Sprache und Design speichern'));
    const input=document.createElement('input'); input.type='checkbox'; input.checked=remember(); label.prepend(input);
    input.onchange=()=>{
      try {
        if(input.checked) {
          localStorage.setItem('gym-prefs','yes'); localStorage.setItem('gym-lang',lang); localStorage.setItem('gym-season',season);
        } else for(const key of ['gym-prefs','gym-lang','gym-season']) localStorage.removeItem(key);
      } catch { input.checked=remember(); add('p',tr('Хранилище недоступно','Storage unavailable','Speicher nicht verfügbar')); }
    };
  }
  if (kind==='photos' && state.session?.role==='parent') {
    const kid=state.kids[0];
    const photoAction = (allow,caption) => {
    const action=add('button',caption,async()=>{
      if (!allow && !confirm(tr('Удалить все фото ребёнка без возможности восстановления в дневнике?','Permanently remove all photos from the diary?','Alle Fotos dauerhaft aus dem Tagebuch löschen?'))) return;
      action.disabled=true;
      try {
        await api('PUT','/api/me/photos',{allow,kidId:kid.id,notice:'photos-1'});
        await loadState(); dlg.close(); render();
        toast(allow?tr('Фото разрешены','Photos enabled','Fotos erlaubt'):tr('Фото удалены','Photos deleted','Fotos gelöscht'));
      } catch(err){action.disabled=false;add('p',err.message);}
    });
    };
    if (!photosOn(kid)) photoAction(true,tr('Разрешить фото','Allow photos','Fotos erlauben'));
    if (photosOn(kid)) photoAction(false,tr('Отозвать согласие и удалить фото','Withdraw and delete photos','Widerrufen und Fotos löschen'));
    else if (state.storedPhotos) photoAction(false,tr('Удалить старые фото','Delete existing photos','Vorhandene Fotos löschen'));
    add('button',tr('Скачать записи без фото и чатов (JSON)','Download entries without photos or chats (JSON)','Einträge ohne Fotos und Chats laden (JSON)'),()=>{
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([JSON.stringify(kid,(k,v)=>['photos','avatar'].includes(k)?undefined:v,2)],{type:'application/json'}));
      link.download='RSG-diary.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
    add('button',labels.privacy,()=>openLegal('privacy'));
  }
  if (kind==='privacy'||kind==='imprint') {
    if(kind==='privacy'){
      if(op.privacy) add('p',op.privacy);
      add('button','Cookies',()=>openLegal('cookies'));
      add('h4',tr('Оператор','Controller','Verantwortlicher'));
    }
    for (const val of [op.name,op.address,op.details,op.email]) if(val) add('p',val);
    if(!op.name||!op.address||!op.email||!op.privacy) add('p',tr('Черновик. Клуб ещё не заполнил все сведения. По вопросам данных обратитесь к главному тренеру.','Draft. Club information incomplete. Contact the head coach about your data.','Entwurf. Vereinsangaben unvollständig. Bei Datenschutzfragen wenden Sie sich an die Trainingsleitung.'));
    if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(op.email)) {
      const link=add('a',tr('Запросить удаление по почте','Request deletion by email','Löschung per E-Mail anfragen'));
      link.href='mailto:'+op.email+'?subject='+encodeURIComponent(tr('Запрос на удаление данных','Data deletion request','Bitte um Datenlöschung'));
    }
  }
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop=box.scrollTop=0;
  $('#legalTitle').tabIndex=-1; $('#legalTitle').focus();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-legal]');
  if (b) { menuOpen(false); kOpen(false); bOpen(false); openLegal(b.dataset.legal); }
});
$('#legalClose').onclick = () => $('#legalDlg').close();

// оформление: 'auto' — сезон по текущему месяцу, 'def' — как было, без сезона
let season = (() => {
  try { if (remember() && localStorage.getItem('gym-season') === 'def') return 'def'; } catch { /* без хранилища */ }
  return 'auto';
})();
function applySeason() {
  const key = season === 'auto' ? byDate() : season;
  document.documentElement.dataset.season = key;
  document.querySelector('meta[name=theme-color]').content = state.session ? getComputedStyle(document.documentElement).getPropertyValue('--wash').trim() : '#fffbf9';
  const chip = $('#schip');
  chip.hidden = false;
  chip.textContent = season === 'def' ? T('Без сезона') : T(SEASONS[key].chip);
  chip.title = T(season === 'def' ? 'Сезонное' : 'Без сезона');
  chip.onclick = () => setSeason(season === 'def' ? 'auto' : 'def');
  if ($('#fsea').innerHTML) $('#fsea').innerHTML = seaBar(season);
  if (!$('#menu').hidden) renderMenu();
  if (!$('#kmenu').hidden && state.session) renderKeys();
}
function setSeason(v) {
  if ((v !== 'auto' && v !== 'def') || v === season) return;
  season = v;
  try { if (remember()) localStorage.setItem('gym-season', v); } catch { /* без хранилища */ }
  applySeason();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-sea]'); if (b) setSeason(b.dataset.sea); });

function setLang(l) {
  if (!LANGS[l] || l === lang || busy) return;
  const fields = [...document.querySelectorAll('#auth input')].map(e => [e.id,e.value]);
  lang = l;
  try { if (remember()) localStorage.setItem('gym-lang', l); } catch { /* без хранилища */ }
  applyStatic(); applySeason(); render();
  for (const [id,val] of fields) if (document.getElementById(id)) document.getElementById(id).value = val;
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
  $('header').hidden = !sess;
  $('#keys').hidden = !sess;
  document.body.dataset.role = sess?.role || 'guest';
  $('#keys').setAttribute('aria-label', T(sess?.admin ? 'Доступы' : 'Мой аккаунт'));
  for (const b of document.querySelectorAll('.hb button')) b.title = b.getAttribute('aria-label');
  $('#logout').hidden = !sess;
  $('#bell').hidden = !sess || sess.role !== 'coach';
  $('#chatBtn').hidden = !sess;
  $('#auth').hidden = !!sess;
  $('#foot').hidden = !sess;
  setCst();
  updateBadges();
  if (!sess) { renderAuth(); return; }
  $('#auth').replaceChildren();
  if (!$('.silk')) $('.intro').insertAdjacentHTML('beforeend', `<div class="silk" aria-hidden="true">
    <svg viewBox="0 0 1000 140" preserveAspectRatio="none"><path fill="currentColor" d="M-20 92 Q120 170 320 107 T655 94 T1020 48 L1020 58 Q851 166 655 101 T320 110 T-20 102Z"/><path d="M-10 115 Q140 185 345 112 T652 111 T1010 67" stroke="currentColor" fill="none"/></svg>
    <span class="pose solo"></span><span class="pose ring"></span><b>✦</b><b>✧</b><b>✦</b></div>`);
  const k = state.kids;
  const isP = sess.role === 'parent';
  if (isP) state.active = 0;
  if (state.group !== 'all' && state.group !== 'none' && !state.groups.some((g) => g.id === state.group)) state.group = 'all';
  const inG = (c) => state.group === 'all' || (state.group === 'none' ? !c.gid : c.gid === state.group);
  const vis = isP ? [0] : k.map((c, i) => i).filter((i) => inG(k[i])).sort((a, b) => byName(k[a].name, k[b].name));
  if (!vis.includes(state.active)) state.active = vis[0] ?? 0;
  const role = isP ? 'Родитель' : isAdmin() ? 'Главный тренер' : 'Тренер';
  $('#who').textContent = T(role) + ' · ' + sess.login;
  $('#gname').textContent = isP ? T('Дневник тренировок') : gnTitle(true);
  $('#view').className = isP ? 'family' : state.view;
  $('#hlang').innerHTML = langBar();
  $('#fsea').innerHTML = '';
  $('#seg').hidden = isP;
  $('#seg').innerHTML = `<button data-view="kids" class="${state.view === 'kids' ? 'on' : ''}">${ic('bow', 'hi fl')}${T('Дети')}</button><button data-view="rank" class="${state.view === 'rank' ? 'on' : ''}">${ic('crown', 'hi')}${T('Рейтинг месяца')}</button>`;
  if (!isP && state.view === 'rank') { $('#tabs').innerHTML = ''; renderRank(vis); return; }
  const canAdd = !isP && (isAdmin() || state.groups.length);
  $('#tabs').innerHTML = isP ? '' : vis.map((i) => `<button class="tab ${i === state.active ? 'on' : ''}" data-i="${i}"><span>${esc(k[i].name)}</span>${sessOn(k[i], todayStr()) ? '<i class="ok"></i>' : ''}</button>`).join('') + (canAdd ? `<button class="tab add" id="addBtn">＋ ${T('Добавить')}</button>` : '');
  const v = $('#view');
  if (!k.length || !vis.length) { v.innerHTML = `<div class="card">${emptyBox(T(canAdd ? 'В этой группе пока никого. Нажми «Добавить».' : 'Главный тренер ещё не назначил вам группу.'))}</div>`; return; }
  const c = k[state.active];
  if (c.id !== lastKid) { lastKid = c.id; draftDate = todayStr(); loadedKey = null; }
  if (!draftDate) draftDate = todayStr();
  if (!isP && loadedKey !== c.id + '|' + draftDate) { loadedKey = c.id + '|' + draftDate; loadDraft(); }
  const rated = sessOn(c, draftDate);
  const total = c.sessions.reduce((a, s) => a + sum(s), 0);
  const pres = c.sessions.filter((s) => s.present !== false);
  const scored = pres.filter((s) => avgOf(s) > 0);
  const avg = scored.length ? scored.reduce((a, s) => a + avgOf(s), 0) / scored.length : 0;
  let lvl = LEVELS[0], next = null;
  LEVELS.forEach((l, i) => { if (total >= l[0]) { lvl = l; next = LEVELS[i + 1] || null; } });
  const prog = next ? Math.round((total - lvl[0]) / (next[0] - lvl[0]) * 100) : 100;
  const gname = (state.groups.find((g) => g.id === c.gid) || { name: T('Без группы') }).name;
  v.innerHTML = `
  ${isP ? '' : `<div class="card training">
    <h3>${ic('star', 'hi fl')}${T('Оценить тренировку')} · ${esc(c.name)}</h3>
    <input type="date" id="date" aria-label="${tr('Дата тренировки','Training date','Trainingsdatum')}" value="${draftDate}">
    ${rated ? `<div class="done">${draftDate === todayStr() ? T('Сегодня уже оценена, можно изменить') : T('На {d} уже оценена, можно изменить', { d: fmt(draftDate) })}</div>` : ''}
    <label class="row here${draftHere ? ' on' : ''}" style="cursor:pointer;flex-wrap:nowrap"><span>${hereMark(draftHere)}</span><input type="checkbox" class="sw" id="here" ${draftHere ? 'checked' : ''}></label>
    <div id="crits" ${draftHere ? '' : 'hidden'}>${CRITERIA.map((cr) => `<div class="row"><span>${charm(({eff:2,toes:5,tech:13,conc:12})[cr.id])}${T(cr.name)}</span>
      <div class="stars" data-c="${cr.id}">${[1, 2, 3, 4, 5].map((i) => `<button class="star ${i <= (draft[cr.id] || 0) ? 'f' : ''}" data-v="${i}" aria-label="${T(cr.name)} · ${i}">${ic('star')}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="row" style="border:0"><button class="btn sec" id="phBtn" ${photosOn(c)?'':'disabled'} type="button" style="margin:0;width:auto;padding:11px 16px">${ic('camera')}${T(photosOn(c)?'Добавить фото':'Фото доступны после согласия родителя')}</button><span class="up" id="upl"></span></div>
    <div class="thumbs" id="dph">${photosOn(c)?draftThumbs():''}</div>
    <input type="text" id="note" aria-label="${T('Комментарий (необязательно)')}" placeholder="${T('Комментарий (необязательно)')}" maxlength="120" value="${esc(draftNote)}">
    <button class="instant" id="quickStk" type="button">${charm(0)}${charm(6)}${charm(12)}<strong>${T('Наклейки')}</strong><span>${(c.stickers||[]).length} / 16</span>${ic('right')}</button>
    ${CRITERIA.some((x) => draft[x.id]) ? `<button class="btn ghost" id="clrS" type="button">${T('Убрать все звёзды')}</button>` : ''}
    <button class="btn" id="saveS">${T(rated ? 'Обновить оценки' : 'Сохранить оценки')}</button>
  </div>`}
  <div class="card profile">
    <div class="top">
      ${avatarHtml(c, isP)}
      <div style="flex:1;min-width:0"><h2>${esc(c.name)}</h2><div class="lvl main">${T(lvl[1])}</div>
        ${!isAdmin() ? `<div class="lvl">${esc(gname)}</div>${trainers(state.groups.find((g) => g.id === c.gid)) ? `<div class="lvl">${esc(T('Тренеры: {c}', { c: trainers(state.groups.find((g) => g.id === c.gid)) }))}</div>` : ''}` : `<select class="sel" id="kg">${isAdmin() ? `<option value="">${T('Без группы')}</option>` : ''}${state.groups.map((g) => `<option value="${esc(g.id)}" ${c.gid === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`}</div>
      ${!isAdmin() ? '' : `<button class="btn ghost" id="del">${T('удалить')}</button>`}
    </div>
    <div class="stats">
      <div class="stat"><b>${total}</b><span>${T('звёзд всего')}</span></div>
      <div class="stat"><b>${pres.length}</b><span>${T('тренировок')}</span></div>
      <div class="stat"><b>${avg ? avg.toFixed(1) : '–'}</b><span>${T('средняя')}</span></div>
    </div>
    ${next ? `<div class="prog"><div class="pl">${T('До уровня «{l}» ещё {s}', { l: T(next[1]), s: starsText(next[0] - total) })}</div>
      <div class="pb"><i style="width:${prog}%"></i></div></div>` : `<div class="prog"><div class="pl" style="color:var(--accent)">${T('Максимальный уровень')}</div></div>`}
  </div>
  ${monthCard(c)}
  ${awardsCard(c, isP)}
  ${isP ? `<button type="button" class="btn sec" data-legal="photos">${ic('camera')} ${T('Фото и данные')}</button>` : ''}
  ${infoCard(c, isP)}
  ${isAdmin() ? accessCard(c) : ''}
  <div class="card history">
    <h3>${ic('heart', 'hi fl')}${T('История')}</h3>
    ${c.sessions.length ? [...c.sessions].reverse().map((s, ri) => {
      const i = c.sessions.length - 1 - ri;
      return `<div class="hist"><div class="hh"><b>${fmt(s.date)}</b>${s.present === false ? `<span class="badge end">${T('не была')}</span>` : starsRO(avgOf(s))}</div>
      <div class="crit">${s.present === false ? '' : CRITERIA.filter((cr) => s.r && s.r[cr.id]).map((cr) => T(cr.name) + ' ' + s.r[cr.id]).join(' · ') || T('без звёзд')}</div>
      ${s.note ? `<div class="note">${esc(s.note)}</div>` : ''}
      ${photosOn(c) && (s.photos || []).length ? `<div class="thumbs">${s.photos.map((id) => `<img class="thumb" role="button" tabindex="0" loading="lazy" data-full="${id}" src="${photoUrl(id)}" alt="${T('Фото тренировки')}">`).join('')}</div>` : ''}
      ${isP ? '' : `<button class="btn ghost" data-rm="${i}">${T('убрать')}</button>`}</div>`;
    }).join('') : emptyBox(T('Пока нет оценок'))}
  </div>`;
}

function monthCard(c) {
  const month = state.month, prev = shiftMonth(month, -1);
  const score = m => c.sessions.filter(x => x.date.startsWith(m) && x.present !== false)
    .reduce((acc, x) => acc + sum(x), 0);
  const total = score(month), before = score(prev);
  const name = m => new Date(m + '-01T00:00').toLocaleDateString(LOC(), { month: 'long', year: 'numeric' });
  return `<div class="card comparison"><div class="mo">
    <button class="mb" data-mo="-1" aria-label="${T('Назад')}">${ic('left')}</button>
    <h2>${name(month)}</h2>
    <button class="mb" data-mo="1" aria-label="${T('Вперёд')}" ${month >= todayStr().slice(0,7) ? 'disabled' : ''}>${ic('right')}</button></div>
    <div class="monthScore">${ic('star', 'hi fl')}${starsText(total)} ${before ? `<span>${total > before ? '+' : ''}${total - before}</span>` : ''}</div>
    <div class="note">${name(prev)} · ${starsText(before)}</div>
  </div>`;
}
const hereMark = () => T('Была на тренировке');
function avatarHtml(c, isP) {
  const inner = photosOn(c) && c.avatar ? `<img src="${photoUrl(c.avatar)}" alt="">` : esc(c.name[0].toUpperCase());
  return isP || !photosOn(c) ? `<div class="ava">${inner}</div>`
    : `<button class="ava avab" id="avBtn" aria-label="${T('Сменить фото ребёнка')}">${inner}<span class="cam">${ic('camera')}</span></button>`;
}
function infoCard(c, isP) {
  const phone = (c.phone || '').trim();
  if (isP) {
    const rows = [];
    if (c.birth) rows.push([T('Дата рождения'), fmt(c.birth) + ' ' + new Date(c.birth + 'T00:00').getFullYear() + (ageText(c.birth) ? ' · ' + ageText(c.birth) : '')]);
    if (c.parent) rows.push([T('Родитель'), esc(c.parent)]);
    if (phone) rows.push([T('Телефон'), esc(phone)]);
    return rows.length ? `<div class="card details"><h3>${ic('flower', 'hi fl')}${T('О ребёнке')}</h3>` + rows.map((r) => `<div class="irow"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('') + '</div>' : '';
  }
  return `<div class="card details"><h3>${ic('flower', 'hi fl')}${T('О ребёнке')}</h3>
    <div class="lab" style="margin-top:0">${T('Имя')}</div><input type="text" id="iName" aria-label="${T('Имя')}" value="${esc(c.name)}" maxlength="40">
    <div class="lab">${T('Дата рождения')}${c.birth && ageText(c.birth) ? ' · ' + ageText(c.birth) : ''}</div><input type="date" id="iBirth" aria-label="${T('Дата рождения')}" value="${esc(c.birth || '')}">
    <div class="lab">${T('Имя родителя')}</div><input type="text" id="iParent" aria-label="${T('Имя родителя')}" value="${esc(c.parent || '')}" maxlength="60">
    <div class="lab">${T('Телефон родителя')}${phone ? ` · <a class="lnk" href="tel:${esc(phone.replace(/[^0-9+]/g, ''))}">${T('позвонить')}</a>` : ''}</div><input type="tel" id="iPhone" aria-label="${T('Телефон родителя')}" value="${esc(phone)}" maxlength="30">
    ${photosOn(c) && c.avatar ? `<button class="btn ghost" id="avRm" style="margin-top:14px">${T('убрать фото профиля')}</button>` : ''}
  </div>`;
}
function draftThumbs() {
  return draftPhotos.map((id, i) => `<div class="tb"><img class="thumb" role="button" tabindex="0" data-full="${id}" src="${photoUrl(id)}" alt="${T('Фото тренировки')}"><button class="x" data-dx="${i}" aria-label="${T('Убрать фото')}">${ic('close')}</button></div>`).join('');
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
  const p = state.parents.find(x => x.kidId === c.id);
  return `<div class="card access" id="access"><h3>${ic('key', 'hi')}${T('Доступ родителя')}</h3>
    ${p ? `<b>${esc(p.login)}</b><div class="note">${T(p.pending ? 'Ожидает активации' : 'Аккаунт активен')}</div>
    <button class="btn sec" id="pReset">${T(p.pending ? 'Новая ссылка' : 'Сбросить пароль')}</button>
    <button class="btn red" id="pDel">${T('Удалить доступ')}</button>` :
    `<p class="note">${T('Родитель задаст пароль по одноразовой ссылке.')}</p>
    <input type="text" id="pLogin" placeholder="${T('Логин родителя')}" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false">
    <button class="btn" id="pAdd">${T('Пригласить родителя')}</button>`}</div>`;
}

/* ---------- вход ---------- */
// какая страница входа открыта: родительская по умолчанию, тренерская — по кнопке
let authRole = 'parent';
let invite = null, authError = '', busy = false;
function renderAuth() {
  const first = status.setup && !invite;
  const coachPage = authRole === 'coach';
  const create = first || !!invite;
  const role = invite?.role || (first ? 'coach' : authRole);
  const title = first ? 'Главный тренер' : invite ? 'Создайте пароль' : coachPage ? 'Вход для тренера' : 'Вход для родителей';
  const sub = first ? 'Настройте первый аккаунт клуба.' : invite ? (role === 'coach' ? 'Тренер' : 'Родитель')
    : coachPage ? 'Группы, оценки и сообщения родителей' : 'Оценки, фото и сообщения от тренера';
  function field(id, label, icon, placeholder, type = 'password', auto = 'new-password') {
    const hidden = type === 'password';
    return `<div class="field"><div class="fieldName"><label for="${id}">${T(label)}</label>
      ${id === 'aPass' && !create ? `<button type="button" class="helpLink" aria-expanded="false" id="forgot">${T('Забыли пароль?')}</button>` : ''}</div>
      <div class="inputIcon">${ic(icon)}<input type="${type}" id="${id}" name="${id}" placeholder="${esc(T(placeholder))}" autocomplete="${auto}"
        ${id === 'aLogin' && invite ? `readonly value="${esc(invite.login)}"` : ''}
        required maxlength="${hidden ? 100 : 30}" autocapitalize="none" spellcheck="false">
        ${hidden ? `<button type="button" data-eye="${id}" aria-label="${T('Показать пароль')}">${ic('eye')}</button>` : ''}</div></div>`;
  }
  $('#auth').innerHTML = `
    <div class="cover">
      <div class="mast"><img src="/mark.svg" alt="" width="50" height="50"><span>RSG Star System</span></div>
      <div class="coverTitle">${T('Художественная гимнастика')}</div>
    </div>
    <div class="authPanel">
      <div class="locale">${ic('globe')}${langBar()}</div>
      <div class="authCenter">
      ${!ready ? '<div class="authc"><div class="sk h"></div><div class="sk b"></div><div class="sk b"></div></div>' :
      `<form class="authc" id="authForm">
        <div class="twinkle" aria-hidden="true"><i></i><i></i><i></i></div>
        <h1>${T(title)}</h1>
        <p class="lead">${T(sub)}</p>
        ${field('aLogin', 'Логин', 'person', 'Введите логин', 'text', 'username')}
        ${field('aPass', create ? 'Новый пароль' : 'Пароль', 'lock', create ? T('Не менее {n} символов', {n: minPw(role)}) : 'Введите пароль', 'password', create ? 'new-password' : 'current-password')}
        ${create ? field('aPass2', 'Повторите пароль', 'lock', 'Повторите пароль') : ''}
        ${first ? field('aCode','Код установки','key','Из настроек сервера','password','off') : ''}
        ${invite ? `<label class="agree"><input type="checkbox" id="aAgree" required> <span>${T('Я прочитал(а) политику данных и согласен(на) на обработку данных в дневнике')} <button type="button" class="lnk" data-legal="privacy">${T('Политика данных')}</button></span></label>` : ''}
        <div class="hint" id="help" hidden>${T('Попросите главного тренера прислать новую ссылку. По ней вы сможете задать пароль.')}</div>
        <div class="err" role="alert" id="aErr">${esc(T(authError))}</div>
        <button class="btn primary" type="submit">${T(create ? 'Создать и войти' : 'Войти')}${ic('arrow')}</button>
        ${first ? '' : `<div class="or">${T('или')}</div>
          <button type="button" class="btn arole" data-arole="${coachPage || invite ? 'parent' : 'coach'}">${ic(invite || coachPage ? 'person' : 'medal')}${T(invite ? 'Вернуться ко входу' : coachPage ? 'Я родитель' : 'Я тренер')}</button>`}
      </form>`}
      </div>
      <div class="foot"><button type="button" data-legal="privacy">${T('Политика данных')}</button><i></i><button type="button" data-legal="terms">${T('Условия использования')}</button><button type="button" data-legal="cookies">Cookies</button><button type="button" data-legal="imprint">Impressum</button><small class="copy">© 2026 RSG Star System</small></div>
    </div>`;
}
const aErr = (t) => { authError = t; const e = $('#aErr'); if (e) e.textContent = T(t); };
$('#auth').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || busy) return;
  if (b.dataset.arole) {
    authRole = b.dataset.arole; authError = ''; invite = null;
    history.replaceState(null, '', '/'); renderAuth();
  } else if (b.id === 'forgot') {
    $('#help').hidden = !$('#help').hidden;
    b.setAttribute('aria-expanded', String(!$('#help').hidden));
  } else if (b.dataset.eye) {
    const input = document.getElementById(b.dataset.eye);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.setAttribute('aria-label', T(show ? 'Скрыть пароль' : 'Показать пароль'));
    b.innerHTML = ic(show ? 'eyeOff' : 'eye');
  }
});
$('#auth').addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  const login = $('#aLogin').value.trim(), password = $('#aPass').value;
  if (!login || !password) return aErr('Введите логин и пароль');
  if ($('#aPass2') && password !== $('#aPass2').value) return aErr('Пароли не совпадают');
  busy = true;
  const button = e.target.querySelector('[type=submit]');
  button.disabled = true;
  aErr('');
  try {
    if (invite) {
      if (!$('#aAgree')?.checked) throw Object.assign(new Error(T('Подтвердите согласие с политикой данных')), { status: 400 });
      await api('POST', '/api/invites/accept', { token: invite.token, password, agree: 'privacy-1' });
      invite = null; history.replaceState(null, '', '/');
    } else if (status.setup) {
      await api('POST', '/api/setup', { login, password, code: $('#aCode').value });
      status.setup = false;
    } else {
      await api('POST', '/api/login', { login, password, role: authRole });
    }
    await loadState(); state.view = 'kids'; selectDefaultGroup(); loadedKey = null; lastKid = null;
    render(); schedule(0);
  } catch (err) {
    if (err.status === 410) { invite = null; history.replaceState(null, '', '/'); renderAuth(); }
    aErr(err.message);
  } finally { button.disabled = false; busy = false; }
});
function selectDefaultGroup() {
  state.group = isCoach() && !isAdmin() && state.groups.length ? state.groups[0].id : 'all';
}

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
    <td>${isAdmin() || state.group !== 'all' ? `<button class="cr ${king && king.id === r.c.id ? 'on' : ''}" data-crown="${esc(r.c.id)}" aria-label="${T('Гимнастка месяца')}">${ic('trophy')}</button>` : ''}</td></tr>`).join('')}</table>` : emptyBox(T('В этой группе пока нет детей'))}</div>`;
}

/* ---------- меню групп ---------- */
let editG = null;
function ovSync() { for(const [panel,btn] of [['menu','burger'],['kmenu','keys'],['bmenu','bell']]) $('#'+btn).setAttribute('aria-expanded',String(!$('#'+panel).hidden));
  $('#ov').hidden = $('#menu').hidden && $('#kmenu').hidden && $('#bmenu').hidden; }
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
  const others = state.coaches.filter(c => !c.admin);
  return `<h5>${T('Тренеры')}</h5>` + others.map(c => {
    const groups = state.groups.filter(g => g.coaches?.includes(c.login)).map(g => esc(g.name)).join(', ');
    return `<div class="kr"><div class="kn"><b>${esc(c.login)}</b><div class="cred mut">${groups || T('Без группы')}</div>
      ${c.pending ? `<div class="pending">${T('Ожидает активации')}</div>` : ''}</div>
      <button class="ge" data-reset="${esc(c.login)}" aria-label="${T('Новая ссылка')}" title="${T('Новая ссылка')}">${ic('refresh')}</button>
      <button class="ge" data-cdel="${esc(c.login)}" aria-label="${T('Удалить')}">${ic('trash')}</button></div>`;
  }).join('') + (state.groups.length ? `
    <form id="newCoach"><input type="text" id="cLogin" required placeholder="${T('Логин тренера')}" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false">
    <select id="cGroup" required aria-label="${T('Группа')}">${groupOptions(false)}</select>
    <button class="btn" type="submit">${T('Пригласить тренера')}</button></form>`
    : `<p class="note">${T('Сначала создайте группу.')}</p>`);
}
function groupOptions(none) {
  return (none ? `<option value="">${T('Без группы')}</option>` : '') + state.groups.map(g =>
    `<option value="${esc(g.id)}" ${state.group === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
}
function kOpen(o) { $('#kmenu').hidden = !o; ovSync(); if (o) renderKeys(); }
function renderKeys() {
  const kids = [...state.kids].sort((a,b) => byName(a.name,b.name));
  const role = isAdmin() ? 'Главный тренер' : isCoach() ? 'Тренер' : 'Родитель';
  $('#kmenu').innerHTML = `<h4>${ic('key','hi')}${T(isAdmin() ? 'Доступы' : 'Мой аккаунт')}</h4>
    <div class="kn"><b>${esc(state.session.login)}</b><div class="note">${T(role)}</div></div>
    <button class="btn sec" id="myPw">${T('Сменить мой пароль')}</button>`
    + (isAdmin() ? `<button class="btn sec" id="logBtn">${ic('key','hi')}${T('Журнал действий')}</button>` : '')
    + (isAdmin() ? coachesHtml() + `<h5>${T('Родители')}</h5>` +
      (kids.length ? kids.map(c => {
        const p = state.parents.find(x => x.kidId === c.id);
        return `<button class="gb accountRow" data-open="${esc(c.id)}"><div>${esc(c.name)}
          <small class="gt">${p ? esc(p.login) + (p.pending ? ' · ' + T('Ожидает активации') : '') : T('нет доступа')}</small></div>${ic('right')}</button>`;
      }).join('') : `<div class="note">${T('Детей пока нет')}</div>`) : '')
    + `<h5>${T('Оформление')}</h5>${seaBar(season)}`;
}
function confirmAccount(action, login, reset) {
  const dlg = $('#actionDlg');
  $('#confirmTitle').textContent = T(action) + ' · ' + login;
  $('#confirmText').textContent = T(reset ? 'Текущий пароль и прежняя ссылка перестанут действовать. Все сеансы завершатся.' :
    'Аккаунт и доступ к переписке будут удалены. Записи в дневнике останутся.');
  $('#confirmYes').textContent = T(action);
  dlg.returnValue = '';
  dlg.showModal();
  return new Promise(resolve => dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true }));
}

let changingAccess = false;
async function changeAccess(options, remove = false) {
  if (!isAdmin() || changingAccess) return;
  changingAccess = true;
  try {
    if (remove || options.reset) {
      if (!await confirmAccount(remove ? 'Удалить доступ' : 'Новая ссылка', options.login, !remove)) return;
    }
    if (!await flush()) throw Error(T('Данные ещё не сохранены, попробуй позже'));
    if (remove) {
      await api('DELETE', options.role === 'parent' ? '/api/parents/' + options.kidId : '/api/coaches/' + encodeURIComponent(options.login));
      toast(T('Доступ удалён'));
    } else {
      const j = await api('POST', '/api/invites', options);
      $('#linkTitle').textContent = T('Приглашение') + ' · ' + j.login;
      $('#linkDetails').textContent = T('Передайте ссылку лично. Она сработает один раз до {date}.', {date: new Date(j.expires).toLocaleString(LOC(), {dateStyle:'short', timeStyle:'short'})});
      $('#inviteUrl').value = location.origin + '/#invite=' + j.token;
      $('#linkCopy').textContent = T('Скопировать ссылку');
      $('#linkDlg').showModal();
    }
    await loadState(); render();
    if (!$('#kmenu').hidden) renderKeys();
  } catch (err) { toast(err.message, 4000); }
  finally { changingAccess = false; }
}
$('#linkCopy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#inviteUrl').value);
    $('#linkCopy').textContent = T('Скопировано');
  } catch { $('#inviteUrl').select(); $('#linkCopy').textContent = T('Скопируйте выделенный текст'); }
};
$('#linkDone').onclick = () => $('#linkDlg').close();
$('#linkDlg').onclose = () => { $('#inviteUrl').value = ''; };

/* ---------- журнал действий (только главный тренер) ---------- */
let logBefore = 0;
async function openLog(more) {
  const box = $('#logBody');
  if (!more) { logBefore = 0; box.innerHTML = ''; $('#logDlg').showModal(); }
  try {
    const { rows } = await api('GET', '/api/audit' + (logBefore ? '?before=' + logBefore : ''));
    if (!rows.length && !more) box.innerHTML = `<div class="note">${T('Записей пока нет')}</div>`;
    box.insertAdjacentHTML('beforeend', rows.map((r) => `<div class="logr${r.status >= 400 ? ' bad' : ''}">
      <div class="lh"><b>${esc(new Date(r.at).toLocaleString(LOC(), { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }))}</b>
      <span>${esc(r.who)}</span><span>${esc(r.action)}</span>${r.status >= 400 ? `<i>${r.status}</i>` : ''}<small>${esc(r.ip)}</small></div>
      ${r.detail ? `<div class="ld">${esc(r.detail).replace(/\n/g, '<br>')}</div>` : ''}</div>`).join(''));
    if (rows.length) logBefore = rows[rows.length - 1].id;
    $('#logMore').hidden = rows.length < 200;
  } catch (e) { box.insertAdjacentHTML('beforeend', `<div class="note">${esc(e.message)}</div>`); }
}
$('#logMore').onclick = () => openLog(true);
$('#logClose').onclick = () => $('#logDlg').close();

/* ---------- события ---------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'), t = b || e.target, id = t.id;
  const c = state.kids[state.active];
  if (t.closest('.tab[data-i]')) { state.active = +t.closest('.tab').dataset.i; render(); return; }
  if (id === 'addBtn') {
    $('#addForm').reset(); $('#addErr').textContent = '';
    $('#nAccess').hidden = !isAdmin();
    $('#nGroup').innerHTML = groupOptions(isAdmin());
    $('#nBirth').max = todayStr();
    $('#dlg').showModal(); return;
  }
  if (t.classList.contains('star') && t.dataset.v && t.parentNode.dataset.c) {
    // повторное нажатие на ту же звезду убирает оценку этого пункта
    const cid = t.parentNode.dataset.c, v = +t.dataset.v;
    if (draft[cid] === v) delete draft[cid]; else draft[cid] = v;
    commitDraft(); render(); return;
  }
  if (id === 'clrS') {
    for (const x of CRITERIA) delete draft[x.id];
    commitDraft(); render(); toast(T('Звёзды убраны')); return;
  }
  if (id === 'saveS') {
    const here = $('#here').checked;
    if (uploading) { toast(T('Фото ещё загружается…')); return; }
    const date = $('#date').value;
    if (!date) { toast(T('Выбери дату')); return; }
    const was = !!sessOn(c, date);
    const n = commitDraft(true); loadedKey = null; render();
    if (!await flush()) return;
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
  if (id === 'stkAdd' || id === 'quickStk') { renderStickers(); $('#stkDlg').showModal(); return; }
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
  if (t.classList.contains('thumb') && t.dataset.full) { $('#imgBig').alt = T('Фото тренировки'); $('#imgBig').src = photoUrl(t.dataset.full); $('#imgDlg').showModal(); return; }
  if (id === 'pAdd') return changeAccess({role:'parent', kidId:c.id, login:$('#pLogin').value.trim()});
  if (id === 'pDel' || id === 'pReset') {
    const p = state.parents.find(x => x.kidId === c.id);
    return changeAccess({role:'parent', kidId:c.id, login:p.login, reset:true}, id === 'pDel');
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
    commitDraft(); return;
  }
  if (e.target.id === 'note') { if (sessOn(state.kids[state.active], draftDate)) commitDraft(); return; }
  if (e.target.id === 'kg') { state.kids[state.active].gid = e.target.value || null; save(); render(); toast(T('Группа изменена')); }
});

document.addEventListener('input', (e) => { if (e.target.id === 'note') draftNote = e.target.value; });
$('#addForm').addEventListener('submit', async e => {
  e.preventDefault();
  const n = $('#newName').value.trim(), l = $('#nLogin').value.trim();
  if (!n) return;
  const ph = $('#nPhone').value.trim();
  if (!PHONE_RE.test(ph)) { $('#addErr').textContent = T('Телефон: только цифры, +, пробелы, скобки и дефис'); return; }
  const kid = {
    id: rid(), name: n, gid: $('#nGroup').value || null,
    birth: $('#nBirth').value || '', parent: $('#nParent').value.trim(), phone: ph, avatar: null, sessions: [],
  };
  if (state.group !== 'all') state.group = kid.gid || 'none';
  state.kids.push(kid); state.active = state.kids.length - 1; loadedKey = null;
  $('#dlg').close(); save(); render();
  if (l && isAdmin()) await changeAccess({role:'parent', kidId:kid.id, login:l});
});
$('#addCancel').onclick = () => $('#dlg').close();
$('#imgClose').onclick = () => $('#imgDlg').close();
['#dlg', '#gdlg', '#stkDlg', '#pwDlg', '#outDlg', '#imgDlg', '#chatDlg', '#legalDlg', '#logDlg'].forEach((s) => $(s).addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }));

document.addEventListener('keydown',e=>{
  if(e.target.matches('.thumb[data-full]') && ['Enter',' '].includes(e.key)){ e.preventDefault(); e.target.click(); }
  if(e.key==='Escape' && !document.querySelector('dialog[open]')){
    for(const [panel,btn] of [['menu','burger'],['kmenu','keys'],['bmenu','bell']]){
      if(!$('#'+panel).hidden){ $('#ov').click(); $('#'+btn).focus(); break; }
    }
  }
});
$('#burger').onclick = () => { kOpen(false); bOpen(false); menuOpen($('#menu').hidden); };
$('#keys').onclick = () => { menuOpen(false); bOpen(false); kOpen($('#kmenu').hidden); };
$('#bell').onclick = () => { menuOpen(false); kOpen(false); bOpen($('#bmenu').hidden); };
$('#ov').onclick = () => { $('#menu').hidden = true; $('#kmenu').hidden = true; $('#bmenu').hidden = true; ovSync(); };
$('#menu').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.g) { state.group = b.dataset.g; menuOpen(false); render(); }
  else if (b.dataset.ge) openG(b.dataset.ge);
  else if (b.id === 'gNew') openG(null);
});
$('#kmenu').addEventListener('submit', e => {
  e.preventDefault();
  changeAccess({role:'coach', login:$('#cLogin').value.trim(), gid:$('#cGroup').value});
});
$('#kmenu').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.open) {
    const i = state.kids.findIndex(c => c.id === b.dataset.open); if (i < 0) return;
    state.active = i; state.view = 'kids'; state.group = 'all'; kOpen(false); render();
    $('#access')?.scrollIntoView({block:'center'});
  } else if (b.dataset.reset || b.dataset.cdel) {
    changeAccess({role:'coach', login:b.dataset.reset || b.dataset.cdel, reset:true}, !!b.dataset.cdel);
  } else if (b.id === 'logBtn') {
    kOpen(false); openLog();
  } else if (b.id === 'myPw') {
    kOpen(false); $('#pwForm').reset();
    $('#newP').placeholder = T('Новый пароль (от {n} символов)', {n:minPw(state.session.role)});
    $('#pwErr').textContent = ''; $('#pwDlg').showModal();
  }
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

$('#pwDlg').onclose = () => $('#pwForm').reset();
$('#pwCancel').onclick = () => $('#pwDlg').close();
$('#pwForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if ($('#repeatP').value !== $('#newP').value) { $('#pwErr').textContent = T('Пароли не совпадают'); return; }
  try {
    const changed = await api('PUT', '/api/me/password', { oldPassword: $('#oldP').value, password: $('#newP').value });
    state.tag = changed.tag;
    $('#pwDlg').close(); toast(T('Пароль изменён'));
  }
  catch (err) { $('#pwErr').textContent = err.message; }
});

$('#logout').onclick = () => { menuOpen(false); kOpen(false); bOpen(false); $('#outDlg').showModal(); };
$('#outNo').onclick = () => $('#outDlg').close();
$('#outYes').onclick = async () => {
  $('#outDlg').close();
  if (!await flush()) return;
  try { await api('POST', '/api/logout'); clearSession(); }
  catch (err) { toast(err.message, 3500); }
};
function clearSession() {
  seen.clear(); $('#legalBody').replaceChildren();
  clearTimeout(tickT); clearTimeout(saveT);
  dirty = false; cst = 'ok'; authRole = 'parent'; authError = '';
  for (const dlg of document.querySelectorAll('dialog[open]')) dlg.close();
  for (const form of document.forms) form.reset();
  for (const id of ['view','tabs','menu','kmenu','bmenu','chBody','chTitle','gname','who','gCoachList','nGroup','stkList','linkTitle','confirmTitle']) {
    document.getElementById(id).replaceChildren();
  }
  clearTimeout(toastT); $('#toast').textContent = ''; $('#toast').classList.remove('on');
  $('#imgBig').removeAttribute('src'); $('#inviteUrl').value = '';
  menuOpen(false); bOpen(false); kOpen(false);
  state = { session:null, kids:[], parents:[], groups:[], contacts:[], coaches:[], kom:{}, rev:0, active:0, group:'all', view:'kids', month:todayStr().slice(0,7) };
  chat = { sum:{unread:0, threads:[]}, kidId:null, to:'', msgs:[], sig:'' };
  draft = {}; draftPhotos = []; draftNote = ''; loadedKey = null; lastKid = null;
  setBadge($('#chatN'),0); render();
}

/* ---------- напоминания о днях рождения ---------- */
const seen = new Set();
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
function seenSet() { return new Set(seen); }
function markSeen(keys) {
  keys.forEach(k=>seen.add(k));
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
  const hasAcc = id => state.contacts.some(t => t.kidId === id);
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
    } catch (e) { if (e.status === 401) { clearSession(); } }
  }
  schedule(open ? 3000 : 12000);
}
async function chatSummary() {
  const session = state.session;
  const summary = await api('GET', '/api/chat/summary');
  if (state.session !== session) return;
  chat.sum = summary;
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
  return `<div class="ava">${photosOn(k) && k.avatar ? `<img src="${photoUrl(k.avatar)}" alt="">` : esc(k.name[0].toUpperCase())}</div>`;
}
async function openChat(kidId) {
  if (!state.session) return;
  $('#chatDlg').showModal();
  if (isCoach()) { if (kidId) openThread(kidId, state.contacts.find(t => t.kidId === kidId)?.to); else showChatList(); return; }
  if (!chat.sum.threads.length) {
    $('#chBody').innerHTML = `<div class="empty">${T('Загрузка…')}</div>`;
    await chatSummary().catch(() => {});
  }
  if (!state.session) return;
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
      const n = t.to || T('Главный тренер');
      return `<button class="th" data-th="${esc(t.to)}"><div class="ava">${esc(n[0].toUpperCase())}</div>
        <div class="tt"><b>${esc(n)}</b><span>${thPrev(t, 'parent')}</span></div>${thMeta(t)}</button>`;
    }).join('');
    return;
  }
  const list = [...chat.sum.threads];
  for (const contact of state.contacts) {
    if (!list.some(t => t.kidId === contact.kidId && t.to === contact.to)) list.push(contact);
  }
  const rows = list.map(t => ({t, k:state.kids.find(k => k.id === t.kidId)})).filter(x => x.k)
    .sort((a,b) => (b.t.last?.at || 0) - (a.t.last?.at || 0) || byName(a.k.name,b.k.name));
  $('#chBody').innerHTML = rows.length ? rows.map(({t,k}) => {
    const suffix = !t.to && list.some(x => x.kidId === t.kidId && x.to) ? ' · ' + T('Общий чат') : '';
    return `<button class="th" data-th="${esc(k.id)}" data-to="${esc(t.to)}">${chatAva(k)}<div class="tt"><b>${esc(k.name)}${suffix}</b><span>${thPrev(t,'coach')}</span></div>${thMeta(t)}</button>`;
  }).join('') : emptyBox(T('Нет доступных диалогов'));
}
async function openThread(kidId, to) {
  chat.kidId = kidId; chat.to = to || ''; chat.msgs = []; chat.sig = '';
  chatTitle();
  $('#chBack').hidden = isCoach() ? false : chat.sum.threads.length < 2;
  $('#chForm').hidden = false;
  $('#chBody').innerHTML = `<div class="empty">${T('Загрузка…')}</div>`;
  $('#chText').value = '';
  try { await loadThread(true); $('#chText').focus(); }
  catch (e) { $('#chBody').textContent = e.message; $('#chForm').hidden = true; }
}
const thQ = () => '?to=' + encodeURIComponent(chat.to);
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
  if (chat.kidId !== kid || chat.to !== to) return;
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
  if (b) openThread(isCoach() ? b.dataset.th : state.session.kidId, isCoach() ? b.dataset.to : b.dataset.th);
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
    const { kidId, to } = chat;
    const m = await api('POST', '/api/chat/' + kidId, {body:text, to});
    if (chat.kidId !== kidId || chat.to !== to) return;
    if (!chat.msgs.some(x => x.id === m.id)) chat.msgs.push(m); chat.sig = ''; t.value = ''; t.style.height = 'auto'; renderThread(true);
  } catch (err) { toast(err.message, 3500); }
  finally { t.disabled = false; t.focus(); }
});

/* обновление данных при возвращении на вкладку */
document.addEventListener('visibilitychange', async () => {
  if (!state.session) return;
  if (document.hidden) { if (dirty) flush(); return; }
  schedule(0); updateBadges();
  if (dirty || pushing || $('#linkDlg').open) return;
  try {
    await loadState(); render();
    if (!$('#kmenu').hidden) renderKeys();
    if (!$('#menu').hidden) renderMenu();
    if (!$('#bmenu').hidden) renderBell();
  } catch (e) { if (e.status === 401) { clearSession(); } }
});
window.addEventListener('online', () => { if (dirty) flush(); });

applyStatic();
applySeason();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#invite=')) location.reload(); });
(async () => {
  try {
    status = await api('GET', '/api/status');
    const token = new URLSearchParams(location.hash.slice(1)).get('invite');
    if (token) {
      invite = { ...await api('POST','/api/invites/check',{token}), token };
    } else {
      await loadState(); selectDefaultGroup();
    }
  } catch (err) {
    if (err.status !== 401) authError = err.message;
    if (err.status === 410) history.replaceState(null, '', '/');
  }
  ready = true; render(); schedule(0);
})();
render();
