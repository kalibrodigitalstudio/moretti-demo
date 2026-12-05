/* ==========================================================================
   MORETTI — LA MAPPA DEL FILO ROSSO + LE OPERE COME STATUETTE (mappa.js)
   Home: il film (Blender) e, allo scorrimento successivo, le realizzazioni
   come statuette 3D su piedistallo. Frecce per cambiare, clic per aprire.
   Animazioni: GSAP + ScrollTrigger (node_modules/gsap), con prefers-reduced-motion.
   ========================================================================== */
(function (global) {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const FIRST = ['p03', 'p02', 'p24', 'p05', 'p32', 'p44', 'p66'];
  // le tappe del film (secondi), da racconto-film/blender/mappa_segmenti.json: inizio di ogni cantiere
  const FPS = 24;
  const STOPS = [
    { year: 1900, name: 'Parigi · cemento armato', t: 193 / FPS },
    { year: 1906, name: 'Weimar · legno lamellare', t: 392 / FPS },
    { year: 1926, name: 'Francoforte · prefabbricato', t: 590 / FPS },
    { year: 1928, name: 'Parigi · precompresso', t: 788 / FPS },
    { year: 1967, name: 'Erbusco · nasce Moretti', t: 1046 / FPS },
    { year: 1984, name: 'Erbusco · lamellare Moretti', t: 1250 / FPS },
    { year: 2027, name: 'Erbusco · verso Futura', t: 1478 / FPS }
  ];

  // il contatore delle date (fotogramma, anno), da mappa_segmenti.json: il suono scatta a ogni anno che passa
  const KNOTS = [[1,1824],[110,1900],[163,1900],[189,1900],[362,1900],[388,1906],[560,1906],[586,1926],[758,1926],[784,1928],[1016,1928],[1042,1967],[1178,1967],[1224,1984],[1382,1984],[1452,2027],[1586,2027]].map(([f, y]) => [f / FPS, y]);
  const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  function yearAt(t) {
    let y = KNOTS[0][1];
    for (let i = 1; i < KNOTS.length; i++) {
      const [ta, ya] = KNOTS[i - 1], [tb, yb] = KNOTS[i];
      if (t >= ta) y = t >= tb ? yb : ya + (yb - ya) * sm((t - ta) / Math.max(1e-3, tb - ta));
    }
    return y;
  }

  function order(projects) {
    const first = FIRST.map((id) => projects.find((p) => p.id === id)).filter(Boolean);
    return first.concat(projects.filter((p) => !FIRST.includes(p.id) && p.glb));
  }

  function sectionHTML(projects, opts = {}) {
    const total = projects.length;
    const slot = (k, cls) => `
          <figure class="statue__item ${cls}" data-slot="${k}">
            <div class="statue__light" aria-hidden="true"></div>
            <canvas class="statue__canvas" aria-hidden="${k === 0 ? 'false' : 'true'}"></canvas>
            <div class="statue__plinth" aria-hidden="true"><i></i></div>
          </figure>`;
    const rail = STOPS.map((s, i) => `
              <li><button type="button" class="mfilm__stop" data-t="${s.t}" aria-label="Vai al ${s.year}: ${esc(s.name)}">
                <span class="mfilm__stop-yr">${s.year}</span><span class="mfilm__stop-nm">${esc(s.name)}</span>
              </button></li>`).join('');
    return `
${opts.film === false ? (opts.replace || '') : `      <section class="mfilm" id="racconto" aria-label="Il film: la mappa del filo rosso, dal 1900 a Moretti">
        <div class="mfilm__pin">
          <video class="mfilm__vid" src="assets/racconto/mappa/la-mappa-scrub.mp4?v=ai2" poster="assets/racconto/mappa/poster.jpg?v=ai2"
            muted playsinline preload="auto" disablepictureinpicture aria-hidden="true"></video>
          <div class="mfilm__shade" aria-hidden="true"></div>
          <div class="mfilm__open">
            <p class="mfilm__kicker">Il film · 1900 → 2027</p>
            <h2 class="mfilm__h">La mappa del <em>filo rosso</em></h2>
            <p class="mfilm__lead">Parigi, Weimar, Francoforte, poi Erbusco: le invenzioni che hanno cambiato il cantiere, una dopo l’altra, fino alla Moretti.</p>
            <div class="mfilm__acts">
              <button type="button" class="mfilm__watch" data-watch><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><span>Guarda il film con l’audio</span><small>1:14</small></button>
              <p class="mfilm__hint"><span class="mfilm__wheel" aria-hidden="true"><i></i></span>Uno scroll, una data</p>
            </div>
          </div>
          <a class="mfilm__skip" href="#opere-statuette" data-skip-film>Salta il film <b aria-hidden="true">→</b></a>
          <button type="button" class="mfilm__sound" aria-pressed="false" aria-label="Attiva il suono del film">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path class="mfilm__spk" d="M4 9h4l5-4v14l-5-4H4z"/><path class="mfilm__wave" d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11"/><path class="mfilm__mute" d="M16 9l5 6M21 9l-5 6"/></svg>
            <span>Suono</span>
          </button>
          <nav class="mfilm__rail" aria-label="Le tappe del film"><ol>${rail}
          </ol><span class="mfilm__bar" aria-hidden="true"><i></i></span></nav>
          <button type="button" class="mfilm__watch mfilm__rewatch" data-watch><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><span>Riguarda il film con l’audio</span></button>
          <a class="mfilm__next" href="#opere-statuette" data-scroll-statue>
            <span class="mfilm__wheel" aria-hidden="true"><i></i></span>Le opere costruite
          </a>
        </div>
        <dialog class="mfilm__theater" aria-label="La mappa del filo rosso, il film con l’audio">
          <button type="button" class="mfilm__close" aria-label="Chiudi il film"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          <video class="mfilm__full" controls playsinline preload="none" poster="assets/racconto/mappa/poster.jpg?v=ai2"
            src="assets/racconto/mappa/la-mappa-film.mp4?v=ai2"></video>
        </dialog>
      </section>`}

      <section class="statue" id="opere-statuette" aria-label="Le realizzazioni Moretti">
        <div class="wrap statue__head">
          <p class="statue__kicker">Capitolo I · Le opere</p>
          <h2 class="h2">Ogni opera, <em class="h-em">una statuetta</em></h2>
          <p class="lead">Le ${total} realizzazioni ricostruite in 3D. Gira la statuetta trascinandola, cambia opera con le frecce, aprila con un clic.</p>
        </div>
        <div class="statue__stage">
          <button type="button" class="statue__arrow statue__arrow--prev" data-dir="-1" aria-label="Opera precedente">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
          </button>
          <div class="statue__row">${slot(-1, 'statue__item--side statue__item--l')}${slot(0, 'statue__item--main')}${slot(1, 'statue__item--side statue__item--r')}
          </div>
          <button type="button" class="statue__arrow statue__arrow--next" data-dir="1" aria-label="Opera successiva">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
          </button>
        </div>
        <div class="wrap statue__info" aria-live="polite">
          <p class="statue__count"><b class="statue__n">01</b> / ${pad(total)}</p>
          <p class="statue__loc"></p>
          <h3 class="statue__title"></h3>
          <p class="statue__metrics"></p>
          <div class="statue__actions">
            <a class="btn btn--red statue__open" href="#/realizzazioni">Apri l’opera →</a>
            <a class="statue__all" href="#/realizzazioni">Tutte le ${total} realizzazioni →</a>
          </div>
        </div>
      </section>`;
  }

  function init(root, ctx) {
    const { BlenderGLBViewer } = ctx;
    const list = order(ctx.projects);
    const film = root.querySelector('.mfilm');
    const sec = root.querySelector('.statue');
    if (!sec || !list.length) return () => {};
    const hasFilm = Boolean(film);
    let filmCleanup = () => {};
    const gsap = global.gsap;
    const ST = global.ScrollTrigger;
    const reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const anim = Boolean(gsap && !reduce);
    const off = [];
    const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); off.push(() => el.removeEventListener(ev, fn, opt)); };

    if (hasFilm) {
    /* ---- il film a scorrimento: lo scroll fa avanzare (e tornare indietro) il film ---- */
    const vid = film.querySelector('.mfilm__vid');
    const stops = [...film.querySelectorAll('.mfilm__stop')];
    const barFill = film.querySelector('.mfilm__bar i');
    let dur = 0;
    let target = 0;
    let shown = 0;
    let raf = 0;
    const span = () => Math.max(1, film.offsetHeight - global.innerHeight);
    const topOf = () => film.getBoundingClientRect().top + global.scrollY;
    const progress = () => Math.min(1, Math.max(0, (global.scrollY - topOf()) / span()));

    function paint() {
      raf = 0;
      if (!dur) return;
      shown += (target - shown) * (reduce ? 1 : 0.22);
      if (Math.abs(target - shown) < 0.004) shown = target;
      if (!vid.seeking && Math.abs(vid.currentTime - shown) > 1 / 60) vid.currentTime = shown;
      const p = shown / dur;
      film.style.setProperty('--p', p.toFixed(4));
      film.classList.toggle('is-started', p > 0.015);
      film.classList.toggle('is-done', p > 0.985);
      if (barFill) barFill.style.transform = `scaleY(${p})`;
      let cur = -1;
      STOPS.forEach((s, i) => { if (shown >= s.t - 0.5) cur = i; });
      stops.forEach((b, i) => { b.classList.toggle('is-on', i === cur); b.classList.toggle('is-past', i < cur); });
      sound.update(shown);
      if (shown !== target || vid.seeking) raf = requestAnimationFrame(paint);
    }
    const kick = () => { if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };

    /* ---- il suono: un contarotoli meccanico (uno scatto per anno), l'aria quando la camera corre,
       un colpo profondo e una campana calda quando nasce la costruzione. Web Audio, nessun file;
       parte solo dal pulsante "Suono" (e chi l'aveva acceso lo ritrova al primo gesto). ---- */
    const soundBtn = film.querySelector('.mfilm__sound');
    const SOUND_KEY = 'moretti-film-suono';
    const sound = {
      ctx: null, on: false, last: null, lastNow: 0,
      init() {
        if (this.ctx) return this.ctx;
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        const ctx = new AC();
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16; comp.ratio.value = 3;
        const master = ctx.createGain(); master.gain.value = 0.9;
        comp.connect(master).connect(ctx.destination);
        const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
        const wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
        const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 0.8; band.frequency.value = 400;
        const wg = ctx.createGain(); wg.gain.value = 0;
        wind.connect(band).connect(wg).connect(comp); wind.start();
        Object.assign(this, { ctx, out: comp, noise: buf, band, wg });
        return ctx;
      },
      env(g, t, peak, a, d) {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + a);
        g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
      },
      tone(f0, f1, t, peak, d, type = 'sine') {
        const o = this.ctx.createOscillator(); o.type = type;
        o.frequency.setValueAtTime(f0, t);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d);
        const g = this.ctx.createGain(); this.env(g, t, peak, 0.002, d);
        o.connect(g).connect(this.out); o.start(t); o.stop(t + d + 0.05);
      },
      click(t, vol, heavy) {
        // lo schiocco della rotella: rumore secco filtrato, poi il corpo di plastica e metallo
        const n = this.ctx.createBufferSource(); n.buffer = this.noise;
        const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200;
        const g = this.ctx.createGain(); this.env(g, t, vol * 0.9, 0.0008, 0.006);
        n.connect(hp).connect(g).connect(this.out); n.start(t, Math.random() * 1.5, 0.03);
        const j = 0.96 + Math.random() * 0.08;
        this.tone(1250 * j, 1250 * j, t, vol * 0.32, 0.03);
        this.tone(520 * j, 520 * j, t, vol * 0.22, 0.045);
        if (heavy) { this.tone(210, 150, t, vol * 0.6, 0.08); this.tone(760, 760, t, vol * 0.2, 0.06); }
      },
      arrive(t) {
        this.tone(95, 48, t, 0.55, 0.7);
        [[523.25, 0.13, 2.4], [784.0, 0.06, 1.9], [1046.5, 0.05, 1.3]].forEach(([f, v, d]) => {
          const o = this.ctx.createOscillator(); o.frequency.value = f;
          const g = this.ctx.createGain(); this.env(g, t + 0.02, v, 0.008, d);
          o.connect(g).connect(this.out); o.start(t); o.stop(t + d + 0.1);
        });
      },
      update(t) {
        const nowMs = performance.now();
        const prev = this.last;
        const dtMs = Math.max(8, nowMs - (this.lastNow || nowMs));
        this.last = t; this.lastNow = nowMs;
        if (!this.on || !this.ctx || prev == null) return;
        const now = this.ctx.currentTime;
        const speed = Math.abs(t - prev) / (dtMs / 1000);             // secondi di film al secondo
        const sp = Math.min(1, speed / 3);
        this.band.frequency.setTargetAtTime(380 + 2600 * sp, now, 0.06);
        this.wg.gain.setTargetAtTime(0.16 * Math.pow(sp, 1.4), now, 0.08);
        if (t === prev) return;
        const y0 = yearAt(prev), y1 = yearAt(t);
        const lo = Math.min(y0, y1), hi = Math.max(y0, y1);
        const first = Math.floor(lo) + 1, last = Math.floor(hi);
        const n = Math.max(0, last - first + 1);
        const rate = Math.abs(y1 - y0) / (dtMs / 1000);               // anni al secondo
        const vol = 0.42 * Math.min(1, 3.2 / Math.sqrt(Math.max(rate, 1)));
        for (let k = 0; k < Math.min(n, 30); k++) {
          const yr = y1 > y0 ? first + k : last - k;
          this.click(now + 0.005 + (k / Math.max(1, n)) * (dtMs / 1000), vol, yr % 10 === 0);
        }
        if (t > prev) STOPS.forEach((s) => { if (prev < s.t && t >= s.t) this.arrive(now + 0.01); });
      }
    };
    function setSound(onv, remember = true) {
      if (onv) {
        const ctx = sound.init();
        if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        sound.on = true; sound.last = shown;
      } else {
        sound.on = false;
        if (sound.ctx) { sound.wg.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.05); sound.ctx.suspend(); }
      }
      soundBtn.setAttribute('aria-pressed', String(onv));
      soundBtn.setAttribute('aria-label', onv ? 'Disattiva il suono del film' : 'Attiva il suono del film');
      if (remember) { try { localStorage.setItem(SOUND_KEY, onv ? '1' : '0'); } catch (e) { /* niente storage */ } }
    }
    if (soundBtn) {
      on(soundBtn, 'click', () => setSound(soundBtn.getAttribute('aria-pressed') !== 'true'));
      let want = false;
      try { want = localStorage.getItem(SOUND_KEY) === '1'; } catch (e) { /* niente storage */ }
      const resume = (e) => {
        if (!want || sound.on || (e.target && e.target.closest && e.target.closest('.mfilm__sound'))) return;
        setSound(true, false);
      };
      on(global, 'pointerdown', resume, { passive: true });
      on(global, 'keydown', resume);
    }
    /* ---- il film intero con l'audio (voce, suoni, musica) in una sala buia ---- */
    const theater = film.querySelector('.mfilm__theater');
    const full = theater && theater.querySelector('.mfilm__full');
    let soundWas = false;
    function openTheater() {
      if (!theater || theater.open) return;
      soundWas = sound.on;
      if (sound.on) setSound(false, false);              // niente scatti del contatore sopra la voce
      if (theater.showModal) theater.showModal(); else theater.setAttribute('open', '');
      document.documentElement.classList.add('is-theater');
      if (anim) gsap.fromTo(theater, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
      if (anim) gsap.fromTo(full, { scale: 0.96 }, { scale: 1, duration: 0.7, ease: 'power3.out' });
      full.currentTime = 0;
      const pr = full.play();
      if (pr && pr.catch) pr.catch(() => { /* il visitatore preme play */ });
    }
    function closeTheater() {
      if (!theater || !theater.open) return;
      full.pause();
      const done = () => {
        if (theater.close) theater.close(); else theater.removeAttribute('open');
        document.documentElement.classList.remove('is-theater');
        if (soundWas) setSound(true, false);
      };
      if (anim) gsap.to(theater, { opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: done }); else done();
    }
    film.querySelectorAll('[data-watch]').forEach((b) => on(b, 'click', openTheater));
    if (theater) {
      on(theater.querySelector('.mfilm__close'), 'click', closeTheater);
      on(theater, 'cancel', (e) => { e.preventDefault(); closeTheater(); });   // Esc
      on(theater, 'click', (e) => { if (e.target === theater) closeTheater(); });
      on(full, 'ended', () => setTimeout(closeTheater, 1200));
    }

    function onScroll() { target = progress() * dur; kick(); }
    function ready() {
      dur = vid.duration || 74.4;
      vid.pause();
      onScroll();
    }
    if (vid.readyState >= 1) ready(); else on(vid, 'loadedmetadata', ready);
    on(vid, 'seeked', kick);
    on(global, 'scroll', onScroll, { passive: true });
    on(global, 'resize', onScroll);

    const scrollToY = (y) => global.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    const jumpY = (y) => global.scrollTo({ top: y, behavior: 'instant' });
    const yAt = (t) => topOf() + (t / (dur || 74.4)) * span();

    /* ---- uno scroll = una data: il film corre da una tappa all'altra, senza saltare niente ---- */
    const SPEED = 1.6;                       // il tratto tra due date scorre a 1,6× la velocità reale
    let playing = 0;
    let lockUntil = 0;
    const anchors = () => [0, ...STOPS.map((s) => s.t), dur];
    const curT = () => progress() * dur;
    function pinned() {
      const r = film.getBoundingClientRect();
      return r.top <= 1 && r.bottom >= global.innerHeight - 1;
    }
    function stopPlay() {
      if (playing) cancelAnimationFrame(playing);
      playing = 0;
      film.classList.remove('is-playing');
    }
    function playTo(t1) {
      stopPlay();
      const t0 = curT();
      const y0 = global.scrollY;
      const y1 = yAt(t1);
      const ms = Math.max(350, (Math.abs(t1 - t0) / SPEED) * 1000);
      const start = performance.now();
      film.classList.add('is-playing');
      const step = (now) => {
        const u = Math.min(1, (now - start) / ms);
        jumpY(y0 + (y1 - y0) * u);
        if (u < 1) playing = requestAnimationFrame(step);
        else { stopPlay(); lockUntil = performance.now() + 450; }   // assorbe l'inerzia del trackpad
      };
      playing = requestAnimationFrame(step);
    }
    // dir: +1 avanti, -1 indietro. Restituisce true se il gesto è del film (e va bloccato lo scroll normale)
    function gesture(dir, fire) {
      if (!dur || !pinned()) return false;
      const t = curT();
      if (dir > 0 && t >= dur - 0.25) return false;   // finito: si prosegue verso le opere
      if (dir < 0 && t <= 0.25) return false;          // all'inizio: si torna su
      if (fire && !playing && performance.now() >= lockUntil) {
        const a = anchors();
        const next = dir > 0 ? a.find((x) => x > t + 0.3) : [...a].reverse().find((x) => x < t - 0.3);
        if (next !== undefined) playTo(next);
      }
      return true;
    }
    on(global, 'wheel', (e) => {
      if (Math.abs(e.deltaY) < 2 || e.ctrlKey) return;
      if (gesture(Math.sign(e.deltaY), true)) e.preventDefault();
    }, { passive: false });
    let ty = null;
    let fired = false;
    on(global, 'touchstart', (e) => { ty = e.touches[0].clientY; fired = false; }, { passive: true });
    on(global, 'touchmove', (e) => {
      if (ty == null) return;
      const dy = ty - e.touches[0].clientY;
      if (Math.abs(dy) < 6) return;
      const fire = !fired && Math.abs(dy) > 36;
      if (gesture(Math.sign(dy), fire)) { e.preventDefault(); if (fire) fired = true; }
    }, { passive: false });
    on(global, 'touchend', () => { ty = null; }, { passive: true });
    on(global, 'keydown', (e) => {
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
      if (dir && gesture(e.shiftKey && e.key === ' ' ? -1 : dir, true)) e.preventDefault();
    });

    stops.forEach((b) => on(b, 'click', () => {
      stopPlay();
      jumpY(yAt(Number(b.dataset.t)) + 2);
    }));
    film.querySelectorAll('[data-scroll-statue], [data-skip-film]').forEach((a) => on(a, 'click', (e) => {
      e.preventDefault();
      stopPlay();
      jumpY(sec.getBoundingClientRect().top + global.scrollY);   // salto diretto: non fa scorrere il film
    }));
    // i link della prima schermata (strip delle epoche) portano all'inizio del film
    root.querySelectorAll('[data-jump]').forEach((a) => on(a, 'click', (e) => {
      e.preventDefault();
      scrollToY(topOf());
    }));
    filmCleanup = () => {
      if (raf) cancelAnimationFrame(raf);
      stopPlay();
      vid.pause();
      if (sound.ctx) sound.ctx.close();
      if (full) full.pause();
      if (theater && theater.open && theater.close) theater.close();
      document.documentElement.classList.remove('is-theater');
    };
    }
    const io = { disconnect() {} };

    /* ---- le statuette ---- */
    const items = [...sec.querySelectorAll('.statue__item')];
    const info = sec.querySelector('.statue__info');
    const el = (s) => info.querySelector(s);
    let idx = 0;
    let viewers = null;
    let busy = false;
    const at = (k) => list[(idx + k + list.length) % list.length];

    function fillInfo() {
      const p = at(0);
      el('.statue__n').textContent = pad(idx + 1);
      el('.statue__loc').textContent = p.location || '';
      el('.statue__title').textContent = p.title;
      el('.statue__metrics').textContent = p.metrics || '';
      el('.statue__open').setAttribute('href', `#/opera/${p.id}`);
      el('.statue__open').setAttribute('aria-label', `Apri l’opera ${p.title}`);
      items[1].querySelector('canvas').setAttribute('aria-label', `Statuetta 3D: ${p.title}`);
    }

    function loadAll() {
      items.forEach((it) => {
        const k = Number(it.dataset.slot);
        viewers[k + 1].loadModel(at(k).glb);
      });
    }

    function makeViewers() {
      if (viewers) return;
      viewers = items.map((it) => {
        const k = Number(it.dataset.slot);
        return new BlenderGLBViewer(it.querySelector('canvas'), null, {
          autoRotate: true,
          yaw: k === 0 ? 0.64 : 0.64 + k * 0.9,
          pitch: 0.3,
          freePitch: false
        });
      });
      loadAll();
    }

    function go(dir) {
      if (busy) return;
      busy = true;
      idx = (idx + dir + list.length) % list.length;
      const done = () => { busy = false; };
      if (!anim) {
        fillInfo();
        if (viewers) loadAll();
        done();
        return;
      }
      const row = sec.querySelector('.statue__row');
      gsap.timeline({ onComplete: done })
        .to(row, { xPercent: -dir * 6, autoAlpha: 0, duration: 0.28, ease: 'power2.in' })
        .to(info.children, { y: -10, autoAlpha: 0, duration: 0.2, stagger: 0.02 }, 0)
        .add(() => { fillInfo(); if (viewers) loadAll(); })
        .set(row, { xPercent: dir * 6 })
        .to(row, { xPercent: 0, autoAlpha: 1, duration: 0.55, ease: 'power3.out' })
        .fromTo(info.children, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.04, ease: 'power2.out' }, '<0.05');
    }

    sec.querySelectorAll('[data-dir]').forEach((b) => on(b, 'click', () => go(Number(b.dataset.dir))));
    on(sec, 'keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });
    sec.tabIndex = -1;

    // clic (senza trascinare): la statuetta centrale apre l'opera, quelle laterali diventano la centrale
    items.forEach((it) => {
      let x0 = 0, y0 = 0;
      on(it, 'pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
      on(it, 'click', (e) => {
        if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6) return;
        const k = Number(it.dataset.slot);
        if (k === 0) global.location.hash = `#/opera/${at(0).id}`;
        else go(k);
      });
    });

    fillInfo();
    const near = new IntersectionObserver((ents) => {
      if (ents.some((e) => e.isIntersecting)) { makeViewers(); near.disconnect(); }
    }, { rootMargin: '400px 0px' });
    near.observe(sec);

    /* ---- entrate con lo scorrimento ---- */
    let mm = null;
    if (anim && ST) {
      gsap.registerPlugin(ST);
      mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (hasFilm) gsap.from(film.querySelectorAll('.mfilm__open > *'), {
          y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out',
          scrollTrigger: { trigger: film, start: 'top 70%' }
        });
        if (hasFilm) gsap.from(film.querySelectorAll('.mfilm__rail li'), {
          x: 20, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power2.out',
          scrollTrigger: { trigger: film, start: 'top 40%' }
        });
        gsap.from(sec.querySelectorAll('.statue__head > *'), {
          y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
          scrollTrigger: { trigger: sec, start: 'top 75%' }
        });
        // le statuette salgono sui piedistalli una dopo l'altra
        gsap.fromTo(items, { y: 120, opacity: 0 }, {
          y: 0,
          opacity: (i, t) => (t.classList.contains('statue__item--side') ? 0.55 : 1),
          duration: 1.1, stagger: { each: 0.14, from: 'center' }, ease: 'power3.out',
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: sec.querySelector('.statue__stage'), start: 'top 80%' }
        });
        gsap.from([...sec.querySelectorAll('.statue__arrow'), ...info.children], {
          y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power2.out',
          scrollTrigger: { trigger: info, start: 'top 92%' }
        });
      });
      requestAnimationFrame(() => ST.refresh());
    }

    return () => {
      off.forEach((f) => f());
      io.disconnect();
      near.disconnect();
      if (mm) mm.revert();
      if (viewers) viewers.forEach((v) => v.destroy());
      viewers = null;
      filmCleanup();
    };
  }

  global.MorettiMappa = { sectionHTML, init };
})(window);
