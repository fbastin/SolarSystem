import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const htmlPath = path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

// ───────────────────────── HTML & syntax checks ─────────────────────────
assert.match(html, /<title>Solar System<\/title>/, 'Missing <title>');
assert.match(html, /<meta name="description" content="[^"]+">/, 'Missing meta description');
assert.match(html, /<meta property="og:image" content="[^"]+">/, 'Missing og:image');
assert.match(html, /<link rel="icon" type="image\/svg\+xml"/, 'Missing inline SVG favicon');
assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/, 'Missing web manifest link');
assert.match(html, /<meta name="theme-color" content="#04060c">/, 'Missing theme-color meta');
assert.doesNotMatch(html, /maximum-scale=1/, 'Viewport should not disable accessibility zoom');

// PWA asset checks
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.name, 'Solar System');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'Manifest missing icons');
assert.match(fs.readFileSync(path.join(root, 'icon.svg'), 'utf8'), /<svg\b/, 'Invalid icon.svg');
new vm.Script(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), { filename: 'sw.js' });

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'Missing inline <script> block');
const scriptCode = scriptMatch[1];
new vm.Script(scriptCode, { filename: 'index.html' });

// ───────────────────────── Lightweight DOM + Canvas2D harness ─────────────────────────
function boot({ search = '', hash = '', lang = 'en-US' } = {}) {
  const W = 1280, H = 720;
  const labelsDrawn = [];
  const listeners = { window: {}, canvas: {}, datePick: {} };
  const elements = {};
  const observed = [];
  const panelRects = {
    header: { left: 12, top: 12, right: 180, bottom: 84, width: 168, height: 72 },
    info: { left: 978, top: 12, right: 1268, bottom: 260, width: 290, height: 248 },
    lesson: { left: 918, top: 12, right: 1268, bottom: 420, width: 350, height: 408 },
    controls: { left: 180, top: 570, right: 1100, bottom: 708, width: 920, height: 138 },
  };

  function makeCtx(isMain) {
    let pathPts = [];
    return {
      setTransform() {},
      clearRect() {},
      fillRect(x, y, w, h) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) {
          throw new Error(`Non-finite fillRect: ${[x, y, w, h]}`);
        }
      },
      beginPath() { pathPts.length = 0; },
      moveTo(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Non-finite moveTo: ${[x, y]}`);
        if (isMain) pathPts.push(x, y);
      },
      lineTo(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Non-finite lineTo: ${[x, y]}`);
        if (isMain) pathPts.push(x, y);
      },
      arc(x, y, r) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(r) || r < 0) {
          throw new Error(`Invalid arc: ${[x, y, r]}`);
        }
      },
      ellipse(x, y, rx, ry) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(rx) || !Number.isFinite(ry) || rx < 0 || ry < 0) {
          throw new Error(`Invalid ellipse: ${[x, y, rx, ry]}`);
        }
      },
      rect(x, y, w, h) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) {
          throw new Error(`Non-finite rect: ${[x, y, w, h]}`);
        }
      },
      clip() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      setLineDash() {}, fill() {},
      stroke() {
        if (isMain) {
          for (let i = 0; i < pathPts.length; i += 2) {
            const x = pathPts[i], y = pathPts[i + 1];
            if (x < -20 || x > W + 20 || y < -20 || y > H + 20) throw new Error(`Unclipped stroke point: ${[x, y]}`);
          }
        }
      },
      createRadialGradient(x0, y0, r0, x1, y1, r1) {
        if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(r0) || !Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(r1) || r0 < 0 || r1 < 0) {
          throw new Error(`Invalid gradient: ${[x0, y0, r0, x1, y1, r1]}`);
        }
        return {
          addColorStop(o) {
            if (!(o >= 0 && o <= 1)) throw new Error(`Invalid color stop: ${o}`);
          },
        };
      },
      createLinearGradient(x0, y0, x1, y1) {
        if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) {
          throw new Error(`Invalid linearGradient: ${[x0, y0, x1, y1]}`);
        }
        return {
          addColorStop(o) {
            if (!(o >= 0 && o <= 1)) throw new Error(`Invalid color stop: ${o}`);
          },
        };
      },
      measureText(t) { return { width: String(t).length * 6.5 }; },
      fillText(t, x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Non-finite fillText: ${[x, y]}`);
        if (isMain) labelsDrawn.push({ t, x, y, w: String(t).length * 6.5 });
      },
    };
  }

  function makeClassList() {
    const set = new Set();
    return {
      add: c => set.add(c),
      remove: c => set.delete(c),
      toggle: (c, v) => v === undefined ? (set.has(c) ? (set.delete(c), false) : (set.add(c), true)) : (v ? set.add(c) : set.delete(c), v),
      contains: c => set.has(c),
    };
  }

  const bodyEl = { tagName: 'BODY', classList: makeClassList() };

  function makeEl(tag, id = '') {
    const attrs = {};
    const classList = makeClassList();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      id,
      type: id === 'datePick' ? 'date' : '',
      value: '1',
      checked: true,
      hidden: id === 'sheet' || id === 'sheetBack' || id === 'sheetUp' || id === 'datePick',
      dataset: {},
      style: {},
      textContent: '',
      innerHTML: '',
      children,
      scrollTop: 0,
      clientWidth: id === 'sheetSizes' || id === 'sheetOrbits' ? 720 : 0,
      clientHeight: id === 'sheetSizes' ? 170 : id === 'sheetOrbits' ? 320 : 0,
      get lastChild() { return children[children.length - 1] || null; },
      classList,
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      append(...nodes) { children.push(...nodes); },
      matches: sel => Boolean(el._focusVisible && sel === ':focus-visible'),
      focus() {},
      setPointerCapture() {},
      showPicker() {},
      getBoundingClientRect() {
        if (id === 'info' && (!classList.contains('open') || bodyEl.classList.contains('lesson'))) {
          return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
        }
        if (id === 'lesson' && !bodyEl.classList.contains('lesson')) {
          return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
        }
        if (id === 'controls' && classList.contains('collapsed')) {
          return { left: 590, top: 676, right: 690, bottom: 708, width: 100, height: 32 };
        }
        return panelRects[id] || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
      },
      addEventListener(ev, fn) {
        if (id === 'view') (listeners.canvas[ev] ||= []).push(fn);
        if (id === 'datePick') (listeners.datePick[ev] ||= []).push(fn);
      },
      getContext() { return makeCtx(id === 'view'); },
    };
    if (id) elements[id] = el;
    return el;
  }

  const ids = [
    'view', 'topLeft', 'header', 'date', 'datePick', 'hint', 'info', 'close',
    'infoDot', 'infoName', 'infoKind', 'infoText', 'infoFacts', 'infoBtns', 'zoomTo', 'sheetBtn',
    'sheetBack', 'sheet', 'sheetClose', 'sheetUp', 'sheetTitle', 'sheetDot', 'sheetName', 'sheetKind',
    'sheetSizes', 'sizesNote', 'orbitsTitle', 'sheetOrbits', 'orbitsNote', 'sheetMoons', 'sheetFacts', 'sheetNotes', 'sheetSources',
    'lesson', 'lessonClose', 'lessonTabs', 'lessonStep', 'lessonTitle', 'lessonText', 'lessonPick', 'lessonLive',
    'lessonNav', 'lessonPrev', 'lessonDots', 'lessonNext',
    'controls', 'toggleControls', 'controlsBody', 'bodies', 'families', 'play', 'reverse', 'speed', 'speedLabel',
    'now', 'optOrbits', 'optLabels', 'optMoons', 'optComet', 'optReal', 'lessonBtn', 'reset', 'langBtn',
  ];
  for (const id of ids) {
    const tag = id === 'view' || id === 'sheetSizes' || id === 'sheetOrbits' ? 'canvas'
      : id === 'speed' || id === 'datePick' || id.startsWith('opt') ? 'input' : 'div';
    makeEl(tag, id);
  }
  elements.optReal.checked = false;
  elements.optComet.checked = false;
  for (const lid of ['orbit', 'scale', 'kepler']) {
    const b = makeEl('button');
    b.dataset.lesson = lid;
    elements.lessonTabs.append(b);
  }

  let rafCb = null, rafNextId = 1, rafScheduledCount = 0;
  class ResizeObserver {
    constructor(cb) { this.cb = cb; }
    observe(el) { observed.push(el.id); }
  }

  const sandbox = {
    window: {
      innerWidth: W, innerHeight: H, devicePixelRatio: 2, ResizeObserver,
      addEventListener(ev, fn) { (listeners.window[ev] ||= []).push(fn); },
    },
    ResizeObserver,
    document: {
      documentElement: { lang: 'en' },
      body: bodyEl,
      title: '',
      getElementById: id => elements[id],
      createElement: tag => makeEl(tag),
      querySelectorAll: () => [],
    },
    location: { search, hash, pathname: '/' },
    navigator: { language: lang },
    URLSearchParams,
    history: { replaceState() {} },
    performance: { now: () => 1000 },
    requestAnimationFrame(cb) { rafCb = cb; rafScheduledCount++; return rafNextId++; },
    Math, Date, Float32Array, Map, Number, String, Array, Object, Boolean, console,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(
    scriptCode +
    '\nthis.__test = { STR, PLANETS, MOONS, SUN, HALLEY, BODIES, SHEETS, SATS, ASTEROIDS, KUIPER, LESSONS, J2000_MS, state, lesson, sheet, solveKepler, updateBodies, select, setPlaying, setComet, setLang, openLesson, closeLesson, goStep, pickOrbit, pickScale, pickEcc, showSheet, closeSheet, moonBody, pick, minDist, ringGeom, setupCamera, render, panelBoxes: () => panelBoxes };',
    sandbox
  );

  return {
    W, H,
    T: sandbox.__test,
    win: sandbox.window,
    elements,
    listeners,
    labelsDrawn,
    observed,
    get rafPending() { return rafCb !== null; },
    get rafCount() { return rafScheduledCount; },
    runFrame(t) { const cb = rafCb; rafCb = null; if (cb) cb(t); },
  };
}

// ───────────────────────── Test cases ─────────────────────────
const tests = [];
const test = (name, fn) => tests.push({ name, fn });

test('i18n parity, data integrity, and Site embed hook', () => {
  const sim = boot();
  const { STR, PLANETS, MOONS, SUN, BODIES, SHEETS, LESSONS } = sim.T;
  const enKeys = Object.keys(STR.en).sort();
  const frKeys = Object.keys(STR.fr).sort();
  assert.deepEqual(enKeys, frKeys, 'STR.en and STR.fr keys must match');

  for (const b of BODIES) {
    assert.ok(b.name.en && b.name.fr, `Missing localized name for ${b.id}`);
    assert.ok(b.kind.en && b.kind.fr, `Missing localized kind for ${b.id}`);
    assert.ok(b.text.en && b.text.fr, `Missing localized text for ${b.id}`);
    assert.ok(SHEETS[b.id], `Missing detailed sheet for ${b.id}`);
  }
  for (const m of MOONS) {
    assert.ok(m.parentBody, `Missing parentBody for ${m.id}`);
    assert.equal(typeof m.L0, 'number', `Missing J2000 L0 for ${m.id}`);
  }
  for (const [lid, steps] of Object.entries(LESSONS)) {
    assert.ok(steps.length > 0, `Empty lesson ${lid}`);
    for (const s of steps) {
      assert.ok(s.title.en && s.title.fr, `Missing title in lesson ${lid}`);
      assert.ok(Array.isArray(s.text.en) && s.text.en.length > 0, `Missing EN text in ${lid}`);
      assert.ok(Array.isArray(s.text.fr) && s.text.fr.length > 0, `Missing FR text in ${lid}`);
    }
  }
  assert.ok(sim.observed.includes('header') && sim.observed.includes('controls'), 'ResizeObserver must watch header and controls');

  let hooked = null;
  sim.win.Site.onLang(l => { hooked = l; });
  sim.T.setLang('fr');
  assert.equal(hooked, 'fr');
  assert.equal(sim.win.Site.lang, 'fr');
  assert.equal(sim.elements.toggleControls.textContent, '▾ Contrôles');
  sim.T.setLang('en');
  assert.equal(sim.elements.toggleControls.textContent, '▾ Controls');
});

test('on-demand rendering stops RAF when paused and idle', () => {
  const sim = boot();
  sim.runFrame(1016);
  sim.T.setPlaying(false);
  sim.T.state.offset = [0, 0, 0];
  sim.runFrame(1032);
  assert.equal(sim.rafPending, false, 'RAF should stop when paused and idle');

  const keydown = sim.listeners.window.keydown[0];
  const countBefore = sim.rafCount;
  keydown({ key: '+', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(sim.rafCount, countBefore + 1, 'Interaction while paused should schedule 1 frame');
  sim.runFrame(1050);
  assert.equal(sim.rafPending, false, 'RAF should stop again after rendering the interaction');
});

test('Kuiper belt, J2000 moon ephemerides, Laplace resonance, and 3D tilted rings', () => {
  const sim = boot();
  const { KUIPER, PLANETS, MOONS, J2000_MS, state, updateBodies, ringGeom, setupCamera } = sim.T;
  assert.equal(KUIPER.length, 700);
  assert.ok(KUIPER.every(k => k.a >= 30.5 && k.a <= 49 && typeof k.color === 'string'));

  state.days = (Date.UTC(2026, 11, 27, 12) - J2000_MS) / 864e5;
  updateBodies();
  const earth = PLANETS.find(p => p.id === 'Earth');
  const moon = MOONS.find(m => m.id === 'Moon');
  const mLon = (Math.atan2(moon.pos[1] - earth.pos[1], moon.pos[0] - earth.pos[0]) * 180 / Math.PI + 360) % 360;
  const sLon = (Math.atan2(-earth.pos[1], -earth.pos[0]) * 180 / Math.PI + 360) % 360;
  const elong = (mLon - sLon + 360) % 360;
  assert.ok(Math.abs(elong - 221.7) < 3, `Unexpected Moon elongation on 2026-12-27: ${elong}`);

  const io = MOONS.find(m => m.id === 'Io');
  const eu = MOONS.find(m => m.id === 'Europa');
  const ga = MOONS.find(m => m.id === 'Ganymede');
  const d10k = 10000;
  const lap = (((io.L0 + 360 * d10k / io.period) - 3 * (eu.L0 + 360 * d10k / eu.period) + 2 * (ga.L0 + 360 * d10k / ga.period)) % 360 + 360) % 360;
  assert.ok(Math.abs(lap - 180) < 1, `Laplace resonance drifted: ${lap}`);

  const sat = PLANETS.find(p => p.id === 'Saturn');
  const ura = PLANETS.find(p => p.id === 'Uranus');
  const titan = MOONS.find(m => m.id === 'Titan');
  const dot = (titan.pos[0] - sat.pos[0]) * sat.pole[0] + (titan.pos[1] - sat.pos[1]) * sat.pole[1] + (titan.pos[2] - sat.pos[2]) * sat.pole[2];
  assert.ok(Math.abs(dot) < 1e-12, `Titan should lie in Saturn's equatorial plane: dot=${dot}`);

  state.yaw = 0; state.pitch = 0; setupCamera();
  const rgS = ringGeom(sat), rgU = ringGeom(ura);
  assert.ok(rgS.q > 0.3 && rgS.q < 0.6, `Unexpected Saturn ring foreshortening: ${rgS.q}`);
  assert.ok(rgU.q > 0.9, `Unexpected Uranus ring foreshortening: ${rgU.q}`);
});

test('Comet Halley: Kepler solver precision (e=0.967), perihelion/aphelion, tail render, sheet & lesson', () => {
  const sim = boot();
  const { HALLEY, J2000_MS, solveKepler, state, updateBodies, setComet, showSheet, closeSheet, openLesson, goStep, pickEcc, closeLesson } = sim.T;

  // Verify solveKepler converges to <1e-11 across the full orbit at e=0.967143
  for (let i = -1000; i <= 1000; i++) {
    const M = (i / 1000) * Math.PI;
    const E = solveKepler(M, HALLEY.e);
    const raw = (E - HALLEY.e * Math.sin(E) - M) % (Math.PI * 2);
    const err = Math.min(Math.abs(raw), Math.abs(Math.abs(raw) - Math.PI * 2));
    assert.ok(err < 1e-11, `solveKepler failed at M=${M}: err=${err}`);
  }

  assert.equal(state.comet, false, 'Halley should be off by default');
  setComet(true);
  assert.equal(state.comet, true);

  // Check 1986 perihelion (~0.586 AU) and 2061 perihelion (~0.586 AU)
  state.days = (Date.UTC(1986, 1, 9, 12) - J2000_MS) / 864e5;
  updateBodies();
  assert.ok(Math.abs(HALLEY.r - 0.586) < 0.02, `Unexpected 1986 perihelion r=${HALLEY.r}`);
  sim.runFrame(1100); // renders active glowing coma + anti-solar tail

  state.days = (Date.UTC(2061, 6, 28, 12) - J2000_MS) / 864e5;
  updateBodies();
  assert.ok(Math.abs(HALLEY.r - 0.586) < 0.02, `Unexpected 2061 perihelion r=${HALLEY.r}`);
  sim.runFrame(1150);

  // Detailed sheet for Halley
  showSheet(HALLEY);
  sim.runFrame(1200);
  closeSheet();

  // Deep link ?body=Halley enables comet automatically
  const sim2 = boot({ search: '?body=Halley&date=2061-07-28&zoom=1' });
  sim2.runFrame(1250);
  assert.equal(sim2.T.state.comet, true);
  assert.equal(sim2.T.state.selected.id, 'Halley');

  // Lesson #kepler step 2 Halley picker
  openLesson('kepler');
  goStep(1);
  pickEcc('Halley');
  sim.runFrame(1300);
  closeLesson();
});

test('URL deep links and date picker', () => {
  const sim = boot({ search: '?lang=fr&body=saturn&date=1969-07-20&real=1&zoom=1&sheet=1' });
  sim.runFrame(1016);
  assert.equal(sim.T.state.selected.id, 'Saturn');
  assert.equal(sim.T.state.real, true);
  assert.equal(sim.T.sheet.body?.id, 'Saturn');
  const d0 = new Date(sim.T.J2000_MS + sim.T.state.days * 864e5);
  assert.equal(d0.getUTCFullYear(), 1969);
  assert.equal(d0.getUTCMonth(), 6);
  assert.equal(d0.getUTCDate(), 20);

  sim.elements.date.onclick();
  assert.equal(sim.elements.datePick.hidden, false);
  sim.elements.datePick.value = '2035-09-02';
  sim.elements.datePick.onchange();
  assert.equal(sim.elements.datePick.hidden, true);
  const d1 = new Date(sim.T.J2000_MS + sim.T.state.days * 864e5);
  assert.equal(d1.getUTCFullYear(), 2035);
  assert.equal(d1.getUTCMonth(), 8);
  assert.equal(d1.getUTCDate(), 2);

  sim.T.state.yaw = 1.23;
  sim.elements.date.onclick();
  sim.listeners.datePick.keydown[0]({ key: 'Escape', stopPropagation() {} });
  assert.equal(sim.elements.datePick.hidden, true);
  assert.equal(sim.T.state.yaw, 1.23);
});

test('all 3 lessons (#orbit, #scale, #kepler) and detailed sheets in EN & FR', () => {
  for (const lid of ['orbit', 'scale', 'kepler']) {
    const sim = boot({ hash: '#' + lid });
    assert.equal(sim.T.lesson.on, true);
    assert.equal(sim.T.lesson.id, lid);
    const steps = sim.T.LESSONS[lid];
    for (const l of ['en', 'fr']) {
      sim.T.setLang(l);
      for (let i = 0; i < steps.length; i++) {
        sim.T.goStep(i);
        sim.runFrame(1100 + i * 50);
        if (steps[i].pick) { sim.T.pickOrbit('Eris'); sim.runFrame(1450); }
        if (steps[i].pickMode === 'scale') { sim.T.pickScale('Eris'); sim.runFrame(1500); }
        if (steps[i].pickMode === 'ecc') { sim.T.pickEcc('Mercury'); sim.runFrame(1550); }
      }
    }
    sim.T.closeLesson();
    assert.equal(sim.T.lesson.on, false);
    assert.equal(sim.T.state.real, false);
  }

  const sim = boot();
  sim.T.setPlaying(false);
  sim.T.state.offset = [0, 0, 0];
  for (const id of ['Sun', 'Earth', 'Jupiter', 'Saturn', 'Pluto', 'Haumea', 'Eris', 'Moon', 'Titan']) {
    const b = sim.T.BODIES.find(x => x.id === id);
    sim.T.showSheet(b);
    sim.runFrame(1600);
    if (id === 'Earth') assert.equal(sim.rafPending, true, 'Animated moon sheet should keep RAF active');
    sim.T.closeSheet();
    sim.runFrame(1616);
    assert.equal(sim.rafPending, false, 'Closing sheet while paused should stop RAF');
  }
  const nep = sim.T.PLANETS.find(p => p.id === 'Neptune');
  sim.T.showSheet(sim.T.moonBody(sim.T.SATS.Neptune.moons[0], nep));
  sim.runFrame(1632);
  sim.T.closeSheet();
});

test('clipped orbits, panel-free labels, 3D shading, and Earth light-time across all bodies', () => {
  const sim = boot();
  const { BODIES, select, setLang, state, panelBoxes } = sim.T;

  for (const real of [false, true]) {
    sim.elements.optReal.checked = real;
    sim.elements.optReal.onchange({ target: sim.elements.optReal });
    for (const b of BODIES) {
      select(b);
      sim.elements.zoomTo.onclick();
      state.offset = [0, 0, 0];
      for (let y = 0; y < 8; y++) {
        state.yaw = y * Math.PI / 4;
        state.pitch = (y % 2 === 0 ? 0 : 40) * Math.PI / 180;
        sim.labelsDrawn.length = 0;
        sim.runFrame(2000 + y * 16);
        for (const l of sim.labelsDrawn) {
          assert.ok(l.x >= 0 && l.x <= sim.W && l.y >= 0 && l.y <= sim.H, `Label out of bounds: ${l.t}`);
          const box = { x0: l.x - 3, y0: l.y - 6, x1: l.x + l.w + 3, y1: l.y + 6 };
          for (const p of panelBoxes()) {
            const hits = box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0;
            assert.equal(hits, false, `Label "${l.t}" overlaps UI panel`);
          }
        }
      }
    }
  }

  for (const id of ['Earth', 'Mars', 'Saturn', 'Neptune', 'Eris']) {
    const b = BODIES.find(x => x.id === id);
    for (const l of ['en', 'fr']) {
      setLang(l);
      select(b);
      sim.runFrame(2500);
      const dds = sim.elements.infoFacts.children.filter(c => c.tagName === 'DD').map(c => c.textContent);
      assert.ok(dds.some(txt => /\b(min|h|s)\b/.test(txt)), `Missing light-time for ${id} (${l})`);
    }
  }
});

test('depth-aware pick, selected moon visibility, distance clamping, keyboard & pointer guards', () => {
  const sim = boot();
  const { PLANETS, MOONS, SUN, state, select, pick, minDist, updateBodies, render } = sim.T;
  const jup = PLANETS.find(p => p.id === 'Jupiter');
  const io = MOONS.find(m => m.id === 'Io');

  // Depth-aware pick
  jup.onScreen = true; jup.sx = 640; jup.sy = 360; jup.pr = 40; jup.depth = 0;
  io.onScreen = true; io.sx = 645; io.sy = 360; io.pr = 6; io.depth = 1;
  select(SUN);
  pick(645, 360);
  assert.equal(state.selected, jup, 'Should not pick occluded moon behind planet');
  io.depth = -1;
  pick(645, 360);
  assert.equal(state.selected, io, 'Should pick moon in front of planet');

  // Selected moon stays visible when parent is behind camera
  state.offset = [0, 0, 0];
  state.dist = minDist();
  updateBodies();
  const dx = jup.pos[0] - io.pos[0], dy = jup.pos[1] - io.pos[1];
  state.yaw = Math.atan2(-dx, dy) + Math.PI;
  state.pitch = 3 * Math.PI / 180;
  state.target[0] = io.pos[0]; state.target[1] = io.pos[1]; state.target[2] = io.pos[2];
  render();
  assert.equal(io.onScreen, true, 'Selected moon should remain visible even if parent is behind camera');

  // Unchecking moons falls back to parent planet
  sim.elements.optMoons.checked = false;
  sim.elements.optMoons.onchange({ target: sim.elements.optMoons });
  assert.equal(state.selected, jup);

  // Real-distance clamping
  state.dist = 600;
  sim.elements.optReal.checked = true;
  sim.elements.optReal.onchange({ target: sim.elements.optReal });
  assert.ok(state.dist >= minDist() && state.dist <= 600);
  state.dist = minDist();
  sim.elements.optReal.checked = false;
  sim.elements.optReal.onchange({ target: sim.elements.optReal });
  assert.ok(state.dist >= minDist() && state.dist <= 600);

  // Keyboard guards
  const keydown = sim.listeners.window.keydown[0];
  const dir0 = state.dir;
  keydown({ key: 'r', code: 'KeyR', ctrlKey: true, target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(state.dir, dir0, 'Ctrl+R must not toggle reverse');
  const play0 = state.playing;
  keydown({ key: ' ', code: 'Space', target: { tagName: 'BUTTON', matches: () => true }, preventDefault() {} });
  assert.equal(state.playing, play0, 'Space must not hijack focus-visible buttons');
  const yawSlider = state.yaw;
  keydown({ key: 'ArrowLeft', target: { tagName: 'INPUT', type: 'range' }, preventDefault() {} });
  assert.equal(state.yaw, yawSlider, 'Arrow keys must not hijack range inputs');
  state.pitch = 0.01;
  keydown({ key: 'ArrowDown', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(state.pitch, 0, 'ArrowDown should reach edge-on pitch 0');

  // Pointer guards: right-click ignored, pinch-to-single-finger does not jump camera
  const pdown = sim.listeners.canvas.pointerdown[0];
  const pmove = sim.listeners.canvas.pointermove[0];
  const pup = sim.listeners.canvas.pointerup[0];
  const yaw0 = state.yaw;
  pdown({ pointerId: 1, pointerType: 'mouse', button: 2, clientX: 100, clientY: 100 });
  pmove({ pointerId: 1, clientX: 200, clientY: 200 });
  assert.equal(state.yaw, yaw0, 'Right-click drag must not rotate camera');
  pdown({ pointerId: 10, pointerType: 'touch', button: 0, clientX: 100, clientY: 100 });
  pdown({ pointerId: 11, pointerType: 'touch', button: 0, clientX: 200, clientY: 100 });
  pup({ pointerId: 11, type: 'pointerup', clientX: 200, clientY: 100 });
  pmove({ pointerId: 10, clientX: 150, clientY: 150 });
  assert.equal(state.yaw, yaw0, 'Releasing one finger after pinch must not rotate camera');
  pup({ pointerId: 10, type: 'pointerup', clientX: 150, clientY: 150 });

  // Mobile collapsible controls
  sim.elements.toggleControls.onclick();
  assert.equal(sim.elements.controls.classList.contains('collapsed'), true);
  assert.equal(sim.elements.toggleControls.getAttribute('aria-expanded'), 'false');
  sim.elements.toggleControls.onclick();
  assert.equal(sim.elements.controls.classList.contains('collapsed'), false);
  assert.equal(sim.elements.toggleControls.getAttribute('aria-expanded'), 'true');
});

// ───────────────────────── Runner ─────────────────────────
let passed = 0;
for (const { name, fn } of tests) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}
console.log(`\nAll ${passed} checks passed.`);
