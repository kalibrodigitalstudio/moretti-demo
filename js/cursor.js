/* ==========================================================================
   CURSORE MAGNETICO MORETTI — mirino da cantiere
   Libero è un piccolo mirino con quattro angoli rossi; su link e pulsanti
   gli angoli scattano attorno al bersaglio e lo seguono con una leggera
   attrazione verso il puntatore. Solo con mouse; si spegne con
   "riduci movimento", sui campi di testo e sul visore 3D torna la freccia.
   ========================================================================== */
(function (global) {
  'use strict';

  const doc = document;
  const fine = global.matchMedia('(hover: hover) and (pointer: fine)');
  const calm = global.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || calm.matches || !global.gsap) return;
  const gsap = global.gsap;

  const TARGETS = 'a[href], button:not(:disabled), [role="button"], summary, label[for], .chip, .cm__item, [data-magnet]';
  const NATIVE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], iframe, .stage, .viewer-modal canvas, [data-native-cursor]';
  const FREE = 24;          // lato del mirino libero
  const PAD = 7;            // margine degli angoli attorno al bersaglio
  const PULL = 0.12;        // attrazione verso il puntatore quando è agganciato
  const MAX_AREA = 0.5;     // oltre metà schermo il bersaglio è troppo grande: niente aggancio

  /* ---------------- elementi ---------------- */
  const el = doc.createElement('div');
  el.className = 'mc';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="mc__box"><i class="mc__c mc__c--tl"></i><i class="mc__c mc__c--tr"></i><i class="mc__c mc__c--bl"></i><i class="mc__c mc__c--br"></i></div><div class="mc__dot"></div>';
  doc.body.appendChild(el);
  const box = el.querySelector('.mc__box');
  const dot = el.querySelector('.mc__dot');

  // il riquadro insegue con una molla; il punto sta quasi incollato al mouse
  const bx = gsap.quickTo(box, 'x', { duration: 0.32, ease: 'power3.out' });
  const by = gsap.quickTo(box, 'y', { duration: 0.32, ease: 'power3.out' });
  const bw = gsap.quickTo(box, 'width', { duration: 0.34, ease: 'back.out(1.6)' });
  const bh = gsap.quickTo(box, 'height', { duration: 0.34, ease: 'back.out(1.6)' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power2.out' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power2.out' });
  gsap.set([box, dot], { xPercent: 0, yPercent: 0 });
  gsap.set(box, { width: FREE, height: FREE });

  let mx = -100, my = -100, target = null, visible = false, native = false, pressed = false;

  function show(on) {
    if (on === visible) return;
    visible = on;
    gsap.to(el, { autoAlpha: on ? 1 : 0, duration: 0.2, overwrite: 'auto' });
  }
  function setNative(on) {
    if (on === native) return;
    native = on;
    doc.documentElement.classList.toggle('mc-native', on);
    show(!on);
  }

  function pickTarget(t) {
    const hit = t && t.closest ? t.closest(TARGETS) : null;
    if (!hit) return null;
    const r = hit.getBoundingClientRect();
    if (r.width * r.height > global.innerWidth * global.innerHeight * MAX_AREA) return null;
    if (getComputedStyle(hit).visibility === 'hidden') return null;
    return hit;
  }

  function lock(t) {
    if (t === target) return;
    if (target) target.classList.remove('is-mc-target');
    target = t;
    el.classList.toggle('is-locked', !!t);
    if (t) t.classList.add('is-mc-target');
    gsap.to(dot, { scale: t ? 0.6 : 1, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
  }

  // ogni fotogramma: il bersaglio può muoversi (scorrimento, animazioni)
  function frame() {
    if (!visible) return;
    const s = pressed ? 0.92 : 1;
    if (target && doc.contains(target)) {
      const r = target.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const w = (r.width + PAD * 2) * s, h = (r.height + PAD * 2) * s;
      bw(w); bh(h);
      bx(cx - w / 2 + (mx - cx) * PULL);
      by(cy - h / 2 + (my - cy) * PULL);
    } else {
      if (target) lock(null);
      const f = FREE * (pressed ? 0.75 : 1);
      bw(f); bh(f);
      bx(mx - f / 2); by(my - f / 2);
    }
    dx(mx); dy(my);
  }
  gsap.ticker.add(frame);

  doc.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { setNative(true); return; }
    const first = mx < -50;
    mx = e.clientX; my = e.clientY;
    const t = e.target;
    if (t.closest && t.closest(NATIVE)) { setNative(true); lock(null); return; }
    setNative(false);
    show(true);
    if (first) {          // al primo movimento non far volare il mirino dall'angolo
      gsap.set(box, { x: mx - FREE / 2, y: my - FREE / 2 });
      gsap.set(dot, { x: mx, y: my });
    }
    lock(pickTarget(t));
  }, { passive: true });

  // durante lo scorrimento il mouse sta fermo ma la pagina sotto si muove
  global.addEventListener('scroll', () => {
    if (!visible) return;
    lock(pickTarget(doc.elementFromPoint(mx, my)));
  }, { passive: true });

  doc.addEventListener('pointerdown', (e) => { if (e.button === 0) pressed = true; });
  doc.addEventListener('pointerup', () => { pressed = false; });
  doc.documentElement.addEventListener('pointerleave', () => { show(false); lock(null); });
  global.addEventListener('blur', () => { show(false); pressed = false; });
  // dopo un cambio pagina il bersaglio sotto il mouse è un altro
  global.addEventListener('hashchange', () => { lock(null); setTimeout(() => lock(pickTarget(doc.elementFromPoint(mx, my))), 60); });

  const off = () => {
    gsap.ticker.remove(frame);
    lock(null);
    el.remove();
    doc.documentElement.classList.remove('has-mc', 'mc-native');
  };
  fine.addEventListener?.('change', (e) => { if (!e.matches) off(); });
  calm.addEventListener?.('change', (e) => { if (e.matches) off(); });

  doc.documentElement.classList.add('has-mc');
  gsap.set(el, { autoAlpha: 0 });
})(window);
