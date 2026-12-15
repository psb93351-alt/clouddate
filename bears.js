/* 구름데이트 3D 월드 — Three.js 기본 도형으로 직접 모델링한 커플 곰, 집, 자동차.
   외부 모델 파일을 쓰지 않으므로 라이선스 문제가 없습니다. */
(function (root) {
  'use strict';
  function webglOK() {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  }

  const C = {
    fur: 0xfbfbf8, furShade: 0xf2f0ea, inner: 0xffd6e7, nose: 0x3b3340, eye: 0x1f1b24,
    sky: 0xa8d8ff, skyDeep: 0x64b5f6, pink: 0xffc2d9, pinkDeep: 0xff9fc2, cheek: 0xffb3cc,
    mint: 0xbfeedd, yellow: 0xfff3cd, lav: 0xdcd0ff, wall: 0xffffff, roof: 0x8ccbff, wood: 0xe9d6c0
  };

  function World(canvas, opts) {
    opts = opts || {};
    const THREE = root.THREE;
    this.THREE = THREE;
    this.canvas = canvas;
    this.opts = opts;
    this.low = !!opts.lowSpec;
    this.motion = opts.motion || 'full'; // full | reduced | off
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.low, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(this.low ? 1 : Math.min(2, window.devicePixelRatio || 1));
    r.shadowMap.enabled = !this.low;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    this.orbit = { yaw: opts.yaw ?? (opts.house ? -0.28 : 0), pitch: opts.house ? 0.3 : 0.34, dist: opts.dist || (opts.house ? 10.5 : 8.8), target: new THREE.Vector3(opts.house ? 0.3 : 0, opts.house ? 1.25 : 0.7, opts.house ? -0.4 : 0.15) };

    scene.add(new THREE.HemisphereLight(0xffffff, 0xa9cdf0, 0.5));
    const sun = this.sun = new THREE.DirectionalLight(0xfff8ee, 0.78);
    sun.position.set(3.5, 7, 4.5);
    sun.castShadow = !this.low;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 4;
    const sc = sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 20;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xdff1ff, 0.28); fill.position.set(-4, 3, 2); scene.add(fill);

    // 바닥: 폭신한 구름 섬
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(opts.house ? 5.2 : 3.2, opts.house ? 5.4 : 3.4, 0.35, 48), this.mat(0xeaf6ff, 1));
    ground.position.y = -0.175; ground.receiveShadow = true; scene.add(ground);
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(opts.house ? 4.9 : 2.9, opts.house ? 4.9 : 2.9, 0.06, 48), this.mat(0xcdeedd, 1));
    lawn.position.y = 0.03; lawn.receiveShadow = true; scene.add(lawn); this.lawn = lawn;
    for (let i = 0; i < 14; i++) { // 섬 가장자리 구름 덩어리
      const a = i / 14 * Math.PI * 2, rad = opts.house ? 5.1 : 3.15;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42 + (i % 3) * 0.08, 16, 12), this.mat(0xffffff, 1));
      puff.position.set(Math.cos(a) * rad, -0.28, Math.sin(a) * rad); puff.scale.y = 0.6; scene.add(puff);
    }

    this.him = this.makeBear('him'); this.her = this.makeBear('her');
    const gap = opts.house ? 0.6 : 0.72;
    const bx = opts.house ? -0.5 : 0, bz = opts.house ? 1.7 : 0;
    this.him.home = new THREE.Vector3(bx - gap, 0.06, bz);
    this.her.home = new THREE.Vector3(bx + gap, 0.06, bz);
    [this.him, this.her].forEach(b => { b.root.position.copy(b.home); if (opts.house) b.root.scale.setScalar(0.78); scene.add(b.root); });
    this.him.root.rotation.y = 0.18; this.her.root.rotation.y = -0.18;

    this.makePets(opts.house ? { x: bx + 0.1, z: bz + 0.62, sc: 0.72 } : { x: 0, z: 0.95, sc: 1 });
    this.fx = new THREE.Group(); scene.add(this.fx);
    this.clouds = new THREE.Group(); scene.add(this.clouds);
    for (let i = 0; i < (this.low ? 2 : 4); i++) this.clouds.add(this.makeCloud(-4 + i * 2.6, 4 + (i % 2) * 0.7, -5 - (i % 3)));
    if (opts.house) { this.house = this.makeHouse(); scene.add(this.house); this.car = this.makeCar(); this.car.position.set(2.7, 0.06, 1.2); this.car.rotation.y = -0.6; scene.add(this.car); this.makeGarden(); this.setSeason(opts.season || 'auto'); }
    else { const s = this.makeProp('star'); s.position.set(-1.9, 2.6, -1.2); this.fx.add(s); this.makeIsland(); this.setSeason(opts.season || 'auto'); }

    this.anims = []; this.clock = 0; this.last = performance.now();
    this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2();
    this.visible = true; this.running = false;
    this.bindInput();
    this.resize();
    this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(canvas);
    this._io = new IntersectionObserver(es => { this.visible = es[0].isIntersecting; this.kick(); }); this._io.observe(canvas);
    this._vis = () => this.kick(); document.addEventListener('visibilitychange', this._vis);
    this.setNight(false);
    this.kick();
  }
  const P = World.prototype;

  P.mat = function (color, rough, extra) {
    const THREE = this.THREE;
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough ?? 0.9, metalness: 0 }, extra || {}));
  };
  P.mesh = function (geo, mat, parent, pos, scale, cast) {
    const m = new this.THREE.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = cast !== false; m.receiveShadow = false;
    if (parent) parent.add(m);
    return m;
  };

  // ---------- 곰 만들기 ----------
  P.makeBear = function (who) {
    const THREE = this.THREE, S = (r, w, h) => new THREE.SphereGeometry(r, w || 28, h || 20);
    const fur = this.mat(C.fur, 0.95), shade = this.mat(C.furShade, 0.95);
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const b = { who, root, body, mats: {}, parts: {}, blinkAt: 1 + Math.random() * 3, look: 0 };
    // 몸통
    const torso = this.mesh(S(0.46), fur, body, [0, 0.7, 0], [1.1, 1.08, 1]);
    b.parts.torso = torso;
    this.mesh(S(0.3), shade, body, [0, 0.66, 0.33], [1, 1.05, 0.5]); // 배
    // 다리
    const legGeo = S(0.2);
    b.legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.24 * s, 0.32, 0.04); body.add(g);
      this.mesh(legGeo, fur, g, [0, -0.12, 0.06], [1.05, 0.9, 1.25]);
      this.mesh(S(0.09, 16, 12), this.mat(C.inner, 0.9), g, [0, -0.14, 0.3], [1, 1, 0.3], false);
      return g; });
    // 팔 (어깨 피벗)
    b.arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.46 * s, 1.0, 0.02); body.add(g);
      const a = this.mesh(S(0.15), fur, g, [0.06 * s, -0.24, 0], [0.95, 1.65, 0.95]); a.userData.part = 'hand';
      g.rotation.z = 0.32 * s; return g; });
    // 머리
    const head = b.head = new THREE.Group(); head.position.set(0, 1.46, 0); body.add(head);
    const skull = this.mesh(S(0.56, 36, 28), fur, head, [0, 0, 0], [1.1, 0.97, 0.98]); skull.userData.part = 'head';
    b.ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(0.37 * s, 0.4, -0.02); head.add(e);
      this.mesh(S(0.17), fur, e, [0, 0, 0], [1, 1, 0.7]);
      this.mesh(S(0.1, 16, 12), this.mat(C.inner, 0.9), e, [0, -0.01, 0.08], [1, 1, 0.4], false); return e; });
    this.mesh(S(0.2), this.mat(0xfffdf8, 0.9), head, [0, -0.15, 0.46], [1.15, 0.8, 0.75]); // 주둥이
    this.mesh(S(0.06, 16, 12), this.mat(C.nose, 0.35), head, [0, -0.09, 0.63], [1.35, 0.95, 0.9]); // 코
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 16, Math.PI), this.mat(C.nose, 0.6));
    mouth.position.set(0, -0.21, 0.615); mouth.rotation.z = Math.PI; head.add(mouth);
    const eyeMat = this.mat(C.eye, 0.25);
    b.eyes = [-1, 1].map(s => { const e = this.mesh(S(0.07, 16, 12), eyeMat, head, [0.2 * s, 0.03, 0.5], [1, 1.15, 0.7], false);
      this.mesh(S(0.012, 8, 6), this.mat(0xffffff, 0.2, { emissive: 0xffffff, emissiveIntensity: 0.5 }), e, [-0.02, -0.02, 0.05], null, false);
      this.mesh(S(0.024, 8, 6), this.mat(0xffffff, 0.2, { emissive: 0xffffff, emissiveIntensity: 0.5 }), e, [0.018, 0.025, 0.045], null, false);
      return e; });
    const cheekMat = this.mat(who === 'her' ? C.cheek : 0xffd9e6, 0.9, { transparent: true, opacity: who === 'her' ? 0.95 : 0.55 });
    b.cheeks = [-1, 1].map(s => this.mesh(S(0.08, 16, 12), cheekMat, head, [0.33 * s, -0.1, 0.42], [1, 0.6, 0.35], false));
    this.mesh(S(0.1, 12, 10), fur, body, [0, 0.45, -0.46], null); // 꼬리
    b.mats.cheek = cheekMat;

    if (who === 'him') {
      const blue = b.mats.main = this.mat(C.sky, 0.82), deep = b.mats.accent = this.mat(C.skyDeep, 0.8);
      // 멜빵바지
      const pants = this.mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.42, 32), blue, body, [0, 0.52, 0], [1.06, 1, 0.98]);
      b.outfitParts = { pants };
      const bib = this.mesh(new THREE.BoxGeometry(0.42, 0.3, 0.08), blue, body, [0, 0.82, 0.46], null);
      bib.rotation.x = -0.18; b.outfitParts.bib = bib;
      [-1, 1].forEach(s => { const st = this.mesh(new THREE.BoxGeometry(0.07, 0.5, 0.04), blue, body, [0.17 * s, 1.0, 0.36]); st.rotation.x = -0.6; st.rotation.z = -0.1 * s;
        this.mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), this.mat(0xffffff, 0.4), body, [0.15 * s, 0.93, 0.52], null).rotation.x = Math.PI / 2 - 0.2; });
      // 스카프
      const scarf = this.mesh(new THREE.TorusGeometry(0.33, 0.085, 12, 28), deep, body, [0, 1.17, 0.0], [1, 1, 0.85]);
      scarf.rotation.x = Math.PI / 2; b.outfitParts.scarf = scarf;
      const tail = this.mesh(new THREE.BoxGeometry(0.13, 0.28, 0.05), deep, body, [0.16, 1.02, 0.32]); tail.rotation.z = 0.25; b.outfitParts.tail = tail;
      // 모자 (뒤로 쓴 하늘색 캡 + 챙)
      const hat = b.hat = new THREE.Group(); hat.position.set(0, 0.24, 0.0); hat.rotation.x = -0.12; head.add(hat);
      this.mesh(new THREE.SphereGeometry(0.47, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), blue, hat, [0, 0, 0], [1.08, 0.78, 1.04]);
      this.mesh(new THREE.TorusGeometry(0.49, 0.035, 8, 32), deep, hat, [0, 0.01, 0], [1.06, 1.02, 1]).rotation.x = Math.PI / 2;
      const brim = this.mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24, 1, false, 0, Math.PI), deep, hat, [0, 0.02, 0.4], [1, 1, 0.9]);
      brim.rotation.y = Math.PI / 2 + Math.PI / 2;
      this.mesh(S(0.06, 12, 8), deep, hat, [0, 0.37, 0], null);
    } else {
      const pink = b.mats.main = this.mat(C.pink, 0.85), deep = b.mats.accent = this.mat(C.pinkDeep, 0.75);
      // 원피스 (치마 + 상의)
      const skirt = this.mesh(new THREE.CylinderGeometry(0.42, 0.7, 0.62, 36, 1, true), pink, body, [0, 0.52, 0]);
      skirt.material.side = THREE.DoubleSide;
      const top = this.mesh(new THREE.CylinderGeometry(0.44, 0.47, 0.34, 32), pink, body, [0, 0.95, 0], [1.05, 1, 0.98]);
      b.outfitParts = { skirt, top };
      this.mesh(new THREE.TorusGeometry(0.69, 0.025, 8, 40), this.mat(0xffffff, 0.6), body, [0, 0.22, 0], null).rotation.x = Math.PI / 2; // 레이스 단
      this.mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 28), this.mat(0xffffff, 0.6), body, [0, 1.13, 0], [1, 1, 0.85]).rotation.x = Math.PI / 2; // 카라
      // 리본 (머리 위 오른쪽 귀 옆)
      const bow = b.bow = new THREE.Group(); bow.position.set(0.28, 0.48, 0.12); bow.rotation.z = -0.35; head.add(bow);
      [-1, 1].forEach(s => { const w = this.mesh(new THREE.ConeGeometry(0.11, 0.2, 18), deep, bow, [0.1 * s, 0, 0]); w.rotation.z = s * Math.PI / 2; w.scale.set(1, 1, 0.55); });
      this.mesh(S(0.055, 12, 10), deep, bow, [0, 0, 0.01], null);
    }
    // 이름표
    b.tag = this.makeTag('');
    b.tag.position.set(0, 2.32, 0); root.add(b.tag);
    root.traverse(o => { if (o.isMesh) o.userData.bear = who; });
    return b;
  };

  P.makeTag = function (text) {
    const THREE = this.THREE, cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(1.3, 0.325, 1); sp.userData.cv = cv; sp.userData.tex = tex;
    this.drawTag(sp, text, '#64b5f6');
    return sp;
  };
  P.drawTag = function (sp, text, color) {
    const cv = sp.userData.cv, g = cv.getContext('2d');
    g.clearRect(0, 0, 512, 128);
    if (!text) { sp.visible = false; sp.userData.tex.needsUpdate = true; return; }
    sp.visible = true;
    g.font = '700 62px Gaegu, Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    const w = Math.min(480, g.measureText(text).width + 70), x = (512 - w) / 2;
    g.fillStyle = 'rgba(255,255,255,0.96)'; g.strokeStyle = color; g.lineWidth = 6;
    const r = 46; g.beginPath(); g.moveTo(x + r, 14); g.arcTo(x + w, 14, x + w, 114, r); g.arcTo(x + w, 114, x, 114, r); g.arcTo(x, 114, x, 14, r); g.arcTo(x, 14, x + w, 14, r); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#334155'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66, 440);
    sp.userData.tex.needsUpdate = true;
  };
  P.setNames = function (him, her) {
    this.drawTag(this.him.tag, him || '', '#64b5f6');
    this.drawTag(this.her.tag, her || '', '#ff9fc2');
    this.kick();
  };

  // ---------- 의상 ----------
  const OUTFITS = {
    basic: { him: [C.sky, C.skyDeep], her: [C.pink, C.pinkDeep], hat: true, label: '기본' },
    couple: { him: [0xbfe6ff, 0xffffff], her: [0xbfe6ff, 0xffffff], hat: false, label: '하늘 커플룩' },
    pajama: { him: [C.lav, 0xb9a6f5], her: [C.yellow, 0xffd27a], hat: false, label: '잠옷' },
    winter: { him: [0x9fd0f5, 0xffffff], her: [0xffd0e1, 0xffffff], hat: true, label: '겨울 목도리' },
    trip: { him: [C.mint, 0x78cfae], her: [C.mint, 0x78cfae], hat: true, label: '여행룩' }
  };
  P.setOutfit = function (key) {
    const o = OUTFITS[key] || OUTFITS.basic;
    this.him.mats.main.color.setHex(o.him[0]); this.him.mats.accent.color.setHex(o.him[1]);
    this.her.mats.main.color.setHex(o.her[0]); this.her.mats.accent.color.setHex(o.her[1]);
    if (this.him.hat) this.him.hat.visible = o.hat;
    this.kick();
  };
  World.OUTFITS = OUTFITS;

  // ---------- 소품 ----------
  P.heartShape = function () {
    const THREE = this.THREE, s = new THREE.Shape();
    s.moveTo(0, -0.3); s.bezierCurveTo(-0.05, -0.2, -0.32, -0.08, -0.3, 0.1);
    s.bezierCurveTo(-0.28, 0.27, -0.06, 0.3, 0, 0.14); s.bezierCurveTo(0.06, 0.3, 0.28, 0.27, 0.3, 0.1);
    s.bezierCurveTo(0.32, -0.08, 0.05, -0.2, 0, -0.3);
    return s;
  };
  P.makeProp = function (kind) {
    const THREE = this.THREE, g = new THREE.Group();
    if (kind === 'heart') {
      const geo = new THREE.ExtrudeGeometry(this.heartShape(), { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16 });
      geo.center(); this.mesh(geo, this.mat(0xff8fb8, 0.5, { emissive: 0xff8fb8, emissiveIntensity: 0.15 }), g);
    } else if (kind === 'star') {
      const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.12 : 0.28, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); geo.center();
      this.mesh(geo, this.mat(0xffe08a, 0.5, { emissive: 0xffe08a, emissiveIntensity: 0.2 }), g);
    } else if (kind === 'cake') {
      this.mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 28), this.mat(0xffffff, 0.8), g, [0, 0.12, 0]);
      this.mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 28), this.mat(C.pink, 0.7), g, [0, 0.25, 0]);
      this.mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 24), this.mat(0xffffff, 0.8), g, [0, 0.36, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.mesh(new THREE.SphereGeometry(0.045, 10, 8), this.mat(0xff7aa8, 0.5), g, [Math.cos(a) * 0.17, 0.47, Math.sin(a) * 0.17]); }
      this.mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), this.mat(C.sky, 0.6), g, [0, 0.52, 0]);
      this.mesh(new THREE.SphereGeometry(0.03, 8, 6), this.mat(0xffc04d, 0.4, { emissive: 0xffa000, emissiveIntensity: 0.8 }), g, [0, 0.62, 0]);
    } else if (kind === 'flowers') {
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2;
        this.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 6), this.mat(0x7cc9a0, 0.8), g, [Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05]);
        this.mesh(new THREE.SphereGeometry(0.075, 12, 10), this.mat([C.pink, 0xffffff, C.sky, C.yellow, C.lav][i], 0.7), g, [Math.cos(a) * 0.1, 0.42, Math.sin(a) * 0.1]); }
      this.mesh(new THREE.ConeGeometry(0.13, 0.26, 16, 1, true), this.mat(0xffffff, 0.8, { side: THREE.DoubleSide }), g, [0, 0.13, 0]).rotation.x = Math.PI;
    } else if (kind === 'gift') {
      this.mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), this.mat(C.sky, 0.7), g, [0, 0.17, 0]);
      this.mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), this.mat(0xffffff, 0.7), g, [0, 0.36, 0]);
      this.mesh(new THREE.BoxGeometry(0.08, 0.36, 0.43), this.mat(C.pinkDeep, 0.7), g, [0, 0.18, 0]);
    } else if (kind === 'z') {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
      x.font = '700 50px sans-serif'; x.fillStyle = '#64b5f6'; x.textAlign = 'center'; x.fillText('z', 32, 48);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true })); sp.scale.set(0.3, 0.3, 1); g.add(sp);
    } else if (kind === 'coffee') {
      this.mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.16, 16), this.mat(0xffffff, 0.6), g, [0, 0.08, 0]);
      this.mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.01, 16), this.mat(0x9b6b4a, 0.6), g, [0, 0.155, 0]);
      this.mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), this.mat(0xffffff, 0.6), g, [0.09, 0.09, 0]);
    }
    return g;
  };
  P.makeCloud = function (x, y, z) {
    const THREE = this.THREE, g = new THREE.Group(), m = this.mat(0xffffff, 1);
    [[0, 0, 0, 0.6], [0.55, -0.1, 0, 0.45], [-0.55, -0.12, 0, 0.42], [0.25, 0.25, 0, 0.42]].forEach(p => this.mesh(new THREE.SphereGeometry(p[3], 18, 14), m, g, [p[0], p[1], p[2]], null, false));
    g.position.set(x, y, z); g.userData.speed = 0.08 + Math.random() * 0.08; return g;
  };
  P.makeHouse = function () {
    const THREE = this.THREE, g = new THREE.Group(); g.position.set(0.4, 0.06, -1.9);
    const wall = this.mat(C.wall, 0.85), roof = this.roofMat = this.mat(C.roof, 0.7);
    this.mesh(new THREE.BoxGeometry(2.8, 1.75, 2.1), wall, g, [0, 0.875, 0]).receiveShadow = true;
    // 박공 지붕: 삼각기둥
    const s = new THREE.Shape(); s.moveTo(-1.65, 0); s.lineTo(0, 1.1); s.lineTo(1.65, 0); s.lineTo(-1.65, 0);
    const rg = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 });
    rg.translate(0, 0, -1.2); this.mesh(rg, roof, g, [0, 1.75, 0]);
    this.mesh(new THREE.BoxGeometry(0.32, 0.6, 0.32), wall, g, [0.85, 2.45, -0.3]); // 굴뚝
    this.mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), roof, g, [0.85, 2.78, -0.3]);
    // 문
    this.mesh(new THREE.BoxGeometry(0.52, 0.86, 0.06), this.mat(C.skyDeep, 0.7), g, [0, 0.45, 1.06]);
    this.mesh(new THREE.SphereGeometry(0.035, 10, 8), this.mat(0xffe08a, 0.4), g, [0.17, 0.45, 1.1]);
    const hs = new THREE.ExtrudeGeometry(this.heartShape(), { depth: 0.02, bevelEnabled: false }); hs.center();
    this.mesh(hs, this.mat(0xffffff, 0.6), g, [0, 0.72, 1.1], [0.35, 0.35, 1]);
    // 창문 (밤에 빛남)
    this.winMat = this.mat(0xeaf6ff, 0.3, { emissive: 0xfff1c4, emissiveIntensity: 0 });
    [[-0.85, 1.05], [0.85, 1.05]].forEach(p => {
      this.mesh(new THREE.BoxGeometry(0.62, 0.55, 0.05), this.mat(0xffffff, 0.6), g, [p[0], p[1], 1.06]);
      this.mesh(new THREE.BoxGeometry(0.5, 0.44, 0.06), this.winMat, g, [p[0], p[1], 1.07]);
      this.mesh(new THREE.BoxGeometry(0.03, 0.44, 0.07), this.mat(0xffffff, 0.6), g, [p[0], p[1], 1.08]);
      this.mesh(new THREE.BoxGeometry(0.7, 0.12, 0.16), this.mat(C.pink, 0.8), g, [p[0], p[1] - 0.33, 1.1]); // 꽃상자
    });
    // 테라스 계단
    this.mesh(new THREE.BoxGeometry(1.0, 0.1, 0.5), this.mat(0xf0f8ff, 0.9), g, [0, 0.05, 1.3]);
    return g;
  };
  P.makeGarden = function () {
    const THREE = this.THREE, wood = this.mat(0xffffff, 0.8), stone = this.mat(0xe6eef5, 0.95);
    // 디딤돌 길 (현관 → 앞마당)
    [[0.4, -0.45], [0.55, 0.15], [0.35, 0.75], [0.6, 1.35], [0.45, 1.95], [0.7, 2.6], [0.5, 3.25]].forEach((p, i) =>
      this.mesh(new THREE.CylinderGeometry(0.24 - (i % 2) * 0.03, 0.26, 0.05, 18), stone, this.scene, [p[0], 0.07, p[1]], [1, 1, 0.8], false).receiveShadow = true);
    // 하얀 울타리 (집 뒤쪽 반원)
    const fence = new THREE.Group();
    for (let i = 0; i <= 22; i++) { const a = Math.PI * 1.08 + i / 22 * Math.PI * 0.84, r = 4.45;
      const post = this.mesh(new THREE.BoxGeometry(0.09, 0.5, 0.05), wood, fence, [Math.cos(a) * r, 0.3, Math.sin(a) * r]); post.rotation.y = -a + Math.PI / 2;
      this.mesh(new THREE.ConeGeometry(0.065, 0.1, 4), wood, fence, [Math.cos(a) * r, 0.6, Math.sin(a) * r]).rotation.y = -a + Math.PI / 4; }
    [0.22, 0.42].forEach(y => { const rail = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.022, 6, 48, Math.PI * 0.84), wood); rail.rotation.x = Math.PI / 2; rail.rotation.z = Math.PI * 1.08; rail.position.y = y; fence.add(rail); });
    this.scene.add(fence);
    // 우체통
    const mb = new THREE.Group(); mb.position.set(1.65, 0.06, 0.35); mb.rotation.y = -0.4;
    this.mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), this.mat(0xffffff, 0.7), mb, [0, 0.3, 0]);
    this.mesh(new THREE.BoxGeometry(0.22, 0.2, 0.32), this.mat(C.skyDeep, 0.6), mb, [0, 0.68, 0]);
    this.mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 16, 1, false, 0, Math.PI), this.mat(C.skyDeep, 0.6), mb, [0, 0.78, 0]).rotation.x = Math.PI / 2;
    const flag = this.mesh(new THREE.BoxGeometry(0.02, 0.14, 0.05), this.mat(0xff8fb8, 0.6), mb, [0.12, 0.8, -0.05]);
    const hs = new THREE.ExtrudeGeometry(this.heartShape(), { depth: 0.01, bevelEnabled: false }); hs.center();
    this.mesh(hs, this.mat(0xffffff, 0.6), mb, [0, 0.69, 0.165], [0.22, 0.22, 1]);
    this.scene.add(mb); this.mailFlag = flag;
    // 가로등
    const lamp = new THREE.Group(); lamp.position.set(-1.35, 0.06, -0.35);
    this.mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.5, 10), this.mat(0xffffff, 0.6), lamp, [0, 0.75, 0]);
    this.lampMat = this.mat(0xfff6d6, 0.3, { emissive: 0xffe9a8, emissiveIntensity: 0.15 });
    this.mesh(new THREE.SphereGeometry(0.15, 16, 12), this.lampMat, lamp, [0, 1.6, 0]);
    this.mesh(new THREE.ConeGeometry(0.2, 0.14, 16), this.mat(C.sky, 0.6), lamp, [0, 1.76, 0]);
    this.scene.add(lamp);
    // 벤치
    const bench = new THREE.Group(); bench.position.set(-3.1, 0.06, -1.5); bench.rotation.y = 0.9;
    const bw = this.mat(C.wood, 0.85);
    this.mesh(new THREE.BoxGeometry(0.9, 0.06, 0.32), bw, bench, [0, 0.32, 0]);
    this.mesh(new THREE.BoxGeometry(0.9, 0.28, 0.05), bw, bench, [0, 0.52, -0.15]);
    [-0.38, 0.38].forEach(x => this.mesh(new THREE.BoxGeometry(0.05, 0.3, 0.28), this.mat(0xffffff, 0.7), bench, [x, 0.15, 0]));
    this.scene.add(bench);
    // 덤불
    [[-1.0, -0.55, 0.32], [1.85, -0.6, 0.36], [-0.55, -0.7, 0.24]].forEach(p => { const g = this.mat(0xbfe8cf, 0.95);
      this.mesh(new THREE.SphereGeometry(p[2], 16, 12), g, this.scene, [p[0], p[2] * 0.75, p[1]]); this.mesh(new THREE.SphereGeometry(p[2] * 0.7, 14, 10), g, this.scene, [p[0] + p[2] * 0.8, p[2] * 0.55, p[1] + 0.05]); });
    // 하늘의 열기구
    this.makeBalloon(-3.2, 4.3, -4, 1);
    this.season = new THREE.Group(); this.scene.add(this.season);
    this.parts = new THREE.Group(); this.scene.add(this.parts);
  };
  P.makeBalloon = function (x, y, z, sc) {
    const THREE = this.THREE;
    const bal = this.balloon = new THREE.Group(); bal.position.set(x, y, z); bal.scale.setScalar(sc); this.balY = y;
    this.mesh(new THREE.SphereGeometry(0.55, 20, 16), this.mat(0xffc2d9, 0.7), bal, [0, 0.6, 0], [1, 1.15, 1]);
    this.mesh(new THREE.ConeGeometry(0.3, 0.35, 16), this.mat(0xffc2d9, 0.7), bal, [0, -0.05, 0]).rotation.x = Math.PI;
    this.mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), this.mat(C.wood, 0.8), bal, [0, -0.38, 0]);
    this.mesh(new THREE.TorusGeometry(0.56, 0.03, 6, 30), this.mat(0xffffff, 0.6), bal, [0, 0.6, 0]).rotation.x = Math.PI / 2;
    this.scene.add(bal);
  };
  // 시작 화면용 작은 구름 섬 꾸밈
  P.makeIsland = function () {
    const THREE = this.THREE;
    [[-1.15, -1.45, 0.26], [1.25, -1.5, 0.3], [2.3, 0.2, 0.22], [-2.35, 0.05, 0.24]].forEach(p => { const g = this.mat(0xbfe8cf, 0.95);
      this.mesh(new THREE.SphereGeometry(p[2], 16, 12), g, this.scene, [p[0], p[2] * 0.75, p[1]]); this.mesh(new THREE.SphereGeometry(p[2] * 0.7, 14, 10), g, this.scene, [p[0] + p[2] * 0.8, p[2] * 0.55, p[1] + 0.05]); });
    // 디딤돌
    [[0.15, 1.35], [-0.2, 1.95], [0.25, 2.5]].forEach(p => this.mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 18), this.mat(0xffffff, 0.9), this.scene, [p[0], 0.07, p[1]], [1, 1, 0.75], false));
    this.makeBalloon(2.1, 2.55, -2.2, 0.55);
    this.season = new THREE.Group(); this.scene.add(this.season);
    this.parts = new THREE.Group(); this.scene.add(this.parts);
  };
  P.makeCar = function () { // 검은색 SUV (2013 싼타페 DM 느낌의 단순화 모델)
    const THREE = this.THREE, g = new THREE.Group();
    const body = this.carMat = this.mat(0x1c1f26, 0.35, { metalness: 0.3 }), glass = this.mat(0x9fc7e6, 0.15, { metalness: 0.2 });
    this.mesh(new THREE.BoxGeometry(1.5, 0.42, 0.78), body, g, [0, 0.42, 0]);
    this.mesh(new THREE.BoxGeometry(1.05, 0.34, 0.72), body, g, [-0.12, 0.79, 0]);
    this.mesh(new THREE.BoxGeometry(1.0, 0.26, 0.74), glass, g, [-0.12, 0.8, 0]);
    this.mesh(new THREE.BoxGeometry(0.9, 0.03, 0.05), this.mat(0x9aa3ad, 0.4, { metalness: 0.5 }), g, [-0.12, 0.98, 0.3]);
    this.mesh(new THREE.BoxGeometry(0.9, 0.03, 0.05), this.mat(0x9aa3ad, 0.4, { metalness: 0.5 }), g, [-0.12, 0.98, -0.3]);
    [[0.48, 0.38], [0.48, -0.38], [-0.48, 0.38], [-0.48, -0.38]].forEach(p => {
      const wh = this.mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 20), this.mat(0x2b2f36, 0.8), g, [p[0], 0.2, p[1]]); wh.rotation.x = Math.PI / 2;
      this.mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.15, 12), this.mat(0xc9d3dc, 0.3, { metalness: 0.6 }), g, [p[0], 0.2, p[1]]).rotation.x = Math.PI / 2;
    });
    [-0.25, 0.25].forEach(z => this.mesh(new THREE.BoxGeometry(0.03, 0.07, 0.16), this.mat(0xfff6d6, 0.3, { emissive: 0xfff1c4, emissiveIntensity: 0.4 }), g, [0.76, 0.5, z]));
    return g;
  };


  // ---------- 계절 테마 ----------
  const SEASONS = {
    spring: { label: '봄', lawn: 0xd6f2dc, leaf: [0xffc8dc, 0xffd9e6, 0xffb7cf], part: 0xffc2d9, sky: 'spring' },
    summer: { label: '여름', lawn: 0xbfe9c9, leaf: [0x9fdcae, 0xb5e6c0, 0x8fd3a1], part: null, sky: 'summer' },
    autumn: { label: '가을', lawn: 0xeee3c4, leaf: [0xffb072, 0xffcf7a, 0xf59a7f], part: 0xffa86b, sky: 'autumn' },
    winter: { label: '겨울', lawn: 0xf6fbff, leaf: [0xffffff], part: 0xffffff, sky: 'winter' }
  };
  World.SEASONS = SEASONS;
  World.autoSeason = function (month) { return month >= 3 && month <= 5 ? 'spring' : month <= 8 && month >= 6 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter'; };
  P.setSeason = function (key) {
    if (!this.season) return;
    const THREE = this.THREE;
    if (key === 'auto') key = World.autoSeason(+new Intl.DateTimeFormat('en', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(new Date()));
    const S = SEASONS[key] || SEASONS.spring; this.seasonKey = key;
    const clear = g => { while (g.children.length) { const c = g.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } };
    clear(this.season); clear(this.parts);
    this.lawn.material.color.setHex(S.lawn);
    const G = this.season, trunk = this.mat(C.wood, 0.9);
    const tree = (x, z, s, i) => { const t = new THREE.Group(); t.position.set(x, 0.06, z); t.scale.setScalar(s);
      if (key === 'winter') { // 눈 덮인 전나무
        this.mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.4, 8), trunk, t, [0, 0.2, 0]);
        [[0.55, 0.6, 0.55], [0.43, 0.55, 0.95], [0.3, 0.45, 1.3]].forEach(l => { this.mesh(new THREE.ConeGeometry(l[0], l[1], 14), this.mat(0x9fd6c0, 0.9), t, [0, l[2], 0]);
          this.mesh(new THREE.ConeGeometry(l[0] * 0.75, l[1] * 0.45, 14), this.mat(0xffffff, 1), t, [0, l[2] + l[1] * 0.3, 0]); });
      } else {
        this.mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.6, 10), trunk, t, [0, 0.3, 0]);
        const lm = this.mat(S.leaf[i % S.leaf.length], 0.95);
        this.mesh(new THREE.SphereGeometry(0.5, 20, 16), lm, t, [0, 0.88, 0]);
        this.mesh(new THREE.SphereGeometry(0.34, 16, 12), lm, t, [0.28, 1.2, 0.08]);
        this.mesh(new THREE.SphereGeometry(0.3, 16, 12), lm, t, [-0.26, 1.1, -0.1]);
        if (key === 'summer') [[0.3, 0.9, 0.35], [-0.2, 1.15, 0.3], [0.1, 0.7, 0.45]].forEach(f => this.mesh(new THREE.SphereGeometry(0.06, 8, 6), this.mat(0xff8a8a, 0.6), t, f)); // 열매
      }
      G.add(t); };
    const H = !!this.opts.house;
    // 집 화면 좌표 L(집용, 섬용)
    const L = (a, b) => H ? a : b;
    (H ? [[-3.4, -0.6, 1], [-2.3, -3.0, 1.1], [3.3, -2.4, 1.05], [3.9, -0.6, 0.8], [-4.0, 1.4, 0.85], [2.2, -3.4, 0.8]]
       : [[-2.0, -1.2, 0.8], [2.05, -1.15, 0.85], [-0.6, -2.3, 0.62], [0.9, -2.4, 0.7], [-2.5, 0.9, 0.55]]).forEach((p, i) => tree(p[0], p[1], p[2], i));
    this.bfC = L([-1.8, 1.0], [0, 1.0]); this.spread = L([9, 8], [6, 5]);
    const flowerBed = (x, z, cols) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.12 + (i % 3) * 0.13;
      this.mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 5), this.mat(0x7cc9a0, 0.8), G, [x + Math.cos(a) * r, 0.16, z + Math.sin(a) * r], null, false);
      this.mesh(new THREE.SphereGeometry(0.065, 10, 8), this.mat(cols[i % cols.length], 0.7), G, [x + Math.cos(a) * r, 0.28, z + Math.sin(a) * r], [1, 0.8, 1], false); } };
    if (key === 'spring') {
      if (H) { flowerBed(-2.2, 2.6, [0xff8fb8, 0xffd27a, 0xffffff, 0xc7b5ff]); flowerBed(2.0, -0.2, [0xff8fb8, 0xffffff]); flowerBed(-1.9, 0.2, [0xffd27a, 0xff8fb8]); }
      else { flowerBed(-1.7, 0.9, [0xff8fb8, 0xffd27a, 0xffffff, 0xc7b5ff]); flowerBed(1.75, 0.85, [0xff8fb8, 0xffffff, 0xc7b5ff]); flowerBed(-1.0, 2.1, [0xffd27a, 0xff8fb8]); flowerBed(1.2, 2.0, [0xffffff, 0xff8fb8]); }
      this.butterflies = [0, 1].map(i => { const b = new THREE.Group(); const wm = this.mat(i ? 0xffd27a : 0xc7b5ff, 0.6, { side: THREE.DoubleSide });
        [-1, 1].forEach(s => { const w = this.mesh(new THREE.CircleGeometry(0.1, 12), wm, b, [0.08 * s, 0, 0], [1, 0.8, 1], false); w.userData.side = s; });
        b.userData.i = i; G.add(b); return b; });
    } else this.butterflies = null;
    if (key === 'summer') {
      // 해바라기, 파라솔, 수박, 작은 수영장
      (H ? [[-2.6, 2.4], [-2.2, 2.75], [-2.9, 2.0]] : [[-1.95, 0.45], [-1.8, 0.9], [-2.25, 0.85]]).forEach(p => { this.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), this.mat(0x7cc9a0, 0.8), G, [p[0], 0.4, p[1]]);
        const f = this.mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), this.mat(0xffd54f, 0.6), G, [p[0], 0.8, p[1]]); f.rotation.x = 1.2;
        this.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), this.mat(0x9b6b4a, 0.7), G, [p[0], 0.8, p[1] + 0.02]).rotation.x = 1.2; });
      if (H) { const pool = this.mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.16, 32), this.mat(0xffffff, 0.7), G, [-3.1, 0.12, -1.6], [1, 1, 0.75]);
      this.mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.02, 32), this.mat(0x8fd3ff, 0.15, { metalness: 0.1 }), G, [-3.1, 0.2, -1.6], [1, 1, 0.75]);
      const um = new THREE.Group(); um.position.set(2.0, 0.06, -0.15);
      this.mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8), this.mat(0xffffff, 0.6), um, [0, 0.65, 0]);
      for (let i = 0; i < 8; i++) { const seg = this.mesh(new THREE.ConeGeometry(0.75, 0.3, 8, 1, true, i / 8 * Math.PI * 2, Math.PI / 4), this.mat(i % 2 ? 0xffffff : C.skyDeep, 0.7, { side: THREE.DoubleSide }), um, [0, 1.35, 0]); }
      G.add(um); void pool; }
      const wm = new THREE.Group(); wm.position.set(L(-2.55, 1.6), 0.1, L(-0.1, 1.0)); wm.rotation.y = 0.5;
      this.mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16, 1, false, 0, Math.PI), this.mat(0x6fcf8f, 0.6), wm, [0, 0.03, 0]).rotation.x = Math.PI / 2;
      this.mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.065, 16, 1, false, 0, Math.PI), this.mat(0xff7a8a, 0.6), wm, [0, 0.03, 0.003]).rotation.x = Math.PI / 2;
      G.add(wm);
      if (!H) { const bm = new THREE.Group(); bm.position.set(1.9, 0.08, 1.4); // 비치볼
        ['0xff8fb8', '0xffffff', '0x8fd3ff', '0xffd54f'].forEach((c, i) => this.mesh(new THREE.SphereGeometry(0.16, 16, 12, i * Math.PI / 2, Math.PI / 2), this.mat(+c, 0.5), bm, [0, 0.16, 0]));
        G.add(bm); }
    }
    if (key === 'autumn') {
      // 호박, 낙엽 더미, 허수아비 대신 단풍 화분
      (H ? [[-2.3, 2.3, 0.2], [-2.7, 1.9, 0.15], [1.9, -0.2, 0.18]] : [[-2.0, 0.6, 0.2], [-2.25, 1.0, 0.14], [2.05, 0.7, 0.18]]).forEach(p => { const g = new THREE.Group(); g.position.set(p[0], 0.06 + p[2] * 0.7, p[1]);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.mesh(new THREE.SphereGeometry(p[2] * 0.55, 12, 10), this.mat(0xffa04d, 0.7), g, [Math.cos(a) * p[2] * 0.45, 0, Math.sin(a) * p[2] * 0.45], [0.7, 1, 0.7]); }
        this.mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.1, 6), this.mat(0x7a9a5a, 0.8), g, [0, p[2] * 0.75, 0]); G.add(g); });
      (H ? [[-1.9, 0.3], [2.6, -1.4], [-3.3, -1.9]] : [[-1.2, 2.0], [1.3, 1.9], [1.9, -0.3]]).forEach(p => { for (let i = 0; i < 10; i++) {
        const lf = this.mesh(new THREE.CircleGeometry(0.07, 6), this.mat(S.leaf[i % 3], 0.8, { side: THREE.DoubleSide }), G, [p[0] + Math.cos(i * 2.1) * 0.25, 0.08 + (i % 3) * 0.015, p[1] + Math.sin(i * 2.1) * 0.2], null, false);
        lf.rotation.x = -Math.PI / 2; } });
    }
    if (key === 'winter') {
      // 눈사람, 지붕 눈, 선물 상자
      const sm = new THREE.Group(); sm.position.set(L(-2.4, -2.05), 0.06, L(2.3, 0.6)); sm.rotation.y = L(0.6, 0.35); if (!H) sm.scale.setScalar(0.8);
      const snow = this.mat(0xffffff, 1);
      this.mesh(new THREE.SphereGeometry(0.34, 20, 16), snow, sm, [0, 0.32, 0]);
      this.mesh(new THREE.SphereGeometry(0.24, 20, 16), snow, sm, [0, 0.8, 0]);
      [-1, 1].forEach(s => this.mesh(new THREE.SphereGeometry(0.03, 8, 6), this.mat(C.eye, 0.3), sm, [0.08 * s, 0.86, 0.21]));
      this.mesh(new THREE.ConeGeometry(0.04, 0.18, 10), this.mat(0xffa04d, 0.6), sm, [0, 0.8, 0.3]).rotation.x = Math.PI / 2;
      this.mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), this.mat(C.skyDeep, 0.8), sm, [0, 0.6, 0]).rotation.x = Math.PI / 2;
      this.mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 16), this.mat(C.pinkDeep, 0.7), sm, [0, 1.08, 0]);
      G.add(sm);
      if (H) { const roofSnow = new THREE.Group(); roofSnow.position.copy(this.house.position);
      [-1, 1].forEach(s => { const sl = this.mesh(new THREE.BoxGeometry(1.95, 0.08, 2.5), snow, roofSnow, [0.82 * s, 2.33, 0]); sl.rotation.z = -s * Math.atan2(1.1, 1.65); });
      G.add(roofSnow); }
      (H ? [[1.9, -0.3], [2.2, -0.1]] : [[1.95, 0.6], [2.2, 0.9]]).forEach(p => { const g = this.makeProp('gift'); g.position.set(p[0], 0.06, p[1]); g.scale.setScalar(0.6); G.add(g); });
      (H ? [[-1.5, 1.0], [1.6, 2.6], [-3.4, 0.6], [3.0, -1.3]] : [[-1.1, 2.1], [1.2, 2.2], [2.2, -0.4]]).forEach(p => this.mesh(new THREE.SphereGeometry(0.28, 14, 10), snow, G, [p[0], 0.02, p[1]], [1.3, 0.35, 1], false)); // 눈 더미
    }
    // 떨어지는 입자: 봄 꽃잎 · 가을 낙엽 · 겨울 눈
    this.partKind = S.part != null ? key : null;
    if (this.partKind) {
      const n = this.low ? 14 : 36, geo = key === 'winter' ? new THREE.SphereGeometry(0.045, 6, 5) : new THREE.CircleGeometry(0.06, 6);
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, this.mat(key === 'autumn' ? S.leaf[i % 3] : S.part, 0.8, { side: THREE.DoubleSide }));
        m.position.set((Math.random() - 0.5) * this.spread[0], Math.random() * 5, (Math.random() - 0.5) * this.spread[1]);
        m.userData.v = 0.25 + Math.random() * 0.35; m.userData.ph = Math.random() * 6; this.parts.add(m);
      }
    }
    this.kick();
    return key;
  };
  P.tickSeason = function (dt) {
    if (this.motion === 'off') return;
    const t = this.clock;
    if (this.partKind) this.parts.children.forEach(m => {
      m.position.y -= m.userData.v * dt * (this.partKind === 'winter' ? 0.8 : 1);
      m.position.x += Math.sin(t * 1.3 + m.userData.ph) * dt * 0.25;
      m.rotation.x += dt * 1.5; m.rotation.z += dt;
      if (m.position.y < 0.05) { m.position.y = 4.5 + Math.random(); m.position.x = (Math.random() - 0.5) * this.spread[0]; m.position.z = (Math.random() - 0.5) * this.spread[1]; }
    });
    if (this.butterflies) this.butterflies.forEach(b => { const i = b.userData.i;
      b.position.set(this.bfC[0] + Math.sin(t * 0.6 + i * 3) * 1.4, 0.9 + Math.sin(t * 1.7 + i) * 0.25, this.bfC[1] + Math.cos(t * 0.5 + i * 2) * 1.2);
      b.rotation.y = t * 0.6 + i; b.children.forEach(w => w.rotation.y = w.userData.side * (0.3 + Math.abs(Math.sin(t * 12 + i)) * 0.9)); });
    if (this.balloon) { this.balloon.position.y = this.balY + Math.sin(t * 0.5) * 0.25; this.balloon.position.x += dt * 0.05; if (this.balloon.position.x > 5) this.balloon.position.x = -5; }
  };

  // ---------- 낮/밤, 날씨 ----------
  P.setNight = function (night) {
    this.night = night;
    this.sun.intensity = night ? 0.25 : 0.78;
    if (this.winMat) this.winMat.emissiveIntensity = night ? 0.9 : 0;
    if (this.lampMat) this.lampMat.emissiveIntensity = night ? 1.2 : 0.15;
    this.kick();
  };

  // ---------- 입력 (회전/확대/터치 반응) ----------
  P.bindInput = function () {
    const cv = this.canvas; let drag = null, pinch = null, moved = 0;
    const pts = new Map();
    cv.style.touchAction = this.opts.house ? 'none' : 'pan-y';
    cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; drag = { x: e.clientX, y: e.clientY }; if (this.opts.house) cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!this.opts.house) return;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) { this.orbit.dist = Math.min(14, Math.max(5, this.orbit.dist * pinch / d)); } pinch = d; moved = 99; this.kick(); return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy);
      this.orbit.yaw -= dx * 0.008; this.orbit.pitch = Math.min(0.9, Math.max(0.05, this.orbit.pitch + dy * 0.005));
      drag = { x: e.clientX, y: e.clientY }; this.kick();
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (moved < 8 && e.type === 'pointerup') this.tap(e); drag = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    if (this.opts.house) cv.addEventListener('wheel', e => { e.preventDefault(); this.orbit.dist = Math.min(14, Math.max(5, this.orbit.dist + e.deltaY * 0.005)); this.kick(); }, { passive: false });
  };
  P.tap = function (e) {
    const r = this.canvas.getBoundingClientRect();
    this.ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    this.ray.setFromCamera(this.ptr, this.camera);
    const hit = this.ray.intersectObjects([this.him.root, this.her.root].concat((this.pets || []).map(p => p.root)), true)[0];
    if (!hit) return;
    if (hit.object.userData.pet != null) return this.petTap(hit.object.userData.pet);
    const who = hit.object.userData.bear, part = hit.object.userData.part;
    const b = who === 'him' ? this.him : this.her;
    if (part === 'head') this.play('blush', who); else if (part === 'hand') this.play('wave', who); else this.play('jump', who);
    if (this.onTap) this.onTap(who, part);
  };


  // ---------- 반려동물 (곰들 앞) ----------
  P.PET_COLORS = [['흰색', 0xfbf8f2], ['크림', 0xf3e2c4], ['살구', 0xd9a066], ['치즈', 0xf2b56b], ['레드', 0xb5603a], ['밝은 갈색', 0x8a5a3c], ['초코', 0x5b3a29], ['회색', 0x9a9aa0], ['검정', 0x2b2627]];
  P.ACC_COLORS = [['분홍', 0xff9fc2], ['하늘', 0x64b5f6], ['빨강', 0xff6b6b], ['노랑', 0xffd166], ['민트', 0x78cfae], ['보라', 0xb9a6f5], ['흰색', 0xfffaf0]];
  P.ACCS = [['ribbon', '리본'], ['bandana', '반다나'], ['collar', '목걸이'], ['pearl', '진주 목걸이'], ['none', '없음']];
  P.PETS = [
    { key: 'ari', name: '아리', kind: 'cat', color: 0xfdfcf9, acc: 'collar', accColor: 0xff9fc2, x: -1.26, z: -0.02, ry: 0.42, tag: '#b9a6f5' },
    { key: 'jjokkomi', name: '쪼꼬미', kind: 'poodle', color: 0x5b3a29, x: -0.63, z: 0.12, ry: 0.22, sc: 1.08, acc: 'pearl', accColor: 0xfffaf0, tag: '#c8a27a' },
    { key: 'ddonggeul', name: '똥글', kind: 'poodle', color: 0xd9a066, x: 0, z: 0.2, ry: 0, sc: 0.98, round: true, acc: 'bandana', accColor: 0x64b5f6, tag: '#64b5f6' },
    { key: 'jjokko', name: '쪼꼬', kind: 'poodle', color: 0x8a5a3c, x: 0.63, z: 0.12, ry: -0.22, acc: 'ribbon', accColor: 0xff9fc2, tag: '#ff9fc2' },
    { key: 'kkakka', name: '까까', kind: 'chihuahua', color: 0x2b2627, x: 1.26, z: -0.02, ry: -0.42, sc: 0.95, acc: 'collar', accColor: 0xff6b6b, tag: '#ff6b6b' }
  ];
  P.makePets = function (o, over) {
    this._petLayout = o; over = over || {};
    this.pets = this.PETS.map(d0 => Object.assign({}, d0, over[d0.key] || {})).filter(d => !d.hidden).map((d, i) => {
      const pet = this['make_' + d.kind](d); pet.d = d; pet.i = i; this.petAcc(pet, d);
      pet.home = new this.THREE.Vector3(o.x + d.x * o.sc, 0.06, o.z + d.z * o.sc);
      pet.root.position.copy(pet.home); pet.root.rotation.y = d.ry; pet.root.scale.setScalar((d.sc || 1) * o.sc);
      pet.tag = this.makeTag(''); pet.tag.scale.set(0.82, 0.205, 1); pet.tag.position.set(0, pet.top + 0.2, 0); pet.root.add(pet.tag);
      this.drawTag(pet.tag, d.name, d.tag || '#a99bb0');
      pet.hop = 0; pet.wagPh = Math.random() * 6;
      pet.root.traverse(m => { if (m.isMesh || m.isSprite) m.userData.pet = i; });
      this.scene.add(pet.root); return pet;
    });
  };
  P.setPets = function (over) { // 털색·이름·소품 바꾸기 (다시 만들기)
    (this.pets || []).forEach(p => { this.scene.remove(p.root); p.root.traverse(m => { if (m.geometry) m.geometry.dispose(); }); });
    this.makePets(this._petLayout, over); this.kick();
  };
  P.petAcc = function (pet, d) { // 소품: 리본(머리) / 반다나·목걸이·진주(목)
    const THREE = this.THREE, A = pet.anchor, m = this.mat(d.accColor != null ? d.accColor : 0xff9fc2, d.acc === 'pearl' ? 0.25 : 0.6);
    if (d.acc === 'ribbon') { const bow = new THREE.Group(); bow.position.set(A.bow[0], A.bow[1], A.bow[2]); bow.rotation.z = -0.3; pet.head.add(bow);
      [-1, 1].forEach(s => { const w = this.mesh(new THREE.ConeGeometry(0.06, 0.1, 14), m, bow, [0.05 * s, 0, 0]); w.rotation.z = s * Math.PI / 2; w.scale.set(1, 1, 0.55); }); this.mesh(new THREE.SphereGeometry(0.03, 10, 8), m, bow, [0, 0, 0.01]); }
    const N = A.neck;
    if (d.acc === 'collar' || d.acc === 'bandana') this.mesh(new THREE.TorusGeometry(N.r, d.acc === 'collar' ? 0.018 : 0.03, 8, 20), m, pet.body, [0, N.y, N.z], [1, 1, 0.85]).rotation.x = Math.PI / 2 - N.tilt;
    if (d.acc === 'collar') this.mesh(new THREE.SphereGeometry(0.025, 8, 6), this.mat(0xffd166, 0.3, { metalness: 0.3 }), pet.body, [0, N.y - 0.04, N.z + N.r * 0.95]);
    if (d.acc === 'bandana') { const tri = this.mesh(new THREE.ConeGeometry(N.r * 0.7, N.r * 1.1, 3), m, pet.body, [0, N.y - N.r * 0.6, N.z + N.r * 0.85]); tri.rotation.set(0.35 + Math.PI, 0, 0); tri.scale.set(1, 1, 0.35); }
    if (d.acc === 'pearl') for (let i = 0; i < 11; i++) { const a = Math.PI * (0.1 + i * 0.08); this.mesh(new THREE.SphereGeometry(0.022, 8, 6), m, pet.body, [Math.cos(a) * N.r * 1.15, N.y - Math.sin(a) * 0.05, N.z + Math.sin(a) * N.r * 0.6]); }
  };
  P.petEyes = function (head, x, y, z, r) {
    const S = (q, w, h) => new this.THREE.SphereGeometry(q, w || 14, h || 10), hi = this.mat(0xffffff, 0.2, { emissive: 0xffffff, emissiveIntensity: 0.6 });
    return [-1, 1].map(s => { const e = this.mesh(S(r), this.mat(C.eye, 0.2), head, [x * s, y, z], [1, 1.1, 0.75], false);
      this.mesh(S(r * 0.34, 8, 6), hi, e, [r * 0.3, r * 0.35, r * 0.75], null, false); return e; });
  };
  P.make_poodle = function (d) { // 테디컷 푸들: 동글동글 털뭉치
    const THREE = this.THREE, S = (q, w, h) => new THREE.SphereGeometry(q, w || 18, h || 14);
    const fur = this.mat(d.color, 1), dark = this.mat(0x2a2024, 0.4);
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const R = d.round ? 1.12 : 1;
    this.mesh(S(0.22 * R), fur, body, [0, 0.36, -0.02], [1, 0.9, 1.25]);
    [[0, 0.5, 0.05, 0.12], [0.12, 0.42, -0.15, 0.1], [-0.12, 0.42, -0.15, 0.1], [0.13, 0.4, 0.12, 0.1], [-0.13, 0.4, 0.12, 0.1], [0, 0.4, 0.22, 0.14]].forEach(q => this.mesh(S(q[3] * R, 12, 10), fur, body, [q[0] * R, q[1], q[2]])); // 곱슬 뭉치
    const legs = [[0.11, 0.15], [-0.11, 0.15], [0.11, -0.17], [-0.11, -0.17]].map(q => { const g = new THREE.Group(); g.position.set(q[0], 0.24, q[1]); body.add(g);
      this.mesh(S(0.07, 12, 10), fur, g, [0, -0.08, 0], [1, 1.7, 1]); this.mesh(S(0.075, 12, 10), fur, g, [0, -0.17, 0.01]); return g; });
    const head = new THREE.Group(); head.position.set(0, 0.66, 0.24); body.add(head);
    this.mesh(S(0.17 * R), fur, head, [0, 0, 0], [1.05, 1, 1]);
    this.mesh(S(0.13 * R, 14, 12), fur, head, [0, 0.14, -0.02], [1.05, 0.85, 1]); // 머리 위 뭉치
    this.mesh(S(0.09, 14, 12), fur, head, [0, -0.05, 0.14], [1.05, 0.85, 1.05]); // 주둥이
    this.mesh(S(0.032, 10, 8), dark, head, [0, -0.02, 0.235]); // 코
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI), dark); mouth.position.set(0, -0.08, 0.215); mouth.rotation.z = Math.PI; head.add(mouth);
    const eyes = this.petEyes(head, 0.075, 0.035, 0.145, 0.032);
    const ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(0.155 * s * R, 0.03, -0.01); head.add(e);
      [[0, 0, 0.075], [0.015, -0.08, 0.07], [0.005, -0.15, 0.065]].forEach(q => this.mesh(S(q[2], 12, 10), fur, e, [q[0] * s, q[1], 0])); return e; });
    const tail = new THREE.Group(); tail.position.set(0, 0.48, -0.3); body.add(tail);
    this.mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.12, 8), fur, tail, [0, 0.05, -0.02]).rotation.x = -0.5;
    this.mesh(S(0.085, 12, 10), fur, tail, [0, 0.12, -0.05]);
    return { root, body, head, legs, tail, ears, eyes, top: 0.95, anchor: { bow: [0.04, 0.24, 0.02], neck: { y: 0.55, z: 0.2, r: 0.13, tilt: 0.5 } }, blinkAt: 1 + Math.random() * 3 };
  };
  P.make_cat = function (d) { // 앉아 있는 흰 고양이
    const THREE = this.THREE, S = (q, w, h) => new THREE.SphereGeometry(q, w || 18, h || 14);
    const fur = this.mat(d.color, 0.95), pink = this.mat(0xffb8cc, 0.8), dark = this.mat(0x3b3340, 0.5);
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    this.mesh(S(0.2), fur, body, [0, 0.26, -0.02], [1.05, 1.2, 1]);
    this.mesh(S(0.13, 14, 12), fur, body, [0, 0.36, 0.1], [1, 1.1, 0.8]); // 가슴
    const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.08 * s, 0.2, 0.13); body.add(g);
      this.mesh(S(0.05, 10, 8), fur, g, [0, -0.06, 0.02], [1, 2.1, 1]); this.mesh(S(0.055, 10, 8), fur, g, [0, -0.15, 0.05], [1, 0.75, 1.3]); return g; });
    [-1, 1].forEach(s => this.mesh(S(0.09, 12, 10), fur, body, [0.14 * s, 0.1, -0.05], [0.9, 0.7, 1.3])); // 뒷다리
    const head = new THREE.Group(); head.position.set(0, 0.6, 0.06); body.add(head);
    this.mesh(S(0.17), fur, head, [0, 0, 0], [1.15, 0.97, 1]);
    [-1, 1].forEach(s => this.mesh(S(0.06, 12, 10), fur, head, [0.05 * s, -0.06, 0.13], [1, 0.8, 0.9])); // 볼살
    this.mesh(S(0.02, 8, 6), pink, head, [0, -0.025, 0.17], [1.3, 0.9, 1]);
    const ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(0.11 * s, 0.13, -0.01); e.rotation.z = -0.32 * s; head.add(e);
      this.mesh(new THREE.ConeGeometry(0.065, 0.13, 4), fur, e, [0, 0.05, 0], [1, 1, 0.6]); this.mesh(new THREE.ConeGeometry(0.04, 0.08, 4), pink, e, [0, 0.04, 0.02], [1, 1, 0.4], false); return e; });
    const eyes = this.petEyes(head, 0.07, 0.03, 0.135, 0.03);
    [-1, 1].forEach(s => [0.02, -0.02].forEach(dy => { const w = this.mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 4), dark, head, [0.13 * s, -0.04 + dy, 0.12], null, false); w.rotation.z = Math.PI / 2 + dy * 4 * s; }));
    const tail = new THREE.Group(); tail.position.set(0.12, 0.06, -0.2); body.add(tail);
    const tt = this.mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 20, Math.PI * 1.1), fur, tail, [0.08, 0, 0.05]); tt.rotation.x = Math.PI / 2; tt.rotation.z = -0.4;
    return { root, body, head, legs, tail, ears, eyes, top: 0.85, cat: true, anchor: { bow: [0.04, 0.16, 0.04], neck: { y: 0.45, z: 0.07, r: 0.11, tilt: 0.3 } }, blinkAt: 1 + Math.random() * 3 };
  };
  P.make_chihuahua = function (d) { // 장모 치와와: 큰 귀 + 귀털 + 풍성한 꼬리
    const THREE = this.THREE, S = (q, w, h) => new THREE.SphereGeometry(q, w || 18, h || 14);
    const fur = this.mat(d.color, 1), soft = this.mat(0x3d3637, 1), dark = this.mat(0x0f0c0d, 0.35);
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    this.mesh(S(0.15), fur, body, [0, 0.3, -0.02], [1, 0.9, 1.3]);
    this.mesh(S(0.11, 14, 12), soft, body, [0, 0.3, 0.12], [1.1, 1.1, 0.8]); // 가슴 털
    const legs = [[0.07, 0.1], [-0.07, 0.1], [0.07, -0.13], [-0.07, -0.13]].map(q => { const g = new THREE.Group(); g.position.set(q[0], 0.22, q[1]); body.add(g);
      this.mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.2, 8), fur, g, [0, -0.09, 0]); this.mesh(S(0.034, 8, 6), fur, g, [0, -0.19, 0.01]); return g; });
    const head = new THREE.Group(); head.position.set(0, 0.56, 0.16); body.add(head);
    this.mesh(S(0.15), fur, head, [0, 0, 0], [1.08, 1, 1]); // 사과머리
    this.mesh(S(0.065, 12, 10), soft, head, [0, -0.06, 0.12], [1, 0.8, 1]); // 주둥이
    this.mesh(S(0.022, 8, 6), dark, head, [0, -0.04, 0.185]);
    const eyes = this.petEyes(head, 0.068, 0.02, 0.12, 0.036);
    const ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(0.1 * s, 0.1, -0.02); e.rotation.z = -0.55 * s; head.add(e);
      this.mesh(new THREE.ConeGeometry(0.08, 0.2, 12), fur, e, [0, 0.09, 0], [1, 1, 0.45]); this.mesh(new THREE.ConeGeometry(0.05, 0.13, 10), this.mat(0x8a6b70, 0.9), e, [0, 0.07, 0.02], [1, 1, 0.3], false);
      [0.02, 0.08, 0.14].forEach((y, i) => this.mesh(S(0.04, 8, 6), soft, e, [0.075 * s, y, -0.01], [0.8, 1.2, 0.8])); return e; }); // 귀털
    const tail = new THREE.Group(); tail.position.set(0, 0.36, -0.2); body.add(tail);
    const plume = this.mesh(S(0.08, 12, 10), soft, tail, [0, 0.12, -0.05], [0.8, 1.7, 0.9]); plume.rotation.x = -0.5;
    return { root, body, head, legs, tail, ears, eyes, top: 0.88, anchor: { bow: [0.02, 0.15, 0.03], neck: { y: 0.43, z: 0.12, r: 0.085, tilt: 0.4 } }, blinkAt: 1 + Math.random() * 3 };
  };
  P.petTick = function (dt) {
    if (!this.pets) return;
    const t = this.clock, k = this.motion === 'full' ? 1 : this.motion === 'reduced' ? 0.4 : 0;
    const dancing = this.anims.some(a => /^dance|celebrate/.test(a.name));
    this.pets.forEach((p, j) => {
      p.root.position.copy(p.home); p.root.rotation.y = p.d.ry; p.body.rotation.set(0, 0, 0);
      p.body.scale.y = 1 + Math.sin(t * 2.6 + j) * 0.02 * k;
      p.head.rotation.set(Math.sin(t * 0.8 + j * 1.7) * 0.06 * k, Math.sin(t * 0.45 + j) * 0.25 * k, Math.sin(t * 0.6 + j * 2.3) * 0.12 * k);
      const wag = p.cat ? Math.sin(t * 1.4 + p.wagPh) * 0.25 : Math.sin(t * (dancing || p.hop > 0 ? 22 : 9) + p.wagPh) * 0.55;
      p.tail.rotation.y = wag * k;
      p.ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 1.7 + i + j) * 0.06 * k; });
      const walk = this.anims.find(a => a.name === 'walk');
      if (walk && k) { const q = Math.min(1, walk.t / walk.dur), sp = this._petLayout ? this._petLayout.sc : 1;
        p.root.position.x += Math.sin(q * Math.PI * 2) * 0.35 * sp; p.root.position.z += Math.sin(Math.PI * q) * 0.25 * sp; p.root.position.y += Math.abs(Math.sin(walk.t * 9 + j)) * 0.05;
        p.legs.forEach((l, i) => l.rotation.x = Math.sin(walk.t * 12 + i * Math.PI + j) * 0.6); p.tail.rotation.y = Math.sin(t * 20 + j) * 0.6; }
      else p.legs.forEach(l => l.rotation.x = 0);
      if (dancing && k) { p.root.position.y += Math.abs(Math.sin(t * 6 + j * 0.9)) * 0.12 * k; p.body.rotation.z = Math.sin(t * 3 + j) * 0.12 * k; }
      if (p.hop > 0) { p.hop = Math.max(0, p.hop - dt); const q = 1 - p.hop / 1.1;
        p.root.position.y += Math.abs(Math.sin(q * Math.PI * 2)) * 0.32 * Math.max(k, 0.3); p.root.rotation.y = p.d.ry + Math.sin(q * Math.PI) * Math.PI * 2 * (k ? 1 : 0);
        p.ears.forEach((e, i) => e.rotation.x = -Math.sin(q * Math.PI * 4) * 0.4); }
      if (k) { p.blinkAt -= dt; if (p.blinkAt < 0) { p.blinkAt = 2 + Math.random() * 4; p.blinkT = 0.15; } }
      const bl = p.blinkT > 0 ? (p.blinkT -= dt, 0.15) : 1.1; p.eyes.forEach(e => e.scale.y = bl);
    });
  };
  P.petTap = function (i) {
    const p = this.pets[i]; if (!p) return;
    p.hop = 1.1; const w = p.root.position; this.spawn('heart', w.x, w.y + p.top * p.root.scale.y + 0.35, w.z);
    if (this.onPetTap) this.onPetTap(p.d); this.kick();
  };

  // ---------- 애니메이션 ----------
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const bell = p => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
  /** 애니메이션 재생. who: 'him' | 'her' | 'both' */
  // 춤 버튼: 세 가지 중 랜덤 (바로 전과 다른 춤)
  P.DANCES = { dance: '신나는 곰춤', danceBad: 'BAD 가슴춤', danceSanta: '산타 카리나 댄스' };
  P.play = function (name, who) {
    if (name === 'dance') { const ks = Object.keys(this.DANCES).filter(k => k !== this.lastDance); name = ks[Math.floor(Math.random() * ks.length)]; this.lastDance = name; this.onDance && this.onDance(this.DANCES[name]); }
    if (this.motion === 'off') { if (name === 'heart' || name === 'kiss') this.spawn('heart', 0, 2.2, 0, true); this.kick(); return; }
    const dur = { wave: 2.2, tilt: 1.6, look: 2.4, hug: 3.2, kiss: 2.8, heart: 2.4, jump: 1.2, dance: 6, danceBad: 10, danceSanta: 10, sleep: 5, walk: 4, blush: 1.6, stretch: 2.4, celebrate: 4, coffee: 3, greet: 2.4, roulette: 2.4, gift: 3 }[name] || 2;
    const k = this.motion === 'reduced' ? 0.4 : 1;
    this.anims = this.anims.filter(a => !(a.who === (who || 'both') || (who || 'both') === 'both' || a.who === 'both'));
    this.anims.push({ name, who: who || 'both', t: 0, dur, k, spawned: {} });
    this.kick();
  };
  P.spawn = function (kind, x, y, z, still) {
    const p = this.makeProp(kind); p.position.set(x, y, z);
    p.userData.life = 0; p.userData.still = !!still; p.userData.vy = kind === 'z' ? 0.35 : 0.6; p.userData.kind = kind;
    this.fx.add(p); return p;
  };
  P.applyAnim = function (a, dt) {
    a.t += dt; const p = Math.min(1, a.t / a.dur), k = a.k, H = this.him, S = this.her;
    const bears = a.who === 'him' ? [H] : a.who === 'her' ? [S] : [H, S];
    const toward = b => (b === H ? 1 : -1);
    switch (a.name) {
      case 'wave': case 'greet': bears.forEach(b => { const arm = b.arms[b === H ? 0 : 1], s = b === H ? -1 : 1;
        arm.rotation.z = (0.32 + bell(p) * 2.3) * s + Math.sin(a.t * 12) * 0.35 * bell(p) * k; b.head.rotation.z = 0.12 * bell(p) * -s; }); break;
      case 'tilt': case 'blush': bears.forEach(b => { b.head.rotation.z = Math.sin(p * Math.PI) * 0.32 * toward(b);
        if (a.name === 'blush') { b.mats.cheek.opacity = 0.6 + 0.4 * bell(p); b.cheeks.forEach(c => c.scale.set(1 + bell(p) * 0.5, 0.6 + bell(p) * 0.3, 0.35)); } }); break;
      case 'look': bears.forEach(b => { b.look = bell(p) * 0.6 * toward(b); }); break;
      case 'jump': bears.forEach(b => { b.root.position.y = b.home.y + Math.abs(Math.sin(p * Math.PI * 2)) * 0.45 * k;
        b.arms.forEach((arm, i) => arm.rotation.z = (i ? 1 : -1) * (0.32 + bell(p) * 1.4)); }); break;
      case 'dance': bears.forEach((b, j) => { b.root.position.y = b.home.y + Math.abs(Math.sin(a.t * 6)) * 0.18 * k * bell(p * 1.1);
        b.body.rotation.z = Math.sin(a.t * 6 + j) * 0.14 * k; b.root.rotation.y = (b === H ? 0.18 : -0.18) + Math.sin(a.t * 3) * 0.6 * k * bell(p);
        b.arms.forEach((arm, i) => arm.rotation.z = (i ? 1 : -1) * (1.2 + Math.sin(a.t * 6 + i * 3) * 0.6)); }); break;
      case 'danceBad': { // ① 손목 치기 → ② 손바닥을 가슴 앞에 가로로 대고 가슴 튕기기 + 고개 꺾고 턱 들기 → ③ 엔딩
        const bpm = 2.0, beat = a.t * Math.PI * 2 * bpm, onb = Math.pow(Math.max(0, Math.sin(beat)), 8);
        const sec = p < 0.25 ? 1 : p < 0.88 ? 2 : 3, mix = x => Math.min(1, x / 0.035);
        bears.forEach((b, j) => {
          const s = b === H ? -1 : 1, hand = b === H ? 1 : 0; // 가슴 앞에 댈 손 (바깥쪽 팔)
          if (sec === 1) {
            const q = mix(p);
            b.arms.forEach((arm, i) => { arm.rotation.x = -1.35 * q; arm.rotation.z = (i ? 1 : -1) * (0.32 - 0.62 * q) + (i ? -1 : 1) * onb * 0.12; arm.rotation.y = (i ? -1 : 1) * 0.25 * q; });
            b.head.rotation.x = 0.1 + onb * 0.12; b.root.position.y = b.home.y - onb * 0.04 * k;
          } else if (sec === 2) {
            const q = mix(p - 0.25), pow = 0.55 + 0.45 * Math.min(1, (p - 0.25) / 0.35);
            b.arms.forEach((arm, i) => {
              if (i === hand) { // 팔꿈치를 옆으로 빼고 아래팔을 가슴 앞에 가로로, 손바닥은 아래로
                arm.rotation.z = (i ? -1 : 1) * (1.5 * q) + (i ? 1 : -1) * 0.32 * (1 - q); arm.rotation.y = (i ? 1 : -1) * (0.25 * q + onb * 0.08); arm.rotation.x = -0.15 * q; arm.position.z = 0.02 + 0.42 * q; arm.position.x = (i ? 1 : -1) * (0.46 - 0.05 * q); arm.position.y = 1.0 - 0.06 * q;
              } else { arm.rotation.z = (i ? 1 : -1) * (0.32 + 0.12 * q); arm.rotation.x = 0.1 * q; }
            });
            b.body.rotation.x = -onb * 0.32 * pow * k; b.body.scale.z = 1 + onb * 0.13 * pow * k; b.body.scale.y = 1 - onb * 0.03;
            b.head.rotation.z = s * -0.38 * q; b.head.rotation.x = -0.2 * q - onb * 0.12 * pow * k; // 고개 꺾고 턱 들기
            b.root.rotation.y = (b === H ? 0.18 : -0.18) + s * -0.15 * q;
            b.root.position.y = b.home.y - onb * 0.05 * k;
            b.eyes.forEach(e => e.scale.y = 1.15 * (1 - 0.5 * q)); // 나른한 눈빛
          } else {
            const q = ease(Math.min(1, (p - 0.88) / 0.05)), out = p > 0.97 ? 1 - (p - 0.97) / 0.03 : 1, lead = b === H ? 0 : 1;
            b.arms.forEach((arm, i) => arm.rotation.z = (i ? 1 : -1) * (0.32 + (i === lead ? 2.5 : 0.15) * q * out));
            b.head.rotation.z = s * -0.2 * q * out; b.eyes[lead ? 0 : 1].scale.y = Math.max(0.12, 1.15 * (1 - q * out));
          }
        });
        if (p > 0.89 && !a.spawned.s) { a.spawned.s = 1; this.spawn('star', -0.7, 2.4, 0.2); this.spawn('star', 0.7, 2.5, 0.2); }
        break; }
      case 'danceSanta': { // 토끼 머리띠 + 빨간 원피스: ① 양팔 위로 번갈아 흔들며 몸 비틀기 ② 허리에 손 ③ 한 팔 위로 쭉 + 윙크 + 하트
        const f = bell(Math.min(1, p * 1.04)), beat = a.t * Math.PI * 2 * 1.1, sw = Math.sin(beat);
        S.santa = this.santaHat(S); S.santa.visible = true; if (S.bow) S.bow.visible = false; this.santaDress(S, p < 0.995);
        const sec = p < 0.5 ? 1 : p < 0.72 ? 2 : 3;
        bears.forEach(b => {
          const lead = b === S, amp = lead ? 1 : 0.6;
          b.root.rotation.y = (b === H ? 0.18 : -0.18) + sw * 0.32 * k * f * amp; // 몸 비틀기 (치마 휙휙)
          b.body.rotation.z = Math.sin(beat + 0.8) * 0.15 * k * f * amp;
          b.root.position.y = b.home.y + Math.abs(Math.sin(beat)) * 0.05 * k * f;
          b.head.rotation.z = -sw * 0.18 * k * f * amp;
          b.legs.forEach((l, i) => l.rotation.x = Math.max(0, Math.sin(beat + i * Math.PI)) * 0.25 * k * f);
          if (sec === 1) // 양팔을 머리 위 대각선으로 들고 번갈아 흔들기
            b.arms.forEach((arm, i) => { const up = Math.sin(beat + i * Math.PI); arm.rotation.z = (i ? 1 : -1) * (0.32 + (2.0 + up * 0.45) * Math.min(1, p / 0.05)); arm.rotation.x = -0.25 + up * 0.15; });
          else if (sec === 2)
            b.arms.forEach((arm, i) => { arm.rotation.z = (i ? 1 : -1) * 0.75; arm.rotation.x = 0.45; arm.rotation.y = (i ? 1 : -1) * 0.5; });
          else { // 한 팔은 위 대각선으로 쭉, 다른 팔은 아래로 살짝 뻗기
            const q = ease(Math.min(1, (p - 0.72) / 0.06)), out = p > 0.96 ? 1 - (p - 0.96) / 0.04 : 1;
            b.arms.forEach((arm, i) => arm.rotation.z = (i ? 1 : -1) * (0.32 + (i === 1 ? 2.2 : 0.6) * q * out));
            b.head.rotation.z = -0.25 * q * out; b.head.rotation.x = 0.08 * q;
            if (lead) { b.eyes[1].scale.y = Math.max(0.12, 1.15 * (1 - q * out)); if (!a.spawned.kiss && p > 0.8) { a.spawned.kiss = 1; this.spawn('heart', b.root.position.x, 2.3, 0.4); } }
          }
        });
        if (bears.includes(H)) H.mats.cheek.opacity = 0.55 + 0.4 * f;
        if (p > 0.3 && !a.spawned.st) { a.spawned.st = 1; this.spawn('star', 0.9, 2.5, 0.2); }
        break; }
      case 'stretch': bears.forEach(b => { b.arms.forEach((arm, i) => arm.rotation.z = (i ? 1 : -1) * (0.32 + bell(p) * 2.6)); b.body.scale.y = 1 + bell(p) * 0.06; b.eyes.forEach(e => e.scale.y = 1.15 - bell(p) * 0.9); }); break;
      case 'hug': case 'kiss': {
        const q = ease(Math.min(1, p * 2.4)) * (p > 0.8 ? 1 - ease((p - 0.8) / 0.2) : 1);
        // 머리끼리 겹치지 않게: 곰 크기에 맞춘 목표 간격까지만 다가감
        const sc = H.root.scale.x, gap0 = S.home.x - H.home.x, want = (a.name === 'hug' ? 1.0 : 1.22) * sc;
        const d = Math.max(0, (gap0 - want) / 2), turn = a.name === 'hug' ? 0.62 : 1.05;
        H.root.position.x = H.home.x + q * d; S.root.position.x = S.home.x - q * d;
        H.root.rotation.y = 0.18 + q * turn; S.root.rotation.y = -0.18 - q * turn;
        if (a.name === 'hug') { H.head.rotation.z = -q * 0.22; S.head.rotation.z = q * 0.22; }
        if (a.name === 'hug') [H, S].forEach(b => b.arms.forEach((arm, i) => { arm.rotation.x = -q * 1.3; arm.rotation.z = (i ? 1 : -1) * (0.32 - q * 0.5); }));
        else { S.head.rotation.z = q * 0.25; H.head.rotation.z = -q * 0.12; S.body.rotation.x = q * 0.12; H.mats.cheek.opacity = 0.55 + q * 0.45;
          if (p > 0.45 && !a.spawned.h) { a.spawned.h = 1; this.spawn('heart', 0, 2.3, 0.2); } }
        [H, S].forEach(b => b.eyes.forEach(e => e.scale.y = 1.15 - q * 0.85));
        if (a.name === 'hug' && p > 0.4 && !a.spawned.h) { a.spawned.h = 1; this.spawn('heart', 0, 2.4, 0.3); }
        break; }
      case 'heart': bears.forEach(b => { b.arms.forEach((arm, i) => { arm.rotation.z = (i ? 1 : -1) * (0.32 + bell(p) * 2.2); arm.rotation.x = -bell(p) * 0.5; });
        if (p > 0.35 && !a.spawned[b.who]) { a.spawned[b.who] = 1; this.spawn('heart', b.root.position.x, 2.5, 0.2); } }); break;
      case 'sleep': bears.forEach(b => { const q = bell(p * 1.05);
        b.eyes.forEach(e => e.scale.y = 1.15 - Math.min(1, q * 2) * 1.05); b.head.rotation.z = q * 0.3 * toward(b); b.head.rotation.x = q * 0.25; b.body.scale.y = 1 + Math.sin(a.t * 1.5) * 0.025;
        if (Math.floor(a.t * 1.2) !== a.spawned[b.who] && p < 0.85) { a.spawned[b.who] = Math.floor(a.t * 1.2); this.spawn('z', b.root.position.x + 0.3 * toward(b) * -1, 2.2, 0.2); } }); break;
      case 'walk': [H, S].forEach((b, j) => { b.root.position.y = b.home.y + Math.abs(Math.sin(a.t * 7)) * 0.07;
        b.legs.forEach((l, i) => l.rotation.x = Math.sin(a.t * 7 + i * Math.PI) * 0.5 * k * bell(p));
        b.arms[j === 0 ? 1 : 0].rotation.z = (j === 0 ? 1 : -1) * 0.95 * bell(Math.min(1, p * 3));  // 손잡기
        b.root.position.x = b.home.x + Math.sin(p * Math.PI * 2) * 0.35 * k; b.root.position.z = b.home.z + bell(p) * 0.25; }); break;
      case 'celebrate': case 'gift': {
        if (!a.spawned.prop) { a.spawned.prop = this.spawn(a.name === 'gift' ? 'gift' : 'cake', 0, 0.06, 0.75, true); a.spawned.f = this.spawn('flowers', -0.62, 0.75, 0.45, true); a.spawned.f.rotation.z = -0.4; }
        const prop = a.spawned.prop; prop.scale.setScalar(Math.min(1, p * 4) * (p > 0.9 ? (1 - p) * 10 : 1)); a.spawned.f.scale.copy(prop.scale);
        [H, S].forEach(b => { b.root.position.y = b.home.y + Math.abs(Math.sin(a.t * 5)) * 0.1 * bell(p); b.arms.forEach((arm, i) => arm.rotation.z = (i ? 1 : -1) * (0.32 + bell(p) * 1.6)); });
        if (p > 0.3 && !a.spawned.st) { a.spawned.st = 1; this.spawn('heart', -0.6, 2.4, 0.2); this.spawn('star', 0.7, 2.5, 0.2); }
        if (p >= 1) { this.fx.remove(prop); this.fx.remove(a.spawned.f); }
        break; }
      case 'coffee': bears.forEach(b => { if (!a.spawned[b.who]) { const c = a.spawned[b.who] = this.makeProp('coffee'); b.arms[b === H ? 1 : 0].add(c); c.position.set(0, -0.48, 0.12); }
        b.arms[b === H ? 1 : 0].rotation.x = -bell(p) * 1.2 - Math.max(0, Math.sin(a.t * 3)) * 0.4 * bell(p);
        if (p >= 1) b.arms[b === H ? 1 : 0].remove(a.spawned[b.who]); }); break;
      case 'roulette': [H, S].forEach(b => { b.root.rotation.y = (b === H ? 0.18 : -0.18) + ease(p) * Math.PI * 2; b.root.position.y = b.home.y + bell(p) * 0.2; }); break;
    }
    return p >= 1;
  };
  P.santaHat = function (b) { // 빨간 토끼 귀 머리띠 + 호랑가시 장식
    if (b.santa) return b.santa;
    const g = b.santa = new THREE.Group(), red = this.mat(0xd93a46, 0.55), wh = this.mat(0xffffff, 0.9), green = this.mat(0x3f9a5a, 0.6), berry = this.mat(0xe0263a, 0.4);
    g.position.set(0, 0.2, -0.02); b.head.add(g);
    this.mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 32, Math.PI), red, g, [0, 0.02, 0]).rotation.z = 0;
    [-1, 1].forEach(s => { const e = new THREE.Group(); e.position.set(0.2 * s, 0.36, 0); e.rotation.z = -0.38 * s; g.add(e);
      this.mesh(new THREE.SphereGeometry(0.12, 16, 12), red, e, [0, 0.18, 0], [0.8, 1.75, 0.45]);
      this.mesh(new THREE.SphereGeometry(0.075, 14, 10), wh, e, [0, 0.18, 0.05], [0.75, 1.6, 0.3]);
      if (s < 0) e.rotation.x = -0.35; });
    [-0.07, 0.07].forEach(x => this.mesh(new THREE.SphereGeometry(0.06, 10, 8), green, g, [x, 0.5, 0.06], [1.4, 0.6, 0.5]));
    [[-0.02, 0.53], [0.03, 0.55], [0.0, 0.5]].forEach(([x, y]) => this.mesh(new THREE.SphereGeometry(0.03, 8, 6), berry, g, [x, y, 0.1]));
    g.visible = false; return g;
  };
  P.santaDress = function (b, on) { // 빨간 벨벳 + 흰 털 원피스 (춤추는 동안만)
    if (on) { if (!b._dress) b._dress = [b.mats.main.color.getHex(), b.mats.accent.color.getHex()]; b.mats.main.color.setHex(0xc8303c); b.mats.accent.color.setHex(0xffffff); }
    else if (b._dress) { b.mats.main.color.setHex(b._dress[0]); b.mats.accent.color.setHex(b._dress[1]); b._dress = null; }
  };
  P.resetPose = function () {
    [this.him, this.her].forEach((b, j) => {
      b.root.position.copy(b.home); b.root.rotation.y = j ? -0.18 : 0.18;
      b.body.rotation.set(0, 0, 0); b.body.scale.set(1, 1, 1);
      b.head.rotation.set(0, b.look, 0);
      b.arms.forEach((arm, i) => { arm.rotation.set(0, 0, (i ? 1 : -1) * 0.32); arm.position.set(0.46 * (i ? 1 : -1), 1.0, 0.02); });
      b.legs.forEach(l => l.rotation.set(0, 0, 0));
      if (b.santa) b.santa.visible = false; if (b.bow) b.bow.visible = true; if (b._dress && !this.anims.some(a => a.name === 'danceSanta')) this.santaDress(b, false);
      b.mats.cheek.opacity = b.who === 'her' ? 0.95 : 0.55; b.cheeks.forEach(c => c.scale.set(1, 0.6, 0.35));
    });
  };
  P.idle = function (dt) {
    const t = this.clock, k = this.motion === 'full' ? 1 : this.motion === 'reduced' ? 0.4 : 0;
    [this.him, this.her].forEach((b, j) => {
      b.body.scale.y = 1 + Math.sin(t * 2.1 + j) * 0.014 * k;   // 호흡
      b.head.rotation.x = Math.sin(t * 0.9 + j * 2) * 0.04 * k;
      b.head.rotation.y = b.look + Math.sin(t * 0.5 + j) * 0.08 * k;
      b.ears.forEach((e, i) => e.rotation.z = Math.sin(t * 1.3 + i + j) * 0.05 * k);
      if (k) { b.blinkAt -= dt; if (b.blinkAt < 0) { b.blinkAt = 2 + Math.random() * 3.5; b.blinkT = 0.16; } } // 눈 깜빡임
      if (b.blinkT > 0) { b.blinkT -= dt; const q = Math.max(0, b.blinkT) / 0.16; b.eyes.forEach(e => e.scale.y = 0.15 + Math.abs(q - 0.5) * 2 * 1.0); }
      else b.eyes.forEach(e => e.scale.y = 1.15);
    });
  };
  P.frame = function () {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.clock += dt;
    this.resetPose(); this.idle(dt); this.petTick(dt);
    this.anims = this.anims.filter(a => !this.applyAnim(a, dt * (a.k < 1 ? 0.9 : 1)));
    // 이펙트
    for (let i = this.fx.children.length - 1; i >= 0; i--) {
      const f = this.fx.children[i]; if (f.userData.still || f.userData.life == null) { f.rotation.y += dt * 0.8; continue; }
      f.userData.life += dt; f.position.y += f.userData.vy * dt; f.rotation.y += dt * 2;
      const s = f.userData.life < 0.3 ? f.userData.life / 0.3 : Math.max(0, 1 - (f.userData.life - 1.3) / 0.6); f.scale.setScalar(s * (f.userData.kind === 'z' ? 1 : 0.9));
      if (f.userData.life > 1.9) this.fx.remove(f);
    }
    if (this.season) this.tickSeason(dt);
    if (this.motion !== 'off') this.clouds.children.forEach(c => { c.position.x += c.userData.speed * dt; if (c.position.x > 6) c.position.x = -6; });
    const o = this.orbit, cam = this.camera;
    cam.position.set(o.target.x + Math.sin(o.yaw) * Math.cos(o.pitch) * o.dist, o.target.y + Math.sin(o.pitch) * o.dist, o.target.z + Math.cos(o.yaw) * Math.cos(o.pitch) * o.dist);
    cam.lookAt(o.target);
    this.renderer.render(this.scene, cam);
  };
  P.kick = function () {
    if (this.running) return;
    const active = () => this.visible && !document.hidden && !this.disposed;
    if (!active()) return;
    this.running = true; this.last = performance.now();
    const loop = () => {
      if (!active()) { this.running = false; return; }
      this.frame();
      const busy = this.anims.length || this.fx.children.some(f => !f.userData.still) || (this.pets || []).some(p => p.hop > 0);
      if (this.motion === 'off' && !busy) { this.running = false; return; } // 정지 상태에서는 렌더링 멈춤
      if (this.low && !busy) { this.running = false; setTimeout(() => this.kick(), 120); return; } // 저사양: 약 8fps idle
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  P.setMotion = function (m, low) {
    this.motion = m;
    if (low != null && low !== this.low) { this.low = low; this.renderer.shadowMap.enabled = !low; this.renderer.setPixelRatio(low ? 1 : Math.min(2, window.devicePixelRatio || 1)); this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); this.resize(); }
    this.kick();
  };
  P.setColors = function (o) {
    if (o.roof && this.roofMat) this.roofMat.color.set(o.roof);
    if (o.car && this.carMat) this.carMat.color.set(o.car);
    this.kick();
  };
  P.resize = function () {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 44 : 34; this.camera.updateProjectionMatrix(); this.kick();
  };
  P.dispose = function () {
    this.disposed = true; this._ro.disconnect(); this._io.disconnect(); document.removeEventListener('visibilitychange', this._vis);
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    this.renderer.dispose();
  };

  root.CloudWorld = { World, webglOK, OUTFITS, SEASONS: World.SEASONS, autoSeason: World.autoSeason };
})(window);
