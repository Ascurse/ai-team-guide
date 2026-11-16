// Стопка листов на подставке: по листу на ход, кэшированная часть сжата в пачку, свежий лист лежит сверху
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj, put, rad, register, rings, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой', cached: (n) => `лист ${n} · кэш`, fresh: (n) => `лист ${n} · новый` },
  en: { rest: 'rest', cached: (n) => `sheet ${n} · cached`, fresh: (n) => `sheet ${n} · new` },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

const MAX = 50, W = 46, D = 64, TH = 1.7, GAP = 8, ROT = 9, DROP = 6, PULL = 24, STAG = 35, M = 8, PZ = 7;
const FALL = [1, 0.42, 0.16];
const SHAPE = fillet([[0, 0], [W, 0], [W, D], [0, D]], [1.6, 1.6, 1.6, 1.6]);
const LINES = [[6, 24, 9]].concat([16, 22, 28, 34, 40, 46].map((v, k) => [6, k === 5 ? W - 18 : W - 6, v]));
const pad = (n) => String(n).padStart(2, '0');

// Лёгкая неровность пачки: листы сложены рукой, а не станком
const jitter = (j) => [Math.sin(j * 12.99) * 0.7, Math.sin(j * 7.31 + 1) * 0.7];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  const top = MAX * TH + GAP + DROP;
  fit(C, [[-M, -M, -PZ], [W + M + PULL, D + M, -PZ], [W + M + PULL, -M, -PZ], [-M, D + M, -PZ], [-M, -M, top], [W + PULL, 0, top], [0, D, top]], 200, 166);
  const P = proj(C), front = facing(C);

  let n = clamp(Math.round(value), 1, MAX), act = -2;
  const rest = (j) => {
    if (j < n - 1) { const [jx, jy] = jitter(j); return { z: (j + 1) * TH, r: 0, ox: jx, oy: jy }; }
    return { z: n * TH + GAP, r: ROT, ox: 3, oy: -3 };
  };
  const at = (q, sx, u, v, z) => {
    const s = Math.sin(rad(q.r)), c = Math.cos(rad(q.r)), du = u - W / 2, dv = v - D / 2;
    return P(W / 2 + du * c - dv * s + q.ox + sx, D / 2 + du * s + dv * c + q.oy, z);
  };

  const g = mk('g', {}, svg);
  const [pr, pi] = rings(-M, -M, W + M, D + M, 7, 2);
  put(solid(g), prism(P, front, pr, pi, -PZ, 0));
  const block = mk('path', { class: 'sil' }, g);

  const sheets = [];
  for (let j = 0; j < MAX; j++) {
    const grp = mk('g', {}, g);
    const back = mk('path', { class: 'lo' }, grp), face = mk('path', { class: 'lo' }, grp), lines = mk('path', { class: 'nf lo' }, grp);
    sheets.push({ back, face, lines, z: tween(0), r: tween(0), ox: tween(0), oy: tween(0), sx: tween(0), drawn: '' });
  }

  function draw(j, now) {
    const sh = sheets[j];
    if (j >= n) { if (sh.drawn) { sh.drawn = ''; sh.back.setAttribute('d', ''); sh.face.setAttribute('d', ''); sh.lines.setAttribute('d', ''); } return; }
    const q = { z: tval(sh.z, now), r: tval(sh.r, now), ox: tval(sh.ox, now), oy: tval(sh.oy, now) }, sx = tval(sh.sx, now);
    const key = [q.z, q.r, q.ox, q.oy, sx].join();
    if (key === sh.drawn) return;
    sh.drawn = key;
    const ring = (z) => SHAPE.map((p) => at(q, sx, p[0], p[1], z));
    sh.back.setAttribute('d', j === n - 1 ? poly(ring(q.z - TH)) : '');
    sh.face.setAttribute('d', poly(ring(q.z)));
    sh.lines.setAttribute('d', LINES.map(([u0, u1, v]) => open([at(q, sx, u0, v, q.z), at(q, sx, u1, v, q.z)])).join(''));
  }

  // Пачка — одна оболочка: её контур яркий, листы внутри тусклые
  function drawBlock() {
    if (n < 2) { block.setAttribute('d', ''); return; }
    const foot = SHAPE.map((p) => P(p[0], p[1], 0)), lid = SHAPE.map((p) => P(p[0], p[1], (n - 1) * TH));
    block.setAttribute('d', poly(hull(foot.concat(lid))));
  }

  // Попадание по позе покоя: сверху вниз, первый лист, чья плита накрывает указатель
  let hits = [];
  const inside = (pts, x, y) => {
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (s && c !== s) return false; s = c; }
    }
    return true;
  };
  function rehit() {
    hits = [];
    for (let j = 0; j < n; j++) {
      const q = rest(j);
      hits.push(hull(SHAPE.map((p) => at(q, 0, p[0], p[1], q.z)).concat(SHAPE.map((p) => at(q, 0, p[0], p[1], q.z - TH)))));
    }
  }
  const hit = ([x, y]) => { for (let j = n - 1; j >= 0; j--) if (inside(hits[j], x, y)) return j; return -1; };

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (let j = 0; j < MAX; j++) {
      draw(j, now);
      const sh = sheets[j];
      if (j < n && [sh.z, sh.r, sh.ox, sh.oy, sh.sx].some((t) => !tdone(t, now))) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : n - 1;
    act = a;
    sheets.forEach((sh, j) => {
      if (j >= n) return;
      const d = Math.abs(j - from), delay = d * STAG;
      tset(sh.sx, a >= 0 ? PULL * (FALL[Math.abs(j - a)] || 0) : 0, now, delay);
      // В покое яркий край у свежего листа: только он оплачивается по полной цене
      const lit = j === (a < 0 ? n - 1 : a);
      sh.face.setAttribute('class', lit ? 'sil hi' : j === n - 1 ? 'sil' : 'lo');
    });
    read.textContent = a < 0 ? L.rest : a === n - 1 ? L.fresh(pad(a + 1)) : L.cached(pad(a + 1));
    B.wake();
  }

  function layout(prev) {
    const now = performance.now();
    sheets.forEach((sh, j) => {
      if (j >= n) return;
      const q = rest(j);
      if (j >= prev) { sh.z = tween(q.z + (prev && j === n - 1 ? DROP : 0)); sh.r = tween(q.r); sh.ox = tween(q.ox); sh.oy = tween(q.oy); sh.sx = tween(0); sh.drawn = ''; }
      tset(sh.z, q.z, now, 0); tset(sh.r, q.r, now, 0); tset(sh.ox, q.ox, now, 0); tset(sh.oy, q.oy, now, 0);
    });
    drawBlock(); rehit();
  }
  layout(0);
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      const k = clamp(Math.round(v), 1, MAX);
      if (k === n) return;
      const prev = n; n = k;
      layout(prev);
      setActive(act >= n ? -1 : act, true);
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'stack',
  means: 'Every turn the model re-reads the whole stack: the cached part is one tight block, only the newest sheet lies loose on top.',
  rules: [1, 2, 4, 5, 6],
  range: [1, 25, 50],
  tour: [[184, 151], [142, 200], [142, 243], null],
  mount,
};
