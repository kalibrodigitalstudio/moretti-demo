/* ==========================================================================
   MORETTI — PRESENTAZIONE 3D CINEMATOGRAFICA DEI PEZZI PREFABBRICATI
   (js/presentation.js)
   Al click su un prefabbricato parte una "video presentazione" generata in
   tempo reale sul modello Blender .glb: movimenti di camera, zoom, quote
   dimensionali animate, sezione, esploso stratigrafico e dati prestazionali.
   Le quote mostrate provengono SOLO dai dati ufficiali in data.js:
   se un pezzo non ha dati dimensionali, la presentazione salta quei capitoli.
   ========================================================================== */

(function (global) {
  'use strict';

  const { BlenderGLBViewer } = global.MorettiArch3D;

  /* ------------------------------------------------------------------------
     QUOTE DIMENSIONALI PER PEZZO (valori presi dalle schede ufficiali)
     axis: asse del modello su cui si disegna la quota (x / y / z)
     ref:  sotto-elementi del modello da quotare (default: intero pezzo)
     spec: indici delle righe di p.specs da cui viene il dato
     ------------------------------------------------------------------------ */
  const DIMS = {
    dallone: [
      { axis: 'z', name: 'Luce massima libera', value: 'fino a 27,0 m', spec: [3] },
      { axis: 'x', name: 'Larghezza modulare soletta', value: '250 cm', spec: [1] },
      { axis: 'y', ref: ['shell'], name: 'Altezze modulari di serie', value: '40 · 60 · 80 cm', spec: [0] }
    ],
    hez: [
      { axis: 'z', name: 'Luce massima', value: 'fino a 25,0 m', spec: [4] },
      { axis: 'x', name: 'Intradosso piano', value: '250 cm continui', spec: [1] },
      { axis: 'y', ref: ['shell'], name: 'Altezze nominali', value: '40 · 70 cm', spec: [0] }
    ],
    'coppone-tt': [
      { axis: 'z', name: 'Luce massima raggiungibile', value: 'fino a 32,0 m', spec: [3] },
      { axis: 'x', name: 'Larghezza modulare', value: '250 cm', spec: [2] },
      { axis: 'y', ref: ['shell'], name: 'Gamma altezze strutturali', value: '30 – 100 cm', spec: [0] }
    ],
    'solaio-lastra': [
      { axis: 'z', name: 'Lunghezza', value: 'fino a 12,0 m', spec: [3] },
      { axis: 'x', name: 'Modulo', value: '250 cm', spec: [3] },
      { axis: 'y', ref: ['shell'], name: 'Altezze disponibili', value: '20 – 60 cm', spec: [0] }
    ],
    'trave-doppia-pendenza': [
      { axis: 'x', ref: ['shell'], name: 'Campata massima libera', value: 'fino a 42,0 m', spec: [1] },
      { axis: 'z', ref: ['shell'], name: 'Larghezza piattabanda', value: 'b 50 · b 70 cm', spec: [2] }
    ],
    filante: [
      { axis: 'z', ref: ['shell'], name: 'Luce libera tegolo', value: 'fino a 28,0 m', spec: [1] }
    ],
    deltaplano: [
      { axis: 'z', name: 'Luce libera tegolo', value: 'fino a 35,0 m', spec: [2] },
      { axis: 'x', name: 'Intradosso piano', value: '250 cm', spec: [0] }
    ],
    'arcareccio-bacacier': [
      { axis: 'y', ref: ['shell'], name: 'Altezze arcareccio a T', value: '80 · 100 cm', spec: [0] }
    ],
    'trave-i': [
      { axis: 'z', ref: ['shell'], name: 'Luci strutturali tipiche', value: 'da 16,0 a 28,0 m', spec: [2] },
      { axis: 'y', ref: ['shell'], name: 'Altezze standard BIM', value: '80 – 250 cm', spec: [0] }
    ],
    'pilastro-scasso': [
      { axis: 'y', ref: ['shell'], name: 'Altezza sottotrave', value: '6–14 m · speciali fino a 30 m', spec: [0] }
    ],
    'pilastro-mensole': [
      { axis: 'y', ref: ['shell'], name: 'Sviluppo verticale', value: 'continuo su 2 – 9 livelli', spec: [1] }
    ],
    'pannello-taglio-termico': [
      { axis: 'y', ref: ['inner_wythe'], name: 'Lunghezza pannello', value: 'fino a 12,3 m', spec: [3] }
    ],
    'volte-cantina': [
      { axis: 'x', ref: ['columns'], name: 'Maglia strutturale', value: '6×4,8 · 6×6 · 7×7 m', spec: [0, 1, 2] },
      { axis: 'y', ref: ['columns', 'shell'], name: 'Altezza utile', value: 'H max 4,0 m', spec: [3] }
    ],
    'trave-legno-lamellare': [
      { axis: 'x', ref: ['shell'], name: 'Lunghezza monoblocco', value: 'fino a 42–49 m · archi 84 m', spec: [2] },
      { axis: 'z', ref: ['shell'], name: 'Basi standard sezione', value: '10 – 24 cm', spec: [1] }
    ],
    'capriata-reticolare-legno': [
      { axis: 'x', ref: ['shell'], name: 'Luci strutturali coperte', value: 'da 25 a 68 m', spec: [1] }
    ],
    'solaio-collaborante-xlam': [
      { axis: 'z', ref: ['shell'], name: 'Luci libere solai misti', value: 'oltre 10,0 m', spec: [2] }
    ]
  };

  const MAT_IT = {
    concrete: 'Calcestruzzo armato precompresso',
    concrete_white: 'Calcestruzzo bianco a vista',
    concrete_dark: 'Calcestruzzo armato',
    topping: 'Getto collaborante in opera',
    steel: 'Acciaio S355',
    steel_galv: 'Acciaio zincato',
    rebar: 'Acciaio armonico / armature',
    eps: 'Isolante EPS / PIR',
    rockwool: 'Lana di roccia / XPS',
    glass: 'Vetro / policarbonato',
    tpo: 'Manto impermeabile TPO',
    pv: 'Fotovoltaico integrato',
    neoprene: 'Neoprene armato',
    glulam: 'Legno lamellare',
    glulam_light: 'Legno lamellare / X-Lam',
    corten: 'Finitura effetto Corten',
    stone: 'Pietra / platea',
    terracotta: 'Volta prefabbricata'
  };

  const AXIS_CAM = {
    z: { yaw: 1.18, pitch: 0.30 },
    x: { yaw: 0.32, pitch: 0.30 },
    y: { yaw: 0.42, pitch: 0.14 }
  };

  const reduceMotion = () => global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  function shortText(s, max = 240) {
    const str = String(s || '');
    if (str.length <= max) return str;
    const cut = str.slice(0, max);
    const dot = cut.lastIndexOf('. ');
    return (dot > 120 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…');
  }

  /* ------------------------------------------------------------------------
     BOUNDING BOX PER SOTTO-ELEMENTO
     ------------------------------------------------------------------------ */
  function computePartBoxes(scene) {
    const boxes = {};
    for (const n of scene.nodes) {
      const b = boxes[n.partId] || (boxes[n.partId] = {
        min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity],
        explode: n.explode, label: n.partLabel, mat: n.matType, color: n.color
      });
      const p = n.positions;
      for (let i = 0; i < p.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          if (p[i + k] < b.min[k]) b.min[k] = p[i + k];
          if (p[i + k] > b.max[k]) b.max[k] = p[i + k];
        }
      }
    }
    return boxes;
  }

  /* ------------------------------------------------------------------------
     SCENEGGIATURA: genera i capitoli dal dato del prefabbricato
     ------------------------------------------------------------------------ */
  // distanza di inquadratura che tiene conto anche dei pezzi alti (pilastri, pannelli)
  const frameDist = (scene) => Math.max(scene.fitDistance, scene.bounds.spanY * 2.05);

  function buildScript(p, scene, boxes) {
    const fit = frameDist(scene);
    const c = scene.center;
    const dims = DIMS[p.id] || [];
    const usedSpecs = new Set();
    dims.forEach((d) => (d.spec || []).forEach((i) => usedSpecs.add(i)));
    const parts = Object.keys(boxes);
    const scenes = [];

    scenes.push({
      chapter: 'Il manufatto', dur: 6.2,
      from: { yaw: -0.75, pitch: 0.04, dist: fit * 1.75, look: c, explode: 0 },
      cam: { yaw: 0.64, pitch: 0.32, dist: fit * 0.86, look: c }, drift: 0.05, explode: 0,
      caption: { type: 'intro' }
    });

    dims.forEach((d) => {
      const cam = AXIS_CAM[d.axis];
      scenes.push({
        chapter: 'Dimensioni', dur: 5.6,
        cam: { yaw: cam.yaw, pitch: cam.pitch, dist: null, look: null }, drift: 0.018, explode: 0,
        dims: [d], focusDim: d,
        caption: { type: 'dim', dim: d }
      });
    });

    if (dims.length > 1) {
      scenes.push({
        chapter: 'Dimensioni', dur: 5.2,
        cam: { yaw: 0.72, pitch: 0.36, dist: fit * 1.0, look: c }, drift: 0.03, explode: 0,
        dims, caption: { type: 'dimsum' }
      });
    }

    scenes.push({
      chapter: 'Sezione', dur: 6.4,
      cam: { yaw: 0.26, pitch: 0.16, dist: fit * 0.8, look: c }, drift: 0.012, explode: 0,
      clip: [0.85, -0.05], caption: { type: 'section' }
    });

    if (parts.length > 1) {
      scenes.push({
        chapter: 'Stratigrafia', dur: 4.6,
        cam: { yaw: 0.9, pitch: 0.44, dist: fit * 0.95, look: c }, drift: 0.04, explode: 1,
        caption: { type: 'explode', count: parts.length }
      });
    }

    parts.forEach((pid, i) => {
      const b = boxes[pid];
      const span = Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]);
      scenes.push({
        chapter: 'Stratigrafia', dur: 3.8,
        cam: {
          yaw: 0.55 + (i % 2 ? 0.55 : -0.15), pitch: 0.3 + (i % 3) * 0.06,
          dist: clamp(span * 1.35, fit * 0.5, fit * 0.95), look: null, lookPart: pid
        },
        drift: 0.03, explode: 1, sel: pid,
        caption: { type: 'part', partId: pid, index: i, total: parts.length }
      });
    });

    const rest = p.specs.map((s, i) => ({ s, i })).filter((x) => !usedSpecs.has(x.i)).map((x) => x.s);
    for (let i = 0; i < rest.length; i += 3) {
      const chunk = rest.slice(i, i + 3);
      scenes.push({
        chapter: 'Prestazioni', dur: 3.2 + chunk.length * 1.25,
        cam: { yaw: 1.05 + i * 0.3, pitch: 0.34, dist: fit * 1.12, look: c }, drift: 0.07, explode: 0.25,
        caption: { type: 'specs', specs: chunk, first: i === 0 }
      });
    }

    scenes.push({
      chapter: 'Sintesi', dur: 7,
      cam: { yaw: 0.64 + Math.PI * 2, pitch: 0.3, dist: fit * 1.05, look: c }, drift: 0.06, explode: 0,
      caption: { type: 'outro' }, hold: true
    });

    return scenes;
  }

  /* ------------------------------------------------------------------------
     CLASSE PLAYER
     ------------------------------------------------------------------------ */
  class PrefabPresentation {
    constructor(prefab, opts = {}) {
      this.p = prefab;
      this.opts = opts;
      this.dimsDef = DIMS[prefab.id] || [];
      this.idx = 0;
      this.t = 0;
      this.playing = true;
      this.closed = false;
      this.last = performance.now();
      this._build();
      this._tick = this._tick.bind(this);
    }

    _build() {
      const p = this.p;
      const root = document.createElement('div');
      root.className = 'pres';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', 'Presentazione 3D ' + p.title);
      root.innerHTML = `
        <div class="pres__stage">
          <canvas class="pres__canvas" aria-hidden="true"></canvas>
          <svg class="pres__dims" aria-hidden="true"></svg>
          <div class="pres__vignette" aria-hidden="true"></div>
        </div>
        <header class="pres__top">
          <div class="pres__brand">
            <img src="assets/images/moretti-logo-dark.png" alt="Moretti" />
            <span class="pres__sep" aria-hidden="true"></span>
            <span class="pres__piece"><b>${esc(p.num)}</b> ${esc(p.shortName)}</span>
          </div>
          <div class="pres__chapter" aria-live="polite"></div>
          <button type="button" class="pres__close" data-pres="close" aria-label="Chiudi presentazione (Esc)">
            <span>Salta</span>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </header>
        <div class="pres__caption" aria-live="polite"></div>
        <div class="pres__loader">
          <span class="pres__loader-bar"><i></i></span>
          <span>Preparazione presentazione 3D…</span>
        </div>
        <footer class="pres__bar">
          <div class="pres__btns">
            <button type="button" class="pres__btn" data-pres="prev" aria-label="Capitolo precedente">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <button type="button" class="pres__btn pres__btn--play" data-pres="play" aria-label="Pausa">
              <svg class="i-pause" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
              <svg class="i-play" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>
            </button>
            <button type="button" class="pres__btn" data-pres="next" aria-label="Capitolo successivo">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
          <div class="pres__track" role="group" aria-label="Capitoli"></div>
          <span class="pres__time">0:00</span>
        </footer>
        <p class="pres__hint">In pausa: trascina per ruotare il modello · Spazio riprende</p>`;
      document.body.appendChild(root);
      document.body.classList.add('pres-open');
      this.root = root;
      this.canvas = root.querySelector('.pres__canvas');
      this.svg = root.querySelector('.pres__dims');
      this.capEl = root.querySelector('.pres__caption');
      this.chapEl = root.querySelector('.pres__chapter');
      this.trackEl = root.querySelector('.pres__track');
      this.timeEl = root.querySelector('.pres__time');
      this._prevFocus = document.activeElement;

      requestAnimationFrame(() => root.classList.add('is-in'));

      this.viewer = new BlenderGLBViewer(this.canvas, null, {
        autoRotate: false,
        onSceneLoaded: () => this._onLoaded(),
        onError: () => this._onLoadError()
      });
      this.viewer.loadModel(p.glb);

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pres]');
        if (!b) return;
        const a = b.dataset.pres;
        if (a === 'close') this.close();
        else if (a === 'play') this.toggle();
        else if (a === 'prev') this.goto(this.t > 1.2 ? this.idx : this.idx - 1);
        else if (a === 'next') this.goto(this.idx + 1);
        else if (a === 'replay') this.goto(0, true);
        else if (a === 'explore') { this.close(); if (this.opts.onExplore) this.opts.onExplore(); }
        else if (a === 'seek') this.goto(Number(b.dataset.i), true);
      });

      this._onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); this.close(); }
        else if (e.key === ' ' || e.key === 'k') { e.preventDefault(); this.toggle(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); this.goto(this.idx + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); this.goto(this.idx - 1); }
      };
      document.addEventListener('keydown', this._onKey);
      root.querySelector('[data-pres="close"]').focus({ preventScroll: true });
    }

    _onLoadError() {
      this.root.querySelector('.pres__loader span:last-child').textContent = 'Modello 3D non disponibile.';
    }

    _onLoaded() {
      if (this.closed) return;
      const scene = this.viewer.rawScene;
      this.scene = scene;
      this.boxes = computePartBoxes(scene);
      this.script = buildScript(this.p, scene, this.boxes);
      this.total = this.script.reduce((s, x) => s + x.dur, 0);

      // Barra capitoli segmentata, larghezza proporzionale alla durata
      const groups = [];
      this.script.forEach((s, i) => {
        const last = groups[groups.length - 1];
        if (last && last.chapter === s.chapter) { last.items.push(i); last.dur += s.dur; }
        else groups.push({ chapter: s.chapter, items: [i], dur: s.dur });
      });
      this.trackEl.innerHTML = groups.map((gp) => `
        <div class="pres__grp" style="flex-grow:${gp.dur.toFixed(2)}">
          <span class="pres__seg-label">${esc(gp.chapter)}</span>
          <div class="pres__grp-segs">${gp.items.map((i) => `<button type="button" class="pres__seg" data-pres="seek" data-i="${i}"
            style="flex-grow:${this.script[i].dur.toFixed(2)}" aria-label="${esc(gp.chapter)} — scena ${i + 1}"><i></i></button>`).join('')}</div>
        </div>`).join('');
      this.segs = [...this.trackEl.querySelectorAll('.pres__seg i')];

      this.root.classList.add('is-ready');
      this.state = this._readState();
      this.goto(0, true);
      this.last = performance.now();
      requestAnimationFrame(this._tick);
    }

    _readState() {
      const v = this.viewer;
      const o = this._lookOff || [0, 0, 0];
      return {
        yaw: v.yaw, pitch: v.pitch, dist: v.distance / (this._distK || 1),
        look: v.lookTarget.map((x, i) => x - o[i]), explode: v.explode
      };
    }

    /* Bounding box (eventualmente unione di più parti) traslata con l'esploso corrente */
    _box(ref) {
      const v = this.viewer;
      const ids = ref && ref.length ? ref.filter((r) => this.boxes[r]) : [];
      if (!ids.length) {
        const b = this.scene.bounds;
        return { min: [b.minX, b.minY, b.minZ], max: [b.maxX, b.maxY, b.maxZ] };
      }
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const id of ids) {
        const b = this.boxes[id];
        for (let k = 0; k < 3; k++) {
          const off = b.explode[k] * v.explode;
          min[k] = Math.min(min[k], b.min[k] + off);
          max[k] = Math.max(max[k], b.max[k] + off);
        }
      }
      return { min, max };
    }

    _dimGeometry(d) {
      const { min, max } = this._box(d.ref);
      const o = this.scene.bounds.maxSpan * 0.11;
      let a, b, ea, eb;
      if (d.axis === 'z') {
        a = [max[0] + o, min[1], min[2]]; b = [max[0] + o, min[1], max[2]];
        ea = [max[0], min[1], min[2]]; eb = [max[0], min[1], max[2]];
      } else if (d.axis === 'x') {
        a = [min[0], min[1], max[2] + o]; b = [max[0], min[1], max[2] + o];
        ea = [min[0], min[1], max[2]]; eb = [max[0], min[1], max[2]];
      } else {
        a = [max[0] + o, min[1], max[2]]; b = [max[0] + o, max[1], max[2]];
        ea = [max[0], min[1], max[2]]; eb = [max[0], max[1], max[2]];
      }
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      return { a, b, ea, eb, len, mid };
    }

    _target(s) {
      const fit = frameDist(this.scene);
      const cam = s.cam;
      let look = cam.look;
      let dist = cam.dist;
      if (s.focusDim) {
        // posizione della quota calcolata con l'esploso di arrivo (0)
        const g = this._dimGeometry(s.focusDim);
        const f = s.focusDim.axis === 'y' ? 0.2 : 0.45;
        look = [0, 1, 2].map((k) => lerp(this.scene.center[k], g.mid[k], f));
        dist = s.focusDim.axis === 'y' ? fit * 1.02 : clamp(g.len * 1.5, fit * 0.72, fit * 0.95);
      }
      if (cam.lookPart) {
        const b = this.boxes[cam.lookPart];
        const e = s.explode || 0;
        look = [0, 1, 2].map((k) => (b.min[k] + b.max[k]) / 2 + b.explode[k] * e);
      }
      return { yaw: cam.yaw, pitch: cam.pitch, dist: dist || fit, look: look || this.scene.center, explode: s.explode || 0 };
    }

    goto(i, force) {
      if (!this.script) return;
      if (i >= this.script.length) { this.idx = this.script.length - 1; this.t = this.script[this.idx].dur; return; }
      i = Math.max(0, i);
      if (i === this.idx && !force && this.t < 0.05) return;
      this.state = this._readState();
      const s = this.script[i];
      if (s.from && i === 0 && force && !this._started) {
        this.state = { ...s.from, look: s.from.look.slice() };
        this._started = true;
      }
      // Gira sempre per la via più corta (la sintesi fa un giro completo voluto)
      const tgt = this._target(s);
      if (!s.hold) {
        while (tgt.yaw - this.state.yaw > Math.PI) this.state.yaw += Math.PI * 2;
        while (tgt.yaw - this.state.yaw < -Math.PI) this.state.yaw -= Math.PI * 2;
      } else {
        this.state.yaw = this.state.yaw % (Math.PI * 2);
      }
      this.idx = i;
      this.t = 0;
      this.tgt = tgt;
      this.viewer.selectedPartId = s.sel || null;
      this.viewer.hoveredPartId = null;
      if (!s.clip) this.viewer.setSectionClip(false, 0);
      this._renderCaption(s);
      this._renderChapter(s);
      this.root.classList.toggle('is-outro', !!s.hold);
      if (!this.playing && force) this.toggle(true);
    }

    toggle(forcePlay) {
      this.playing = forcePlay === true ? true : !this.playing;
      this.root.classList.toggle('is-paused', !this.playing);
      const b = this.root.querySelector('[data-pres="play"]');
      b.setAttribute('aria-label', this.playing ? 'Pausa' : 'Riproduci');
      if (this.playing) {
        // riparte dalla posizione in cui l'utente ha lasciato la camera
        this.state = this._readState();
        this.t = Math.min(this.t, 0.001);
        this.tgt = this._target(this.script[this.idx]);
      }
    }

    _renderChapter(s) {
      const sameCh = this.script.filter((x) => x.chapter === s.chapter);
      const n = sameCh.indexOf(s) + 1;
      const chapters = [...new Set(this.script.map((x) => x.chapter))];
      const ci = chapters.indexOf(s.chapter) + 1;
      this.chapEl.innerHTML = `<span>${ci}/${chapters.length}</span> ${esc(s.chapter)}${sameCh.length > 1 ? ` <em>${n}·${sameCh.length}</em>` : ''}`;
    }

    _renderCaption(s) {
      const p = this.p;
      const c = s.caption;
      let html = '';
      if (c.type === 'intro') {
        html = `
          <p class="pc-meta">${esc(p.category)} · Pezzo ${esc(p.num)}</p>
          <h2 class="pc-title">${esc(p.title)}</h2>
          <p class="pc-text">${esc(p.subtitle)}</p>`;
      } else if (c.type === 'dim') {
        html = `
          <p class="pc-meta">Dato dimensionale</p>
          <h2 class="pc-name">${esc(c.dim.name)}</h2>
          <p class="pc-value">${esc(c.dim.value)}</p>
          ${(c.dim.spec || []).length ? `<p class="pc-src">Fonte: scheda tecnica — ${esc(p.specs[c.dim.spec[0]][0])}</p>` : ''}`;
      } else if (c.type === 'dimsum') {
        html = `
          <p class="pc-meta">Ingombri d’insieme</p>
          <h2 class="pc-name">Quadro dimensionale</h2>
          <ul class="pc-list">${this.dimsDef.map((d) => `<li><span>${esc(d.name)}</span><b>${esc(d.value)}</b></li>`).join('')}</ul>`;
      } else if (c.type === 'section') {
        html = `
          <p class="pc-meta">Taglio 3D in tempo reale</p>
          <h2 class="pc-name">Sezione strutturale</h2>
          <p class="pc-text">${esc(shortText(p.engineering, 260))}</p>`;
      } else if (c.type === 'explode') {
        html = `
          <p class="pc-meta">Esploso stratigrafico</p>
          <h2 class="pc-name">${c.count} componenti</h2>
          <p class="pc-text">Il pezzo si apre negli strati che lo compongono: guscio, armature, getti e finiture, nell’ordine in cui vengono assemblati.</p>`;
      } else if (c.type === 'part') {
        const b = this.boxes[c.partId];
        html = `
          <p class="pc-meta">Componente ${c.index + 1} di ${c.total}</p>
          <h2 class="pc-name"><span class="pc-sw" style="background:rgb(${b.color.map((x) => Math.round(x * 255)).join(',')})"></span>${esc(b.label)}</h2>
          <p class="pc-text">${esc(MAT_IT[b.mat] || 'Componente strutturale')}</p>`;
      } else if (c.type === 'specs') {
        html = `
          <p class="pc-meta">Dati prestazionali</p>
          <h2 class="pc-name">${c.first ? 'Prestazioni certificate' : 'Prestazioni e impiego'}</h2>
          <dl class="pc-specs">${c.specs.map(([k, v], i) => `<div style="--d:${(0.35 + i * 0.55).toFixed(2)}s"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
      } else if (c.type === 'outro') {
        html = `
          <p class="pc-meta">${esc(p.category)}</p>
          <h2 class="pc-title">${esc(p.shortName)}</h2>
          <p class="pc-text">${esc(shortText(p.description, 200))}</p>
          <div class="pc-cta">
            <button type="button" class="btn btn--red" data-pres="explore">Esplora il modello 3D</button>
            <button type="button" class="pc-ghost" data-pres="replay">Rivedi la presentazione</button>
          </div>`;
      }
      this.capEl.classList.remove('is-in');
      this.capEl.innerHTML = `<div class="pc">${html}</div>`;
      void this.capEl.offsetWidth;
      this.capEl.classList.add('is-in');
    }

    _tick(now) {
      if (this.closed) return;
      const dt = Math.min(0.25, (now - this.last) / 1000);
      this.last = now;
      const s = this.script[this.idx];
      const v = this.viewer;
      const rm = reduceMotion();

      if (this.playing) {
        this.t += dt;
        const moveDur = rm ? 0.001 : Math.min(2.4, s.dur * (s.hold ? 0.75 : 0.5));
        const k = easeInOut(clamp(this.t / moveDur, 0, 1));
        const st = this.state, tg = this.tgt;
        const drift = rm ? 0 : (s.drift || 0) * Math.max(0, this.t - moveDur * 0.6);
        const yaw = lerp(st.yaw, tg.yaw, k) + drift;
        const pitch = lerp(st.pitch, tg.pitch, k);
        const dist = lerp(st.dist, tg.dist, k);
        const look = [0, 1, 2].map((i) => lerp(st.look[i], tg.look[i], k));
        const ex = lerp(st.explode, tg.explode, easeInOut(clamp(this.t / (moveDur * 1.1), 0, 1)));
        v.yaw = v.targetYaw = yaw;
        v.pitch = v.targetPitch = pitch;
        // su schermi verticali la camera arretra per non tagliare il pezzo
        const aspect = (this.canvas.clientWidth || 1) / (this.canvas.clientHeight || 1);
        this._distK = Math.max(1, 1.15 / aspect);
        v.distance = v.targetDistance = dist * this._distK;
        // il modello si sposta a destra del centro per lasciare spazio alla didascalia
        const wide = this.canvas.clientWidth > 900;
        const shift = wide ? dist * (s.caption.type === 'outro' || s.caption.type === 'intro' ? 0.13 : 0.11) : 0;
        this._lookOff = [-Math.cos(yaw) * shift, wide ? 0 : -dist * this._distK * 0.06, Math.sin(yaw) * shift];
        v.lookTarget = look.map((x, i) => x + this._lookOff[i]);
        v.explode = v.targetExplode = ex;
        if (s.clip) {
          const ck = easeInOut(clamp((this.t - moveDur * 0.4) / (s.dur * 0.6), 0, 1));
          v.setSectionClip(this.t > moveDur * 0.4, lerp(s.clip[0], s.clip[1], ck));
        }
        if (this.t >= s.dur) {
          if (this.idx < this.script.length - 1) this.goto(this.idx + 1);
          else this.t = s.dur;
        }
      }
      this._drawDims(s);
      this._updateProgress();
      requestAnimationFrame(this._tick);
    }

    _updateProgress() {
      if (!this.segs) return;
      let elapsed = 0;
      this.script.forEach((s, i) => {
        const f = i < this.idx ? 1 : i === this.idx ? clamp(this.t / s.dur, 0, 1) : 0;
        this.segs[i].style.transform = `scaleX(${f})`;
        if (i < this.idx) elapsed += s.dur;
      });
      elapsed += Math.min(this.t, this.script[this.idx].dur);
      const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
      this.timeEl.textContent = `${fmt(elapsed)} / ${fmt(this.total)}`;
    }

    /* Proiezione 3D → schermo e disegno delle quote architettoniche */
    _drawDims(s) {
      const svg = this.svg;
      const dims = s.dims || [];
      if (!dims.length) { if (svg.childElementCount) svg.innerHTML = ''; return; }
      const rect = this.canvas.getBoundingClientRect();
      const W = rect.width, H = rect.height;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const { projView: m } = this.viewer._computeCamera();
      const proj = (q) => {
        const w = m[3] * q[0] + m[7] * q[1] + m[11] * q[2] + m[15];
        if (w <= 0.01) return null;
        return [
          ((m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12]) / w * 0.5 + 0.5) * W,
          (0.5 - (m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13]) / w * 0.5) * H
        ];
      };
      const moveDur = Math.min(2.4, s.dur * 0.5);
      const reveal = reduceMotion() ? 1 : easeOut(clamp((this.t - moveDur * 0.55) / 1.0, 0, 1));
      const fade = clamp((s.dur - this.t) / 0.5, 0, 1);
      let out = '';
      dims.forEach((d, di) => {
        const g = this._dimGeometry(d);
        const A = proj(g.a), B = proj(g.b), EA = proj(g.ea), EB = proj(g.eb);
        if (!A || !B || !EA || !EB) return;
        const r = clamp(reveal * 1.15 - di * 0.12, 0, 1);
        if (r <= 0) return;
        const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        const a2 = [lerp(M[0], A[0], r), lerp(M[1], A[1], r)];
        const b2 = [lerp(M[0], B[0], r), lerp(M[1], B[1], r)];
        const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
        const tick = (P) => {
          const t = 7, c = Math.cos(ang + Math.PI / 4) * t, sn = Math.sin(ang + Math.PI / 4) * t;
          return `M${(P[0] - c).toFixed(1)} ${(P[1] - sn).toFixed(1)}L${(P[0] + c).toFixed(1)} ${(P[1] + sn).toFixed(1)}`;
        };
        // estensione oltre la linea di quota
        const ext = (E, P) => {
          const dx = P[0] - E[0], dy = P[1] - E[1], l = Math.hypot(dx, dy) || 1;
          return `M${(E[0] + dx / l * 4).toFixed(1)} ${(E[1] + dy / l * 4).toFixed(1)}L${(P[0] + dx / l * 9).toFixed(1)} ${(P[1] + dy / l * 9).toFixed(1)}`;
        };
        let rot = ang * 180 / Math.PI;
        if (rot > 90) rot -= 180;
        if (rot < -90) rot += 180;
        const pxLen = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const vertical = Math.abs(rot) > 60;
        const labelOp = clamp((r - 0.55) / 0.45, 0, 1) * fade;
        // etichetta: sulle quote corte o verticali va affiancata, non ruotata
        const nx = -Math.sin(ang), ny = Math.cos(ang);
        const side = vertical ? 1 : -1;
        const off = vertical ? 0 : 18;
        const lx = M[0] + (vertical ? 16 : nx * off * side);
        const ly = M[1] + (vertical ? 0 : ny * off * side);
        const tr = vertical || pxLen < 140 ? `translate(${lx.toFixed(1)} ${ly.toFixed(1)})` : `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${rot.toFixed(1)})`;
        const anchor = vertical ? 'start' : 'middle';
        out += `
          <g class="pd" style="opacity:${fade.toFixed(3)}">
            <path class="pd-ext" d="${ext(EA, A)} ${ext(EB, B)}" style="opacity:${r.toFixed(3)}"/>
            <path class="pd-line" d="M${a2[0].toFixed(1)} ${a2[1].toFixed(1)}L${b2[0].toFixed(1)} ${b2[1].toFixed(1)}"/>
            ${r > 0.98 ? `<path class="pd-tick" d="${tick(A)} ${tick(B)}"/>` : ''}
            <g transform="${tr}" style="opacity:${labelOp.toFixed(3)}">
              <text class="pd-name" text-anchor="${anchor}" y="-8">${esc(d.name)}</text>
              <text class="pd-value" text-anchor="${anchor}" y="12">${esc(d.value)}</text>
            </g>
          </g>`;
      });
      svg.innerHTML = out;
    }

    close() {
      if (this.closed) return;
      this.closed = true;
      document.removeEventListener('keydown', this._onKey);
      this.root.classList.remove('is-in');
      this.root.classList.add('is-out');
      document.body.classList.remove('pres-open');
      const root = this.root;
      setTimeout(() => {
        this.viewer.destroy();
        root.remove();
      }, reduceMotion() ? 0 : 520);
      if (this._prevFocus && this._prevFocus.focus) this._prevFocus.focus({ preventScroll: true });
      if (this.opts.onClose) this.opts.onClose();
    }
  }

  /* ------------------------------------------------------------------------
     INVITO: il render del pezzo si ingrandisce in un riquadro (non a tutta
     pagina) e chiede se avviare la presentazione 3D a schermo intero.
     ------------------------------------------------------------------------ */
  let offerEl = null;
  function closeOffer(instant) {
    if (!offerEl) return;
    const el = offerEl;
    offerEl = null;
    document.removeEventListener('keydown', el._onKey);
    el.classList.remove('is-in');
    el.classList.add('is-out');
    setTimeout(() => el.remove(), instant || reduceMotion() ? 0 : 420);
  }

  function offer(prefab, opts = {}) {
    closeOffer(true);
    const dims = (DIMS[prefab.id] || []).slice(0, 3);
    const facts = dims.length
      ? dims.map((d) => [d.name, d.value])
      : prefab.specs.slice(0, 3);
    const el = document.createElement('div');
    el.className = 'pf-offer';
    el.innerHTML = `
      <div class="pf-offer__backdrop" data-offer="close"></div>
      <div class="pf-offer__panel" role="dialog" aria-modal="true" aria-labelledby="pf-offer-title">
        <figure class="pf-offer__media">
          <img src="${esc(prefab.realisticImg)}" alt="Render ${esc(prefab.title)}" />
          <span class="pf-offer__num">${esc(prefab.num)}</span>
        </figure>
        <div class="pf-offer__body">
          <p class="pf-offer__cat">${esc(prefab.category)}</p>
          <h2 id="pf-offer-title">${esc(prefab.title)}</h2>
          <dl class="pf-offer__facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <p class="pf-offer__q">Vuoi guardare la presentazione 3D di questo pezzo?</p>
          <p class="pf-offer__note">La camera gira attorno al modello e spiega dimensioni, sezione e strati. Si può mettere in pausa o saltare in ogni momento.</p>
          <div class="pf-offer__actions">
            <button type="button" class="btn btn--red" data-offer="play">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>
              Avvia la presentazione
            </button>
            <button type="button" class="pf-offer__skip" data-offer="close">No, apri la scheda</button>
          </div>
        </div>
        <button type="button" class="pf-offer__x" data-offer="close" aria-label="Chiudi">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
      </div>`;
    document.body.appendChild(el);
    offerEl = el;
    const panel = el.querySelector('.pf-offer__panel');
    const media = el.querySelector('.pf-offer__media');

    // Ingrandimento FLIP: l'immagine parte dalla posizione del render nella pagina
    const from = opts.fromEl && opts.fromEl.getBoundingClientRect();
    if (from && from.width && !reduceMotion()) {
      const to = media.getBoundingClientRect();
      const sx = from.width / to.width, sy = from.height / to.height;
      media.style.transformOrigin = '0 0';
      media.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${sx}, ${sy})`;
      media.getBoundingClientRect();
      requestAnimationFrame(() => {
        media.style.transition = 'transform .75s cubic-bezier(.16,1,.3,1), border-radius .75s';
        media.style.transform = '';
      });
    }
    requestAnimationFrame(() => el.classList.add('is-in'));

    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-offer]');
      if (!b) return;
      if (b.dataset.offer === 'close') closeOffer();
      else if (b.dataset.offer === 'play') {
        el.classList.add('is-launch');
        setTimeout(() => {
          play(prefab, opts);
          setTimeout(() => closeOffer(true), 500);
        }, reduceMotion() ? 0 : 380);
      }
    });
    el._onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeOffer(); }
      if (e.key === 'Tab') {
        const f = [...panel.querySelectorAll('button')];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', el._onKey);
    setTimeout(() => el.querySelector('[data-offer="play"]')?.focus({ preventScroll: true }), 60);
  }

  let active = null;
  function play(prefab, opts) {
    if (active && !active.closed) active.close();
    active = new PrefabPresentation(prefab, opts);
    return active;
  }
  function stop() {
    closeOffer(true);
    if (active && !active.closed) active.close();
    active = null;
  }

  global.MorettiPresentation = { play, offer, stop, current: () => active, DIMS, hasDims: (id) => Boolean(DIMS[id] && DIMS[id].length) };
})(window);
