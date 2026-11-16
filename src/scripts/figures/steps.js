// Ступени сессии: плита на каждый ход, высота плиты — цена хода; на ходу сжатия встаёт высокая узкая плита выжимки
import HL from '../../vendor/hairline-kernel.js';
import { sessionSlabs } from '../../lib/session-slabs.js';

const { Cam, clamp, facing, fit, hull, prism, proj, ringAt, rings, disposer, mk, pointer, put, register, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой', turn: (t, x) => `ход ${t} · ×${x}`, sum: (x) => `выжимка · ×${x}`, num: (v) => v.toFixed(1).replace('.', ',') },
  en: { rest: 'rest', turn: (t, x) => `turn ${t} · ×${x}`, sum: (x) => `summary · ×${x}`, num: (v) => v.toFixed(1) },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

const MAXN = 40, RUN = 205, W = 44, WS = 18, G = 0.6, HMAX = 80, TOPC = 101, SLIDE = 24, STAG = 20, WAVE = 7, SHIFT = 6;
const heightOf = (p) => (p.cost / TOPC) * HMAX;
const widthOf = (p) => (p.sum ? WS : W);

function inside([x, y], pts) {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
    if (c && sign && c !== sign) return false;
    if (c) sign = c;
  }
  return true;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [W + SLIDE, 0, 0], [0, RUN, 0], [W + SLIDE, RUN, 0], [0, 0, HMAX], [0, RUN, HMAX * 0.45]], 200, 165);
  const P = proj(C), front = facing(C);
  const g = mk('g', {}, svg);

  // Запас плит на самую длинную сессию: ход 1 ближе всех и рисуется последним
  const pool = [];
  for (let j = MAXN; j >= 0; j--) pool[j] = { el: solid(mk('g', {}, g)), h: tween(0), w: tween(W), s: tween(0), drawn: '' };

  let n = MAXN, a = clamp(Math.round(value), 2, n - 1), over = -1, parts = [], u = 1, hulls = [];
  const yOf = (j) => RUN - (j + 1) * u;
  const footprint = (j, s, w) => {
    const r = Math.min(1.5, (u - G) / 3);
    return rings(s, yOf(j) + G / 2, s + w, yOf(j) + u - G / 2, r, r / 2);
  };

  function layout(first) {
    const now = performance.now();
    parts = sessionSlabs(n, a);
    u = RUN / parts.length;
    pool.forEach((sl, j) => {
      const p = parts[j], h = p ? heightOf(p) : 0, w = p ? widthOf(p) : W;
      if (first) { sl.h = tween(h); sl.w = tween(w); } else { const d = Math.abs(j - (a - 1)) * SHIFT; tset(sl.h, h, now, d); tset(sl.w, w, now, d); }
      sl.drawn = '';
    });
    hulls = parts.map((p, j) => { const [ring] = footprint(j, 0, widthOf(p)); return hull(ringAt(P, ring, 0).concat(ringAt(P, ring, heightOf(p)))); });
  }
  layout(true);

  function drawSlab(sl, j, now) {
    const p = parts[j], h = tval(sl.h, now), w = tval(sl.w, now), s = tval(sl.s, now);
    const key = p ? [h, w, s, u].join() : 'off';
    if (key === sl.drawn) return;
    sl.drawn = key;
    if (!p || h < 0.2) { sl.el.sil.setAttribute('d', ''); sl.el.cr.setAttribute('d', ''); return; }
    const [ring, inner] = footprint(j, s, w);
    put(sl.el, prism(P, front, ring, inner, 0, h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    pool.forEach((sl, j) => { drawSlab(sl, j, now); if (!tdone(sl.h, now) || !tdone(sl.w, now) || !tdone(sl.s, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // Плиту под указателем выдвигают вперёд, как книгу с полки; соседки выходят меньше
  function show() {
    const now = performance.now(), lit = over >= 0 ? over : a - 1;
    pool.forEach((sl, j) => {
      const reach = over < 0 ? 0 : SLIDE * clamp(1 - Math.abs(j - over) / WAVE, 0, 1);
      tset(sl.s, reach, now, over < 0 ? 0 : Math.abs(j - over) * STAG);
      sl.el.sil.classList.toggle('hi', j === lit);
    });
    const p = parts[over];
    read.textContent = !p ? L.rest : p.sum ? L.sum(L.num(p.cost / BASE)) : L.turn(p.turn, L.num(p.cost / BASE));
    B.wake();
  }
  show();

  function hit(pt) {
    for (let j = 0; j < hulls.length; j++) if (inside(pt, hulls[j])) return j;
    return -1;
  }

  bag.add(pointer(stage, {
    move: (pt) => { const j = hit(pt); if (j !== over) { over = j; show(); } },
    leave: () => { if (over !== -1) { over = -1; show(); } },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { const k = clamp(Math.round(v), 2, n - 1); if (k !== a) { a = k; over = -1; layout(false); show(); } },
    // Длина сессии от виджета: плиты перестраиваются под новое число ходов
    setTurns: (m) => {
      const k = clamp(Math.round(m), 3, MAXN);
      if (k === n) return;
      n = k; a = clamp(a, 2, n - 1); over = -1; layout(false); show();
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'steps',
  means: 'A staircase of slabs, one per turn, height = turn cost; compaction adds a tall thin summary slab and the stairs restart low.',
  rules: [1, 2, 4, 5, 9],
  range: [5, 30, 39],
  tour: [[225, 69], [80, 250], [310, 150], null],
  mount,
};
