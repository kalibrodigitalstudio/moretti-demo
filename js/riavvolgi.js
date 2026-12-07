/* ==========================================================================
   RIAVVOLGI — Cantina Petra al contrario (apertura della home)
   432 fotogrammi renderizzati in Blender (racconto-film/home-riavvolgi),
   guidati dallo scorrimento con GSAP ScrollTrigger e disegnati su canvas.
   1 = Petra finita · 231-362 il viaggio accelerato fino alla sede di Erbusco ·
   432 = la volta torna disegno.
   ========================================================================== */
(function (global) {
  'use strict';

  const N = 432;
  const BASE = 'assets/riavvolgi/';

  // capitoli, in fotogrammi (stessi tempi della scena Blender)
  const CHAPTERS = [
    { a: 1,   b: 40,  step: 'L’opera', tag: 'Suvereto · Toscana', title: 'Cantina <em>Petra.</em>', text: 'Un cilindro di pietra Ø 42 m tagliato da una scalinata. Proviamo a riavvolgere il nastro.' },
    { a: 44,  b: 74,  step: 'Il sistema', tag: 'Sopra e sotto il vigneto', title: 'Tutto è <em>Moretti.</em>', text: 'Il cilindro, le ali porticate, le coperture, la barricaia sotto terra: un unico edificio, progettato, prodotto e costruito da Moretti.' },
    { a: 78,  b: 128, step: 'Il kit', tag: 'L’esploso', title: 'Un edificio, <em>pensato intero.</em>', text: 'Pietra, lamellare, piastre, pilastri, volte: centinaia di parti pensate insieme, per consegnare un edificio finito.' },
    { a: 136, b: 198, step: 'La posa', tag: 'Il cantiere Moretti', title: 'Un cantiere che <em>si monta.</em>', text: 'Niente getti sul posto: le parti arrivano finite, l’autogrù le posa e l’edificio cresce in pochi giorni.' },
    { a: 202, b: 234, step: 'Il viaggio', tag: 'Il viaggio', title: 'Tutto parte <em>da Erbusco.</em>', text: 'Seguiamo un carico a ritroso: da Suvereto fino a casa Moretti, in Franciacorta.' },
    { a: 368, b: 392, step: 'La fabbrica', tag: 'Stabilimento di Erbusco', title: 'Prodotto <em>in fabbrica.</em>', text: 'Volte, travi, pilastri: ogni parte dell’edificio nasce nei casseri di Erbusco, in mano a persone che fanno questo mestiere da generazioni.' },
    { a: 395, b: 416, step: 'La qualità', tag: 'Controllo e garanzia', title: 'Qualità <em>garantita.</em>', text: 'Ogni parte viene controllata prima di uscire dallo stabilimento. E un solo responsabile, dal progetto al montaggio: è questa la nostra garanzia.' },
    { a: 419, b: 432, step: 'Il progetto', tag: 'Dal 1967', title: 'Ogni opera <em>nasce qui.</em>', text: '', end: true },
  ];
  // durante il viaggio: cosa fa la differenza (dati dalle pagine Storia e Prefabbricati)
  const FACTS = [
    { a: 238, b: 264, title: 'Chiavi <em>in mano.</em>', text: 'Progetto, produzione e cantiere restano in casa Moretti: un solo interlocutore dall’idea all’edificio finito.' },
    { a: 266, b: 292, title: 'Due <em>stabilimenti.</em>', text: 'Erbusco (BS) e Balocco (VC), con doppia marcatura CE di stabilimento: CPR 0482 e CPR 0483.' },
    { a: 294, b: 322, title: 'Su misura <em>per ogni opera.</em>', text: 'Casseri speciali su disegno, volte per cantine dal 1978, legno lamellare prodotto a Erbusco dal 1984.' },
    { a: 324, b: 360, title: 'Cantieri <em>off-site.</em>', text: 'In cantiere si monta e basta: tempi certi, meno polvere, basso impatto. Cinque dichiarazioni ambientali di prodotto.' },
  ];
  // street view: dove siamo lungo la strada (fotogrammi del viaggio)
  const PLACES = [
    { a: 231, b: 257, name: 'Val di Cornia', sub: 'Suvereto · Toscana' },
    { a: 258, b: 296, name: 'Autostrada', sub: 'Direzione Milano' },
    { a: 297, b: 314, name: 'Uscita Rovato', sub: 'Erbusco · Franciacorta' },
    { a: 315, b: 338, name: 'Franciacorta', sub: 'Erbusco (BS)' },
    { a: 339, b: 362, name: 'Moretti', sub: 'Via Gandhi 9 · Erbusco' },
  ];
  const TRIP = { a: 231, b: 357 };
  const PIECE = [{ a: 56, b: 199 }];
  const QUAL = { a: 397, b: 416 };     // scheda qualità e certificazioni (dati della pagina Storia & Azienda)   // scheda "edificio chiavi in mano" (non durante il viaggio)
  const MAP = { a: 200, b: 362 };      // mappa del viaggio

  function sectionHTML() {
    const caps = CHAPTERS.map((c, i) => `
        <article class="rw__cap${c.end ? ' rw__cap--end' : ''}" data-i="${i}" aria-hidden="true">
          <p class="rw__tag"><span>${String(i + 1).padStart(2, '0')}</span>${c.tag}</p>
          <h2 class="rw__title">${c.title}</h2>
          ${c.text ? `<p class="rw__text">${c.text}</p>` : ''}
          ${c.end ? `<div class="rw__cta">
            <a class="btn btn--red" href="#/realizzazioni">Scopri le nostre opere</a>
            <button type="button" class="rw__replay" data-rw-replay><span aria-hidden="true">▶▶</span> Ricostruisci Petra</button>
            <a class="rw__link" href="#/opera/p03">La scheda di Petra →</a>
          </div>` : ''}
        </article>`).join('') + FACTS.map((c, i) => `
        <article class="rw__cap rw__cap--fact" data-f="${i}" aria-hidden="true">
          <p class="rw__tag"><span>${i + 1}/${FACTS.length}</span>Cosa fa la differenza</p>
          <h2 class="rw__title">${c.title}</h2>
          <p class="rw__text">${c.text}</p>
        </article>`).join('');
    const ticks = CHAPTERS.map((c, i) => `<li style="--p:${((c.a - 1) / (N - 1)).toFixed(4)}" data-i="${i}"><span><b>${String(i + 1).padStart(2, '0')}</b> ${c.step}</span></li>`).join('');
    return `
      <section class="rw" id="racconto" aria-label="Cantina Petra al contrario: dal risultato finale al cantiere, poi in viaggio fino alla sede e alla fabbrica Moretti di Erbusco">
        <div class="rw__pin">
          <canvas class="rw__canvas" aria-hidden="true"></canvas>
          <div class="rw__shade" aria-hidden="true"></div>

          <!-- copertina: la foto vera di Petra; scorrendo si scioglie nel primo fotogramma del film -->
          <div class="rw__cover" aria-hidden="true">
            <img class="rw__cover-img" src="assets/images/winery-petra.jpg" alt="" decoding="async" fetchpriority="high" />
            <div class="rw__cover-shade"></div>
          </div>
          <div class="rw__intro">
            <div class="rw__brand">
              <canvas class="rw__logo" role="img" aria-label="Marchio Moretti"></canvas>
              <p class="rw__word" aria-label="Moretti — Building on human values"><b aria-hidden="true">${'MORETTI'.split('').map((l, k) => `<span style="--k:${k}">${l}</span>`).join('')}</b><small aria-hidden="true">Building on human values</small></p>
            </div>
            <p class="rw__eyebrow">Erbusco, dal 1967 · Cantina Petra, Suvereto</p>
            <h1 class="rw__h1">Costruiamo su <em>valori umani.</em></h1>
            <p class="rw__lead">Questa è Petra, finita. Scorri e riavvolgiamo il nastro: il cantiere, il viaggio fino a Erbusco, la fabbrica dove ogni parte è nata.</p>
            <div class="rw__acts">
              <button type="button" class="btn btn--red" data-rw-start>Riavvolgi il film</button>
              <a class="rw__link" href="#/realizzazioni">Vai alle opere →</a>
            </div>
          </div>

          <div class="rw__tape" aria-hidden="true">
            <span class="rw__rew">◀◀</span><span class="rw__rew-l">Riavvolgi</span>
            <span class="rw__tc">00:00:00</span>
          </div>

          <div class="rw__caps" aria-live="polite">${caps}
          </div>

          <div class="rw__sv" aria-hidden="true">
            <svg class="rw__sv-pin" viewBox="0 0 24 24"><path d="M12 22s7-7.2 7-12.5A7 7 0 0 0 5 9.5C5 14.8 12 22 12 22z"/><circle cx="12" cy="9.5" r="2.6"/></svg>
            <div><p class="rw__sv-name">Val di Cornia</p><p class="rw__sv-sub">Suvereto · Toscana</p></div>
            <span class="rw__sv-ff"><b>▶▶</b> accelerato</span>
            <i class="rw__sv-bar"><i></i></i>
          </div>

          <aside class="rw__piece" aria-hidden="true">
            <svg class="rw__piece-ico" viewBox="0 0 60 60"><path d="M18 48V18M42 48V18M18 18a12 4 0 0 1 24 0M18 48a12 4 0 0 0 24 0M27 14L27 52M33 14L33 52M4 48V36H18M56 48V36H42M2 52H58"/></svg>
            <div>
              <p class="rw__piece-k">Tutto Moretti</p>
              <p class="rw__piece-t">L’edificio, chiavi in mano</p>
              <dl class="rw__piece-d">
                <div><dt>Superficie</dt><dd>8.000 m²</dd></div>
                <div><dt>Cilindro</dt><dd>Ø 42 × 25 m</dd></div>
                <div><dt>Cantina</dt><dd>maglia 6 × 6 m</dd></div>
              </dl>
            </div>
          </aside>

          <aside class="rw__piece rw__piece--q" aria-hidden="true">
            <svg class="rw__piece-ico" viewBox="0 0 60 60"><path d="M30 4L52 12V28C52 42 42 52 30 56C18 52 8 42 8 28V12Z M19 30L27 38L42 22"/></svg>
            <div>
              <p class="rw__piece-k">Controllo qualità</p>
              <p class="rw__piece-t">Certificato in stabilimento</p>
              <dl class="rw__piece-d">
                <div><dt>Qualità</dt><dd>UNI EN ISO 9001</dd></div>
                <div><dt>Sicurezza</dt><dd>ISO 45001</dd></div>
                <div><dt>Marcatura</dt><dd>CE 0482</dd></div>
              </dl>
            </div>
          </aside>

          <div class="rw__map" aria-hidden="true">
            <svg viewBox="0 0 320 380">
              <path class="rw__map-grid" d="M0 95H320M0 190H320M0 285H320M80 0V380M160 0V380M240 0V380"/>
              <path class="rw__map-route" d="M110 330 C 92 280, 70 235, 98 190 S 170 120, 196 64"/>
              <circle class="rw__map-dot" cx="110" cy="330" r="5"/>
              <circle class="rw__map-dot rw__map-dot--end" cx="196" cy="64" r="6"/>
            </svg>
            <p class="rw__map-a">Suvereto <small>LI · il cantiere</small></p>
            <p class="rw__map-b">Erbusco <small>BS · lo stabilimento</small></p>
          </div>

          <div class="rw__plan" aria-hidden="true">
            <svg viewBox="0 0 200 200">
              <path class="rw__plan-l" d="M100 22V196M20 90H180"/>
              <path class="rw__plan-a" d="M140 90A40 40 0 1 1 60 90A40 40 0 1 1 140 90ZM93 52V128M107 52V128M14 80H58V102H14ZM142 80H186V102H142ZM112 140H172V176H112ZM124 140V176M136 140V176M148 140V176M160 140V176M112 152H172M112 164H172"/>
              <path class="rw__plan-v" d="M112 140l12 12M124 140l-12 12M112 152l12 12M124 152l-12 12M112 164l12 12M124 164l-12 12M124 140l12 12M136 140l-12 12M124 152l12 12M136 152l-12 12M124 164l12 12M136 164l-12 12M136 140l12 12M148 140l-12 12M136 152l12 12M148 152l-12 12M136 164l12 12M148 164l-12 12M148 140l12 12M160 140l-12 12M148 152l12 12M160 152l-12 12M148 164l12 12M160 164l-12 12M160 140l12 12M172 140l-12 12M160 152l12 12M172 152l-12 12M160 164l12 12M172 164l-12 12"/>
              <g class="rw__plan-q"><path d="M60 192H140M60 188V196M140 188V196"/><text x="100" y="189">Ø 42 m</text></g>
              <text class="rw__plan-t" x="142" y="186">barricaia 6×6</text>
            </svg>
          </div>

          <nav class="rw__rail" aria-hidden="true"><ol>${ticks}</ol><i class="rw__rail-fill"></i></nav>
          <p class="rw__hint" aria-hidden="true"><span class="rw__wheel"><i></i></span>Scorri per riavvolgere</p>
        </div>
      </section>`;
  }

  function init(root) {
    const sec = root.querySelector('.rw');
    if (!sec || !global.gsap || !global.ScrollTrigger) return () => {};
    const gsap = global.gsap;
    gsap.registerPlugin(global.ScrollTrigger);

    const canvas = sec.querySelector('.rw__canvas');
    const ctx = canvas.getContext('2d');
    const caps = [...sec.querySelectorAll('.rw__cap')];
    const RANGES = [...CHAPTERS, ...FACTS];          // stesso ordine delle didascalie
    const sv = sec.querySelector('.rw__sv');
    const svName = sec.querySelector('.rw__sv-name');
    const svSub = sec.querySelector('.rw__sv-sub');
    const svBar = sec.querySelector('.rw__sv-bar > i');
    let svPlace = -1;
    const piece = sec.querySelector('.rw__piece:not(.rw__piece--q)');
    const qual = sec.querySelector('.rw__piece--q');
    const map = sec.querySelector('.rw__map');
    const plan = sec.querySelector('.rw__plan');
    const tc = sec.querySelector('.rw__tc');
    const fill = sec.querySelector('.rw__rail-fill');
    const ticks = [...sec.querySelectorAll('.rw__rail li')];
    const hint = sec.querySelector('.rw__hint');
    const replayBtn = sec.querySelector('[data-rw-replay]');
    const reduce = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hd0 = document.getElementById('site-header');
    sec.style.setProperty('--rw-top', (hd0 ? hd0.offsetHeight : 0) + 'px');

    // copertina: foto di Petra + logo 3D, prima che parta il film
    const COVER = 1.4;                                   // lunghezza della copertina, in schermate
    const cover = sec.querySelector('.rw__cover');
    const coverImg = sec.querySelector('.rw__cover-img');
    const intro = sec.querySelector('.rw__intro');
    const brand = sec.querySelector('.rw__brand');
    const introTxt = [...sec.querySelectorAll('.rw__eyebrow, .rw__h1, .rw__lead, .rw__acts')];
    let logo = null;
    const mountLogo = () => {
      if (logo || !alive || !global.MorettiLogo3D) return;
      try { logo = global.MorettiLogo3D.mount(sec.querySelector('.rw__logo')); } catch (e) { return; }
      logo.setProgress(coverCur);
      if (coverCur < 0.02) setTimeout(() => logo && logo.intro(), reduce ? 0 : 350);
    };
    global.addEventListener('moretti-logo3d', mountLogo);
    requestAnimationFrame(() => sec.classList.add('is-in'));
    // finita l'entrata, i testi seguono lo scorrimento senza ritardi di transizione
    const readyT = setTimeout(() => sec.classList.add('is-ready'), reduce ? 0 : 2000);
    // l'intestazione cambia altezza (font, menu, scorrimento): il film resta attaccato sotto, senza fessure
    let hdRO = null;
    if (hd0 && 'ResizeObserver' in global) {
      let lastH = hd0.offsetHeight;
      hdRO = new ResizeObserver(() => {
        const h = hd0.offsetHeight;
        if (h === lastH) return;
        lastH = h;
        sec.style.setProperty('--rw-top', h + 'px');
        global.ScrollTrigger.refresh();
      });
      hdRO.observe(hd0);
    }

    // fotogrammi: versione mobile sotto i 900 px
    const dir = BASE + (global.innerWidth < 900 ? 'm/' : 'd/');
    const frames = new Array(N + 1);
    const ready = new Uint8Array(N + 1);
    let alive = true;
    const src = (i) => `${dir}f_${String(i).padStart(4, '0')}.webp`;
    function load(i) {
      if (frames[i]) return;
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { if (!alive) return; ready[i] = 1; if (i === Math.round(cur) || !drawn) draw(true); };
      im.src = src(i);
      frames[i] = im;
    }
    // ordine di caricamento: primo, ogni 12, ogni 4, tutti
    const order = [1];
    [12, 4, 1].forEach((st) => { for (let i = 1; i <= N; i += st) order.push(i); });
    order.push(N);
    let qi = 0;
    function pump() {
      let inflight = 0;
      while (qi < order.length && inflight < 6) {
        const i = order[qi++];
        if (!frames[i]) { load(i); inflight++; }
      }
      if (qi < order.length && alive) setTimeout(pump, 120);
    }
    pump();

    // canvas a tutto schermo, immagine in "cover"
    let W = 0, H = 0, drawn = false, lastDrawn = -1;
    function resize() {
      const hd = document.getElementById('site-header');
      sec.style.setProperty('--rw-top', (hd ? hd.offsetHeight : 0) + 'px');
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      W = canvas.width = Math.round(r.width * dpr);
      H = canvas.height = Math.round(r.height * dpr);
      draw(true);
    }
    function nearest(i) {
      if (ready[i]) return i;
      for (let d = 1; d < N; d++) {
        if (i - d >= 1 && ready[i - d]) return i - d;
        if (i + d <= N && ready[i + d]) return i + d;
      }
      return 0;
    }
    function draw(force) {
      const i = nearest(Math.max(1, Math.min(N, Math.round(cur))));
      if (!i || (!force && i === lastDrawn)) return;
      const im = frames[i];
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      lastDrawn = i; drawn = true;
    }

    // stato in base al fotogramma
    let cur = 1, target = 1, activeCap = -1;
    const inRange = (f, r) => f >= r.a && f <= r.b;
    function setFrame(f) {
      cur = f;
      draw(false);
      const fi = Math.round(f);
      const ci = RANGES.findIndex((c) => fi >= c.a && fi <= c.b);
      let ri = 0;
      CHAPTERS.forEach((c, k) => { if (fi >= c.a - 4) ri = k; });
      if (ci !== activeCap) {
        caps.forEach((el, k) => {
          const on = k === ci;
          el.classList.toggle('is-on', on);
          el.setAttribute('aria-hidden', on ? 'false' : 'true');
          if (on && !reduce) {
            gsap.fromTo(el.querySelectorAll('.rw__tag, .rw__title, .rw__text, .rw__cta'),
              { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: 'power3.out', overwrite: true });
          }
        });
        activeCap = ci;
      }
      piece.classList.toggle('is-on', PIECE.some((r) => inRange(fi, r)));
      qual.classList.toggle('is-on', inRange(fi, QUAL));
      ticks.forEach((t, k) => { t.classList.toggle('is-on', k === ri); t.classList.toggle('is-past', k < ri); });
      // street view del viaggio
      const onTrip = fi >= TRIP.a && fi <= 362;
      sv.classList.toggle('is-on', onTrip);
      if (onTrip) {
        const pi = PLACES.findIndex((p) => fi >= p.a && fi <= p.b);
        if (pi !== svPlace && pi >= 0) {
          svPlace = pi;
          svName.textContent = PLACES[pi].name; svSub.textContent = PLACES[pi].sub;
          if (!reduce) gsap.fromTo([svName, svSub], { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out', overwrite: true });
        }
        svBar.style.transform = `scaleX(${Math.max(0, Math.min(1, (f - TRIP.a) / (TRIP.b - TRIP.a))).toFixed(3)})`;
      }
      sv.classList.toggle('is-fast', fi > 240 && fi < 334);
      map.classList.toggle('is-on', inRange(fi, MAP));
      map.style.setProperty('--route', Math.max(0, Math.min(1, (f - TRIP.a) / (TRIP.b - TRIP.a))).toFixed(3));
      plan.classList.toggle('is-on', fi >= 416);
      hint.classList.toggle('is-off', fi > 6);
      // contatore "nastro": secondi di cantiere al contrario
      const sec_ = Math.round(((N - f) / 24) * 100) / 100;
      const s = Math.floor(sec_), cs = Math.round((sec_ - s) * 100);
      tc.textContent = `00:${String(s).padStart(2, '0')}:${String(Math.min(cs, 99)).padStart(2, '0')}`;
      fill.style.transform = `scaleY(${((f - 1) / (N - 1)).toFixed(4)})`;
    }

    // copertina: t = 0 foto + logo in fil di ferro · 0.55 logo pieno · 1 la foto è diventata il film
    let coverCur = 0, coverTarget = 0;
    const band = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
    function setCover(t) {
      coverCur = t;
      if (logo) logo.setProgress(t);
      const out = band(t, 0.42, 0.78);                 // testi e logo escono
      const melt = band(t, 0.5, 0.97);                 // la foto si scioglie nel fotogramma 1
      introTxt.forEach((el, k) => {
        const o = band(t, 0.3 + k * 0.04, 0.62 + k * 0.04);
        // a o = 0 decide il CSS (entrata della pagina); dopo, lo scorrimento
        el.style.opacity = o > 0 ? (1 - o).toFixed(3) : '';
        el.style.transform = o > 0 ? `translate3d(0, ${(-36 * o).toFixed(1)}px, 0)` : '';
      });
      brand.style.opacity = (1 - out).toFixed(3);
      brand.style.transform = `translate3d(0, ${(-60 * out).toFixed(1)}px, 0) scale(${(1 + 0.12 * band(t, 0, 0.55) - 0.25 * out).toFixed(3)})`;
      intro.style.visibility = out >= 1 ? 'hidden' : '';
      coverImg.style.transform = `scale(${(1.02 + 0.1 * t).toFixed(4)})`;
      cover.style.opacity = (1 - melt).toFixed(3);
      sec.classList.toggle('is-cover', t < 0.96);
    }

    // scorrimento -> copertina, poi fotogramma, con inseguimento morbido
    let replaying = null, playedOnce = false, hold = false;
    const coverPx = () => COVER * (sec.querySelector('.rw__pin').offsetHeight || global.innerHeight);
    const st = global.ScrollTrigger.create({
      trigger: sec,
      start: () => 'top ' + (parseFloat(sec.style.getPropertyValue('--rw-top')) || 0) + 'px',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate(self) {
        if (replaying) { replaying.kill(); replaying = null; sec.classList.remove('is-replaying'); }
        hold = false;
        const dist = Math.max(1, self.end - self.start), done = self.progress * dist, c = coverPx();
        coverTarget = Math.min(1, done / c);
        target = 1 + Math.max(0, (done - c) / (dist - c)) * (N - 1);
        if (self.progress > 0.995 && !playedOnce && !reduce) {
          playedOnce = true;
          gsap.delayedCall(0.9, () => { if (st.progress > 0.99) replay(); });
        }
      },
    });
    const tick = () => {
      const k = reduce ? 1 : 1 - Math.pow(1 - 0.18, gsap.ticker.deltaRatio(60));   // uguale a 30, 60 o 144 Hz
      if (Math.abs(coverTarget - coverCur) > 0.0005) setCover(coverCur + (coverTarget - coverCur) * k);
      if (replaying || hold) return;
      if (Math.abs(target - cur) > 0.05) setFrame(cur + (target - cur) * k);
    };
    // "Riavvolgi il film": salta alla fine della copertina
    const startBtn = sec.querySelector('[data-rw-start]');
    const onStart = (e) => {
      e.preventDefault();
      global.scrollTo({ top: st.start + coverPx() + 2, behavior: reduce ? 'auto' : 'smooth' });
    };
    startBtn?.addEventListener('click', onStart);
    gsap.ticker.add(tick);

    // il finale: il nastro torna avanti e Petra si ricostruisce
    function replay() {
      if (replaying) replaying.kill();
      const o = { f: N };
      sec.classList.add('is-replaying');
      replaying = gsap.to(o, {
        f: 1, duration: 4.2, ease: 'power2.inOut',
        onUpdate: () => setFrame(o.f),
        onComplete: () => {
          sec.classList.remove('is-replaying');
          replaying = null;
          hold = true;          // resta su Petra ricostruita finché non si scorre di nuovo
          // Petra è di nuovo intera: restano visibili la chiusura e i pulsanti
          const endI = CHAPTERS.length - 1;
          caps.forEach((el, k) => { el.classList.toggle('is-on', k === endI); el.setAttribute('aria-hidden', k === endI ? 'false' : 'true'); });
          activeCap = -2;
          hint.classList.add('is-off');
        },
      });
    }
    replayBtn?.addEventListener('click', replay);

    const onResize = () => resize();
    global.addEventListener('resize', onResize);
    resize();
    setFrame(1);
    setCover(0);
    mountLogo();

    return () => {
      alive = false;
      global.removeEventListener('moretti-logo3d', mountLogo);
      if (hdRO) hdRO.disconnect();
      clearTimeout(readyT);
      startBtn?.removeEventListener('click', onStart);
      if (logo) { logo.destroy(); logo = null; }
      st.kill();
      gsap.ticker.remove(tick);
      if (replaying) replaying.kill();
      global.removeEventListener('resize', onResize);
    };
  }

  global.MorettiRiavvolgi = { sectionHTML, init };
})(window);
