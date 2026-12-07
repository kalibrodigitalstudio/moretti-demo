/* ==========================================================================
   MENU CONTESTUALE MORETTI — tasto destro su tutto il sito
   Si apre dal punto del cursore, l'evidenziatore rosso scivola da una voce
   all'altra, "Vai a" apre un sottomenu, le spunte si disegnano.
   Il menu del browser resta: Maiusc + tasto destro, campi di testo, testo
   selezionato, schermi touch.
   ========================================================================== */
(function (global) {
  'use strict';

  const doc = document;
  const gsap = () => global.gsap;
  const reduce = () => global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const K = isMac ? { mod: '⌘', back: '⌘ [', fwd: '⌘ ]' } : { mod: 'Ctrl', back: 'Alt ←', fwd: 'Alt →' };
  const STORE = 'moretti-menu-prefs';

  /* ---------------- preferenze (restano tra le visite) ---------------- */
  const prefs = Object.assign({ bigText: false, smooth: true }, (() => {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  })());
  function applyPrefs() {
    doc.documentElement.classList.toggle('is-bigtext', !!prefs.bigText);
    doc.documentElement.style.scrollBehavior = prefs.smooth ? '' : 'auto';
  }
  function savePrefs() { try { localStorage.setItem(STORE, JSON.stringify(prefs)); } catch (e) { /* privato */ } }
  applyPrefs();

  /* ---------------- voci ---------------- */
  const PAGES = [
    { label: 'Home', hash: '#/' },
    { label: 'Realizzazioni', hash: '#/realizzazioni' },
    { label: 'Pezzi prefabbricati', hash: '#/prefabbricati' },
    { label: 'Storia & Azienda', hash: '#/azienda' },
    { label: 'Contatti', hash: '#/contatti' },
  ];
  const currentPage = () => {
    const h = location.hash || '#/';
    const hit = PAGES.slice(1).find((p) => h.startsWith(p.hash));
    if (hit) return hit.hash;
    if (/^#\/(opera)/.test(h)) return '#/realizzazioni';
    if (/^#\/(prefabbricato)/.test(h)) return '#/prefabbricati';
    return '#/';
  };
  const go = (hash) => { if (location.hash !== hash) location.hash = hash; else global.scrollTo({ top: 0 }); };

  function copy(text, label) {
    const done = () => toast(label);
    if (navigator.clipboard && global.isSecureContext) navigator.clipboard.writeText(text).then(done, done);
    else {
      const ta = doc.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); } catch (e) { /* niente */ }
      ta.remove(); done();
    }
  }

  function mainItems(link) {
    const items = [];
    if (link) {
      items.push(
        { label: 'Apri in una nuova scheda', icon: 'out', run: () => global.open(link.href, '_blank', 'noopener') },
        { label: 'Copia indirizzo del link', icon: 'link', run: () => copy(link.href, 'Link copiato') },
        { sep: true },
      );
    }
    items.push(
      { label: 'Indietro', kbd: K.back, run: () => history.back() },
      { label: 'Avanti', kbd: K.fwd, run: () => history.forward() },
      { label: 'Ricarica', kbd: `${K.mod} R`, run: () => location.reload() },
      { label: 'Vai a', sub: PAGES.map((p) => ({ label: p.label, current: p.hash === currentPage(), run: () => go(p.hash) })) },
      { sep: true },
      { label: 'Torna su', icon: 'up', run: () => global.scrollTo({ top: 0 }) },
      { label: 'Copia link della pagina', icon: 'link', run: () => copy(location.href, 'Link della pagina copiato') },
      { sep: true },
      { label: 'Testo più grande', check: 'bigText' },
      { label: 'Scorrimento fluido', check: 'smooth' },
      { note: 'Maiusc + tasto destro: menu del browser' },
    );
    return items;
  }

  /* ---------------- icone ---------------- */
  const ICON = {
    out: '<path d="M9 3.5h3.5V7M12.5 3.5 7.5 8.5M11 9.5v3H3.5V5h3"/>',
    link: '<path d="M6.8 9.2l2.4-2.4M7.6 4.9l.9-.9a2.4 2.4 0 013.4 3.4l-.9.9M8.4 11.1l-.9.9a2.4 2.4 0 01-3.4-3.4l.9-.9"/>',
    up: '<path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7"/>',
  };
  const svg = (inner, cls) => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true">${inner}</svg>`;

  /* ---------------- costruzione di un pannello ---------------- */
  let root = null;          // menu principale aperto
  let sub = null;           // sottomenu aperto
  let lastFocus = null;
  let keyPanel = null;      // il pannello che riceve i tasti

  function buildPanel(items, isSub) {
    const el = doc.createElement('div');
    el.className = 'cm' + (isSub ? ' cm--sub' : '');
    el.setAttribute('role', 'menu');
    el.tabIndex = -1;
    el.innerHTML = '<span class="cm__hl" aria-hidden="true"><i></i></span>';
    const rows = [];
    items.forEach((it) => {
      if (it.sep) { el.insertAdjacentHTML('beforeend', '<div class="cm__sep" role="separator"></div>'); return; }
      if (it.note) { el.insertAdjacentHTML('beforeend', `<p class="cm__note">${it.note}</p>`); return; }
      const row = doc.createElement('div');
      row.className = 'cm__item';
      row.tabIndex = -1;
      let lead = '';
      if (it.check) {
        row.setAttribute('role', 'menuitemcheckbox');
        row.setAttribute('aria-checked', String(!!prefs[it.check]));
        lead = svg('<path class="cm__tick" d="M3.2 8.6l3 3L12.8 4.6"/>', 'cm__ico cm__ico--check');
      } else {
        row.setAttribute('role', 'menuitem');
        if (it.icon) lead = svg(ICON[it.icon], 'cm__ico');
        else if (it.current) lead = '<span class="cm__dot" aria-hidden="true"></span>';
      }
      if (it.current) row.setAttribute('aria-current', 'page');
      if (it.sub) { row.setAttribute('aria-haspopup', 'menu'); row.setAttribute('aria-expanded', 'false'); }
      row.innerHTML = `<span class="cm__lead">${lead}</span><span class="cm__label">${it.label}</span>` +
        (it.kbd ? `<kbd class="cm__kbd">${it.kbd}</kbd>` : '') +
        (it.sub ? svg('<path d="M6 3.5 10.5 8 6 12.5"/>', 'cm__chev') : '');
      row._item = it;
      el.appendChild(row);
      rows.push(row);
    });
    return { el, rows, hl: el.querySelector('.cm__hl'), active: -1, isSub, parentRow: null };
  }

  /* ---------------- evidenziatore che scivola ---------------- */
  function highlight(panel, i, opts = {}) {
    if (i === panel.active && !opts.force) return;
    panel.active = i;
    panel.rows.forEach((r, k) => r.classList.toggle('is-on', k === i));
    const g = gsap();
    if (i < 0) {
      if (g) g.to(panel.hl, { autoAlpha: 0, duration: 0.12, overwrite: 'auto' });
      else panel.hl.style.opacity = 0;
      return;
    }
    const r = panel.rows[i];
    keyPanel = panel;
    if (opts.focus !== false) {
      // durante l'entrata il pannello è ancora nascosto: il fuoco arriva al fotogramma dopo
      r.focus({ preventScroll: true });
      if (doc.activeElement !== r) requestAnimationFrame(() => { if (panel.active === i) r.focus({ preventScroll: true }); });
    }
    const shown = panel.hl.style.visibility === 'visible' && parseFloat(panel.hl.style.opacity) > 0.5;
    const to = { y: r.offsetTop, height: r.offsetHeight };
    if (!g || reduce() || !shown) {
      (g ? g.set : (t, v) => { t.style.transform = `translateY(${v.y}px)`; t.style.height = v.height + 'px'; })(panel.hl, to);
      if (g) g.to(panel.hl, { autoAlpha: 1, duration: 0.12, overwrite: 'auto' });
      else { panel.hl.style.opacity = 1; panel.hl.style.visibility = 'visible'; }
    } else {
      g.to(panel.hl, { ...to, autoAlpha: 1, duration: 0.26, ease: 'back.out(1.4)', overwrite: 'auto' });
    }
  }

  /* ---------------- posizione: dal cursore, sempre dentro lo schermo ---------------- */
  function place(panel, x, y, anchorRow) {
    const el = panel.el;
    const vw = doc.documentElement.clientWidth, vh = global.innerHeight, m = 8;
    const w = el.offsetWidth, h = el.offsetHeight;
    let left, top, ox, oy;
    if (anchorRow) {
      const r = anchorRow.getBoundingClientRect(), p = anchorRow.closest('.cm').getBoundingClientRect();
      left = p.right + 4; ox = 'left';
      if (left + w > vw - m) { left = p.left - w - 4; ox = 'right'; }
      anchorRow.classList.toggle('is-left', ox === 'right');      // la freccia guarda dove si apre
      top = r.top - 5;
      oy = 'top';
      if (top + h > vh - m) { top = Math.max(m, vh - m - h); oy = 'bottom'; }
    } else {
      left = x; top = y; ox = 'left'; oy = 'top';
      if (left + w > vw - m) { left = Math.max(m, x - w); ox = 'right'; }
      if (top + h > vh - m) { top = Math.max(m, y - h); oy = 'bottom'; }
    }
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    el.style.transformOrigin = `${ox} ${oy}`;
  }

  function animateIn(panel) {
    const g = gsap();
    if (!g || reduce()) return;
    g.fromTo(panel.el, { autoAlpha: 0, scale: 0.9, y: panel.isSub ? 0 : -4, x: panel.isSub ? -6 : 0, filter: 'blur(4px)' },
      { autoAlpha: 1, scale: 1, y: 0, x: 0, filter: 'blur(0px)', duration: 0.42, ease: 'back.out(1.5)', clearProps: 'filter' });
    g.fromTo(panel.el.querySelectorAll('.cm__item, .cm__note'), { autoAlpha: 0, x: -6 },
      { autoAlpha: 1, x: 0, duration: 0.3, ease: 'power3.out', stagger: 0.022, delay: 0.03 });
  }
  function animateOut(panel, done) {
    const g = gsap();
    if (!g || reduce()) { done(); return; }
    g.killTweensOf(panel.el);
    g.to(panel.el, { autoAlpha: 0, scale: 0.96, duration: 0.14, ease: 'power2.in', onComplete: done });
  }

  /* ---------------- sottomenu ---------------- */
  function openSub(row, focusFirst) {
    if (sub && sub.parentRow === row) { if (focusFirst) highlight(sub, 0); return; }
    closeSub(true);
    sub = buildPanel(row._item.sub, true);
    sub.parentRow = row;
    wire(sub);
    doc.body.appendChild(sub.el);
    place(sub, 0, 0, row);
    row.setAttribute('aria-expanded', 'true');
    row.classList.add('is-open');
    animateIn(sub);
    if (focusFirst) highlight(sub, Math.max(0, sub.rows.findIndex((r) => r._item.current)));
  }
  function closeSub(instant) {
    if (!sub) return;
    const s = sub; sub = null;
    if (keyPanel === s) keyPanel = root;
    s.parentRow.setAttribute('aria-expanded', 'false');
    s.parentRow.classList.remove('is-open');
    if (instant) s.el.remove(); else animateOut(s, () => s.el.remove());
  }

  /* ---------------- azioni ---------------- */
  function activate(panel, row) {
    const it = row._item;
    if (it.sub) { openSub(row, true); return; }
    if (it.check) {
      prefs[it.check] = !prefs[it.check];
      row.setAttribute('aria-checked', String(prefs[it.check]));
      drawTick(row, prefs[it.check]);
      applyPrefs(); savePrefs();
      return;                                   // le spunte non chiudono il menu
    }
    close(true);
    if (it.run) setTimeout(it.run, 0);
  }
  function drawTick(row, on, instant) {
    const p = row.querySelector('.cm__tick');
    if (!p) return;
    const len = 14;
    const g = gsap();
    if (!g || instant || reduce()) { p.style.strokeDasharray = len; p.style.strokeDashoffset = on ? 0 : len; return; }
    g.fromTo(p, { strokeDasharray: len, strokeDashoffset: on ? len : 0 },
      { strokeDashoffset: on ? 0 : len, duration: on ? 0.34 : 0.16, ease: on ? 'power2.out' : 'power1.in' });
  }

  /* ---------------- eventi di un pannello ---------------- */
  let subTimer = 0;
  function wire(panel) {
    panel.rows.forEach((row, i) => {
      if (row._item.check) drawTick(row, !!prefs[row._item.check], true);
      row.addEventListener('pointermove', () => {
        if (panel.active !== i) highlight(panel, i);
        clearTimeout(subTimer);
        if (!panel.isSub) {
          if (row._item.sub) subTimer = setTimeout(() => openSub(row, false), 90);
          else if (sub) subTimer = setTimeout(() => closeSub(), 180);
        }
      });
      row.addEventListener('click', (e) => { e.preventDefault(); activate(panel, row); });
    });
    panel.el.addEventListener('pointerleave', () => {
      if (panel.isSub) return;
      // resta evidenziata la voce con il sottomenu aperto
      if (!sub) highlight(panel, -1);
    });
    panel.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ---------------- tastiera ---------------- */
  function onKey(e) {
    if (!root) return;
    const panel = sub && keyPanel === sub ? sub : root;
    const n = panel.rows.length;
    const step = (d) => highlight(panel, (panel.active + d + n) % n);
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        if (panel === sub) { closeSub(); highlight(root, root.rows.indexOf(panel.parentRow)); } else close();
        break;
      case 'ArrowDown': e.preventDefault(); if (panel.active < 0) highlight(panel, 0); else step(1); break;
      case 'ArrowUp': e.preventDefault(); if (panel.active < 0) highlight(panel, n - 1); else step(-1); break;
      case 'Home': e.preventDefault(); highlight(panel, 0); break;
      case 'End': e.preventDefault(); highlight(panel, n - 1); break;
      case 'ArrowRight':
        if (panel === root && panel.active >= 0 && panel.rows[panel.active]._item.sub) { e.preventDefault(); openSub(panel.rows[panel.active], true); }
        break;
      case 'ArrowLeft':
        if (panel === sub) { e.preventDefault(); const pr = sub.parentRow; closeSub(); highlight(root, root.rows.indexOf(pr)); }
        break;
      case 'Enter': case ' ':
        if (panel.active >= 0) { e.preventDefault(); activate(panel, panel.rows[panel.active]); }
        break;
      case 'Tab': e.preventDefault(); close(); break;
      default: {
        // la prima lettera porta alla voce
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const k = e.key.toLowerCase();
          const start = panel.active + 1;
          for (let d = 0; d < n; d++) {
            const j = (start + d) % n;
            if (panel.rows[j].textContent.trim().toLowerCase().startsWith(k)) { highlight(panel, j); break; }
          }
        }
      }
    }
  }

  /* ---------------- apertura e chiusura ---------------- */
  function open(x, y, link, viaKeyboard) {
    close(true);
    lastFocus = doc.activeElement;
    root = buildPanel(mainItems(link), false);
    keyPanel = root;
    wire(root);
    doc.body.appendChild(root.el);
    place(root, x, y);
    animateIn(root);
    if (viaKeyboard) highlight(root, 0); else root.el.focus({ preventScroll: true });
    doc.addEventListener('keydown', onKey, true);
    doc.addEventListener('pointerdown', onOutside, true);
    global.addEventListener('blur', onBlur);
    global.addEventListener('resize', onBlur);
    global.addEventListener('wheel', onWheel, { passive: true, capture: true });
  }
  function close(instant) {
    if (!root) return;
    clearTimeout(subTimer);
    closeSub(true);
    const r = root; root = null;
    doc.removeEventListener('keydown', onKey, true);
    doc.removeEventListener('pointerdown', onOutside, true);
    global.removeEventListener('blur', onBlur);
    global.removeEventListener('resize', onBlur);
    global.removeEventListener('wheel', onWheel, { capture: true });
    if (instant) r.el.remove(); else animateOut(r, () => r.el.remove());
    if (lastFocus && lastFocus.focus && doc.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  function onOutside(e) {
    if (root && (root.el.contains(e.target) || (sub && sub.el.contains(e.target)))) return;
    close();
  }
  const onBlur = () => close();
  const onWheel = (e) => {
    if (root && !root.el.contains(e.target) && !(sub && sub.el.contains(e.target))) close();
  };

  /* ---------------- quando lasciare il menu del browser ---------------- */
  function wantsNative(e) {
    if (e.shiftKey) return true;
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], .cm')) return true;
    const sel = global.getSelection && global.getSelection();
    if (sel && !sel.isCollapsed && String(sel).trim()) return true;
    return false;
  }

  doc.addEventListener('contextmenu', (e) => {
    if (wantsNative(e)) return;
    // tocco prolungato sui telefoni: resta il comportamento del sistema
    if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
    e.preventDefault();
    const fromKeyboard = e.button === -1 || (e.clientX === 0 && e.clientY === 0);
    let x = e.clientX, y = e.clientY;
    if (fromKeyboard && doc.activeElement && doc.activeElement !== doc.body) {
      const r = doc.activeElement.getBoundingClientRect();
      x = r.left + 12; y = r.bottom + 6;
    }
    const link = e.target.closest && e.target.closest('a[href]');
    open(x, y, link && !/^(tel|mailto):/.test(link.getAttribute('href')) ? link : null, fromKeyboard);
  });

  /* ---------------- conferma breve ---------------- */
  let toastEl = null;
  function toast(text) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'cm-toast';
      toastEl.setAttribute('role', 'status');
      doc.body.appendChild(toastEl);
    }
    toastEl.innerHTML = `${svg('<path d="M3.2 8.6l3 3L12.8 4.6"/>', 'cm-toast__ico')}<span>${text}</span>`;
    const g = gsap();
    if (!g) return;
    g.killTweensOf(toastEl);
    g.timeline()
      .fromTo(toastEl, { autoAlpha: 0, y: 14, xPercent: -50 }, { autoAlpha: 1, y: 0, xPercent: -50, duration: 0.4, ease: 'back.out(1.6)' })
      .to(toastEl, { autoAlpha: 0, y: 8, duration: 0.25, ease: 'power2.in' }, '+=1.6');
  }

  global.MorettiContextMenu = { open, close };
})(window);
