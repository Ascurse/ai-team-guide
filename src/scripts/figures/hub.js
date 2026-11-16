// Ступица на круглой плите: главная сессия в середине, рельсы-спицы к остальным узлам дерева моделей
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fit, hull, mk, open, pointer, prism, proj, put, register, ringAt, rrect, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой', names: ['Вы', 'Развилки', 'Главная сессия', 'Советник', 'decider', 'search', 'grep', 'audit', 'Воркеры'] },
  en: { rest: 'rest', names: ['You', 'Forks', 'Main session', 'Advisor', 'decider', 'search', 'grep', 'audit', 'Workers'] },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// Узлы в порядке TREE_NODES из data/modeltree.js
const MODELS = ['', 'Jev', 'Sonnet 5.5', 'Opus 5.5', 'Fable 5.2', 'Haiku 5.5', 'Haiku 5.5', 'Haiku 5.5', 'Orca / Herdr'];
const MAIN = 2;
// Место на кольце: позади ступицы спицу не видно, там стоят узлы, которые шаги не подсвечивают
const SLOT = [0, 1, -1, 2, 6, 4, 7, 3, 5];
// Полуширина, полуглубина, высота; ступица низкая, чтобы спицы за ней были видны
const SIZE = [[8, 8, 11], [5.5, 5.5, 9], [16, 16, 12], [8, 8, 18], [7.5, 7.5, 15], [5, 5, 9], [5, 5, 9], [5, 5, 9], [10, 6, 7]];
const ROUND = 0;
const RING = 58, BASE = 74, PZ = 5, RAIL = 1.6, RH = 2.4, LIFT = 20, REST_LIFT = 6, STAG = 45, FALL = [1, 0.45, 0.2];
const N = SIZE.length;

// Сдвиг на полшага: ни одна спица не смотрит прямо на зрителя, иначе ближний блок её закрывает
const angle = (k) => Math.PI * (1.25 + (SLOT[k] + 0.5) / 4);
const center = (k) => (k === MAIN ? [0, 0] : [RING * Math.cos(angle(k)), RING * Math.sin(angle(k))]);
const foot = (k, inset = 0) => {
  const [cx, cy] = center(k), [w, d] = SIZE[k], r = k === ROUND ? w : 3;
  return rrect(cx - w + inset, cy - d + inset, cx + w - inset, cy + d - inset, r - inset, k === ROUND ? 14 : 4);
};
// Расстояние от центра блока до его края вдоль спицы
const reach = (k, a) => Math.min(SIZE[k][0] / Math.abs(Math.cos(a) || 1e-6), SIZE[k][1] / Math.abs(Math.sin(a) || 1e-6));

function rail(k) {
  const a = angle(k), c = Math.cos(a), s = Math.sin(a), s0 = reach(MAIN, a) - 1, s1 = RING - reach(k, a) + 1;
  const turn = (ring) => ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  return { ring: turn(rrect(s0, -RAIL, s1, RAIL, RAIL, 4)), mid: ((s0 + s1) / 2) * (c + s) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const top = SIZE[MAIN][2] + LIFT;
  fit(C, [[-BASE, -BASE, -PZ], [BASE, BASE, -PZ], [BASE, -BASE, -PZ], [-BASE, BASE, -PZ], [-16, -16, top], [16, 16, top]], 200, 166);
  const P = proj(C), front = facing(C);
  const ex = [Math.cos(C.az), -Math.sin(C.az)];

  let cur = clamp(Math.round(value), 0, N - 1), act = -2;
  const g = mk('g', {}, svg);
  put(solid(g), prism(P, front, rrect(-BASE, -BASE, BASE, BASE, BASE, 14), rrect(2 - BASE, 2 - BASE, BASE - 2, BASE - 2, BASE - 2, 14), -PZ, 0));

  // Рельсы и блоки рисуются от дальних к ближним; рельс к дальнему узлу ложится перед ним
  const arms = [], blocks = [];
  const order = [];
  for (let k = 0; k < N; k++) {
    const [cx, cy] = center(k);
    order.push({ key: cx + cy, make: () => { blocks[k] = block(k); } });
    if (k !== MAIN) { const r = rail(k); order.push({ key: r.mid - 0.01, make: () => { arms[k] = solid(g); put(arms[k], prism(P, front, r.ring, null, 0, RH)); } }); }
  }
  order.sort((a, b) => a.key - b.key).forEach((o) => o.make());

  function block(k) {
    const grp = mk('g', {}, g);
    return { guide: mk('path', { class: 'dash lo' }, grp), el: solid(grp), z: tween(0), drawn: '' };
  }

  function draw(k, now) {
    const b = blocks[k], z = tval(b.z, now);
    if (String(z) === b.drawn) return;
    b.drawn = String(z);
    const [cx, cy] = center(k), w = SIZE[k][0];
    put(b.el, prism(P, front, foot(k), foot(k, 1.2), z, z + SIZE[k][2]));
    b.guide.setAttribute('d', z < 1 ? '' : [1, -1].map((s) => open([P(cx + s * w * ex[0], cy + s * w * ex[1], 0), P(cx + s * w * ex[0], cy + s * w * ex[1], z)])).join(''));
  }

  // Попадание по позе покоя; где оболочки перекрываются, побеждает ближний к зрителю блок
  const hits = SIZE.map((sz, k) => hull(ringAt(P, foot(k), 0).concat(ringAt(P, foot(k), sz[2]))));
  const inside = (pts, x, y) => {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (sg && c !== sg) return false; sg = c; }
    }
    return true;
  };
  function hit([x, y]) {
    let best = -1, bk = -Infinity;
    hits.forEach((hp, k) => {
      const key = center(k)[0] + center(k)[1];
      if (inside(hp, x, y) && key > bk) { bk = key; best = k; }
    });
    return best;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    blocks.forEach((b, k) => { draw(k, now); if (!tdone(b.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // Ступица и кольцо не соседи: между ними нет ни подъёма, ни задержки
  const gap = (i, j) => (i === MAIN || j === MAIN ? (i === j ? 0 : -1) : Math.min(Math.abs(SLOT[i] - SLOT[j]), 8 - Math.abs(SLOT[i] - SLOT[j])));
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : cur;
    act = a;
    blocks.forEach((b, k) => {
      const near = a >= 0 ? LIFT * (FALL[gap(k, a)] || 0) : 0;
      tset(b.z, Math.max(a < 0 && k === cur ? REST_LIFT : 0, near), now, Math.max(0, gap(k, from)) * STAG);
      // Яркий один узел: под указателем, а в покое тот, о котором говорит шаг, вместе со своей спицей
      const lit = k === (a < 0 ? cur : a);
      b.el.sil.classList.toggle('hi', lit);
      if (arms[k]) arms[k].sil.classList.toggle('hi', lit);
    });
    read.textContent = a < 0 ? L.rest : [L.names[a], MODELS[a]].filter(Boolean).join(' · ');
    B.wake();
  }
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      const k = clamp(Math.round(v), 0, N - 1);
      if (k === cur) return;
      cur = k;
      setActive(act, true);
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'hub',
  means: 'The main session is a hub block with rails to every helper; the node the current step hands work to is lit with its rail.',
  rules: [1, 2, 4, 5, 9],
  range: [0, 3, 8],
  tour: [[200, 60], [300, 150], [200, 250], [100, 150], null],
  mount,
};
