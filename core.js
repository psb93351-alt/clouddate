/* 구름데이트 core logic — 화면과 무관한 순수 계산 함수 모음.
   프리뷰(브라우저)와 운영 앱(lib/core.ts로 이식)에서 같은 규칙을 씁니다. */
(function (root) {
  'use strict';
  const TZ = 'Asia/Seoul';
  const pad = n => String(n).padStart(2, '0');

  // ---------- 날짜 (한국 달력 기준) ----------
  function seoulToday(now) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(now || new Date());
    const get = t => +parts.find(p => p.type === t).value;
    return ymd(get('year'), get('month'), get('day'));
  }
  function seoulNowMinutes(now) {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now || new Date());
    const get = t => +parts.find(p => p.type === t).value;
    return get('hour') * 60 + get('minute');
  }
  function ymd(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function parse(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    const t = Date.UTC(y, mo - 1, d);
    const back = new Date(t);
    if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null; // 2023-02-29 같은 잘못된 날짜 거부
    return { y, m: mo, d };
  }
  // 시간대와 무관한 '달력 날짜 번호' (UTC 자정 기준 일수)
  function dayNum(s) { const p = parse(s); return p ? Math.round(Date.UTC(p.y, p.m - 1, p.d) / 86400000) : NaN; }
  function fromDayNum(n) { const dt = new Date(n * 86400000); return ymd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()); }
  function addDays(s, n) { return fromDayNum(dayNum(s) + n); }
  function diffDays(a, b) { return dayNum(b) - dayNum(a); }
  /** 첫날을 1일로 세는 'N일째' */
  function dayCount(start, today) { return diffDays(start, today) + 1; }
  /** 경과일 D+N (첫날 = D+0) */
  function elapsed(start, today) { return diffDays(start, today); }
  function weekday(s) { const p = parse(s); return '일월화수목금토'[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()]; }
  function korDate(s, withWeekday) {
    const p = parse(s); if (!p) return '';
    return p.y + '년 ' + p.m + '월 ' + p.d + '일' + (withWeekday ? ' (' + weekday(s) + ')' : '');
  }
  function shortDate(s) { const p = parse(s); return p ? p.m + '.' + p.d + ' (' + weekday(s) + ')' : ''; }
  function dLabel(n) { return n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + (-n); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  // 매년 돌아오는 날: 2월 29일은 평년엔 2월 28일로
  function yearly(md, y) {
    let [m, d] = md.split('-').map(Number);
    if (m === 2 && d === 29 && !isLeap(y)) d = 28;
    return ymd(y, m, d);
  }

  /** 다가오는 기념일 목록 (오늘 포함, 오름차순) */
  function anniversaries(opt, today, horizonDays) {
    const out = [], H = horizonDays == null ? 400 : horizonDays, t = dayNum(today);
    const push = (date, title, kind, extra) => {
      const dn = dayNum(date);
      if (dn >= t && dn <= t + H) out.push(Object.assign({ date, title, kind, dday: dn - t }, extra || {}));
    };
    // 100일·주년은 사귄 날 기준 (사귄 날이 없으면 처음 만난 날 기준)
    const dating = parse(opt.datingStart) ? opt.datingStart : null, first = dating || opt.firstMet;
    if (parse(first)) {
      const cur = dayCount(first, today);
      // 100일 단위 (N일째가 되는 날 = 시작일 + N-1)
      for (let n = Math.max(100, Math.ceil(cur / 100) * 100); n <= cur + H; n += 100) {
        push(addDays(first, n - 1), n + '일', n % 1000 === 0 ? 'k' : 'h', { n });
      }
      const fp = parse(first), ty = parse(today).y;
      for (let y = ty; y <= ty + 2; y++) {
        const yr = y - fp.y;
        if (yr >= 1) push(yearly(pad(fp.m) + '-' + pad(fp.d), y), yr + '주년', 'y', { n: yr });
      }
    }
    if (dating && parse(opt.firstMet) && opt.firstMet !== dating) { // 처음 만난 날도 따로 챙기기
      const mp = parse(opt.firstMet), ty = parse(today).y;
      for (let y = ty; y <= ty + 2; y++) {
        const yr = y - mp.y;
        if (yr >= 1) push(yearly(pad(mp.m) + '-' + pad(mp.d), y), '처음 만난 지 ' + yr + '년', 'y2', { n: yr });
      }
    }
    const ty = parse(today).y;
    (opt.birthdays || []).forEach(b => {
      const p = parse(b.date); if (!p) return;
      for (let y = ty; y <= ty + 1; y++) push(yearly(pad(p.m) + '-' + pad(p.d), y), b.name + ' 생일', 'b');
    });
    for (let y = ty; y <= ty + 1; y++) {
      push(ymd(y, 2, 14), '발렌타인데이', 's');
      push(ymd(y, 3, 14), '화이트데이', 's');
      push(ymd(y, 12, 25), '크리스마스', 's');
    }
    (opt.custom || []).forEach(c => {
      if (!parse(c.date)) return;
      if (c.yearly) { const p = parse(c.date); for (let y = ty; y <= ty + 1; y++) push(yearly(pad(p.m) + '-' + pad(p.d), y), c.title, 'c'); }
      else push(c.date, c.title, 'c');
    });
    const seen = {};
    return out.filter(a => { const k = a.date + a.title; if (seen[k]) return false; seen[k] = 1; return true; })
      .sort((a, b) => a.dday - b.dday);
  }

  // ---------- 시간 ----------
  function toMin(hhmm) { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ''); return m ? +m[1] * 60 + +m[2] : null; }
  function fmtMin(min) {
    if (min == null || isNaN(min)) return '--:--';
    const dayOff = Math.floor(min / 1440), m = ((min % 1440) + 1440) % 1440;
    return (dayOff > 0 ? '다음날 ' : '') + pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  }
  function fmtDur(min) {
    if (min == null || isNaN(min)) return '?';
    min = Math.round(min); const h = Math.floor(min / 60), m = min % 60;
    return h ? h + '시간' + (m ? ' ' + m + '분' : '') : m + '분';
  }
  function fmtKm(km) {
    if (km == null || isNaN(km)) return '?';
    return km < 1 ? Math.round(km * 1000) + 'm' : (Math.round(km * 10) / 10) + 'km';
  }
  function won(n) { return n == null || isNaN(n) ? '-' : Math.round(n).toLocaleString('ko-KR') + '원'; }

  // ---------- 거리 ----------
  function hasCoord(p) { return p && isFinite(p.lat) && isFinite(p.lng) && p.lat !== '' && p.lng !== '' && p.lat != null && p.lng != null; }
  /** 두 좌표 사이 직선거리(km). 실제 도로/보행 경로가 아님! */
  function straightKm(a, b) {
    if (!hasCoord(a) || !hasCoord(b)) return null;
    const R = 6371, r = x => x * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  /** 붙여 넣은 링크/텍스트에서 좌표 추출 (가능한 경우만) */
  function parseCoords(text) {
    const s = String(text || '');
    let m = /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/.exec(s);                 // ...@37.5,127.0
    if (!m) m = /[?&](?:lat|y)=(-?\d{1,3}\.\d+).*?[?&](?:lng|lon|x)=(-?\d{1,3}\.\d+)/.exec(s);
    if (!m) { const c = /[?&]c=(\d{2,3}\.\d+),(\d{2}\.\d+)/.exec(s); if (c) m = [0, c[2], c[1]]; } // 네이버 c=lng,lat
    if (!m) m = /(3[3-8]\.\d{3,})\s*[, ]\s*(12[4-9]\.\d{3,}|13[0-2]\.\d{3,})/.exec(s);    // "37.56, 126.97"
    if (!m) return null;
    const lat = +m[1], lng = +m[2];
    if (lat < 32 || lat > 44 || lng < 123 || lng > 133) return null; // 한국 범위 밖이면 무시
    return { lat, lng };
  }
  function linkSource(url) {
    const s = String(url || '');
    if (/naver\.(me|com)/.test(s)) return 'naver';
    if (/instagram\.com/.test(s)) return 'instagram';
    if (/blog\.naver|tistory|brunch/.test(s)) return 'blog';
    if (/kakao/.test(s)) return 'kakao';
    return s ? 'link' : '';
  }

  // ---------- 외부 길찾기 링크 ----------
  const enc = encodeURIComponent;
  function navLinks(from, to, mode) {
    const L = [];
    if (hasCoord(to)) {
      const nm = mode === 'walk' ? 'walk' : mode === 'transit' ? 'public' : 'car';
      let n = 'nmap://route/' + nm + '?dlat=' + to.lat + '&dlng=' + to.lng + '&dname=' + enc(to.name || '도착');
      if (hasCoord(from)) n += '&slat=' + from.lat + '&slng=' + from.lng + '&sname=' + enc(from.name || '출발');
      L.push({ id: 'naver', label: '네이버지도 앱', href: n + '&appname=clouddate' });
      const k = hasCoord(from)
        ? 'https://map.kakao.com/link/from/' + enc(from.name || '출발') + ',' + from.lat + ',' + from.lng + '/to/' + enc(to.name || '도착') + ',' + to.lat + ',' + to.lng
        : 'https://map.kakao.com/link/to/' + enc(to.name || '도착') + ',' + to.lat + ',' + to.lng;
      L.push({ id: 'kakao', label: '카카오맵', href: k });
      L.push({ id: 'tmap', label: 'TMAP 앱', href: 'tmap://route?goalname=' + enc(to.name || '도착') + '&goalx=' + to.lng + '&goaly=' + to.lat });
    }
    if (to && to.name) L.push({ id: 'nsearch', label: '네이버지도에서 검색', href: 'https://map.naver.com/p/search/' + enc((to.address || '') + ' ' + to.name).trim() });
    return L;
  }

  // ---------- 동선 / 타임라인 ----------
  const MODES = { car: '자동차', walk: '도보', transit: '대중교통' };
  function segKey(a, b) { return a + '>' + b; }
  /**
   * 일정 계산. 반환: steps(장소별 도착/시작/종료), segs(구간), warnings, totals.
   * 구간 시간은 seg 데이터(API 결과 또는 직접 입력)에서만 가져오고, 없으면 unknown 처리.
   */
  function timeline(date, opt) {
    opt = opt || {};
    const buf = opt.parkBufferMin == null ? 10 : opt.parkBufferMin;
    const origin = Object.assign({ id: 'origin', name: '출발지' }, date.origin || {});
    const final = Object.assign({ id: 'final', name: '최종 목적지' }, date.final || {});
    const places = (date.places || []).filter(p => !p.skipped);
    const nodes = [origin].concat(places, hasCoord(final) || (final.name && final.name !== '최종 목적지') ? [final] : []);
    const segData = date.segs || {};
    const startMin = toMin(date.startTime) ?? 600;
    let t = startMin + (date.delayMin || 0);
    const usesCar = date.transport === 'car';
    let carAt = usesCar ? 'origin' : null;
    const steps = [], segs = [], warnings = [];
    let carKm = 0, walkKm = 0, travelMin = 0, unknownSegs = 0, curDay = 1, dayStart = startMin;
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], b = nodes[i], key = segKey(a.id, b.id);
      const sd = segData[key] || {};
      const mode = sd.mode || date.transport || 'car';
      const sl = straightKm(a, b);
      // 다음 날로 넘어가면 그날 시작 시각부터 다시 계산 (숙소에서 출발)
      const day = b.day || curDay;
      if (day > curDay) {
        const ds = toMin(date.dayStarts && date.dayStarts[day]) ?? dayStart;
        t = Math.max(t, (day - 1) * 1440 + ds);
        curDay = day;
      }
      let returnWalk = null;
      if (mode === 'car' && usesCar && carAt && carAt !== a.id) {
        const carNode = nodes.find(n => n.id === carAt) || origin;
        const rk = segKey(a.id, 'car@' + carAt);
        const rd = segData[rk] || {};
        returnWalk = { from: a, to: carNode, key: rk, km: rd.walkKm ?? null, min: rd.walkMin ?? null, straight: straightKm(a, carNode) };
        warnings.push({ type: 'car', at: b.id, msg: '차량은 「' + carNode.name + '」에 주차돼 있어요. ' + b.name + '(으)로 가기 전에 차량까지 걸어서 돌아가야 해요.' });
        if (returnWalk.min != null) { t += returnWalk.min; walkKm += returnWalk.km || 0; travelMin += returnWalk.min; }
        else unknownSegs++;
      }
      let km = null, min = null;
      if (mode === 'car') { km = sd.carKm ?? null; min = sd.carMin ?? null; }
      else if (mode === 'walk') { km = sd.walkKm ?? null; min = sd.walkMin ?? null; }
      else { km = null; min = sd.transitMin ?? null; }
      const known = min != null;
      if (!known) unknownSegs++;
      const depart = t;
      if (known) {
        travelMin += min;
        if (mode === 'car') carKm += km || 0; else if (mode === 'walk') walkKm += km || 0;
      }
      let arrive = t + (known ? min : 0) + (mode === 'car' && b.id !== 'final' ? buf : 0);
      if (mode === 'car' && usesCar) carAt = b.id;
      segs.push({ key, from: a, to: b, mode, km, min, known, straight: sl, data: sd, returnWalk, depart });
      if (b.id === 'final') {
        steps.push({ node: b, arrive, isFinal: true });
        t = arrive;
        break;
      }
      const fixed = toMin(b.fixedTime);
      const fixedAbs = fixed != null ? (curDay - 1) * 1440 + fixed : null;
      let start = arrive, late = 0, leaveBy = null;
      if (fixedAbs != null) {
        leaveBy = fixedAbs - (known ? min : 0) - (mode === 'car' ? buf : 0) - (returnWalk && returnWalk.min ? returnWalk.min : 0);
        if (arrive > fixedAbs) { late = arrive - fixedAbs; warnings.push({ type: 'late', at: b.id, msg: '「' + b.name + '」 고정 예약(' + b.fixedTime + ')에 ' + fmtDur(late) + ' 늦어요. 앞 일정을 줄이거나 건너뛰어야 해요. (예약 시각은 자동으로 바꾸지 않아요)' }); }
        start = Math.max(arrive, fixedAbs);
      }
      const stay = (+b.stayMin || 60) + (+b.extraMin || 0);
      const end = start + stay;
      if (b.closeTime && toMin(b.closeTime) != null && end > (curDay - 1) * 1440 + toMin(b.closeTime))
        warnings.push({ type: 'hours', at: b.id, msg: '「' + b.name + '」 영업 종료(' + b.closeTime + ') 이후까지 머무는 일정이에요.' });
      if (b.lodging && b.lodging.checkIn && toMin(b.lodging.checkIn) != null && arrive < (curDay - 1) * 1440 + toMin(b.lodging.checkIn))
        warnings.push({ type: 'checkin', at: b.id, msg: '「' + b.name + '」 체크인(' + b.lodging.checkIn + ')보다 먼저 도착해요. 짐 보관 가능 여부를 확인하세요.' });
      steps.push({ node: b, arrive, start, end, stay, late, leaveBy, fixed: fixedAbs, day: curDay });
      t = end;
    }
    return {
      steps, segs, warnings, startMin, endMin: t,
      totals: { carKm, walkKm, travelMin, unknownSegs, segCount: segs.length },
      carAt
    };
  }

  /** 예상 주유비: 자동차 거리 / 연비 × 단가 (모두 있어야 계산) */
  function fuelCost(carKm, kmPerL, pricePerL) {
    if (!(carKm > 0) || !(+kmPerL > 0) || !(+pricePerL > 0)) return null;
    return carKm / +kmPerL * +pricePerL;
  }
  /** 주차장 높이 제한 vs 차량 높이 */
  function heightCheck(vehicleMm, limitMm) {
    if (!(+vehicleMm > 0) || !(+limitMm > 0)) return { ok: null, msg: '확인 필요' };
    const gap = +limitMm - +vehicleMm;
    if (gap < 0) return { ok: false, msg: '진입 불가 (' + -gap + 'mm 초과)' };
    if (gap < 100) return { ok: null, msg: '여유 ' + gap + 'mm — 루프랙 등 확인 필요' };
    return { ok: true, msg: '진입 가능 (여유 ' + gap + 'mm)' };
  }

  /**
   * 순서 추천: 고정 예약 장소의 상대 순서는 유지하고, 나머지는 거리 합이 최소가 되는 순서를 찾음.
   * metric(a,b): 실제 경로 km가 있으면 그것, 없으면 직선거리 → 결과에 basis 표시.
   */
  function suggestOrder(date) {
    const places = (date.places || []).filter(p => !p.skipped);
    if (places.length < 3 || places.length > 8) return null;
    const segData = date.segs || {};
    let basis = 'route';
    const metric = (a, b) => {
      const sd = segData[segKey(a.id, b.id)];
      if (sd && sd.carKm != null) return sd.carKm;
      basis = 'straight';
      const s = straightKm(a, b); return s == null ? 1e6 : s;
    };
    if (places.some(p => !hasCoord(p))) return { error: '좌표가 없는 장소가 있어 비교할 수 없어요.' };
    const origin = Object.assign({ id: 'origin' }, date.origin || {});
    const final = hasCoord(date.final) ? Object.assign({ id: 'final' }, date.final) : null;
    const cost = order => {
      let s = 0, prev = hasCoord(origin) ? origin : null;
      order.forEach(p => { if (prev) s += metric(prev, p); prev = p; });
      if (final) s += metric(prev, final);
      return s;
    };
    const fixedIdx = places.map((p, i) => (p.fixedTime ? i : -1)).filter(i => i >= 0);
    const ok = order => {
      // 고정 예약은 같은 상대 순서 + 날짜 그룹 유지
      const f = order.filter(p => p.fixedTime).map(p => p.id);
      const of = places.filter(p => p.fixedTime).map(p => p.id);
      if (f.join() !== of.join()) return false;
      for (let i = 1; i < order.length; i++) if ((order[i].day || 1) < (order[i - 1].day || 1)) return false;
      return true;
    };
    let best = places, bestC = cost(places);
    const perm = (arr, l) => {
      if (l === arr.length) { if (ok(arr)) { const c = cost(arr); if (c < bestC - 1e-9) { bestC = c; best = arr.slice(); } } return; }
      for (let i = l; i < arr.length; i++) { [arr[l], arr[i]] = [arr[i], arr[l]]; perm(arr, l + 1); [arr[l], arr[i]] = [arr[i], arr[l]]; }
    };
    perm(places.slice(), 0);
    return { order: best.map(p => p.id), before: cost(places), after: bestC, basis, changed: best.some((p, i) => p.id !== places[i].id), fixedCount: fixedIdx.length };
  }

  // ---------- 정산 ----------
  function settle(expenses, ratioHim) {
    const r = ratioHim == null ? 0.5 : ratioHim;
    let total = 0, him = 0, her = 0, joint = 0;
    (expenses || []).forEach(e => {
      const a = +e.amount || 0; total += a;
      if (e.payer === 'him') him += a; else if (e.payer === 'her') her += a; else joint += a;
    });
    const shouldHim = (him + her) * r, diff = him - shouldHim; // +면 여자가 남자에게
    return { total, him, her, joint, transfer: Math.round(diff) };
  }

  // ---------- ICS ----------
  function ics(events) {
    const esc = s => String(s || '').replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CloudDate//KO', 'CALSCALE:GREGORIAN'];
    events.forEach((e, i) => {
      const d = e.date.replace(/-/g, '');
      L.push('BEGIN:VEVENT', 'UID:' + (e.id || i) + '@clouddate', 'SUMMARY:' + esc(e.title));
      if (e.time) {
        const tm = e.time.replace(':', '') + '00';
        L.push('DTSTART;TZID=Asia/Seoul:' + d + 'T' + tm);
      } else {
        L.push('DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + addDays(e.date, 1).replace(/-/g, ''));
      }
      if (e.note) L.push('DESCRIPTION:' + esc(e.note));
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n');
  }

  const api = { TZ, seoulToday, seoulNowMinutes, parse, dayNum, addDays, diffDays, dayCount, elapsed, weekday, korDate, shortDate, dLabel, isLeap,
    anniversaries, toMin, fmtMin, fmtDur, fmtKm, won, hasCoord, straightKm, parseCoords, linkSource, navLinks, MODES, segKey, timeline,
    fuelCost, heightCheck, suggestOrder, settle, ics };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CD = api;
})(typeof window !== 'undefined' ? window : globalThis);
