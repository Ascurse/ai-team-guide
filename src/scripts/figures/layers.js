// Шкаф из четырёх ящиков: толщина ящика — доля статьи в контексте, пунктир сверху — высота стопки «как есть»
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fit, hull, mk, open, pointer, poly, prism, proj, put, register, ringAt, rrect, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой', names: ['Инструкции', 'Схемы инструментов', 'Выводы инструментов', 'Диалог'] },
  en: { rest: 'rest', names: ['Instructions', 'Tool schemas', 'Tool outputs', 'Conversation'] },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// Числа из src/lib/sim.js: START, PER_TURN и OUTPUT_SHARE
const SYS = 9000, TOOLS = 16000, PER_TURN = 6000, OUT_SHARE = 0.84;
// Слои снизу вверх, как в spendAt: инструкции, схемы, выводы, диалог
function sizesAt(turn, toolsShare, keep) {
  const outputs = Math.round(PER_TURN * OUT_SHARE);
  return [SYS, Math.round(TOOLS * toolsShare), Math.round(outputs * keep) * turn, (PER_TURN - outputs) * turn];
}

const MAX = 50, W = 56, D = 44, H = 92, FLOOR = 3, GAP = 1.2, M = 8, PZ = 5, PULL = 30, STAG = 50;
const FALL = [1, 0.3, 0.1];
const N = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  const top = H + N * GAP;
  fit(C, [[-M, -M, -PZ], [W + M + PULL, D + M, -PZ], [W + M + PULL, -M, -PZ], [-M, D + M, -PZ], [-M, -M, top], [W + PULL, 0, top], [0, D, top]], 200, 166);
  const P = proj(C), front = facing(C);

  let turn = clamp(Math.round(value), 1, MAX), opts = { toolsShare: 1, keep: 1, focus: 2 }, act = -2;
  let sizes = [], spans = [];
  // Толщина ящика — его доля от стопки «как есть» того же хода, но не тоньше FLOOR
  function layout() {
    sizes = sizesAt(turn, opts.toolsShare, opts.keep);
    const asIs = sizesAt(turn, 1, 1).reduce((a, b) => a + b, 0);
    let z = 0;
    spans = sizes.map((s) => { const z0 = z; z += Math.max(FLOOR, (s / asIs) * H) + GAP; return [z0, z - GAP]; });
  }
  layout();

  const g = mk('g', {}, svg);
  put(solid(g), prism(P, front, rrect(-M, -M, W + M, D + M, 7, 4), rrect(2 - M, 2 - M, W + M - 2, D + M - 2, 5, 4), -PZ, 0));
  const shape = (dx) => rrect(dx, 0, W + dx, D, 3, 4);
  const ghost = mk('path', { class: 'dash lo' }, g);
  ghost.setAttribute('d', poly(ringAt(P, shape(0), top - GAP)));

  const slabs = spans.map(([z0, z1]) => {
    const grp = mk('g', {}, g);
    return { el: solid(grp), grip: mk('path', { class: 'nf lo' }, grp), z0: tween(z0), z1: tween(z1), dx: tween(0), drawn: '' };
  });

  function draw(k, now) {
    const s = slabs[k], z0 = tval(s.z0, now), z1 = tval(s.z1, now), dx = tval(s.dx, now);
    const key = [z0, z1, dx].join();
    if (key === s.drawn) return;
    s.drawn = key;
    put(s.el, prism(P, front, shape(dx), null, z0, z1));
    // Ручка на торце ящика, который выдвигается к зрителю
    const zm = (z0 + z1) / 2;
    s.grip.setAttribute('d', z1 - z0 < 4 ? '' : open([P(W + dx, D / 2 - 7, zm), P(W + dx, D / 2 + 7, zm)]));
  }

  // Попадание по позе покоя: сверху вниз, первый ящик, чья оболочка накрывает указатель
  const inside = (pts, x, y) => {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (sg && c !== sg) return false; sg = c; }
    }
    return true;
  };
  function hit([x, y]) {
    for (let k = N - 1; k >= 0; k--) {
      const [z0, z1] = spans[k];
      if (inside(hull(ringAt(P, shape(0), z0).concat(ringAt(P, shape(0), z1))), x, y)) return k;
    }
    return -1;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    slabs.forEach((s, k) => { draw(k, now); if (![s.z0, s.z1, s.dx].every((t) => tdone(t, now))) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : opts.focus;
    act = a;
    const total = sizes.reduce((x, y) => x + y, 0);
    slabs.forEach((s, k) => {
      const delay = Math.abs(k - from) * STAG;
      tset(s.z0, spans[k][0], now, delay);
      tset(s.z1, spans[k][1], now, delay);
      tset(s.dx, a >= 0 ? PULL * (FALL[Math.abs(k - a)] || 0) : 0, now, delay);
      // Яркий один ящик: под указателем, а в покое тот, что усыхает от включённого приёма
      s.el.sil.classList.toggle('hi', k === (a < 0 ? opts.focus : a));
    });
    read.textContent = a < 0 ? L.rest : `${L.names[a]} · ${Math.round((sizes[a] / total) * 100)}%`;
    B.wake();
  }
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v, next) => {
      turn = clamp(Math.round(v), 1, MAX);
      if (next) opts = next;
      layout();
      setActive(act, true);
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'layers',
  means: 'Four drawers, one per spending item, each as thick as its share; the dashed lid marks the as-is height.',
  rules: [1, 2, 4, 5, 9],
  range: [1, 30, 50],
  tour: [[200, 230], [200, 170], [200, 110], [300, 150], null],
  mount,
};
