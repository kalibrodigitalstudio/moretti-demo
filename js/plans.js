/* ==========================================================================
   MORETTI — PIANTE DIMENSIONALI DELLE REALIZZAZIONI (js/plans.js)
   Una pianta viene disegnata SOLO per le opere di cui la scheda ufficiale
   (data.js) riporta misure in pianta: ingombri, campate o maglie strutturali.
   Dove esiste solo la maglia, si disegna la "maglia tipo" (porzione), non
   l'intero edificio: nessuna misura viene inventata.
   ========================================================================== */

(function (global) {
  'use strict';

  const g = (n, s) => Array(n).fill(s);

  /* kind: rect (ingombro / maglia), circle, tri, multi
     xSpans / ySpans: campate in metri · cols: pilastri ai nodi
     scheme: true = porzione tipo della maglia, non l'intero edificio */
  const PLANS = {
    p01: { kind: 'rect', xSpans: [30, 20, 20, 30], ySpans: [80], cols: 'edges',
      facts: [['Ingombro in pianta', '100 × 80 m'], ['Superficie', '8.000 m²'], ['Campate', '30 + 20 + 20 + 30 m'], ['Travi a “I”', 'H 2 m × 20 m']] },
    p02: { kind: 'rect', scheme: true, xSpans: g(4, 16), ySpans: g(3, 16), cols: 'all', col: { shape: 'sq', size: 1.1, label: 'Pilastri 110×110 cm' },
      facts: [['Maglia strutturale', '16 × 16 m'], ['Pilastri', '1,10 × 1,10 m'], ['Solai', '100.000 m² su 4 livelli']] },
    p03: { kind: 'circle', D: 42,
      facts: [['Cilindro', 'Ø 42 m'], ['Altezza', '25 m'], ['Superficie', '8.000 m²'], ['Sistema cantina', 'maglia 6 × 6 m']] },
    p07: { kind: 'rect', scheme: true, xSpans: g(3, 7), ySpans: g(3, 7), cols: 'all',
      facts: [['Maglia volte', '7 × 7 m'], ['Barricaia', '1.500 m²']] },
    p08: { kind: 'rect', scheme: true, xSpans: [35, 35], ySpans: [25], cols: 'edges',
      facts: [['Travi reticolari', '35 + 35 m'], ['Appoggio', 'unico pilastro centrale'], ['Orditura secondaria', '25 m'], ['Superficie', '6.600 m² · h 9 m']] },
    p09: { kind: 'rect', scheme: true, xSpans: g(3, 6), ySpans: g(3, 6), cols: 'all', col: { shape: 'ci', size: 0.55, label: 'Pilastri Ø 55 cm' },
      facts: [['Maglia volte a crociera', '6 × 6 m'], ['Pilastri', 'Ø 55 cm']] },
    p10: { kind: 'rect', scheme: true, xSpans: g(3, 7), ySpans: g(3, 7), cols: 'all', col: { shape: 'ci', size: 0.6, label: 'Pilastri Ø 60 cm' },
      facts: [['Maglia volte', '7 × 7 m'], ['Pilastri', 'Ø 60 cm · capitello a tulipano'], ['Superficie', '3.200 m²']] },
    p15: { kind: 'rect', scheme: true, xSpans: [8, 8, 8, 16, 16], ySpans: g(3, 8), cols: 'all',
      facts: [['Maglie strutturali', '8 × 8 m e 8 × 16 m'], ['Superficie', '15.000 m² su 3 livelli'], ['Cascina dell’Orefice', 'H 13 m']] },
    p16: { kind: 'rect', scheme: true, xSpans: [29, 29], ySpans: g(3, 10), cols: 'all',
      facts: [['Maglia', '10 × 29 m'], ['Altezza hangar', 'fino a 24 m'], ['Pilastri', '21,5 m · 59,3 t'], ['Carroponti', '150 + 50 t']] },
    p17: { kind: 'rect', xSpans: [100], ySpans: [40], cols: 'none', note: 'Ampliamento',
      facts: [['Ampliamento', '100 × 40 m · 5.000 m²'], ['Piani', '2'], ['Travi doppia pendenza', 'luce 39 m'], ['Polo complessivo', '8.500 m²']] },
    p19: { kind: 'rect', scheme: true, xSpans: g(3, 22), ySpans: g(3, 10), cols: 'all',
      facts: [['Maglia reparto', '22 × 10 m'], ['Superficie', '8.000 m²']] },
    p22: { kind: 'rect', scheme: true, xSpans: g(3, 26), ySpans: g(2, 25), cols: 'all', spine: true,
      facts: [['Maglia', '26 × 25 m'], ['Altezza utile', '13 m'], ['Trave di spina a “T”', '26,5 m × h 2 m'], ['Superficie', '40.000 m²']] },
    p24: { kind: 'rect', xSpans: [676], ySpans: [40], cols: 'none', frames: 27, note: 'Galleria coperta',
      facts: [['Galleria', '676 m'], ['Portali in lamellare', '27 coppie · luce fino a 40 m'], ['Impalcato', '100.000 m²']] },
    p30: { kind: 'rect', scheme: true, xSpans: g(4, 8), ySpans: g(3, 8), cols: 'all',
      facts: [['Maglia', '8 × 8 m'], ['Edifici', '14'], ['Solai ed elevazioni C.A.', '30.000 m²']] },
    p31: { kind: 'rect', scheme: true, xSpans: g(3, 6), ySpans: g(3, 4.8), cols: 'all', col: { shape: 'sq', size: 0.5, label: 'Pilastri 50×50 cm' },
      facts: [['Maglia volte a vela', '6 × 4,80 m'], ['Peso volta', '18 t'], ['Pilastri', '50 × 50 cm'], ['Gallerie ipogee', '15.000 m²']] },
    p32: { kind: 'rect', xSpans: [25], ySpans: [25], cols: 'none', pyramid: true, note: 'Padiglione',
      facts: [['Padiglione', '25 × 25 m'], ['Piramide in lamellare', 'H 24 m'], ['Volte barricaia', '6 × 6 m']] },
    p35: { kind: 'tri', side: 7,
      facts: [['Pianta', 'triangolo equilatero'], ['Lato', '7 m']] },
    p38: { kind: 'rect', scheme: true, xSpans: g(3, 20), ySpans: g(2, 22), cols: 'all',
      facts: [['Maglia', '20 × 22 m'], ['Altezza utile', '12 m'], ['Superficie', '55.000 m²']] },
    p44: { kind: 'rect', xSpans: [84], ySpans: g(4, 7), cols: 'none', arches: true,
      facts: [['Archi in lamellare', '5 · luce libera 84 m'], ['Interasse', '7 m'], ['Sezione arco', '22 × 220 cm'], ['Copertura', '3.350 m²']] },
    p45: { kind: 'rect', xSpans: [8], ySpans: [7.5], cols: 'none',
      facts: [['Ingombro', '8,0 × 7,5 m'], ['Sezioni prefabbricate', '5'], ['Plinti', '4']] },
    p46: { kind: 'rect', xSpans: [160], ySpans: [90], cols: 'none',
      facts: [['Ingombro', '160 × 90 m'], ['Piani', '4'], ['Posti auto', '1.157']] },
    p50: { kind: 'multi', items: [{ W: 64, D: 34, label: 'Arena coperta 1' }, { W: 26, D: 34, label: 'Arena coperta 2' }],
      facts: [['Arena 1', '64 × 34 m'], ['Arena 2', '26 × 34 m'], ['Travi lamellari', '35 m · H 0,80–2,30 m']] },
    p65: { kind: 'rect', scheme: true, xSpans: g(3, 8), ySpans: g(2, 8), cols: 'all',
      facts: [['Maglia', '8 × 8 m'], ['Solai', '25 cm · 800 kg/m²'], ['Superficie', '4.500 m² su 3 piani']] },
    p66: { kind: 'rect', scheme: true, xSpans: g(3, 18), ySpans: g(2, 18), cols: 'all', secondary: 6,
      facts: [['Maglia', '18 × 18 m'], ['Tegoli Dallone', 'interasse 6 m'], ['Altezza sottotrave', '12 m'], ['Superficie', '34.000 m²']] },
    p67: { kind: 'rect', scheme: true, xSpans: g(3, 8), ySpans: g(2, 8), cols: 'all',
      facts: [['Maglia', '8 × 8 m'], ['Solai', '800 kg/m²'], ['Superficie', '13.000 m² in 2 corpi']] }
  };

  const fmt = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function niceBar(maxMeters) {
    const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200];
    let best = 1;
    for (const s of steps) if (s <= maxMeters) best = s;
    return best;
  }

  /* ------------------------------------------------------------------------
     DISEGNATORE SVG
     ------------------------------------------------------------------------ */
  function render(spec) {
    const VW = 960, VH = 600, M = 92;
    let W, D;
    if (spec.kind === 'circle') { W = D = spec.D; }
    else if (spec.kind === 'tri') { W = spec.side; D = spec.side * Math.sqrt(3) / 2; }
    else if (spec.kind === 'multi') {
      const gap = Math.max(...spec.items.map((i) => i.W)) * 0.18;
      W = spec.items.reduce((s, i) => s + i.W, 0) + gap * (spec.items.length - 1);
      D = Math.max(...spec.items.map((i) => i.D));
      spec._gap = gap;
    } else {
      W = spec.xSpans.reduce((a, b) => a + b, 0);
      D = spec.ySpans.reduce((a, b) => a + b, 0);
    }
    const s = Math.min((VW - M * 2) / W, (VH - M * 2 - 30) / D);
    const ox = (VW - W * s) / 2;
    const oy = (VH - 30 - D * s) / 2 + 6;
    const X = (m) => ox + m * s;
    const Y = (m) => oy + m * s;
    let out = '';

    const dimH = (x1, x2, y, label, ext0, cls = '') => {
      const a = X(x1), b = X(x2);
      out += `<g class="pl-dim ${cls}">
        <path class="pl-dim__ext" d="M${a} ${ext0}V${y + 6}M${b} ${ext0}V${y + 6}"/>
        <path class="pl-dim__line" d="M${a} ${y}H${b}"/>
        <path class="pl-dim__tick" d="M${a - 4} ${y + 4}L${a + 4} ${y - 4}M${b - 4} ${y + 4}L${b + 4} ${y - 4}"/>
        ${b - a > 26 ? `<text class="pl-dim__t" x="${(a + b) / 2}" y="${y - 7}" text-anchor="middle">${esc(label)}</text>` : ''}
      </g>`;
    };
    const dimV = (y1, y2, x, label, ext0, cls = '') => {
      const a = Y(y1), b = Y(y2);
      out += `<g class="pl-dim ${cls}">
        <path class="pl-dim__ext" d="M${ext0} ${a}H${x - 6}M${ext0} ${b}H${x - 6}"/>
        <path class="pl-dim__line" d="M${x} ${a}V${b}"/>
        <path class="pl-dim__tick" d="M${x - 4} ${a + 4}L${x + 4} ${a - 4}M${x - 4} ${b + 4}L${x + 4} ${b - 4}"/>
        ${b - a > 22 ? `<text class="pl-dim__t" x="${x - 8}" y="${(a + b) / 2}" text-anchor="middle" transform="rotate(-90 ${x - 8} ${(a + b) / 2})">${esc(label)}</text>` : ''}
      </g>`;
    };

    if (spec.kind === 'circle') {
      const r = spec.D / 2;
      out += `<circle class="pl-wall" cx="${X(r)}" cy="${Y(r)}" r="${r * s}"/>`;
      out += `<path class="pl-axis" d="M${X(r) - r * s - 18} ${Y(r)}H${X(r) + r * s + 18}M${X(r)} ${Y(r) - r * s - 18}V${Y(r) + r * s + 18}"/>`;
      out += `<path class="pl-dim__line" d="M${X(0)} ${Y(r)}H${X(spec.D)}"/>`;
      out += `<path class="pl-dim__tick" d="M${X(0) - 4} ${Y(r) + 4}L${X(0) + 4} ${Y(r) - 4}M${X(spec.D) - 4} ${Y(r) + 4}L${X(spec.D) + 4} ${Y(r) - 4}"/>`;
      out += `<text class="pl-dim__t pl-dim__t--big" x="${X(r) + r * s * 0.45}" y="${Y(r) - 10}" text-anchor="middle">Ø ${fmt(spec.D)} m</text>`;
      dimH(0, spec.D, Y(spec.D) + 40, `${fmt(spec.D)} m`, Y(r));
    } else if (spec.kind === 'tri') {
      const p = [[X(0), Y(D)], [X(W), Y(D)], [X(W / 2), Y(0)]];
      out += `<path class="pl-wall" d="M${p[0]}L${p[1]}L${p[2]}Z"/>`;
      dimH(0, W, Y(D) + 44, `${fmt(spec.side)} m`, Y(D) + 4);
      const ang = -60;
      const mx = (p[0][0] + p[2][0]) / 2 - 22, my = (p[0][1] + p[2][1]) / 2;
      out += `<text class="pl-dim__t" x="${mx}" y="${my}" text-anchor="middle" transform="rotate(${ang} ${mx} ${my})">${fmt(spec.side)} m</text>`;
      const nx = (p[1][0] + p[2][0]) / 2 + 22, ny = (p[1][1] + p[2][1]) / 2;
      out += `<text class="pl-dim__t" x="${nx}" y="${ny}" text-anchor="middle" transform="rotate(60 ${nx} ${ny})">${fmt(spec.side)} m</text>`;
      out += `<text class="pl-room" x="${X(W / 2)}" y="${Y(D * 0.68)}" text-anchor="middle">60°</text>`;
    } else if (spec.kind === 'multi') {
      let cx = 0;
      spec.items.forEach((it) => {
        const top = (D - it.D) / 2;
        out += `<rect class="pl-wall" x="${X(cx)}" y="${Y(top)}" width="${it.W * s}" height="${it.D * s}"/>`;
        out += `<text class="pl-room" x="${X(cx + it.W / 2)}" y="${Y(top + it.D / 2) + 5}" text-anchor="middle">${esc(it.label)}</text>`;
        dimH(cx, cx + it.W, Y(top + it.D) + 40, `${fmt(it.W)} m`, Y(top + it.D) + 4);
        dimV(top, top + it.D, X(cx) - 40, `${fmt(it.D)} m`, X(cx) - 4);
        cx += it.W + spec._gap;
      });
    } else {
      // Assi strutturali con bolle (lettere in orizzontale, numeri in verticale)
      const xs = [0], ys = [0];
      spec.xSpans.forEach((v) => xs.push(xs[xs.length - 1] + v));
      spec.ySpans.forEach((v) => ys.push(ys[ys.length - 1] + v));
      const showAxes = spec.cols !== 'none' || spec.xSpans.length > 1;
      if (spec.scheme) {
        // bordo aperto: la maglia continua oltre la porzione disegnata
        out += `<rect class="pl-field" x="${X(0) - 22}" y="${Y(0) - 22}" width="${W * s + 44}" height="${D * s + 44}"/>`;
      } else {
        out += `<rect class="pl-floor" x="${X(0)}" y="${Y(0)}" width="${W * s}" height="${D * s}"/>`;
      }
      if (showAxes) {
        xs.forEach((x, i) => {
          out += `<path class="pl-axis" d="M${X(x)} ${Y(0) - 30}V${Y(D) + 14}"/>`;
          out += `<g class="pl-bubble"><circle cx="${X(x)}" cy="${Y(0) - 42}" r="11"/><text x="${X(x)}" y="${Y(0) - 38}" text-anchor="middle">${i + 1}</text></g>`;
        });
        if (spec.cols === 'all' || spec.ySpans.length > 1) {
          ys.forEach((y, i) => {
            out += `<path class="pl-axis" d="M${X(0) - 30} ${Y(y)}H${X(W) + 14}"/>`;
            out += `<g class="pl-bubble"><circle cx="${X(0) - 42}" cy="${Y(y)}" r="11"/><text x="${X(0) - 42}" y="${Y(y) + 4}" text-anchor="middle">${LETTERS[i]}</text></g>`;
          });
        }
      }
      if (spec.secondary) {
        for (let y = spec.secondary; y < D - 0.01; y += spec.secondary) {
          if (ys.some((v) => Math.abs(v - y) < 0.01)) continue;
          out += `<path class="pl-sec" d="M${X(0)} ${Y(y)}H${X(W)}"/>`;
        }
      }
      if (spec.frames) {
        for (let i = 0; i < spec.frames; i++) {
          const x = (W / (spec.frames - 1)) * i;
          out += `<path class="pl-sec pl-sec--frame" d="M${X(x)} ${Y(0)}V${Y(D)}"/>`;
        }
      }
      if (spec.arches) {
        ys.forEach((y) => { out += `<path class="pl-arch" d="M${X(0)} ${Y(y)}H${X(W)}"/>`; });
        out += `<text class="pl-room" x="${X(W / 2)}" y="${Y(ys[1] / 2) + 5}" text-anchor="middle">5 archi · luce libera ${fmt(W)} m</text>`;
      }
      if (spec.pyramid) {
        out += `<path class="pl-sec" d="M${X(0)} ${Y(0)}L${X(W)} ${Y(D)}M${X(W)} ${Y(0)}L${X(0)} ${Y(D)}"/>`;
        out += `<rect class="pl-sec" x="${X(W * 0.42)}" y="${Y(D * 0.42)}" width="${W * 0.16 * s}" height="${D * 0.16 * s}"/>`;
      }
      if (spec.spine) {
        const y = ys[Math.floor(ys.length / 2)];
        out += `<path class="pl-spine" d="M${X(0)} ${Y(y)}H${X(W)}"/>`;
      }
      if (!spec.scheme) out += `<rect class="pl-wall" x="${X(0)}" y="${Y(0)}" width="${W * s}" height="${D * s}"/>`;
      if (spec.note) out += `<text class="pl-room" x="${X(W / 2)}" y="${Y(D / 2) + (spec.arches ? 26 : 5)}" text-anchor="middle">${esc(spec.note)}</text>`;

      // Pilastri
      const colPx = spec.col ? Math.max(5, spec.col.size * s) : Math.max(5, Math.min(10, s * 0.6));
      const drawCol = (x, y) => {
        if (spec.col && spec.col.shape === 'ci') out += `<circle class="pl-col" cx="${X(x)}" cy="${Y(y)}" r="${colPx / 2}"/>`;
        else out += `<rect class="pl-col" x="${X(x) - colPx / 2}" y="${Y(y) - colPx / 2}" width="${colPx}" height="${colPx}"/>`;
      };
      if (spec.cols === 'all') xs.forEach((x) => ys.forEach((y) => drawCol(x, y)));
      if (spec.cols === 'edges') xs.forEach((x) => { drawCol(x, 0); drawCol(x, D); });

      // Catene di quote: parziali + totale
      const yA = Y(D) + 38, yB = Y(D) + 70;
      if (spec.xSpans.length > 1) {
        spec.xSpans.forEach((v, i) => dimH(xs[i], xs[i + 1], yA, `${fmt(v)}`, Y(D) + 4));
        dimH(0, W, yB, `${fmt(W)} m${spec.scheme ? ' (porzione)' : ''}`, yA + 6, 'pl-dim--tot');
      } else {
        dimH(0, W, yA, `${fmt(W)} m`, Y(D) + 4, 'pl-dim--tot');
      }
      const xA = X(W) + 40, xB = X(W) + 72;
      if (spec.ySpans.length > 1) {
        spec.ySpans.forEach((v, i) => dimV(ys[i], ys[i + 1], xA, `${fmt(v)}`, X(W) + 4));
        dimV(0, D, xB, `${fmt(D)} m`, xA + 6, 'pl-dim--tot');
      } else {
        dimV(0, D, xA, `${fmt(D)} m`, X(W) + 4, 'pl-dim--tot');
      }
      if (spec.col && spec.col.label) {
        out += `<text class="pl-note" x="${X(0)}" y="${Y(0) - 64}">${esc(spec.col.label)}</text>`;
      }
    }

    // Barra di scala grafica
    const bar = niceBar(W / 4);
    const bx = 28, by = VH - 26;
    out += `<g class="pl-scale"><path d="M${bx} ${by}H${bx + bar * s}M${bx} ${by - 5}V${by + 5}M${bx + bar * s} ${by - 5}V${by + 5}M${bx + bar * s / 2} ${by - 3}V${by + 3}"/>
      <text x="${bx + bar * s + 10}" y="${by + 4}">${bar} m</text></g>`;

    return `<svg class="plan-svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Pianta schematica con quote">${out}</svg>`;
  }

  function sectionHTML(projectId) {
    const spec = PLANS[projectId];
    if (!spec) return '';
    return `
      <section class="plan" aria-labelledby="plan-title">
        <div class="plan__head">
          <h2 class="h3" id="plan-title">${spec.scheme ? 'Pianta · maglia strutturale tipo' : 'Pianta · ingombri e quote'}</h2>
          <p class="plan__lead">${spec.scheme
            ? 'Porzione della maglia strutturale disegnata con le misure dichiarate nella scheda dell’opera. L’ingombro complessivo non è pubblicato, quindi non viene ricostruito.'
            : 'Schema in scala ricavato dalle misure dichiarate nella scheda dell’opera. Quote in metri.'}</p>
        </div>
        <div class="plan__body">
          <figure class="plan__sheet">${render(spec)}</figure>
          <aside class="plan__facts">
            <dl>${spec.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            <p class="plan__src">Fonte delle misure: scheda dell’opera su morettimodular.it. Schema non esecutivo.</p>
          </aside>
        </div>
      </section>`;
  }

  global.MorettiPlans = { PLANS, render, sectionHTML, has: (id) => Boolean(PLANS[id]) };
})(window);
