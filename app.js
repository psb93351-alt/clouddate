/* 구름데이트 프리뷰 앱 — 데모 모드 (이 브라우저 localStorage에만 저장) */
{
'use strict';
const KEY = 'clouddate.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const today = () => CD.seoulToday();

// ---------- 상태 ----------
const blankPerson = () => ({ name: '', nick: '', birthday: '', bearName: '', color: '', mbti: '' });
const DEFAULT = () => ({
  v: 1, setup: false, me: 'him',
  profile: { him: blankPerson(), her: blankPerson(), coupleName: '', firstMet: '2022-05-22', datingStart: '', firstPlace: '', intro: '', goal: '' },
  dates: [], events: [], customAnn: [], avail: { him: [], her: [] },
  hearts: [], letters: [], mood: { him: null, her: null }, wish: [],
  vehicle: { model: '현대 싼타페 DM', year: 2013, trim: '디젤 2.0 4WD', color: '검은색', heightMm: '', kmPerL: '', pricePerL: '' },
  house: { outfit: 'basic', roof: '#8CCBFF', car: '#1C1F26' },
  settings: { motion: 'full', lowSpec: false, bgm: false, parkBuffer: 10, notify: { d7: true, d1: true, d0: true, heart: true, letter: true, parking: true } },
  log: []
});
let S;
try { S = Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = DEFAULT(); }
let storageOK = true;
// 서버 연동 모드: store.js가 있으면 EXT가 채워짐. 없으면 이 기기에만 저장.
let EXT = null;
const DEV = 'clouddate.device'; // 기기별 설정(애니메이션·저사양 등)은 각자 폰에만
const readDev = () => { try { return JSON.parse(localStorage.getItem(DEV) || 'null') || {}; } catch (e) { return {}; } };
function save(what) {
  if (what) { S.log.unshift({ at: Date.now(), who: S.me, what }); S.log = S.log.slice(0, 120); }
  if (EXT) { try { localStorage.setItem(DEV, JSON.stringify(S.settings)); } catch (e) { } EXT.persist(S, what || ''); return; }
  try { localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; }
  catch (e) { storageOK = false; toast('저장 공간이 부족하거나 저장이 막혀 있어요. 사진 수를 줄여 주세요.'); }
}
const nm = w => (S.profile[w].nick || S.profile[w].name || (w === 'him' ? '남자' : '여자'));
const fullName = w => S.profile[w].name || (w === 'him' ? '남자' : '여자');
const other = w => (w === 'him' ? 'her' : 'him');
const whoLabel = w => w === 'him' ? nm('him') : w === 'her' ? nm('her') : '함께';

// ---------- 아이콘 (인라인 SVG) ----------
const IC = {
  house: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M5 15 16 6l11 9"/><path d="M8 13v13h16V13" fill="#fff"/><path d="M14 26v-6h4v6"/><path d="M16 14.2c-.9-1.3-3-1-3 .7 0 1.4 3 3.3 3 3.3s3-1.9 3-3.3c0-1.7-2.1-2-3-.7z" fill="currentColor" stroke="none"/></svg>',
  home: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="9" cy="10" r="4.5"/><circle cx="23" cy="10" r="4.5"/><circle cx="16" cy="18" r="10" fill="#fff"/><circle cx="12.5" cy="17" r="1.3" fill="currentColor" stroke="none"/><circle cx="19.5" cy="17" r="1.3" fill="currentColor" stroke="none"/><circle cx="16" cy="21" r="1.4" fill="currentColor" stroke="none"/></svg>',
  date: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M16 29s-9-8.5-9-15a9 9 0 0 1 18 0c0 6.5-9 15-9 15z"/><path d="M16 18.5s-3.6-2.4-3.6-4.8a1.9 1.9 0 0 1 3.6-.8 1.9 1.9 0 0 1 3.6.8c0 2.4-3.6 4.8-3.6 4.8z" fill="currentColor" stroke="none"/></svg>',
  cal: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="7" width="22" height="20" rx="5"/><path d="M5 13h22M11 4v5M21 4v5"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/><circle cx="20" cy="19" r="1.4" fill="currentColor"/></svg>',
  mem: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="5" y="6" width="22" height="20" rx="4"/><path d="M5 21l6-6 5 5 3-3 8 7"/><circle cx="21" cy="12" r="2.2"/></svg>',
  us: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 25s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 14c0 5.8-8 11-8 11z"/><path d="M20 9.2a4.5 4.5 0 0 1 8 2.8c0 4.2-4.2 8-6.5 9.8" opacity=".7"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2"><path d="M12 22s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  park: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="4"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  calS: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="#FF8FB8"><path d="M12 21s-8-5.5-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.5 12 21 12 21z"/></svg>',
  food: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2" stroke-linecap="round"><path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v5M17 3c-2 2-2 6 0 8v10"/></svg>',
  bed: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2" stroke-linecap="round"><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/></svg>',
  cup: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2" stroke-linecap="round"><path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="#FF8FB8" stroke-width="2"><rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18M12 9v11M12 9S9 3 7 5s5 4 5 4 3-6 5-4-5 4-5 4"/></svg>',
  ring: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2"><circle cx="12" cy="14" r="6"/><path d="M9 4h6l-3 4z" fill="#A8D8FF"/></svg>',
  sofa: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2"><path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3"/><rect x="2" y="11" width="20" height="7" rx="3"/><path d="M5 18v2M19 18v2"/></svg>',
  car: '<svg viewBox="0 0 24 24" fill="none" stroke="#64B5F6" stroke-width="2"><path d="M3 15v-3l2-5h14l2 5v3z"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="#FFE08A" stroke="#E6B93D" stroke-width="1.2"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.3 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="2"><rect x="5" y="10" width="14" height="10" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  bearEmpty: '<svg viewBox="0 0 84 84"><circle cx="22" cy="24" r="11" fill="#fff" stroke="#A8D8FF" stroke-width="3"/><circle cx="62" cy="24" r="11" fill="#fff" stroke="#A8D8FF" stroke-width="3"/><circle cx="42" cy="46" r="28" fill="#fff" stroke="#A8D8FF" stroke-width="3"/><circle cx="33" cy="43" r="3" fill="#334155"/><circle cx="51" cy="43" r="3" fill="#334155"/><ellipse cx="42" cy="54" rx="8" ry="6" fill="#F0F8FF"/><circle cx="42" cy="52" r="2.6" fill="#334155"/><circle cx="27" cy="52" r="4" fill="#FFD6E7"/><circle cx="57" cy="52" r="4" fill="#FFD6E7"/></svg>'
};

// ---------- 공통 UI ----------
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
let sheetClose = null;
function openSheet(html, onClose) {
  $('#sheet').innerHTML = '<div class="grab"></div>' + html;
  $('#sheetBg').classList.add('on'); sheetClose = onClose || null;
  const f = $('#sheet').querySelector('input:not([type=hidden]),select,textarea,button');
  setTimeout(() => f && f.focus && f.focus({ preventScroll: true }), 50);
}
function closeSheet() { $('#sheetBg').classList.remove('on'); $('#sheet').innerHTML = ''; if (sheetClose) { const c = sheetClose; sheetClose = null; c(); } }
$('#sheetBg').addEventListener('click', e => { if (e.target.id === 'sheetBg') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheetBg').classList.contains('on')) closeSheet(); });
const val = id => { const el = document.getElementById(id); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : ''; };
const inp = (id, label, v, o) => { o = o || {};
  return '<label class="f"><span>' + label + (o.req ? '<em>*</em>' : '') + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</span>' +
    (o.area ? '<textarea class="in" id="' + id + '" maxlength="' + (o.max || 1000) + '">' + esc(v) + '</textarea>'
      : '<input class="in" id="' + id + '" type="' + (o.type || 'text') + '" value="' + esc(v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.step ? ' step="' + o.step + '"' : '') + ' maxlength="' + (o.max || 120) + '">') + '</label>'; };
const sel = (id, label, v, opts) => '<label class="f"><span>' + label + '</span><select class="in" id="' + id + '">' +
  opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v ?? '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
const whoOpts = [['him', ''], ['her', ''], ['both', '함께']];
const whoSel = (id, label, v) => sel(id, label, v, whoOpts.map(o => [o[0], o[0] === 'both' ? '함께' : nm(o[0])]));

// ---------- 탭 ----------
const TABS = [['main', '홈'], ['home', '우리집'], ['date', '데이트'], ['cal', '캘린더'], ['mem', '추억'], ['us', '우리']];
let tab = 'main', route = { dateId: null, sub: 'route' };
$('#tabs').innerHTML = TABS.map(t => '<button data-tab="' + t[0] + '" aria-label="' + t[1] + '">' + IC[t[0] === 'main' ? 'home' : t[0] === 'home' ? 'house' : t[0]] + '<span>' + t[1] + '</span></button>').join('');
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { if (b.dataset.tab === 'date' && tab === 'date') route.dateId = null; go(b.dataset.tab); } });
function go(t) {
  tab = t; document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + t));
  document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-current', b.dataset.tab === t ? 'page' : 'false'); });
  render(); window.scrollTo({ top: 0 });
}
let petSig = '{}';
function render() {
  { const sg = JSON.stringify((S.house && S.house.pets) || {}); if (sg !== petSig) { petSig = sg; applyPets(); } }
  if (!S.setup) return;
  ({ main: renderMain, home: renderHome, date: renderDate, cal: renderCal, mem: renderMem, us: renderUs })[tab]();
}

// ---------- 날짜 / 기념일 ----------
const annOpt = () => ({
  firstMet: S.profile.firstMet, datingStart: S.profile.datingStart,
  birthdays: ['him', 'her'].filter(w => S.profile[w].birthday).map(w => ({ name: nm(w), date: S.profile[w].birthday })).concat(petList().filter(p => p.birthday).map(p => ({ name: '🐾 ' + p.name, date: p.birthday }))),
  custom: S.customAnn
});
const loveStart = () => (CD.parse(S.profile.datingStart) ? S.profile.datingStart : S.profile.firstMet); // 사귄 날 (없으면 처음 만난 날)
const sortDates = () => S.dates.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
const upcomingDates = () => sortDates().filter(d => d.status !== 'done' && d.date && CD.diffDays(today(), d.date) >= 0);

// ---------- 3D ----------
let homeWorld = null, obWorld = null;
const has3D = () => window.THREE && window.CloudWorld && CloudWorld.webglOK();
function motionMode() { return S.settings.motion === 'full' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : S.settings.motion; }
function initHome3D() {
  if (homeWorld || !S.setup) return;
  if (!has3D()) {
    $('#hero').innerHTML = '<div class="fallback"><div>' + IC.bearEmpty + '<b>3D를 표시할 수 없는 환경이에요</b><p class="tiny">WebGL이 꺼져 있거나 지원되지 않아 정적 화면으로 보여 드려요. 다른 기능은 모두 사용할 수 있어요.</p></div></div><div class="names" id="heroNames"></div>';
    heroNames(); return;
  }
  try {
    homeWorld = new CloudWorld.World($('#homeCanvas'), { house: true, motion: motionMode(), lowSpec: S.settings.lowSpec, season: S.house.season || 'auto' });
    homeWorld.setOutfit(S.house.outfit); homeWorld.setColors(S.house);
    homeWorld.setNames(S.profile.him.bearName || nm('him'), S.profile.her.bearName || nm('her'));
    homeWorld.onTap = (who, part) => { if (part === 'head') toast((S.profile[who].bearName || nm(who)) + ' 곰이 부끄러워해요'); };
    homeWorld.onPetTap = petToast; homeWorld.setPets(S.house.pets || {});
    situationAnim();
  } catch (e) { console.error(e); homeWorld = null; $('#hero').innerHTML = '<div class="fallback"><div>' + IC.bearEmpty + '<b>3D를 불러오지 못했어요</b></div></div><div class="names" id="heroNames"></div>'; heroNames(); }
}
function situationAnim() {
  if (!homeWorld) return;
  const h = Math.floor(CD.seoulNowMinutes() / 60), t = today();
  const ann = CD.anniversaries(annOpt(), t, 0);
  const night = h >= 21 || h < 6; homeWorld.setNight(night);
  if (ann.length) return setTimeout(() => homeWorld.play('celebrate'), 600);
  if (upcomingDates().some(d => d.date === t)) return setTimeout(() => homeWorld.play('walk'), 600);
  const a = h < 6 || h >= 22 ? 'sleep' : h < 11 ? 'stretch' : h < 14 ? 'coffee' : h < 18 ? 'walk' : 'look';
  setTimeout(() => homeWorld.play(a), 600);
}
const SEASON_LABEL = { auto: '자동', spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
function curSeason() { const k = S.house.season || 'auto'; return k === 'auto' ? CloudWorld.autoSeason(CD.parse(today()).m) : k; }
function seasonChips(sel, act) {
  const auto = CloudWorld.autoSeason(CD.parse(today()).m);
  return Object.keys(SEASON_LABEL).map(k => '<button class="' + (sel === k ? 'on' : '') + '" data-act="' + act + '" data-k="' + k + '" aria-pressed="' + (sel === k) + '">' + SEASON_LABEL[k] + (k === 'auto' ? ' · ' + SEASON_LABEL[auto] : '') + '</button>').join('');
}
function seasonUI() {
  ['#hero', '#mainHero'].forEach(id => { const h = $(id); if (h) h.dataset.season = curSeason(); });
  ['#seasonRow', '#mainSeasonRow'].forEach(id => { const row = $(id); if (row) row.innerHTML = seasonChips(S.house.season || 'auto', 'season'); });
}
function heroNames() {
  ['#heroNames', '#mainNames'].forEach(id => { const el = $(id); if (el) el.innerHTML = esc(nm('him')) + ' <b>♥</b> ' + esc(nm('her')); });
}
const danceToast = n => toast('💃 ' + n + '!');
$('#hero').addEventListener('click', e => { const b = e.target.closest('[data-anim]'); if (b && homeWorld) { homeWorld.onDance = danceToast; homeWorld.play(b.dataset.anim); } });
$('#mainHero').addEventListener('click', e => { const b = e.target.closest('[data-anim]'); if (b && mainWorld) { mainWorld.onDance = danceToast; mainWorld.play(b.dataset.anim); } });

// ---------- 홈 (구름 섬) ----------
let mainWorld = null;
function initMain3D() {
  if (mainWorld || !S.setup) return;
  if (!has3D()) { $('#mainHero').innerHTML = '<div class="fallback"><div>' + IC.bearEmpty + '<b>3D를 표시할 수 없는 환경이에요</b></div></div><div class="names" id="mainNames"></div>'; return; }
  try {
    mainWorld = new CloudWorld.World($('#mainCanvas'), { house: false, motion: motionMode(), lowSpec: S.settings.lowSpec, season: S.house.season || 'auto' });
    mainWorld.setOutfit(S.house.outfit);
    mainWorld.setNames(S.profile.him.bearName || nm('him'), S.profile.her.bearName || nm('her'));
    mainWorld.onTap = (who, part) => { if (part === 'head') toast((S.profile[who].bearName || nm(who)) + ' 곰이 부끄러워해요'); };
    mainWorld.onPetTap = petToast; mainWorld.setPets(S.house.pets || {});
    setTimeout(() => mainWorld && mainWorld.play('greet'), 600);
  } catch (e) { console.error(e); mainWorld = null; }
}
function countCard() {
  const t = today(), p = S.profile, met = CD.dayCount(p.firstMet, t);
  const dating = p.datingStart && CD.parse(p.datingStart) && CD.diffDays(p.datingStart, t) >= 0 ? CD.dayCount(p.datingStart, t) : null;
  const box = (cls, lbl, n, d) => '<div class="' + cls + '"><p class="lbl">' + lbl + '</p><p class="n">' + n.toLocaleString('ko-KR') + '<small>일째</small></p><p class="tiny">' + CD.korDate(d) + '</p></div>';
  return '<div class="card count"><p class="story">우리 이야기</p>' +
    (dating != null
      ? '<div class="count2">' + box('her-c', '사귄 지', dating, p.datingStart) + box('', '처음 만난 지', met, p.firstMet) + '</div>'
      : '<p class="lbl" style="margin-top:6px">처음 만난 지</p><p class="n">' + met.toLocaleString('ko-KR') + '<small>일째</small></p><p class="tiny">' + CD.korDate(p.firstMet) + ' 처음 만난 날부터</p>' +
        '<button class="btn line sm" style="margin-top:10px" data-act="couple">사귄 날 추가하기</button>') +
    (p.intro ? '<p class="tiny" style="margin-top:10px">' + esc(p.intro) + '</p>' : '') + '</div>';
}
function renderMain() {
  initMain3D(); heroNames(); seasonUI();
  const t = today(), anns = CD.anniversaries(annOpt(), t, 400).slice(0, 3), next = upcomingDates()[0];
  let html = countCard();
  html += '<div class="card"><h2>다가오는 날<button class="more" data-act="go" data-t="cal">캘린더</button></h2>' +
    anns.map(a => '<div class="dd"><span class="badge' + (a.dday === 0 ? ' today' : '') + '">' + CD.dLabel(a.dday) + '</span><div class="grow"><b>' + esc(a.title) + '</b><div class="tiny">' + CD.korDate(a.date, true) + '</div></div></div>').join('') + '</div>';
  html += '<div class="card tint" id="wxMain"><h2>오늘 날씨</h2><p class="muted">날씨를 불러오는 중…</p></div>';
  if (next) html += '<button class="card" style="width:100%;text-align:left" data-act="openDate" data-id="' + next.id + '"><p class="tiny">다음 데이트 · ' + CD.dLabel(CD.diffDays(t, next.date)) + '</p><b>' + esc(next.title || '제목 없는 데이트') + '</b><p class="tiny">' + CD.korDate(next.date, true) + '</p></button>';
  $('#mainBody').innerHTML = html; fillWeather('wxMain');
}

// ---------- 홈 ----------
// ---------- 날씨 (Open-Meteo, 키 없음) ----------
const WMO = c => c === 0 ? '맑음' : c <= 2 ? '구름 조금' : c === 3 ? '흐림' : c <= 48 ? '안개' : c <= 57 ? '이슬비' : c <= 67 ? '비' : c <= 77 ? '눈' : c <= 82 ? '소나기' : c <= 86 ? '눈 소나기' : '뇌우';
const SEOUL = { name: '서울', lat: 37.5665, lng: 126.978 };
function wxPlace() { // 다음 데이트의 첫 장소 → 출발지 → 서울
  const d = upcomingDates()[0]; if (d) { const p = (d.places || []).find(x => CD.hasCoord(x)); if (p) return { name: p.name, lat: p.lat, lng: p.lng }; if (CD.hasCoord(d.origin || {})) return { name: d.origin.name || '출발지', lat: d.origin.lat, lng: d.origin.lng }; }
  return SEOUL;
}
const wxMem = {};
async function getWeather(pl) {
  const k = pl.lat.toFixed(2) + ',' + pl.lng.toFixed(2), hit = wxMem[k];
  if (hit && Date.now() - hit.at < 30 * 60e3) return hit.data;
  const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + pl.lat + '&longitude=' + pl.lng + '&current=temperature_2m,apparent_temperature,weather_code,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=16&timezone=Asia%2FSeoul';
  const res = await fetch(u); if (!res.ok) throw new Error('날씨 서버 응답 ' + res.status);
  const data = await res.json(); wxMem[k] = { at: Date.now(), data }; return data;
}
function wxDayLine(data, ds) { const D = data.daily || {}, i = (D.time || []).indexOf(ds); if (i < 0) return null;
  return WMO(D.weather_code[i]) + ' · ' + Math.round(D.temperature_2m_min[i]) + '~' + Math.round(D.temperature_2m_max[i]) + '°C' + (D.precipitation_probability_max[i] != null ? ' · 비 올 확률 ' + D.precipitation_probability_max[i] + '%' : ''); }
function fillWeather(id) {
  const el = document.getElementById(id); if (!el) return; const pl = wxPlace();
  getWeather(pl).then(w => { const c = w.current || {}, t = today();
    el.innerHTML = '<h2>오늘 날씨 <span class="chip gray">' + esc(pl.name) + '</span></h2>' +
      '<p style="font-size:26px;font-weight:800;color:#2B6CB0">' + Math.round(c.temperature_2m) + '°C <small style="font-size:15px;color:var(--ink)">' + WMO(c.weather_code) + '</small></p>' +
      '<p class="muted">체감 ' + Math.round(c.apparent_temperature) + '°C · 오늘 ' + (wxDayLine(w, t) || '') + '</p>' +
      '<p class="muted">내일 ' + (wxDayLine(w, CD.addDays(t, 1)) || '-') + '</p>' +
      '<p class="tiny" style="margin-top:6px">출처: Open-Meteo 예보 (기상청 자료 아님) · ' + new Date().toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' }) + ' 조회</p>';
  }).catch(e => { el.innerHTML = '<h2>오늘 날씨</h2><p class="muted">날씨를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p><p class="tiny">' + esc(e.message || '') + '</p>'; });
}
function fillDateWeather(d) {
  const el = document.getElementById('dwx'); if (!el || !d.date) return;
  const p = (d.places || []).find(x => CD.hasCoord(x)) || (CD.hasCoord(d.origin || {}) ? d.origin : null);
  const dd = CD.diffDays(today(), d.date);
  if (!p) { el.textContent = '장소 좌표를 넣으면 데이트 날 날씨를 보여 줘요.'; return; }
  if (dd < 0 || dd > 15) { el.textContent = dd < 0 ? '' : '데이트 날 날씨는 16일 전부터 볼 수 있어요.'; return; }
  getWeather({ lat: p.lat, lng: p.lng }).then(w => { const line = wxDayLine(w, d.date); el.textContent = line ? '데이트 날 날씨 (' + (p.name || '') + '): ' + line + ' · Open-Meteo' : ''; }).catch(() => { el.textContent = '날씨를 불러오지 못했어요.'; });
}

// ---------- 거리 자동 계산 (OpenStreetMap / OSRM, 키 없음) ----------
async function osrm(profile, a, b) {
  const host = profile === 'car' ? 'routed-car/route/v1/driving' : 'routed-foot/route/v1/foot';
  const res = await fetch('https://routing.openstreetmap.de/' + host + '/' + a.lng + ',' + a.lat + ';' + b.lng + ',' + b.lat + '?overview=false');
  if (!res.ok) throw new Error('경로 서버 응답 ' + res.status);
  const j = await res.json(); if (j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error('경로를 찾지 못했어요');
  return { km: Math.round(j.routes[0].distance / 10) / 100, min: Math.max(1, Math.round(j.routes[0].duration / 60)) };
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function autoRoute(dateId) {
  const d = findDate(dateId); if (!d) return; d.segs = d.segs || {};
  const tl = CD.timeline(d, { parkBufferMin: +S.settings.parkBuffer });
  const jobs = [];
  tl.segs.forEach(s => { jobs.push({ key: s.key, a: s.from, b: s.to, both: true }); if (s.returnWalk) jobs.push({ key: s.returnWalk.key, a: s.returnWalk.from, b: s.returnWalk.to, both: false }); });
  const todo = jobs.filter(j => CD.hasCoord(j.a) && CD.hasCoord(j.b) && !['manual', 'demo'].includes((d.segs[j.key] || {}).src));
  const noCoord = jobs.filter(j => !CD.hasCoord(j.a) || !CD.hasCoord(j.b)).length;
  if (!todo.length) return toast(noCoord ? '좌표가 없는 장소가 있어 계산할 구간이 없어요.' : '계산할 구간이 없어요. (직접 입력한 구간은 그대로 둬요)');
  toast('거리 계산 중… (' + todo.length + '구간)');
  let ok = 0, fail = 0; const nowIso = new Date().toISOString(), at = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 조회';
  for (const j of todo) {
    try {
      const w = await osrm('foot', j.a, j.b); await wait(250);
      const c = j.both ? await osrm('car', j.a, j.b) : null; await wait(250);
      const prev = d.segs[j.key] || {};
      d.segs[j.key] = Object.assign({}, prev, { walkKm: w.km, walkMin: w.min, src: 'osm', fetchedAt: nowIso, at }, c ? { carKm: c.km, carMin: Math.max(c.min, Math.round(c.km * 3)) } : {}); // 자동차: 교통 없는 시간과 도심 평균 시속 20km 중 긴 쪽
      ok++;
    } catch (e) { fail++; }
  }
  save('거리 자동 계산 ' + ok + '구간'); render();
  toast('거리 계산 완료 ' + ok + '구간' + (fail ? ' · 실패 ' + fail : '') + (noCoord ? ' · 좌표 없는 구간 ' + noCoord : ''));
}

function renderHome() {
  initHome3D(); heroNames(); seasonUI();
  const t = today(), p = S.profile, n = CD.dayCount(p.firstMet, t);
  const anns = CD.anniversaries(annOpt(), t, 400).slice(0, 4);
  const next = upcomingDates()[0];
  const recvHeart = S.hearts.filter(h => h.from !== S.me).slice(-1)[0];
  const newLetters = S.letters.filter(l => l.to === S.me && !l.readAt && letterOpen(l)).length;
  const weekEnd = CD.addDays(t, 6);
  const week = [].concat(
    S.dates.filter(d => d.date >= t && d.date <= weekEnd).map(d => ({ date: d.date, title: d.title, kind: '데이트', id: d.id })),
    S.events.filter(e => e.date >= t && e.date <= weekEnd).map(e => ({ date: e.date, title: e.title, kind: e.type || '일정' })),
    anns.filter(a => a.date <= weekEnd).map(a => ({ date: a.date, title: a.title, kind: '기념일' })),
    careList().filter(c => c.next <= weekEnd).map(c => ({ date: c.next < t ? t : c.next, title: careTitle(c) + (c.next < t ? ' (지남)' : ''), kind: '반려동물' }))
  ).sort((a, b) => a.date.localeCompare(b.date));
  const rew = rewards(), newest = rew.filter(r => r.got).slice(-1)[0];
  let html = countCard(); void n;
  html += '<button class="card tint" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left" data-act="todo"><span style="font-size:30px">🎲</span><span class="grow"><b style="font-size:16px">오늘 뭐 하지?</b><span class="tiny" style="display:block">지금 시간·날씨·위치에 맞춰 곰이 골라 줘요</span></span><span class="chip pink">뽑기</span></button>';
  html += '<div class="card"><h2>다가오는 날<button class="more" data-act="go" data-t="cal">캘린더</button></h2>' +
    anns.map(a => '<div class="dd"><span class="badge' + (a.dday === 0 ? ' today' : '') + '">' + CD.dLabel(a.dday) + '</span><div class="grow"><b>' + esc(a.title) + '</b><div class="tiny">' + CD.korDate(a.date, true) + '</div></div></div>').join('') + '</div>';
  // 다음 데이트
  if (next) {
    const tl = CD.timeline(next, { parkBufferMin: +S.settings.parkBuffer });
    const dd = CD.diffDays(t, next.date), res = (next.places || []).filter(x => x.reservation && x.reservation.status !== 'none');
    const exp = (next.places || []).reduce((s, x) => s + (+x.costExpected || 0), 0);
    html += '<div class="card"><h2>다음 데이트 <span class="chip pink">' + CD.dLabel(dd) + '</span><button class="more" data-act="openDate" data-id="' + next.id + '">열기</button></h2>' +
      '<p style="font-weight:800;font-size:17px">' + esc(next.title || '제목 없는 데이트') + '</p><p class="muted">' + CD.korDate(next.date, true) + (next.region ? ' · ' + esc(next.region) : '') + ' · 장소 ' + (next.places || []).length + '곳</p>' +
      '<div class="sum" style="margin-top:10px"><div><b>' + (tl.totals.segCount ? CD.fmtKm(tl.totals.carKm + tl.totals.walkKm) : '-') + '</b><span>확인된 이동거리</span></div><div><b>' + (tl.totals.segCount ? CD.fmtDur(tl.totals.travelMin) : '-') + '</b><span>확인된 이동시간</span></div><div><b>' + (exp ? CD.won(exp) : '-') + '</b><span>예상 비용</span></div></div>' +
      (tl.totals.unknownSegs ? '<p class="tiny" style="margin-top:8px">경로 미확정 구간 ' + tl.totals.unknownSegs + '개 — 지도 API 연결 또는 직접 입력이 필요해요.</p>' : '') +
      (res.length ? '<div class="row" style="margin-top:8px">' + res.map(x => resChip(x.reservation.status) + ' <span class="tiny">' + esc(x.name) + '</span>').join(' ') + '</div>' : '') + '</div>';
  }
  // 서로의 소식
  const mood = S.mood[other(S.me)];
  html += '<div class="card"><h2>서로의 소식</h2><div class="grid2">' +
    '<button class="card tint" style="margin:0;text-align:left" data-act="go" data-t="us"><p class="tiny">' + esc(nm(other(S.me))) + '의 기분</p><b>' + (mood && !mood.hidden ? esc(mood.v) : '아직 공유 안 함') + '</b></button>' +
    '<button class="card tint" style="margin:0;text-align:left" data-act="go" data-t="us"><p class="tiny">받은 하트 · 편지</p><b>' + (recvHeart ? esc(recvHeart.kind) : '하트 없음') + (newLetters ? ' · 새 편지 ' + newLetters : '') + '</b></button></div></div>';
  // 날씨
  html += petCard() + careCard();
  html += '<div class="card tint" id="wxHome"><h2>오늘 날씨</h2><p class="muted">날씨를 불러오는 중…</p></div>';
  // 이번 주
  html += '<div class="card"><h2>이번 주 일정</h2>' + (week.length ? week.map(w => '<div class="dd"><span class="badge">' + CD.shortDate(w.date).replace(/ .*/, '') + '</span><div class="grow"><b>' + esc(w.title) + '</b><div class="tiny">' + esc(w.kind) + ' · ' + CD.shortDate(w.date) + '</div></div></div>').join('')
    : '<div class="empty">' + IC.bearEmpty + '이번 주는 아직 비어 있어요.<br>데이트를 하나 만들어 볼까요?</div>') + '</div>';
  // 빠른 실행
  const Q = [['newDate', '데이트 만들기', IC.plus], ['ai', '근처 추천', IC.spark], ['addPlace', '맛집·카페·숙소', IC.food], ['parking', '주차장 찾기', IC.park], ['map', '지도', IC.map], ['trip', '여행지 추천', IC.map], ['memory', '추억 남기기', IC.cam], ['heart', '하트 보내기', IC.heart]];
  html += '<div class="card"><h2>빠른 실행</h2><div class="quick">' + Q.map(q => '<button data-act="quick" data-q="' + q[0] + '"><i>' + q[2] + '</i>' + q[1] + '</button>').join('') + '</div></div>';
  // 최근 추억 / 아이템
  const done = sortDates().filter(d => d.status === 'done').slice(-1)[0];
  html += '<div class="grid2"><div class="card" style="margin:0"><h2 style="font-size:15px">최근 추억</h2>' + (done ? '<b>' + esc(done.title) + '</b><p class="tiny">' + CD.korDate(done.date) + '</p>' : '<p class="tiny">완료한 데이트가 추억이 돼요.</p>') + '</div>' +
    '<div class="card" style="margin:0"><h2 style="font-size:15px">하우스 아이템</h2>' + (newest ? '<b>' + esc(newest.name) + '</b><p class="tiny">' + esc(newest.why) + '</p>' : '<p class="tiny">실제 추억을 기록하면 해금돼요.</p>') + '</div></div>';
  $('#homeBody').innerHTML = html; fillWeather('wxHome');
}
const RES = { none: ['예약 없음', 'gray'], needed: ['예약 필요', 'yel'], requested: ['예약 요청함', 'lav'], confirmed_self: ['직접 확인한 예약', 'mint'], failed: ['예약 실패', 'red'] };
const resChip = s => { const r = RES[s] || RES.none; return '<span class="chip ' + r[1] + '">' + r[0] + '</span>'; };

// ---------- 데이트 ----------
const CATS = ['음식점', '카페', '디저트', '술집', '영화관', '호텔', '모텔', '펜션', '풀빌라', '관광지', '전시', '쇼핑', '놀이공원', '산책', '드라이브', '사진관', '주차장', '편의점', '기타'];
const LODGING = ['호텔', '모텔', '펜션', '풀빌라'];
const findDate = id => S.dates.find(d => d.id === id);
function renderDate() {
  const v = $('#v-date');
  if (route.dateId && findDate(route.dateId)) return renderDateDetail(v, findDate(route.dateId));
  route.dateId = null;
  const up = upcomingDates(), past = sortDates().filter(d => !up.includes(d)).reverse();
  const item = d => { const p = CD.parse(d.date) || { m: '?', d: '?' };
    return '<button class="ditem" data-act="openDate" data-id="' + d.id + '"><div class="cal"><small>' + p.m + '월</small><b>' + p.d + '</b></div><div class="grow"><h3>' + esc(d.title || '제목 없는 데이트') + '</h3><p class="tiny">' +
      (d.date ? CD.korDate(d.date, true) + ' · ' + CD.dLabel(CD.diffDays(today(), d.date)) : '날짜 미정') + ' · ' + (d.places || []).length + '곳' + (d.days > 1 ? ' · ' + (d.days - 1) + '박 ' + d.days + '일' : '') + '</p>' +
      '<div class="row" style="margin-top:4px">' + (d.status === 'done' ? '<span class="chip mint">완료</span>' : '') + (d.demo ? '<span class="chip yel">데모 예시</span>' : '') + '</div></div></button>'; };
  v.innerHTML = '<div class="row" style="margin:6px 0 14px"><h2 class="grow ptitle">데이트</h2><button class="btn sm" data-act="newDate">' + IC.plus.replace('<svg', '<svg width="18" height="18"') + ' 새 데이트</button></div>' +
    (up.length ? '<div class="dlist">' + up.map(item).join('') + '</div>' :
      '<div class="card"><div class="empty">' + IC.bearEmpty + '<b>아직 계획한 데이트가 없어요</b><br>장소를 순서대로 담으면 시간표와 이동 구간을 계산해 줘요.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn sm" data-act="newDate">첫 데이트 만들기</button><button class="btn sm ghost" data-act="demoDate">데모 예시 보기</button></div></div></div>') +
    renderWish() +
    (past.length ? '<h3 style="margin:18px 0 10px;font-size:16px">지난 데이트</h3><div class="dlist">' + past.map(item).join('') + '</div>' : '') +
    '<div class="card tint" style="margin-top:14px"><h2>여행지 추천</h2><p class="muted">여행 가는 곳을 적으면 근처 볼거리·맛집·카페·숙소를 찾아 줘요. 마음에 들면 데이트에 넣거나 "가고 싶은 곳"에 담아요.</p><button class="btn sm ghost" style="margin-top:10px" data-act="trip">여행지 추천받기</button></div>' +
    '<div class="card tint" style="margin-top:14px"><h2>근처 추천</h2><p class="muted">지금 날씨를 보고, 내 위치나 데이트 장소 근처의 실제 카페·맛집·놀거리를 골라 줘요. 마음에 들면 바로 데이트에 추가할 수 있어요.</p><button class="btn sm ghost" style="margin-top:10px" data-act="ai">추천받기</button></div>';
}
function renderWish() {
  const W = S.wish;
  return '<div class="card" style="margin-top:14px"><h2>함께 가고 싶은 곳<button class="more" data-act="wishAdd">추가</button></h2>' +
    (W.length ? W.map(w => { const both = w.likes && w.likes.him && w.likes.her;
      return '<div class="list-row"><div class="grow"><b>' + esc(w.name) + '</b> <span class="chip gray">' + esc(w.type) + '</span>' + (both ? ' <span class="chip pink">둘 다 좋아요</span>' : '') +
        '<div class="tiny">' + esc(whoLabel(w.by)) + '이(가) 추가' + (w.reason ? ' · ' + esc(w.reason) : '') + '</div></div>' +
        '<button class="btn sm ' + (w.likes && w.likes[S.me] ? 'pink' : 'line') + '" data-act="wishLike" data-id="' + w.id + '" aria-label="좋아요">♥</button>' +
        '<button class="btn sm line" data-act="wishDel" data-id="' + w.id + '" aria-label="삭제">삭제</button></div>'; }).join('') +
      '<button class="btn wide ghost" style="margin-top:10px" data-act="wishDraw">곰이 랜덤으로 뽑아 주기</button>'
      : '<p class="tiny">맛집·카페·숙소·여행지·영화 등 후보를 모아 두면 랜덤 뽑기와 일정 추가에 쓸 수 있어요.</p>') + '</div>';
}

function dateEditor(d) {
  const isNew = !d; d = d || { title: '', date: CD.addDays(today(), 7), days: 1, region: '', startTime: '12:00', endTime: '', transport: 'car', origin: {}, origin2: {}, meet: '', final: {}, budget: '', memo: '', privMemo: {} };
  const o = d.origin || {}, f = d.final || {};
  openSheet('<h2>' + (isNew ? '새 데이트' : '데이트 정보 수정') + '<button class="btn sm line" data-act="close">닫기</button></h2>' +
    inp('de-title', '제목', d.title, { req: true, ph: '예: 겨울 바다 드라이브' }) +
    '<div class="grid2">' + inp('de-date', '날짜', d.date, { type: 'date', req: true }) + sel('de-days', '기간', d.days || 1, [[1, '당일치기'], [2, '1박 2일'], [3, '2박 3일'], [4, '3박 4일']]) + '</div>' +
    '<div class="grid2">' + inp('de-start', '시작 시간', d.startTime, { type: 'time' }) + inp('de-end', '종료 시간', d.endTime, { type: 'time', hint: '선택' }) + '</div>' +
    '<div class="grid2">' + inp('de-region', '지역', d.region, { ph: '예: 강릉' }) + sel('de-trans', '기본 이동수단', d.transport, [['car', '자동차'], ['walk', '도보'], ['transit', '대중교통']]) + '</div>' +
    '<fieldset><legend>출발지 · 만남 · 최종 목적지</legend>' +
    inp('de-oname', '출발지 이름', o.name, { ph: '예: ' + nm('him') + ' 집' }) + coordInput('de-o', o) +
    inp('de-o2', nm('her') + ' 출발지', (d.origin2 || {}).name, { hint: '선택 · 각자 출발할 때' }) +
    inp('de-meet', '만남 장소', d.meet, { hint: '선택' }) +
    inp('de-fname', '최종 목적지(귀가)', f.name, { ph: '예: ' + nm('her') + ' 집' }) + coordInput('de-f', f) + '</fieldset>' +
    '<div class="grid2">' + inp('de-budget', '예산(원)', d.budget, { mode: 'numeric', type: 'number' }) + '<div></div></div>' +
    inp('de-memo', '공유 메모', d.memo, { area: 1 }) +
    inp('de-pmemo', '내 개인 메모', (d.privMemo || {})[S.me], { area: 1, hint: '운영 앱에서는 나만 볼 수 있어요' }) +
    '<button class="btn wide" data-act="saveDate" data-id="' + (isNew ? '' : d.id) + '">저장</button>' +
    (isNew ? '' : '<button class="btn wide line" style="margin-top:8px" data-act="delDate" data-id="' + d.id + '">이 데이트 삭제</button>'));
}
function coordInput(pfx, o) {
  return '<div class="grid2">' + inp(pfx + 'lat', '위도', o.lat ?? '', { mode: 'decimal', ph: '37.5665' }) + inp(pfx + 'lng', '경도', o.lng ?? '', { mode: 'decimal', ph: '126.9780' }) + '</div>' +
    '<p class="tiny" style="margin:-4px 0 8px">좌표가 있어야 직선거리·외부 길찾기를 쓸 수 있어요. 운영 앱에서는 장소 검색으로 자동 입력돼요.</p>';
}
function readCoord(pfx) {
  const lat = num(val(pfx + 'lat')), lng = num(val(pfx + 'lng'));
  return (lat != null && lng != null && lat > 32 && lat < 44 && lng > 123 && lng < 133) ? { lat, lng } : { lat: null, lng: null };
}
function saveDate(id) {
  const title = val('de-title'), date = val('de-date');
  if (!title || !CD.parse(date)) return toast('제목과 날짜를 입력해 주세요.');
  let d = id ? findDate(id) : null;
  if (!d) { d = { id: uid(), places: [], segs: {}, expenses: [], checklist: [], status: 'planned', createdBy: S.me, privMemo: {} }; S.dates.push(d); }
  Object.assign(d, { title, date, days: +val('de-days') || 1, startTime: val('de-start') || '12:00', endTime: val('de-end'), region: val('de-region'), transport: val('de-trans'),
    origin: Object.assign({ name: val('de-oname') || '출발지' }, readCoord('de-o')), origin2: { name: val('de-o2') }, meet: val('de-meet'),
    final: Object.assign({ name: val('de-fname') || '' }, readCoord('de-f')), budget: num(val('de-budget')), memo: val('de-memo'), updatedBy: S.me, updatedAt: Date.now() });
  d.privMemo = d.privMemo || {}; d.privMemo[S.me] = val('de-pmemo');
  save((id ? '데이트 수정: ' : '데이트 생성: ') + title); closeSheet(); route.dateId = d.id; go('date');
}

function placeEditor(dateId, pid) {
  const d = findDate(dateId), p = pid ? d.places.find(x => x.id === pid) : { category: '음식점', stayMin: 60, day: 1, reservation: { status: 'none' }, parking: {}, lodging: {} };
  const r = p.reservation || {}, pk = p.parking || {}, lg = p.lodging || {};
  const vh = CD.heightCheck(S.vehicle.heightMm, pk.heightLimitMm);
  openSheet('<h2>' + (pid ? '장소 수정' : '장소 추가') + '<button class="btn sm line" data-act="close">닫기</button></h2>' +
    '<div class="warn info">장소 검색 API가 연결되지 않은 데모예요. 네이버 지도·인스타그램·블로그 링크를 붙여 넣고 정보를 직접 입력해 주세요. 확인하지 않은 정보는 “확인 필요”로 표시돼요.</div>' +
    inp('pe-link', '링크 붙여넣기', p.link, { ph: 'https://naver.me/... 또는 지도 링크', hint: '좌표가 들어 있으면 자동 추출' }) +
    '<div class="grid2">' + sel('pe-cat', '유형', p.category, CATS.map(c => [c, c])) + (d.days > 1 ? sel('pe-day', '몇째 날', p.day || 1, Array.from({ length: d.days }, (_, i) => [i + 1, (i + 1) + '일차'])) : '<div></div>') + '</div>' +
    inp('pe-name', '장소명', p.name, { req: true }) + inp('pe-addr', '주소', p.address) + coordInput('pe-', p) +
    '<div class="grid2">' + inp('pe-stay', '체류 시간(분)', p.stayMin, { type: 'number', mode: 'numeric' }) + inp('pe-fixed', '고정 예약 시각', p.fixedTime, { type: 'time', hint: '영화·예약' }) + '</div>' +
    '<fieldset><legend>영업 정보 <small class="tiny">(직접 확인한 정보만)</small></legend><div class="grid2">' + inp('pe-close', '영업 종료', p.closeTime, { type: 'time' }) + inp('pe-last', '라스트오더', p.lastOrder, { type: 'time' }) + '</div>' +
    '<div class="grid2">' + inp('pe-break', '브레이크타임', p.breakTime, { ph: '15:00-17:00' }) + inp('pe-off', '휴무', p.closedDay, { ph: '매주 월요일' }) + '</div>' +
    inp('pe-phone', '전화', p.phone, { type: 'tel' }) + inp('pe-menu', '먹고 싶은 메뉴', p.menu) + '</fieldset>' +
    '<fieldset><legend>예약</legend>' + sel('pe-rs', '예약 상태', r.status, Object.keys(RES).map(k => [k, RES[k][0]])) +
    '<div class="grid2">' + inp('pe-rtime', '예약 시각', r.time, { type: 'time' }) + whoSel('pe-rby', '예약자', r.by || S.me) + '</div>' +
    '<div class="grid2">' + inp('pe-rno', '예약번호', r.number) + inp('pe-rplat', '플랫폼', r.platform, { ph: '네이버 예약, 캐치테이블…' }) + '</div>' +
    '<p class="tiny">실제 예약 API로 확인하지 않으므로 “예약 완료” 대신 “직접 확인한 예약”으로 표시해요. 자동 예약·결제는 하지 않아요.</p></fieldset>' +
    '<fieldset><legend>주차</legend><div class="grid2">' + sel('pe-ptype', '주차', pk.type, [['unknown', '확인 필요'], ['free', '무료'], ['paid', '유료'], ['partial', '일부 무료 지원'], ['none', '주차 불가']]) + inp('pe-pfree', '무료 지원(분)', pk.freeMin, { type: 'number', mode: 'numeric' }) + '</div>' +
    '<div class="grid2">' + inp('pe-pfee', '요금 메모', pk.fee, { ph: '10분 1,000원' }) + inp('pe-phgt', '높이 제한(mm)', pk.heightLimitMm, { type: 'number', mode: 'numeric' }) + '</div>' +
    '<div class="grid2">' + sel('pe-pvalet', '발렛', pk.valet, [['', '확인 필요'], ['yes', '있음'], ['no', '없음']]) + sel('pe-pmech', '기계식', pk.mech, [['', '확인 필요'], ['yes', '기계식'], ['no', '자주식']]) + '</div>' +
    '<p class="tiny">우리 차 높이 비교: <b class="' + (vh.ok === false ? 'need' : '') + '">' + esc(vh.msg) + '</b>' + (S.vehicle.heightMm ? '' : ' (우리 탭 › 차량에서 높이를 입력하세요)') + (pk.mech === 'yes' ? ' · 기계식은 SUV 제한이 흔해요' : '') + '</p>' +
    inp('pe-pmemo', '입구·주차 메모', pk.memo) + '</fieldset>' +
    (LODGING.includes(p.category) || !pid ? '<fieldset id="pe-lodging"' + (LODGING.includes(p.category) ? '' : ' hidden') + '><legend>숙소</legend><div class="grid2">' + inp('pe-cin', '체크인', lg.checkIn, { type: 'time' }) + inp('pe-cout', '체크아웃', lg.checkOut, { type: 'time' }) + '</div>' +
      inp('pe-room', '객실', lg.room) + '<div class="grid2">' + inp('pe-cancel', '무료 취소 마감', lg.cancelUntil, { type: 'date' }) + sel('pe-paid', '결제', lg.paid, [['', '확인 필요'], ['yes', '결제함'], ['no', '현장 결제']]) + '</div>' +
      inp('pe-fac', '시설 (조식·욕조·수영장·스파)', lg.facilities) + '</fieldset>' : '') +
    '<div class="grid2">' + inp('pe-cost', '예상 비용(원)', p.costExpected, { type: 'number', mode: 'numeric' }) + '<div></div></div>' +
    inp('pe-memo', '메모', p.memo, { area: 1 }) +
    '<button class="btn wide" data-act="savePlace" data-d="' + dateId + '" data-id="' + (pid || '') + '">저장</button>' +
    (pid ? '<button class="btn wide line" style="margin-top:8px" data-act="delPlace" data-d="' + dateId + '" data-id="' + pid + '">이 장소 삭제</button>' : ''));
  const link = $('#pe-link'), cat = $('#pe-cat');
  link.addEventListener('input', () => { const c = CD.parseCoords(link.value); if (c) { $('#pe-lat').value = c.lat; $('#pe-lng').value = c.lng; toast('링크에서 좌표를 찾았어요'); } });
  cat.addEventListener('change', () => { const l = $('#pe-lodging'); if (l) l.hidden = !LODGING.includes(cat.value); });
}
function savePlace(dateId, pid) {
  const d = findDate(dateId), name = val('pe-name');
  if (!name) return toast('장소명을 입력해 주세요.');
  let p = pid ? d.places.find(x => x.id === pid) : null;
  if (!p) { p = { id: uid(), addedBy: S.me }; d.places.push(p); }
  Object.assign(p, readCoord('pe-'), { name, link: val('pe-link'), source: CD.linkSource(val('pe-link')) || 'manual', category: val('pe-cat'), day: +val('pe-day') || 1, address: val('pe-addr'),
    stayMin: num(val('pe-stay')) || 60, fixedTime: val('pe-fixed'), closeTime: val('pe-close'), lastOrder: val('pe-last'), breakTime: val('pe-break'), closedDay: val('pe-off'), phone: val('pe-phone'), menu: val('pe-menu'),
    reservation: { status: val('pe-rs'), time: val('pe-rtime'), by: val('pe-rby'), number: val('pe-rno'), platform: val('pe-rplat') },
    parking: { type: val('pe-ptype'), freeMin: num(val('pe-pfree')), fee: val('pe-pfee'), heightLimitMm: num(val('pe-phgt')), valet: val('pe-pvalet'), mech: val('pe-pmech'), memo: val('pe-pmemo') },
    costExpected: num(val('pe-cost')), memo: val('pe-memo'), verifiedAt: today(), updatedBy: S.me });
  if (document.getElementById('pe-cin')) p.lodging = { checkIn: val('pe-cin'), checkOut: val('pe-cout'), room: val('pe-room'), cancelUntil: val('pe-cancel'), paid: val('pe-paid'), facilities: val('pe-fac') };
  if (p.reservation.status === 'confirmed_self' && p.reservation.time && !p.fixedTime) p.fixedTime = p.reservation.time;
  d.updatedBy = S.me; d.updatedAt = Date.now();
  save('장소 ' + (pid ? '수정' : '추가') + ': ' + name); closeSheet(); render();
}

// 동선 노드 렌더
function renderDateDetail(v, d) {
  const sub = route.sub;
  const tl = CD.timeline(d, { parkBufferMin: +S.settings.parkBuffer });
  const subs = [['route', '동선'], ['map', '위치도'], ['live', '진행 모드'], ['park', '주차'], ['cost', '비용'], ['check', '준비물']];
  let html = '<div class="row" style="margin:6px 0 10px"><button class="btn sm line" data-act="back">‹ 목록</button><div class="grow"></div>' +
    (d.status === 'done' ? '<span class="chip mint">완료한 데이트</span>' : '<button class="btn sm ghost" data-act="doneDate" data-id="' + d.id + '">완료 → 추억으로</button>') +
    '<button class="btn sm line" data-act="editDate" data-id="' + d.id + '">수정</button></div>' +
    '<div class="card"><h2 style="font-size:20px;margin-bottom:4px">' + esc(d.title) + (d.demo ? ' <span class="chip yel">데모 전용 숫자</span>' : '') + '</h2>' +
    '<p class="muted">' + CD.korDate(d.date, true) + (d.days > 1 ? ' ~ ' + CD.shortDate(CD.addDays(d.date, d.days - 1)) : '') + ' · ' + CD.dLabel(CD.diffDays(today(), d.date)) + (d.region ? ' · ' + esc(d.region) : '') + '</p>' +
    (d.memo ? '<p class="tiny" style="margin-top:6px">' + esc(d.memo) + '</p>' : '') +
    (d.privMemo && d.privMemo[S.me] ? '<p class="tiny" style="margin-top:4px">내 메모: ' + esc(d.privMemo[S.me]) + '</p>' : '') +
    '<p class="tiny" style="margin-top:6px">마지막 수정: ' + esc(whoLabel(d.updatedBy || d.createdBy)) + (d.updatedAt ? ' · ' + new Date(d.updatedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '') + '</p></div>' +
    '<div class="subtabs" role="tablist">' + subs.map(s => '<button role="tab" class="' + (sub === s[0] ? 'on' : '') + '" data-act="sub" data-s="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>';
  if (sub === 'route') html += routeView(d, tl);
  else if (sub === 'map') html += mapView(d, tl);
  else if (sub === 'live') html += liveView(d, tl);
  else if (sub === 'park') html += parkView(d, tl);
  else if (sub === 'cost') html += costView(d, tl);
  else html += checkView(d);
  v.innerHTML = html;
  if (sub === 'route') { bindDrag(d); fillDateWeather(d); }
}
function routeView(d, tl) {
  const t = tl.totals;
  let h = '<div class="card"><div class="sum"><div><b>' + CD.fmtMin(tl.startMin) + '</b><span>출발</span></div><div><b>' + (t.unknownSegs ? '미확정' : CD.fmtMin(tl.endMin)) + '</b><span>' + (tl.steps.some(s => s.isFinal) ? '귀가 도착' : '일정 종료') + '</span></div><div><b>' + CD.fmtDur(t.travelMin) + '</b><span>확인된 이동</span></div></div>' +
    '<div class="sum" style="margin-top:8px"><div><b>' + CD.fmtKm(t.carKm) + '</b><span>자동차</span></div><div><b>' + CD.fmtKm(t.walkKm) + '</b><span>도보</span></div><div><b>' + (t.segCount - t.unknownSegs) + '/' + t.segCount + '</b><span>확인된 구간</span></div></div>' +
    (t.unknownSegs ? '<p class="tiny" style="margin-top:8px">미확정 구간은 시간 계산에서 0분으로 두고 표시해요. 아래 버튼으로 자동 계산하거나 직접 입력하세요.</p>' : '') +
    '<button class="btn wide line" style="margin-top:10px" data-act="autoRoute" data-d="' + d.id + '">거리·시간 자동 계산 (OpenStreetMap)</button>' +
    '<p class="tiny" style="margin-top:6px">거리·도보 시간은 OpenStreetMap 무료 길찾기 기준이에요. 실시간 교통 정보가 없어서 자동차 시간은 도심 평균 시속 20km로 어림한 값이에요. 정확한 시간은 아래 네이버·카카오 지도 링크로 확인하고 직접 입력해 주세요. 직접 입력한 구간은 바꾸지 않아요.</p>' +
    '<p class="tiny" id="dwx" style="margin-top:6px"></p></div>';
  tl.warnings.forEach(w => { h += '<div class="warn ' + (w.type === 'car' ? 'car' : w.type === 'checkin' ? 'info' : '') + '">' + esc(w.msg) + '</div>'; });
  h += '<div id="nodes">';
  const o = d.origin || {};
  h += '<div class="node"><span class="pin o">출</span><div class="body"><h3>' + esc(o.name || '출발지') + '</h3><p class="time">' + CD.fmtMin(tl.startMin) + ' 출발' + (d.delayMin ? ' (지연 +' + d.delayMin + '분 반영)' : '') + '</p>' + (CD.hasCoord(o) ? '' : '<p class="tiny need">좌표 없음 — 수정에서 입력</p>') + '</div></div>';
  const places = d.places || [];
  let si = 0, visibleIdx = 0;
  places.forEach((p, i) => {
    if (p.skipped) { h += '<div class="node skipped" data-pid="' + p.id + '"><span class="pin">-</span><div class="body"><h3>' + esc(p.name) + ' <span class="chip gray">건너뜀</span></h3><button class="btn sm line" data-act="unskip" data-id="' + p.id + '">다시 넣기</button></div></div>'; return; }
    const seg = tl.segs[si], step = tl.steps[si]; si++; visibleIdx++;
    if (seg) h += segCard(d, seg);
    h += '<div class="node" data-pid="' + p.id + '"><span class="pin">' + visibleIdx + '</span><div class="body"><h3>' + esc(p.name) + ' <span class="chip gray">' + esc(p.category) + '</span>' + (d.days > 1 ? '<span class="chip">' + (p.day || 1) + '일차</span>' : '') + '</h3>' +
      (step ? '<p class="time">' + CD.fmtMin(step.start) + ' ~ ' + CD.fmtMin(step.end) + ' · ' + CD.fmtDur(step.stay) + (step.late ? ' <span class="chip red">' + CD.fmtDur(step.late) + ' 지각</span>' : '') + '</p>' : '') +
      '<div class="row" style="gap:6px;margin-top:4px">' + (p.fixedTime ? '<span class="chip lav">고정 ' + esc(p.fixedTime) + '</span>' : '') + resChip((p.reservation || {}).status) + parkChip(p) + (p.costExpected ? '<span class="chip gray">' + CD.won(p.costExpected) + '</span>' : '') + '</div>' +
      (step && step.leaveBy != null ? '<p class="tiny" style="margin-top:4px">예약 맞추려면 직전 장소에서 ' + CD.fmtMin(step.leaveBy) + '까지 출발</p>' : '') +
      (!CD.hasCoord(p) ? '<p class="tiny need">좌표 확인 필요</p>' : '') +
      '<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ghost" data-act="editPlace" data-d="' + d.id + '" data-id="' + p.id + '">상세·수정</button></div></div>' +
      '<div class="ctrl"><button class="handle" aria-label="끌어서 순서 바꾸기">' + IC.grip + '</button><button data-act="mv" data-id="' + p.id + '" data-dir="-1" aria-label="위로">' + IC.up + '</button><button data-act="mv" data-id="' + p.id + '" data-dir="1" aria-label="아래로">' + IC.down + '</button></div></div>';
  });
  h += '</div>';
  const fseg = tl.segs[si];
  if (fseg && fseg.to.id === 'final') {
    const fs = tl.steps[si];
    h += segCard(d, fseg) + '<div class="node"><span class="pin f">귀</span><div class="body"><h3>' + esc(fseg.to.name) + '</h3><p class="time">' + (fseg.known ? CD.fmtMin(fs.arrive) + ' 도착 예상' : '도착 시간 미확정') + '</p></div></div>';
  }
  h += '<button class="btn wide" style="margin-top:14px" data-act="addPlace" data-d="' + d.id + '">' + IC.plus.replace('<svg', '<svg width="20" height="20"') + ' 장소 추가</button>' +
    '<div class="grid2" style="margin-top:8px"><button class="btn line" data-act="suggest" data-d="' + d.id + '">추천 동선 비교</button><button class="btn line" data-act="go" data-t="cal">캘린더 보기</button></div>';
  return h;
}
const parkChip = p => { const t = (p.parking || {}).type; return t === 'free' ? '<span class="chip mint">무료 주차</span>' : t === 'paid' ? '<span class="chip yel">유료 주차</span>' : t === 'partial' ? '<span class="chip mint">주차 지원</span>' : t === 'none' ? '<span class="chip red">주차 불가</span>' : '<span class="chip gray">주차 확인 필요</span>'; };
function segCard(d, s) {
  const sd = s.data || {}, cls = s.mode === 'walk' ? 'walk' : s.mode === 'transit' ? 'transit' : '';
  let h = '<div class="segc ' + cls + '">';
  if (s.returnWalk) { const r = s.returnWalk;
    h += '<div class="warn car" style="margin-bottom:6px">먼저 「' + esc(r.to.name) + '」 근처 차량까지 도보 ' + (r.min != null ? CD.fmtKm(r.km) + ' / ' + CD.fmtDur(r.min) : '시간 미확정' + (r.straight != null ? ' (직선 ' + CD.fmtKm(r.straight) + ')' : '')) +
      ' <button class="chip" data-act="segEdit" data-d="' + d.id + '" data-k="' + r.key + '" data-ret="1">입력</button></div>'; }
  h += '<div class="modes">' + Object.keys(CD.MODES).map(m => '<button class="' + (s.mode === m ? 'on' : '') + '" data-act="segMode" data-d="' + d.id + '" data-k="' + s.key + '" data-m="' + m + '">' + CD.MODES[m] + '</button>').join('') + '</div>';
  const car = sd.carMin != null ? CD.fmtKm(sd.carKm) + ' / ' + CD.fmtDur(sd.carMin) : '경로 미연결';
  const walk = sd.walkMin != null ? CD.fmtKm(sd.walkKm) + ' / ' + CD.fmtDur(sd.walkMin) : '경로 미연결';
  h += '<div class="vals"><div class="' + (s.mode === 'car' ? 'sel' : '') + '">자동차 <b>' + car + '</b></div><div class="' + (s.mode === 'walk' ? 'sel' : '') + '">도보 <b>' + walk + '</b></div>' +
    (s.mode === 'transit' ? '<div class="sel" style="grid-column:1/-1">대중교통 <b>' + (sd.transitMin != null ? CD.fmtDur(sd.transitMin) : '미연결') + '</b>' + (sd.transitNote ? ' · ' + esc(sd.transitNote) : '') + '</div>' : '') + '</div>';
  h += '<p class="tiny" style="margin-top:6px">' + (s.straight != null ? '직선거리 ' + CD.fmtKm(s.straight) + ' (실제 경로 아님)' : '좌표가 없어 직선거리도 계산 불가') +
    (sd.src ? ' · ' + (sd.src === 'demo' ? '데모 전용 숫자' : sd.src === 'osm' ? 'OpenStreetMap 거리 · 자동차 시간은 도심 평균 시속 20km로 추정' : '직접 입력') + (sd.at ? ' ' + esc(sd.at) : '') : '') + ' · <button class="chip" data-act="segEdit" data-d="' + d.id + '" data-k="' + s.key + '">' + (sd.src ? '수정' : '직접 입력') + '</button></p>';
  const links = CD.navLinks(s.from, s.to, s.mode);
  if (links.length) h += '<div class="links">' + links.map(l => '<a href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>').join('') + '</div>';
  return h + '</div>';
}
function segEditor(dateId, key, isReturn) {
  const d = findDate(dateId), sd = (d.segs || {})[key] || {};
  openSheet('<h2>구간 경로 입력<button class="btn sm line" data-act="close">닫기</button></h2>' +
    '<div class="warn info">지도 API가 연결되지 않아 자동 계산이 안 돼요. 네이버지도·카카오맵 길찾기에서 확인한 거리와 시간을 넣어 주세요. 조회 시점이 함께 기록돼요.</div>' +
    (isReturn ? '' : '<fieldset><legend>자동차</legend><div class="grid2">' + inp('se-ck', '거리(km)', sd.carKm ?? '', { type: 'number', mode: 'decimal', step: '0.1' }) + inp('se-cm', '시간(분)', sd.carMin ?? '', { type: 'number', mode: 'numeric' }) + '</div></fieldset>') +
    '<fieldset><legend>도보</legend><div class="grid2">' + inp('se-wk', '거리(km)', sd.walkKm ?? '', { type: 'number', mode: 'decimal', step: '0.1' }) + inp('se-wm', '시간(분)', sd.walkMin ?? '', { type: 'number', mode: 'numeric' }) + '</div></fieldset>' +
    (isReturn ? '' : '<fieldset><legend>대중교통</legend><div class="grid2">' + inp('se-tm', '시간(분)', sd.transitMin ?? '', { type: 'number', mode: 'numeric' }) + inp('se-tn', '환승 정보', sd.transitNote, { ph: '2호선→버스 1회' }) + '</div></fieldset>') +
    '<button class="btn wide" data-act="segSave" data-d="' + dateId + '" data-k="' + key + '">저장하고 다시 계산</button><button class="btn wide line" style="margin-top:8px" data-act="segClear" data-d="' + dateId + '" data-k="' + key + '">입력값 지우기</button>');
}
function bindDrag(d) {
  const box = $('#nodes'); if (!box) return;
  box.querySelectorAll('.handle').forEach(hd => hd.addEventListener('pointerdown', e => {
    const node = hd.closest('.node'); e.preventDefault(); hd.setPointerCapture(e.pointerId);
    const y0 = e.clientY, items = [...box.querySelectorAll('.node[data-pid]')];
    const from = items.indexOf(node); let to = from;
    node.classList.add('dragging');
    const move = ev => { const dy = ev.clientY - y0; node.style.transform = 'translateY(' + dy + 'px)';
      const mid = node.getBoundingClientRect().top + node.offsetHeight / 2; to = 0;
      items.forEach((it, i) => { if (it !== node) { const r = it.getBoundingClientRect(); if (mid > r.top + r.height / 2) to = i < from ? i + 1 : i; } });
      if (to > from) to = Math.min(items.length - 1, to); };
    const upF = () => { hd.removeEventListener('pointermove', move); hd.removeEventListener('pointerup', upF); hd.removeEventListener('pointercancel', upF);
      node.classList.remove('dragging'); node.style.transform = '';
      if (to !== from) { const ids = items.map(i => i.dataset.pid); const [m] = ids.splice(from, 1); ids.splice(to, 0, m); reorder(d, ids); } };
    hd.addEventListener('pointermove', move); hd.addEventListener('pointerup', upF); hd.addEventListener('pointercancel', upF);
  }));
}
function reorder(d, ids) {
  d.places = ids.map(id => d.places.find(p => p.id === id)).concat(d.places.filter(p => !ids.includes(p.id)));
  const tl = CD.timeline(d, {}); d.updatedBy = S.me; d.updatedAt = Date.now();
  save('장소 순서 변경: ' + d.title); render();
  toast('순서를 바꿨어요. 시간표를 다시 계산했어요' + (tl.totals.unknownSegs ? ' · 새 구간 ' + tl.totals.unknownSegs + '개는 경로 확인 필요' : ''));
}
function mapView(d, tl) {
  const pts = [d.origin].concat((d.places || []).filter(p => !p.skipped), CD.hasCoord(d.final) ? [d.final] : []).filter(CD.hasCoord);
  let h = '<div class="card"><h2>개략 위치도</h2><p class="tiny" style="margin-bottom:8px">실제 지도가 아니라 좌표를 비율대로 찍은 그림이에요. 실제 지도와 경로선은 네이버 Maps API 연결 후 표시돼요.</p>';
  if (pts.length < 2) return h + '<div class="empty">좌표가 있는 장소가 2곳 이상 필요해요.</div></div>';
  const W = 340, H = 240, pad = 30;
  const la = pts.map(p => +p.lat), ln = pts.map(p => +p.lng);
  const minLa = Math.min(...la), maxLa = Math.max(...la), minLn = Math.min(...ln), maxLn = Math.max(...ln);
  const k = Math.cos((minLa + maxLa) / 2 * Math.PI / 180);
  const sx = Math.max(1e-6, (maxLn - minLn) * k), sy = Math.max(1e-6, maxLa - minLa), sc = Math.min((W - pad * 2) / sx, (H - pad * 2) / sy);
  const X = p => pad + ((+p.lng - minLn) * k) * sc + (W - pad * 2 - sx * sc) / 2, Y = p => H - pad - (+p.lat - minLa) * sc - (H - pad * 2 - sy * sc) / 2;
  let svg = '<svg class="map" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="장소 개략 위치도">';
  tl.segs.forEach(s => { if (!CD.hasCoord(s.from) || !CD.hasCoord(s.to)) return;
    const st = s.mode === 'walk' ? 'stroke="#64B5F6" stroke-dasharray="5 5"' : s.mode === 'transit' ? 'stroke="#9F8BEA"' : 'stroke="#64B5F6"';
    svg += '<line x1="' + X(s.from) + '" y1="' + Y(s.from) + '" x2="' + X(s.to) + '" y2="' + Y(s.to) + '" ' + st + ' stroke-width="3" stroke-linecap="round" opacity=".8"/>'; });
  let i = 0;
  pts.forEach(p => { const isO = p === d.origin, isF = p === d.final; const label = isO ? '출' : isF ? '귀' : String(++i);
    svg += '<g><circle cx="' + X(p) + '" cy="' + Y(p) + '" r="12" fill="' + (isO ? '#7FB8E6' : isF ? '#FF8FB8' : '#64B5F6') + '" stroke="#fff" stroke-width="3"/><text x="' + X(p) + '" y="' + (Y(p) + 4.5) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">' + label + '</text></g>'; });
  svg += '</svg>';
  return h + svg + '<p class="tiny" style="margin-top:8px">하늘색 실선 자동차 · 점선 도보 · 보라색 대중교통</p></div>';
}
function liveView(d, tl) {
  const steps = tl.steps.filter(s => !s.isFinal), pr = d.progress || { idx: 0 };
  const cur = steps[pr.idx], nextS = steps[pr.idx + 1], seg = tl.segs[pr.idx + 1];
  const spent = (d.expenses || []).reduce((s, e) => s + (+e.amount || 0), 0);
  let h = '<div class="warn info">운전 중에는 앱을 조작하지 마세요. 실제 길안내는 지도 앱으로 연결돼요. 위치를 계속 추적하지 않아요.</div>';
  if (!steps.length) return h + '<div class="card"><div class="empty">장소를 먼저 추가해 주세요.</div></div>';
  const pct = Math.round(Math.min(pr.idx, steps.length) / steps.length * 100);
  h += '<div class="card"><p class="tiny">진행률 ' + pct + '%</p><div class="bar"><div style="width:' + pct + '%"></div></div>';
  if (cur) {
    h += '<p class="tiny" style="margin-top:12px">지금 장소</p><p style="font-size:20px;font-weight:800">' + esc(cur.node.name) + '</p><p class="time" style="color:var(--accent-ink);font-weight:800">' + CD.fmtMin(cur.start) + ' ~ ' + CD.fmtMin(cur.end) + '</p>' +
      (nextS ? '<p class="muted" style="margin-top:8px">다음: <b>' + esc(nextS.node.name) + '</b> · ' + CD.fmtMin(cur.end) + ' 출발 예정 · ' + (seg && seg.known ? CD.fmtKm(seg.km) + ' / ' + CD.fmtDur(seg.min) : '이동 시간 미확정') + '</p>' : '<p class="muted" style="margin-top:8px">마지막 장소예요.</p>') +
      (nextS && seg ? '<div class="links" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + CD.navLinks(seg.from, seg.to, seg.mode).map(l => '<a href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>').join('') + '</div>' : '') +
      '<div class="grid2" style="margin-top:12px"><button class="btn" data-act="liveDone" data-d="' + d.id + '">완료 · 다음으로</button><button class="btn line" data-act="liveSkip" data-d="' + d.id + '">건너뛰기</button>' +
      '<button class="btn ghost" data-act="liveExtend" data-d="' + d.id + '">체류 +15분</button><button class="btn ghost" data-act="liveLate" data-d="' + d.id + '">지각 +10분</button></div>';
  } else h += '<div class="empty">' + IC.bearEmpty + '오늘 일정을 모두 마쳤어요!<br><button class="btn sm" style="margin-top:10px" data-act="doneDate" data-id="' + d.id + '">추억으로 남기기</button></div>';
  h += '</div>';
  tl.warnings.forEach(w => { h += '<div class="warn ' + (w.type === 'car' ? 'car' : '') + '">' + esc(w.msg) + '</div>'; });
  h += '<div class="card"><h2>남은 일정</h2>' + steps.slice(pr.idx + 1).map(s => '<div class="list-row"><b class="grow">' + esc(s.node.name) + '</b><span class="time">' + CD.fmtMin(s.start) + '</span></div>').join('') + (steps.length <= pr.idx + 1 ? '<p class="tiny">없음</p>' : '') + '</div>' +
    '<div class="card"><h2>오늘 비용</h2><div class="sum"><div><b>' + CD.won(spent) + '</b><span>사용</span></div><div><b>' + (d.budget ? CD.won(d.budget) : '-') + '</b><span>예산</span></div><div><b>' + (d.budget ? CD.won(d.budget - spent) : '-') + '</b><span>남은 예산</span></div></div></div>' +
    (d.delayMin || (d.places || []).some(p => p.extraMin) ? '<button class="btn wide line" data-act="liveReset" data-d="' + d.id + '">지연·연장 초기화</button>' : '');
  return h;
}
function parkView(d, tl) {
  const v = S.vehicle, r = d.parkRec || {};
  const fuel = CD.fuelCost(tl.totals.carKm, v.kmPerL, v.pricePerL);
  let fee = null, elapsedMin = null;
  if (r.startTime) {
    const nowM = d.date === today() ? CD.seoulNowMinutes() : CD.toMin(r.endTime);
    if (nowM != null) { elapsedMin = Math.max(0, nowM - CD.toMin(r.startTime)); const billable = Math.max(0, elapsedMin - (+r.freeMin || 0));
      if (num(r.baseMin) && num(r.baseFee) != null) { fee = billable <= 0 ? 0 : +r.baseFee + (num(r.addMin) && num(r.addFee) != null ? Math.ceil(Math.max(0, billable - r.baseMin) / r.addMin) * r.addFee : 0); } }
  }
  const carPlace = (d.places || []).find(p => p.id === r.placeId);
  return '<div class="card"><h2>우리 차</h2><dl class="kv"><dt>차량</dt><dd>' + esc(v.year + '년형 ' + v.color + ' ' + v.model + ' ' + v.trim) + '</dd><dt>높이</dt><dd>' + (v.heightMm ? v.heightMm + 'mm' : '<span class="need">확인 필요</span>') + '</dd><dt>연비</dt><dd>' + (v.kmPerL ? v.kmPerL + 'km/L' : '<span class="need">입력 필요</span>') + '</dd><dt>유류 단가</dt><dd>' + (v.pricePerL ? CD.won(v.pricePerL) + '/L' : '<span class="need">입력 필요</span>') + '</dd>' +
    '<dt>예상 주유비</dt><dd>' + (fuel != null ? CD.won(fuel) + ' (확인된 자동차 ' + CD.fmtKm(tl.totals.carKm) + ' 기준)' : '계산 불가 — 연비·단가·자동차 경로가 모두 있어야 해요') + '</dd></dl><button class="btn sm ghost" style="margin-top:10px" data-act="vehicle">차량 정보 수정</button></div>' +
    '<div class="card"><h2>주차 위치 기억</h2>' + (r.startTime || r.floor ? '<dl class="kv"><dt>장소</dt><dd>' + esc(carPlace ? carPlace.name : r.placeName || '-') + '</dd><dt>위치</dt><dd>' + esc([r.floor, r.zone, r.pillar].filter(Boolean).join(' · ') || '-') + '</dd><dt>시작</dt><dd>' + esc(r.startTime || '-') + (elapsedMin != null ? ' (' + CD.fmtDur(elapsedMin) + ' 경과)' : '') + '</dd>' +
      '<dt>무료</dt><dd>' + (r.freeMin ? r.freeMin + '분 · ' + CD.fmtMin(CD.toMin(r.startTime) + +r.freeMin) + '까지' : '-') + '</dd><dt>예상 요금</dt><dd>' + (fee != null ? CD.won(fee) : '요금 규칙 입력 시 계산') + '</dd>' + (r.memo ? '<dt>메모</dt><dd>' + esc(r.memo) + '</dd>' : '') + '</dl>' +
      (r.photo ? '<img src="' + esc(r.photo) + '" alt="주차 위치 사진" style="width:100%;border-radius:16px;margin-top:10px">' : '') +
      (carPlace ? '<div class="links" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' + CD.navLinks(null, Object.assign({}, carPlace, { name: '내 차 (' + carPlace.name + ')' }), 'walk').map(l => '<a href="' + esc(l.href) + '" target="_blank" rel="noopener">차로 돌아가기 · ' + esc(l.label) + '</a>').join('') + '</div>' : '')
      : '<p class="tiny">주차하면 층수·구역·기둥 번호와 사진을 남겨 두세요. 지하에서는 GPS 오차가 커서 사진과 기둥 번호가 더 정확해요.</p>') +
    '<button class="btn wide ghost" style="margin-top:10px" data-act="parkEdit" data-d="' + d.id + '">' + (r.startTime ? '주차 기록 수정' : '지금 주차 기록하기') + '</button></div>' +
    '<div class="card"><h2>장소별 주차 정보</h2>' + ((d.places || []).map(p => { const pk = p.parking || {}, hc = CD.heightCheck(v.heightMm, pk.heightLimitMm);
      return '<div class="list-row"><div class="grow"><b>' + esc(p.name) + '</b><div class="tiny">' + [pk.freeMin ? '무료 ' + pk.freeMin + '분' : '', pk.fee, pk.valet === 'yes' ? '발렛' : '', pk.mech === 'yes' ? '기계식' : '', '높이: ' + hc.msg].filter(Boolean).map(esc).join(' · ') + '</div></div>' + parkChip(p) + '</div>'; }).join('') || '<p class="tiny">장소가 없어요.</p>') +
    '<p class="tiny" style="margin-top:8px">주변 공영·민영 주차장 검색과 실시간 빈자리는 공식 주차장 API 연결 후 제공돼요. 실시간 데이터가 없으면 빈자리를 표시하지 않아요.</p></div>';
}
function parkEditor(dateId) {
  const d = findDate(dateId), r = d.parkRec || {};
  openSheet('<h2>주차 기록<button class="btn sm line" data-act="close">닫기</button></h2>' +
    sel('pk-place', '주차한 곳', r.placeId || '', [['', '직접 입력']].concat((d.places || []).map(p => [p.id, p.name]))) + inp('pk-pname', '장소 이름 (직접 입력 시)', r.placeName) +
    '<div class="grid4">' + inp('pk-floor', '층', r.floor, { ph: 'B2' }) + inp('pk-zone', '구역', r.zone, { ph: 'C' }) + inp('pk-pillar', '기둥', r.pillar, { ph: '15' }) + inp('pk-free', '무료(분)', r.freeMin, { type: 'number', mode: 'numeric' }) + '</div>' +
    '<div class="grid2">' + inp('pk-start', '주차 시작', r.startTime || CD.fmtMin(CD.seoulNowMinutes()), { type: 'time' }) + inp('pk-end', '출차(예정)', r.endTime, { type: 'time', hint: '지난 기록용' }) + '</div>' +
    '<fieldset><legend>요금 규칙 (선택)</legend><div class="grid4">' + inp('pk-bm', '기본(분)', r.baseMin, { type: 'number', mode: 'numeric' }) + inp('pk-bf', '기본요금', r.baseFee, { type: 'number', mode: 'numeric' }) + inp('pk-am', '추가(분)', r.addMin, { type: 'number', mode: 'numeric' }) + inp('pk-af', '추가요금', r.addFee, { type: 'number', mode: 'numeric' }) + '</div></fieldset>' +
    inp('pk-memo', '메모', r.memo, { ph: '엘리베이터 바로 앞' }) +
    '<label class="f"><span>사진</span><input class="in" type="file" accept="image/*" id="pk-photo"></label>' +
    '<p class="tiny" style="margin-bottom:10px">GPS 저장은 운영 앱에서 위치 권한을 허락한 경우에만 사용해요. 이 프리뷰는 위치 권한을 쓸 수 없어요.</p>' +
    '<button class="btn wide" data-act="parkSave" data-d="' + dateId + '">저장</button>' + (r.startTime ? '<button class="btn wide line" style="margin-top:8px" data-act="parkClear" data-d="' + dateId + '">출차 완료 · 기록 지우기</button>' : ''));
}
function costView(d, tl) {
  const ex = d.expenses || [], st = CD.settle(ex, d.ratioHim == null ? 0.5 : d.ratioHim);
  const planned = (d.places || []).reduce((s, p) => s + (+p.costExpected || 0), 0);
  const fuel = CD.fuelCost(tl.totals.carKm, S.vehicle.kmPerL, S.vehicle.pricePerL);
  const byCat = {}; ex.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + (+e.amount || 0));
  const max = Math.max(1, ...Object.values(byCat));
  const mode = d.settleMode || 'half';
  return '<div class="card"><div class="sum"><div><b>' + (d.budget ? CD.won(d.budget) : '-') + '</b><span>예산</span></div><div><b>' + CD.won(planned + (fuel || 0)) + '</b><span>계획 비용</span></div><div><b>' + CD.won(st.total) + '</b><span>실제 지출</span></div></div>' +
    '<p class="tiny" style="margin-top:8px">계획 비용 = 장소별 예상 비용' + (fuel != null ? ' + 예상 주유비 ' + CD.won(fuel) : ' (주유비 계산 불가)') + '. 통행료·주차비는 확인된 지출로 입력할 때만 합산돼요.</p>' +
    (d.budget ? '<p style="margin-top:6px;font-weight:700">남은 예산 ' + CD.won(d.budget - st.total) + '</p>' : '') + '</div>' +
    '<div class="card"><h2>지출 기록<button class="more" data-act="exAdd" data-d="' + d.id + '">추가</button></h2>' +
    (ex.length ? ex.map(e => '<div class="list-row"><div class="grow"><b>' + CD.won(e.amount) + '</b> <span class="chip gray">' + esc(e.cat) + '</span><div class="tiny">' + esc(whoLabel(e.payer)) + ' 결제' + (e.memo ? ' · ' + esc(e.memo) : '') + '</div></div><button class="btn sm line" data-act="exDel" data-d="' + d.id + '" data-id="' + e.id + '">삭제</button></div>').join('') : '<p class="tiny">영수증 금액을 남기면 정산을 계산해요. 실제 송금은 하지 않아요.</p>') + '</div>' +
    (ex.length ? '<div class="card"><h2>항목별</h2>' + Object.keys(byCat).map(k => '<div style="margin-bottom:8px"><div class="row"><span class="grow">' + esc(k) + '</span><b>' + CD.won(byCat[k]) + '</b></div><div class="bar"><div style="width:' + (byCat[k] / max * 100) + '%"></div></div></div>').join('') + '</div>' : '') +
    '<div class="card"><h2>정산</h2><div class="seg" style="margin-bottom:10px">' + [['half', '반반'], ['ratio', '비율'], ['off', '정산 끄기']].map(m => '<button class="' + (mode === m[0] ? 'on' : '') + '" data-act="settleMode" data-d="' + d.id + '" data-m="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>' +
    (mode === 'ratio' ? '<label class="f"><span>' + esc(nm('him')) + ' 부담 비율 ' + Math.round((d.ratioHim ?? 0.5) * 100) + '%</span><input type="range" min="0" max="100" step="5" value="' + Math.round((d.ratioHim ?? 0.5) * 100) + '" id="ratio" data-d="' + d.id + '" style="width:100%"></label>' : '') +
    (mode === 'off' ? '<p class="muted">정산을 하지 않아요.</p>' : '<dl class="kv"><dt>' + esc(nm('him')) + ' 결제</dt><dd>' + CD.won(st.him) + '</dd><dt>' + esc(nm('her')) + ' 결제</dt><dd>' + CD.won(st.her) + '</dd><dt>공동 결제</dt><dd>' + CD.won(st.joint) + ' (정산 제외)</dd></dl>' +
      '<p style="margin-top:10px;font-weight:800">' + (st.transfer === 0 ? '서로 보낼 금액이 없어요' : st.transfer > 0 ? esc(nm('her')) + ' → ' + esc(nm('him')) + ' ' + CD.won(st.transfer) : esc(nm('him')) + ' → ' + esc(nm('her')) + ' ' + CD.won(-st.transfer)) + '</p>') + '</div>';
}
const EXCATS = ['음식', '카페', '숙박', '주유', '통행료', '주차', '문화생활', '쇼핑', '선물', '기타'];
function checkView(d) {
  const L = d.checklist || [];
  const done = L.filter(i => i.done).length;
  return '<div class="card"><h2>준비물 · 할 일 <span class="chip">' + done + '/' + L.length + '</span><button class="more" data-act="ckRecommend" data-d="' + d.id + '">추천 담기</button></h2>' +
    (L.length ? L.map(i => '<div class="list-row"><button class="toggle' + (i.done ? ' on' : '') + '" data-act="ckToggle" data-d="' + d.id + '" data-id="' + i.id + '" aria-label="완료 체크"></button><div class="grow"' + (i.done ? ' style="text-decoration:line-through;color:var(--ink3)"' : '') + '>' + esc(i.text) + '<div class="tiny">담당: ' + esc(whoLabel(i.owner)) + (i.doneBy ? ' · ' + esc(whoLabel(i.doneBy)) + ' 완료' : '') + '</div></div><button class="btn sm line" data-act="ckDel" data-d="' + d.id + '" data-id="' + i.id + '">삭제</button></div>').join('') : '<p class="tiny">예약 확인, 우산, 보조배터리처럼 챙길 것을 담아 두세요.</p>') +
    '<div class="row" style="margin-top:12px"><input class="in grow" id="ck-text" placeholder="직접 추가" maxlength="60"><select class="in" id="ck-owner" style="width:auto">' + ['him', 'her', 'both'].map(w => '<option value="' + w + '">' + esc(whoLabel(w)) + '</option>').join('') + '</select><button class="btn sm" data-act="ckAdd" data-d="' + d.id + '">추가</button></div></div>';
}

// ---------- 캘린더 ----------
let calMonth = today().slice(0, 7), calSel = today();
function dayItems(date) {
  const items = [];
  S.dates.filter(d => d.date && date >= d.date && date <= CD.addDays(d.date, (d.days || 1) - 1)).forEach(d => items.push({ k: 'd', t: d.title || '데이트', id: d.id }));
  S.events.filter(e => e.date === date || (e.yearly && e.date.slice(5) === date.slice(5) && e.date <= date)).forEach(e => items.push({ k: 'e', t: (e.time ? e.time + ' ' : '') + e.title + (e.owner && e.owner !== 'both' ? ' (' + nm(e.owner) + ')' : ''), id: e.id }));
  CD.anniversaries(annOpt(), date, 0).forEach(a => items.push({ k: a.kind === 'b' ? 'b' : 'a', t: a.title }));
  careList().filter(c => c.next === date).forEach(c => items.push({ k: 'e', t: (c.time ? c.time + ' ' : '') + careTitle(c) }));
  return items;
}
function renderCal() {
  const [y, m] = calMonth.split('-').map(Number), first = y + '-' + String(m).padStart(2, '0') + '-01';
  const startW = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), t = today();
  const gridStart = CD.addDays(first, -startW);
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const ds = CD.addDays(gridStart, i), it = dayItems(ds), both = S.avail.him.includes(ds) && S.avail.her.includes(ds);
    cells += '<button data-act="calDay" data-ds="' + ds + '" class="' + (ds.slice(0, 7) !== calMonth ? 'out ' : '') + (ds === t ? 'today ' : '') + (ds === calSel ? 'sel ' : '') + (both && ds !== t ? 'both' : '') + '" aria-label="' + CD.korDate(ds) + (it.length ? ', 일정 ' + it.length + '개' : '') + '">' + (+ds.slice(8)) +
      '<span class="dots">' + it.slice(0, 4).map(x => '<i class="' + x.k + '"></i>').join('') + '</span></button>';
    if (i >= 34 && CD.addDays(gridStart, i + 1).slice(0, 7) !== calMonth && i % 7 === 6) break;
  }
  const it = dayItems(calSel), mine = S.avail[S.me].includes(calSel);
  const common = []; for (let i = 0; i < 60 && common.length < 5; i++) { const ds = CD.addDays(t, i); if (S.avail.him.includes(ds) && S.avail.her.includes(ds)) common.push(ds); }
  $('#v-cal').innerHTML = '<div class="card"><div class="cal-h"><button class="btn sm line" data-act="calNav" data-n="-1" aria-label="이전 달">‹</button><b>' + y + '년 ' + m + '월</b><button class="btn sm line" data-act="calNav" data-n="1" aria-label="다음 달">›</button></div>' +
    '<div class="cgrid">' + '일월화수목금토'.split('').map(w => '<span class="w">' + w + '</span>').join('') + cells + '</div>' +
    '<div class="row tiny" style="margin-top:10px;gap:12px"><span><i class="dot" style="background:#64B5F6"></i> 데이트</span><span><i class="dot" style="background:#FF8FB8"></i> 기념일</span><span><i class="dot" style="background:#F5B83D"></i> 생일</span><span><i class="dot" style="background:#9F8BEA"></i> 일정</span><span><i class="dot" style="background:#D5F5E3;outline:1px solid #9ad"></i> 둘 다 가능</span></div></div>' +
    '<div class="card"><h2>' + CD.korDate(calSel, true) + '<button class="more" data-act="evAdd">일정 추가</button></h2>' +
    (it.length ? it.map(x => '<div class="list-row"><i class="dot" style="background:' + ({ d: '#64B5F6', a: '#FF8FB8', b: '#F5B83D', e: '#9F8BEA' })[x.k] + '"></i><span class="grow">' + esc(x.t) + '</span>' + (x.k === 'd' ? '<button class="btn sm ghost" data-act="openDate" data-id="' + x.id + '">동선</button>' : x.k === 'e' ? '<button class="btn sm line" data-act="evDel" data-id="' + x.id + '">삭제</button>' : '') + '</div>').join('') : '<p class="tiny">일정이 없어요.</p>') +
    '<div class="list-row" style="margin-top:6px"><span class="grow">' + esc(nm(S.me)) + ' 이 날 데이트 가능</span><button class="toggle' + (mine ? ' on' : '') + '" data-act="avail" aria-label="가능한 날 표시"></button></div>' +
    '<p class="tiny">' + esc(nm(other(S.me))) + ': ' + (S.avail[other(S.me)].includes(calSel) ? '가능' : '표시 안 함') + '</p></div>' +
    '<div class="card"><h2>둘 다 가능한 날</h2>' + (common.length ? '<div class="row">' + common.map(c => '<button class="chip mint" data-act="calDay" data-ds="' + c + '">' + CD.shortDate(c) + '</button>').join('') + '</div><button class="btn sm" style="margin-top:10px" data-act="newDateOn" data-ds="' + common[0] + '">' + CD.shortDate(common[0]) + ' 데이트 만들기</button>' : '<p class="tiny">각자 가능한 날을 표시하면 공통 날짜를 추천해요.</p>') + '</div>' +
    '<div class="card"><h2>기념일</h2>' + CD.anniversaries(annOpt(), t, 730).slice(0, 8).map(a => '<div class="dd"><span class="badge' + (a.dday === 0 ? ' today' : '') + '">' + CD.dLabel(a.dday) + '</span><div class="grow"><b>' + esc(a.title) + '</b><div class="tiny">' + CD.korDate(a.date, true) + '</div></div></div>').join('') +
    '<button class="btn sm ghost" style="margin-top:10px" data-act="annAdd">우리만의 기념일 추가</button></div>' +
    '<div class="card tint"><h2>다른 캘린더로 보내기</h2><p class="muted">ICS 형식으로 복사해 구글 캘린더 › 설정 › 가져오기에 붙여 넣을 수 있어요. (프리뷰에서는 파일 다운로드 대신 복사)</p><button class="btn sm" style="margin-top:10px" data-act="ics">ICS 복사</button>' +
    '<p class="tiny" style="margin-top:8px">설·추석 같은 음력 공휴일은 공휴일 API 연결 후 표시돼요.</p></div>';
}

// ---------- 추억 / 보상 ----------
function fullYears(a, b) { const p = CD.parse(a), q = CD.parse(b); if (!p || !q) return 0; return q.y - p.y - ((q.m < p.m || (q.m === p.m && q.d < p.d)) ? 1 : 0); }
function rewards() {
  const done = S.dates.filter(d => d.status === 'done'), n = CD.dayCount(loveStart(), today());
  const photos = done.reduce((s, d) => s + ((d.memory || {}).photos || []).length, 0);
  const cafes = new Set(done.flatMap(d => (d.places || []).filter(p => p.category === '카페' && !p.skipped).map(p => p.name)));
  const stay = done.some(d => d.days > 1 || (d.places || []).some(p => LODGING.includes(p.category) && !p.skipped));
  const drive = done.some(d => d.transport === 'car' || Object.values(d.segs || {}).some(s => s.mode === 'car'));
  const years = fullYears(loveStart(), today());
  const R = (name, got, why, icon, prog) => ({ name, got: !!got, why, icon, prog });
  return [
    R('첫 데이트 액자', done.length >= 1, '첫 데이트 완료', IC.cam, Math.min(1, done.length)),
    R('구름 쿠션', done.length >= 5, '데이트 5회 완료', IC.sofa, done.length / 5),
    R('하늘색 소파', done.length >= 10, '데이트 10회 완료', IC.sofa, done.length / 10),
    R('커피잔', cafes.size >= 1, '새 카페 방문', IC.cup, Math.min(1, cafes.size)),
    R('여행 캐리어 · 구름 침대', stay, '첫 여행·숙박 기록', IC.bed, stay ? 1 : 0),
    R('미니 자동차', drive, '첫 드라이브 기록', IC.car, drive ? 1 : 0),
    R('사진 벽', photos >= 50, '사진 50장', IC.cam, photos / 50),
    R('추억 전시 공간', photos >= 100, '사진 100장', IC.cam, photos / 100),
    R('100일 기념 반지', n >= 100, '함께한 100일', IC.ring, n / 100),
    R('1주년 의상', years >= 1, '1주년', IC.gift, years),
    R('1700일 특별 의상', n >= 1700, '1700일째 (' + (n >= 1700 ? '달성' : (1700 - n) + '일 남음') + ')', IC.star, n / 1700),
    R('하트 조명', n >= 1800, '1800일째', IC.heart, n / 1800),
    R('2000일 트로피', n >= 2000, '2000일째', IC.star, n / 2000),
    R('5주년 정원', years >= 5, '5주년', IC.star, years / 5)
  ];
}
function renderMem() {
  const done = sortDates().filter(d => d.status === 'done').reverse();
  const rw = rewards();
  $('#v-mem').innerHTML = '<h2 class="ptitle" style="margin:6px 0 14px">추억</h2>' +
    (done.length ? '<div class="polas">' + done.map(d => { const m = d.memory || {}, ph = (m.photos || [])[0];
      return '<button class="pola" data-act="memEdit" data-id="' + d.id + '"><div class="ph">' + (ph ? '<img src="' + esc(ph) + '" alt="" loading="lazy">' : IC.bearEmpty) + '</div><b>' + esc(d.title) + '</b><span class="tiny">' + CD.korDate(d.date) + (m.rating ? ' · 만족 ' + m.rating + '/5' : '') + '</span>' + (m.line && (m.line.him || m.line.her) ? '<p class="tiny" style="margin-top:4px">“' + esc(m.line[S.me] || m.line[other(S.me)]) + '”</p>' : '') + '</button>'; }).join('') + '</div>'
      : '<div class="card"><div class="empty">' + IC.bearEmpty + '<b>아직 추억이 없어요</b><br>데이트를 마치고 “완료 → 추억으로”를 누르면 폴라로이드로 남아요.<br>기록이 없는 과거 데이트나 거리는 추정하지 않아요.</div></div>') +
    '<div class="card" style="margin-top:14px"><h2>우리 기록</h2><div class="sum"><div><b>' + CD.dayCount(loveStart(), today()).toLocaleString('ko-KR') + '</b><span>' + (S.profile.datingStart ? '사귄 지' : '함께한 날') + '</span></div><div><b>' + done.length + '</b><span>기록된 데이트</span></div><div><b>' + done.reduce((s, d) => s + ((d.memory || {}).photos || []).length, 0) + '</b><span>사진</span></div></div>' +
    '<div class="sum" style="margin-top:8px"><div><b>' + S.hearts.length + '</b><span>하트</span></div><div><b>' + S.letters.length + '</b><span>편지</span></div><div><b>' + CD.fmtKm(done.reduce((s, d) => s + CD.timeline(d, {}).totals.carKm, 0)) + '</b><span>기록상 자동차</span></div></div></div>' +
    '<div class="card"><h2>하우스 아이템</h2><p class="tiny" style="margin-bottom:6px">실제 기록으로만 해금돼요. 광고·결제·뽑기 없음.</p>' + rw.map(r => '<div class="reward' + (r.got ? ' got' : '') + '"><i>' + (r.got ? r.icon : IC.lock) + '</i><div class="grow"><b>' + esc(r.name) + '</b>' + (r.got ? ' <span class="chip pink">획득</span>' : '') + '<div class="tiny">' + esc(r.why) + '</div>' + (r.got ? '' : '<div class="bar"><div style="width:' + Math.round(Math.min(1, r.prog || 0) * 100) + '%"></div></div>') + '</div></div>').join('') + '</div>' +
    '<div class="card tint"><h2>3단계 예정</h2><p class="muted">추억 지도(방문 완료 장소만 하트 핀), 커플 여권 도장, 연말 “우리의 한 해” 리포트, 타임캡슐은 운영 앱 3단계에서 연결돼요.</p></div>';
}
function memEditor(id) {
  const d = findDate(id), m = d.memory || {}, line = m.line || {};
  openSheet('<h2>' + esc(d.title) + '<button class="btn sm line" data-act="close">닫기</button></h2><p class="muted" style="margin:-8px 0 12px">' + CD.korDate(d.date, true) + ' · 방문 ' + (d.places || []).filter(p => !p.skipped).map(p => esc(p.name)).join(', ') + '</p>' +
    inp('me-line', esc(nm(S.me)) + '의 한 줄', line[S.me], { max: 80 }) +
    (line[other(S.me)] ? '<p class="tiny" style="margin:-4px 0 12px">' + esc(nm(other(S.me))) + ': “' + esc(line[other(S.me)]) + '”</p>' : '') +
    inp('me-best', '가장 좋았던 순간', m.best, { area: 1 }) +
    '<div class="grid2">' + sel('me-rating', '만족도', m.rating || '', [['', '-'], [5, '5 최고'], [4, '4'], [3, '3'], [2, '2'], [1, '1']]) + sel('me-again', '재방문', m.again || '', [['', '-'], ['yes', '또 가고 싶어'], ['maybe', '글쎄'], ['no', '한 번이면 충분']]) + '</div>' +
    inp('me-mood', '기분', m.mood, { ph: '설렘, 행복, 피곤하지만 좋았음' }) +
    '<label class="f"><span>사진 추가 <small>프리뷰는 작게 줄여 이 기기에만 저장</small></span><input class="in" type="file" accept="image/*" multiple id="me-photos"></label>' +
    ((m.photos || []).length ? '<div class="grid4" style="margin-bottom:12px">' + m.photos.map((p, i) => '<div style="position:relative"><img src="' + esc(p) + '" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px"><button class="chip red" style="position:absolute;top:2px;right:2px" data-act="memPhotoDel" data-id="' + id + '" data-i="' + i + '">삭제</button></div>').join('') + '</div>' : '') +
    '<button class="btn wide" data-act="memSave" data-id="' + id + '">저장</button>');
}
function shrink(file, max) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => {
    const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.72)); }; im.onerror = rej; im.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); });
}

// ---------- 우리 ----------
const HEARTS = ['사랑해', '보고 싶어', '고마워', '힘내', '좋은 아침', '잘 자', '안아줘', '응원해'];
function letterOpen(l) { return !l.openAt || Date.now() >= new Date(l.openAt + ':00+09:00').getTime(); }
function renderUs() {
  const p = S.profile, mine = S.mood[S.me];
  const recv = S.hearts.filter(h => h.from !== S.me).slice(-5).reverse();
  const inbox = S.letters.filter(l => l.to === S.me), sent = S.letters.filter(l => l.from === S.me);
  $('#v-us').innerHTML = '<div class="card" style="text-align:center;background:linear-gradient(135deg,#EAF6FF,#FFF1F6)"><p style="font-size:22px;font-weight:800">' + esc(fullName('him')) + ' <span style="color:#FF7AA8">♥</span> ' + esc(fullName('her')) + '</p>' +
    (p.coupleName ? '<p class="muted">' + esc(p.coupleName) + '</p>' : '') + '<p class="tiny">첫 만남 ' + CD.korDate(p.firstMet) + (p.datingStart ? ' · 연애 시작 ' + CD.korDate(p.datingStart) : '') + (p.firstPlace ? ' · ' + esc(p.firstPlace) : '') + '</p>' +
    (p.goal ? '<p class="tiny">공동 목표: ' + esc(p.goal) + '</p>' : '') +
    '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn sm ghost" data-act="prof" data-w="him">' + esc(nm('him')) + ' 프로필</button><button class="btn sm ghost" data-act="prof" data-w="her">' + esc(nm('her')) + ' 프로필</button><button class="btn sm line" data-act="couple">커플 정보</button></div></div>' +
    '<div class="card"><h2>하트 보내기</h2><div class="hearts">' + HEARTS.map(h => '<button data-act="sendHeart" data-h="' + h + '">' + h + '</button>').join('') + '</div>' +
    '<p class="tiny" style="margin-top:10px">받은 하트: ' + (recv.length ? recv.map(h => esc(h.kind) + ' (' + new Date(h.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ')').join(', ') : '아직 없어요') + '</p></div>' +
    '<div class="card"><h2>오늘 내 기분</h2><div class="row">' + ['행복해', '설레', '평온해', '피곤해', '우울해', '바빠'].map(m => '<button class="chip ' + (mine && mine.v === m ? 'pink' : 'gray') + '" style="min-height:40px;padding:0 14px" data-act="mood" data-v="' + m + '">' + m + '</button>').join('') + '</div>' +
    '<div class="list-row" style="margin-top:8px"><span class="grow">상대에게 내 기분 숨기기</span><button class="toggle' + (mine && mine.hidden ? ' on' : '') + '" data-act="moodHide" aria-label="기분 숨기기"></button></div><p class="tiny">감정 공유는 언제든 선택이에요.</p></div>' +
    '<div class="card"><h2>편지함<button class="more" data-act="letterNew">편지 쓰기</button></h2>' +
    (inbox.length ? inbox.slice().reverse().map(l => { const open = letterOpen(l);
      return '<div class="list-row"><i style="width:28px">' + (open ? IC.gift : IC.lock) + '</i><div class="grow"><b>' + esc(open ? l.title || '편지' : '아직 열 수 없는 편지') + '</b><div class="tiny">' + esc(nm(l.from)) + '에게서 · ' + (open ? (l.readAt ? '읽음' : '안 읽음') : l.openAt.replace('T', ' ') + ' 공개') + '</div></div>' + (open ? '<button class="btn sm ghost" data-act="letterRead" data-id="' + l.id + '">읽기</button>' : '') + '</div>'; }).join('') : '<p class="tiny">받은 편지가 없어요.</p>') +
    (sent.length ? '<p class="tiny" style="margin-top:8px">보낸 편지 ' + sent.length + '통 · ' + sent.filter(l => l.readAt).length + '통 읽음</p>' : '') +
    '<p class="tiny" style="margin-top:6px">운영 앱에서는 공개 시각 전까지 서버가 상대의 접근을 막아요. 프리뷰는 한 기기에 저장되므로 화면에서만 잠겨요.</p></div>' +
    '<div class="card"><h2>곰돌이 꾸미기</h2><div class="row">' + Object.keys(CloudWorld.OUTFITS).map(k => '<button class="chip ' + (S.house.outfit === k ? '' : 'gray') + '" style="min-height:40px;padding:0 14px" data-act="outfit" data-k="' + k + '">' + CloudWorld.OUTFITS[k].label + '</button>').join('') + '</div>' +
    '<div class="grid2" style="margin-top:10px"><label class="f"><span>지붕 색</span><input class="in" type="color" id="c-roof" value="' + esc(S.house.roof) + '"></label><label class="f"><span>자동차 색</span><input class="in" type="color" id="c-car" value="' + esc(S.house.car) + '"></label></div>' +
    '<p class="tiny">가구 배치·벽지·계절 장식은 3단계에서 추가돼요.</p></div>' +
    '<div class="card"><h2>설정</h2>' +
    '<div class="list-row"><span class="grow">애니메이션</span><div class="seg" style="width:220px">' + [['full', '켜기'], ['reduced', '줄이기'], ['off', '끄기']].map(m => '<button class="' + (S.settings.motion === m[0] ? 'on' : '') + '" data-act="motion" data-m="' + m[0] + '">' + m[1] + '</button>').join('') + '</div></div>' +
    '<div class="list-row"><span class="grow">저사양 모드<br><small class="tiny">그림자 끄기 · 배터리 절약</small></span><button class="toggle' + (S.settings.lowSpec ? ' on' : '') + '" data-act="lowSpec" aria-label="저사양 모드"></button></div>' +
    '<div class="list-row"><span class="grow">배경음악<br><small class="tiny">기본 꺼짐 · 음원 미포함</small></span><button class="toggle" data-act="na" data-what="배경음악" aria-label="배경음악"></button></div>' +
    '<div class="list-row"><span class="grow">주차 여유 시간</span><select class="in" id="parkBuf" style="width:110px">' + [0, 5, 10, 15, 20].map(m => '<option value="' + m + '"' + (+S.settings.parkBuffer === m ? ' selected' : '') + '>' + m + '분</option>').join('') + '</select></div>' +
    '<div class="list-row"><span class="grow">차량 정보</span><button class="btn sm ghost" data-act="vehicle">수정</button></div>' +
    '<div class="list-row"><span class="grow">이 기기를 쓰는 사람<br><small class="tiny">데모용 · 운영 앱은 각자 로그인</small></span><div class="seg" style="width:180px">' + ['him', 'her'].map(w => '<button class="' + (S.me === w ? 'on' : '') + '" data-act="me" data-w="' + w + '">' + esc(nm(w)) + '</button>').join('') + '</div></div></div>' +
    (EXT ? '<div class="card tint"><h2>두 사람 연결</h2>' + (EXT.partnerJoined ? '<p class="muted">' + esc(nm(other(S.me))) + '와(과) 연결돼 있어요. 일정·체크리스트·추억이 서로의 폰에 바로 반영돼요.</p>'
        : '<p class="muted">아직 상대가 연결되지 않았어요. 초대코드를 만들어 보내 주세요. (24시간 유효, 한 번만 사용)</p><button class="btn sm pink" style="margin-top:10px" data-act="invite">초대코드 만들기</button>') + '</div>'
      : '<div class="card tint"><h2>두 사람 연결</h2><p class="muted">이 버전은 이 기기에만 저장돼요. 두 사람 연동은 서버 연동 버전에서 동작해요.</p></div>') +
    '<div class="card"><h2>데이터</h2><div class="grid2"><button class="btn line" data-act="export">JSON 복사(백업)</button><button class="btn line" data-act="import">백업 붙여넣기</button></div>' +
    '<button class="btn wide line" style="margin-top:8px" data-act="log">변경 내역 보기</button><button class="btn wide line" style="margin-top:8px;color:#B4233C" data-act="reset">' + (EXT ? '로그아웃' : '모든 데이터 지우기') + '</button></div>';
  const roof = $('#c-roof'), car = $('#c-car'), pb = $('#parkBuf');
  roof.addEventListener('change', () => { S.house.roof = roof.value; save('지붕 색 변경'); homeWorld && homeWorld.setColors(S.house); });
  car.addEventListener('change', () => { S.house.car = car.value; save('자동차 색 변경'); homeWorld && homeWorld.setColors(S.house); });
  pb.addEventListener('change', () => { S.settings.parkBuffer = +pb.value; save(); });
}
function profEditor(w) {
  const p = S.profile[w];
  openSheet('<h2>' + (w === 'him' ? '남자' : '여자') + ' 프로필<button class="btn sm line" data-act="close">닫기</button></h2>' +
    (w !== S.me ? '<div class="warn info">운영 앱에서는 각자 자기 프로필만 수정할 수 있어요.</div>' : '') +
    inp('pf-name', '이름', p.name, { req: true, max: 20 }) + inp('pf-nick', '애칭', p.nick, { max: 20 }) +
    '<div class="grid2">' + inp('pf-bday', '생일', p.birthday, { type: 'date' }) + inp('pf-mbti', 'MBTI', p.mbti, { max: 4 }) + '</div>' +
    '<div class="grid2">' + inp('pf-bear', '곰돌이 이름', p.bearName, { max: 20 }) + inp('pf-color', '좋아하는 색', p.color, { max: 20 }) + '</div>' +
    '<button class="btn wide" data-act="profSave" data-w="' + w + '">저장</button>');
}
function coupleEditor() {
  const p = S.profile;
  openSheet('<h2>커플 정보<button class="btn sm line" data-act="close">닫기</button></h2>' +
    '<div class="grid2">' + inp('cp-first', '첫 만남', p.firstMet, { type: 'date', req: true }) + inp('cp-start', '연애 시작일', p.datingStart, { type: 'date' }) + '</div>' +
    inp('cp-name', '커플 이름', p.coupleName) + inp('cp-place', '첫 만남 장소', p.firstPlace) + inp('cp-intro', '한 줄 소개', p.intro) + inp('cp-goal', '공동 목표', p.goal) +
    '<button class="btn wide" data-act="coupleSave">저장</button>');
}

// ---------- 알림함 ----------
function inbox() {
  const t = today(), N = [];
  S.dates.filter(d => d.status !== 'done' && d.date).forEach(d => { const dd = CD.diffDays(t, d.date);
    if ((dd === 7 && S.settings.notify.d7) || (dd === 1 && S.settings.notify.d1) || (dd === 0 && S.settings.notify.d0)) N.push((dd === 0 ? '오늘은 ' : dd === 1 ? '내일은 ' : '일주일 뒤는 ') + '「' + d.title + '」 데이트 날이에요! 곰이 짐을 챙기고 있어요.');
    (d.places || []).forEach(p => { if (p.lodging && p.lodging.cancelUntil && CD.diffDays(t, p.lodging.cancelUntil) >= 0 && CD.diffDays(t, p.lodging.cancelUntil) <= 2) N.push('「' + p.name + '」 무료 취소 마감이 ' + CD.dLabel(CD.diffDays(t, p.lodging.cancelUntil)) + '예요.'); });
    if (d.parkRec && d.parkRec.startTime && d.parkRec.freeMin && d.date === t) { const end = CD.toMin(d.parkRec.startTime) + +d.parkRec.freeMin; if (CD.seoulNowMinutes() >= end - 15) N.push('무료 주차가 ' + CD.fmtMin(end) + '에 끝나요.'); } });
  CD.anniversaries(annOpt(), t, 1).forEach(a => N.push((a.dday ? '내일은 ' : '오늘은 ') + a.title + '이에요!'));
  S.hearts.filter(h => h.from !== S.me && Date.now() - h.at < 864e5).forEach(h => N.push(nm(h.from) + '이(가) “' + h.kind + '” 하트를 보냈어요.'));
  S.letters.filter(l => l.to === S.me && !l.readAt && letterOpen(l)).forEach(l => N.push(nm(l.from) + '의 편지가 도착했어요.'));
  openSheet('<h2>앱 내부 알림함<button class="btn sm line" data-act="close">닫기</button></h2>' +
    (N.length ? N.map(n => '<div class="list-row">' + IC.heart.replace('<svg', '<svg width="20" height="20"') + '<span class="grow">' + esc(n) + '</span></div>').join('') : '<div class="empty">' + IC.bearEmpty + '새 알림이 없어요.</div>') +
    '<p class="tiny" style="margin-top:12px">휴대폰 푸시 알림은 아니에요. 푸시는 운영 앱을 홈 화면에 설치(PWA)하고 알림을 허용했을 때 보내져요.</p>');
}


// ---------- 위치 · 주변 장소 (OpenStreetMap, 키 없음) ----------
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function overpass(q) { // 무료 서버 여러 곳에 동시에 물어보고 가장 먼저 온 정상 응답 사용
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 25000);
  const one = async u => { const res = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
    if (!res.ok) throw new Error('응답 ' + res.status); const tx = await res.text(); if (tx.trim()[0] !== '{') throw new Error('서버 오류'); const j = JSON.parse(tx); if (!j.elements) throw new Error('응답 형식 오류'); return j.elements; };
  try { const r = await Promise.any(OVERPASS.map(one)); ctl.abort(); return r; }
  catch (e) { throw new Error(ctl.signal.aborted ? '장소 서버가 너무 느려요' : '장소 서버들이 응답하지 않아요'); }
  finally { clearTimeout(tm); }
}
// 위치: 원인별로 구분해서 실패 이유를 알려 줌 (웹은 휴대폰 설정 화면을 직접 열 수 없음)
const geoOnce = (hi, ms) => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: hi, timeout: ms, maximumAge: hi ? 60000 : 300000 }));
async function myPos() {
  const fail = (code, msg) => { const e = new Error(msg); e.geo = code; throw e; };
  if (!window.isSecureContext) fail('insecure', '보안 연결(https)이 아니라 위치를 쓸 수 없어요.');
  if (!navigator.geolocation) fail('unsupported', '이 브라우저는 위치 기능을 지원하지 않아요.');
  try { const st = await navigator.permissions.query({ name: 'geolocation' }); if (st.state === 'denied') fail('denied', '이 사이트의 위치 권한이 차단돼 있어요.'); } catch (e) { if (e.geo) throw e; }
  let pos;
  try { pos = await geoOnce(true, 10000); }
  catch (e1) {
    if (e1.code === 1) fail('denied', '위치 권한이 거부됐어요.');
    try { pos = await geoOnce(false, 20000); } // 실내 등에서 GPS가 안 잡히면 와이파이·기지국 위치로 다시
    catch (e2) { if (e2.code === 1) fail('denied', '위치 권한이 거부됐어요.'); fail(e2.code === 2 ? 'off' : 'timeout', e2.code === 2 ? '휴대폰 위치(GPS)가 꺼져 있거나 위치를 잡을 수 없어요.' : '위치를 잡는 데 시간이 너무 오래 걸렸어요.'); }
  }
  const c = { name: '내 위치', lat: pos.coords.latitude, lng: pos.coords.longitude, acc: Math.round(pos.coords.accuracy) };
  try { localStorage.setItem('clouddate.lastpos', JSON.stringify(Object.assign({ at: Date.now() }, c))); } catch (e) { }
  return c;
}
const standalone = () => matchMedia('(display-mode: standalone)').matches;
function locHelpHtml(e, retry) {
  const geo = e && e.geo, steps = {
    denied: '<b>이 사이트의 위치 권한을 허용해 주세요</b><br>휴대폰 설정에서 Chrome 위치 권한을 켜도, 이 사이트에 따로 "차단"이 저장돼 있으면 안 돼요.<ol style="margin:6px 0 0 18px;line-height:1.7">' +
      (standalone() ? '<li>홈 화면의 <b>구름데이트 아이콘을 길게 누르기</b></li><li><b>앱 정보(ⓘ)</b> → <b>권한</b> 또는 <b>사이트 설정</b></li><li><b>위치 → 허용</b></li>'
        : '<li>Chrome 주소창 왼쪽 <b>자물쇠(또는 ⚙) 아이콘</b> 누르기</li><li><b>권한</b> → <b>위치</b> → <b>허용</b> (안 보이면 "권한 초기화")</li>') +
      '<li>아래 <b>다시 시도</b> 누르고, 물어보면 <b>허용</b></li></ol>',
    off: '<b>휴대폰 위치(GPS)를 켜 주세요</b><ol style="margin:6px 0 0 18px;line-height:1.7"><li>화면 위에서 아래로 두 번 쓸어내리기</li><li><b>위치</b> 버튼 켜기</li><li>아래 <b>다시 시도</b></li></ol>',
    timeout: '<b>위치가 잘 안 잡혀요</b><br>실내나 지하에서는 오래 걸릴 수 있어요. 와이파이를 켜면 더 빨리 잡혀요. 다시 시도하거나 장소 이름으로 찾아 주세요.',
    insecure: esc(e.message), unsupported: esc(e.message) }[geo] || esc((e && e.message) || '위치를 가져오지 못했어요.');
  let last = null; try { last = JSON.parse(localStorage.getItem('clouddate.lastpos') || 'null'); } catch (x) { }
  return '<div class="warn" style="line-height:1.6">' + steps + '</div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">' +
    (retry ? '<button class="btn sm" data-act="' + retry + '" data-k="gps">다시 시도</button>' : '') +
    '<button class="btn sm line" data-act="placeFind" data-ret="' + (retry || '') + '">🔎 장소 이름으로 찾기</button>' +
    (last && retry ? '<button class="btn sm line" data-act="' + retry + '" data-k="last">최근 위치 쓰기 (' + new Date(last.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ')</button>' : '') + '</div>';
}
// 장소 이름 → 좌표 (OpenStreetMap Nominatim)
let customBase = null;
async function geocode(q) {
  if (await kakaoOK()) { try { const r = await kSearch({ kw: q, sort: 'acc' }); if (r.list.length) return r.list.slice(0, 6).map(x => ({ name: x.name, addr: x.addr, lat: x.lat, lng: x.lng })); } catch (e) { } }
  const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=kr&accept-language=ko&q=' + encodeURIComponent(q));
  if (!res.ok) throw new Error('검색 서버 응답 ' + res.status);
  return (await res.json()).map(x => ({ name: x.name || x.display_name.split(',')[0], addr: x.display_name.split(',').slice(1, 4).join(',').trim(), lat: +x.lat, lng: +x.lon }));
}
function basePlaces() { // 기준 위치 후보: 내 위치 + 다음 데이트 장소들
  const out = [{ k: 'gps', name: '📍 내 위치' }]; const d = upcomingDates()[0];
  if (d) [d.origin, ...(d.places || [])].forEach((p, i) => { if (p && CD.hasCoord(p)) out.push({ k: 'p' + i, name: p.name || '출발지', lat: p.lat, lng: p.lng }); });
  if (customBase) out.splice(1, 0, Object.assign({ k: 'custom' }, customBase, { name: '🔎 ' + customBase.name }));
  out.push(Object.assign({ k: 'seoul' }, SEOUL, { name: '서울시청' }));
  return out;
}
async function resolveBase(k) {
  if (k === 'last') { const l = JSON.parse(localStorage.getItem('clouddate.lastpos') || 'null'); if (l) return Object.assign({}, l, { name: '최근 내 위치' }); }
  const b = basePlaces().find(x => x.k === k) || basePlaces()[0]; return b.k === 'gps' ? myPos() : b; }
const naverSearch = (q, c) => 'https://map.naver.com/p/search/' + encodeURIComponent(q) + (c ? '?c=' + c.lng + ',' + c.lat + ',15,0,0,0,dh' : '');
const kakaoSearch = q => 'https://map.kakao.com/link/search/' + encodeURIComponent(q);
const naverPin = p => 'https://map.naver.com/p/search/' + encodeURIComponent(p.name) + '?c=' + p.lng + ',' + p.lat + ',17,0,0,0,dh';
const kakaoPin = p => 'https://map.kakao.com/link/map/' + encodeURIComponent(p.name) + ',' + p.lat + ',' + p.lng;
const kakaoTo = p => 'https://map.kakao.com/link/to/' + encodeURIComponent(p.name) + ',' + p.lat + ',' + p.lng;
// ---------- 카카오 (지도·장소 검색). JavaScript 키는 공개용(등록한 도메인에서만 동작) ----------
const KAKAO_JS = '73f4f1b8cfc382a35f7c62a22ddb8ab5';
let kakaoP = null;
function kakaoOK() {
  if (!kakaoP) kakaoP = new Promise(ok => {
    if (window.kakao && window.kakao.maps && window.kakao.maps.services) return ok(true);
    const sc = document.createElement('script'); sc.src = 'https://dapi.kakao.com/v2/maps/sdk.js?appkey=' + KAKAO_JS + '&autoload=false&libraries=services';
    const tm = setTimeout(() => ok(false), 8000);
    sc.onload = () => { try { kakao.maps.load(() => { clearTimeout(tm); ok(!!(kakao.maps.services)); }); } catch (e) { clearTimeout(tm); ok(false); } };
    sc.onerror = () => { clearTimeout(tm); ok(false); }; document.head.appendChild(sc);
  });
  return kakaoP;
}
// o: { cat | kw, c(중심), radius, sort: 'dist'|'acc', page }
function kSearch(o) {
  return new Promise((ok, no) => {
    const ps = new kakao.maps.services.Places(), opt = { size: 15, page: o.page || 1, sort: o.sort === 'dist' ? kakao.maps.services.SortBy.DISTANCE : kakao.maps.services.SortBy.ACCURACY };
    if (o.c) { opt.location = new kakao.maps.LatLng(o.c.lat, o.c.lng); if (o.radius) opt.radius = Math.min(20000, o.radius); }
    const cb = (d, st, pg) => { if (st === kakao.maps.services.Status.OK) ok({ list: d.map(kNorm), more: pg && pg.hasNextPage, total: pg && pg.totalCount }); else if (st === kakao.maps.services.Status.ZERO_RESULT) ok({ list: [], more: false, total: 0 }); else no(new Error('카카오 검색 오류')); };
    if (o.kw) { if (o.cat) opt.category_group_code = o.cat; ps.keywordSearch(o.kw, cb, opt); } else ps.categorySearch(o.cat, cb, opt);
  });
}
const kNorm = x => ({ id: x.id, name: x.place_name, lat: +x.y, lng: +x.x, cat: x.category_name || '', group: x.category_group_code || '', kind: (x.category_name || '').split(' > ').slice(-1)[0] || x.category_group_name || '',
  addr: x.road_address_name || x.address_name || '', phone: x.phone || '', url: x.place_url || '', dist: x.distance ? +x.distance : null });
const kCatToApp = p => p.group === 'CE7' ? '카페' : p.group === 'FD6' ? (/술집|호프|포차|와인|바\b/.test(p.cat) ? '술집' : /디저트|제과|베이커리|아이스크림|간식/.test(p.cat) ? '디저트' : '음식점') : p.group === 'AD5' ? (/펜션/.test(p.cat) ? '펜션' : /모텔/.test(p.cat) ? '모텔' : '호텔')
  : p.group === 'CT1' ? (/영화/.test(p.cat) ? '영화관' : '전시') : p.group === 'AT4' ? '관광지' : p.group === 'PK6' ? '주차장' : /공원|산책|둘레길/.test(p.cat) ? '산책' : '기타';
const distTxt = (p, c) => { const m = p.dist != null ? p.dist : c ? Math.round(CD.straightKm(c, p) * 1000) : null; return m == null ? '' : m < 1000 ? m + 'm' : (m / 1000).toFixed(1) + 'km'; };
// 장소 카드 (카카오 결과). add: 'date'면 다음 데이트에 넣기 버튼
let kCache = [];
function kCard(p, c, add) {
  const i = kCache.push(p) - 1, nd = upcomingDates()[0];
  return '<div class="card" style="padding:12px;margin:8px 0"><b>' + esc(p.name) + '</b>' + (p.kind ? ' <span class="chip gray">' + esc(p.kind) + '</span>' : '') +
    '<p class="tiny">' + [distTxt(p, c), esc(p.addr), p.phone ? esc(p.phone) : ''].filter(Boolean).join(' · ') + '</p>' +
    '<div class="links">' + (p.url ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">상세·리뷰</a>' : '') + '<a href="' + esc(kakaoTo(p)) + '" target="_blank" rel="noopener">길찾기</a><a href="' + esc(naverPin(p)) + '" target="_blank" rel="noopener">네이버</a>' +
    (add ? (nd ? '<a href="#" data-act="kAdd" data-i="' + i + '">「' + esc(nd.title) + '」에 추가</a>' : '') + '<a href="#" data-act="kWish" data-i="' + i + '">♥ 가고 싶은 곳</a>' : '') + '</div></div>';
}

const elPos = e => e.lat != null ? { lat: e.lat, lng: e.lon } : e.center ? { lat: e.center.lat, lng: e.center.lon } : null;
function baseChips(sel, act) { return '<div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0 10px">' + basePlaces().map(b => '<button class="chip' + (b.k === sel ? ' on' : ' gray') + '" data-act="' + act + '" data-k="' + b.k + '">' + esc(b.name) + '</button>').join('') +
  '<button class="chip gray" data-act="placeFind" data-ret="' + act + '">🔎 장소 검색</button></div>'; }

// 주차장 찾기
let parkBase = 'gps';
async function parkingSheet(k) {
  parkBase = k || parkBase;
  openSheet('<h2>주변 주차장<button class="btn sm line" data-act="close">닫기</button></h2><p class="tiny">어디 근처를 찾을까요?</p>' + baseChips(parkBase, 'parkBase') + '<div id="pkList"><p class="muted">찾는 중…</p></div>');
  const box = () => document.getElementById('pkList');
  let c; try { c = await resolveBase(parkBase); } catch (e) { if (box()) box().innerHTML = locHelpHtml(e, 'parkBase'); return; }
  const links = '<div class="links" style="margin-top:10px"><a href="' + esc(naverSearch('주차장', c)) + '" target="_blank" rel="noopener">네이버 지도에서 주차장 검색</a><a href="' + esc(kakaoSearch((c.name && c.name !== '내 위치' ? c.name + ' ' : '') + '주차장')) + '" target="_blank" rel="noopener">카카오맵에서 검색</a></div>';
  if (await kakaoOK()) {
    try { kCache = []; const r1 = await kSearch({ cat: 'PK6', c, radius: 1000, sort: 'dist' }), r2 = r1.more ? await kSearch({ cat: 'PK6', c, radius: 1000, sort: 'dist', page: 2 }) : { list: [] };
      const list = r1.list.concat(r2.list); if (!box()) return;
      box().innerHTML = '<p class="tiny">기준: ' + esc(c.name) + ' · 1km 안 ' + list.length + '곳 · 가까운 순 (카카오)</p>' + (list.length ? list.map(p => kCard(p, c, false).replace('<b>', '<b>' + (/공영/.test(p.name + p.cat) ? '<span class="chip mint">공영</span> ' : ''))).join('') : '<p class="muted">근처에 주차장이 없어요.</p>') + links +
        '<p class="tiny" style="margin-top:8px">요금·운영시간·빈자리는 실시간이 아니에요. "상세·리뷰"에서 요금을 확인해 주세요.</p>';
      return; } catch (e) { /* 아래 무료 지도로 */ }
  }
  try {
    const els = await overpass('[out:json][timeout:20];nwr["amenity"="parking"]["access"!~"private|no"](around:1200,' + c.lat + ',' + c.lng + ');out center tags 60;');
    let list = els.map(e => { const t = e.tags || {}, ps = elPos(e); if (!ps) return null;
      return { name: t.name || '', lat: ps.lat, lng: ps.lng, fee: t.fee, cap: t.capacity, type: t.parking, op: t.operator, hours: t.opening_hours, km: CD.straightKm(c, ps) }; }).filter(Boolean);
    list.sort((a, b) => a.km - b.km); list = list.filter(x => x.name).slice(0, 12).concat(list.filter(x => !x.name).slice(0, 5)).sort((a, b) => a.km - b.km);
    if (!box()) return;
    box().innerHTML = '<p class="tiny">기준: ' + esc(c.name) + ' · 1.2km 안 ' + list.length + '곳 · 직선거리 순</p>' + (list.length ? list.map(p => {
      const nm = p.name || (p.type === 'underground' ? '지하 주차장' : p.type === 'multi-storey' ? '주차 빌딩' : '이름 없는 주차장');
      const fee = p.fee === 'no' ? '<span class="chip mint">무료</span>' : p.fee === 'yes' ? '<span class="chip yel">유료</span>' : '<span class="chip gray">요금 확인 필요</span>';
      const pl = { name: p.name || '주차장', lat: p.lat, lng: p.lng };
      return '<div class="card" style="padding:12px;margin:8px 0"><b>' + esc(nm) + '</b> ' + fee + (p.cap ? ' <span class="chip gray">' + esc(p.cap) + '면</span>' : '') +
        '<p class="tiny">' + CD.fmtKm(p.km) + (p.op ? ' · ' + esc(p.op) : '') + (p.hours ? ' · ' + esc(p.hours) : '') + '</p>' +
        '<div class="links"><a href="' + esc(kakaoTo(pl)) + '" target="_blank" rel="noopener">길찾기</a><a href="' + esc(naverPin(pl)) + '" target="_blank" rel="noopener">네이버 지도</a></div></div>';
    }).join('') : '<p class="muted">등록된 주차장을 못 찾았어요. 아래 지도 앱 검색을 써 주세요.</p>') + links +
      '<p class="tiny" style="margin-top:8px">OpenStreetMap에 등록된 주차장이라 빠진 곳이 있을 수 있고, 요금·운영시간·빈자리는 실시간이 아니에요. 도착 전에 지도 앱에서 꼭 확인하세요.</p>';
  } catch (e) { if (box()) box().innerHTML = '<div class="warn">주차장 정보를 불러오지 못했어요 (' + esc(e.message || '') + ').</div>' + links; }
}

// 근처 추천 (날씨 + 실제 장소)
let recBase = 'gps', recCat = 'cafe';
const REC = { cafe: ['카페', 'nwr["amenity"="cafe"]["name"]', '카페'], food: ['맛집', 'nwr["amenity"~"^(restaurant|fast_food)$"]["name"]', '음식점'], dessert: ['디저트', 'nwr["shop"~"^(bakery|pastry|confectionery)$"]["name"];nwr["amenity"="ice_cream"]["name"]', '디저트'],
  bar: ['술집', 'nwr["amenity"~"^(bar|pub)$"]["name"]', '술집'], play: ['놀거리·전시', 'nwr["tourism"~"^(attraction|museum|gallery|viewpoint|theme_park|zoo|aquarium)$"]["name"];nwr["amenity"~"^(cinema|theatre|arts_centre)$"]["name"]', '관광지'], park: ['산책·공원', 'nwr["leisure"~"^(park|garden)$"]["name"]', '산책'] };
const KIND = { cafe: '카페', restaurant: '음식점', fast_food: '패스트푸드', bar: '바', pub: '펍', ice_cream: '아이스크림', bakery: '베이커리', pastry: '디저트', confectionery: '디저트', cinema: '영화관', theatre: '공연장', arts_centre: '문화공간', attraction: '명소', museum: '박물관', gallery: '갤러리', viewpoint: '전망', theme_park: '놀이공원', zoo: '동물원', aquarium: '아쿠아리움', park: '공원', garden: '정원',
  korean: '한식', japanese: '일식', chinese: '중식', italian: '양식', pizza: '피자', burger: '버거', chicken: '치킨', coffee_shop: '카페', sushi: '초밥', ramen: '라멘', noodle: '면', barbecue: '고기', bbq: '고기', steak_house: '스테이크', thai: '태국', vietnamese: '베트남', indian: '인도', mexican: '멕시칸', western: '양식', seafood: '해산물', dessert: '디저트', cake: '케이크', donut: '도넛' };
async function recSheet() {
  const chips = '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">' + Object.entries(REC).map(([k, v]) => '<button class="chip' + (k === recCat ? ' on' : ' gray') + '" data-act="recCat" data-k="' + k + '">' + v[0] + '</button>').join('') + '<button class="chip' + (petOnly ? ' on' : ' gray') + '" data-act="petOnly" data-r="rec">🐾 애견동반만</button></div>';
  openSheet('<h2>근처 추천<button class="btn sm line" data-act="close">닫기</button></h2>' + chips + '<p class="tiny">어디 근처?</p>' + baseChips(recBase, 'recBase') + '<div id="recWx" class="tiny"></div><div id="recList"><p class="muted">찾는 중…</p></div>');
  const box = () => document.getElementById('recList');
  let c; try { c = await resolveBase(recBase); } catch (e) { if (box()) box().innerHTML = locHelpHtml(e, 'recBase'); return; }
  getWeather(c).then(w => { const el = document.getElementById('recWx'); if (!el) return; const cur = w.current || {}, code = cur.weather_code, D = w.daily || {}, pr = (D.precipitation_probability_max || [])[0];
    const wet = code >= 51 || pr >= 60, cold = cur.apparent_temperature < 3, hot = cur.apparent_temperature > 29;
    el.innerHTML = '<div class="warn info" style="margin-bottom:8px">지금 ' + esc(c.name) + ' ' + Math.round(cur.temperature_2m) + '°C ' + WMO(code) + (pr != null ? ' · 비 올 확률 ' + pr + '%' : '') + ' → ' +
      (wet ? '비 소식이 있어요. 카페·전시처럼 실내 위주가 좋아요.' : cold ? '추워요. 따뜻한 실내 + 짧은 산책 추천!' : hot ? '더워요. 실내 위주로, 산책은 해 진 뒤에!' : '걷기 좋은 날씨예요. 산책·공원도 좋아요.') + '</div>'; }).catch(() => {});
  const R = REC[recCat], rad = recCat === 'play' || recCat === 'park' ? 2500 : 900;
  if (await kakaoOK()) {
    try { const K = petOnly ? [{ kw: '애견동반 ' + { cafe: '카페', food: '식당', dessert: '카페', bar: '술집', play: '가볼만한곳', park: '공원' }[recCat], cat: { cafe: 'CE7', food: 'FD6', dessert: 'CE7', bar: 'FD6' }[recCat] }]
        : { cafe: [{ cat: 'CE7' }], food: [{ cat: 'FD6' }], dessert: [{ kw: '디저트' }], bar: [{ kw: '술집' }], play: [{ cat: 'AT4' }, { cat: 'CT1' }], park: [{ kw: '공원' }] }[recCat];
      const kr = recCat === 'play' || recCat === 'park' ? 3000 : 1200; let all = [];
      for (const q of K) for (const pg of [1, 2]) { const res = await kSearch(Object.assign({ c, radius: kr, sort: 'acc', page: pg }, q)); all = all.concat(res.list); if (!res.more) break; }
      const seen = {}; all = all.filter(p => !seen[p.id] && (seen[p.id] = 1));
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      const pick = all.slice(0, 8).sort((a, b) => (a.dist || 0) - (b.dist || 0)); kCache = [];
      if (!box()) return;
      box().innerHTML = '<p class="tiny">기준: ' + esc(c.name) + ' · ' + all.length + '곳 중 ' + pick.length + '곳 골랐어요 (카카오)</p>' + (pick.length ? pick.map(p => kCard(p, c, true)).join('') : '<p class="muted">근처에 없어요. 다른 위치나 종류를 골라 보세요.</p>') +
        '<button class="btn wide line" style="margin-top:6px" data-act="recCat" data-k="' + recCat + '">다른 곳 추천받기</button>' + (petOnly ? '<div class="warn info" style="margin-top:8px">🐾 "애견동반"으로 검색한 결과예요. 실제 동반 가능 여부·크기 제한은 가기 전에 꼭 확인해 주세요.</div>' : '') + '<p class="tiny" style="margin-top:8px">카카오 장소 검색 결과예요. 영업 여부·가격은 "상세·리뷰"에서 확인해 주세요.</p>';
      return; } catch (e) { /* 아래 무료 지도로 */ }
  }
  const q = '[out:json][timeout:20];(' + R[1].split(';').map(x => x + '(around:' + rad + ',' + c.lat + ',' + c.lng + ');').join('') + ');out center tags 80;';
  try {
    const els = await overpass(q), seen = {};
    const list = els.map(e => { const t = e.tags || {}, ps = elPos(e); if (!ps || !t.name || seen[t.name]) return null; seen[t.name] = 1;
      return { name: t.name, lat: ps.lat, lng: ps.lng, km: CD.straightKm(c, ps), kind: KIND[t.cuisine] || KIND[t.amenity] || KIND[t.tourism] || KIND[t.leisure] || KIND[t.shop] || '', hours: t.opening_hours, addr: [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' '), web: t.website || '' }; }).filter(Boolean);
    // 가까운 곳 위주로 고르되 매번 조금씩 다르게
    list.sort((a, b) => a.km - b.km); const pool = list.slice(0, 24); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const pick = pool.slice(0, 8).sort((a, b) => a.km - b.km); window.__rec = pick; const nd = upcomingDates()[0];
    if (!box()) return;
    box().innerHTML = '<p class="tiny">기준: ' + esc(c.name) + ' · ' + list.length + '곳 중 ' + pick.length + '곳 골랐어요 · 직선거리</p>' + (pick.length ? pick.map((p, i) =>
      '<div class="card" style="padding:12px;margin:8px 0"><b>' + esc(p.name) + '</b>' + (p.kind ? ' <span class="chip gray">' + esc(p.kind) + '</span>' : '') +
      '<p class="tiny">' + CD.fmtKm(p.km) + (p.addr ? ' · ' + esc(p.addr) : '') + (p.hours ? ' · ' + esc(p.hours) : '') + '</p>' +
      '<div class="links"><a href="' + esc(naverPin(p)) + '" target="_blank" rel="noopener">네이버에서 보기</a><a href="' + esc(kakaoPin(p)) + '" target="_blank" rel="noopener">카카오맵</a>' +
      (nd ? '<a href="#" data-act="recAdd" data-i="' + i + '">「' + esc(nd.title) + '」에 추가</a>' : '') + '</div></div>').join('') : '<p class="muted">근처에 등록된 장소가 없어요. 다른 위치나 종류를 골라 보세요.</p>') +
      '<button class="btn wide line" style="margin-top:6px" data-act="recCat" data-k="' + recCat + '">다른 곳 추천받기</button>' +
      '<p class="tiny" style="margin-top:8px">OpenStreetMap에 등록된 실제 장소예요. 영업 여부·가격·평점은 정보가 없거나 오래됐을 수 있으니 네이버에서 확인해 주세요. AI가 지어낸 장소는 없어요.</p>';
  } catch (e) { if (box()) box().innerHTML = '<div class="warn">장소를 불러오지 못했어요 (' + esc(e.message || '') + '). 잠시 뒤 다시 시도해 주세요.</div><div class="links"><a href="' + esc(naverSearch(R[0], c)) + '" target="_blank" rel="noopener">네이버 지도에서 ' + R[0] + ' 검색</a></div>'; }
}

// 지도 (Leaflet + OpenStreetMap 타일)
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((ok, no) => { const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'; sc.onload = ok; sc.onerror = () => no(new Error('지도 라이브러리를 불러오지 못했어요')); document.head.appendChild(sc); });
}
async function mapSheet(focus) {
  const d = upcomingDates()[0];
  openSheet('<h2>' + (d ? esc(d.title) + ' 지도' : '지도') + '<button class="btn sm line" data-act="close">닫기</button></h2><div id="lmap" style="height:min(62vh,460px);border-radius:18px;overflow:hidden;background:#eaf4fb"></div>' +
    '<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm line" data-act="mapMe">📍 내 위치</button><button class="btn sm line" data-act="mapPark">🅿️ 주변 주차장</button>' + (d ? '<button class="btn sm line" data-act="openDate" data-id="' + d.id + '">데이트 열기</button>' : '') + '</div>' +
    '<p class="tiny" style="margin-top:6px">' + (d ? '번호 순서대로 선으로 이었어요 (직선, 실제 길 아님).' : '다가오는 데이트가 없어서 내 위치 주변을 보여 줘요.') + ' 지도: © OpenStreetMap 기여자</p><div id="lmapNote" style="margin-top:6px"></div>');
  const el = document.getElementById('lmap'); if (!el) return;
  const pts = [], items = [];
  if (d) { if (CD.hasCoord(d.origin || {})) items.push({ lat: d.origin.lat, lng: d.origin.lng, label: '출', color: '#7aa7d9', html: '<b>' + esc(d.origin.name || '출발지') + '</b>' });
    (d.places || []).filter(p => !p.skipped).forEach((p, i) => { if (CD.hasCoord(p)) items.push({ lat: p.lat, lng: p.lng, label: i + 1, color: '#5aa9e6', html: '<b>' + esc(p.name) + '</b><br>' + esc(p.category || '') + '<br><a href="' + esc(kakaoTo(p)) + '" target="_blank">길찾기</a> · <a href="' + esc(naverPin(p)) + '" target="_blank">네이버</a>' }); }); }
  items.forEach(x => pts.push([x.lat, x.lng]));
  const pinHtml = (txt, bg) => '<div style="background:' + bg + ';color:#fff;font-weight:800;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;border:3px solid #fff;box-shadow:0 2px 6px #0003;font-size:13px;font-family:Pretendard,sans-serif">' + txt + '</div>';
  let api;
  if (await kakaoOK()) {
    const K = kakao.maps, m = new K.Map(el, { center: new K.LatLng(SEOUL.lat, SEOUL.lng), level: 7 }); m.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
    let info = null; const pop = (pos, html) => { if (info) info.setMap(null); info = new K.CustomOverlay({ position: pos, yAnchor: 1.6, content: '<div style="background:#fff;border-radius:12px;padding:8px 10px;box-shadow:0 4px 14px #0002;font-size:13px;line-height:1.5;max-width:220px">' + html + '</div>' }); info.setMap(m); };
    api = { kind: 'kakao', view: (lat, lng, z) => { m.setCenter(new K.LatLng(lat, lng)); m.setLevel(z >= 16 ? 3 : z >= 15 ? 4 : 6); },
      pin: (lat, lng, label, color, html, open) => { const pos = new K.LatLng(lat, lng), node = document.createElement('div'); node.innerHTML = pinHtml(label, color); node.style.cursor = 'pointer'; node.onclick = () => pop(pos, html);
        new K.CustomOverlay({ position: pos, content: node, yAnchor: 0.5 }).setMap(m); if (open) pop(pos, html); },
      dot: (lat, lng, html) => { const pos = new K.LatLng(lat, lng); new K.Circle({ center: pos, radius: 12, strokeWeight: 3, strokeColor: '#fff', fillColor: '#ff7aa8', fillOpacity: 1 }).setMap(m); pop(pos, html); },
      fit: arr => { const b = new K.LatLngBounds(); arr.forEach(x => b.extend(new K.LatLng(x[0], x[1]))); m.setBounds(b, 40, 40, 40, 40); },
      line: arr => new K.Polyline({ path: arr.map(x => new K.LatLng(x[0], x[1])), strokeWeight: 4, strokeColor: '#5aa9e6', strokeOpacity: 0.75, strokeStyle: 'shortdash' }).setMap(m) };
    setTimeout(() => m.relayout(), 250);
  } else {
    try { await loadLeaflet(); } catch (e) { el.innerHTML = '<p class="muted" style="padding:16px">' + esc(e.message) + '</p>'; return; }
    const m = L.map(el, { zoomControl: true, attributionControl: true }).setView([SEOUL.lat, SEOUL.lng], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
    api = { kind: 'osm', view: (lat, lng, z) => m.setView([lat, lng], z), pin: (lat, lng, label, color, html, open) => { const mk = L.marker([lat, lng], { icon: L.divIcon({ className: '', html: pinHtml(label, color), iconSize: [28, 28], iconAnchor: [14, 14] }) }).addTo(m).bindPopup(html); if (open) mk.openPopup(); },
      dot: (lat, lng, html) => L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#ff7aa8', fillOpacity: 1 }).addTo(m).bindPopup(html).openPopup(),
      fit: arr => m.fitBounds(arr, { padding: [30, 30] }), line: arr => L.polyline(arr, { color: '#5aa9e6', weight: 4, opacity: 0.7, dashArray: '6 8' }).addTo(m) };
    setTimeout(() => m.invalidateSize(), 250);
  }
  window.__mapApi = api;
  const note = el.parentNode.querySelector('.tiny'); if (note && api.kind === 'kakao') note.innerHTML = note.innerHTML.replace('지도: © OpenStreetMap 기여자', '지도: 카카오맵');
  items.forEach(x => api.pin(x.lat, x.lng, x.label, x.color, x.html));
  if (pts.length > 1) { api.line(pts); api.fit(pts); } else if (pts.length === 1) api.view(pts[0][0], pts[0][1], 15);
  if (focus) { api.view(focus.lat, focus.lng, 16); api.pin(focus.lat, focus.lng, '★', '#ff7aa8', '<b>' + esc(focus.name) + '</b>', true); }
  else if (!pts.length) A.mapMe();
}


// ---------- 여행지 추천 (카카오) ----------
// 테마: 카카오 키워드 검색으로 찾고, 엉뚱한 결과(꽃집·주점 등)는 걸러요
const BAD = /공간대여|유흥|주점|친목|꽃집|꽃배달|출판|곱창|막창|부동산|학원|병원|약국|은행|주유|세차|정비|파티룸/;
const THEMES = {
  night: { n: '🌃 야경', kws: ['전망대', '야경 명소', '야간 명소'], skip: /CE7|FD6|AD5|PK6/ },
  spring: { n: '🌸 벚꽃·꽃', kws: ['벚꽃 명소', '꽃 축제', '수목원'], skip: /CE7|FD6|AD5|PK6/ },
  summer: { n: '🏖 바다·계곡', kws: ['해수욕장', '계곡', '물놀이'], need: /해수욕장|해변|계곡|워터|물놀이|수영/ },
  autumn: { n: '🍁 단풍·억새', kws: ['단풍 명소', '억새', '수목원'], skip: /CE7|FD6|AD5|PK6/ },
  winter: { n: '❄️ 일출·온천', kws: ['해돋이 명소', '온천', '눈썰매'], skip: /CE7|FD6|AD5|PK6/ },
  indoor: { n: '☔ 실내', kws: ['실내 데이트', '전시', '공방'], skip: /FD6|AD5|PK6/ },
  winterDay: { n: '❄️ 온천·겨울', kws: ['온천', '눈썰매장'], need: /온천|스파|눈썰매|스키/ },
  view: { n: '☕ 뷰 카페', kws: ['오션뷰 카페', '뷰 카페', '루프탑 카페'], cat: 'CE7' }
};
const SEASON_OF = m => m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
function themeArea() { // 검색에 붙일 지역 이름: "강원 강릉시 ..." → "강릉", "서울 성동구 ..." → "서울 성동구"
  const src = (trip.c.addr && trip.c.addr !== '지역 중심' ? trip.c.addr : trip.c.name || trip.q).split(' ');
  const city = src.find(t => /[시군]$/.test(t) && !/(특별시|광역시|특별자치시)$/.test(t) && t.length > 1);
  if (city) return city.replace(/[시군]$/, '');
  const gu = src.find(t => /구$/.test(t)); return gu ? src[0] + ' ' + gu : trip.q;
}
async function themeSearch(key, c, rad, area) {
  const T = THEMES[key], seen = {}, out = [];
  for (const kw of T.kws) {
    const res = await kSearch({ kw: (area ? area + ' ' : '') + (petOnly ? '애견동반 ' : '') + kw, cat: T.cat, c, radius: rad, sort: 'acc' }).catch(() => ({ list: [] }));
    res.list.forEach(x => { if (seen[x.id] || BAD.test(x.cat + x.name) || (T.skip && T.skip.test(x.group)) || (T.need && !T.need.test(x.cat + x.name))) return; seen[x.id] = 1; out.push(x); });
  }
  return out;
}

// 오늘 뭐 하지? (시간·날씨·위치 + 위시 + 카카오 장소)
let todo = { mode: 'auto', seq: 0, pick: null, c: null };
const HOME_IDEAS = [
  { e: '🎬', t: '같이 영화 보기', d: '둘 다 안 본 영화 하나 골라서 불 끄고 보기.' },
  { e: '🍳', t: '같이 요리하기', d: '냉장고 재료로 한 끼 같이 만들어 봐요.' },
  { e: '🛵', t: '배달 시켜 먹고 뒹굴기', d: '먹고 싶은 메뉴 하나씩 말하고 가위바위보로 정하기.' },
  { e: '💌', t: '서로에게 편지 쓰기', d: '열리는 날을 정해 두면 그날까지 숨겨져요.', act: 'letterNew', btn: '편지 쓰기' },
  { e: '📸', t: '사진 보며 추억 정리', d: '우리 기록에 사진이랑 한 줄씩 남겨요.', act: 'go', t2: 'mem', btn: '우리 기록 열기' },
  { e: '🎲', t: '보드게임·카드게임', d: '지는 사람이 설거지!' },
  { e: '🎧', t: '플레이리스트 바꿔 듣기', d: '요즘 꽂힌 노래 5곡씩 서로 들려주기.' },
  { e: '🗺', t: '다음 데이트 계획 짜기', d: '가고 싶은 곳에서 골라서 일정 만들어 봐요.', act: 'newDate', btn: '데이트 만들기' },
  { e: '🐾', t: '아이들이랑 산책', d: '다녀와서 산책 기록도 남겨요.', act: 'walkSheet', btn: '산책 기록', walk: true }
];
const hourLabel = h => h === 12 ? '낮 12시' : (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시';
function todoSlot(h, w) {
  const bad = w.wet || w.cold || w.hot;
  if (h < 10) return { n: '아침', why: '아침엔 브런치 한 끼', qs: [{ kw: '브런치' }], stay: 70 };
  if (h < 14) return { n: '점심', why: '점심 먹을 시간', qs: [{ cat: 'FD6' }], food: 1, stay: 70 };
  if (h < 17) return bad ? { n: '오후', why: (w.wet ? '비 소식이 있어서' : w.cold ? '추워서' : '더워서') + ' 실내 위주로', qs: [{ cat: 'CE7' }, { cat: 'CT1' }, { kw: '공방' }, { kw: '실내 데이트' }], stay: 80 }
    : { n: '오후', why: '걷기 좋은 오후', qs: [{ cat: 'CE7' }, { cat: 'AT4' }, { kw: '공원' }], stay: 80 };
  if (h < 21) return { n: '저녁', why: '저녁 먹을 시간', qs: [{ cat: 'FD6' }], food: 1, stay: 80 };
  return { n: '밤', why: bad ? '밤이라 가볍게 실내로' : '밤엔 한잔이나 야경', qs: [{ kw: '술집' }, { kw: '디저트 카페' }].concat(bad ? [] : [{ theme: 'night' }]), stay: 60 };
}
async function todoSheet(again) {
  const seq = ++todo.seq, h = Math.floor(CD.seoulNowMinutes() / 60);
  const chip = (k, n) => '<button class="chip' + (todo.mode === k ? ' on' : ' gray') + '" data-act="todoMode" data-k="' + k + '">' + n + '</button>';
  openSheet('<h2>🎲 오늘 뭐 하지?<button class="btn sm line" data-act="close">닫기</button></h2>' +
    '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">' + chip('auto', '🐻 알아서') + chip('out', '🚶 나가서') + chip('home', '🏠 집에서') + '</div>' +
    (todo.mode !== 'home' ? '<p class="tiny">어디 근처?</p>' + baseChips(recBase, 'todoBase') : '') +
    '<div id="todoBox"><div class="card tint" style="text-align:center;padding:22px"><p class="tiny">곰이 고르는 중…</p><p id="todoSpin" style="font-size:22px;font-weight:800;margin-top:6px">🎲</p></div></div>');
  if (homeWorld) homeWorld.play('roulette');
  const box = () => seq === todo.seq ? document.getElementById('todoBox') : null;
  let c = null, wx = null, w = { wet: false, cold: false, hot: false };
  try { c = await resolveBase(recBase); } catch (e) { if (todo.mode === 'out') { if (box()) box().innerHTML = locHelpHtml(e, 'todoBase'); return; } }
  if (c) { try { wx = await getWeather(c); const cur = wx.current || {}, pr = ((wx.daily || {}).precipitation_probability_max || [])[0];
    w = { wet: cur.weather_code >= 51 || pr >= 60, cold: cur.apparent_temperature < 3, hot: cur.apparent_temperature > 29, t: Math.round(cur.temperature_2m), s: WMO(cur.weather_code) }; } catch (e) { } }
  const late = h >= 23 || h < 7, mode = todo.mode === 'auto' ? (!c || late || (w.wet && w.cold) ? 'home' : 'out') : todo.mode;
  const wxTxt = w.s ? ' · ' + w.t + '°C ' + w.s : '';
  const autoWhy = todo.mode === 'auto' && mode === 'home' ? (!c ? '위치를 몰라서 집에서 할 거리로' : late ? '늦은 시간이라 집에서' : '비 오고 추워서 집에서') : '';
  let cands = [];
  if (mode === 'home') {
    const pets = petList().filter(p => !p.hidden).length, walkOK = pets && !w.wet && !late && h >= 7 && h < 21;
    S.wish.filter(x => x.type === '영화' || x.type === '음악').forEach(x => cands.push({ home: 1, e: x.type === '영화' ? '🎬' : '🎧', t: x.name, d: '가고 싶은 곳(위시)에 담아 둔 ' + x.type + (x.reason ? ' · ' + x.reason : ''), link: x.link, wish: 1 }));
    HOME_IDEAS.filter(x => !x.walk || walkOK).forEach(x => cands.push(Object.assign({ home: 1 }, x)));
    for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
    const wi = cands.findIndex(x => x.wish); if (wi > 0 && Math.random() < 0.6) cands.unshift(cands.splice(wi, 1)[0]);
  } else {
    const sl = todoSlot(h, w);
    if (!(await kakaoOK())) { if (box()) box().innerHTML = '<div class="warn">장소 검색(카카오)을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 뽑아 주세요.</div><button class="btn wide" style="margin-top:10px" data-act="todo">다시 뽑기</button>'; return; }
    let all = [];
    for (const q of sl.qs) {
      const rad = q.cat === 'FD6' || q.cat === 'CE7' || /브런치|술집|디저트/.test(q.kw || '') ? 1500 : 4000;
      if (q.theme) { all = all.concat((await themeSearch(q.theme, c, 8000, '')).slice(0, 8).map(p => Object.assign(p, { night: 1 }))); continue; }
      const kq = Object.assign({}, q); if (petOnly && kq.kw) kq.kw = '애견동반 ' + kq.kw; else if (petOnly) { kq.kw = '애견동반 ' + ({ FD6: '식당', CE7: '카페', CT1: '실내', AT4: '가볼만한곳' }[q.cat] || ''); }
      for (const pg of [1, 2]) { const r = await kSearch(Object.assign({ c, radius: rad, sort: 'acc', page: pg }, kq)).catch(() => ({ list: [] })); all = all.concat(r.list); if (!r.more) break; }
    }
    const seen = {}; all = all.filter(p => !seen[p.id] && (seen[p.id] = 1) && !BAD.test(p.cat + p.name) && p.group !== 'PK6' && p.group !== 'AD5' && !(sl.food && /카페|베이커리|제과|디저트|아이스크림|떡|간식/.test(p.cat)));
    // 위쪽(정확도 높은) 결과에 가중치를 두고 섞기
    all = all.map((p, i) => ({ p, s: Math.random() * (1 + i / 30) })).sort((a, b) => a.s - b.s).map(x => x.p);
    cands = all.map(p => ({ p, why: sl.why, stay: sl.stay }));
    const W = S.wish.filter(x => (sl.food ? x.type === '맛집' : /카페|이색|드라이브|맛집/.test(x.type)) && (x.likes && x.likes.him && x.likes.her || Math.random() < 0.5));
    if (W.length && Math.random() < 0.35) { const x = W[Math.floor(Math.random() * W.length)]; cands.unshift({ wishItem: x, why: '가고 싶은 곳에 담아 둔 ' + x.type }); }
    todo.slot = sl;
  }
  if (!box()) return;
  if (!cands.length) { box().innerHTML = '<p class="muted">근처에서 고를 곳을 못 찾았어요. 다른 위치를 고르거나 🏠 집에서를 눌러 보세요.</p>'; return; }
  // 이름이 빠르게 바뀌다가 멈추는 연출
  const names = cands.slice(0, 10).map(x => x.p ? x.p.name : x.wishItem ? x.wishItem.name : x.e + ' ' + x.t);
  for (let i = 0; i < 9; i++) { const el = document.getElementById('todoSpin'); if (!el || seq !== todo.seq) return; el.textContent = names[i % names.length]; await new Promise(r => setTimeout(r, 70 + i * 18)); }
  if (!box()) return;
  const top = cands[0]; todo.pick = top; todo.c = c; kCache = [];
  const head = '<p class="tiny" style="text-align:center">' + hourLabel(h) + wxTxt + (autoWhy ? ' → ' + autoWhy : top.why ? ' → ' + esc(top.why) : '') + '</p>';
  let html;
  if (top.home) {
    html = '<div class="card tint" style="text-align:center;padding:18px">' + head + '<p style="font-size:40px;margin:8px 0 2px">' + top.e + '</p><p style="font-size:22px;font-weight:800">' + esc(top.t) + '</p><p class="muted" style="margin-top:6px">' + esc(top.d) + '</p>' +
      (top.link ? '<p class="links" style="justify-content:center;margin-top:8px"><a href="' + esc(top.link) + '" target="_blank" rel="noopener">링크 열기</a></p>' : '') +
      (top.act ? '<button class="btn sm" style="margin-top:12px" data-act="' + top.act + '"' + (top.t2 ? ' data-t="' + top.t2 + '"' : '') + '>' + top.btn + '</button>' : '') + '</div>' +
      '<p class="tiny" style="margin:12px 0 4px">이런 것도 있어요</p>' + cands.slice(1, 4).map(x => '<div class="list-row"><span style="font-size:20px">' + x.e + '</span><div class="grow"><b>' + esc(x.t) + '</b><div class="tiny">' + esc(x.d) + '</div></div></div>').join('');
  } else if (top.wishItem) {
    const x = top.wishItem;
    html = '<div class="card tint" style="text-align:center;padding:18px">' + head + '<p style="font-size:22px;font-weight:800;margin-top:8px">' + esc(x.name) + '</p><p class="muted">' + esc(x.type) + (x.reason ? ' · ' + esc(x.reason) : '') + '</p>' +
      '<p class="links" style="justify-content:center;margin-top:8px">' + (x.link ? '<a href="' + esc(x.link) + '" target="_blank" rel="noopener">링크 열기</a>' : '') + '<a href="' + esc(naverSearch(x.name, c)) + '" target="_blank" rel="noopener">네이버에서 찾기</a></p></div>' +
      '<p class="tiny" style="margin:12px 0 4px">근처에는 이런 곳도 있어요 (카카오)</p>' + cands.slice(1, 4).map(y => kCard(y.p, c, true)).join('');
  } else {
    const p = top.p, i = kCache.push(p) - 1;
    html = '<div class="card tint" style="text-align:center;padding:18px">' + head + '<p style="font-size:22px;font-weight:800;margin-top:8px">' + (p.night ? '🌃 ' : '') + esc(p.name) + '</p><p class="muted">' + esc(p.kind) + (distTxt(p, c) ? ' · ' + distTxt(p, c) : '') + '</p><p class="tiny">' + esc(p.addr) + '</p>' +
      '<p class="links" style="justify-content:center;margin-top:8px">' + (p.url ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">상세·리뷰</a>' : '') + '<a href="' + esc(kakaoTo(p)) + '" target="_blank" rel="noopener">길찾기</a><a href="#" data-act="kWish" data-i="' + i + '">♥ 가고 싶은 곳</a></p>' +
      '<button class="btn sm" style="margin-top:12px" data-act="todoMake">오늘 데이트에 넣기</button></div>' +
      '<p class="tiny" style="margin:12px 0 4px">이런 곳도 있어요</p>' + cands.slice(1, 4).map(y => y.p ? kCard(y.p, c, true) : '').join('') +
      (petOnly ? '<div class="warn info" style="margin-top:8px">🐾 "애견동반"으로 검색한 결과예요. 동반 가능 여부는 가기 전에 꼭 확인해 주세요.</div>' : '');
  }
  box().innerHTML = html + '<button class="btn wide" style="margin-top:12px" data-act="todo">🎲 다시 뽑기</button>' +
    '<p class="tiny" style="margin-top:8px">' + (top.home ? '집에서 할 거리는 앱에 넣어 둔 목록과 위시(영화·음악)에서 골라요.' : '카카오 장소 검색에서 지금 시간·날씨에 맞는 곳을 골라요. 영업 여부는 "상세·리뷰"에서 확인해 주세요.') + '</p>';
}
function todoMake() {
  const p = todo.pick && todo.pick.p; if (!p) return; const t = today();
  let d = S.dates.find(x => x.date === t);
  if (!d) { const now = CD.seoulNowMinutes(), st = Math.ceil((now + 30) / 30) * 30;
    d = { id: uid(), places: [], segs: {}, expenses: [], checklist: [], status: 'planned', createdBy: S.me, privMemo: {}, title: '오늘 데이트', date: t, days: 1, startTime: mm2hm(Math.min(st, 23 * 60)), endTime: mm2hm(Math.min(st + 180, 23 * 60 + 59)), region: '', transport: 'car',
      origin: { name: '출발지' }, origin2: { name: '' }, meet: '', final: { name: '' }, budget: null, memo: '"오늘 뭐 하지?"에서 만든 데이트', updatedBy: S.me, updatedAt: Date.now() };
    S.dates.push(d); }
  d.places = d.places || []; if (d.places.some(x => x.name === p.name)) return toast('이미 들어 있어요.');
  const cat = p.night ? '관광지' : kCatToApp(p) === '기타' ? '관광지' : kCatToApp(p);
  d.places.push({ id: uid(), addedBy: S.me, name: p.name, lat: p.lat, lng: p.lng, address: p.addr, phone: p.phone, link: p.url || kakaoPin(p), source: 'kakao', category: cat, day: 1, stayMin: (todo.slot && todo.slot.stay) || 70,
    reservation: { status: 'none' }, parking: {}, lodging: {}, memo: '오늘 뭐 하지? · 카카오 장소 · ' + p.cat, verifiedAt: '', updatedBy: S.me });
  save('오늘 데이트에 추가: ' + p.name); closeSheet(); route.dateId = d.id; route.sub = 'route'; go('date'); toast('「' + d.title + '」에 ' + p.name + ' 넣었어요');
}

const TRIP = [['AT4', '볼거리'], ['FD6', '맛집'], ['CE7', '카페'], ['CT1', '문화·전시'], ['AD5', '숙소'], ['PK6', '주차장']];
let trip = { q: '', c: null, cands: [], cat: 'AT4', rad: 5000, page: 1, list: [], more: false }, petOnly = false;
try { const t0 = JSON.parse(localStorage.getItem('clouddate.trip') || 'null'); if (t0 && t0.c) Object.assign(trip, { q: t0.q, c: t0.c }); } catch (e) { }
function themeChips() {
  const cur = SEASON_OF(CD.parse(today()).m), keys = [cur, 'night', 'view', 'indoor'].concat(['spring', 'summer', 'autumn', 'winter'].filter(k => k !== cur));
  return keys.map(k => '<button class="chip' + ('T:' + k === trip.cat ? ' on' : ' gray') + '" data-act="tripCat" data-k="T:' + k + '">' + THEMES[k].n + (k === cur ? ' <small>이번 계절</small>' : '') + '</button>').join('');
}
function tripSheet() {
  const tabs = TRIP.map(([k, n]) => '<button class="chip' + (k === trip.cat ? ' on' : ' gray') + '" data-act="tripCat" data-k="' + k + '">' + n + '</button>').join('');
  const rads = [[2000, '2km'], [5000, '5km'], [10000, '10km'], [20000, '20km']].map(([v, n]) => '<button class="chip' + (v === trip.rad ? ' on' : ' gray') + '" data-act="tripRad" data-k="' + v + '">' + n + '</button>').join('');
  openSheet('<h2>여행지 추천<button class="btn sm line" data-act="close">닫기</button></h2>' +
    '<p class="tiny">가는 곳을 적으면 근처 볼거리·맛집·카페·숙소를 찾아 줘요. 예: 포항, 강릉 안목해변, 경주 황리단길</p>' +
    '<div class="row" style="gap:6px;margin:8px 0"><input class="in" id="tr-q" style="flex:1" placeholder="여행지 입력" value="' + esc(trip.q) + '"><button class="btn" data-act="tripGo">찾기</button></div>' +
    (trip.c ? '<p class="tiny">기준: <b>' + esc(trip.c.name) + '</b> ' + esc(trip.c.addr || '') + (trip.cands.length > 1 ? ' · <a href="#" data-act="tripPick">다른 곳?</a>' : '') + '</p><div id="trWx" class="tiny" style="margin:6px 0"></div>' +
      '<button class="btn wide pink" style="margin:6px 0 10px" data-act="course">🗺 ' + esc(themeArea()) + ' 하루 코스 짜 줘</button>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0 4px">' + tabs + '</div><div class="row" style="gap:6px;flex-wrap:wrap;margin:4px 0 4px">' + themeChips() + '</div><div class="row" style="gap:6px;margin-bottom:6px"><button class="chip' + (petOnly ? ' on' : ' gray') + '" data-act="petOnly" data-r="trip">🐾 애견동반만</button></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><span class="tiny">반경</span>' + rads + '</div><div id="trList"><p class="muted">찾는 중…</p></div>' : ''));
  const q = document.getElementById('tr-q'); q.addEventListener('keydown', ev => { if (ev.key === 'Enter') A.tripGo(); });
  if (!trip.c) { setTimeout(() => q.focus(), 100); return; }
  getWeather(trip.c).then(w => { const el = document.getElementById('trWx'); if (!el) return; const D = w.daily || {};
    el.innerHTML = '<div class="warn info">' + esc(trip.c.name) + ' 날씨 · 오늘 ' + (wxDayLine(w, today()) || '-') + (D.time && D.time[1] ? '<br>내일 ' + wxDayLine(w, D.time[1]) : '') + '</div>'; }).catch(() => {});
  tripLoad(true);
}

// ---------- 하루 코스 자동 짜기 (카카오 검색 + 가까운 순 연결, AI 아님) ----------
let course = null;
const COURSE_SLOTS = season => [
  { k: 'spot', label: '볼거리', at: 'AT4', kw: '가볼만한곳', stay: 90, icon: '📍' },
  { k: 'lunch', label: '점심', at: 'FD6', kw: '맛집', stay: 70, icon: '🍽' },
  { k: 'cafe', label: '카페', theme: 'view', at: 'CE7', kw: '카페', stay: 60, icon: '☕' },
  { k: 'season', label: THEMES[season].n.replace(/^\S+ /, ''), theme: season === 'winter' ? 'winterDay' : season, stay: 80, icon: THEMES[season].n.split(' ')[0] },
  { k: 'dinner', label: '저녁', at: 'FD6', kw: '맛집', stay: 80, icon: '🍽' },
  { k: 'night', label: '야경', theme: 'night', stay: 40, icon: '🌃' }
];
async function buildCourse(shuffle) {
  const area = themeArea(), c = trip.c, rad = Math.max(trip.rad, 12000), season = SEASON_OF(CD.parse(course.date).m);
  const slots = COURSE_SLOTS(season), used = {}, picks = [];
  for (const sl of slots) {
    let pool = sl.theme ? await themeSearch(sl.theme, c, rad, area) : [];
    if (pool.length < 3 && sl.at) { const r0 = await kSearch({ kw: (area ? area + ' ' : '') + (petOnly && sl.at !== 'AT4' ? '애견동반 ' : '') + sl.kw, cat: sl.at, c, radius: rad, sort: 'acc' }).catch(() => ({ list: [] })); pool = pool.concat(r0.list.filter(x => !BAD.test(x.cat + x.name))); }
    const food = k => k === 'lunch' || k === 'dinner' || k === 'cafe';
    if (sl.k === 'lunch' || sl.k === 'dinner') pool = pool.filter(x => !/제과|베이커리|카페|디저트|아이스크림|간식|떡/.test(x.cat));
    pool = pool.filter(x => !used[x.id] && !picks.some(p => p.p.name === x.name || (!food(sl.k) && !food(p.sl.k) && CD.straightKm(p.p, x) < 0.7))).slice(0, 12); // 비슷한 곳(700m 안 볼거리) 겹치지 않게
    if (!pool.length) continue;
    const prev = picks.length ? picks[picks.length - 1].p : null;
    // 점수: 인기(검색 순위) + 앞 장소와의 거리. "다시 짜기"는 약간 섞어요
    const score = (x, i) => i * 1.2 + (prev ? CD.straightKm(prev, x) : 0) * (sl.k === 'lunch' || sl.k === 'dinner' || sl.k === 'cafe' ? 1.6 : 0.7) + (shuffle ? Math.random() * 6 : 0);
    const best = pool.map((x, i) => [x, score(x, i)]).sort((a, b) => a[1] - b[1])[0][0];
    used[best.id] = 1; picks.push({ sl, p: best });
  }
  // 시간표: 시작 시각 + 머무는 시간 + 이동(직선거리×1.4 ÷ 시속 30km 어림)
  let t = CD.hm2min ? CD.hm2min(course.start) : (+course.start.slice(0, 2)) * 60 + (+course.start.slice(3)), km = 0;
  const dusk = { spring: 19 * 60, summer: 19 * 60 + 50, autumn: 18 * 60 + 20, winter: 17 * 60 + 40 }[season]; // 야경은 해 진 뒤로
  picks.forEach((x, i) => { if (i) { const d = CD.straightKm(picks[i - 1].p, x.p) * 1.4; km += d; t += Math.max(5, Math.round(d / 30 * 60 / 5) * 5); } if (x.sl.k === 'night') t = Math.max(t, dusk); if (x.sl.k === 'dinner') t = Math.max(t, 17 * 60 + 30); if (x.sl.k === 'lunch') t = Math.max(t, 11 * 60 + 30); x.at = t; t += x.sl.stay; });
  course.picks = picks; course.km = km; course.end = t;
}
const mm2hm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function courseHtml() {
  if (!course.picks) return '<p class="muted">코스 짜는 중… (장소 여러 개를 찾느라 몇 초 걸려요)</p>';
  if (!course.picks.length) return '<p class="muted">장소를 찾지 못했어요. 여행지를 조금 더 넓게(도시 이름) 적어 보세요.</p>';
  kCache = [];
  return course.picks.map((x, i) => '<div class="dd" style="align-items:flex-start"><span class="badge">' + mm2hm(x.at) + '</span><div class="grow"><p class="tiny">' + x.sl.icon + ' ' + esc(x.sl.label) + (i ? ' · 앞 장소에서 약 ' + CD.straightKm(course.picks[i - 1].p, x.p).toFixed(1) + 'km' : '') + '</p>' + kCard(Object.assign({}, x.p, { dist: null }), null, false).replace('class="card" style="padding:12px;margin:8px 0"', 'class="card" style="padding:10px;margin:4px 0"') + '</div></div>').join('') +
    '<p class="tiny">총 이동 약 ' + course.km.toFixed(1) + 'km · ' + mm2hm(course.end) + '쯤 끝나요. 시간은 직선거리로 어림잡은 값이라 데이트로 만든 뒤 "경로 자동 계산"으로 실제 거리를 확인해 주세요.</p>';
}
async function courseSheet(shuffle) {
  if (!course || course.area !== trip.c.name) { const sat = CD.addDays(today(), (6 - new Date(today() + 'T00:00:00Z').getUTCDay() + 7) % 7 || 7); course = { area: trip.c.name, date: sat, start: '11:00' }; }
  course.picks = null;
  const draw = () => openSheet('<h2>' + esc(themeArea()) + ' 하루 코스<button class="btn sm line" data-act="trip">뒤로</button></h2>' +
    '<div class="grid2">' + inp('co-date', '언제', course.date, { type: 'date' }) + inp('co-start', '출발 시각', course.start, { type: 'time' }) + '</div>' +
    '<p class="tiny">' + THEMES[SEASON_OF(CD.parse(course.date).m)].n + ' 계절 테마 + 야경까지 넣어서, 가까운 곳끼리 이어 짰어요.' + (petOnly ? ' 🐾 애견동반으로 찾았어요.' : '') + '</p><div id="coBody" style="margin-top:8px">' + courseHtml() + '</div>' +
    (course.picks && course.picks.length ? '<div class="grid2" style="margin-top:10px"><button class="btn line" data-act="courseRe">다른 코스로</button><button class="btn pink" data-act="courseMake">이 코스로 데이트 만들기</button></div>' : ''));
  draw();
  ['co-date', 'co-start'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', () => { course.date = val('co-date') || course.date; course.start = val('co-start') || course.start; courseSheet(false); }); });
  if (!(await kakaoOK())) { const b = document.getElementById('coBody'); if (b) b.innerHTML = '<div class="warn">카카오 검색을 불러오지 못했어요.</div>'; return; }
  await buildCourse(shuffle); if (document.getElementById('coBody')) { draw(); ['co-date', 'co-start'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', () => { course.date = val('co-date') || course.date; course.start = val('co-start') || course.start; courseSheet(false); }); }); }
}
async function tripLoad(reset) {
  const box = () => document.getElementById('trList');
  if (!(await kakaoOK())) { if (box()) box().innerHTML = '<div class="warn">카카오 장소 검색을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</div><div class="links"><a href="' + esc(naverSearch(trip.q + ' ' + (TRIP.find(x => x[0] === trip.cat) || [])[1])) + '" target="_blank" rel="noopener">네이버 지도에서 검색</a></div>'; return; }
  if (reset) { trip.page = 1; trip.list = []; kCache = []; }
  try {
    const word = (petOnly && trip.cat !== 'PK6' ? '애견동반 ' : '') + { AT4: '가볼만한곳', FD6: '맛집', CE7: '카페', CT1: '전시', AD5: (petOnly ? '펜션' : '숙소'), PK6: '주차장' }[trip.cat];
    const area = trip.c.addr === '지역 중심' ? trip.c.name.split(' ').slice(-1)[0] : trip.q;
    const petSpots = async () => { const seen = {}, out = []; // 애견동반 볼거리: 놀이터·펫파크 + 동반 가능 장소(카페·식당·숙소 제외)
      for (const [kw, f] of [[' 애견놀이터'], [' 펫파크'], [' 애견동반', 1]]) { const r0 = await kSearch({ kw: area + kw, c: trip.c, radius: trip.rad, sort: 'acc' }).catch(() => ({ list: [] }));
        r0.list.forEach(x => { if (seen[x.id] || (f && /CE7|FD6|AD5|PK6/.test(x.group))) return; seen[x.id] = 1; out.push(x); }); }
      return { list: out, more: false, total: out.length }; };
    if (trip.cat.startsWith('T:')) { const list = await themeSearch(trip.cat.slice(2), trip.c, Math.max(trip.rad, 10000), themeArea()); trip.list = list; if (!box()) return;
      box().innerHTML = '<p class="tiny">' + THEMES[trip.cat.slice(2)].n + ' · ' + list.length + '곳 (반경 ' + Math.max(trip.rad, 10000) / 1000 + 'km)</p>' + (list.length ? list.map(p => kCard(p, trip.c, true)).join('') : '<p class="muted">이 근처에서는 찾지 못했어요. 다른 테마를 골라 보세요.</p>') +
        '<p class="tiny" style="margin-top:8px">카카오에서 "' + esc(themeArea()) + ' ' + esc(THEMES[trip.cat.slice(2)].kws.join(' / ')) + '"로 찾은 장소예요. 꽃·단풍 시기, 야간 개장, 운영 여부는 그해 상황에 따라 달라요.</p>'; return; }
    const res = petOnly && trip.cat === 'AT4' ? (trip.page > 1 ? { list: [], more: false } : await petSpots()) : trip.cat === 'PK6' ? await kSearch({ cat: 'PK6', c: trip.c, radius: trip.rad, sort: 'dist', page: trip.page })
      : await kSearch({ kw: area + ' ' + word, cat: petOnly && trip.cat === 'AT4' ? null : trip.cat, c: trip.c, radius: trip.rad, sort: 'acc', page: trip.page });
    trip.list = trip.list.concat(res.list); trip.more = res.more; if (!box()) return;
    box().innerHTML = '<p class="tiny">' + (res.total || trip.list.length) + '곳 중 ' + trip.list.length + '곳 · ' + (trip.cat === 'PK6' ? '가까운 순' : '카카오 검색 인기 순') + '</p>' +
      (trip.list.length ? trip.list.map(p => kCard(p, trip.c, true)).join('') : '<p class="muted">반경 안에 없어요. 반경을 넓혀 보세요.</p>') +
      (trip.more && trip.page < 3 ? '<button class="btn wide line" style="margin-top:6px" data-act="tripMore">더 보기</button>' : '') +
      (petOnly && trip.cat !== 'PK6' ? '<div class="warn info" style="margin-top:8px">🐾 "애견동반"으로 검색한 결과예요. 실제로 들어갈 수 있는지, 몇 kg까지·몇 마리까지 되는지는 가기 전에 꼭 전화나 "상세·리뷰"로 확인해 주세요.</div>' : '') + '<p class="tiny" style="margin-top:8px">카카오 장소 검색 결과예요. 순서는 카카오 검색 순서라 실제 평점 순위와는 달라요. 영업 여부·가격·리뷰는 "상세·리뷰"에서 확인해 주세요.</p>';
  } catch (e) { if (box()) box().innerHTML = '<div class="warn">검색하지 못했어요 (' + esc(e.message) + ').</div>'; }
}


// ---------- 우리 아이들 (반려동물) : S.house 안에 저장 (서버 couples.house) ----------
const PETDEF = () => (window.CloudWorld ? CloudWorld.World.prototype.PETS : []);
const hexOf = n => '#' + ('000000' + Number(n).toString(16)).slice(-6);
function petList() { const o = (S.house && S.house.pets) || {}; return PETDEF().map(d => Object.assign({}, d, o[d.key] || {})); }
const petName = k => (petList().find(p => p.key === k) || {}).name || k;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + ((c - 0xac00) % 28 ? a : b); };
function applyPets() { petSig = JSON.stringify((S.house && S.house.pets) || {}); [homeWorld, mainWorld].forEach(w => w && w.setPets && w.setPets(S.house.pets || {})); }
function petCard() {
  const P = petList(), t = today(), wk = walkInfo();
  const bd = p => { if (!p.birthday) return ''; const a = CD.anniversaries({ birthdays: [{ name: p.name, date: p.birthday }] }, t, 366)[0]; return a ? ' · 생일 ' + CD.dLabel(a.dday) : ''; };
  const W = wk.todayRec;
  return '<div class="card"><h2>우리 아이들<button class="more" data-act="petAll">꾸미기</button></h2>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap">' + P.map(p => '<button class="chip' + (p.hidden ? ' gray' : '') + '" style="padding:8px 12px" data-act="petEdit" data-k="' + p.key + '"><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + hexOf(p.color) + ';border:1px solid #0002;margin-right:6px;vertical-align:-1px"></i>' + esc(p.name) + '<span class="tiny">' + bd(p) + (p.hidden ? ' · 숨김' : '') + '</span></button>').join('') + '</div>' +
    '<h3 style="margin:16px 0 6px;font-size:15px">오늘 산책</h3>' +
    (W ? '<p><b>🐾 산책 완료!</b> ' + ['him', 'her'].filter(w => W.by && W.by[w]).map(nm).map(esc).join(', ') + (W.pets && W.pets.length ? ' · ' + W.pets.map(petName).map(esc).join(', ') : '') + (W.min ? ' · ' + W.min + '분' : '') + '</p>' : '<p class="muted">오늘은 아직 산책 전이에요.</p>') +
    '<div class="row" style="gap:4px;margin:8px 0">' + wk.days.map(d => '<div style="flex:1;text-align:center"><div style="width:26px;height:26px;margin:0 auto;border-radius:50%;display:grid;place-items:center;font-size:13px;background:' + (d.done ? '#FFE3EA' : '#F2E6EB55') + '">' + (d.done ? '🐾' : '') + '</div><span class="tiny">' + d.w + '</span></div>').join('') + '</div>' +
    (wk.streak > 1 ? '<p class="tiny">' + wk.streak + '일 연속 산책 중!</p>' : '') +
    '<button class="btn wide ' + (W && W.by && W.by[S.me] ? 'line' : 'pink') + '" style="margin-top:8px" data-act="walkSheet">' + (W && W.by && W.by[S.me] ? '산책 기록 고치기' : '산책 다녀왔어요') + '</button></div>';
}
function walkInfo() {
  const L = (S.house && S.house.walks) || {}, t = today(), WD = '일월화수목금토';
  const days = []; for (let i = 6; i >= 0; i--) { const d = CD.addDays(t, -i); days.push({ d, w: i ? WD[new Date(d + 'T00:00:00Z').getUTCDay()] : '오늘', done: !!L[d] }); }
  let streak = 0; for (let i = L[t] ? 0 : 1; i < 400; i++) { if (L[CD.addDays(t, -i)]) streak++; else break; }
  return { days, streak, todayRec: L[t] };
}
let walkSel = null, walkMin = 30;
function walkSheet() {
  const t = today(), W = (S.house.walks || {})[t] || {}, P = petList().filter(p => !p.hidden);
  if (!walkSel) walkSel = W.pets ? W.pets.slice() : P.filter(p => p.kind !== 'cat').map(p => p.key);
  if (W.min) walkMin = W.min;
  openSheet('<h2>오늘 산책<button class="btn sm line" data-act="close">닫기</button></h2><p class="tiny">같이 나간 아이들</p><div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0 12px">' +
    P.map(p => '<button class="chip' + (walkSel.includes(p.key) ? ' on' : ' gray') + '" data-act="walkPet" data-k="' + p.key + '">' + esc(p.name) + '</button>').join('') + '</div><p class="tiny">얼마나 걸었어요?</p><div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0 12px">' +
    [10, 20, 30, 45, 60, 90].map(m => '<button class="chip' + (m === walkMin ? ' on' : ' gray') + '" data-act="walkMin" data-k="' + m + '">' + m + '분</button>').join('') + '</div>' +
    '<button class="btn wide pink" data-act="walkSave">저장</button>' + (W.by && W.by[S.me] ? '<button class="btn wide ghost" style="margin-top:8px" data-act="walkDel">오늘 기록 지우기</button>' : ''));
}
function petEditor(k) {
  const p = petList().find(x => x.key === k), W = CloudWorld.World.prototype;
  const sw = (list, cur, act) => '<div class="row" style="gap:8px;flex-wrap:wrap;margin:6px 0 12px">' + list.map(([n, c]) => '<button data-act="' + act + '" data-k="' + c + '" title="' + n + '" aria-label="' + n + '" style="width:38px;height:38px;border-radius:50%;background:' + hexOf(c) + ';border:' + (c === cur ? '3px solid #D9577F' : '1px solid #0002') + '"></button>').join('') + '</div>';
  openSheet('<h2>' + esc(p.name) + ' 꾸미기<button class="btn sm line" data-act="close">닫기</button></h2>' +
    inp('pe-name', '이름', p.name, { max: 10 }) + inp('pe-bday', '생일', p.birthday || '', { type: 'date', hint: '우리집·캘린더에 생일이 떠요' }) +
    '<p class="tiny">털색</p>' + sw(W.PET_COLORS, p.color, 'petColor') +
    '<p class="tiny">소품</p><div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0 12px">' + W.ACCS.map(([a, n]) => '<button class="chip' + (a === p.acc ? ' on' : ' gray') + '" data-act="petAcc" data-k="' + a + '">' + n + '</button>').join('') + '</div>' +
    (p.acc !== 'none' ? '<p class="tiny">소품 색</p>' + sw(W.ACC_COLORS, p.accColor, 'petAccColor') : '') +
    '<label class="list-row"><span class="grow">화면에서 숨기기</span><input type="checkbox" id="pe-hidden" style="width:24px;height:24px"' + (p.hidden ? ' checked' : '') + '></label>' +
    '<button class="btn wide pink" data-act="petSave" data-k="' + k + '">저장</button>' + (S.house.pets && S.house.pets[k] ? '<button class="btn wide ghost" style="margin-top:8px" data-act="petReset" data-k="' + k + '">처음 모습으로</button>' : ''));
  petDraft = { key: k, color: p.color, acc: p.acc, accColor: p.accColor };
}
let petDraft = null;
function petPreview() { const o = Object.assign({}, S.house.pets || {}); o[petDraft.key] = Object.assign({}, o[petDraft.key] || {}, { color: petDraft.color, acc: petDraft.acc, accColor: petDraft.accColor }); [homeWorld, mainWorld].forEach(w => w && w.setPets(o)); }

// 챙길 일 (미용·병원·접종 등). 반복 주기가 있으면 "했어요" 누를 때 다음 날짜로
const CARE = [['미용', 42], ['병원', 0], ['예방접종', 365], ['심장사상충약', 30], ['구충제', 90], ['목욕', 14], ['사료 주문', 30], ['간식·용품 주문', 0], ['기타', 0]];
const EVERY = [[0, '반복 안 함'], [7, '매주'], [14, '2주마다'], [28, '4주마다'], [42, '6주마다'], [56, '8주마다'], [30, '한 달마다'], [90, '3개월마다'], [180, '6개월마다'], [365, '1년마다']];
const careList = () => ((S.house && S.house.care) || []).slice().sort((a, b) => a.next.localeCompare(b.next));
const careTitle = c => '🐾 ' + (c.pets || []).map(petName).join('·') + ' ' + c.kind;
function careCard() {
  const L = careList(), t = today(), log = ((S.house && S.house.careLog) || []).slice(-3).reverse();
  return '<div class="card"><h2>아이들 챙길 일<button class="more" data-act="careAdd">추가</button></h2>' +
    (L.length ? L.map(c => { const dd = CD.diffDays(t, c.next);
      return '<div class="dd"><span class="badge' + (dd <= 0 ? ' today' : '') + '">' + (dd < 0 ? '지남' : CD.dLabel(dd)) + '</span><div class="grow"><b>' + esc(careTitle(c)) + '</b><div class="tiny">' + CD.korDate(c.next, true) + (c.time ? ' ' + c.time : '') + (c.every ? ' · ' + (EVERY.find(e => e[0] === c.every) || [0, c.every + '일마다'])[1] : '') + (c.memo ? ' · ' + esc(c.memo) : '') + '</div></div>' +
        '<button class="btn sm ' + (dd <= 1 ? 'pink' : 'line') + '" data-act="careDone" data-id="' + c.id + '">했어요</button><button class="btn sm line" data-act="careEdit" data-id="' + c.id + '" aria-label="고치기">✎</button></div>'; }).join('')
      : '<p class="muted">미용, 병원, 예방접종, 심장사상충약, 사료 주문 같은 걸 넣어 두면 캘린더와 이번 주 일정에 같이 떠요.</p>') +
    (log.length ? '<p class="tiny" style="margin-top:10px">최근: ' + log.map(x => CD.shortDate(x.d) + ' ' + esc(x.pets.map(petName).join('·') + ' ' + x.kind)).join(' / ') + '</p>' : '') + '</div>';
}
let careDraftPets = null;
function careEditor(id) {
  const c = id ? (S.house.care || []).find(x => x.id === id) : null, P = petList();
  careDraftPets = c ? c.pets.slice() : [];
  openSheet('<h2>' + (c ? '챙길 일 고치기' : '챙길 일 추가') + '<button class="btn sm line" data-act="close">닫기</button></h2>' +
    sel('ca-kind', '무엇을', c ? c.kind : '미용', CARE.map(k => [k[0], k[0]])) +
    '<p class="tiny">누구</p><div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0 12px" id="caPets">' + P.map(p => '<button class="chip' + (careDraftPets.includes(p.key) ? ' on' : ' gray') + '" data-act="carePet" data-k="' + p.key + '">' + esc(p.name) + '</button>').join('') + '</div>' +
    '<div class="grid2">' + inp('ca-date', '날짜', c ? c.next : today(), { type: 'date' }) + inp('ca-time', '시간', c ? c.time || '' : '', { type: 'time' }) + '</div>' +
    sel('ca-every', '반복', c ? c.every : 42, EVERY) + inp('ca-memo', '메모', c ? c.memo || '' : '', { ph: '예: OO동물병원, 3차 접종', max: 60 }) +
    '<button class="btn wide pink" data-act="careSave"' + (c ? ' data-id="' + c.id + '"' : '') + '>저장</button>' + (c ? '<button class="btn wide ghost" style="margin-top:8px" data-act="careDel" data-id="' + c.id + '">삭제</button>' : ''));
  const ks = document.getElementById('ca-kind'); if (ks && !c) ks.addEventListener('change', () => { const d = CARE.find(k => k[0] === ks.value); if (d) document.getElementById('ca-every').value = d[1]; });
}

// 반려동물 눌렀을 때
const PET_LINES = {
  ari: ['아리가 꼬리를 살랑살랑 흔들어요', '아리가 골골송을 불러요', '아리가 눈을 천천히 깜빡여요 (사랑한다는 뜻이래요)'],
  jjokkomi: ['쪼꼬미 엄마가 아이들을 챙겨요', '쪼꼬미가 꼬리를 흔들어요', '쪼꼬미가 간식 냄새를 맡았어요'],
  ddonggeul: ['똥글이가 동글동글 뛰어요', '똥글이가 공 던져 달래요', '똥글이가 배를 보여 줘요'],
  jjokko: ['쪼꼬가 리본 자랑해요', '쪼꼬가 폴짝폴짝 뛰어요', '쪼꼬가 안아 달래요'],
  kkakka: ['까까가 귀를 쫑긋 세웠어요', '까까가 왈! 하고 짖어요', '까까가 꼬리를 붕붕 흔들어요']
};
function petToast(d) { const L = PET_LINES[d.key] || [d.name + '가 좋아해요']; toast('🐾 ' + L[Math.floor(Math.random() * L.length)]); }

// ---------- 동작 ----------
const notReady = (what, why) => openSheet('<h2>' + esc(what) + '<button class="btn sm line" data-act="close">닫기</button></h2><span class="chip yel">연결 필요</span><p class="muted" style="margin-top:10px">' + why + '</p>');
const A = {
  close: closeSheet,
  go: b => go(b.dataset.t),
  na: b => notReady(b.dataset.what, b.dataset.what === '초대코드' ? 'Supabase(로그인·DB)를 연결한 운영 앱에서 초대코드가 발급돼요. 안내서의 “3. Supabase 설정”을 따라 해 주세요.' : '이 기능은 아직 제공되지 않아요.'),
  quick: b => { const q = b.dataset.q;
    if (q === 'newDate') dateEditor(); else if (q === 'heart') go('us');
    else if (q === 'go:cal') go('cal'); else if (q === 'memory') go('mem');
    else if (q === 'ai') A.ai(); else if (q === 'trip') tripSheet();
    else if (q === 'addPlace') { const n = upcomingDates()[0]; if (n) { route.dateId = n.id; route.sub = 'route'; go('date'); placeEditor(n.id); } else { toast('먼저 데이트를 만들어 주세요.'); dateEditor(); } }
    else if (q === 'parking') parkingSheet();
    else if (q === 'map') mapSheet(); },
  petAll: () => petEditor(petList()[0].key),
  petEdit: b => petEditor(b.dataset.k),
  petColor: b => { petDraft.color = +b.dataset.k; petPreview(); document.querySelectorAll('[data-act=petColor]').forEach(x => x.style.border = x === b ? '3px solid #D9577F' : '1px solid #0002'); },
  petAccColor: b => { petDraft.accColor = +b.dataset.k; petPreview(); document.querySelectorAll('[data-act=petAccColor]').forEach(x => x.style.border = x === b ? '3px solid #D9577F' : '1px solid #0002'); },
  petAcc: b => { petDraft.acc = b.dataset.k; petPreview(); const k = petDraft.key, keep = { name: val('pe-name'), birthday: val('pe-bday') }; const d = Object.assign({}, petDraft); petEditor(k); Object.assign(petDraft, d);
    document.getElementById('pe-name').value = keep.name; document.getElementById('pe-bday').value = keep.birthday; },
  petSave: b => { const k = b.dataset.k, n = val('pe-name'); if (!n) return toast('이름을 입력해 주세요.');
    S.house.pets = Object.assign({}, S.house.pets || {}); S.house.pets[k] = { name: n, birthday: val('pe-bday') || '', color: petDraft.color, acc: petDraft.acc, accColor: petDraft.accColor, hidden: !!val('pe-hidden') };
    petDraft = null; save('반려동물 꾸미기: ' + n); applyPets(); closeSheet(); render(); toast('🐾 ' + josa(n, '이가', '가') + ' 새 모습이 됐어요'); },
  petReset: b => { S.house.pets = Object.assign({}, S.house.pets || {}); delete S.house.pets[b.dataset.k]; petDraft = null; save('반려동물 처음 모습'); applyPets(); closeSheet(); render(); },
  walkSheet: () => { walkSel = null; walkSheet(); },
  walkPet: b => { const k = b.dataset.k; walkSel = walkSel.includes(k) ? walkSel.filter(x => x !== k) : walkSel.concat(k); b.className = 'chip' + (walkSel.includes(k) ? ' on' : ' gray'); },
  walkMin: b => { walkMin = +b.dataset.k; document.querySelectorAll('[data-act=walkMin]').forEach(x => x.className = 'chip' + (x === b ? ' on' : ' gray')); },
  walkSave: () => { const t = today(), L = S.house.walks = Object.assign({}, S.house.walks || {}), W = L[t] = Object.assign({ by: {} }, L[t] || {});
    W.by = Object.assign({}, W.by, { [S.me]: Date.now() }); W.pets = walkSel.slice(); W.min = walkMin;
    Object.keys(L).filter(d => d < CD.addDays(t, -120)).forEach(d => delete L[d]);
    save('산책 기록'); closeSheet(); render(); if (homeWorld) homeWorld.play('walk'); toast('🐾 산책 기록했어요! ' + (W.pets.length ? W.pets.map(petName).join(', ') + ' 수고했어' : '')); },
  walkDel: () => { const t = today(), L = S.house.walks = Object.assign({}, S.house.walks || {}); if (L[t]) { delete L[t].by[S.me]; if (!Object.keys(L[t].by).length) delete L[t]; } save('산책 기록 삭제'); closeSheet(); render(); },
  careAdd: () => careEditor(null),
  careEdit: b => careEditor(b.dataset.id),
  carePet: b => { const k = b.dataset.k; careDraftPets = careDraftPets.includes(k) ? careDraftPets.filter(x => x !== k) : careDraftPets.concat(k); b.className = 'chip' + (careDraftPets.includes(k) ? ' on' : ' gray'); },
  careSave: b => { const d = val('ca-date'); if (!careDraftPets.length) return toast('누구 일인지 골라 주세요.'); if (!CD.parse(d)) return toast('날짜를 입력해 주세요.');
    S.house.care = (S.house.care || []).slice(); const o = { id: b.dataset.id || uid(), kind: val('ca-kind'), pets: careDraftPets.slice(), next: d, time: val('ca-time'), every: +val('ca-every') || 0, memo: val('ca-memo') };
    const i = S.house.care.findIndex(x => x.id === o.id); if (i >= 0) S.house.care[i] = o; else S.house.care.push(o);
    save('챙길 일: ' + careTitle(o)); closeSheet(); render(); },
  careDel: b => { S.house.care = (S.house.care || []).filter(x => x.id !== b.dataset.id); save('챙길 일 삭제'); closeSheet(); render(); },
  careDone: b => { const t = today(), c = (S.house.care || []).find(x => x.id === b.dataset.id); if (!c) return;
    S.house.careLog = ((S.house.careLog || []).concat({ d: t, kind: c.kind, pets: c.pets })).slice(-40);
    if (c.every) { c.next = CD.addDays(c.next > t ? c.next : t, c.every); toast('다음 ' + c.kind + ': ' + CD.korDate(c.next, true)); }
    else { S.house.care = S.house.care.filter(x => x !== c); toast(c.kind + ' 완료!'); }
    S.house.care = S.house.care.slice(); save('챙김 완료: ' + careTitle(c)); render(); },
  course: () => courseSheet(false),
  courseRe: () => courseSheet(true),
  courseMake: () => { if (!course || !course.picks || !course.picks.length) return;
    const area = themeArea(), ps = course.picks;
    const d = { id: uid(), places: [], segs: {}, expenses: [], checklist: [], status: 'planned', createdBy: S.me, privMemo: {},
      title: area + ' 하루 코스', date: course.date, days: 1, startTime: course.start, endTime: mm2hm(course.end), region: area, transport: 'car',
      origin: { name: '출발지' }, origin2: { name: '' }, meet: '', final: { name: '' }, budget: null, memo: '여행지 추천에서 자동으로 짠 코스 (카카오 검색 기준)', updatedBy: S.me, updatedAt: Date.now() };
    ps.forEach(x => { const p = x.p, cat = x.sl.k === 'night' ? '관광지' : kCatToApp(p) === '기타' ? '관광지' : kCatToApp(p);
      d.places.push({ id: uid(), addedBy: S.me, name: p.name, lat: p.lat, lng: p.lng, address: p.addr, phone: p.phone, link: p.url || kakaoPin(p), source: 'kakao', category: cat, day: 1, stayMin: x.sl.stay,
        reservation: { status: 'none' }, parking: {}, lodging: {}, memo: x.sl.label + ' · 카카오 장소 · ' + p.cat, verifiedAt: '', updatedBy: S.me }); });
    S.dates.push(d); save('코스로 데이트 생성: ' + d.title); closeSheet(); route.dateId = d.id; route.sub = 'route'; go('date'); toast('🗺 ' + d.title + ' 만들었어요! "경로 자동 계산"으로 실제 거리를 확인해 보세요'); },
  trip: () => tripSheet(),
  tripGo: async () => { const q = val('tr-q'); if (!q) return toast('여행지를 입력해 주세요.');
    if (!(await kakaoOK())) return toast('카카오 검색을 불러오지 못했어요.');
    // 도시·동네 이름이면 그 지역 중심, 장소 이름이면 그 장소 중심
    const region = await new Promise(ok => new kakao.maps.services.Geocoder().addressSearch(q, (d, st) => ok(st === 'OK' ? d.filter(x => x.address_type === 'REGION').map(x => ({ name: x.address_name, addr: '지역 중심', lat: +x.y, lng: +x.x, region: true })) : [])));
    const res = await kSearch({ kw: q, sort: 'acc' }).catch(() => ({ list: [] }));
    const cands = region.slice(0, 2).concat(res.list.slice(0, 6));
    if (!cands.length) return toast('「' + q + '」을(를) 찾지 못했어요.');
    const c0 = cands[0]; trip.q = q; trip.cands = cands; trip.c = { name: c0.name, addr: c0.addr, lat: c0.lat, lng: c0.lng };
    trip.rad = c0.region ? (/(도|특별자치도)$/.test(c0.name) ? 20000 : /(시|군)$/.test(c0.name) ? 10000 : 3000) : 3000;
    try { localStorage.setItem('clouddate.trip', JSON.stringify({ q: trip.q, c: trip.c })); } catch (e) { }
    tripSheet(); },
  tripPick: () => openSheet('<h2>어디 기준으로 찾을까요?<button class="btn sm line" data-act="trip">뒤로</button></h2>' + trip.cands.map((x, i) => '<button class="card" style="width:100%;text-align:left;padding:12px;margin:6px 0" data-act="tripSet" data-i="' + i + '"><b>' + esc(x.name) + '</b><p class="tiny">' + esc(x.addr || '') + '</p></button>').join('')),
  tripSet: b => { const x = trip.cands[+b.dataset.i]; trip.c = { name: x.name, addr: x.addr, lat: x.lat, lng: x.lng }; trip.rad = x.region ? trip.rad : 3000; try { localStorage.setItem('clouddate.trip', JSON.stringify({ q: trip.q, c: trip.c })); } catch (e) { } tripSheet(); },
  tripCat: b => { trip.cat = b.dataset.k; tripSheet(); },
  petOnly: b => { petOnly = !petOnly; if (b.dataset.r === 'trip') tripSheet(); else recSheet(); },
  tripRad: b => { trip.rad = +b.dataset.k; tripSheet(); },
  tripMore: b => { b.disabled = true; b.textContent = '불러오는 중…'; trip.page++; tripLoad(false); },
  kAdd: b => { const p = kCache[+b.dataset.i], d = upcomingDates()[0]; if (!p || !d) return;
    d.places = d.places || []; if (d.places.some(x => x.name === p.name)) return toast('이미 들어 있어요.');
    const cat = kCatToApp(p);
    d.places.push({ id: uid(), addedBy: S.me, name: p.name, lat: p.lat, lng: p.lng, address: p.addr, phone: p.phone, link: p.url || kakaoPin(p), source: 'kakao', category: cat, day: 1, stayMin: cat === '카페' || cat === '디저트' ? 60 : cat === '음식점' ? 80 : cat === '관광지' ? 90 : 60, reservation: { status: 'none' }, parking: {}, lodging: {}, memo: '카카오 장소 · ' + p.cat, verifiedAt: '', updatedBy: S.me });
    d.updatedBy = S.me; d.updatedAt = Date.now(); save('추천 장소 추가: ' + p.name); toast('「' + d.title + '」에 ' + p.name + ' 추가!'); b.outerHTML = '<span class="chip mint">추가됨</span>'; },
  kWish: b => { const p = kCache[+b.dataset.i]; if (!p) return; if (S.wish.some(w => w.name === p.name)) return toast('이미 가고 싶은 곳에 있어요.');
    const t = { 카페: '카페', 디저트: '카페', 음식점: '맛집', 술집: '맛집', 호텔: '숙소', 모텔: '숙소', 펜션: '숙소' }[kCatToApp(p)] || '여행지';
    S.wish.push({ id: uid(), type: t, name: p.name, link: p.url || kakaoPin(p), reason: (trip.q ? trip.q + ' · ' : '') + p.kind, by: S.me, likes: { [S.me]: true } }); save('위시 추가: ' + p.name); toast('♥ 가고 싶은 곳에 담았어요'); b.outerHTML = '<span class="chip pink">담음</span>'; },
  ai: () => recSheet(),
  todo: () => todoSheet(), todoMode: b => { todo.mode = b.dataset.k; todoSheet(); }, todoBase: b => { recBase = b.dataset.k; todoSheet(); }, todoMake: () => todoMake(),
  recCat: b => { recCat = b.dataset.k; recSheet(); },
  recBase: b => { recBase = b.dataset.k; recSheet(); },
  parkBase: b => parkingSheet(b.dataset.k),
  recAdd: b => { const p = (window.__rec || [])[+b.dataset.i], d = upcomingDates()[0]; if (!p || !d) return;
    d.places = d.places || []; if (d.places.some(x => x.name === p.name)) return toast('이미 들어 있어요.');
    d.places.push({ id: uid(), addedBy: S.me, name: p.name, lat: p.lat, lng: p.lng, address: p.addr, link: naverPin(p), source: 'osm', category: REC[recCat][2], day: 1, stayMin: recCat === 'cafe' || recCat === 'dessert' ? 60 : recCat === 'food' ? 80 : 90, reservation: { status: 'none' }, parking: {}, lodging: {}, memo: 'OpenStreetMap 추천 · 영업시간 확인 필요', verifiedAt: '', updatedBy: S.me });
    d.updatedBy = S.me; d.updatedAt = Date.now(); save('추천 장소 추가: ' + p.name); toast('「' + d.title + '」에 ' + p.name + ' 추가!'); b.outerHTML = '<span class="chip mint">추가됨</span>'; },
  mapMe: async () => { try { const p = await myPos(); const m = window.__mapApi; if (!m) return; m.view(p.lat, p.lng, 16); m.dot(p.lat, p.lng, '내 위치' + (p.acc ? ' (오차 약 ' + p.acc + 'm)' : '')); } catch (e) { const n = document.getElementById('lmapNote'); if (n) n.innerHTML = locHelpHtml(e, 'mapRetry'); } },
  mapRetry: b => { const n = document.getElementById('lmapNote'); if (n) n.innerHTML = '';
    if (b.dataset.k === 'last') { const l = JSON.parse(localStorage.getItem('clouddate.lastpos') || 'null'), m = window.__mapApi; if (l && m) { m.view(l.lat, l.lng, 16); m.dot(l.lat, l.lng, '최근 내 위치'); } return; }
    A.mapMe(); },
  placeFind: b => { const ret = b.dataset.ret || '';
    openSheet('<h2>장소 이름으로 찾기<button class="btn sm line" data-act="close">닫기</button></h2><p class="tiny">역 이름, 동네, 건물 이름을 입력하세요. 예: 성수역, 연남동, 롯데월드타워</p>' +
      '<div class="row" style="gap:6px;margin:8px 0"><input class="in" id="pf-q" style="flex:1" placeholder="장소 이름"><button class="btn" data-act="placeFindGo" data-ret="' + ret + '">찾기</button></div><div id="pf-res"></div>');
    const q = document.getElementById('pf-q'); q.addEventListener('keydown', ev => { if (ev.key === 'Enter') A.placeFindGo({ dataset: { ret } }); }); setTimeout(() => q.focus(), 100); },
  placeFindGo: async b => { const q = val('pf-q'), box = document.getElementById('pf-res'); if (!q) return toast('장소 이름을 입력해 주세요.');
    box.innerHTML = '<p class="muted">찾는 중…</p>';
    try { const list = window.__geo = await geocode(q);
      box.innerHTML = list.length ? list.map((x, i) => '<button class="card" style="width:100%;text-align:left;padding:12px;margin:6px 0" data-act="placePick" data-i="' + i + '" data-ret="' + (b.dataset.ret || '') + '"><b>' + esc(x.name) + '</b><p class="tiny">' + esc(x.addr) + '</p></button>').join('') : '<p class="muted">찾지 못했어요. 다른 이름으로 해 보세요.</p>';
    } catch (e) { box.innerHTML = '<div class="warn">검색하지 못했어요 (' + esc(e.message) + ').</div>'; } },
  placePick: b => { const x = (window.__geo || [])[+b.dataset.i]; if (!x) return; customBase = x; const ret = b.dataset.ret;
    if (ret === 'recBase') { recBase = 'custom'; recSheet(); } else if (ret === 'todoBase') { recBase = 'custom'; todoSheet(); } else if (ret === 'mapRetry') { mapSheet(x); }
    else { parkBase = 'custom'; parkingSheet('custom'); } },
  mapPark: () => parkingSheet('gps'),
  newDate: () => dateEditor(),
  newDateOn: b => { dateEditor(); $('#de-date').value = b.dataset.ds; },
  demoDate: () => {
    const base = { lat: 37.5172, lng: 127.0473 };
    const mk = (name, cat, dl, dg, stay, extra) => Object.assign({ id: uid(), name, category: cat, lat: +(base.lat + dl).toFixed(5), lng: +(base.lng + dg).toFixed(5), stayMin: stay, reservation: { status: 'none' }, parking: { type: 'unknown' }, day: 1 }, extra || {});
    const P = [mk('점심 식당 (예시)', '음식점', 0, 0, 60, { fixedTime: '12:00' }), mk('카페 (예시)', '카페', 0.012, 0.025, 60), mk('영화관 (예시)', '영화관', 0.005, 0.04, 140, { fixedTime: '15:10' }), mk('숙소 (예시)', '호텔', -0.01, 0.06, 60, { lodging: { checkIn: '15:00' } })];
    const d = { id: uid(), demo: true, title: '데모 예시 데이트', date: CD.addDays(today(), 5), days: 1, startTime: '11:20', transport: 'car', region: '예시 지역',
      origin: { name: '출발지 (예시)', lat: base.lat - 0.03, lng: base.lng - 0.04 }, final: {}, places: P, segs: {}, expenses: [], checklist: [], status: 'planned', createdBy: S.me, memo: '숫자는 화면 설명용 데모 값이에요. 실제 데이터에 쓰지 마세요.' };
    const at = '';
    d.segs[CD.segKey('origin', P[0].id)] = { mode: 'car', carKm: 6.1, carMin: 22, walkKm: 5.8, walkMin: 86, src: 'demo', at };
    d.segs[CD.segKey(P[0].id, P[1].id)] = { mode: 'car', carKm: 3.2, carMin: 10, walkKm: 3.5, walkMin: 48, src: 'demo', at };
    d.segs[CD.segKey(P[1].id, P[2].id)] = { mode: 'walk', carKm: 1.6, carMin: 7, walkKm: 1.3, walkMin: 19, src: 'demo', at };
    d.segs[CD.segKey(P[2].id, P[3].id)] = { mode: 'car', carKm: 2.4, carMin: 9, walkKm: 2.2, walkMin: 33, src: 'demo', at };
    d.segs[CD.segKey(P[2].id, 'car@' + P[1].id)] = { walkKm: 1.3, walkMin: 19, src: 'demo', at };
    S.dates.push(d); save('데모 예시 추가'); route.dateId = d.id; route.sub = 'route'; render();
  },
  openDate: b => { route.dateId = b.dataset.id; route.sub = 'route'; closeSheet(); go('date'); },
  back: () => { route.dateId = null; render(); },
  sub: b => { route.sub = b.dataset.s; render(); },
  editDate: b => dateEditor(findDate(b.dataset.id)),
  saveDate: b => saveDate(b.dataset.id),
  delDate: b => { const d = findDate(b.dataset.id);
    openSheet('<h2>데이트 삭제</h2><p class="muted">「' + esc(d.title) + '」와 장소·비용·준비물이 모두 지워져요. 되돌릴 수 없어요.</p><div class="grid2" style="margin-top:14px"><button class="btn line" data-act="close">취소</button><button class="btn pink" data-act="delDateYes" data-id="' + d.id + '">삭제</button></div>'); },
  delDateYes: b => { const d = findDate(b.dataset.id); S.dates = S.dates.filter(x => x.id !== b.dataset.id); save('데이트 삭제: ' + (d && d.title)); closeSheet(); route.dateId = null; render(); },
  addPlace: b => placeEditor(b.dataset.d),
  editPlace: b => placeEditor(b.dataset.d, b.dataset.id),
  savePlace: b => savePlace(b.dataset.d, b.dataset.id),
  delPlace: b => { const d = findDate(b.dataset.d); const p = d.places.find(x => x.id === b.dataset.id); d.places = d.places.filter(x => x.id !== b.dataset.id); save('장소 삭제: ' + p.name); closeSheet(); render(); toast('삭제하고 시간표를 다시 계산했어요'); },
  mv: b => { const d = findDate(route.dateId), ids = d.places.map(p => p.id), i = ids.indexOf(b.dataset.id), j = i + +b.dataset.dir; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; reorder(d, ids); },
  unskip: b => { const d = findDate(route.dateId); d.places.find(p => p.id === b.dataset.id).skipped = false; save('장소 복원'); render(); },
  segMode: b => { const d = findDate(b.dataset.d); d.segs = d.segs || {}; d.segs[b.dataset.k] = Object.assign(d.segs[b.dataset.k] || {}, { mode: b.dataset.m }); save('구간 이동수단 변경'); render(); },
  segEdit: b => segEditor(b.dataset.d, b.dataset.k, b.dataset.ret),
  autoRoute: b => { b.disabled = true; b.textContent = '계산 중…'; autoRoute(b.dataset.d); },
  segSave: b => { const d = findDate(b.dataset.d), k = b.dataset.k; d.segs = d.segs || {};
    const sd = Object.assign(d.segs[k] || {}, { carKm: num(val('se-ck')), carMin: num(val('se-cm')), walkKm: num(val('se-wk')), walkMin: num(val('se-wm')), transitMin: num(val('se-tm')), transitNote: val('se-tn'), src: 'manual', at: new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 조회' });
    d.segs[k] = sd; save('구간 경로 입력'); closeSheet(); render(); },
  segClear: b => { const d = findDate(b.dataset.d); const m = (d.segs[b.dataset.k] || {}).mode; d.segs[b.dataset.k] = m ? { mode: m } : {}; save(); closeSheet(); render(); },
  suggest: b => { const d = findDate(b.dataset.d), r = CD.suggestOrder(d);
    if (!r) return toast('장소가 3~8곳일 때 비교할 수 있어요.');
    if (r.error) return toast(r.error);
    const names = r.order.map(id => d.places.find(p => p.id === id).name);
    openSheet('<h2>추천 동선 비교<button class="btn sm line" data-act="close">닫기</button></h2>' +
      (r.basis === 'straight' ? '<div class="warn info">일부 구간에 실제 경로가 없어 직선거리로 비교했어요. 실제 도로 사정과 다를 수 있어 “최적”이라고 단정하지 않아요.</div>' : '') +
      '<p class="muted">고정 예약 ' + r.fixedCount + '곳의 순서는 유지하고, 나머지 순서만 바꿔 이동거리를 줄여 봤어요.</p>' +
      '<div class="sum" style="margin:12px 0"><div><b>' + CD.fmtKm(r.before) + '</b><span>지금 동선</span></div><div><b>' + CD.fmtKm(r.after) + '</b><span>추천 동선</span></div><div><b>' + CD.fmtKm(r.before - r.after) + '</b><span>차이</span></div></div>' +
      (r.changed ? '<ol>' + names.map(n => '<li>' + esc(n) + '</li>').join('') + '</ol><button class="btn wide" data-act="suggestApply" data-d="' + d.id + '" data-o="' + r.order.join(',') + '">이 순서로 바꾸기</button>' : '<p style="font-weight:700">지금 순서가 이미 가장 짧아요.</p>')); },
  suggestApply: b => { closeSheet(); reorder(findDate(b.dataset.d), b.dataset.o.split(',')); },
  doneDate: b => { const d = findDate(b.dataset.id); d.status = 'done'; d.doneAt = Date.now(); save('데이트 완료: ' + d.title); if (homeWorld) homeWorld.play('celebrate'); toast('추억으로 옮겼어요! 사진과 한 줄을 남겨 보세요'); go('mem'); memEditor(d.id); },
  liveDone: b => { const d = findDate(b.dataset.d); d.progress = { idx: ((d.progress || {}).idx || 0) + 1 }; save('진행: 장소 완료'); render(); },
  liveSkip: b => { const d = findDate(b.dataset.d), tl = CD.timeline(d, {}), s = tl.steps.filter(x => !x.isFinal)[(d.progress || {}).idx || 0]; if (s) { d.places.find(p => p.id === s.node.id).skipped = true; save('진행: 건너뛰기 ' + s.node.name); toast('건너뛰고 다음 일정을 다시 계산했어요'); } render(); },
  liveExtend: b => { const d = findDate(b.dataset.d), tl = CD.timeline(d, {}), s = tl.steps.filter(x => !x.isFinal)[(d.progress || {}).idx || 0]; if (s) { const p = d.places.find(x => x.id === s.node.id); p.extraMin = (p.extraMin || 0) + 15; save('진행: 체류 연장'); } render(); },
  liveLate: b => { const d = findDate(b.dataset.d); d.delayMin = (d.delayMin || 0) + 10; save('진행: 지각 10분'); render(); },
  liveReset: b => { const d = findDate(b.dataset.d); d.delayMin = 0; d.places.forEach(p => p.extraMin = 0); save(); render(); },
  vehicle: () => { const v = S.vehicle; openSheet('<h2>차량 정보<button class="btn sm line" data-act="close">닫기</button></h2>' +
    '<div class="grid2">' + inp('vh-model', '모델', v.model) + inp('vh-year', '연식', v.year, { type: 'number' }) + '</div><div class="grid2">' + inp('vh-trim', '세부 모델', v.trim) + inp('vh-color', '색상', v.color) + '</div>' +
    inp('vh-h', '실제 차량 높이(mm)', v.heightMm, { type: 'number', mode: 'numeric', hint: '루프랙 포함, 등록증·제원표 확인' }) +
    '<div class="grid2">' + inp('vh-eff', '실제 연비(km/L)', v.kmPerL, { type: 'number', mode: 'decimal', step: '0.1' }) + inp('vh-price', '경유 단가(원/L)', v.pricePerL, { type: 'number', mode: 'numeric' }) + '</div>' +
    '<p class="tiny" style="margin-bottom:10px">값을 넣기 전에는 높이 비교와 주유비를 “계산 불가 / 확인 필요”로 표시해요.</p><button class="btn wide" data-act="vehicleSave">저장</button>'); },
  vehicleSave: () => { Object.assign(S.vehicle, { model: val('vh-model'), year: num(val('vh-year')), trim: val('vh-trim'), color: val('vh-color'), heightMm: num(val('vh-h')) ?? '', kmPerL: num(val('vh-eff')) ?? '', pricePerL: num(val('vh-price')) ?? '' }); save('차량 정보 수정'); closeSheet(); render(); },
  parkEdit: b => parkEditor(b.dataset.d),
  parkSave: async b => { const d = findDate(b.dataset.d), f = $('#pk-photo').files[0], old = d.parkRec || {};
    const rec = { placeId: val('pk-place'), placeName: val('pk-pname'), floor: val('pk-floor'), zone: val('pk-zone'), pillar: val('pk-pillar'), freeMin: num(val('pk-free')), startTime: val('pk-start'), endTime: val('pk-end'),
      baseMin: num(val('pk-bm')), baseFee: num(val('pk-bf')), addMin: num(val('pk-am')), addFee: num(val('pk-af')), memo: val('pk-memo'), photo: old.photo };
    if (f) { try { rec.photo = await shrink(f, 640); } catch (e) { toast('사진을 읽지 못했어요'); } }
    d.parkRec = rec; save('주차 위치 기록'); closeSheet(); render(); },
  parkClear: b => { const d = findDate(b.dataset.d); d.parkRec = null; save('주차 기록 삭제'); closeSheet(); render(); },
  exAdd: b => openSheet('<h2>지출 추가<button class="btn sm line" data-act="close">닫기</button></h2>' + sel('ex-cat', '항목', '음식', EXCATS.map(c => [c, c])) + inp('ex-amt', '금액(원)', '', { type: 'number', mode: 'numeric', req: true }) + whoSel('ex-payer', '결제자', S.me) + inp('ex-memo', '메모', '') + '<button class="btn wide" data-act="exSave" data-d="' + b.dataset.d + '">추가</button>'),
  exSave: b => { const a = num(val('ex-amt')); if (!a) return toast('금액을 입력해 주세요.'); const d = findDate(b.dataset.d); d.expenses = d.expenses || [];
    d.expenses.push({ id: uid(), cat: val('ex-cat'), amount: a, payer: val('ex-payer'), memo: val('ex-memo'), date: today(), by: S.me }); save('지출 추가 ' + CD.won(a)); closeSheet(); render(); },
  exDel: b => { const d = findDate(b.dataset.d); d.expenses = d.expenses.filter(e => e.id !== b.dataset.id); save('지출 삭제'); render(); },
  settleMode: b => { const d = findDate(b.dataset.d); d.settleMode = b.dataset.m; save(); render(); },
  ckAdd: b => { const t = val('ck-text'); if (!t) return; const d = findDate(b.dataset.d); d.checklist = d.checklist || []; d.checklist.push({ id: uid(), text: t, owner: val('ck-owner'), done: false }); save('준비물 추가'); render(); },
  ckToggle: b => { const d = findDate(b.dataset.d), i = d.checklist.find(x => x.id === b.dataset.id); i.done = !i.done; i.doneBy = i.done ? S.me : null; save();
    if (d.checklist.every(x => x.done) && homeWorld) { homeWorld.play('jump'); toast('준비 완료! 곰들이 신났어요'); } render(); },
  ckDel: b => { const d = findDate(b.dataset.d); d.checklist = d.checklist.filter(x => x.id !== b.dataset.id); save(); render(); },
  ckRecommend: b => { const d = findDate(b.dataset.d); d.checklist = d.checklist || [];
    const rec = ['예약 확인', '날씨 확인', '우산', '보조배터리', '충전기'];
    if (d.transport === 'car') rec.push('주유', '주차 정보 확인');
    if (d.days > 1 || (d.places || []).some(p => LODGING.includes(p.category))) rec.push('세면도구', '여벌 옷', '숙소 예약번호');
    if ((d.places || []).some(p => p.category === '영화관')) rec.push('영화 티켓');
    const have = new Set(d.checklist.map(x => x.text)); let n = 0;
    rec.forEach(t => { if (!have.has(t)) { d.checklist.push({ id: uid(), text: t, owner: 'both', done: false }); n++; } }); save('준비물 추천 담기'); toast(n + '개 담았어요'); render(); },
  calNav: b => { const [y, m] = calMonth.split('-').map(Number), dt = new Date(Date.UTC(y, m - 1 + +b.dataset.n, 1)); calMonth = dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0'); render(); },
  calDay: b => { calSel = b.dataset.ds; if (calSel.slice(0, 7) !== calMonth) calMonth = calSel.slice(0, 7); render(); },
  avail: () => { const L = S.avail[S.me], i = L.indexOf(calSel); if (i >= 0) L.splice(i, 1); else L.push(calSel); save('가능한 날 표시'); render(); },
  evAdd: () => openSheet('<h2>일정 추가<button class="btn sm line" data-act="close">닫기</button></h2>' + inp('ev-title', '제목', '', { req: true }) + '<div class="grid2">' + inp('ev-date', '날짜', calSel, { type: 'date' }) + inp('ev-time', '시간', '', { type: 'time', hint: '선택' }) + '</div>' +
    '<div class="grid2">' + sel('ev-type', '종류', '개인', [['개인', '개인 일정'], ['여행', '여행'], ['예약', '예약'], ['휴일', '휴일'], ['기타', '기타']]) + whoSel('ev-owner', '누구', S.me) + '</div>' +
    '<label class="list-row"><span class="grow">매년 반복</span><input type="checkbox" id="ev-yearly" style="width:24px;height:24px"></label><button class="btn wide" data-act="evSave">저장</button>'),
  evSave: () => { const t = val('ev-title'), dt = val('ev-date'); if (!t || !CD.parse(dt)) return toast('제목과 날짜를 입력해 주세요.');
    S.events.push({ id: uid(), title: t, date: dt, time: val('ev-time'), type: val('ev-type'), owner: val('ev-owner'), yearly: val('ev-yearly'), by: S.me }); save('일정 추가: ' + t); closeSheet(); render(); },
  evDel: b => { S.events = S.events.filter(e => e.id !== b.dataset.id); save('일정 삭제'); render(); },
  annAdd: () => openSheet('<h2>우리만의 기념일<button class="btn sm line" data-act="close">닫기</button></h2>' + inp('an-title', '이름', '', { req: true, ph: '첫 여행' }) + inp('an-date', '날짜', calSel, { type: 'date' }) + '<label class="list-row"><span class="grow">매년 반복</span><input type="checkbox" id="an-yearly" checked style="width:24px;height:24px"></label><button class="btn wide" data-act="annSave">저장</button>'),
  annSave: () => { const t = val('an-title'), d = val('an-date'); if (!t || !CD.parse(d)) return toast('이름과 날짜를 입력해 주세요.'); S.customAnn.push({ id: uid(), title: t, date: d, yearly: val('an-yearly') }); save('기념일 추가: ' + t); closeSheet(); render(); },
  ics: async () => { const t = today(), ev = [];
    S.dates.forEach(d => d.date && ev.push({ id: d.id, date: d.date, time: d.startTime, title: '데이트: ' + d.title, note: (d.places || []).map((p, i) => (i + 1) + '. ' + p.name).join('\n') }));
    S.events.forEach(e => ev.push({ id: e.id, date: e.date, time: e.time, title: e.title }));
    careList().forEach(c => ev.push({ id: 'care' + c.id + c.next, date: c.next, time: c.time, title: careTitle(c) }));
    CD.anniversaries(annOpt(), t, 730).forEach((a, i) => ev.push({ id: 'ann' + i + a.date, date: a.date, title: a.title }));
    const txt = CD.ics(ev);
    try { await navigator.clipboard.writeText(txt); toast('ICS ' + ev.length + '건을 복사했어요'); } catch (e) { openSheet('<h2>ICS<button class="btn sm line" data-act="close">닫기</button></h2><textarea class="in" style="min-height:240px" readonly>' + esc(txt) + '</textarea>'); } },
  memEdit: b => memEditor(b.dataset.id),
  memSave: async b => { const d = findDate(b.dataset.id); const m = d.memory = d.memory || { line: {}, photos: [] }; m.line = m.line || {}; m.photos = m.photos || [];
    m.line[S.me] = val('me-line'); Object.assign(m, { best: val('me-best'), rating: num(val('me-rating')), again: val('me-again'), mood: val('me-mood') });
    const files = [...($('#me-photos').files || [])].slice(0, 6);
    for (const f of files) { try { m.photos.push(await shrink(f, 480)); } catch (e) { } }
    save('추억 기록: ' + d.title); closeSheet(); render(); if (storageOK) toast('추억을 저장했어요'); },
  memPhotoDel: b => { const d = findDate(b.dataset.id); d.memory.photos.splice(+b.dataset.i, 1); save('사진 삭제'); memEditor(d.id); },
  sendHeart: b => { S.hearts.push({ id: uid(), from: S.me, kind: b.dataset.h, at: Date.now() }); save('하트: ' + b.dataset.h); if (homeWorld) homeWorld.play('heart', S.me); toast(nm(other(S.me)) + '에게 “' + b.dataset.h + '” 하트를 보냈어요'); render(); },
  mood: b => { S.mood[S.me] = Object.assign(S.mood[S.me] || {}, { v: b.dataset.v, at: Date.now() }); save(); render(); },
  moodHide: () => { S.mood[S.me] = Object.assign(S.mood[S.me] || { v: '' }, { hidden: !(S.mood[S.me] || {}).hidden }); save(); render(); },
  letterNew: () => openSheet('<h2>' + esc(nm(other(S.me))) + '에게 편지<button class="btn sm line" data-act="close">닫기</button></h2>' + inp('lt-title', '제목', '') + inp('lt-body', '내용', '', { area: 1, max: 4000 }) +
    inp('lt-open', '공개 일시', '', { type: 'datetime-local', hint: '비우면 바로 공개' }) + '<button class="btn wide pink" data-act="letterSave">곰에게 맡기기</button>'),
  letterSave: () => { const body = val('lt-body'); if (!body) return toast('내용을 써 주세요.');
    if (EXT && !EXT.partnerJoined) return toast('상대가 초대코드로 연결된 뒤에 편지를 보낼 수 있어요.');
    S.letters.push({ id: uid(), from: S.me, to: other(S.me), title: val('lt-title'), body, openAt: val('lt-open'), createdAt: Date.now(), readAt: null }); save('편지 작성'); closeSheet(); if (homeWorld) homeWorld.play('gift'); toast('곰이 편지 봉투를 들고 갔어요'); render(); },
  letterRead: b => { const l = S.letters.find(x => x.id === b.dataset.id); if (!letterOpen(l) || l.to !== S.me) return; l.readAt = l.readAt || Date.now(); if (EXT) EXT.markRead(l.id); else save();
    openSheet('<h2>' + esc(l.title || '편지') + '<button class="btn sm line" data-act="close">닫기</button></h2><div class="card" style="background:#FFF8FB;white-space:pre-wrap">' + esc(l.body) + '</div><p class="tiny">' + esc(nm(l.from)) + ' · ' + new Date(l.createdAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }) + '</p>', render); },
  obSeason: b => { obSeason = b.dataset.k; obSeasonUI(); if (obWorld) { obWorld.setSeason(obSeason); obWorld.play('jump'); } },
  season: b => { S.house.season = b.dataset.k; save('계절 테마: ' + SEASON_LABEL[b.dataset.k]); [homeWorld, mainWorld].forEach(w => { if (w) { w.setSeason(b.dataset.k); w.play(curSeason() === 'winter' ? 'hug' : 'jump'); } }); seasonUI(); },
  outfit: b => { S.house.outfit = b.dataset.k; save('곰 의상 변경'); [homeWorld, mainWorld].forEach(w => { if (w) { w.setOutfit(b.dataset.k); w.play('dance'); } }); render(); },
  motion: b => { S.settings.motion = b.dataset.m; save(); applyMotion(); render(); },
  lowSpec: () => { S.settings.lowSpec = !S.settings.lowSpec; save(); applyMotion(); render(); },
  me: b => { S.me = b.dataset.w; save(); render(); toast(nm(S.me) + '(으)로 보고 있어요'); },
  prof: b => profEditor(b.dataset.w),
  profSave: b => { const n = val('pf-name'); if (!n) return toast('이름은 꼭 필요해요.');
    if (EXT && EXT.partnerJoined && b.dataset.w !== S.me) return toast('상대의 프로필은 상대 폰에서 직접 고칠 수 있어요.'); Object.assign(S.profile[b.dataset.w], { name: n, nick: val('pf-nick'), birthday: val('pf-bday'), mbti: val('pf-mbti').toUpperCase(), bearName: val('pf-bear'), color: val('pf-color') });
    save('프로필 수정'); closeSheet(); syncNames(); render(); },
  couple: coupleEditor,
  coupleSave: () => { const f = val('cp-first'); if (!CD.parse(f)) return toast('첫 만남 날짜를 확인해 주세요.'); Object.assign(S.profile, { firstMet: f, datingStart: val('cp-start'), coupleName: val('cp-name'), firstPlace: val('cp-place'), intro: val('cp-intro'), goal: val('cp-goal') }); save('커플 정보 수정'); closeSheet(); render(); },
  wishAdd: () => openSheet('<h2>함께 가고 싶은 곳<button class="btn sm line" data-act="close">닫기</button></h2>' + sel('w-type', '종류', '맛집', ['맛집', '카페', '숙소', '여행지', '드라이브', '이색 활동', '영화', '음악', '선물'].map(x => [x, x])) + inp('w-name', '이름', '', { req: true }) + inp('w-link', '링크', '', { ph: '네이버 지도·인스타·블로그' }) + inp('w-reason', '가고 싶은 이유', '') + '<button class="btn wide" data-act="wishSave">추가</button>'),
  wishSave: () => { const n = val('w-name'); if (!n) return toast('이름을 입력해 주세요.'); S.wish.push({ id: uid(), type: val('w-type'), name: n, link: val('w-link'), reason: val('w-reason'), by: S.me, likes: { [S.me]: true } }); save('위시 추가: ' + n); closeSheet(); render(); },
  wishLike: b => { const w = S.wish.find(x => x.id === b.dataset.id); w.likes = w.likes || {}; w.likes[S.me] = !w.likes[S.me]; save(); if (w.likes.him && w.likes.her) { toast('둘 다 좋아해요!'); homeWorld && homeWorld.play('heart'); } render(); },
  wishDel: b => { S.wish = S.wish.filter(x => x.id !== b.dataset.id); save('위시 삭제'); render(); },
  wishDraw: () => { if (!S.wish.length) return; if (homeWorld) homeWorld.play('roulette'); const w = S.wish[Math.floor(Math.random() * S.wish.length)];
    openSheet('<h2>곰이 뽑았어요<button class="btn sm line" data-act="close">닫기</button></h2><p style="font-size:24px;font-weight:800;text-align:center;margin:10px 0">' + esc(w.name) + '</p><p class="muted" style="text-align:center">' + esc(w.type) + (w.reason ? ' · ' + esc(w.reason) : '') + '</p>' + (w.link ? '<p style="text-align:center;margin-top:10px" class="links"><a href="' + esc(w.link) + '" target="_blank" rel="noopener">링크 열기</a></p>' : '') + '<button class="btn wide" style="margin-top:14px" data-act="wishDraw">다시 뽑기</button>'); },
  export: async () => { const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); toast('백업 JSON을 복사했어요. 메모장 등에 붙여 넣어 보관하세요'); } catch (e) { openSheet('<h2>백업<button class="btn sm line" data-act="close">닫기</button></h2><textarea class="in" style="min-height:240px" readonly>' + esc(t) + '</textarea>'); } },
  import: () => openSheet('<h2>백업 붙여넣기<button class="btn sm line" data-act="close">닫기</button></h2><p class="muted" style="margin-bottom:10px">현재 데이터를 덮어써요.</p><textarea class="in" id="imp" style="min-height:200px"></textarea><button class="btn wide" style="margin-top:10px" data-act="importYes">불러오기</button>'),
  importYes: () => { try { const o = JSON.parse(val('imp')); if (!o || !o.profile) throw 0; S = Object.assign(DEFAULT(), o); save('백업 불러오기'); closeSheet(); syncNames(); render(); toast('불러왔어요'); } catch (e) { toast('올바른 백업 JSON이 아니에요'); } },
  log: () => openSheet('<h2>변경 내역<button class="btn sm line" data-act="close">닫기</button></h2>' + (S.log.length ? S.log.slice(0, 60).map(l => '<div class="list-row"><span class="chip ' + (l.who === 'her' ? 'pink' : '') + '">' + esc(nm(l.who)) + '</span><span class="grow">' + esc(l.what) + '</span><span class="tiny">' + new Date(l.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + '</span></div>').join('') : '<p class="tiny">아직 없어요.</p>')),
  reset: () => EXT ? openSheet('<h2>로그아웃</h2><p class="muted">이 폰에서 로그아웃해요. 서버의 데이터는 그대로 남고, 다시 로그인하면 이어서 쓸 수 있어요.</p><div class="grid2" style="margin-top:14px"><button class="btn line" data-act="close">취소</button><button class="btn pink" data-act="logout">로그아웃</button></div>') : openSheet('<h2>모든 데이터 지우기</h2><p class="muted">이 브라우저의 프로필·데이트·추억·편지가 모두 지워지고 첫 화면으로 돌아가요. 되돌릴 수 없어요. 먼저 JSON 백업을 권해요.</p><div class="grid2" style="margin-top:14px"><button class="btn line" data-act="close">취소</button><button class="btn pink" data-act="resetYes">지우기</button></div>'),
  invite: async () => { if (!EXT) return toast('초대코드는 서버 연동 버전에서 쓸 수 있어요.');
    try { const iv = await EXT.createInvite();
      openSheet('<h2>초대코드</h2><p class="muted">상대가 앱을 열고 이메일로 로그인한 뒤 <b>초대코드가 있어요</b>에 이 코드를 넣으면 연결돼요. 24시간 동안 한 번만 쓸 수 있어요.</p>' +
        '<p style="font-size:32px;font-weight:800;letter-spacing:.12em;text-align:center;margin:16px 0;color:#2B6CB0">' + esc(iv.code) + '</p>' +
        '<p class="tiny" style="word-break:break-all">링크: ' + esc(iv.link) + '</p><div class="grid2" style="margin-top:12px"><button class="btn line" data-act="copyText" data-t="' + esc(iv.code) + '">코드 복사</button><button class="btn" data-act="copyText" data-t="' + esc(iv.link) + '">링크 복사</button></div>');
    } catch (e) { toast(e.message || '초대코드를 만들지 못했어요'); } },
  copyText: async b => { try { await navigator.clipboard.writeText(b.dataset.t); toast('복사했어요'); } catch (e) { toast('복사하지 못했어요. 길게 눌러 직접 복사해 주세요.'); } },
  logout: () => { if (EXT) EXT.logout(); },
  resetYes: () => { if (EXT) return EXT.logout(); try { localStorage.removeItem(KEY); } catch (e) { } S = DEFAULT(); closeSheet(); if (mainWorld) { mainWorld.dispose(); mainWorld = null; const c2 = document.createElement('canvas'); c2.id = 'mainCanvas'; $('#mainCanvas').replaceWith(c2); } if (homeWorld) { homeWorld.dispose(); homeWorld = null; const c = document.createElement('canvas'); c.id = 'homeCanvas'; const old = $('#homeCanvas'); old.replaceWith(c); } startOnboarding(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || !A[b.dataset.act]) return; e.preventDefault(); A[b.dataset.act](b, e); });
document.addEventListener('input', e => { if (e.target.id === 'ratio') { const d = findDate(e.target.dataset.d); d.ratioHim = +e.target.value / 100; save(); render(); } });
$('#btnInbox').addEventListener('click', inbox);

function applyMotion() { document.body.classList.toggle('rm', S.settings.motion !== 'full'); [homeWorld, mainWorld].forEach(w => w && w.setMotion(motionMode(), S.settings.lowSpec)); }
function syncNames() { heroNames(); [homeWorld, mainWorld].forEach(w => w && w.setNames(S.profile.him.bearName || nm('him'), S.profile.her.bearName || nm('her'))); }

// ---------- 온보딩 ----------
let obMe = 'him', obSeason = 'auto';
function obSeasonUI() {
  const k = obSeason === 'auto' ? CloudWorld.autoSeason(CD.parse(today()).m) : obSeason;
  $('#ob').dataset.season = k;
  const row = $('#obSeasonRow'); if (row) row.innerHTML = has3D() ? seasonChips(obSeason, 'obSeason') : '';
}
function startOnboarding() {
  $('#ob').classList.add('on'); obSeason = S.house.season || 'auto'; obSeasonUI();
  if (has3D() && !obWorld) {
    try { obWorld = new CloudWorld.World($('#obCanvas'), { house: false, motion: motionMode(), lowSpec: S.settings.lowSpec, season: obSeason });
      const wave = () => { if (!obWorld) return; obWorld.play('greet'); setTimeout(() => obWorld && obWorld.play('look'), 2600); };
      wave(); obWorld._iv = setInterval(wave, 6500); } catch (e) { console.error(e); }
  } else if (!has3D()) $('#obCanvas').outerHTML = '<div class="fallback">' + IC.bearEmpty + '<p class="tiny">이 기기에서는 3D를 표시할 수 없어 정적인 곰으로 보여 드려요.</p></div>';
  const live = () => obWorld && obWorld.setNames(val('ob-him-name'), val('ob-her-name'));
  ['ob-him-name', 'ob-her-name'].forEach(id => $('#' + id).addEventListener('input', live));
}
$('#ob-me').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; obMe = b.dataset.v; [...$('#ob-me').children].forEach(x => x.classList.toggle('on', x === b)); });
$('#obForm').addEventListener('submit', e => {
  e.preventDefault();
  const him = val('ob-him-name'), her = val('ob-her-name'), first = val('ob-firstMet');
  if (!him || !her) { $('#obErr').textContent = '남자 이름과 여자 이름을 모두 입력해 주세요.'; (!him ? $('#ob-him-name') : $('#ob-her-name')).focus(); return; }
  if (!CD.parse(first)) { $('#obErr').textContent = '첫 만남 날짜를 확인해 주세요.'; return; }
  const P = w => ({ name: val('ob-' + w + '-name'), nick: val('ob-' + w + '-nick'), birthday: val('ob-' + w + '-birthday'), bearName: val('ob-' + w + '-bear'), mbti: val('ob-' + w + '-mbti').toUpperCase(), color: val('ob-' + w + '-color') });
  Object.assign(S.profile, { him: P('him'), her: P('her'), firstMet: first, datingStart: val('ob-datingStart'), coupleName: val('ob-coupleName'), firstPlace: val('ob-firstPlace'), intro: val('ob-intro'), goal: val('ob-goal') });
  S.house.season = obSeason; S.me = obMe; S.setup = true;
  if (EXT) {
    $('#obErr').textContent = '우리 공간을 만드는 중…';
    EXT.setup(S).then(st => { applyExt(st); $('#obErr').textContent = ''; doneOb(); setTimeout(() => A.invite(), 3200); })
      .catch(err => { S.setup = false; $('#obErr').textContent = '공간을 만들지 못했어요: ' + (err.message || err); });
    return;
  }
  save('우리 공간 만들기'); doneOb();
});
function doneOb() {
  const finish = () => { if (obWorld) { clearInterval(obWorld._iv); obWorld.dispose(); obWorld = null; } $('#ob').classList.remove('on'); if (homeWorld) homeWorld.setSeason(obSeason); if (mainWorld) mainWorld.setSeason(obSeason); go('main'); setTimeout(() => mainWorld && mainWorld.play('hug'), 500); };
  if (obWorld && S.settings.motion !== 'off') { clearInterval(obWorld._iv); obWorld.play('hug'); setTimeout(finish, 2600); } else finish();
}

// ---------- 시작 ----------
function applyExt(st) {
  const d = DEFAULT();
  S = Object.assign(d, st, { settings: Object.assign(d.settings, readDev()), log: st.log || [] });
  if (!S.house) S.house = d.house;
}
(async () => {
  if (window.CloudStoreReady) {
    try { EXT = await window.CloudStoreReady; } catch (e) { console.error(e); toast('서버에 연결하지 못했어요: ' + (e.message || e)); }
  }
  if (EXT) {
    document.body.classList.add('online');
    EXT.onError(m => toast(m));
    EXT.onRemote(st => { const keepTab = tab; applyExt(st); syncNames(); [homeWorld, mainWorld].forEach(w => w && w.setSeason(S.house.season || 'auto')); tab = keepTab; render(); });
    if (EXT.state) applyExt(EXT.state);
    else { S = DEFAULT(); S.settings = Object.assign(S.settings, readDev()); obMe = EXT.role || 'him'; }
    const b = $('.demo'); if (b) { b.textContent = '온라인'; b.title = '두 사람 폰이 서버로 연동돼요'; }
  }
  applyMotion();
  if (!S.setup) startOnboarding(); else { go('main'); if (EXT && EXT.justJoined) setTimeout(() => toast('연결됐어요! 이제 둘이 같은 공간을 써요.'), 800); }
})();
// 하루가 바뀌면 자동 갱신 (한국 날짜 기준)
let lastDay = today();
setInterval(() => { const t = today(); if (t !== lastDay) { lastDay = t; render(); } }, 60000);
window.__cd = { get state() { return S; }, get mainWorld() { return mainWorld; }, get homeWorld() { return homeWorld; }, A, render };
}
