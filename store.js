/* 구름데이트 운영 모드 저장소: Supabase 로그인 · 커플 연결 · 실시간 동기화 · 충돌 처리 · 오프라인 재전송
   app.js는 window.CloudStoreReady(Promise)를 기다렸다가 이 객체를 통해 저장합니다. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CACHE = 'clouddate.cache.v1';
  let sb, user, cid, role, partnerId = null, remoteCb = () => {}, errCb = m => alert(m);
  const snap = {};            // table → Map(key → json)  (서버에 반영된 마지막 상태)
  let busy = false, dirty = null, lastState = null;
  const photoUrls = new Map(); // storage path → signed url

  // ---------- 화면: 로그인 / 연결 ----------
  function overlay(html) {
    let o = $('#cs-overlay');
    if (!o) { o = document.createElement('div'); o.id = 'cs-overlay'; o.className = 'ob on'; document.body.appendChild(o); }
    o.innerHTML = '<div class="in-wrap" style="padding-top:calc(40px + env(safe-area-inset-top,0px))"><p class="greet">구름데이트</p>' + html + '</div>';
    return o;
  }
  const closeOverlay = () => { const o = $('#cs-overlay'); if (o) o.remove(); };

  async function loginFlow() {
    return new Promise(resolve => {
      const draw = (sent, email) => {
        const o = overlay('<p class="sub">우리 둘만 쓰는 공간이라 각자 로그인이 필요해요.</p><div class="card">' +
          (sent ? '<p class="muted" style="margin-bottom:12px"><b>' + esc(email) + '</b>로 로그인 메일을 보냈어요.<br>메일함에서 <b>Supabase Auth</b>가 보낸 메일을 열고, <b>이 휴대폰에서</b> 메일 속 링크를 누르세요. 그러면 로그인된 상태로 앱이 열려요.</p>' +
            '<p class="tiny" style="margin-bottom:12px">메일이 안 보이면 스팸함도 확인해 주세요. 로그인 메일은 서버 전체에서 한 시간에 2통까지만 보낼 수 있어서, 여러 번 누르면 한 시간 뒤에 다시 시도해야 해요. 한 번 로그인하면 이 폰에서는 계속 로그인돼 있어요.</p>' +
            '<button class="btn wide line" id="cs-back">이메일 다시 입력</button>'
            : '<label class="f"><span>이메일</span><input class="in" id="cs-email" type="email" autocomplete="email"></label><button class="btn wide" id="cs-send">로그인 메일 받기</button>') +
          '<p class="tiny" id="cs-err" style="color:#B4233C;margin-top:8px"></p></div>');
        const err = m => { o.querySelector('#cs-err').textContent = m; };
        if (!sent) o.querySelector('#cs-send').onclick = async () => {
          const em = o.querySelector('#cs-email').value.trim(); if (!/^\S+@\S+\.\S+$/.test(em)) return err('이메일을 확인해 주세요.');
          const { error } = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin + location.pathname } });
          if (error) return err(/rate|limit|seconds/i.test(error.message) ? '메일을 너무 자주 보냈어요. 잠시(최대 1시간) 뒤에 다시 시도해 주세요.' : '메일 발송 실패: ' + error.message); draw(true, em);
        };
        else {
          o.querySelector('#cs-back').onclick = () => draw(false);
        }
      };
      draw(false);
      sb.auth.onAuthStateChange((_e, s) => { if (s && s.user) resolve(s.user); });
    });
  }

  async function connectFlow() {
    let invite = ''; try { invite = new URLSearchParams(location.search).get('invite') || localStorage.getItem('clouddate.invite') || ''; } catch (e) { }
    return new Promise(resolve => {
      const o = overlay('<p class="sub">두 사람을 연결해요.</p>' +
        '<div class="card"><h2>처음 시작해요</h2><p class="muted" style="margin-bottom:12px">우리 공간을 만들고 상대에게 보낼 초대코드를 받아요.</p><button class="btn wide" id="cs-new">우리 공간 만들기</button></div>' +
        '<div class="card"><h2>초대코드가 있어요</h2><label class="f"><span>초대코드</span><input class="in" id="cs-code" value="' + esc(invite) + '" maxlength="8" style="text-transform:uppercase"></label>' +
        '<label class="f"><span>내 이름</span><input class="in" id="cs-name" maxlength="20"></label><button class="btn wide pink" id="cs-join">연결하기</button><p class="tiny" id="cs-err" style="color:#B4233C;margin-top:8px"></p></div>');
      o.querySelector('#cs-new').onclick = () => { closeOverlay(); resolve({ needsSetup: true }); };
      o.querySelector('#cs-join').onclick = async () => {
        const code = o.querySelector('#cs-code').value.trim(), name = o.querySelector('#cs-name').value.trim();
        if (!code || !name) return (o.querySelector('#cs-err').textContent = '코드와 이름을 입력해 주세요.');
        const { error } = await sb.rpc('accept_invite', { p_code: code, p_name: name });
        if (error) return (o.querySelector('#cs-err').textContent = error.message.includes('만료') ? '초대코드가 없거나 만료됐어요.' : error.message);
        history.replaceState(null, '', location.pathname); try { localStorage.removeItem('clouddate.invite'); } catch (e) { } closeOverlay(); resolve({ joined: true });
      };
    });
  }

  // ---------- 불러오기: DB → 앱 상태 ----------
  const t5 = v => (v ? String(v).slice(0, 5) : '');
  async function q(p) { const { data, error } = await p; if (error) throw error; return data || []; }
  async function load() {
    const [couple] = await q(sb.from('couples').select('*').eq('id', cid));
    const members = await q(sb.from('couple_members').select('*').eq('couple_id', cid));
    const [dates, places, segs, exps, cks, memos, events, anns, wish, hearts, letters, locked, logs] = await Promise.all([
      q(sb.from('dates').select('*').eq('couple_id', cid)),
      q(sb.from('date_places').select('*').eq('couple_id', cid).order('position')),
      q(sb.from('route_segments').select('*').eq('couple_id', cid)),
      q(sb.from('expenses').select('*').eq('couple_id', cid)),
      q(sb.from('checklist_items').select('*').eq('couple_id', cid).order('position')),
      q(sb.from('private_memos').select('*')),
      q(sb.from('events').select('*').eq('couple_id', cid)),
      q(sb.from('anniversaries').select('*').eq('couple_id', cid)),
      q(sb.from('wishlist').select('*').eq('couple_id', cid)),
      q(sb.from('hearts').select('*').eq('couple_id', cid).order('created_at')),
      q(sb.from('letters').select('*').eq('couple_id', cid)),
      q(sb.rpc('locked_letters')),
      q(sb.from('activity_log').select('*').eq('couple_id', cid).order('created_at', { ascending: false }).limit(100))
    ]);
    const me = members.find(m => m.user_id === user.id);
    if (!me) throw new Error('커플 공간을 찾지 못했어요. 다시 로그인해 주세요.');
    role = me.role;
    const other = members.find(m => m.user_id !== user.id); partnerId = other ? other.user_id : null;
    const roleOf = uid => (uid === user.id ? role : role === 'him' ? 'her' : 'him');
    const person = m => m ? { name: m.name, nick: m.nick || '', birthday: m.birthday || '', bearName: m.bear_name || '', color: m.color || '', mbti: m.mbti || '' } : null;
    const pend = (couple.settings || {}).partnerProfile || {};
    const prof = { him: null, her: null };
    members.forEach(m => { prof[m.role] = person(m); });
    // 공간을 만든 사람이 미리 적어 둔 상대 정보(생일·애칭 등)로 상대 프로필의 빈칸 채우기
    const pendRole = (couple.settings || {}).partnerRole;
    if (pendRole && prof[pendRole]) Object.keys(pend).forEach(k => { if (!prof[pendRole][k] && pend[k]) prof[pendRole][k] = pend[k]; });
    ['him', 'her'].forEach(r => { if (!prof[r]) prof[r] = Object.assign({ name: '', nick: '', birthday: '', bearName: '', color: '', mbti: '' }, r === pendRole ? pend : {}); });
    const S = {
      setup: true, me: role, _pend: pendRole ? { partnerProfile: pend, partnerRole: pendRole } : null,
      profile: Object.assign(prof, { firstMet: couple.first_met, datingStart: couple.dating_start || '', coupleName: couple.couple_name || '', firstPlace: couple.first_place || '', intro: couple.intro || '', goal: couple.goal || '' }),
      vehicle: couple.vehicle, house: couple.house,
      avail: { him: [], her: [] }, mood: { him: null, her: null },
      customAnn: anns.map(a => ({ id: a.id, title: a.title, date: a.date, yearly: a.yearly })),
      events: events.map(e => ({ id: e.id, title: e.title, date: e.date, time: t5(e.time), type: e.type, owner: e.owner, yearly: e.yearly })),
      wish: wish.map(w => ({ id: w.id, type: w.type, name: w.name, link: w.link, reason: w.reason, by: w.added_by, likes: w.likes })),
      hearts: hearts.map(h => ({ id: h.id, from: h.from_role, kind: h.kind, at: Date.parse(h.created_at) })),
      letters: letters.map(l => ({ id: l.id, from: roleOf(l.sender), to: roleOf(l.recipient), title: l.title, body: l.body, openAt: l.open_at ? kst(l.open_at) : '', createdAt: Date.parse(l.created_at), readAt: l.read_at ? Date.parse(l.read_at) : null }))
        .concat(locked.map(l => ({ id: l.id, from: roleOf(l.sender), to: role, locked: true, openAt: kst(l.open_at), createdAt: Date.parse(l.created_at) }))),
      log: logs.map(l => ({ at: Date.parse(l.created_at), who: roleOf(l.actor), what: l.what })),
      dates: dates.map(d => {
        const ps = places.filter(p => p.date_id === d.id);
        const sg = {}; segs.filter(s => s.date_id === d.id).forEach(s => { sg[s.seg_key] = clean({ mode: s.mode, carKm: num(s.car_km), carMin: s.car_min, walkKm: num(s.walk_km), walkMin: s.walk_min, transitMin: s.transit_min, transitNote: s.transit_note, src: s.source, at: s.fetched_at ? new Date(s.fetched_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 조회' : '' }); });
        const memo = memos.find(m => m.date_id === d.id && m.user_id === user.id);
        return Object.assign({}, d.extra || {}, {
          id: d.id, title: d.title, date: d.date, days: d.days, region: d.region || '', startTime: t5(d.start_time), endTime: t5(d.end_time), transport: d.transport,
          origin: d.origin || {}, origin2: d.origin2 || {}, meet: d.meet || '', final: d.final || {}, budget: d.budget, memo: d.memo || '', status: d.status,
          secretUntil: d.secret_until, createdBy: roleOf(d.created_by), updatedBy: d.updated_by ? roleOf(d.updated_by) : null, updatedAt: Date.parse(d.updated_at), version: d.version,
          privMemo: memo ? { [role]: memo.body } : {},
          places: ps.map(p => Object.assign({}, p.details || {}, { id: p.id, name: p.name, category: p.category, lat: p.lat, lng: p.lng, day: p.day, stayMin: p.stay_min, fixedTime: t5(p.fixed_time), skipped: p.skipped, addedBy: p.added_by ? roleOf(p.added_by) : null })),
          segs: sg,
          expenses: exps.filter(e => e.date_id === d.id).map(e => ({ id: e.id, cat: e.category, amount: e.amount, payer: e.payer, memo: e.memo, date: e.paid_on, receipt: e.receipt_path })),
          checklist: cks.filter(c => c.date_id === d.id).map(c => ({ id: c.id, text: c.text, owner: c.owner, done: c.done, doneBy: c.done_by }))
        });
      })
    };
    members.forEach(m => { S.avail[m.role] = m.available_days || []; if (m.mood) S.mood[m.role] = m.user_id === user.id || !m.mood.hidden ? m.mood : { hidden: true }; });
    S.partnerJoined = !!partnerId;
    rebuildSnapshot(S);
    lastState = S;
    cacheWrite(S);
    return S;
  }
  const num = v => (v == null ? null : +v);
  const clean = o => { Object.keys(o).forEach(k => (o[k] == null || o[k] === '') && delete o[k]); return o; };
  const kst = iso => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 16); // datetime-local (KST)
  const fromKst = v => (v ? v + ':00+09:00' : null);

  // ---------- 앱 상태 → DB 행 ----------
  const uidOf = r => (r === role ? user.id : partnerId);
  function rowsOf(S) {
    const R = { couples: [], members: [], dates: [], date_places: [], route_segments: [], expenses: [], checklist_items: [], private_memos: [], events: [], anniversaries: [], wishlist: [], hearts: [], letters: [] };
    const p = S.profile, mine = p[role];
    const otherRole = role === 'him' ? 'her' : 'him';
    R.couples.push({ id: cid, first_met: p.firstMet, dating_start: p.datingStart || null, couple_name: p.coupleName || null, first_place: p.firstPlace || null, intro: p.intro || null, goal: p.goal || null,
      vehicle: S.vehicle, house: S.house, settings: partnerId ? (S._pend || {}) : { partnerProfile: p[otherRole], partnerRole: otherRole } });
    R.members.push({ couple_id: cid, user_id: user.id, name: mine.name, nick: mine.nick || null, birthday: mine.birthday || null, bear_name: mine.bearName || null, color: mine.color || null, mbti: mine.mbti || null,
      mood: S.mood[role] || null, available_days: S.avail[role] || [] });
    (S.dates || []).forEach(d => {
      const { id, title, date, days, region, startTime, endTime, transport, origin, origin2, meet, final, budget, memo, status, places, segs, expenses, checklist, privMemo, version, createdBy, updatedBy, updatedAt, secretUntil, ...extra } = d;
      R.dates.push({ id, couple_id: cid, title, date: date || null, days: days || 1, region: region || null, start_time: startTime || null, end_time: endTime || null, transport: transport || 'car',
        origin: origin || {}, origin2: origin2 || {}, meet: meet || null, final: final || {}, budget: budget ?? null, memo: memo || null, status: status || 'planned', extra, secret_until: secretUntil || null, _v: version });
      (places || []).forEach((pl, i) => { const { id: pid, name, category, lat, lng, day, stayMin, fixedTime, skipped, addedBy, ...details } = pl;
        R.date_places.push({ id: pid, date_id: id, couple_id: cid, position: i, name, category, lat: lat ?? null, lng: lng ?? null, day: day || 1, stay_min: stayMin || 60, fixed_time: fixedTime || null, skipped: !!skipped, details }); });
      Object.entries(segs || {}).forEach(([k, s]) => R.route_segments.push({ date_id: id, couple_id: cid, seg_key: k, mode: s.mode || null, car_km: s.carKm ?? null, car_min: s.carMin ?? null, walk_km: s.walkKm ?? null, walk_min: s.walkMin ?? null,
        transit_min: s.transitMin ?? null, transit_note: s.transitNote || null, source: s.src || null, fetched_at: s.src ? (s.fetchedAt || null) : null }));
      (expenses || []).forEach(e => R.expenses.push({ id: e.id, date_id: id, couple_id: cid, category: e.cat, amount: e.amount, payer: e.payer, paid_on: e.date || null, memo: e.memo || null, receipt_path: e.receipt || null }));
      (checklist || []).forEach((c, i) => R.checklist_items.push({ id: c.id, date_id: id, couple_id: cid, text: c.text, owner: c.owner, done: !!c.done, done_by: c.doneBy || null, position: i }));
      if (privMemo && privMemo[role] != null) R.private_memos.push({ date_id: id, user_id: user.id, body: privMemo[role] });
    });
    (S.events || []).forEach(e => R.events.push({ id: e.id, couple_id: cid, title: e.title, date: e.date, time: e.time || null, type: e.type || null, owner: e.owner || 'both', yearly: !!e.yearly }));
    (S.customAnn || []).forEach(a => R.anniversaries.push({ id: a.id, couple_id: cid, title: a.title, date: a.date, yearly: !!a.yearly }));
    (S.wish || []).forEach(w => R.wishlist.push({ id: w.id, couple_id: cid, type: w.type, name: w.name, link: w.link || null, reason: w.reason || null, likes: w.likes || {}, added_by: w.by }));
    (S.hearts || []).forEach(h => R.hearts.push({ id: h.id, couple_id: cid, from_role: h.from, kind: h.kind }));
    (S.letters || []).filter(l => l.from === role && !l.locked).forEach(l => R.letters.push({ id: l.id, couple_id: cid, recipient: uidOf(l.to), title: l.title || null, body: l.body, open_at: fromKst(l.openAt) }));
    return R;
  }
  const KEYS = { couples: r => r.id, members: r => r.user_id, route_segments: r => r.date_id + '|' + r.seg_key, private_memos: r => r.date_id };
  const keyOf = (t, r) => (KEYS[t] ? KEYS[t](r) : r.id);
  const strip = r => { const { _v, ...x } = r; return JSON.stringify(x); };
  function rebuildSnapshot(S) { const R = rowsOf(S); Object.keys(R).forEach(t => { snap[t] = new Map(R[t].map(r => [keyOf(t, r), strip(r)])); }); }

  // 부모 → 자식 순서로 반영, 삭제는 자식 → 부모
  const ORDER = ['couples', 'members', 'dates', 'date_places', 'route_segments', 'expenses', 'checklist_items', 'private_memos', 'events', 'anniversaries', 'wishlist', 'hearts', 'letters'];
  const INSERT_ONLY = { hearts: 1 };
  async function persist(S, what) {
    lastState = S; cacheWrite(S);
    if (busy) { dirty = what || dirty || ''; return; }
    if (!navigator.onLine) { setStatus('오프라인 · 연결되면 저장돼요'); return; }
    busy = true; setStatus('저장 중…');
    try {
      const R = rowsOf(S), plan = {};
      ORDER.forEach(t => {
        const prev = snap[t] || new Map(), next = new Map(R[t].map(r => [keyOf(t, r), r]));
        plan[t] = { up: R[t].filter(r => prev.get(keyOf(t, r)) !== strip(r)), del: INSERT_ONLY[t] || t === 'couples' || t === 'members' ? [] : [...prev.keys()].filter(k => !next.has(k)) };
      });
      for (const t of ORDER) {
        const { up } = plan[t]; if (!up.length) continue;
        if (t === 'couples') await must(sb.from('couples').update(noId(up[0])).eq('id', cid));
        else if (t === 'members') await must(sb.from('couple_members').update(noKeys(up[0])).eq('user_id', user.id));
        else if (t === 'dates') {
          for (const r of up) {
            const { _v, ...row } = r;
            if (snap.dates.has(r.id)) {
              const { data, error } = await sb.from('dates').update(row).eq('id', r.id).eq('version', _v).select('version');
              if (error) throw error;
              if (!data.length) { await conflict(); return; }
              const d = S.dates.find(x => x.id === r.id); if (d) d.version = data[0].version;
            } else {
              const { data, error } = await sb.from('dates').insert(row).select('version'); if (error) throw error;
              const d = S.dates.find(x => x.id === r.id); if (d) d.version = data[0].version;
            }
          }
        } else if (t === 'hearts') await must(sb.from('hearts').insert(up));
        else await must(sb.from(t).upsert(up, { onConflict: t === 'route_segments' ? 'date_id,seg_key' : t === 'private_memos' ? 'date_id,user_id' : 'id' }));
      }
      for (const t of ORDER.slice().reverse()) {
        const { del } = plan[t]; if (!del.length) continue;
        if (t === 'route_segments') { for (const k of del) { const [d, s] = k.split('|'); await must(sb.from(t).delete().eq('date_id', d).eq('seg_key', s)); } }
        else if (t === 'private_memos') await must(sb.from(t).delete().in('date_id', del).eq('user_id', user.id));
        else await must(sb.from(t).delete().in('id', del));
      }
      if (what) await sb.from('activity_log').insert({ couple_id: cid, what });
      rebuildSnapshot(S); setStatus('');
    } catch (e) {
      console.error(e);
      setStatus(navigator.onLine ? '저장 실패 · 다시 시도해요' : '오프라인 · 연결되면 저장돼요');
      if (navigator.onLine) errCb('저장하지 못했어요: ' + (e.message || e));
    } finally {
      busy = false;
      if (dirty !== null) { const w = dirty; dirty = null; persist(lastState, w); }
    }
  }
  const must = async p => { const { error } = await p; if (error) throw error; };
  const noId = r => { const { id, ...x } = r; return x; };
  const noKeys = r => { const { couple_id, user_id, ...x } = r; return x; };
  async function conflict() {
    errCb('상대가 먼저 같은 데이트를 수정했어요. 최신 내용으로 불러왔어요. 방금 바꾼 내용을 다시 적용해 주세요.');
    const S = await load(); remoteCb(S);
  }

  // ---------- 실시간 ----------
  let rt = null;
  function subscribe() {
    const tables = ['dates', 'date_places', 'route_segments', 'expenses', 'checklist_items', 'events', 'anniversaries', 'wishlist', 'hearts', 'letters', 'media', 'couple_members'];
    let ch = sb.channel('couple-' + cid);
    tables.forEach(t => { ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: 'couple_id=eq.' + cid }, onChange); });
    ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: 'couples', filter: 'id=eq.' + cid }, onChange);
    rt = ch.subscribe();
  }
  let rtTimer;
  function onChange() {
    clearTimeout(rtTimer);
    rtTimer = setTimeout(async () => { if (busy) return onChange(); try { const S = await load(); remoteCb(S); } catch (e) { console.error(e); } }, 500);
  }

  // ---------- 사진 (비공개 Storage + 서명 URL) ----------
  async function uploadPhoto(dataUrl) {
    const blob = await (await fetch(dataUrl)).blob();
    const path = cid + '/' + crypto.randomUUID() + '.jpg';
    const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    return 'media:' + path;
  }
  function src(p) {
    if (!p || !p.startsWith('media:')) return p;
    const path = p.slice(6);
    if (photoUrls.has(path)) return photoUrls.get(path) || '';
    photoUrls.set(path, '');
    sb.storage.from('media').createSignedUrl(path, 3600).then(({ data }) => { if (data) { photoUrls.set(path, data.signedUrl); remoteCb(lastState); } });
    return '';
  }

  // ---------- 캐시 / 상태 표시 ----------
  function cacheWrite(S) { try { if ((S.settings || {}).noCache) return localStorage.removeItem(CACHE); localStorage.setItem(CACHE, JSON.stringify(S)); } catch (e) { } }
  function setStatus(m) { const b = $('.demo'); if (b) b.textContent = m || '온라인'; }
  window.addEventListener('online', () => { setStatus('다시 연결됨'); if (lastState) persist(lastState, ''); onChange(); });
  window.addEventListener('offline', () => setStatus('오프라인'));
  // 앱을 다시 화면에 띄우면 최신 내용으로 (상대가 보낸 잠긴 편지 알림 등 실시간 알림이 오지 않는 변경 반영)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && cid && navigator.onLine) onChange(); });

  // ---------- 시작 ----------
  window.CloudStoreReady = (async () => {
    // 초대 링크로 들어왔으면 코드 기억 (로그인 메일 링크를 누르고 돌아와도 자동 입력)
    try { const iv = new URLSearchParams(location.search).get('invite'); if (iv) localStorage.setItem('clouddate.invite', iv.toUpperCase()); } catch (e) { }
    const cfg = window.CLOUD_CFG || {};
    if (!cfg.url || !cfg.publishableKey || !window.supabase) return null; // 설정이 없으면 기기 저장 모드
    sb = window.supabase.createClient(cfg.url, cfg.publishableKey, { auth: { persistSession: true, detectSessionInUrl: true } });
    let { data: { session } } = await sb.auth.getSession();
    if (session && navigator.onLine) { // 저장된 로그인이 더 이상 유효하지 않으면(계정 삭제 등) 정리하고 다시 로그인
      const { error } = await sb.auth.getUser();
      if (error && /not found|invalid|expired|does not exist|JWT/i.test(error.message)) { await sb.auth.signOut({ scope: 'local' }); session = null; }
    }
    // 개발용 시험 로그인: 내 컴퓨터(localhost)에서 ?testanon=1 일 때만 (Supabase 익명 로그인이 켜져 있어야 동작)
    const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (!session && isLocal && new URLSearchParams(location.search).get('testanon') === '1') {
      const { data, error } = await sb.auth.signInAnonymously(); if (error) throw error; user = data.user;
    } else user = session ? session.user : await loginFlow();
    closeOverlay();
    let m = await q(sb.from('couple_members').select('couple_id, role').eq('user_id', user.id));
    let setup = null;
    if (!m.length) { setup = await connectFlow(); m = await q(sb.from('couple_members').select('couple_id, role').eq('user_id', user.id)); }
    const api = {
      get role() { return role; }, get partnerJoined() { return !!partnerId; },
      state: null, needsSetup: !!(setup && setup.needsSetup), justJoined: !!(setup && setup.joined),
      onRemote(cb) { remoteCb = cb; }, onError(cb) { errCb = cb; },
      persist, src, uploadPhoto,
      async setup(S) {
        const r = S.me, p = S.profile[r];
        const { data, error } = await sb.rpc('create_couple', { p_role: r, p_name: p.name, p_first_met: S.profile.firstMet });
        if (error) throw error;
        cid = data; role = r; partnerId = null;
        ORDER.forEach(t => { snap[t] = new Map(); });
        await persist(S, '우리 공간 만들기');
        api.state = await load(); subscribe(); return api.state;
      },
      async createInvite() { const { data, error } = await sb.rpc('create_invite'); if (error) throw error; return { code: data, link: location.origin + location.pathname + '?invite=' + data }; },
      async markRead(id) { await sb.rpc('mark_letter_read', { p_id: id }); },
      async logout() { try { localStorage.removeItem(CACHE); } catch (e) { } if (rt) sb.removeChannel(rt); await sb.auth.signOut(); location.reload(); },
      async deleteAccountData() { /* 탈퇴: 운영자가 /api/account DELETE 연결 (서비스 키 필요) */ throw new Error('관리자 탈퇴 API 연결 필요'); }
    };
    if (m.length) {
      cid = m[0].couple_id; role = m[0].role;
      try { api.state = await load(); }
      catch (e) { // 오프라인이면 기기 캐시로 열람
        const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (!c) throw e; api.state = c; setStatus('오프라인 · 저장된 내용');
      }
      subscribe();
    }
    return api;
  })();
})();
