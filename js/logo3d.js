/* ==========================================================================
   LOGO 3D MORETTI — il marchio si disegna in fil di ferro e poi si riempie
   Stile "scroll to draw": un tratteggio con un solo trattino che cresce fino
   alla lunghezza di tutti gli spigoli, poi il pieno rosso metallico.
   Uso: MorettiLogo3D.mount(canvas) -> { intro(), setProgress(t), destroy() }
   ========================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const RED = '#FA4238';

/* Il marchio ricalcato dal logo ufficiale (56 × 45 unità, y verso il basso):
   metà superiore, poi la stessa specchiata sotto. */
const TOP = [
  [[0, 0.4], [13, 0.4], [13, 6], [0, 20.8]],                                   // spalla sinistra
  [[18.6, 0.6], [23, 0.6], [27.4, 6.6], [14.6, 21.9], [2, 21.9]],              // banda "/"
  [[24.3, 0.6], [36.8, 0.6], [41.8, 7], [41.8, 21.9], [40, 21.9]],             // banda "\"
  [[42.8, 0.4], [56, 0.4], [56, 21.9], [42.8, 21.9]],                          // barra destra
];
const POLYS = [...TOP, ...TOP.map((p) => p.map(([x, y]) => [x, 45 - y]).reverse())];

function shapes() {
  return POLYS.map((p) => {
    const s = new THREE.Shape();
    // y capovolta: in three.js la y va verso l'alto
    const pts = p.map(([x, y]) => [x, -y]);
    // il contorno deve girare in senso antiorario dopo il capovolgimento
    const area = pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return a + (x * y2 - x2 * y); }, 0);
    const ordered = area < 0 ? pts.slice().reverse() : pts;
    ordered.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return s;
  });
}

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);

function mount(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.35, 8);
  camera.lookAt(0, 0, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight('#ffffff', 1.2);
  key.position.set(-3, 4, 5);
  scene.add(key);

  const S = 3.4 / 56;
  // il pieno ha un piccolo smusso che prende la luce; il fil di ferro segue la forma netta
  const solidGeo = new THREE.ExtrudeGeometry(shapes(), {
    depth: 7, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.35, bevelSegments: 3, curveSegments: 4,
  });
  const wireSrc = new THREE.ExtrudeGeometry(shapes(), { depth: 7.9, bevelEnabled: false });
  [solidGeo, wireSrc].forEach((g) => { g.center(); g.scale(S, S, S); });

  const logo = new THREE.Group();
  scene.add(logo);

  const wireMat = new THREE.LineDashedMaterial({ color: RED, transparent: true, dashSize: 0, depthWrite: false });
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(wireSrc, 20), wireMat);
  wire.computeLineDistances();
  const d = wire.geometry.attributes.lineDistance.array;
  const wireLength = d[d.length - 1];
  wireMat.gapSize = wireLength * 10;
  wire.scale.setScalar(1.002);
  logo.add(wire);

  const fillMat = new THREE.MeshPhysicalMaterial({
    color: RED, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.18,
    transparent: true, opacity: 0,
  });
  const fill = new THREE.Mesh(solidGeo, fillMat);
  logo.add(fill);

  // stato: drawn = quanto contorno è disegnato (intro), t = avanzamento dello scorrimento
  const state = { drawn: 0, t: 0 };
  let dirty = true, raf = 0, alive = true;

  function apply() {
    const filled = smooth(clamp(state.t / 0.55));
    const turn = smooth(clamp(state.t / 0.7));
    wireMat.dashSize = wireLength * state.drawn;
    wireMat.opacity = 1 - filled * 0.88;
    fillMat.opacity = filled;
    fill.visible = filled > 0.001;
    logo.rotation.y = THREE.MathUtils.degToRad(-42 + turn * 42);
    logo.rotation.x = THREE.MathUtils.degToRad(22 - turn * 22);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  function loop() {
    if (!alive) return;
    if (dirty) { apply(); renderer.render(scene, camera); dirty = false; }
    raf = requestAnimationFrame(loop);
  }
  loop();

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    /** il contorno si disegna da solo all'apertura della pagina */
    intro(duration = 2.2) {
      if (reduce || !window.gsap) { state.drawn = 1; dirty = true; return; }
      window.gsap.to(state, { drawn: 1, duration, ease: 'power2.inOut', onUpdate: () => { dirty = true; } });
    },
    /** t da 0 a 1: riempimento e rotazione legati allo scorrimento */
    setProgress(t) {
      if (Math.abs(t - state.t) < 1e-4) return;
      state.t = t;
      if (t > 0.02) state.drawn = Math.max(state.drawn, clamp(0.6 + t));   // chi scorre subito trova il contorno già pronto
      dirty = true;
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      if (window.gsap) window.gsap.killTweensOf(state);
      solidGeo.dispose(); wireSrc.dispose(); wire.geometry.dispose();
      fillMat.dispose(); wireMat.dispose(); pmrem.dispose();
      renderer.dispose();
    },
  };
}

window.MorettiLogo3D = { mount };
window.dispatchEvent(new Event('moretti-logo3d'));
