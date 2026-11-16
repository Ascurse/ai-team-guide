// Стойка инструментов: по выдвижной полке на раздел каталога, на полке по блоку на инструмент
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fit, hull, mk, pointer, prism, proj, put, register, rings, solid, tdone, tset, tval, tween } = HL;

// Полки — разделы каталога снизу вверх (TOOL_CATEGORIES), COUNTS — сколько в них инструментов; сверяет тест
const SHELVES = { ru: ['Кодирующие агенты', 'Оркестрация и фон', 'Редакторы и терминалы', 'Дизайн, проверки, память и голос'], en: ['Coding agents', 'Orchestration and background work', 'Editors and terminals', 'Design, checks, memory, and voice'] };
const COUNTS = [11, 4, 2, 4];
const LANG = document.documentElement.lang === 'en' ? 'en' : 'ru';
const TEXT = { ru: { rest: 'покой' }, en: { rest: 'rest' } }[LANG];

const W = 62, D = 26, POST = 3, STEP = 22, PLATE = 1.5, LIP = 3.5, MW = 7.5, MD = 9, MH = 5.5, COLS = 6;
const N = COUNTS.length, TOP = N * STEP + 2, OUT = 8, PULL = 22, STAG = 50;
const FALL = [1, 0.25, 0.08];

// Места блоков на полке: ряды по шесть, от задней стенки к передней
const slots = (n) => Array.from({ length: n }, (_, i) => {
  const row = Math.floor(i / COLS), inRow = Math.min(COLS, n - row * COLS), col = i % COLS;
  const pitch = (W - 8) / COLS, x0 = 4 + (W - 8 - inRow * pitch) / 2;
  return [x0 + col * pitch + (pitch - MW) / 2, 4 + row * (MD + 3)];
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-POST, -POST, -3], [W + POST, -POST, -3], [-POST, D + PULL + POST, 0], [W + POST, D + PULL + POST, 0], [-POST, -POST, TOP + 2], [W + POST, D + POST, TOP + 2]], 200, 166);
  const P = proj(C), front = facing(C);

  let shelf = clamp(Math.round(value), 0, N), act = -2, shown = COUNTS.slice();
  const g = mk('g', {}, svg);
  const box = (parent, Q, x0, y0, x1, y1, z0, z1, r, s = solid(parent)) => { const [ring, inner] = rings(x0, y0, x1, y1, r, 0.6); put(s, prism(Q, front, ring, inner, z0, z1)); return s; };

  // Цоколь и левые стойки позади полок
  box(g, P, -POST, -POST, W + POST, D + POST, -3, 0, 2);
  box(g, P, -POST, -POST, 0, 0, 0, TOP, 0.8);
  box(g, P, -POST, D, 0, D + POST, 0, TOP, 0.8);

  // Полки снизу вверх: верхняя ближе к глазу и рисуется позже
  const trays = COUNTS.map((n, k) => {
    const grp = mk('g', {}, g), z = 2 + k * STEP;
    return { z, grp, plate: solid(grp), mods: slots(n).map(() => solid(grp)), lip: solid(grp), y: tween(0), drawn: '' };
  });

  box(g, P, W, -POST, W + POST, 0, 0, TOP, 0.8);
  box(g, P, W, D, W + POST, D + POST, 0, TOP, 0.8);
  const crown = box(g, P, -POST, -POST, W + POST, D + POST, TOP, TOP + 2.5, 2);

  function draw(k, now) {
    const t = trays[k], y = tval(t.y, now), key = `${y}:${shown[k]}`;
    if (key === t.drawn) return;
    t.drawn = key;
    const Q = (u, v, w) => P(u, v + y, w);
    box(null, Q, 1, 0, W - 1, D, t.z, t.z + PLATE, 1.5, t.plate);
    // Инструменты, отсеянные фильтром формата, остаются пунктирными местами
    slots(COUNTS[k]).forEach(([u, v], i) => {
      box(null, Q, u, v, u + MW, v + MD, t.z + PLATE, t.z + PLATE + MH, 1.2, t.mods[i]);
      t.mods[i].sil.classList.toggle('dash', i >= shown[k]);
      t.mods[i].sil.classList.toggle('lo', i >= shown[k]);
    });
    box(null, Q, 1, D - 1.2, W - 1, D + 0.6, t.z, t.z + PLATE + LIP, 0.6, t.lip);
  }

  const restY = (k) => (k + 1 === shelf ? OUT : 0);
  let hits = [];
  const inside = (pts, x, yy) => {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (yy - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (sg && c !== sg) return false; sg = c; }
    }
    return true;
  };
  // Попадание по позе покоя: полка со своими блоками, верхние проверяются первыми
  function rehit() {
    hits = trays.map((t, k) => {
      const y = restY(k), pts = [];
      for (const [u, v] of [[1, y], [W - 1, y], [1, y + D + 0.6], [W - 1, y + D + 0.6]]) pts.push(P(u, v, t.z), P(u, v, t.z + PLATE + MH));
      return hull(pts);
    });
  }
  const hit = ([x, y]) => { for (let k = N - 1; k >= 0; k--) if (inside(hits[k], x, y)) return k; return -1; };

  const B = register(stage, (_dt, now) => {
    let moving = false;
    trays.forEach((t, k) => { draw(k, now); if (!tdone(t.y, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : 0;
    act = a;
    trays.forEach((t, k) => {
      const f = a >= 0 ? FALL[Math.abs(k - a)] || 0 : 0;
      tset(t.y, clamp(restY(k) + PULL * f, 0, PULL), now, Math.abs(k - from) * STAG);
      // Ярок край выбранной полки; при всех разделах — крышка стойки
      t.lip.sil.classList.toggle('hi', k === (a >= 0 ? a : shelf - 1));
    });
    crown.sil.classList.toggle('hi', a < 0 && shelf === 0);
    read.textContent = a < 0 ? TEXT.rest : `${SHELVES[LANG][a]} · ${shown[a]}`;
    B.wake();
  }

  // Номер полки (0 — все разделы) и сколько инструментов каждой полки видно после фильтров
  function choose(v, counts) {
    const next = clamp(Math.round(v), 0, N), seen = counts || COUNTS.map((n, k) => (next === 0 || next === k + 1 ? n : 0));
    if (next === shelf && seen.every((n, k) => n === shown[k])) return;
    shelf = next;
    shown = seen.map((n, k) => clamp(n, 0, COUNTS[k]));
    rehit();
    setActive(act, true);
  }
  rehit();
  choose(value);
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return { set: choose, destroy: bag.dispose };
}

export default {
  name: 'rack',
  means: 'The catalog is a rack with one pull-out shelf per section and a block per tool; the section you pick stands out and lit.',
  rules: [1, 2, 3, 4, 5, 6],
  range: [0, 2, 4],
  tour: [[213, 258], [205, 194], [218, 143], [218, 98], null],
  mount,
};
