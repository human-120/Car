// Точка сборки: рендер, состояния (меню / гараж / гонка / пауза), игровой цикл и правила круга.
import * as THREE from 'three';
import { QUALITY } from './config.js';
import { approach, clamp } from './util.js';
import { t, setLang } from './i18n.js';
import { WORLDS } from './worlds.js';
import { GameAudio } from './audio.js';
import { UI, loadStore, saveStore, formatTime } from './ui.js';

const H = 1 / 120;                     // шаг физики

const loadingText = document.getElementById('loadingText');

class Game {
  constructor() {
    this.store = loadStore();
    this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset = false;
    this.audio = new GameAudio(this.store.settings);
    this.worlds = {}; this.world = null;

    this.keys = new Set();
    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false, hold: true, autoGear: false };
    this.state = 'loading'; this.back = 'menu';
    this.acc = 0; this.fps = 60; this.tick = 0;

    this.ui = new UI(this.store, {
      action: (a) => this.action(a),
      car: (id) => { const c = this.car, at = [c.x, c.y, c.z, c.yaw]; c.use(id); c.applyGarage(this.store.garage); c.placeAt(...at); this.race.best = this.store.best; },
      settings: (k) => { if (k === 'lang') this.applyLang(); if (k === 'drawDistance') this.world.setView(this.store.settings.drawDistance); if (k === 'quality') this.applyQuality(); this.audio.setVolumes(this.store.settings); if (k === 'telemetry') this.ui.telemetry(this.store.settings.telemetry); },
      preset: () => { this.car.applyGarage(this.store.garage); this.car.poke(); },
      garage: (k) => { this.car.applyGarage(this.store.garage); if (['clearance', 'stiffness', 'damping'].includes(k)) this.car.poke(); },
    });
    this.ui.telemetry(this.store.settings.telemetry);
    this.applyLang();
    this.bind();
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  get car() { return this.world.car; }
  get track() { return this.world.track; }
  get rig() { return this.world.rig; }
  get particles() { return this.world.particles; }
  get nav() { return this.world.nav; }          // навигатор есть только в городе
  get mapView() { return this.world.mapView; }

  // ---------- Карты ----------
  async loadWorld(id) {
    const prev = this.world;
    this.state = 'loading';
    this.audio.setActive(false);
    document.body.dataset.screen = 'loading';
    loadingText.textContent = id === 'city' ? t('Building the city…') : t('Building the track…');
    try {
      if (!this.worlds[id]) {
        await new Promise((r) => setTimeout(r, 60));          // дать браузеру показать экран загрузки
        const w = await WORLDS[id].load(this.renderer, this.store, (p) => { loadingText.textContent = `${t('Building the city…')} ${Math.round(p * 100)}%`; });
        w.setQuality(QUALITY[this.store.settings.quality]);
        w.minimap = this.ui.initMap(w.track);
        w.rig.onCut = () => { if (this.state !== 'menu') return; this.ui.fade(true); setTimeout(() => this.ui.fade(false), 520); };
        if (w.mapView) w.mapView.onPick = (x, z) => { const note = w.nav.set(x, z, w.car); this.ui.mapInfo(w.nav, note); this.audio.beep(720, 0.08, 0.1); };
        this.worlds[id] = w;
      }
      this.world = this.worlds[id];
      this.store.map = id; saveStore(this.store);
      this.ui.map = this.world.minimap;
      this.world.sync(this.store);
      this.renderer.toneMappingExposure = this.world.exposure;
      this.world.setView(this.store.settings.drawDistance);
      this.applyQuality();
      this.reset();
      this.rig.mode = null; this.rig.snap = true;
      this.setState('menu');
    } catch (err) {
      console.error(err);
      const msg = /WebGL/i.test(String(err)) ? t('The browser could not start WebGL. Update it or turn on hardware acceleration.') : id === 'city' ? t('Could not load the city: {0}. Reload the page.', err.message) : t('Could not load the track: {0}. Reload the page.', err.message);
      if (!prev) { loadingText.textContent = msg; return; }
      this.world = prev; this.store.map = prev.id; this.ui.map = prev.minimap;
      this.applyQuality(); this.setState('menu'); document.getElementById('menuBest').textContent = msg;
    }
  }

  // Машина на старт, дым и заезд с чистого листа
  reset() {
    this.nav?.clear(); this.world.toStart(); this.particles.clear(); this.ui.clearFlashes(); this.ui.navHint(null); this.resetRace(); this.acc = 0;
  }

  // Всё, что уже нарисовано словами, перерисовываем на новом языке
  applyLang() {
    setLang(this.store.settings.lang);
    this.ui.relabel();
    for (const w of Object.values(this.worlds)) w.track.relabel();
    if (this.world) { this.ui.menuInfo(this.track, this.store.best); this.showCam(this.rig.view); }
  }

  // ---------- Настройки рендера ----------
  applyQuality() {
    const q = QUALITY[this.store.settings.quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    const before = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.enabled = q.shadows;
    for (const w of Object.values(this.worlds)) {
      if (before !== q.shadows) w.scene.traverse((o) => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
      w.setQuality(q);
    }
    this.resize();
  }
  resize() {
    if (!this.world) return;
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    this.renderer.setSize(w, h, false);
    this.world.resize(w, h);
    this.rig.panel = Math.min(439, w);
  }

  // ---------- Ввод ----------
  bind() {
    addEventListener('resize', () => this.resize());
    const used = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    addEventListener('keydown', (e) => {
      this.audio.unlock();
      if (this.state === 'loading' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.state === 'race') {
        if (used.has(e.code)) e.preventDefault();
        if (!e.repeat) this.press(e.code);
      } else {
        if (this.state === 'map' && ['Escape', 'KeyM', 'Enter'].includes(e.code)) { e.preventDefault(); if (e.code !== 'Enter' || e.target === document.body) this.action('resume'); }
        else if (e.code === 'Escape' || (e.code === 'KeyP' && this.state === 'pause')) { e.preventDefault(); this.action(this.state === 'pause' ? 'resume' : 'back'); }
        else if (this.state === 'menu' && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
          e.preventDefault(); this.action(`map-${['ArrowLeft', 'KeyA'].includes(e.code) ? 'forest' : 'city'}`);
        }
        else if (this.ui.menuKey(e.code)) e.preventDefault();
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); if (this.state === 'race') this.action('pause'); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'race') this.action('pause');
      this.audio.suspend(document.hidden);
    });
    addEventListener('pointerdown', () => this.audio.unlock());

    // Осмотр машины в гараже
    const cv = this.renderer.domElement;
    cv.addEventListener('pointerdown', (e) => { if (this.state === 'garage') { this.rig.dragging = true; this.px = e.clientX; this.py = e.clientY; cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener('pointermove', (e) => { if (this.rig.dragging) { this.rig.drag(e.clientX - this.px, e.clientY - this.py); this.px = e.clientX; this.py = e.clientY; } });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { this.rig.dragging = false; });

    // Сенсорные кнопки повторяют клавиши
    for (const b of document.querySelectorAll('#touch button')) {
      const code = b.dataset.key;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); this.press(code); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('down'); this.keys.delete(code); });
    }
  }

  press(code) {
    this.keys.add(code);
    if (code === 'ArrowUp') this.car.shift(1);
    else if (code === 'ArrowDown') this.car.shift(-1);
    else if (code === 'KeyC') this.action('camera');
    else if (code === 'KeyV') this.action('dash');
    else if (code === 'KeyR') this.recover();
    else if (code === 'KeyM') this.action('map');
    else if (code === 'Escape' || code === 'KeyP') this.action('pause');
  }

  readInput(dt) {
    const k = this.keys, i = this.input, s = this.store.settings.sensitivity;
    const steer = (k.has('KeyA') ? 1 : 0) - (k.has('KeyD') ? 1 : 0);
    const rate = (steer === 0 || Math.sign(steer) !== Math.sign(i.steer || steer) ? 6.5 : 3.6) * s;
    i.steer = approach(i.steer, steer, rate * dt);
    i.throttle = approach(i.throttle, k.has('KeyW') ? 1 : 0, (k.has('KeyW') ? 5 : 9) * dt);
    i.brake = approach(i.brake, k.has('KeyS') ? 1 : 0, (k.has('KeyS') ? 6 : 10) * dt);
    i.handbrake = k.has('Space');
    i.autoGear = this.store.settings.autoGear;
  }

  // ---------- Состояния ----------
  action(a) {
    if (this.state === 'loading') return;
    if (a === 'map-city' || a === 'map-forest') { const id = a.slice(4); if (this.state === 'menu' && id !== this.world.id) this.loadWorld(id); return; }
    if (a === 'start' || a === 'restart') this.startRace();
    else if (a === 'settings') { this.back = this.state; this.setState('settings'); }
    else if (a === 'garage') this.setState('garage');
    else if (a === 'back') { if (this.state === 'settings') this.setState(this.back); else if (this.state === 'garage') this.setState('menu'); }
    else if (a === 'pause') { if (this.state === 'race') this.setState('pause'); }
    else if (a === 'resume') this.setState('race');
    else if (a === 'quit') { this.reset(); this.setState('menu'); }
    else if (a === 'map') { if (this.mapView && (this.state === 'race' || this.state === 'pause')) { this.setState('map'); this.mapView.center(this.car.x, this.car.z); this.ui.mapInfo(this.nav); } }
    else if (a === 'mapClear') { this.nav.clear(); this.ui.mapInfo(this.nav); }
    else if (a === 'mapIn') this.mapView.step(1.5);
    else if (a === 'mapOut') this.mapView.step(1 / 1.5);
    else if (a === 'mapMe') this.mapView.center(this.car.x, this.car.z, Math.max(2.6, this.mapView.zoom));
    else if (a === 'camera') this.showCam(this.rig.toggle());
    else if (a === 'dash') this.ui.nextDash();
    else if (a === 'resetGarage') this.ui.resetGarage();
  }

  showCam(v) { this.ui.text('camName', v === 'hood' ? t('Hood') : t('Chase')); }

  setState(s) {
    this.state = s;
    if (s !== 'menu') this.ui.fade(false);
    if (s === 'menu') this.ui.menuInfo(this.track, this.store.best);
    if (s === 'menu' || s === 'garage') this.rig.setMode(s);
    if (s === 'race') this.rig.setMode('race');
    this.keys.clear();
    this.audio.setActive(s === 'race');
    this.ui.show(s);
  }

  // ---------- Гонка ----------
  resetRace() {
    this.race = { time: 0, lap: 1, next: 0, splits: [], last: 0, best: this.store.best, count: 3.4, running: false, clean: true };
    this.shown = -1; this.section = ''; this.wrongT = 0; this.stuckT = 0; this.gateA = null; this.near = 0;
  }

  startRace() {
    this.resetRace();
    this.world.toStart(); if (this.nav?.dest) this.nav.reroute(this.car);
    this.particles.clear(); this.ui.clearFlashes();
    Object.assign(this.input, { throttle: 0, brake: 0, steer: 0, hold: true });
    this.rig.snap = true;
    this.showCam(this.rig.view);
    this.markGantries();
    this.setState('race');
  }

  recover() {
    if (!this.race.running) return;
    if (this.track.rails) this.car.place(this.car.hint, 0); else this.car.recover();
    this.gateA = null;
    this.rig.snap = true; this.stuckT = 0; if (this.nav?.path) this.nav.reroute(this.car);
    this.particles.last = [null, null, null, null];
    this.ui.flash('toast', this.track.rails ? t('Back on the track') : t('Back on the road'), 1300);
  }

  markGantries() {
    const n = this.track.checkpoints.length;
    for (let c = 0; c < n; c++) this.world.setGate(c, c < this.race.next ? 'done' : c === this.race.next ? 'next' : 'idle');
  }

  updateRace(dt) {
    const r = this.race, car = this.car, T = this.track;
    if (!r.running) {
      r.count -= dt;
      const n = Math.ceil(r.count);
      if (n !== this.shown && n <= 3) {
        this.shown = n;
        if (n > 0) { this.ui.flash('count', String(n), 800); this.audio.beep(440, 0.16); }
        else { this.ui.flash('count', t('Go!'), 900); this.audio.beep(880, 0.45, 0.2); r.running = true; this.input.hold = false; }
      }
      return;
    }
    if (this.nav?.update(car, dt, r.time)) { this.ui.flash('toast', t('You have arrived'), 3500, 'good'); this.audio.beep(990, 0.35, 0.16); }
    r.time += dt; r.auto = this.input.autoGear;

    if (T.rails) this.trackRules(dt); else this.cityRules(dt);
    this.stuckT = car.speed < 1 && car.throttle > 0.5 && car.gear !== 0 ? this.stuckT + dt : 0;
    if (this.stuckT > 2.2) { this.ui.flash('toast', this.track.rails ? t('Stuck? Press R to return to the track') : t('Stuck? Press R to return to the road'), 1800); this.stuckT = 0; }
  }

  // Отметки проходятся строго по порядку — срезать круг нельзя
  passGate(cp) {
    const r = this.race, T = this.track;
    const time = r.time, ref = r.best?.splits[r.next];
    r.splits.push(time);
    const delta = ref ? time - ref : null;
    const dText = delta === null ? '' : `  ${delta < 0 ? '−' : '+'}${Math.abs(delta).toFixed(2)}`;
    if (cp === 0) this.finishLap(time);
    else {
      this.ui.flash('toast', `${t('Sector {0} of {1}', r.next + 1, T.checkpoints.length)}  ${formatTime(time, 2)}${dText}`, 2600, delta === null ? '' : delta < 0 ? 'good' : 'bad');
      this.audio.beep(660, 0.1, 0.1); r.next++;
    }
    this.markGantries();
  }

  // Трек: отметка по положению вдоль дороги, названия участков и встречное движение
  trackRules(dt) {
    const car = this.car, T = this.track, cp = T.checkpoints[this.race.next];
    let ahead = car.hint - cp; if (ahead > T.n / 2) ahead -= T.n; if (ahead < -T.n / 2) ahead += T.n;
    if (ahead >= 0 && ahead < 40 && car.loc.tx * car.vx + car.loc.tz * car.vz > 0) this.passGate(cp);
    const sec = T.sectionAt(car.hint);
    if (sec !== this.section) { this.section = sec; if (car.hint < T.n - 8) this.ui.flash('section', t(sec), 2400); }
    const along = car.loc.tx * Math.sin(car.yaw) + car.loc.tz * Math.cos(car.yaw);
    this.wrongT = along < -0.3 && car.u > 4 ? this.wrongT + dt : 0;
    if (this.wrongT > 1.2) { this.ui.flash('toast', t('Wrong way. Press R to return to the track'), 1200, 'bad'); this.wrongT = 0.4; }
  }

  // Город: отметка — ворота на кольцевом маршруте, вокруг можно ездить свободно
  cityRules(dt) {
    const car = this.car, T = this.track, cp = T.checkpoints[this.race.next];
    const dx = car.x - T.x[cp], dz = car.z - T.z[cp];
    const ahead = dx * T.tx[cp] + dz * T.tz[cp], aside = Math.abs(dx * T.tz[cp] - dz * T.tx[cp]), was = this.gateA; this.gateA = ahead;
    if (was !== null && was < 0 && was > -12 && ahead >= 0 && aside < 16 && Math.abs(car.y - T.y[cp]) < 4) { this.gateA = null; this.passGate(cp); }

    // По городу можно ездить свободно: подсказки маршрута — только рядом с ним
    if ((this.near = (this.near || 0) + 1) % 12 === 0) {
      car.hint = T.nearest(car.x, car.z, T.dist > 45 || this.near % 120 === 0 ? -1 : car.hint, car.y); this.onRoute = T.dist < 14;
      const sec = T.sectionAt(car.hint);
      if (this.onRoute && !this.nav.path && sec !== this.section) { this.section = sec; if (car.hint < T.n - 8) this.ui.flash('section', t(sec), 2400); }
    }
    const along = T.tx[car.hint] * Math.sin(car.yaw) + T.tz[car.hint] * Math.cos(car.yaw);
    this.wrongT = this.onRoute && !this.nav.path && along < -0.6 && car.u > 6 ? this.wrongT + dt : Math.min(0, this.wrongT + dt);
    if (this.wrongT > 2.5) { this.ui.flash('toast', t('The route goes the other way'), 1800); this.wrongT = -14; }
  }

  finishLap(time) {
    const r = this.race, isBest = !r.best || time < r.best.time;
    r.last = time;
    if (isBest) { r.best = this.store.best = { time, splits: r.splits }; saveStore(this.store); }
    this.ui.flash('toast', `${isBest ? t('Best lap') : t('Lap')}  ${formatTime(time, 2)}`, 5000, isBest ? 'good' : '');
    this.audio.beep(isBest ? 990 : 700, 0.4, 0.16);
    r.lap++; r.time = 0; r.next = 0; r.splits = [];
  }

  // ---------- Цикл ----------
  simulate(dt) {
    const live = this.state === 'race';
    if (live) this.readInput(dt);
    this.car.step(dt, live ? this.input : { throttle: 0, brake: 0, steer: 0, handbrake: false, hold: true });
    if (live) this.updateRace(dt);
  }

  handleEvents() {
    const car = this.car;
    for (const e of car.events.splice(0)) {
      if (this.state !== 'race') continue;
      if (e.type === 'deny') this.ui.flash('toast', e.text, 1500, 'bad');
      if (e.type === 'shift') e.rpm = car.rpm;
      if (e.type === 'hit') {
        this.rig.hit(e.power);
        this.particles.spark(e.x, e.y + 0.5, e.z, car.vx, car.vz, Math.round(6 + e.power * 30));
      }
      if (e.type === 'rub' && car.speed > 12 && Math.random() < 0.3) this.particles.spark(e.x, e.y + 0.5, e.z, car.vx, car.vz, 2);
      if (e.type === 'scrape') { this.rig.hit(0.12); if (car.speed > 15) this.particles.spark(car.x, car.y + 0.08, car.z, car.vx, car.vz, 3); }
      if (e.type === 'land') this.rig.hit(e.power * 0.4);
      this.audio.event(e);
    }
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const raw = (now - this.last) / 1000; this.last = now;
    const dt = clamp(raw, 0, 0.1);
    this.fps += ((1 / Math.max(raw, 0.001)) - this.fps) * 0.05;
    if (this.state === 'loading') return;
    if (this.state === 'map') this.mapView.draw(this.car, now / 1000);
    this.update(dt);
    this.renderer.info.reset();
    if (this.state !== 'map') this.world.render();
  }

  update(dt) {
    const paused = this.state === 'pause' || this.state === 'map' || (this.state === 'settings' && this.back === 'pause');
    if (!paused) {
      this.acc += dt;
      while (this.acc >= H) { this.simulate(H); this.acc -= H; if (this.state === 'pause') break; }
      this.handleEvents();
      this.car.render(clamp(this.acc / H, 0, 1), dt);
      if (this.state === 'race') this.particles.fromCar(this.car, dt);
      this.rig.update(dt, this.car);
      this.car.model.cabin.visible = !this.rig.hidesCabin;
      this.particles.update(dt, this.rig.cam, window.innerHeight, this.renderer.getPixelRatio());
      if (this.state === 'race') this.audio.update(this.car, this.rig.mode === 'hood');
    }
    this.world.update(dt, this.tick++, { paused, state: this.state });
    if (this.state === 'race') {
      this.ui.updateHud(this.car, this.race);
      this.ui.drawMap(this.car, this.race.next, this.nav);
      if (this.nav && this.tick % 6 === 0) this.ui.navHint(this.nav.path && this.nav.hint(this.car), this.nav.left);
      if (this.store.settings.telemetry && this.tick % 10 === 0) this.ui.telemetry(true, this.telemetryText());
    }
  }

  telemetryText() {
    const c = this.car, i = this.renderer.info.render, f = (v, d = 2) => v.toFixed(d).padStart(7);
    const surf = { asphalt: t('asphalt'), curb: this.track.rails ? t('kerb') : t('pavement'), grass: t('grass') }[c.loc.surface];
    const row = (label, value) => `${t(label).padEnd(8)}${value}`;
    return [row('FPS', f(this.fps, 0)), row('calls', f(i.calls, 0)), row('tris', `${f(i.triangles / 1000, 0)}k`), c.P.electric ? row('power %', f((c.powerK || 0) * 100, 0)) : row('rpm', f(c.rpm, 0)),
      row('long. g', f(c.axF / 9.81)), row('lat. g', f(c.ayF / 9.81)), row('slip°', f((c.beta * 180) / Math.PI, 1)), row('roll°', f((c.roll * 180) / Math.PI, 1)),
      row('load', f(c.load)), `${t('surface')} ${surf}`].join('\n');
  }
}

// Подгрузить шрифт для надписей на трассе и построить выбранную в прошлый раз карту
const fontReady = document.fonts?.load ? Promise.race([document.fonts.load('italic 800 40px "Sofia Sans Extra Condensed"', 'СТАРТ Sector'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
fontReady.catch(() => {}).then(() => {
  try {
    const game = new Game();
    if (new URLSearchParams(location.search).has('debug')) window.game = game;
    game.loadWorld(game.store.map);
  } catch (err) {
    console.error(err);
    loadingText.textContent = /WebGL/i.test(String(err)) ? t('The browser could not start WebGL. Update it or turn on hardware acceleration.') : t('Startup error: {0}', err.message);
  }
});
