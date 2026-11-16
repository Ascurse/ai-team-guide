// Лестница моделей: ступень на каждую модель, высота ступени — выбранная мерка, фишка стоит на выбранной модели
import HL from '../../vendor/hairline-kernel.js';

const { Cam, circ, clamp, facing, fit, hull, lerp, prism, proj, ringAt, rings, disposer, mk, pointer, put, register, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой' },
  en: { rest: 'rest' },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// Имена и доли цены сессии повторяют src/data/ladder.js; виджет присылает свои доли через shape()
const NAMES = ['Luna', 'Terra', 'Sol', 'Astra'];
const SHARES = [0.01, 0.1, 0.2, 1];
const N = 4, D = 40, W = 66, G = 0.4, HMIN = 7, HSPAN = 92, OUT = 10, STAG = 40;
const PR = 5.5, PH = 9, HR = 3.6, HH = 5, HOP = 14, TT = 3.5, NOSE = 3.5;
const HMAX = HMIN + HSPAN;
const y0 = (i) => (N - 1 - i) * D;
const heightOf = (share) => HMIN + clamp(share, 0, 1) * HSPAN;
const footprint = (i, s) => rings(s, y0(i) + G / 2, s + W, y0(i) + D - G / 2, 2.4, 1.2);
// Тело ступени уже проступи: проступь нависает над подступенком
const riser = (i, s) => rings(s + 0.8, y0(i) + G / 2, s + W - 0.8, y0(i) + D - G / 2 - NOSE, 2, 1);
const shift = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

// Точка внутри выпуклого многоугольника экрана
function inside([x, y], poly) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
    if (c && sign && c !== sign) return false;
    if (c) sign = c;
  }
  return true;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.42);
  fit(C, [[0, 0, 0], [W + OUT, N * D, 0], [W + OUT, 0, 0], [0, N * D, 0], [0, 0, HMAX + PH + HH + HOP], [0, N * D, HMAX]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk('g', {}, svg);

  let shares = SHARES.slice(), sel = clamp(Math.round(value), 0, N - 1), over = -1;
  const steps = [];
  // Дальние ступени рисуются первыми, ближняя Luna последней
  for (let i = N - 1; i >= 0; i--) {
    const grp = mk('g', {}, g);
    steps[i] = { grp, body: solid(grp), el: solid(grp), ht: heightOf(shares[i]), h: tween(heightOf(shares[i])), s: tween(0), drawn: '' };
  }
  const peg = mk('g', {}, g), body = solid(peg), head = solid(peg);
  const at = tween(sel);
  let pegAfter = -1, pegDrawn = '';

  function layout() {
    steps.forEach((st, i) => {
      const [ring] = footprint(i, 0);
      st.hull = hull(ringAt(P, ring, 0).concat(ringAt(P, ring, st.ht)));
    });
  }
  layout();

  function drawStep(st, i, now) {
    const h = tval(st.h, now), s = tval(st.s, now), key = h + ',' + s;
    if (key === st.drawn) return;
    st.drawn = key;
    const [ring, inner] = footprint(i, s), [bRing, bInner] = riser(i, s);
    put(st.body, prism(P, front, bRing, bInner, 0, h - TT));
    put(st.el, prism(P, front, ring, inner, h - TT, h));
  }

  // Фишка перепрыгивает: поднимается над более высокой ступенью и опускается на новую
  function drawPeg(now) {
    const p = tval(at, now), i = Math.floor(p), j = Math.min(i + 1, N - 1), f = p - i;
    const hi = tval(steps[i].h, now), hj = tval(steps[j].h, now), top = Math.max(hi, hj) + HOP;
    const arc = Math.sin(Math.PI * f), z = f < 0.5 ? lerp(hi, top, arc) : lerp(hj, top, arc);
    const cx = W / 2 + lerp(tval(steps[i].s, now), tval(steps[j].s, now), f), cy = lerp(y0(i), y0(j), f) + D / 2;
    const key = [cx, cy, z].join(',');
    if (key === pegDrawn) return;
    pegDrawn = key;
    const k = Math.round(p);
    if (k !== pegAfter) { pegAfter = k; steps[k].grp.after(peg); }
    put(body, prism(P, front, shift(circ(PR, 16), cx, cy), shift(circ(PR - 1.2, 16), cx, cy), z, z + PH));
    put(head, prism(P, front, shift(circ(HR, 14), cx, cy), shift(circ(HR - 1, 14), cx, cy), z + PH, z + PH + HH));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(at, now);
    steps.forEach((st, i) => { drawStep(st, i, now); if (!tdone(st.h, now) || !tdone(st.s, now)) moving = true; });
    drawPeg(now);
    return moving;
  });
  bag.add(B.unregister);

  function show() {
    const now = performance.now(), lit = over >= 0 ? over : sel;
    steps.forEach((st, i) => {
      const reach = over < 0 ? 0 : OUT * clamp(1 - Math.abs(i - over) / 2, 0, 1);
      tset(st.s, reach, now, over < 0 ? 0 : Math.abs(i - over) * STAG);
      st.el.sil.classList.toggle('hi', i === lit); st.body.sil.classList.toggle('hi', i === lit);
    });
    tset(at, lit, now, 0);
    read.textContent = over < 0 ? L.rest : NAMES[over];
    B.wake();
  }
  show();

  function hit(p) {
    for (let i = 0; i < N; i++) if (inside(p, steps[i].hull)) return i;
    return -1;
  }

  bag.add(pointer(stage, {
    move: (p) => { const i = hit(p); if (i !== over) { over = i; show(); } },
    leave: () => { if (over !== -1) { over = -1; show(); } },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { const k = clamp(Math.round(v), 0, N - 1); if (k !== sel) { sel = k; show(); } },
    // Доли мерки от виджета: высоты ступеней перестраиваются
    shape: (next) => {
      if (next.length !== N || next.every((v, i) => v === shares[i])) return;
      shares = next.slice();
      const now = performance.now();
      steps.forEach((st, i) => { st.ht = heightOf(shares[i]); tset(st.h, st.ht, now, Math.abs(i - sel) * STAG); });
      layout();
      B.wake();
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'ladder',
  means: 'A flight of steps, one per model; step height is the chosen measure and a peg stands on the chosen model.',
  rules: [1, 2, 4, 5, 9],
  range: [0, 1, 3],
  tour: [[215, 201], [150, 289], [240, 64], null],
  mount,
};
