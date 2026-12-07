/* ==========================================================================
   MORETTI MODULAR CONTRACTOR — APP SPA (js/app.js)
   - Transizione modulare con Logo Moretti ESCLUSIVAMENTE tra macro-categorie
   - Dissolvenza + Ricomposizione a 6 conci modulari per i pezzi prefabbricati
   - Menu visuale per i 20 pezzi prefabbricati (render studio alto contrasto + 3D)
   - Tutte le 69 realizzazioni (prima fotografia reale, poi ricostruzione 3D)
   - Pagina Storia & Azienda cinematografica ispirata a Kalibro Digital Studio
   ========================================================================== */

(function () {
  'use strict';

  const {
    MORETTI_PREFABS: PREFABS,
    MORETTI_PROJECTS: PROJECTS,
    MORETTI_TIMELINE: TIMELINE
  } = window.MorettiData;
  const { BlenderGLBViewer } = window.MorettiArch3D;

  const app = document.getElementById('app');
  const prefabById = Object.fromEntries(PREFABS.map((p) => [p.id, p]));
  const projectById = Object.fromEntries(PROJECTS.map((p) => [p.id, p]));
  const PREFAB_CATS = [...new Set(PREFABS.map((p) => p.category))];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  const SECTOR_IT = {
    'Industrial': 'Industriale',
    'Logistics': 'Logistica',
    'Retail': 'Commerciale',
    'Office': 'Direzionale',
    'Hospitality': 'Hospitality',
    'Living': 'Residenziale',
    'Wineries': 'Cantine',
    'Edu, Health, Sport & more': 'Scuole, Sanità & Sport'
  };
  const SECTORS = Object.keys(SECTOR_IT);
  const FEATURED = ['p03', 'p02', 'p24', 'p05', 'p32', 'p44', 'p66'];

  let pageViewer = null;
  let modalViewer = null;
  let cleanupPageListeners = null;
  let composeCleanupTimer = null;
  let filterState = { sector: 'all', q: '' };
  let prefabFilterState = { category: 'all', q: '' };

  let lastRouteKey = null;
  let lastRouteName = null;
  let lastMacroCategory = null;
  let lastPrefabId = null;
  let pendingPrefabCardOrigin = null;
  let activeZoomFlyer = null;
  let presAutoTimer = null;
  let firstRenderDone = false;

  let isTransitioning = false;
  let pendingRoute = false;
  let ptCloseTimer = null;
  let ptOpenTimer = null;

  /* ------------------------------------------------------------------------
     UTILITÀ
     ------------------------------------------------------------------------ */
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));

  function img(src, alt, fallback, cls = '', eager = false) {
    return `<img src="${esc(src)}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy"'} class="${cls}"
      referrerpolicy="no-referrer" data-fallback="${esc(fallback || 'assets/images/corporate-hq.jpg')}" />`;
  }

  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t.tagName === 'IMG' && t.dataset.fallback && t.src.indexOf(t.dataset.fallback) === -1) {
      t.src = t.dataset.fallback;
    }
  }, true);

  function rgbCss(c) {
    return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
  }

  function waveCharsHTML(label) {
    return Array.from(String(label))
      .map((ch, i) => `<i style="--ci:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</i>`)
      .join('');
  }

  function waveBtn(label, href, extraAttrs = '') {
    const chars = waveCharsHTML(label);
    return `<a class="kl-wave-btn" href="${esc(href)}" ${extraAttrs}>
      <span class="kl-wave-btn__dot" aria-hidden="true"></span>
      <span class="kl-wave-txt">
        <span class="kl-bt-r1">${chars}</span>
        <span class="kl-bt-r2" aria-hidden="true">${chars}</span>
      </span>
    </a>`;
  }

  function waveActionBtn(label, idAttr) {
    const chars = waveCharsHTML(label);
    return `<button type="button" class="kl-wave-btn" id="${esc(idAttr)}">
      <span class="kl-wave-btn__dot" aria-hidden="true"></span>
      <span class="kl-wave-txt">
        <span class="kl-bt-r1">${chars}</span>
        <span class="kl-bt-r2" aria-hidden="true">${chars}</span>
      </span>
    </button>`;
  }

  function clearComposeFX() {
    if (composeCleanupTimer) {
      clearTimeout(composeCleanupTimer);
      composeCleanupTimer = null;
    }
    if (activeZoomFlyer) {
      activeZoomFlyer.remove();
      activeZoomFlyer = null;
    }
    const pane = document.getElementById('pf-pane-realistic');
    if (pane) {
      pane.classList.remove('is-composing');
      pane.querySelectorAll('.pf-compose-fx').forEach((el) => el.remove());
    }
    document.getElementById('pf-main-col')?.classList.remove('is-arriving');
    document.querySelectorAll('.pf-title-mask.is-composing').forEach((el) => el.classList.remove('is-composing'));
  }

  function destroyPageState() {
    clearComposeFX();
    clearTimeout(presAutoTimer);
    if (window.MorettiPresentation) window.MorettiPresentation.stop();
    if (pageViewer) {
      pageViewer.destroy();
      pageViewer = null;
    }
    if (cleanupPageListeners) {
      cleanupPageListeners();
      cleanupPageListeners = null;
    }
  }

  /* ------------------------------------------------------------------------
     SINCRONIZZAZIONE BARRA MACRO-SEZIONI PRINCIPALI
     ------------------------------------------------------------------------ */
  function syncNav(route) {
    document.querySelectorAll('.main-nav a').forEach((a) => {
      const r = a.dataset.route;
      const on =
        r === route ||
        (r === 'realizzazioni' && route === 'opera') ||
        (r === 'prefabbricati' && route === 'prefabbricato');
      a.classList.toggle('is-active', on);
    });
  }

  /* ------------------------------------------------------------------------
     CARD REALIZZAZIONE — PRIMA LA FOTO REALE, POI PULSANTE "VEDI IN 3D"
     ------------------------------------------------------------------------ */
  function projectCard(p, i = 0) {
    return `
      <article class="pcard reveal" style="animation-delay:${Math.min(i, 12) * 35}ms">
        <a class="pcard__media" href="#/opera/${p.id}" aria-label="${esc(p.title)}">
          ${img(p.photos[0], p.title + ' — ' + p.location, p.fallback)}
          <span class="pcard__sector">${esc(SECTOR_IT[p.sector] || p.sector)}</span>
          ${window.MorettiPlans && window.MorettiPlans.has(p.id) ? '<span class="pcard__plan"><svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M2 2h12v12H2zM2 8h6M8 2v12" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>Pianta quotata</span>' : ''}
        </a>
        <button class="pcard__3d" data-open3d="${p.id}" aria-label="Vedi ${esc(p.title)} in 3D">
          <span class="ico3d">3D</span> Vedi in 3D
        </button>
        <div class="pcard__body">
          <div class="pcard__loc">${esc(p.location)}</div>
          <h3 class="pcard__title"><a href="#/opera/${p.id}">${esc(p.title)}</a></h3>
          <div class="pcard__metrics">${esc(p.metrics)}</div>
        </div>
      </article>`;
  }

  /* ------------------------------------------------------------------------
     CARD CATALOGO PREFABBRICATO — PRIMA IL RENDER REALISTICO AD ALTO CONTRASTO
     ------------------------------------------------------------------------ */
  function prefabCard(p) {
    return `
      <a class="pf-card" href="#/prefabbricato/${p.id}">
        <div class="pf-card__visual">
          ${img(p.realisticImg, 'Render realistico ' + p.title, p.iconImg)}
          <span class="pf-card__n">
            <svg class="pf-card__ring" viewBox="0 0 48 48" aria-hidden="true">
              <circle class="pf-card__ring-bg" cx="24" cy="24" r="21" pathLength="1" />
              <circle class="pf-card__ring-fg" cx="24" cy="24" r="21" pathLength="1" />
            </svg>
            <b>${p.num}</b>
          </span>
          <span class="pf-card__tag3d">Vista Realistica + 3D</span>
        </div>
        <div class="pf-card__body">
          <span class="pf-card__cat">${esc(p.category)}</span>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.subtitle)}</p>
          <span class="pf-card__go">Apri Scheda &amp; Modello 3D →</span>
        </div>
      </a>`;
  }

  /* ------------------------------------------------------------------------
     VISTA: HOME
     ------------------------------------------------------------------------ */
  function viewHome() {
    lastPrefabId = null;
    app.innerHTML = window.MorettiStory.homeHTML({ img, projectById, prefabById, projectCard, prefabCard });
    const storyCleanup = window.MorettiStory.initHome(app);
    const rwCleanup = window.MorettiRiavvolgi ? window.MorettiRiavvolgi.init(app) : null;
    const mappaCleanup = window.MorettiMappa
      ? window.MorettiMappa.init(app, { projects: PROJECTS, BlenderGLBViewer })
      : null;
    cleanupPageListeners = () => {
      if (storyCleanup) storyCleanup();
      if (rwCleanup) rwCleanup();
      if (mappaCleanup) mappaCleanup();
    };
  }

  /* ------------------------------------------------------------------------
     VISTA: TUTTE LE REALIZZAZIONI
     ------------------------------------------------------------------------ */
  function viewProjects() {
    lastPrefabId = null;
    app.innerHTML = `
      <section class="section">
        <div class="wrap">
          <div class="section__head">
            <div>
              ${window.MorettiStory.chapterTag('realizzazioni')}
              <h1 class="h2">Le opere <em class="h-em">costruite</em></h1>
              <p class="lead">Ogni opera è un passaggio del racconto: una cantina scavata nella collina, un arco di legno sopra un campo da gioco, un cilindro di pietra in Maremma. Prima la fotografia di com’è stata costruita, poi la ricostruzione 3D.</p>
            </div>
          </div>
          <div class="filters" id="filters">
            <button class="chip" data-sector="all">Tutti</button>
            ${SECTORS.map((s) => `<button class="chip" data-sector="${esc(s)}">${esc(SECTOR_IT[s])}</button>`).join('')}
            <input type="search" id="proj-search" placeholder="Cerca opera, località, progettista…" aria-label="Cerca" />
          </div>
          <p class="result-count" id="result-count" style="margin-top:18px"></p>
          <div class="grid" id="proj-grid"></div>
        </div>
      </section>`;

    const grid = document.getElementById('proj-grid');
    const count = document.getElementById('result-count');
    const search = document.getElementById('proj-search');
    search.value = filterState.q;

    function render() {
      const q = filterState.q.trim().toLowerCase();
      const list = PROJECTS.filter(
        (p) =>
          (filterState.sector === 'all' || p.sector === filterState.sector) &&
          (!q || [p.title, p.location, p.designer, p.material, p.desc].join(' ').toLowerCase().includes(q))
      );
      grid.innerHTML = list.map(projectCard).join('') || '<p>Nessuna opera trovata.</p>';
      count.textContent = `${list.length} di ${PROJECTS.length} realizzazioni`;
      document.querySelectorAll('#filters [data-sector]').forEach((b) =>
        b.classList.toggle('is-on', b.dataset.sector === filterState.sector)
      );
    }

    document.getElementById('filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sector]');
      if (!b) return;
      filterState.sector = b.dataset.sector;
      render();
    });
    search.addEventListener('input', () => {
      filterState.q = search.value;
      render();
    });
    render();
  }

  /* ------------------------------------------------------------------------
     VISTA: SCHEDA SINGOLA OPERA (PRIMA GALLERIA FOTO -> POI MODELLO 3D)
     ------------------------------------------------------------------------ */
  function viewProject(id) {
    lastPrefabId = null;
    const p = projectById[id];
    if (!p) return viewNotFound();
    const idx = PROJECTS.indexOf(p);
    const prev = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
    const next = PROJECTS[(idx + 1) % PROJECTS.length];

    app.innerHTML = `
      <div class="wrap reveal">
        <nav class="crumbs"><a href="#/">Home</a> / <a href="#/realizzazioni">Realizzazioni</a> / ${esc(p.title)}</nav>
        <div class="proj-hero">
          <div class="gallery" id="gallery">
            <div class="gallery__main" id="gallery-main">
              <div class="gallery__switch">
                <button class="is-on" data-mode="photo">1 · Foto Realizzazione</button>
                <button data-mode="3d">2 · Modello 3D Blender</button>
              </div>
              <div id="gallery-photo">${img(p.photos[0], p.title, p.fallback, '', true)}</div>
            </div>
            <div class="gallery__thumbs">
              ${p.photos.map((ph, i) => `<button class="${i === 0 ? 'is-on' : ''}" data-photo="${i}">${img(ph, p.title + ' foto ' + (i + 1), p.fallback)}</button>`).join('')}
            </div>
            <div class="gallery__3dbar">
              <button class="chip" data-cam="isometric">Assonometria</button>
              <button class="chip" data-cam="elevation">Prospetto</button>
              <button class="chip" data-cam="plan">Pianta</button>
              <button class="chip" id="g-wire">Wireframe</button>
              <label for="g-explode">Esploso</label>
              <input type="range" id="g-explode" min="0" max="100" value="0" />
              <button class="chip" data-open3d="${p.id}">Schermo intero</button>
            </div>
          </div>

          <div class="proj-info">
            <span class="kicker">${esc(SECTOR_IT[p.sector] || p.sector)} · ${esc(p.material)}</span>
            <h1 class="h2">${esc(p.title)}</h1>
            <p style="color:var(--g-600)">${esc(p.location)}</p>
            <div class="rule"></div>
            <p>${esc(p.desc)}</p>
            <dl class="facts">
              <div><dt>Progetto</dt><dd>${esc(p.designer)}</dd></div>
              <div><dt>In sintesi</dt><dd>${esc(p.metrics)}</dd></div>
              <div><dt>Materiale</dt><dd>${esc(p.material)}</dd></div>
            </dl>
            <span class="ctrl__title" style="display:block;margin-bottom:8px">Pezzi prefabbricati Moretti impiegati</span>
            <div class="tag-list">
              ${p.prefabs
                .map((pid) => prefabById[pid])
                .filter(Boolean)
                .map((pf) => `<a class="tag" href="#/prefabbricato/${pf.id}"><b>${pf.num}</b>${esc(pf.shortName)}</a>`)
                .join('')}
            </div>
            <div style="margin-top:24px;display:flex;gap:10px;flex-wrap:wrap">
              <button class="btn btn--red" id="btn-show3d"><span class="ico3d">3D</span> Apri Modello 3D</button>
              <a class="btn btn--ghost" href="#/contatti">Richiedi informazioni</a>
            </div>
            ${p.techDrawing ? `<figure class="techdraw">${img(p.techDrawing, 'Disegno tecnico ' + p.title, p.fallback)}<figcaption>Disegno tecnico ufficiale — morettimodular.it</figcaption></figure>` : ''}
          </div>
        </div>
        ${window.MorettiPlans ? window.MorettiPlans.sectionHTML(p.id) : ''}
        <nav class="proj-nav">
          <a href="#/opera/${prev.id}"><small>← Opera precedente</small>${esc(prev.title)}</a>
          <a href="#/opera/${next.id}" style="text-align:right"><small>Opera successiva →</small>${esc(next.title)}</a>
        </nav>
      </div>`;

    const gallery = document.getElementById('gallery');
    const main = document.getElementById('gallery-main');
    const photoBox = document.getElementById('gallery-photo');
    let canvas = null;

    function setMode(mode) {
      gallery.classList.toggle('is-3d', mode === '3d');
      main.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-on', b.dataset.mode === mode));
      if (mode === '3d') {
        photoBox.hidden = true;
        if (!pageViewer) {
          canvas = document.createElement('canvas');
          canvas.setAttribute('aria-label', 'Modello 3D ' + p.title);
          main.appendChild(canvas);
          pageViewer = new BlenderGLBViewer(canvas, p.glb, { autoRotate: true });
        }
        canvas.hidden = false;
      } else {
        photoBox.hidden = false;
        if (canvas) canvas.hidden = true;
      }
    }

    main.querySelector('.gallery__switch').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (b) setMode(b.dataset.mode);
    });
    document.getElementById('btn-show3d').addEventListener('click', () => {
      setMode('3d');
      main.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    gallery.querySelector('.gallery__thumbs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-photo]');
      if (!b) return;
      const i = Number(b.dataset.photo);
      photoBox.innerHTML = img(p.photos[i], p.title, p.fallback, '', true);
      gallery.querySelectorAll('[data-photo]').forEach((x) => x.classList.toggle('is-on', x === b));
    });
    gallery.querySelectorAll('[data-cam]').forEach((b) =>
      b.addEventListener('click', () => pageViewer?.setCameraPreset(b.dataset.cam))
    );
    document.getElementById('g-explode').addEventListener('input', (e) => pageViewer?.setExplode(e.target.value / 100));
    document.getElementById('g-wire').addEventListener('click', (e) => {
      if (!pageViewer) return;
      pageViewer.setWireframe(!pageViewer.wireframe);
      e.currentTarget.classList.toggle('is-on', pageViewer.wireframe);
    });
  }

  /* ------------------------------------------------------------------------
     VISTA: MACRO-SEZIONE DEDICATA AI 20 PEZZI PREFABBRICATI
     (Strutturata come Realizzazioni: filtri famiglia, ricerca live e schede 3D)
     ------------------------------------------------------------------------ */
  function viewPrefabIndex() {
    lastPrefabId = null;
    app.innerHTML = `
      <section class="section">
        <div class="wrap reveal">
          <div class="section__head">
            <div>
              ${window.MorettiStory.chapterTag('prefabbricati')}
              <h1 class="h2">I pezzi <em class="h-em">dell’architettura</em></h1>
              <p class="lead">Se le opere sono le frasi, questi sono le parole: pilastri, travi, tegoli, volte e archi prodotti a Erbusco e Balocco. Apri un pezzo per vederlo da vicino e seguire la sua presentazione 3D, quota per quota.</p>
            </div>
          </div>

          <div class="filters" id="pf-cat-filters">
            <button class="chip" data-pfcat="all">Tutti</button>
            ${PREFAB_CATS.map((c) => `<button class="chip" data-pfcat="${esc(c)}">${esc(c)}</button>`).join('')}
            <input type="search" id="pf-search" placeholder="Cerca pezzo, luce massima, codice BIM…" aria-label="Cerca tra i 20 pezzi prefabbricati" />
          </div>

          <p class="result-count" id="pf-result-count" style="margin-top:18px;margin-bottom:26px"></p>
          <div id="pf-catalog-sections"></div>
        </div>
      </section>`;

    const wrapEl = document.getElementById('pf-catalog-sections');
    const countEl = document.getElementById('pf-result-count');
    const searchEl = document.getElementById('pf-search');
    searchEl.value = prefabFilterState.q;

    function renderCatalog() {
      const q = prefabFilterState.q.trim().toLowerCase();
      const matched = PREFABS.filter(
        (p) =>
          (prefabFilterState.category === 'all' || p.category === prefabFilterState.category) &&
          (!q ||
            [
              p.title,
              p.shortName,
              p.subtitle,
              p.category,
              p.description,
              p.bimFamilies.join(' '),
              p.specs.map((x) => x.join(' ')).join(' ')
            ]
              .join(' ')
              .toLowerCase()
              .includes(q))
      );

      countEl.textContent = `${matched.length} di ${PREFABS.length} pezzi prefabbricati`;

      if (!matched.length) {
        wrapEl.innerHTML = '<p>Nessun pezzo prefabbricato trovato.</p>';
      } else if (prefabFilterState.category === 'all' && !q) {
        wrapEl.innerHTML = PREFAB_CATS.map(
          (c, sIdx) => `
          <div style="margin-bottom:58px">
            <div class="pf-cat-chapter">
              <span class="pf-cat-chapter__rom">${ROMAN[sIdx] || sIdx + 1}.</span>
              <h2 class="pf-cat-chapter__title">${esc(c)}</h2>
              <span class="pf-cat-chapter__line" aria-hidden="true"></span>
            </div>
            <div class="pf-grid">${PREFABS.filter((p) => p.category === c).map(prefabCard).join('')}</div>
          </div>`
        ).join('');
      } else {
        wrapEl.innerHTML = `<div class="pf-grid">${matched.map(prefabCard).join('')}</div>`;
      }

      document.querySelectorAll('#pf-cat-filters [data-pfcat]').forEach((b) =>
        b.classList.toggle('is-on', b.dataset.pfcat === prefabFilterState.category)
      );
    }

    document.getElementById('pf-cat-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-pfcat]');
      if (!b) return;
      prefabFilterState.category = b.dataset.pfcat;
      renderCatalog();
    });
    searchEl.addEventListener('input', () => {
      prefabFilterState.q = searchEl.value;
      renderCatalog();
    });
    renderCatalog();
    cleanupPageListeners = trackCardRings(wrapEl);
  }

  /* ------------------------------------------------------------------------
     ANELLO DI AVANZAMENTO SULLE CARD DEI PEZZI
     Come "track element within viewport" di Motion (offset end end → start start):
     0 quando il fondo della card entra dal basso, 1 quando la sua cima tocca l'alto.
     ------------------------------------------------------------------------ */
  function trackCardRings(root) {
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      // la "cima" è il bordo inferiore dell'intestazione fissa, così l'anello si chiude in vista
      const hd = document.getElementById('site-header');
      const top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
      root.querySelectorAll('.pf-card__visual').forEach((v) => {
        const fg = v.querySelector('.pf-card__ring-fg');
        if (!fg) return;
        const r = v.getBoundingClientRect();
        const span = Math.max(1, vh - top - r.height);
        const p = Math.min(1, Math.max(0, (vh - r.bottom) / span));
        fg.style.strokeDashoffset = (1 - p).toFixed(4);
        fg.style.opacity = p > 0.002 ? 1 : 0;      // a zero il capo arrotondato lascerebbe un puntino
        fg.parentNode.classList.add('is-tracked');
        v.parentNode.classList.toggle('is-read', p >= 1);
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    // filtri e ricerca riscrivono la griglia: si ricalcola subito
    const mo = new MutationObserver(onScroll);
    mo.observe(root, { childList: true, subtree: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      mo.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }

  /* ------------------------------------------------------------------------
     VISTA: PAGINA DEDICATA SINGOLO PEZZO PREFABBRICATO
     - Elenco laterale premium diviso in 7 sezioni strutturali collassabili + ricerca live
     - Nessuna transizione a tutto schermo quando si cambia pezzo prefabbricato
     - Effetto coreografico Dissolve & Compose a 6 conci modulari sul render statico
     ------------------------------------------------------------------------ */
  function getPrefabQuickSpec(item) {
    const bulletParts = String(item.subtitle || '').split('·');
    if (bulletParts.length > 1) return bulletParts[bulletParts.length - 1].trim();
    if (item.specs && item.specs[0]) return `${item.specs[0][0]}: ${item.specs[0][1]}`;
    return item.category;
  }

  function buildSidePrefabMenuHTML(activeId) {
    return `
      <aside class="pf-menu-rail" id="pf-menu-rail" aria-label="Sommario per capitoli dei pezzi prefabbricati">
        <div class="pf-rail-top">
          <div class="pf-rail-top__meta">
            <span class="pf-rail-top__title">Sommario Manufatti</span>
            <span class="pf-rail-top__count" id="pf-rail-count">${PREFABS.length} pezzi</span>
          </div>
          <input type="search" class="pf-rail-search" id="pf-rail-search" placeholder="Cerca per nome o capitolo…" aria-label="Filtra elenco laterale prefabbricati" />
        </div>

        <div class="pf-rail-scroll" id="pf-rail-scroll">
          ${PREFAB_CATS.map((cat, sIdx) => {
            const groupItems = PREFABS.filter((item) => item.category === cat);
            const hasActive = groupItems.some((item) => item.id === activeId);
            const secRoman = (ROMAN[sIdx] || String(sIdx + 1)) + '.';
            return `
            <section class="pf-sec-group ${hasActive ? 'has-active' : ''}" data-sec-group="${esc(cat)}">
              <button type="button" class="pf-sec-head" data-sec-toggle aria-expanded="true">
                <span class="pf-sec-head__left">
                  <span class="pf-sec-head__idx">${secRoman}</span>
                  <span class="pf-sec-head__name">${esc(cat)}</span>
                </span>
                <span class="pf-sec-head__right">
                  <span class="pf-sec-head__cnt" data-sec-cnt>${groupItems.length}</span>
                  <span class="pf-sec-head__chev" aria-hidden="true">▾</span>
                </span>
              </button>
              <div class="pf-sec-body">
                <div class="pf-sec-body__inner">
                  ${groupItems
                    .map(
                      (item) => `
                    <a href="#/prefabbricato/${item.id}"
                       data-rail-pf="${item.id}"
                       data-rail-q="${esc((item.num + ' ' + item.shortName + ' ' + item.title + ' ' + cat + ' ' + getPrefabQuickSpec(item)).toLowerCase())}"
                       class="pf-menu-link ${item.id === activeId ? 'is-active' : ''}">
                      <span class="pf-menu-link__thumb">
                        ${img(item.realisticImg, item.shortName, item.iconImg)}
                      </span>
                      <span class="pf-menu-link__info">
                        <span class="pf-menu-link__row">
                          <span class="pf-menu-link__num">${item.num}.</span>
                          <span class="pf-menu-link__txt">${esc(item.shortName)}</span>
                        </span>
                        <span class="pf-menu-link__meta">${esc(getPrefabQuickSpec(item))}</span>
                      </span>
                      <span class="pf-menu-link__arr" aria-hidden="true">→</span>
                    </a>`
                    )
                    .join('')}
                </div>
              </div>
            </section>`;
          }).join('')}
        </div>
      </aside>`;
  }

  function bindSidePrefabRail(rail) {
    if (!rail) return;
    rail.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('[data-sec-toggle]');
      if (!toggleBtn) return;
      const sec = toggleBtn.closest('.pf-sec-group');
      if (!sec) return;
      const collapsed = sec.classList.toggle('is-collapsed');
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    });

    const searchInput = rail.querySelector('#pf-rail-search');
    const totalBadge = rail.querySelector('#pf-rail-count');
    searchInput?.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      let visibleTotal = 0;
      rail.querySelectorAll('.pf-sec-group').forEach((sec) => {
        let secVisible = 0;
        sec.querySelectorAll('[data-rail-pf]').forEach((link) => {
          const match = !q || (link.dataset.railQ || '').includes(q);
          link.hidden = !match;
          if (match) secVisible++;
        });
        sec.hidden = secVisible === 0;
        const cntEl = sec.querySelector('[data-sec-cnt]');
        if (cntEl) cntEl.textContent = String(secVisible);
        if (q && secVisible > 0) {
          sec.classList.remove('is-collapsed');
          sec.querySelector('[data-sec-toggle]')?.setAttribute('aria-expanded', 'true');
        }
        visibleTotal += secVisible;
      });
      if (totalBadge) totalBadge.textContent = q ? `${visibleTotal} di ${PREFABS.length}` : `${PREFABS.length} pezzi`;
    });
  }

  function syncSidePrefabRailActive(rail, activeId, smooth = true) {
    if (!rail) return;
    const scrollBox = rail.querySelector('#pf-rail-scroll') || rail;
    let activeLink = null;

    rail.querySelectorAll('.pf-sec-group').forEach((sec) => {
      let groupHasActive = false;
      sec.querySelectorAll('[data-rail-pf]').forEach((a) => {
        const on = a.dataset.railPf === activeId;
        a.classList.toggle('is-active', on);
        if (on) {
          groupHasActive = true;
          activeLink = a;
        }
      });
      sec.classList.toggle('has-active', groupHasActive);
      if (groupHasActive && sec.classList.contains('is-collapsed')) {
        sec.classList.remove('is-collapsed');
        sec.querySelector('[data-sec-toggle]')?.setAttribute('aria-expanded', 'true');
      }
    });

    if (activeLink && scrollBox) {
      const boxRect = scrollBox.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();
      const relTop = linkRect.top - boxRect.top + scrollBox.scrollTop;
      if (linkRect.top < boxRect.top + 28 || linkRect.bottom > boxRect.bottom - 28) {
        scrollBox.scrollTo({
          top: Math.max(0, relTop - scrollBox.clientHeight * 0.35),
          behavior: smooth ? 'smooth' : 'auto'
        });
      }
    }
  }

  function buildPrefabMainColHTML(p, prev, next, usedIn) {
    return `
      <div class="pf-head">
        <div style="display:flex;gap:20px;align-items:flex-end">
          <span class="pf-head__num">${p.num}</span>
          <div>
            <span class="kicker">${esc(p.category)}</span>
            <div class="pf-title-mask"><h1 class="h2">${esc(p.title)}</h1></div>
            <div class="pf-title-mask"><p>${esc(p.subtitle)}</p></div>
          </div>
        </div>
        <div class="pf-head__actions">
          <button type="button" class="btn btn--red pf-play" data-play-pres="${p.id}">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>
            Presentazione 3D
          </button>
          <a class="btn btn--ghost" href="#/prefabbricato/${prev.id}" title="${esc(prev.title)}">← Prec.</a>
          <a class="btn btn--ghost" href="#/prefabbricato/${next.id}" title="${esc(next.title)}">Succ. →</a>
        </div>
      </div>

      <!-- SELETTORE SEQUENZIALE: 1. VISUALIZZAZIONE REALISTICA -> 2. MODELLO 3D INTERATTIVO -> 3. SEZIONE -->
      <div class="pf-mode-tabs" role="tablist" aria-label="Modalità ispezione pezzo prefabbricato">
        <button type="button" class="pf-mode-tab is-active" data-pf-view="realistic">
          <span class="pf-mode-tab__step">1</span>
          <span>Visualizzazione Realistica</span>
        </button>
        <button type="button" class="pf-mode-tab" data-pf-view="3d">
          <span class="pf-mode-tab__step">2</span>
          <span>Modello 3D Interattivo</span>
        </button>
        <button type="button" class="pf-mode-tab" data-pf-view="section">
          <span class="pf-mode-tab__step">3</span>
          <span>Sezione &amp; Schema</span>
        </button>
      </div>

      <div class="pf-layout" id="pf-layout">
        <!-- PANNELLO 1 (DEFAULT): RENDER FOTOREALISTICO BLENDER CYCLES AD ALTO CONTRASTO -->
        <div class="pf-realistic-pane" id="pf-pane-realistic">
          ${img(p.realisticImg, 'Visualizzazione realistica ' + p.title, p.sectionImg, '', true)}
          <div class="pf-realistic-overlay">
            <div class="pf-realistic-caption">
              <strong>Resa Fotorealistica da Studio · Blender Cycles</strong>
              <span> Alto contrasto su fondale ardesia · Trefoli e stratigrafia reale Moretti</span>
            </div>
            <button type="button" class="btn btn--red" id="pf-go-3d-btn">
              <span class="ico3d">3D</span> Esplora Modello 3D a 360° →
            </button>
          </div>
        </div>

        <!-- PANNELLO 2: VISORE 3D INTERATTIVO BLENDER .GLB -->
        <div class="stage pf-3d-pane" id="pf-pane-3d" hidden>
          <canvas id="pf-canvas" aria-label="Modello 3D ${esc(p.title)}"></canvas>
          <div class="stage__loader" id="pf-loader">Caricamento modello Blender…</div>
          <span class="stage__badge">Modello 3D Interattivo · Blender .GLB</span>
          <div class="stage__toolbar">
            <button class="chip is-on" data-cam="isometric">Assonometria</button>
            <button class="chip" data-cam="elevation">Prospetto</button>
            <button class="chip" data-cam="section">Testata</button>
            <button class="chip" data-cam="plan">Pianta</button>
          </div>
          <div class="stage__tip" id="pf-tip"></div>
          <div class="stage__hint">Trascina per ruotare a 360° · Rotella per zoom</div>
        </div>

        <!-- PANNELLO 3: DISEGNO DI SEZIONE TECNICA UFFICIALE -->
        <div class="pf-section-pane" id="pf-pane-section" hidden>
          ${img(p.sectionImg, 'Sezione tecnica ' + p.title, p.realisticImg)}
        </div>

        <!-- COLONNA DESTRA CONTROLLI & STRATIGRAFIA -->
        <aside class="pf-panel">
          <div id="pf-panel-realistic-info">
            <span class="kicker">Passo 1 · Vista Realistica</span>
            <h3 style="font-family:var(--f-display);font-size:1.25rem;margin:4px 0 8px">Manufatto Finito in Stabilimento</h3>
            <p style="font-size:.88rem;color:var(--g-900);margin-bottom:14px">
              Stai osservando la resa statica ad alto contrasto del pezzo prefabbricato Moretti. Passa al <b>Modello 3D Interattivo</b> per ruotarlo liberamente, esplodere i singoli strati o sezionarlo in tempo reale.
            </p>
            <button type="button" class="btn btn--red" style="width:100%;justify-content:center" id="pf-side-go-3d">
              <span class="ico3d">3D</span> Attiva Visore 3D Interattivo
            </button>
          </div>

          <div id="pf-panel-3d-ctrls" hidden style="display:none;flex-direction:column;gap:18px">
            <div class="ctrl">
              <label for="pf-explode">Esploso stratigrafico 3D</label>
              <input type="range" id="pf-explode" min="0" max="100" value="0" />
            </div>
            <div class="ctrl">
              <label for="pf-clip"><input type="checkbox" id="pf-clip-on" style="accent-color:var(--red);margin-right:6px" />Taglio piano di sezione 3D</label>
              <input type="range" id="pf-clip" min="-90" max="90" value="0" disabled />
            </div>
            <div class="ctrl ctrl--row">
              <button class="chip" id="pf-wire">Wireframe CAD</button>
              <button class="chip is-on" id="pf-rotate">Rotazione auto</button>
              <button class="chip" id="pf-reset">Reset</button>
            </div>
          </div>

          <div class="ctrl">
            <span class="ctrl__title">Stratigrafia &amp; Sotto-elementi del Pezzo</span>
            <ul class="parts" id="pf-parts">
              <li style="padding:10px 0;color:var(--g-600);font-size:.85rem">Passa al Modello 3D per cliccare ed evidenziare ogni singolo strato.</li>
            </ul>
          </div>

          <div class="ctrl">
            <span class="ctrl__title">Famiglie Libreria BIM Revit</span>
            <div class="bim">${p.bimFamilies.map((b) => `<span>${esc(b)}</span>`).join('')}</div>
          </div>
        </aside>
      </div>

      <div class="pf-details">
        <div>
          <span class="kicker">Descrizione Tecnica &amp; Funzionale</span>
          <div class="rule"></div>
          <p>${esc(p.description)}</p>
          <p>${esc(p.engineering)}</p>
          <figure class="section-img">
            ${img(p.sectionImg, 'Sezione tecnica ' + p.title, p.realisticImg)}
            <figcaption>Sezione strutturale e stratigrafia ufficiale — morettimodular.it</figcaption>
          </figure>
        </div>
        <div>
          <span class="kicker">Dati Dimensionali e Prestazionali</span>
          <div class="rule"></div>
          <button type="button" class="pf-play-card" data-play-pres="${p.id}">
            <span class="pf-play-card__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg></span>
            <span class="pf-play-card__txt"><b>Guarda la presentazione 3D</b><small>Camera, quote animate e sezione: tutti i dati di questa tabella spiegati sul modello</small></span>
          </button>
          <table class="spec"><tbody>
            ${p.specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
          </tbody></table>
          <div style="margin-top:24px">
            <a class="btn btn--red" href="#/contatti" data-ask-prefab="${p.id}">Richiedi Scheda Tecnica / File BIM</a>
          </div>
        </div>
      </div>

      ${usedIn.length ? `
      <section style="padding:0 0 72px">
        <span class="kicker">Applicazioni reali</span>
        <h2 class="h2" style="margin-bottom:24px">${usedIn.length} realizzazioni Moretti con ${esc(p.shortName)}</h2>
        <div class="grid">${usedIn.slice(0, 6).map(projectCard).join('')}</div>
      </section>` : ''}`;
  }

  function runPrefabZoomLateralTransition(paneReal, prevId, nextPrefab, cardOrigin) {
    if (!paneReal || !nextPrefab?.realisticImg) return;
    clearComposeFX();

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mainCol = document.getElementById('pf-main-col');
    const masks = mainCol ? mainCol.querySelectorAll('.pf-title-mask') : [];
    masks.forEach((m) => m.classList.remove('is-composing'));
    void paneReal.offsetWidth;
    masks.forEach((m) => m.classList.add('is-composing'));

    // CASO 1: Click su una scheda pezzo nel catalogo -> l'immagine si zoomma e trasla lateralmente nel palco!
    if (cardOrigin && cardOrigin.rect && !reduced) {
      const fromRect = cardOrigin.rect;
      const toRect = paneReal.getBoundingClientRect();
      if (toRect.width > 40 && toRect.height > 40) {
        paneReal.classList.add('is-composing');
        mainCol?.classList.add('is-arriving');

        const flyer = document.createElement('div');
        flyer.className = 'pf-zoom-flyer';
        flyer.setAttribute('aria-hidden', 'true');
        flyer.style.left = `${toRect.left}px`;
        flyer.style.top = `${toRect.top}px`;
        flyer.style.width = `${toRect.width}px`;
        flyer.style.height = `${toRect.height}px`;

        const flyerImg = document.createElement('img');
        flyerImg.src = nextPrefab.realisticImg;
        flyerImg.alt = '';
        flyerImg.style.transform = 'scale(1.14)';
        flyer.appendChild(flyerImg);

        const sx = fromRect.width / toRect.width;
        const sy = fromRect.height / toRect.height;
        let dx = fromRect.left - toRect.left;
        const dy = fromRect.top - toRect.top;
        // Garantisce sempre una traslazione laterale percepibile anche per le colonne centrali
        if (Math.abs(dx) < 72) {
          dx = dx <= 0 ? -96 : 96;
        }

        flyer.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        document.body.appendChild(flyer);
        activeZoomFlyer = flyer;

        void flyer.offsetWidth;
        requestAnimationFrame(() => {
          flyer.style.transition = 'transform .68s cubic-bezier(.16, 1, .3, 1), box-shadow .68s ease';
          flyer.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
          flyerImg.style.transform = 'scale(1)';
        });

        composeCleanupTimer = setTimeout(() => {
          paneReal.classList.remove('is-composing');
          mainCol?.classList.remove('is-arriving');
          masks.forEach((m) => m.classList.remove('is-composing'));
          flyer.remove();
          if (activeZoomFlyer === flyer) activeZoomFlyer = null;
          composeCleanupTimer = null;
        }, 700);
        return;
      }
    }

    // CASO 2: Scelta pezzo dal Sommario laterale o Prec./Succ. -> Zoom + Traslazione Laterale sul palco!
    const prevPrefab = prevId ? prefabById[prevId] : null;
    const prevIdx = prevPrefab ? PREFABS.indexOf(prevPrefab) : -1;
    const nextIdx = PREFABS.indexOf(nextPrefab);
    const goingBack = prevIdx > nextIdx && !(prevIdx === PREFABS.length - 1 && nextIdx === 0);
    const outX = goingBack ? '-26%' : '26%';
    const inX = goingBack ? '26%' : '-26%';

    paneReal.classList.add('is-composing');

    const fx = document.createElement('div');
    fx.className = 'pf-compose-fx';
    fx.setAttribute('aria-hidden', 'true');

    const layers = [];
    if (prevPrefab && prevPrefab.realisticImg !== nextPrefab.realisticImg) {
      layers.push(`<img class="pf-lat-out" src="${esc(prevPrefab.realisticImg)}" alt="" style="--out-x:${outX}" />`);
    }
    layers.push(`<img class="pf-lat-in" src="${esc(nextPrefab.realisticImg)}" alt="" style="--in-x:${inX}" />`);
    fx.innerHTML = layers.join('');
    paneReal.appendChild(fx);

    composeCleanupTimer = setTimeout(() => {
      paneReal.classList.remove('is-composing');
      fx.remove();
      masks.forEach((m) => m.classList.remove('is-composing'));
      composeCleanupTimer = null;
    }, 700);
  }

  function viewPrefab(id) {
    const p = prefabById[id];
    if (!p) {
      lastPrefabId = null;
      return viewNotFound();
    }
    const usedIn = PROJECTS.filter((pr) => pr.prefabs.includes(p.id));
    const idx = PREFABS.indexOf(p);
    const prev = PREFABS[(idx - 1 + PREFABS.length) % PREFABS.length];
    const next = PREFABS[(idx + 1) % PREFABS.length];

    const prevIdSnapshot = lastPrefabId;
    const cardOrigin = pendingPrefabCardOrigin && pendingPrefabCardOrigin.id === p.id ? pendingPrefabCardOrigin : null;
    pendingPrefabCardOrigin = null;

    const existingRail = document.getElementById('pf-menu-rail');
    const existingMain = document.getElementById('pf-main-col');
    const isInPlaceSwap = Boolean(existingRail && existingMain);

    if (isInPlaceSwap) {
      // Aggiorna in-place senza smontare il menu laterale né saltare con lo scroll
      const crumbsEl = document.getElementById('pf-crumbs-current');
      if (crumbsEl) crumbsEl.textContent = p.shortName;

      syncSidePrefabRailActive(existingRail, p.id, true);
      existingMain.innerHTML = buildPrefabMainColHTML(p, prev, next, usedIn);
    } else {
      app.innerHTML = `
        <div class="wrap">
          <nav class="crumbs"><a href="#/">Home</a> / <a href="#/prefabbricati">Pezzi Prefabbricati</a> / <span id="pf-crumbs-current">${esc(p.shortName)}</span></nav>
          <div class="pf-workspace">
            ${buildSidePrefabMenuHTML(p.id)}
            <div class="pf-main-col" id="pf-main-col">
              ${buildPrefabMainColHTML(p, prev, next, usedIn)}
            </div>
          </div>
        </div>`;

      // Porta subito lo scroll a 0 PRIMA di calcolare le coordinate finali del volo FLIP!
      window.scrollTo({ top: 0, behavior: 'auto' });

      const rail = document.getElementById('pf-menu-rail');
      bindSidePrefabRail(rail);
      requestAnimationFrame(() => syncSidePrefabRailActive(rail, p.id, false));
    }

    lastPrefabId = p.id;

    const paneReal = document.getElementById('pf-pane-realistic');
    const pane3d = document.getElementById('pf-pane-3d');
    const paneSec = document.getElementById('pf-pane-section');
    const infoReal = document.getElementById('pf-panel-realistic-info');
    const ctrls3d = document.getElementById('pf-panel-3d-ctrls');
    const loader = document.getElementById('pf-loader');
    const tip = document.getElementById('pf-tip');
    const partsUl = document.getElementById('pf-parts');

    // Esegui Zoom + Traslazione Laterale (sia dal click scheda catalogo sia dal cambio pezzo nel menu!)
    runPrefabZoomLateralTransition(paneReal, prevIdSnapshot, p, cardOrigin);

    function ensure3DInitialized() {
      if (pageViewer) return;
      pageViewer = new BlenderGLBViewer(document.getElementById('pf-canvas'), p.glb, {
        autoRotate: true,
        onSceneLoaded: (parts) => {
          loader.classList.add('is-hidden');
          partsUl.innerHTML = parts
            .map(
              (pt) => `
            <li><button type="button" data-part="${esc(pt.partId)}">
              <span class="sw" style="background:${rgbCss(pt.color)}"></span>${esc(pt.partLabel)}
            </button></li>`
            )
            .join('');
        },
        onPartHover: (hit) => {
          if (hit) {
            tip.textContent = hit.partLabel;
            tip.classList.add('is-on');
          } else {
            tip.classList.remove('is-on');
          }
        },
        onPartClick: (hit) => markPart(hit.partId)
      });
    }

    function setPrefabViewMode(mode) {
      if (mode !== 'realistic') clearComposeFX();
      document.querySelectorAll('[data-pf-view]').forEach((b) =>
        b.classList.toggle('is-active', b.dataset.pfView === mode)
      );
      paneReal.hidden = mode !== 'realistic';
      pane3d.hidden = mode !== '3d';
      paneSec.hidden = mode !== 'section';

      if (mode === '3d') {
        infoReal.hidden = true;
        ctrls3d.hidden = false;
        ctrls3d.style.display = 'flex';
        ensure3DInitialized();
        setTimeout(() => pageViewer?._resize(), 20);
      } else {
        infoReal.hidden = false;
        ctrls3d.hidden = true;
        ctrls3d.style.display = 'none';
      }
    }

    document.querySelectorAll('[data-pf-view]').forEach((btn) => {
      btn.addEventListener('click', () => setPrefabViewMode(btn.dataset.pfView));
    });
    document.getElementById('pf-go-3d-btn')?.addEventListener('click', () => setPrefabViewMode('3d'));
    document.getElementById('pf-side-go-3d')?.addEventListener('click', () => setPrefabViewMode('3d'));

    function markPart(partId) {
      if (!pageViewer) return;
      const same =
        pageViewer.selectedPartId === partId &&
        document.querySelector(`#pf-parts [data-part="${CSS.escape(partId)}"].is-on`);
      pageViewer.setSelectedPart(same ? null : partId);
      partsUl.querySelectorAll('[data-part]').forEach((b) =>
        b.classList.toggle('is-on', !same && b.dataset.part === partId)
      );
    }

    partsUl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-part]');
      if (!b) return;
      if (!pageViewer) setPrefabViewMode('3d');
      markPart(b.dataset.part);
    });

    document.querySelectorAll('#pf-pane-3d [data-cam]').forEach((b) =>
      b.addEventListener('click', () => {
        pageViewer?.setCameraPreset(b.dataset.cam);
        document.querySelectorAll('#pf-pane-3d [data-cam]').forEach((x) => x.classList.toggle('is-on', x === b));
      })
    );

    const explode = document.getElementById('pf-explode');
    explode.addEventListener('input', () => pageViewer?.setExplode(explode.value / 100));

    const clipOn = document.getElementById('pf-clip-on');
    const clip = document.getElementById('pf-clip');
    const applyClip = () => {
      clip.disabled = !clipOn.checked;
      pageViewer?.setSectionClip(clipOn.checked, clip.value / 100);
    };
    clipOn.addEventListener('change', applyClip);
    clip.addEventListener('input', applyClip);

    document.getElementById('pf-wire').addEventListener('click', (e) => {
      if (!pageViewer) return;
      pageViewer.setWireframe(!pageViewer.wireframe);
      e.currentTarget.classList.toggle('is-on', pageViewer.wireframe);
    });
    document.getElementById('pf-rotate').addEventListener('click', (e) => {
      if (!pageViewer) return;
      pageViewer.setAutoRotate(!pageViewer.autoRotate);
      e.currentTarget.classList.toggle('is-on', pageViewer.autoRotate);
    });
    document.getElementById('pf-reset').addEventListener('click', () => {
      if (!pageViewer) return;
      pageViewer.resetView();
      explode.value = 0;
      clipOn.checked = false;
      clip.disabled = true;
      document.getElementById('pf-wire').classList.remove('is-on');
      partsUl.querySelectorAll('.is-on').forEach((b) => b.classList.remove('is-on'));
    });

    function startPresentation() {
      if (!window.MorettiPresentation) return;
      window.MorettiPresentation.play(p, {
        onExplore: () => {
          setPrefabViewMode('3d');
          document.getElementById('pf-layout')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }
    document.querySelectorAll('[data-play-pres]').forEach((b) => b.addEventListener('click', startPresentation));

    // Al click su un pezzo (catalogo, menu laterale, prec./succ.) il render si ingrandisce
    // in un riquadro che chiede se avviare la presentazione 3D
    if (firstRenderDone && window.MorettiPresentation) {
      clearTimeout(presAutoTimer);
      presAutoTimer = setTimeout(() => {
        if (location.hash !== '#/prefabbricato/' + p.id) return;
        window.MorettiPresentation.offer(p, {
          fromEl: paneReal.hidden ? null : paneReal,
          onExplore: () => {
            setPrefabViewMode('3d');
            document.getElementById('pf-layout')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      }, isInPlaceSwap ? 650 : 1000);
    }

    return { inPlaceSwap: isInPlaceSwap };
  }

  /* ------------------------------------------------------------------------
     VISTA: STORIA & AZIENDA CINEMATOGRAFICA (ISPIRATA A KALIBRO DIGITAL STUDIO)
     - Atmosfera dark cinema ossidiana + grana pellicola + righello verticale .kl-vscale
     - Tipografia cinetica Archivo pieno / contorno cavo (.kl-stroke) con maschere .kl-mask
     - Card 3D tilt + spotlight radiale al cursore + squadrette angolari rosse (.kl-card)
     - Pulsanti con onda per singolo carattere (.kl-wave-btn)
     - Cronistoria scrubbed stile #metodo Kalibro con binario scaleY(--mtp), barre --fill,
       palco sticky traslucido e Odometro verticale rotante 1967 → 2027
     ------------------------------------------------------------------------ */
  function viewCompany() {
    lastPrefabId = null;

    app.innerHTML = `
      <div class="kl-world" id="kl-world">
        <!-- SEGNALIBRO VERTICALE D'ARCHIVIO -->
        <nav class="kl-vscale" aria-label="Indice capitoli Storia Moretti">
          <div class="kl-vscale__ticks">
            <button type="button" class="kl-vscale__btn is-on" data-kl-jump="kl-sec-manifesto" data-kl-lbl="I · Il Manifesto" aria-label="Vai al Manifesto">
              <span class="kl-vscale__tick"></span>
            </button>
            <button type="button" class="kl-vscale__btn" data-kl-jump="kl-sec-metodo" data-kl-lbl="II · L’Evoluzione 1967–2027" aria-label="Vai alla Cronistoria 1967-2027">
              <span class="kl-vscale__tick"></span>
            </button>
            <button type="button" class="kl-vscale__btn" data-kl-jump="kl-sec-poli" data-kl-lbl="III · Gli Stabilimenti" aria-label="Vai ai Poli Operativi">
              <span class="kl-vscale__tick"></span>
            </button>
            <button type="button" class="kl-vscale__btn" data-kl-jump="kl-sec-cert" data-kl-lbl="IV · Qualità &amp; Ambiente" aria-label="Vai alle Certificazioni">
              <span class="kl-vscale__tick"></span>
            </button>
          </div>
          <span class="kl-vscale__lbl" id="kl-vscale-lbl">I · Il Manifesto</span>
        </nav>

        <!-- CAPITOLO I: MANIFESTO DI FAMIGLIA & TRIADE VITRUVIANA -->
        <section class="kl-sec" id="kl-sec-manifesto">
          <div class="wrap">
            <div class="kl-hero-grid">
              <div class="kl-reveal is-in">
                <span class="kl-tag">Da una visione, un’impresa di famiglia · Dal 1967</span>
                <h1 class="kl-h1">
                  <span class="kl-mask"><span class="kl-line" style="--li:0">Più di venti</span></span>
                  <span class="kl-mask"><span class="kl-line" style="--li:1"><span class="kl-stroke">generazioni</span></span></span>
                  <span class="kl-mask"><span class="kl-line" style="--li:2">di <span class="kl-stroke--red">costruttori.</span></span></span>
                </h1>
                <p class="kl-lead kl-fade" style="margin-top:22px">
                  Costruire è una vocazione inscritta nella memoria della famiglia Moretti. Dal 1967 <b>Moretti Modular Contractor</b>
                  — parte della <b>Holding Gruppo Terra Moretti</b> — custodisce la cultura del cantiere italiano traducendola, decennio dopo decennio,
                  in architettura modulare d’autore: progettazione parametrica BIM, produzione multi-materiale e opere chiavi in mano.
                </p>
                <div class="kl-fade" style="margin-top:32px;display:flex;gap:14px;flex-wrap:wrap">
                  ${waveActionBtn('Percorri il tempo 1967–2027 ↓', 'btn-kl-jump-tl')}
                  ${waveBtn('Esplora le 69 Opere →', '#/realizzazioni')}
                </div>
              </div>

              <div class="kl-reveal is-in">
                <div class="kl-hero-photo">
                  ${img('https://www.morettimodular.it/wp-content/uploads/2023/07/famiglia-moretti.jpg', 'Famiglia Moretti', 'assets/images/corporate-hq.jpg', '', true)}
                  <div class="kl-hero-photo__meta">
                    <span>Erbusco, Franciacorta</span>
                    <span>Famiglia Moretti · Gruppo Terra Moretti</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- TRIADE VITRUVIANA SU COLONNE CLASSICHE APERTE -->
            <div class="kl-pillars">
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <span class="kl-pillar-idx">I. Firmitas</span>
                  <h3>Solidità Strutturale</h3>
                  <p>Calcestruzzo precompresso ad altissima resistenza, legno lamellare GL28h–GL32c, nodi antisismici dissipativi e durabilità certificata in stabilimento.</p>
                </article>
              </div>
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <span class="kl-pillar-idx">II. Utilitas</span>
                  <h3>Funzionalità su Misura</h3>
                  <p>Grandi luci libere fino a 84 metri, integrazione impiantistica nativa in BIM, isolamento termico U = 0,22 W/m²K e tempi di consegna certi.</p>
                </article>
              </div>
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <span class="kl-pillar-idx">III. Venustas</span>
                  <h3>Bellezza Architettonica</h3>
                  <p>Dialogo con i grandi maestri dell’architettura internazionale, matrici su disegno, pietra naturale, volte per cantine e cemento fotocatalitico.</p>
                </article>
              </div>
            </div>

            <!-- GUIDA DI FAMIGLIA -->
            <div class="kl-leaders">
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <div class="kl-leader-inner">
                    ${img('https://www.morettimodular.it/wp-content/uploads/2023/05/VittorioMoretti2.jpg', 'Vittorio Moretti', 'assets/images/corporate-hq.jpg')}
                    <div>
                      <span class="kl-pillar-idx">Fondatore e Presidente</span>
                      <h3>Vittorio Moretti</h3>
                      <p>Fondatore nel 1967 di Moretti e Presidente della Holding Gruppo Terra Moretti: ha trasformato il prefabbricato industriale in architettura d’autore, unendo costruzioni, grandi cantine vitivinicole e alta ospitalità.</p>
                    </div>
                  </div>
                </article>
              </div>
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <div class="kl-leader-inner">
                    ${img('https://www.morettimodular.it/wp-content/uploads/2023/07/ValentinaMoretti-1024x683.jpg', 'Valentina Moretti', 'assets/images/corporate-hq.jpg')}
                    <div>
                      <span class="kl-pillar-idx">Vicepresidente · Architettura &amp; Sostenibilità</span>
                      <h3>Valentina Moretti</h3>
                      <p>Laureata all’Accademia di Architettura di Mendrisio, guida la ricerca progettuale, il sistema MORE (finalista Compasso d’Oro) e la roadmap strategica <b>Verso Futura 2027</b>.</p>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        <!-- CAPITOLO II: CRONISTORIA EVOLUTIVA 1967 → 2027 CON FILO A PIOMBO & ODOMETRO -->
        <section class="kl-tl-section" id="kl-sec-metodo" data-era-phase="roots" aria-label="Linea del tempo evolutiva Moretti 1967-2027">
          <div class="wrap">
            <div class="kl-tl-header kl-reveal">
              <div>
                <span class="kl-tag">Cronistoria Evolutiva · 1967 – 2027</span>
                <h2 class="kl-h2">
                  <span class="kl-mask"><span class="kl-line" style="--li:0">Sessant’anni di</span></span>
                  <span class="kl-mask"><span class="kl-line" style="--li:1"><span class="kl-stroke">evoluzione</span> costruttiva.</span></span>
                </h2>
              </div>
              <div class="kl-wheel-pill">
                <span class="wtl-mouse-ico" aria-hidden="true"></span>
                <span>Scorri con la rotella attraverso i decenni</span>
              </div>
            </div>

            <div class="kl-tl-grid">
              <!-- COLONNA SINISTRA: FILO A PIOMBO CRONOLOGICO APERTO -->
              <ul class="kl-mt-list" id="kl-mt-list">
                ${TIMELINE.map(
                  (t, i) => `
                  <li class="kl-mt-item ${i === 0 ? 'is-on' : ''}" data-tstep="${i}" tabindex="0">
                    <span class="kl-mt-dot" aria-hidden="true"></span>
                    <div class="kl-mt-head">
                      <span class="kl-mt-year">${esc(t.year)}</span>
                      <span class="kl-mt-era">${ROMAN[i] || t.step} · ${esc(t.era)}</span>
                    </div>
                    <div class="kl-mt-title">${esc(t.title)}</div>
                    <div class="kl-mt-expand">
                      <div>
                        <div class="kl-mt-desc">
                          <strong style="color:var(--ink);display:block;margin-bottom:6px">${esc(t.subtitle)}</strong>
                          ${esc(t.narrative)}
                        </div>
                      </div>
                    </div>
                    <span class="kl-mt-bar" aria-hidden="true"><i></i></span>
                  </li>`
                ).join('')}
              </ul>

              <!-- COLONNA DESTRA: TAVOLA STORICA STICKY CON ODOMETRO DEGLI ANNI -->
              <div class="kl-mt-stage" id="kl-mt-stage">
                <div class="kl-stage-top">
                  <div class="kl-odo-wrap">
                    <span class="kl-odo-tot">Capitolo</span>
                    <span class="kl-odo-win" aria-live="polite">
                      <span class="kl-odo-track" id="kl-odo-track">
                        ${TIMELINE.map((t, i) => `<i>${ROMAN[i] || esc(t.step)}</i>`).join('')}
                      </span>
                    </span>
                    <span class="kl-odo-tot">di XI</span>
                  </div>
                  <div class="kl-year-win" aria-hidden="true">
                    <div class="kl-year-track" id="kl-year-track">
                      ${TIMELINE.map((t) => `<span>${esc(t.year)}</span>`).join('')}
                    </div>
                  </div>
                </div>

                <div class="kl-stage-visuals" id="kl-stage-visuals">
                  ${TIMELINE.map(
                    (t, i) => `
                    <div class="kl-ms-slide ${i === 0 ? 'is-active' : ''}" data-mslide="${i}">
                      ${img(t.img, t.year + ' — ' + t.title, t.fallback, '', i < 2)}
                      <div class="kl-ms-stat">
                        <strong>${esc(t.statValue)}</strong>
                        <span>${esc(t.statLabel)}</span>
                      </div>
                    </div>`
                  ).join('')}
                </div>

                <div class="kl-stage-caption">
                  <div class="kl-stage-innov" id="kl-stage-innov">
                    <b>Traguardo tecnico:</b><span>${esc(TIMELINE[0].innovation)}</span>
                  </div>
                  <div class="kl-stage-controls">
                    <div style="display:flex;gap:8px">
                      <button type="button" class="wtl-nav-btn" id="kl-tl-prev">← Epoca prec.</button>
                      <button type="button" class="wtl-nav-btn" id="kl-tl-next">Epoca succ. →</button>
                    </div>
                    <div id="kl-stage-cta"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- CAPITOLO III: I TRE POLI OPERATIVI -->
        <section class="kl-sec" id="kl-sec-poli">
          <div class="wrap">
            <div class="kl-reveal">
              <span class="kl-tag">Radicamento Industriale &amp; Orizzonte Europeo</span>
              <h2 class="kl-h2">
                <span class="kl-mask"><span class="kl-line" style="--li:0">I tre poli</span></span>
                <span class="kl-mask"><span class="kl-line" style="--li:1"><span class="kl-stroke">operativi</span> Moretti.</span></span>
              </h2>
            </div>

            <div class="kl-pillars">
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <span class="kl-pillar-idx">I · 1967 · 110.000 m²</span>
                  <h3>Sede Storica di Erbusco (BS)</h3>
                  <p>Via Gandhi 9, Franciacorta · Direzione Generale, Ingegneria R&amp;D BIM, prefabbricazione in calcestruzzo (CPR CE 0482) e linea interna di Legno Lamellare PEFC attiva dal 1984.</p>
                </article>
              </div>
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <span class="kl-pillar-idx">II · 2000 · 160.000 m²</span>
                  <h3>Polo Industriale di Balocco (VC)</h3>
                  <p>Lungo l’asse Torino–Milano · Dedicato alle grandi maglie logistiche e industriali, travi precompresse fino a 42 m e tegoli Dallone, Filante e Deltaplano (CPR CE 0483).</p>
                </article>
              </div>
              <div class="kl-tilt-wrap kl-reveal">
                <article class="kl-card kl-fade">
                  <span class="kl-pillar-idx">III · 2013 · Svizzera</span>
                  <h3>Sede Internazionale di Lugano</h3>
                  <p>Canton Ticino · Presidio diretto per commesse modulari chiavi in mano, centri direzionali, hospitality e realizzazioni ad alta complessità architettonica sul territorio elvetico.</p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <!-- CAPITOLO IV: GOVERNANCE, EPD & CERTIFICAZIONI -->
        <section class="kl-sec" id="kl-sec-cert" style="border-bottom:none">
          <div class="wrap">
            <div class="kl-reveal">
              <span class="kl-tag">Governance, Qualità &amp; Sostenibilità Certificata</span>
              <h2 class="kl-h2">
                <span class="kl-mask"><span class="kl-line" style="--li:0">Certificazioni, EPD</span></span>
                <span class="kl-mask"><span class="kl-line" style="--li:1"><span class="kl-stroke">&amp; riconoscimenti.</span></span></span>
              </h2>

              <table class="kl-cert-table kl-fade">
                <tbody>
                  <tr><th scope="row">Sistemi Qualità &amp; Sicurezza</th><td>UNI EN ISO 9001 (linee Prefabbricato C.A. e Legno Lamellare) · UNI ISO 45001:2018 Salute e Sicurezza</td></tr>
                  <tr><th scope="row">Marcatura CE &amp; Prodotto</th><td>CPR 0482 CE Erbusco · CPR 0483 CE Balocco · CP DOC 262 · Prestazioni energetiche pannelli UNI EN ISO 6946</td></tr>
                  <tr><th scope="row">5 Dichiarazioni EPD &amp; Carbon</th><td>EPD verificate per Light Panels, Therm Panels, Solid Panels, Structures e Glulam · Carbon Footprint ISO 14067 Bureau Veritas · Catena PEFC</td></tr>
                  <tr><th scope="row">Attestazioni SOA Pubbliche</th><td>Categoria OG1 Classifica VIII · OS13 Classifica VIII (Prefabbricati C.A.) · OS32 Classifica VII (Strutture in Legno) · OS6 Classifica II</td></tr>
                  <tr><th scope="row">Protocolli Green Building</th><td>LEED Platinum (Scuola Bagnolo Mella) · LEED Gold (Il Centro Arese, Balocco Logistics, Studentato Aparto) · BREEAM Very Good (Nave de Vero, To Dream) · CasaClima nZEB</td></tr>
                  <tr><th scope="row">Premi di Architettura e Design</th><td>Sistema MORE: ADI Design Index 2015, 1° Premio Klimahouse Trend, Finalista Compasso d’Oro 2016 e Premio Nazionale Innovazione al Quirinale · Premio RĒGULA</td></tr>
                </tbody>
              </table>

              <div class="kl-fade" style="margin-top:42px;display:flex;gap:14px;flex-wrap:wrap">
                ${waveBtn('Esplora i 20 Pezzi Prefabbricati →', '#/prefabbricati')}
                ${waveBtn('Contatta l’Ufficio Tecnico →', '#/contatti')}
              </div>
            </div>
          </div>
        </section>
      </div>`;

    initKalibroCompanyMotion();
  }

  function initKalibroCompanyMotion() {
    const world = document.getElementById('kl-world');
    if (!world) return;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. IntersectionObserver per rivelazioni tipografiche mascherate (.kl-reveal)
    const revealEls = Array.from(world.querySelectorAll('.kl-reveal'));
    let revealObserver = null;
    if ('IntersectionObserver' in window && !reducedMotion) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
      );
      revealEls.forEach((el) => {
        if (!el.classList.contains('is-in')) revealObserver.observe(el);
      });
    } else {
      revealEls.forEach((el) => el.classList.add('is-in'));
    }

    // 2. Segnalibro verticale sinistro (.kl-vscale)
    const vscaleBtns = Array.from(world.querySelectorAll('[data-kl-jump]'));
    const vscaleLbl = document.getElementById('kl-vscale-lbl');
    const secTargets = vscaleBtns
      .map((btn) => ({ btn, sec: document.getElementById(btn.dataset.klJump), lbl: btn.dataset.klLbl }))
      .filter((x) => x.sec);

    vscaleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sec = document.getElementById(btn.dataset.klJump);
        if (!sec) return;
        const y = window.scrollY + sec.getBoundingClientRect().top - 115;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      });
    });

    // 3. Cronistoria #kl-sec-metodo: Filo a Piombo Evolutivo + Odometro + Rotella
    const tlSection = document.getElementById('kl-sec-metodo');
    const listEl = document.getElementById('kl-mt-list');
    const stageEl = document.getElementById('kl-mt-stage');
    const odoTrack = document.getElementById('kl-odo-track');
    const yearTrack = document.getElementById('kl-year-track');
    const innovEl = document.getElementById('kl-stage-innov');
    const ctaWrap = document.getElementById('kl-stage-cta');
    const prevBtn = document.getElementById('kl-tl-prev');
    const nextBtn = document.getElementById('kl-tl-next');
    const items = listEl ? Array.from(listEl.querySelectorAll('.kl-mt-item')) : [];
    const slides = stageEl ? Array.from(stageEl.querySelectorAll('.kl-ms-slide')) : [];

    let activeIdx = -1;
    let manualLockUntil = 0;
    let wheelStepCooldown = 0;
    let rafPending = false;

    function applyActiveStep(idx) {
      const clamped = Math.max(0, Math.min(TIMELINE.length - 1, idx));
      if (clamped === activeIdx) return;
      activeIdx = clamped;
      const t = TIMELINE[clamped];

      // Evoluzione visiva delle epoche: Radici (1967-1980) -> Materia & Maestri (1984-2013) -> Futuro (2015-2027)
      if (tlSection) {
        tlSection.dataset.eraPhase = clamped <= 3 ? 'roots' : clamped <= 7 ? 'craft' : 'future';
      }

      items.forEach((li, i) => {
        li.classList.toggle('is-past', i < clamped);
        li.classList.toggle('is-on', i === clamped);
      });
      slides.forEach((sl, i) => {
        sl.classList.toggle('is-active', i === clamped);
      });

      if (odoTrack) odoTrack.style.transform = `translate3d(0, -${clamped * 38}px, 0)`;
      if (yearTrack) yearTrack.style.transform = `translate3d(0, -${clamped * 56}px, 0)`;
      if (innovEl) {
        innovEl.innerHTML = `<b>Traguardo tecnico:</b><span>${esc(t.innovation)}</span>`;
      }
      if (ctaWrap) {
        if (t.relatedRoute && t.relatedRoute !== '#/azienda') {
          ctaWrap.innerHTML = waveBtn('Approfondisci →', t.relatedRoute);
        } else {
          ctaWrap.innerHTML = '';
        }
      }
      if (prevBtn) prevBtn.disabled = clamped === 0;
      if (nextBtn) nextBtn.disabled = clamped === TIMELINE.length - 1;
    }

    function scrollToStep(targetIdx) {
      const clamped = Math.max(0, Math.min(TIMELINE.length - 1, targetIdx));
      const li = items[clamped];
      if (!li) return;
      manualLockUntil = performance.now() + 520;
      applyActiveStep(clamped);

      const totalRatio = TIMELINE.length > 1 ? clamped / (TIMELINE.length - 1) : 1;
      listEl?.style.setProperty('--mtp', Math.max(0.05, totalRatio).toFixed(4));
      items.forEach((item, i) => {
        item.style.setProperty('--fill', i < clamped ? '1' : i === clamped ? '0.65' : '0');
      });

      const targetY = window.scrollY + li.getBoundingClientRect().top - Math.max(175, window.innerHeight * 0.28);
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
    }

    function syncScrollState() {
      rafPending = false;

      // Aggiorna righello verticale sinistro (.kl-vscale)
      const spyLine = window.innerHeight * 0.42;
      let activeSecEntry = secTargets[0];
      for (const entry of secTargets) {
        const r = entry.sec.getBoundingClientRect();
        if (r.top <= spyLine) activeSecEntry = entry;
      }
      if (activeSecEntry) {
        secTargets.forEach((entry) => entry.btn.classList.toggle('is-on', entry === activeSecEntry));
        if (vscaleLbl) vscaleLbl.textContent = activeSecEntry.lbl;
      }

      if (!listEl || !items.length) return;

      const listRect = listEl.getBoundingClientRect();
      const readLine = window.innerHeight * 0.42;
      const rawProgress = (readLine - listRect.top) / Math.max(1, listRect.height);
      const clampedProgress = Math.max(0.04, Math.min(1, rawProgress));
      listEl.style.setProperty('--mtp', clampedProgress.toFixed(4));

      let bestIdx = 0;
      let bestDist = Infinity;

      items.forEach((li, i) => {
        const r = li.getBoundingClientRect();
        const center = r.top + r.height * 0.45;
        const dist = Math.abs(center - readLine);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
        const itemFill = Math.max(0, Math.min(1, (readLine - r.top) / Math.max(1, r.height)));
        li.style.setProperty('--fill', itemFill.toFixed(3));
      });

      if (performance.now() >= manualLockUntil) {
        applyActiveStep(bestIdx);
      }
    }

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(syncScrollState);
      }
    };

    // Rotella passo-passo quando il puntatore è sopra il palco sticky destro (su desktop)
    const onStageWheel = (e) => {
      if (window.innerWidth <= 1150) return;
      if (Math.abs(e.deltaY) < 8) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if ((activeIdx <= 0 && dir < 0) || (activeIdx >= TIMELINE.length - 1 && dir > 0)) {
        return;
      }
      e.preventDefault();
      const now = performance.now();
      if (now < wheelStepCooldown) return;
      wheelStepCooldown = now + 320;
      scrollToStep(activeIdx + dir);
    };

    document.getElementById('btn-kl-jump-tl')?.addEventListener('click', () => {
      const sec = document.getElementById('kl-sec-metodo');
      if (!sec) return;
      const y = window.scrollY + sec.getBoundingClientRect().top - 130;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    });

    items.forEach((li, i) => {
      li.addEventListener('click', () => scrollToStep(i));
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          scrollToStep(i);
        }
      });
    });

    prevBtn?.addEventListener('click', () => scrollToStep(activeIdx - 1));
    nextBtn?.addEventListener('click', () => scrollToStep(activeIdx + 1));

    window.addEventListener('scroll', onScroll, { passive: true });
    stageEl?.addEventListener('wheel', onStageWheel, { passive: false });

    cleanupPageListeners = () => {
      window.removeEventListener('scroll', onScroll);
      stageEl?.removeEventListener('wheel', onStageWheel);
      if (revealObserver) revealObserver.disconnect();
    };

    applyActiveStep(0);
    syncScrollState();
  }

  /* ------------------------------------------------------------------------
     VISTE: CONTATTI E 404
     ------------------------------------------------------------------------ */
  function viewContacts() {
    lastPrefabId = null;
    const asked = sessionStorage.getItem('askPrefab');
    sessionStorage.removeItem('askPrefab');
    const pf = asked && prefabById[asked];
    app.innerHTML = `
      <section class="section">
        <div class="wrap contact-grid reveal">
          <div>
            <span class="kicker">Contatti &amp; Direzione Tecnica</span>
            <h1 class="h2">Parliamo del <span class="kl-stroke">tuo progetto.</span></h1>
            <div class="rule"></div>
            <p class="lead" style="margin-bottom:20px">Il team di ingegneria e architettura Moretti affianca committenti e progettisti dallo studio di fattibilità parametrica BIM fino alla consegna chiavi in mano.</p>
            <dl class="facts">
              <div><dt>Sede Legale</dt><dd>Via Gandhi, 9 — 25030 Erbusco (BS)</dd></div>
              <div><dt>Stabilimenti</dt><dd>Erbusco (BS) · Balocco (VC)</dd></div>
              <div><dt>Sede Svizzera</dt><dd>Lugano (Canton Ticino, CH)</dd></div>
              <div><dt>Telefono</dt><dd><a href="tel:+390307718111">+39 030 7718111</a></dd></div>
              <div><dt>Email</dt><dd><a href="mailto:info@morettimodular.it">info@morettimodular.it</a></dd></div>
            </dl>
          </div>
          <form class="form" id="contact-form">
            <label>Nome e cognome<input required name="name" /></label>
            <label>Email aziendale<input required type="email" name="email" /></label>
            <label>Settore d’intervento
              <select name="sector">${SECTORS.map((s) => `<option>${esc(SECTOR_IT[s])}</option>`).join('')}</select>
            </label>
            <label>Messaggio<textarea required name="msg">${pf ? esc(`Richiedo scheda tecnica e file BIM per il pezzo prefabbricato: ${pf.title}.`) : ''}</textarea></label>
            <button class="btn btn--red" type="submit">Invia richiesta all’ufficio tecnico</button>
            <div class="form__ok" id="form-ok" role="status">Grazie! La richiesta è stata registrata: verrai ricontattato dall’ufficio tecnico Moretti.</div>
          </form>
        </div>
      </section>`;
    document.getElementById('contact-form').addEventListener('submit', (e) => {
      e.preventDefault();
      e.target.reset();
      document.getElementById('form-ok').classList.add('is-on');
    });
  }

  function viewNotFound() {
    lastPrefabId = null;
    app.innerHTML = `<section class="section"><div class="wrap"><h1 class="h2">Pagina non trovata</h1><p style="margin:16px 0"><a class="btn" href="#/">Torna alla home</a></p></div></section>`;
  }

  /* ------------------------------------------------------------------------
     MODALE 3D DELLE OPERE
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('viewer-modal');

  function open3D(projectId) {
    const p = projectById[projectId];
    if (!p) return;
    closeModalViewer();

    document.getElementById('vm-title').textContent = `${p.title} — ${p.location}`;
    document.getElementById('vm-kicker').textContent = `Ricostruzione 3D · ${SECTOR_IT[p.sector] || p.sector}`;
    const photoRef = document.getElementById('vm-photo-ref');
    if (photoRef) {
      photoRef.innerHTML = `${img(p.photos[0], p.title, p.fallback)}<figcaption><span>Foto realizzazione</span><a href="#/opera/${p.id}" data-close-modal>Scheda opera →</a></figcaption>`;
    }
    document.getElementById('vm-explode').value = 0;
    document.getElementById('vm-wire').classList.remove('is-on');
    document.getElementById('vm-rotate').classList.add('is-on');
    document.getElementById('vm-parts').innerHTML = '';
    document.getElementById('vm-prefabs').innerHTML = p.prefabs
      .map((pid) => prefabById[pid])
      .filter(Boolean)
      .map((pf) => `<a class="tag" href="#/prefabbricato/${pf.id}" data-close-modal><b>${pf.num}</b>${esc(pf.shortName)}</a>`)
      .join('');

    const old = document.getElementById('vm-canvas');
    const canvas = document.createElement('canvas');
    canvas.id = 'vm-canvas';
    canvas.setAttribute('aria-label', 'Modello 3D ' + p.title);
    old.replaceWith(canvas);

    const loader = document.getElementById('vm-loader');
    const tip = document.getElementById('vm-tip');
    loader.classList.remove('is-hidden');
    modal.hidden = false;
    document.body.classList.add('modal-open');

    modalViewer = new BlenderGLBViewer(canvas, p.glb, {
      autoRotate: true,
      onSceneLoaded: (parts) => {
        loader.classList.add('is-hidden');
        document.getElementById('vm-parts').innerHTML = parts
          .map(
            (pt) => `
          <li><button type="button" data-part="${esc(pt.partId)}">
            <span class="sw" style="background:${rgbCss(pt.color)}"></span>${esc(pt.partLabel)}
            ${pt.prefabLink && prefabById[pt.prefabLink] ? `<span class="lnk">${prefabById[pt.prefabLink].num} ›</span>` : ''}
          </button></li>`
          )
          .join('');
      },
      onPartHover: (hit) => {
        if (hit) {
          tip.textContent = hit.partLabel;
          tip.classList.add('is-on');
        } else {
          tip.classList.remove('is-on');
        }
      },
      onPartClick: (hit) => selectModalPart(hit.partId)
    });
    document.getElementById('vm-close').focus();
  }

  function selectModalPart(partId) {
    if (!modalViewer) return;
    modalViewer.setSelectedPart(partId);
    document.querySelectorAll('#vm-parts [data-part]').forEach((b) =>
      b.classList.toggle('is-on', b.dataset.part === partId)
    );
  }

  function closeModalViewer() {
    if (modalViewer) {
      modalViewer.destroy();
      modalViewer = null;
    }
  }

  function closeModal() {
    closeModalViewer();
    modal.hidden = true;
    document.body.classList.remove('modal-open');
  }

  document.getElementById('vm-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('[data-close-modal]')) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) {
      closeModal();
    }
  });
  document.getElementById('vm-explode').addEventListener('input', (e) => modalViewer?.setExplode(e.target.value / 100));
  document.querySelectorAll('[data-vm-cam]').forEach((b) =>
    b.addEventListener('click', () => modalViewer?.setCameraPreset(b.dataset.vmCam))
  );
  document.getElementById('vm-wire').addEventListener('click', (e) => {
    if (!modalViewer) return;
    modalViewer.setWireframe(!modalViewer.wireframe);
    e.currentTarget.classList.toggle('is-on', modalViewer.wireframe);
  });
  document.getElementById('vm-rotate').addEventListener('click', (e) => {
    if (!modalViewer) return;
    modalViewer.setAutoRotate(!modalViewer.autoRotate);
    e.currentTarget.classList.toggle('is-on', modalViewer.autoRotate);
  });
  document.getElementById('vm-parts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-part]');
    if (!b) return;
    const link = e.target.closest('.lnk');
    if (link) {
      const node = modalViewer?.getPartsList().find((x) => x.partId === b.dataset.part);
      if (node?.prefabLink) {
        closeModal();
        location.hash = `#/prefabbricato/${node.prefabLink}`;
        return;
      }
    }
    selectModalPart(b.dataset.part);
  });

  document.addEventListener('click', (e) => {
    const pfCard = e.target.closest('.pf-card');
    if (pfCard) {
      const href = pfCard.getAttribute('href') || '';
      const m = href.match(/#\/prefabbricato\/([^/]+)/);
      const vis = pfCard.querySelector('.pf-card__visual');
      if (m && vis) {
        const r = vis.getBoundingClientRect();
        pendingPrefabCardOrigin = {
          id: decodeURIComponent(m[1]),
          rect: { left: r.left, top: r.top, width: r.width, height: r.height }
        };
      }
    }
    const b = e.target.closest('[data-open3d]');
    if (b) {
      e.preventDefault();
      open3D(b.dataset.open3d);
    }
    const ask = e.target.closest('[data-ask-prefab]');
    if (ask) sessionStorage.setItem('askPrefab', ask.dataset.askPrefab);
  });

  /* ------------------------------------------------------------------------
     ROUTER CON TRANSIZIONE ESCLUSIVA TRA MACRO-CATEGORIE
     (Nessuna transizione a schermo intero all'interno della stessa categoria!)
     ------------------------------------------------------------------------ */
  const ptOverlay = document.getElementById('page-transition');
  const ptDestLabel = document.getElementById('pt-dest-label');

  function getMacroCategory(name) {
    if (name === 'realizzazioni' || name === 'opera') return 'realizzazioni';
    if (name === 'prefabbricati' || name === 'prefabbricato') return 'prefabbricati';
    if (name === 'home' || name === 'azienda' || name === 'contatti') return name;
    return 'other';
  }

  function getRouteDestinationLabel(name, param) {
    switch (name) {
      case 'home': return 'Prologo · Costruiamo su valori umani';
      case 'realizzazioni': return 'Capitolo I · Le opere';
      case 'opera': {
        const pr = projectById[param];
        return pr ? `Realizzazioni · ${pr.title}` : 'Realizzazioni · Opera';
      }
      case 'prefabbricati': return 'Capitolo II · I pezzi';
      case 'prefabbricato': {
        const pf = prefabById[param];
        return pf ? `Prefabbricati · ${pf.num}. ${pf.shortName}` : 'Pezzi Prefabbricati';
      }
      case 'azienda': return 'Capitolo III · La storia';
      case 'contatti': return 'Capitolo IV · Il prossimo capitolo';
      default: return 'Moretti Modular Contractor';
    }
  }

  function applyRouteDOM(name, param) {
    destroyPageState();
    if (!modal.hidden) closeModal();
    document.getElementById('main-nav').classList.remove('is-open');

    let result = null;
    switch (name) {
      case 'home': viewHome(); break;
      case 'realizzazioni': viewProjects(); break;
      case 'opera': viewProject(param); break;
      case 'prefabbricati': viewPrefabIndex(); break;
      case 'prefabbricato': result = viewPrefab(param); break;
      case 'azienda': viewCompany(); break;
      case 'contatti': viewContacts(); break;
      default: viewNotFound();
    }
    if (window.MorettiStory && ['home', 'realizzazioni', 'prefabbricati', 'azienda', 'contatti'].includes(name)) {
      app.insertAdjacentHTML('beforeend', window.MorettiStory.nextChapterHTML(name));
    }
    syncNav(name);

    if (result && result.inPlaceSwap) {
      // Se l'utente aveva scorso molto in basso nella scheda, riportalo dolcemente sul palco del pezzo
      if (window.scrollY > 360) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
      app.focus({ preventScroll: true });
    }
  }

  function cancelActiveTransition() {
    if (ptCloseTimer) { clearTimeout(ptCloseTimer); ptCloseTimer = null; }
    if (ptOpenTimer) { clearTimeout(ptOpenTimer); ptOpenTimer = null; }
    ptOverlay?.classList.remove('is-closing', 'is-opening');
    isTransitioning = false;
  }

  function route() {
    const rawHash = location.hash.replace(/^#\/?/, '') || '';
    if (rawHash && !rawHash.includes('/') && document.getElementById(rawHash)) {
      document.getElementById(rawHash).scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const parts = rawHash.split('/');
    const name = parts[0] || 'home';
    const param = parts[1] ? decodeURIComponent(parts[1]) : '';
    const routeKey = `${name}:${param}`;
    const nextMacro = getMacroCategory(name);

    // 1. Primo caricamento assoluto: nessuna transizione
    if (lastRouteKey === null) {
      lastRouteKey = routeKey;
      lastRouteName = name;
      lastMacroCategory = nextMacro;
      applyRouteDOM(name, param);
      firstRenderDone = true;
      return;
    }

    // 2. Rotta identica: non fare nulla
    if (routeKey === lastRouteKey) {
      return;
    }

    // 3. Navigazione INTRA-CATEGORIA o click diretto su una scheda pezzo prefabbricato (.pf-card):
    //    NESSUNA transizione col logo Moretti a tutto schermo! Usa il volo Zoom + Traslazione Laterale!
    if (
      nextMacro === lastMacroCategory ||
      (name === 'prefabbricato' && pendingPrefabCardOrigin && pendingPrefabCardOrigin.id === param)
    ) {
      cancelActiveTransition();
      lastRouteKey = routeKey;
      lastRouteName = name;
      lastMacroCategory = nextMacro;
      applyRouteDOM(name, param);
      return;
    }

    // 4. Cambio MACRO-CATEGORIA (es. Home ↔ Realizzazioni ↔ Prefabbricati ↔ Storia ↔ Contatti):
    //    Esegui la transizione portale/carroponte con il Logo Moretti al centro.
    if (isTransitioning) {
      pendingRoute = true;
      return;
    }

    lastRouteKey = routeKey;
    lastRouteName = name;
    lastMacroCategory = nextMacro;
    isTransitioning = true;

    if (ptDestLabel) {
      ptDestLabel.textContent = getRouteDestinationLabel(name, param);
    }

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const closeMs = reduced ? 60 : 380;
    const openMs = reduced ? 60 : 400;

    ptOverlay.classList.remove('is-opening');
    ptOverlay.classList.add('is-closing');

    ptCloseTimer = setTimeout(() => {
      ptCloseTimer = null;
      applyRouteDOM(name, param);
      ptOverlay.classList.remove('is-closing');
      ptOverlay.classList.add('is-opening');

      ptOpenTimer = setTimeout(() => {
        ptOpenTimer = null;
        ptOverlay.classList.remove('is-opening');
        isTransitioning = false;
        if (pendingRoute) {
          pendingRoute = false;
          route();
        }
      }, openMs);
    }, closeMs);
  }

  document.getElementById('nav-toggle').addEventListener('click', (e) => {
    const open = document.getElementById('main-nav').classList.toggle('is-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  window.addEventListener('hashchange', route);
  route();
})();
