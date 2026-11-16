// Набор гирь в лотке: по гире на модель, размер — цена; рекомендованная поднята из гнезда
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fit, hull, mk, open, pointer, prism, proj, put, register, ringAt, rings, rrect, run, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой', cost: (n, c) => `${n} · ×${String(c).replace('.', ',')}` },
  en: { rest: 'rest', cost: (n, c) => `${n} · ×${c}` },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// Имена и цены относительно Terra — как в PRICES из sim.js, по возрастанию цены
const NAMES = ['Luna', 'Terra', 'Sol', 'Astra'];
const COST = [0.1, 1, 2, 10];
const N = NAMES.length, GAP = 7, LIFT = 12, SINK = 1.4, STAG = 45, PZ = 6, FALL = [1, 0.28, 0.1];
// Радиус по кубическому корню цены: гиря растёт объёмом, а самая лёгкая остаётся различимой
const RAD = COST.map((c) => 4 + 6 * Math.cbrt(c));
const CX = RAD.map((r, k) => RAD.slice(0, k).reduce((s, q) => s + 2 * q + GAP, 0) + r);
const disc = (cx, r) => rrect(cx - r, -r, cx + r, r, r, 14);
const tall = (r) => 1.6 * r;
const Y = RAD[N - 1] + 7, X0 = -7, X1 = CX[N - 1] + RAD[N - 1] + 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const R3 = RAD[N - 1], top = tall(R3) + LIFT;
  fit(C, [[X0, -Y, -PZ], [X1, Y, -PZ], [X1, -Y, -PZ], [X0, Y, -PZ], [CX[N - 1] - R3, -R3, top], [CX[N - 1] + R3, R3, top]], 200, 166);
  const P = proj(C), front = facing(C), back = (q) => !front(q);
  const ex = [Math.cos(C.az), -Math.sin(C.az)];

  let rec = clamp(Math.round(value), 0, N - 1), act = -2;
  const g = mk('g', {}, svg);
  const [tr, ti] = rings(X0, -Y, X1, Y, 6, 2);
  put(solid(g), prism(P, front, tr, ti, -PZ, 0));
  // Гнездо — кромка на крышке лотка и задняя стенка ниже неё
  CX.forEach((cx, k) => {
    const sock = disc(cx, RAD[k] + 1.6);
    mk('path', { d: open(ringAt(P, sock, 0)) + 'Z' + open(ringAt(P, run(sock, back), -SINK)), class: 'nf lo' }, g);
  });

  const ws = CX.map(() => {
    const grp = mk('g', {}, g);
    const guide = mk('path', { class: 'dash lo' }, grp);
    return { guide, parts: [solid(grp), solid(grp), solid(grp)], z: tween(0), drawn: '' };
  });

  function draw(k, now) {
    const w = ws[k], z = tval(w.z, now);
    if (String(z) === w.drawn) return;
    w.drawn = String(z);
    const cx = CX[k], r = RAD[k], b = z - SINK, h = 1.1 * r, nk = h + 0.22 * r, t = tall(r);
    put(w.parts[0], prism(P, front, disc(cx, r), disc(cx, r - 1.2), b, b + h));
    put(w.parts[1], prism(P, front, disc(cx, 0.45 * r), null, b + h, b + nk));
    put(w.parts[2], prism(P, front, disc(cx, 0.62 * r), disc(cx, 0.62 * r - 1), b + nk, b + t));
    w.guide.setAttribute('d', z < 1 ? '' : [1, -1].map((s) => open([P(cx + s * r * ex[0], s * r * ex[1], -SINK), P(cx + s * r * ex[0], s * r * ex[1], b)])).join(''));
  }

  // Попадание по неподвижной оболочке: от гнезда до верха поднятой гири
  const hits = CX.map((cx, k) => hull(ringAt(P, disc(cx, RAD[k] + 1.6), -SINK).concat(ringAt(P, disc(cx, RAD[k]), tall(RAD[k]) + LIFT))));
  const inside = (pts, x, y) => {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (sg && c !== sg) return false; sg = c; }
    }
    return true;
  };
  function hit([x, y]) {
    let best = -1, bd = Infinity;
    hits.forEach((hp, k) => {
      if (!inside(hp, x, y)) return;
      const d = Math.abs(P(CX[k], 0, 0)[0] - x);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    ws.forEach((w, k) => { draw(k, now); if (!tdone(w.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : rec;
    act = a;
    ws.forEach((w, k) => {
      const near = a >= 0 ? LIFT * (FALL[Math.abs(k - a)] || 0) : 0;
      tset(w.z, Math.max(k === rec ? LIFT : 0, near), now, Math.abs(k - from) * STAG);
      // Яркий край один: у гири под указателем, а в покое — у рекомендованной
      const lit = k === (a < 0 ? rec : a);
      w.parts.forEach((p) => p.sil.classList.toggle('hi', lit));
    });
    read.textContent = a < 0 ? L.rest : L.cost(NAMES[a], COST[a]);
    B.wake();
  }
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      const k = clamp(Math.round(v), 0, N - 1);
      if (k === rec) return;
      rec = k;
      setActive(act, true);
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'weights',
  means: 'Each model is a calibration weight sized by its price; the one recommended for the task is lifted out of its socket.',
  rules: [1, 2, 4, 5, 9],
  range: [0, 1, 3],
  tour: [[124, 103], [205, 129], [260, 118], null],
  mount,
};
