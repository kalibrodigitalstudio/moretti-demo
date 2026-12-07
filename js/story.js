/* ==========================================================================
   MORETTI — IL RACCONTO (js/story.js)
   La home come racconto in sei passaggi: l'evoluzione dell'architettura
   (pilastro e trave → maglia → volta → arco → forma d'autore → futura)
   letta attraverso i valori dell'azienda, con anni, opere e pezzi reali.
   Contiene anche i "passaggi di capitolo" che legano le pagine del sito.
   ========================================================================== */

(function (global) {
  'use strict';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Figura umana in scala: in ogni disegno l'architettura si misura sull'uomo */
  const person = (x, y = 250, h = 22) => {
    const r = h * 0.11;
    return `<g class="ar-man"><circle cx="${x}" cy="${y - h + r}" r="${r}" pathLength="1"/><path d="M${x} ${y - h + r * 2}V${y - h * 0.42}M${x} ${y - h * 0.42}L${x - h * 0.14} ${y}M${x} ${y - h * 0.42}L${x + h * 0.14} ${y}M${x - h * 0.2} ${y - h * 0.66}L${x + h * 0.2} ${y - h * 0.66}" pathLength="1"/></g>`;
  };
  const ground = '<path class="ar-ground" d="M14 250H386" pathLength="1"/>';

  /* Archetipi in viewBox 0 0 400 300 (linea a terra y = 250) */
  const ARCH = {
    trilite: `
      ${ground}
      <path class="ar-ln" d="M92 250V128H112V250M288 250V128H308V250" pathLength="1"/>
      <path class="ar-ln" d="M84 250H120M280 250H316" pathLength="1"/>
      <path class="ar-ln ar-red" d="M76 128L200 104L324 128V140H76Z" pathLength="1"/>
      <path class="ar-dim" d="M112 214H288" pathLength="1"/>
      <path class="ar-dim" d="M112 208V220M288 208V220" pathLength="1"/>
      ${person(198)}`,
    maglia: `
      ${ground}
      <path class="ar-ln" d="M56 250V130M136 250V130M216 250V130M296 250V130M352 250V130" pathLength="1"/>
      <path class="ar-ln ar-red" d="M44 130H364V140H44Z" pathLength="1"/>
      <path class="ar-ln" d="M44 188H364V196H44Z" pathLength="1"/>
      <path class="ar-dim" d="M72 150H120V178H72ZM152 150H200V178H152ZM232 150H280V178H232Z" pathLength="1"/>
      ${person(96)}${person(112, 250, 15)}${person(176)}${person(256, 250, 17)}${person(322)}`,
    volta: `
      ${ground}
      <path class="ar-soil" d="M20 74C70 66 110 82 160 74S250 66 300 76S360 70 380 74" pathLength="1"/>
      <path class="ar-dim" d="M60 74V60M64 62L60 56L56 62M150 74V58M154 60L150 54L146 60M240 74V60M244 62L240 56L236 62M330 74V58M334 60L330 54L326 60" pathLength="1"/>
      <path class="ar-ln" d="M40 96H360V106H40Z" pathLength="1"/>
      <path class="ar-ln ar-red" d="M60 250V170Q60 112 130 108Q200 112 200 170Q200 112 270 108Q340 112 340 170V250" pathLength="1"/>
      <path class="ar-ln" d="M200 170V250" pathLength="1"/>
      <path class="ar-ln" d="M52 170H68M192 170H208M332 170H348" pathLength="1"/>
      <path class="ar-dim" d="M60 170Q130 140 200 170M200 170Q270 140 340 170" pathLength="1"/>
      <g class="ar-barrel"><ellipse cx="104" cy="238" rx="14" ry="12" pathLength="1"/><ellipse cx="136" cy="238" rx="14" ry="12" pathLength="1"/><ellipse cx="264" cy="238" rx="14" ry="12" pathLength="1"/><ellipse cx="296" cy="238" rx="14" ry="12" pathLength="1"/></g>
      ${person(170)}`,
    arco: `
      ${ground}
      <path class="ar-ln ar-red" d="M26 250Q200 18 374 250" pathLength="1"/>
      <path class="ar-ln" d="M46 250Q200 46 354 250" pathLength="1"/>
      <path class="ar-dim" d="M36 250Q200 32 364 250" pathLength="1"/>
      <path class="ar-dim" d="M26 268H374M26 262V274M374 262V274" pathLength="1"/>
      ${person(160)}${person(214, 250, 18)}${person(262)}`,
    autore: `
      ${ground}
      <path class="ar-ln" d="M128 250V128M272 250V102" pathLength="1"/>
      <path class="ar-ln" d="M128 250Q200 268 272 250" pathLength="1"/>
      <path class="ar-ln ar-red" d="M128 128Q200 140 272 102Q200 86 128 128Z" pathLength="1"/>
      <path class="ar-dim" d="M188 126L196 248M212 120L204 248" pathLength="1"/>
      <path class="ar-dim" d="M190 150H212M191 172H210M193 194H208M194 216H206" pathLength="1"/>
      <path class="ar-ln" d="M60 250V214H128M272 214H340V250" pathLength="1"/>
      <path class="ar-dim" d="M76 214V250M96 214V250M304 214V250M324 214V250" pathLength="1"/>
      <path class="ar-dim" d="M144 126C146 118 152 116 156 120M232 108C236 98 244 98 246 104" pathLength="1"/>
      ${person(200, 250, 16)}`,
    futura: `
      ${ground}
      <circle class="ar-ln ar-red" cx="334" cy="60" r="18" pathLength="1"/>
      <path class="ar-dim" d="M334 28V20M334 100V92M302 60H294M374 60H366M311 37L305 31M357 83L363 89M357 37L363 31M311 83L305 89" pathLength="1"/>
      <path class="ar-ln" d="M40 250V150L110 116V150L180 116V150L250 116V150L320 116V250" pathLength="1"/>
      <path class="ar-ln ar-red" d="M44 147L106 118M114 147L176 118M184 147L246 118M254 147L316 118" pathLength="1"/>
      <path class="ar-dim" d="M60 200H90V232H60ZM130 200H160V232H130ZM200 200H230V232H200ZM270 200H300V232H270Z" pathLength="1"/>
      <path class="ar-ln" d="M356 250V206M356 222L344 210M356 214L368 202" pathLength="1"/>
      <path class="ar-dim" d="M356 214C338 214 334 196 344 188C352 180 368 182 370 194C374 206 366 216 356 214Z" pathLength="1"/>
      ${person(240)}`
  };

  function archSVG(key, cls = '') {
    return `<svg class="ar ${cls}" viewBox="0 0 400 300" aria-hidden="true">${ARCH[key]}</svg>`;
  }

  /* I sei passaggi del racconto: anni, opere e dati dal dataset ufficiale */
  const CHAPTERS = [
    {
      key: 'trilite', year: '1967', place: 'Erbusco', value: 'Solidità',
      title: 'Il pilastro e la trave',
      text: 'Il primo gesto dell’architettura è appoggiare una trave su due sostegni. Da qui parte Vittorio Moretti, a Erbusco, con un’idea semplice: portare la precisione dell’officina dentro il cantiere, senza rinunciare alla qualità dell’architettura.',
      stat: ['42 m', 'di campata libera con le travi a doppia pendenza del Palaghiaccio IceLab'],
      project: 'p41', prefab: 'trave-doppia-pendenza',
      photo: 'https://www.morettimodular.it/wp-content/uploads/2023/05/HEADER_DSC2038-1.jpg', focus: '50% 60%'
    },
    {
      key: 'maglia', year: '1976', place: 'Scuole e comunità', value: 'Servizio',
      title: 'La maglia al servizio delle persone',
      text: 'Nel 1976 la modularità entra nelle scuole: aule luminose, sicure, costruite in tempi certi. Nel 1980 arriva la prima opera chiavi in mano: un solo interlocutore dal progetto alle finiture, perché chi costruisce risponde del risultato.',
      stat: ['222 giorni', 'per consegnare il polo scolastico nZEB di Via Aspromonte'],
      project: 'p06', prefab: 'pilastro-mensole',
      photo: 'https://www.morettimodular.it/wp-content/uploads/2023/05/header-nuovo_DSC2639.jpg', focus: '50% 45%'
    },
    {
      key: 'volta', year: '1978', place: 'Bellavista', value: 'Rispetto del luogo',
      title: 'La volta sotto la terra',
      text: 'Con la cantina Bellavista nasce il primo sistema prefabbricato a volte. Le barricaie scendono sotto la collina e usano l’inerzia della terra per custodire il vino, con fino a sei metri di vigneto pensile sopra le volte.',
      stat: ['420+', 'cantine vitivinicole realizzate dal Trentino alla Sicilia'],
      project: 'p31', prefab: 'volte-cantina',
      photo: 'https://www.morettimodular.it/wp-content/uploads/2023/05/header_Cantina-interno-Bellavista.jpg', focus: '50% 55%'
    },
    {
      key: 'arco', year: '1984', place: 'Legno lamellare', value: 'Bellezza',
      title: 'L’arco e la grande luce',
      text: 'A Erbusco entra in funzione la linea del legno lamellare. Il calcestruzzo trova un compagno caldo e leggero, capace di curvarsi: archi monolitici che coprono grandi spazi senza un solo appoggio intermedio.',
      stat: ['84 m', 'di luce libera con gli archi in lamellare dell’impianto Lauro Grossi'],
      project: 'p44', prefab: 'trave-legno-lamellare',
      photo: 'https://www.morettimodular.it/wp-content/uploads/2023/05/header_lauro-grossi-soffitto-palestra.jpg', focus: '50% 40%'
    },
    {
      key: 'autore', year: '2002', place: 'Con i maestri', value: 'Dialogo',
      title: 'La forma d’autore',
      text: 'Il prefabbricato diventa linguaggio insieme ai maestri: Mario Botta, Michele De Lucchi, Piero Sartogo, Smiljan Radic. A Suvereto, Cantina Petra: un cilindro rivestito in pietra tagliato da un giardino inclinato con la scalinata al centro.',
      stat: ['Ø 42 m', 'il cilindro in pietra e calcestruzzo di Cantina Petra'],
      project: 'p03', prefab: 'pannello-taglio-termico',
      photo: 'https://www.morettimodular.it/wp-content/uploads/2023/05/Header_Petra-1.jpg', focus: '50% 55%'
    },
    {
      key: 'futura', year: '2027', place: 'Verso Futura', value: 'Responsabilità',
      title: 'Costruire per i prossimi sessant’anni',
      text: 'Un dipartimento ESG, cinque dichiarazioni ambientali di prodotto, edifici LEED Gold e Platinum. La rotta verso il 2027 unisce economia circolare, rigenerazione urbana e cantieri off-site a basso impatto, allineati a sette obiettivi dell’Agenda ONU 2030.',
      stat: ['5 EPD', 'dichiarazioni ambientali di prodotto su calcestruzzo e legno'],
      project: 'p66', prefab: 'arcareccio-bacacier',
      photo: 'https://www.morettimodular.it/wp-content/uploads/2025/06/BALOCCO_header.jpg', focus: '50% 50%'
    }
  ];

  /* Il documentario: sei date, una sola strada. La camera resta nella via e accelera nei salti di tempo.
     t = istante del video (s) in cui la camera è arrivata sulla data. */
  const DOC = [
    { year: 1903, label: '1903', t: 0, place: 'Una via di paese, Lombardia', title: 'Lo scheletro di cemento',
      text: 'Le case si costruiscono ancora con pietra, mattoni e calce, a mano. Ma sulla via sale qualcosa di nuovo: pilastri e solai in cemento armato gettati come un corpo unico, il sistema che Hennebique ha brevettato a Parigi. Nello stesso anno, a Cincinnati, l’Ingalls Building porta il cemento armato a sedici piani.',
      ctx: 'Carri, cavalli e i primi lampioni elettrici.' },
    { year: 1928, label: '1928', t: 7.717, place: 'La stessa via, venticinque anni dopo', title: 'La casa diventa una struttura',
      text: 'Pilastri sottili e solai piani: i muri non portano più nulla, come nello schema Dom-ino di Le Corbusier. In Francia Eugène Freyssinet brevetta il cemento precompresso: fili d’acciaio in tensione rendono le travi più lunghe e snelle, pronte per essere prodotte in fabbrica.',
      ctx: 'Passa il tram, arrivano le prime automobili.' },
    { year: 1949, label: '1949', t: 15.233, place: 'Dopo la guerra', title: 'Ricostruire l’Italia',
      text: 'La guerra ha lasciato milioni di vani da rifare. Con il piano INA-Casa si aprono cantieri in ogni provincia: case per i lavoratori e lavoro per chi le costruisce. Serve costruire meglio, più in fretta, con meno spreco.',
      ctx: 'Biciclette, la Vespa, i camion carichi di mattoni.' },
    { year: 1960, label: '1960', t: 22.75, place: 'Gli anni del boom', title: 'Il cantiere entra in fabbrica',
      text: 'È il miracolo economico. Pannelli, travi e pilastri in calcestruzzo escono dagli stabilimenti già pronti e la gru li monta in pochi giorni. L’edilizia diventa industria: è l’età del prefabbricato.',
      ctx: 'La Seicento, la Cinquecento, la televisione.' },
    { year: 1967, label: '1967', t: 30.267, place: 'Erbusco, Franciacorta', title: 'Nasce Moretti',
      text: 'Dove il paese finisce e cominciano le vigne, Vittorio Moretti apre un’officina di prefabbricati con un’idea semplice: portare la precisione della fabbrica dentro il cantiere, senza rinunciare alla qualità dell’architettura.',
      ctx: 'Una trave appoggiata su due pilastri: il primo gesto.' },
    { year: new Date().getFullYear(), label: 'Oggi', t: 38, place: 'Moretti, oggi', title: 'Costruire per i prossimi sessant’anni',
      text: 'Dalle stesse colline escono travi, volte, archi in legno lamellare e moduli finiti per scuole, cantine e città, in Italia e nel mondo. Precisione di fabbrica, cantieri off-site a basso impatto, cinque dichiarazioni ambientali di prodotto.',
      ctx: '', links: true }
  ];

  /* Capitoli del sito: ogni pagina è un passaggio del racconto */
  const SITE_CHAPTERS = [
    { route: 'home', href: '#/', num: '', name: 'Prologo', line: 'Costruiamo su valori umani.' },
    { route: 'realizzazioni', href: '#/realizzazioni', num: 'I', name: 'Le opere', line: 'Sessant’anni di architettura costruita, dalla Franciacorta al Brasile.', key: 'autore' },
    { route: 'prefabbricati', href: '#/prefabbricati', num: 'II', name: 'I pezzi', line: 'Il vocabolario con cui ogni opera viene scritta: pilastri, travi, tegoli, volte, archi.', key: 'trilite' },
    { route: 'azienda', href: '#/azienda', num: 'III', name: 'La storia', line: 'Le persone e gli anni che hanno fatto evolvere il modo di costruire.', key: 'arco' },
    { route: 'contatti', href: '#/contatti', num: 'IV', name: 'Il prossimo capitolo', line: 'La prossima opera la scriviamo insieme.', key: 'futura' }
  ];

  function nextChapterHTML(route) {
    const i = SITE_CHAPTERS.findIndex((c) => c.route === route);
    if (i < 0) return '';
    const n = SITE_CHAPTERS[(i + 1) % SITE_CHAPTERS.length];
    const back = i === SITE_CHAPTERS.length - 1;
    return `
      <section class="passage" aria-label="Capitolo successivo">
        <a class="wrap passage__in" href="${n.href}">
          <span class="passage__label">${back ? 'Torna all’inizio' : 'Capitolo successivo'}</span>
          <span class="passage__title">${n.num ? `<em>${n.num}</em>` : ''}${esc(n.name)}</span>
          <span class="passage__line">${esc(n.line)}</span>
          <span class="passage__go" aria-hidden="true"><svg viewBox="0 0 48 16" width="48" height="16"><path d="M0 8H46M39 1L46 8L39 15" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></span>
          ${n.key ? archSVG(n.key, 'passage__art') : ''}
        </a>
      </section>`;
  }

  function chapterTag(route) {
    const c = SITE_CHAPTERS.find((x) => x.route === route);
    return c && c.num ? `<span class="chapter-tag">Capitolo ${c.num}</span>` : '';
  }

  /* ------------------------------------------------------------------------
     HOME
     ------------------------------------------------------------------------ */
  function homeHTML(ctx) {
    const { img, projectById, prefabById, projectCard, prefabCard } = ctx;
    const strip = CHAPTERS.map((c, i) => `
      <li class="evo__item" style="--i:${i}"><a href="#racconto" data-jump="${i}">
        ${archSVG(c.key, 'evo__art')}
        <span class="evo__yr">${c.year}</span>
        <span class="evo__name">${esc(c.title)}</span>
      </a></li>`).join('');

    // il documentario: una strada lombarda attraversata da una sola camera, dal 1903 a oggi
    const D = 'assets/racconto/doc/';
    const stills = DOC.map((d, i) => `
            <img class="doc__still${i === 0 ? ' is-on' : ''}" data-s="${i}" src="${D}poster-${d.label === 'Oggi' ? 'oggi' : d.year}.jpg" alt="" aria-hidden="true"
              loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async" />`).join('');
    const cards = DOC.map((d, i) => {
      const words = esc(d.title).split(' ').map((w, k) => `<span class="w" style="--k:${k}"><span>${w}</span></span>`).join(' ');
      return `
            <article class="doc__card" data-c="${i}" aria-hidden="true">
              <p class="doc__place">${esc(d.place)}</p>
              <h3 class="doc__title">${words}</h3>
              <p class="doc__text">${esc(d.text)}</p>
              ${d.ctx ? `<p class="doc__ctx">${esc(d.ctx)}</p>` : ''}
              ${d.links ? `<p class="doc__links"><a href="#/realizzazioni">Le opere <b>→</b></a><a href="#/prefabbricati">I prefabbricati <b>→</b></a></p>` : ''}
            </article>`;
    }).join('');
    const rail = DOC.map((d, i) => `
              <li><button type="button" class="doc__stop" data-go="${i}" aria-label="Vai al ${esc(d.label)}: ${esc(d.title)}">
                <span class="doc__stop-yr">${esc(d.label)}</span><span class="doc__stop-bar"><i></i></span>
              </button></li>`).join('');

    const featured = ['p03', 'p24', 'p32', 'p05', 'p66'].map((id) => projectById[id]).filter(Boolean);
    const pieces = ['dallone', 'volte-cantina', 'trave-legno-lamellare', 'pilastro-scasso'].map((id) => prefabById[id]).filter(Boolean);

    const rw = global.MorettiRiavvolgi ? global.MorettiRiavvolgi.sectionHTML() : '';
    // con il film "Riavvolgi" la foto di Petra e il titolo fanno da copertina del film stesso
    const prologue = rw ? `
      <section class="prologue prologue--evo">
        <div class="wrap prologue__in">
          <p class="prologue__eyebrow">Sei passaggi dell’architettura, sei valori</p>
        </div>
        <ol class="wrap evo" aria-label="L’evoluzione dell’architettura Moretti">${strip}</ol>
      </section>` : `
      <section class="prologue">
        <div class="wrap prologue__in">
          <div class="prologue__txt">
          <p class="prologue__eyebrow">Moretti · Erbusco, dal 1967</p>
          <h1 class="prologue__title">Costruiamo su<br /><em>valori umani.</em></h1>
          <p class="prologue__lead">Da più di venti generazioni la famiglia Moretti costruisce. Questa è la storia di come un pilastro e una trave sono diventati opere: sei passaggi dell’architettura, sei valori che li tengono insieme.</p>
          <div class="prologue__actions">
            <a class="btn btn--red" href="#racconto" data-scroll-story>Inizia il racconto</a>
            <a class="prologue__link" href="#/realizzazioni">Vai alle opere →</a>
          </div>
          </div>
          <figure class="prologue__photo">
            ${(() => {
              const hero = projectById.p03;   // la foto della famiglia resta solo nella pagina Storia
              return hero
                ? `${img(hero.photos[0], hero.title + ' — ' + hero.location, hero.fallback, '', true)}
            <figcaption>${esc(hero.title)} · ${esc(hero.location)}</figcaption>`
                : '';
            })()}
          </figure>
        </div>
        <ol class="wrap evo" aria-label="L’evoluzione dell’architettura Moretti">${strip}</ol>
      </section>`;
    return `
      ${rw ? '' : prologue}
      ${global.MorettiMappa ? global.MorettiMappa.sectionHTML(Object.values(projectById), rw ? { film: false, replace: rw } : {}) : `
      <section class="doc" id="racconto" aria-label="Documentario: una strada dal 1903 a oggi, fino a Moretti">
        <div class="doc__pin">
          <div class="doc__screen" aria-hidden="true">${stills}
            <video class="doc__vid" muted playsinline preload="metadata" disablepictureinpicture poster="${D}poster-1903.jpg"></video>
            <div class="doc__shade"></div>
            <div class="doc__grain"></div>
          </div>
          <div class="doc__open">
            <p class="doc__kicker">Un documentario · 1900 → oggi</p>
            <h2 class="doc__h">Una strada,<br /><em>un secolo.</em></h2>
            <p class="doc__lead">La camera resta in una via di Lombardia e attraversa centoventi anni di edilizia: dalla calce al cemento armato, dal cantiere alla fabbrica, fino a Moretti.</p>
            <p class="doc__hint"><span class="doc__wheel" aria-hidden="true"><i></i></span>Uno scorrimento, una data</p>
          </div>
          <button type="button" class="doc__sound" aria-pressed="false" aria-label="Attiva il suono del tempo">
            <svg class="i-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9.5l5 5M21 9.5l-5 5"/></svg>
            <svg class="i-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>
            <span class="doc__sound-lbl">Suono</span><span class="doc__sound-eq" aria-hidden="true"><i></i><i></i><i></i></span>
          </button>
          <p class="doc__clock" aria-hidden="true"><span class="doc__clock-n">1900</span><span class="doc__clock-l"></span></p>
          <div class="doc__cards" aria-live="polite">${cards}
          </div>
          <nav class="doc__rail" aria-label="Le date del documentario"><ol>${rail}
          </ol></nav>
          <div class="doc__speed" aria-hidden="true"></div>
        </div>
      </section>`}
      ${rw ? prologue : ''}

      ${global.MorettiMappa ? '' : `
      <section class="section epilogue">
        <div class="wrap">
          <div class="epilogue__head">
            <h2 class="h2">Il racconto continua <em>in ogni opera</em></h2>
            <p class="lead">Cantine, centri commerciali, sedi direzionali, scuole e poli logistici: ogni lavoro è fotografato com’è stato costruito e si può aprire in 3D.</p>
          </div>
          <div class="grid grid--featured">${featured.map(projectCard).join('')}</div>
        </div>
      </section>`}

      <section class="section section--grey vocab">
        <div class="wrap">
          <div class="epilogue__head">
            <h2 class="h2">Le parole <em>dell’architettura</em></h2>
            <p class="lead">Ogni opera è scritta con un vocabolario di pezzi prodotti a Erbusco e Balocco. Apri un pezzo per vederlo ingrandito e seguirne la presentazione 3D.</p>
          </div>
          <div class="pf-grid">${pieces.map(prefabCard).join('')}</div>
        </div>
      </section>`;
  }

  function initHome(root) {
    const reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // la striscia dell'evoluzione si anima quando entra in vista (sotto il film, se c'è)
    const pro = root.querySelector('.prologue');
    if (pro && 'IntersectionObserver' in global) {
      const io = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { pro.classList.add('is-in'); io.disconnect(); }
      }, { rootMargin: '0px 0px -15% 0px' });
      io.observe(pro);
    } else if (pro) requestAnimationFrame(() => pro.classList.add('is-in'));
    const scrollTo = (el) => el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });

    root.querySelector('[data-scroll-story]')?.addEventListener('click', (e) => {
      e.preventDefault();
      scrollTo(document.getElementById('racconto'));
    });

    const doc = root.querySelector('.doc');
    if (!doc) return () => {};
    const pin = doc.querySelector('.doc__pin');
    const vid = doc.querySelector('.doc__vid');
    const stills = [...doc.querySelectorAll('.doc__still')];
    const cards = [...doc.querySelectorAll('.doc__card')];
    const stops = [...doc.querySelectorAll('.doc__stop')];
    const clockN = doc.querySelector('.doc__clock-n');
    const clockL = doc.querySelector('.doc__clock-l');
    const html = document.documentElement;
    const M = DOC.length;
    const END = 37.95;

    // la sceneggiatura, misurata in schermate di scorrimento: apertura, poi sosta su ogni data e salto verso la successiva
    const INTRO = 0.9, HOLD = 1.15, LAST = 1.5, TRAVEL = 1.75;
    const win = (i) => (i === 0 ? [0, 0.3] : i === M - 1 ? [END - 0.42, END] : [DOC[i].t - 0.35, DOC[i].t + 0.3]);
    const segs = [{ kind: 'intro', len: INTRO }];
    DOC.forEach((d, i) => {
      segs.push({ kind: 'hold', i, len: i === M - 1 ? LAST : HOLD });
      if (i < M - 1) segs.push({ kind: 'travel', i, len: TRAVEL });
    });
    let acc = 0;
    segs.forEach((s) => { s.at = acc; acc += s.len; });
    const TOTAL = acc;
    doc.style.setProperty('--units', TOTAL.toFixed(3));

    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

    // dove ci troviamo, per una posizione u (in schermate) lungo il documentario
    function stateAt(u) {
      u = clamp(u, 0, TOTAL);
      let s = segs[segs.length - 1];
      for (const x of segs) { if (u < x.at + x.len) { s = x; break; } }
      const k = clamp((u - s.at) / s.len);
      if (s.kind === 'intro') {
        const r = clamp((k - 0.5) / 0.5);
        return { t: 0, stop: 0, hold: -1, open: 1 - clamp((k - 0.35) / 0.55), year: Math.round(1900 + 3 * ease(r)), speed: 0, fill: 0 };
      }
      if (s.kind === 'hold') {
        const [a, b] = win(s.i);
        return { t: a + (b - a) * k, stop: s.i, hold: s.i, open: 0, year: DOC[s.i].year, speed: 0, fill: s.i, k };
      }
      const a = win(s.i)[1], b = win(s.i + 1)[0];
      const y0 = DOC[s.i].year, y1 = DOC[s.i + 1].year;
      return {
        t: a + (b - a) * k, stop: k < 0.5 ? s.i : s.i + 1, hold: -1, open: 0,
        year: Math.round(y0 + (y1 - y0) * ease(k)), speed: Math.pow(Math.sin(Math.PI * k), 2), fill: s.i + k
      };
    }

    let H = pin.clientHeight || global.innerHeight;
    let top = 0;
    const measure = () => {
      H = pin.clientHeight || global.innerHeight;
      top = doc.getBoundingClientRect().top + global.scrollY;
    };
    const rawU = () => (global.scrollY - top) / H;

    // il video: versione leggera sugli schermi piccoli o con il risparmio dati
    const small = global.matchMedia('(max-width: 900px)').matches || (navigator.connection && navigator.connection.saveData);
    let loaded = false, ready = false, broken = false, unlocked = false;
    function load() {
      if (loaded || reduce) return;
      loaded = true;
      vid.preload = 'auto';
      vid.src = `assets/racconto/doc/doc-${small ? 'sd' : 'hd'}.mp4`;
      vid.load();
    }
    vid.addEventListener('loadeddata', () => { ready = true; pin.classList.add('is-ready'); kick(); });
    vid.addEventListener('error', () => { broken = true; pin.classList.remove('is-ready'); });
    // Safari mostra i fotogrammi cercati solo dopo un primo play: lo si fa, muto, al primo gesto
    const unlock = () => {
      if (unlocked || !loaded) return;
      unlocked = true;
      const p = vid.play();
      if (p && p.then) p.then(() => vid.pause()).catch(() => { unlocked = false; });
    };

    let us = null, raf = 0, last = 0, near = false;
    let shown = { stop: -1, hold: -2, year: null, fill: -1, open: -1, inside: null, label: null };
    let curT = 0;

    function render(st) {
      live = st;
      if (st.stop !== shown.stop) {
        stills.forEach((el, i) => el.classList.toggle('is-on', i === st.stop));
        stops.forEach((el, i) => { el.classList.toggle('is-on', i === st.stop); el.setAttribute('aria-current', i === st.stop ? 'step' : 'false'); });
        shown.stop = st.stop;
      }
      if (st.hold !== shown.hold) {
        cards.forEach((el, i) => {
          const on = i === st.hold;
          el.classList.toggle('is-on', on);
          el.setAttribute('aria-hidden', on ? 'false' : 'true');
        });
        pin.classList.toggle('is-holding', st.hold >= 0);
        shown.hold = st.hold;
      }
      const label = st.hold === M - 1 ? 'oggi' : '';
      if (st.year !== shown.year) { clockN.textContent = st.year; shown.year = st.year; }
      if (label !== shown.label) { clockL.textContent = label; shown.label = label; }
      if (Math.abs(st.fill - shown.fill) > 0.002) {
        stops.forEach((el, i) => el.style.setProperty('--fill', clamp(st.fill - i).toFixed(3)));
        shown.fill = st.fill;
      }
      pin.style.setProperty('--speed', st.speed.toFixed(3));
      if (Math.abs(st.open - shown.open) > 0.002) { pin.style.setProperty('--open', st.open.toFixed(3)); shown.open = st.open; }
      pin.classList.toggle('is-travel', st.speed > 0.04);
    }

    function seek(t) {
      if (!ready || broken) return;
      curT = t;
      if (vid.seeking) return;
      if (Math.abs(vid.currentTime - t) > 1 / 40) {
        try { vid.currentTime = t; } catch (e) { /* metadati non ancora pronti */ }
      }
    }
    vid.addEventListener('seeked', () => { if (Math.abs(vid.currentTime - curT) > 1 / 40) seek(curT); });

    function tick(now) {
      raf = 0;
      const dt = Math.min(64, now - (last || now));
      last = now;
      const u = clamp(rawU(), 0, TOTAL);
      // un po' d'inerzia: la camera non scatta con la rotella, scivola
      us = us === null || reduce || anim ? u : us + (u - us) * (1 - Math.exp(-dt / 110));
      if (Math.abs(us - u) < 0.0004) us = u;
      const st = stateAt(us);
      render(st);
      seek(st.t);
      const r = rawU();
      html.classList.toggle('doc-in', r > 0.001 && r < TOTAL);
      if (near && (Math.abs(us - u) > 0.0004 || vid.seeking)) raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

    /* Il suono del tempo che corre: un orologio sintetizzato (Web Audio, nessun file da scaricare).
       Sulle date batte piano, tic-tac; nel salto i colpi accelerano con la camera, sale un soffio d'aria
       e all'arrivo suona un piccolo rintocco. Parte solo dopo un gesto (pulsante "Suono"). */
    const soundBtn = doc.querySelector('.doc__sound');
    const SOUND_KEY = 'moretti-doc-suono';
    const clock = { ctx: null, on: false, next: 0, tock: false, timer: 0, wind: null, windGain: null, windBand: null, prevHold: -2 };
    let live = { speed: 0, hold: -1, open: 1 };
    function audioInit() {
      if (clock.ctx) return clock.ctx;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const out = ctx.createDynamicsCompressor();
      out.threshold.value = -18; out.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = 0.85;
      out.connect(master).connect(ctx.destination);
      const len = ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      // il soffio: rumore filtrato, sempre acceso ma muto finché la camera non corre
      const wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
      const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 0.7; band.frequency.value = 500;
      const wg = ctx.createGain(); wg.gain.value = 0;
      wind.connect(band).connect(wg).connect(out);
      wind.start();
      Object.assign(clock, { ctx, out, noise: buf, wind, windGain: wg, windBand: band });
      return ctx;
    }
    function tickAt(t, vol, tock) {
      const { ctx, out, noise } = clock;
      // lo scatto: un istante di rumore acuto
      const n = ctx.createBufferSource(); n.buffer = noise;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = tock ? 1800 : 2600;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(vol, t + 0.0015); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      n.connect(hp).connect(ng).connect(out);
      n.start(t, Math.random() * 0.8, 0.05);
      // il corpo metallico della cassa
      [[tock ? 1180 : 1560, 0.55, 0.07], [tock ? 3150 : 4200, 0.22, 0.025]].forEach(([f, k, d]) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * (0.99 + Math.random() * 0.02);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * k, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
      });
    }
    function chime(t) {
      const { ctx, out } = clock;
      // un colpo sordo e un rintocco che si spegne piano: la camera è arrivata
      [[1318.5, 0.11, 2.2], [1975.5, 0.05, 1.6], [659.3, 0.06, 2.6]].forEach(([f, v, d]) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05);
      });
      const o = clock.ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.25);
      const g = clock.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.4);
    }
    function schedule() {
      const { ctx } = clock;
      if (!ctx || !clock.on) return;
      const now = ctx.currentTime;
      const inside = html.classList.contains('doc-in') && !document.hidden;
      const sp = inside ? live.speed : 0;
      clock.windBand.frequency.setTargetAtTime(380 + 2600 * sp, now, 0.08);
      clock.windGain.gain.setTargetAtTime(inside ? 0.2 * Math.pow(sp, 1.6) : 0, now, 0.1);
      if (inside && live.hold >= 0 && clock.prevHold === -1) chime(now + 0.02);
      clock.prevHold = inside ? live.hold : -2;
      if (!inside || live.open > 0.6) { clock.next = 0; return; }
      // fermi su una data: un colpo al secondo; nel salto fino a ~28 colpi al secondo
      const travelling = live.hold < 0;
      const rate = travelling ? 2 + 26 * Math.pow(sp, 1.25) : 1;
      if (!clock.next || clock.next < now - 0.2) clock.next = now + 0.03;
      while (clock.next < now + 0.12) {
        tickAt(clock.next, travelling ? 0.32 + 0.3 * sp : 0.22, clock.tock);
        clock.tock = !clock.tock;
        clock.next += 1 / rate;
      }
    }
    function setSound(on, remember = true) {
      if (on) {
        const ctx = audioInit();
        if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        clock.on = true;
        if (!clock.timer) clock.timer = setInterval(schedule, 30);
      } else {
        clock.on = false;
        if (clock.timer) { clearInterval(clock.timer); clock.timer = 0; }
        if (clock.ctx) { clock.windGain.gain.setTargetAtTime(0, clock.ctx.currentTime, 0.05); clock.ctx.suspend(); }
      }
      soundBtn.setAttribute('aria-pressed', String(on));
      soundBtn.setAttribute('aria-label', on ? 'Disattiva il suono' : 'Attiva il suono del tempo');
      pin.classList.toggle('is-sound', on);
      if (remember) { try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) { /* storage non disponibile */ } }
    }
    soundBtn.addEventListener('click', () => setSound(soundBtn.getAttribute('aria-pressed') !== 'true'));
    // chi l'aveva acceso lo ritrova acceso, al primo gesto sulla pagina (il browser non permette di più)
    let wantSound = false;
    try { wantSound = localStorage.getItem(SOUND_KEY) === '1'; } catch (e) { /* niente */ }
    const resumeSound = (e) => {
      if (!wantSound || clock.on || (e && e.target && e.target.closest && e.target.closest('.doc__sound'))) return;
      setSound(true, false);
    };
    if (wantSound) { soundBtn.setAttribute('aria-pressed', 'false'); soundBtn.classList.add('is-wanted'); }
    global.addEventListener('pointerdown', resumeSound, { passive: true });
    global.addEventListener('keydown', resumeSound);

    const onScroll = () => { unlock(); kick(); };
    const onResize = () => { measure(); kick(); };
    global.addEventListener('scroll', onScroll, { passive: true });
    global.addEventListener('resize', onResize);
    const onGesture = () => unlock();
    global.addEventListener('pointerdown', onGesture, { passive: true });
    global.addEventListener('touchstart', onGesture, { passive: true });

    // il video si carica quando il documentario si avvicina
    const io = new IntersectionObserver(([en]) => {
      near = en.isIntersecting;
      if (near) { load(); measure(); kick(); }
    }, { rootMargin: '120% 0px 120% 0px' });
    io.observe(doc);

    /* Un gesto, una data: la rotella (o lo swipe, o una freccia) fa partire tutto il salto fino alla data
       successiva, e la camera ci arriva da sola. Le soste sono le "ancore"; la 0 è l'apertura. */
    const holdAt = (i) => segs.find((s) => s.kind === 'hold' && s.i === i);
    const ANCH = [0, ...DOC.map((d, i) => { const s = holdAt(i); return s.at + s.len * 0.45; })];
    const STEP_MS = 3400, SHORT_MS = 1000;
    let anim = null, lastWheel = 0, wheelAcc = 0, touchY = null;
    const easeIO = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
    const scrollU = (u) => global.scrollTo({ top: Math.round(top + u * H), behavior: 'instant' });
    const anchorNow = (u) => { let k = 0; ANCH.forEach((a, j) => { if (a <= u + 0.06) k = j; }); return k; };

    function animTo(u1, ms) {
      measure();
      const u0 = clamp(rawU(), -0.05, TOTAL + 0.05);
      if (reduce || ms <= 0) { anim = null; scrollU(u1); kick(); return; }
      anim = { u0, u1, t0: performance.now(), ms };
      const step = (now) => {
        if (!anim) return;
        const k = clamp((now - anim.t0) / anim.ms);
        scrollU(anim.u0 + (anim.u1 - anim.u0) * easeIO(k));
        if (k < 1) requestAnimationFrame(step);
        else { anim = null; kick(); }
      };
      requestAnimationFrame(step);
    }
    function goAnchor(j) {
      const from = anchorNow(clamp(rawU(), 0, TOTAL));
      const hops = Math.abs(j - from);
      // il salto tra due date dura come un piccolo film; più date insieme, un po' di più ma non troppo
      const ms = j === 0 || from === 0 ? SHORT_MS + (hops > 1 ? 900 * (hops - 1) : 0) : Math.min(5200, STEP_MS + (hops - 1) * 700);
      animTo(ANCH[j], ms);
    }
    const goStop = (i) => goAnchor(i + 1);
    // un passo avanti o indietro; false = il gesto torna alla pagina (prima dell'apertura o dopo l'ultima data)
    function stepDir(dir) {
      const u = rawU();
      if (u < -0.02 || u > TOTAL) return false;
      const cur = anchorNow(clamp(u, 0, TOTAL));
      const off = Math.abs(clamp(u, 0, TOTAL) - ANCH[cur]) > 0.08;   // a metà strada (p. es. dopo aver trascinato la barra)
      if (dir > 0) {
        if (cur >= ANCH.length - 1) { if (u < TOTAL - 0.01) { animTo(TOTAL + 0.002, 700); return true; } return false; }
        goAnchor(cur + 1);
      } else {
        if (off) { goAnchor(cur); return true; }
        if (cur === 0) return false;
        goAnchor(cur - 1);
      }
      return true;
    }
    const inDoc = () => { const u = rawU(); return u > -0.02 && u < TOTAL - 0.005; };
    const onWheel = (e) => {
      if (e.ctrlKey || !near) return;
      measure();
      const u = rawU();
      const dir = Math.sign(e.deltaY);
      if (!dir) return;
      // si entra nel documentario solo dall'alto, all'apertura; dentro, ogni gesto è un passo
      const inside = (u >= -0.01 && u < TOTAL - 0.005) || (dir < 0 && u >= TOTAL - 0.005 && u < TOTAL + 0.04);
      if (!inside && !anim && !onWheel.locked) return;
      e.preventDefault();
      const now = performance.now();
      const quiet = now - lastWheel > 160;
      lastWheel = now;
      if (anim || onWheel.locked) return;
      if (quiet) wheelAcc = 0;
      wheelAcc += Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : 1);
      if (wheelAcc < 8) return;
      if (stepDir(dir)) onWheel.locked = true;
      else global.scrollBy({ top: e.deltaY * (e.deltaMode === 1 ? 16 : 1), behavior: 'instant' });   // oltre i confini: torna la pagina
    };
    // il blocco si scioglie quando la rotella tace (anche l'inerzia del trackpad) e la camera è ferma
    const unlockWheel = setInterval(() => {
      if (onWheel.locked && !anim && performance.now() - lastWheel > 160) { onWheel.locked = false; wheelAcc = 0; }
    }, 60);
    const onTouchStart = (e) => { touchY = e.touches.length === 1 ? e.touches[0].clientY : null; };
    const onTouchMove = (e) => { if ((inDoc() || anim) && touchY !== null) e.preventDefault(); };
    const onTouchEnd = (e) => {
      if (touchY === null) return;
      const dy = touchY - (e.changedTouches[0] ? e.changedTouches[0].clientY : touchY);
      touchY = null;
      if (anim || Math.abs(dy) < 28) return;
      measure();
      if (!inDoc() && !(dy < 0 && rawU() >= TOTAL - 0.005 && rawU() < TOTAL + 0.04)) return;
      if (!stepDir(Math.sign(dy))) {
        // fuori dai confini: si lascia scorrere la pagina come farebbe il dito
        global.scrollBy({ top: dy * 1.5, behavior: 'smooth' });
      }
    };
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target.tagName)) return;
      const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
      if (!dir || !inDoc()) return;
      e.preventDefault();
      if (!anim) stepDir(e.shiftKey && e.key === ' ' ? -1 : dir);
    };
    global.addEventListener('wheel', onWheel, { passive: false });
    global.addEventListener('touchstart', onTouchStart, { passive: true });
    global.addEventListener('touchmove', onTouchMove, { passive: false });
    global.addEventListener('touchend', onTouchEnd, { passive: true });
    global.addEventListener('keydown', onKey);

    stops.forEach((b) => b.addEventListener('click', () => goStop(Number(b.dataset.go))));
    root.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      measure();
      global.scrollTo({ top: top, behavior: 'instant' });
      requestAnimationFrame(() => goStop(Number(a.dataset.jump) === 0 ? M - 2 : M - 1));
    }));

    measure();
    if (reduce) pin.classList.add('is-reduced');
    render(stateAt(clamp(rawU(), 0, TOTAL)));
    kick();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      global.removeEventListener('scroll', onScroll);
      global.removeEventListener('resize', onResize);
      global.removeEventListener('pointerdown', onGesture);
      global.removeEventListener('touchstart', onGesture);
      global.removeEventListener('wheel', onWheel);
      global.removeEventListener('touchstart', onTouchStart);
      global.removeEventListener('touchmove', onTouchMove);
      global.removeEventListener('touchend', onTouchEnd);
      global.removeEventListener('keydown', onKey);
      global.removeEventListener('pointerdown', resumeSound);
      global.removeEventListener('keydown', resumeSound);
      clearInterval(unlockWheel);
      anim = null;
      if (clock.timer) clearInterval(clock.timer);
      if (clock.ctx) clock.ctx.close();
      html.classList.remove('doc-in');
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    };
  }

  global.MorettiStory = { homeHTML, initHome, nextChapterHTML, chapterTag, archSVG, SITE_CHAPTERS };
})(window);
