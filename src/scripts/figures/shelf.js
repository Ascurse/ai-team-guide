// Полка кассет пака: по кассете на скилл, разделы стоят отсеками, выбранные кассеты выдвинуты вперёд
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fit, hull, mk, pointer, poly, prism, proj, put, register, rings, seg, solid, tdone, tset, tval, tween } = HL;

// Кассеты по разделам пака (PACK_CATEGORIES), имена — как на карточках; NOPICK без галочки; всё сверяет тест
const SHELVES = [['task-brief', 'fact-check'], ['plan-slices', 'grill-with-docs', 'spec-vs-implementation-gap-report', 'legacy-migration', 'dependency-major-upgrade', 'test-coverage-improver'], ['atomic-commit-split', 'ship', 'bd-branch-integration-merge', 'bd-priorities'], ['agents-md', 'doc-system', 'handoff', 'pack', 'research-synthesis'], ['context-budget-audit', 'config-gc', 'security-scan', 'skill-stocktake', 'rules-distill', 'workspace-surface-audit']];
const NOPICK = ['task-brief', 'fact-check'];
const TEXT = {
  ru: { rest: 'покой', on: 'выбран', off: 'не выбран', gpt: 'только для ChatGPT' },
  en: { rest: 'rest', on: 'chosen', off: 'not chosen', gpt: 'ChatGPT only' },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

const T = 3, GAP = 0.7, DIV = 1.2, SEP = 3, D = 24, WALL = 2, OUT = 12, HOV = 12, RISE = 13, RIM = 11, STAG = 35;
const FALL = [1, 0.45, 0.18];
const TALL = [25, 30, 27, 29, 31];

// Раскладка вдоль полки: кассеты и перегородки слева направо, в этом же порядке они рисуются
const ITEMS = [];
let cursor = 0;
SHELVES.forEach((ids, s) => {
  if (s) { ITEMS.push({ div: true, x: cursor + SEP - GAP }); cursor += 2 * SEP + DIV - GAP; }
  ids.forEach((id, j) => { ITEMS.push({ id, x: cursor, h: TALL[s] + Math.sin((s * 7 + j) * 2.3) * 1.2, gpt: NOPICK.includes(id) }); cursor += T + GAP; });
});
const XE = cursor - GAP;
const TAPES = ITEMS.filter((it) => !it.div);
const HMAX = Math.max(...TALL) + 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const far = D + OUT + HOV, top = HMAX + RISE;
  fit(C, [[-WALL, -WALL, -WALL], [XE + WALL, -WALL, -WALL], [-WALL, far, -WALL], [XE + WALL, far, -WALL], [-WALL, -WALL, top], [XE + WALL, D, HMAX], [0, far, top]], 200, 166);
  const P = proj(C), front = facing(C);

  let chosen = new Set(), act = -2;
  const g = mk('g', {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1) => { const [ring, inner] = rings(x0, y0, x1, y1, r, 0.6); const s = solid(g); put(s, prism(P, front, ring, inner, z0, z1)); return s; };

  // Короб — низкий лоток: дно, задняя стенка и левый бок за кассетами
  box(-WALL, -WALL, XE + WALL, D + 1, -WALL, 0, 2);
  box(-WALL, -WALL, XE + WALL, 0, 0, RIM);
  box(-WALL, 0, 0, D + 1, 0, RIM);

  const tapes = [];
  ITEMS.forEach((it) => {
    if (it.div) { box(it.x, 0, it.x + DIV, D, 0, 16, 0.5); return; }
    const s = solid(g);
    if (it.gpt) s.sil.classList.add('dash');
    tapes.push({ ...it, s, mark: mk('path', { class: 'nf lo' }, s.g), y: tween(0), z: tween(0), drawn: '' });
  });

  // Правый бок спереди: он закрывает торцы последнего отсека
  const right = box(XE, -WALL, XE + WALL, D + 1, 0, RIM);

  const restY = (k) => (chosen.has(tapes[k].id) ? OUT : 0);

  function draw(k, now) {
    const t = tapes[k], y = tval(t.y, now), z = tval(t.z, now);
    if (`${y}:${z}` === t.drawn) return;
    t.drawn = `${y}:${z}`;
    const [ring, inner] = rings(t.x, y, t.x + T, y + D, 0.8, 0.5);
    put(t.s, prism(P, front, ring, inner, z, z + t.h));
    // Наклейка на корешке: короткая черта под верхом
    t.mark.setAttribute('d', seg(P(t.x + T / 2, y + D, z + t.h - 4), P(t.x + T / 2, y + D, z + t.h - 13)));
  }

  // Попадание по позе покоя (выбранные уже выдвинуты): ближние к читателю кассеты проверяются первыми
  let hits = [];
  const inside = (pts, x, yy) => {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (yy - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (sg && c !== sg) return false; sg = c; }
    }
    return true;
  };
  function rehit() {
    hits = tapes.map((t, k) => {
      const y = restY(k), pts = [];
      for (const [u, v] of [[t.x, y], [t.x + T, y], [t.x, y + D], [t.x + T, y + D]]) pts.push(P(u, v, 0), P(u, v, t.h));
      return hull(pts);
    });
  }
  const hit = ([x, y]) => { for (let k = tapes.length - 1; k >= 0; k--) if (inside(hits[k], x, y)) return k; return -1; };

  const B = register(stage, (_dt, now) => {
    let moving = false;
    tapes.forEach((t, k) => { draw(k, now); if (!tdone(t.y, now) || !tdone(t.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : 0;
    act = a;
    tapes.forEach((t, k) => {
      // Кассету ChatGPT не выдвинуть: она не ставится в пак галочкой
      const f = a >= 0 && !t.gpt ? FALL[Math.abs(k - a)] || 0 : 0, delay = Math.abs(k - from) * STAG;
      // Кассету тянут вперёд и чуть вверх, из лотка
      tset(t.y, clamp(restY(k) + HOV * f, 0, OUT + HOV), now, delay);
      tset(t.z, RISE * f, now, delay);
      t.s.sil.classList.toggle('hi', k === a);
    });
    // В покое ярок бортик лотка: пак собран целиком
    right.sil.classList.toggle('hi', a < 0);
    const t = tapes[a];
    read.textContent = a < 0 ? L.rest : `${t.id} · ${t.gpt ? L.gpt : chosen.has(t.id) ? L.on : L.off}`;
    B.wake();
  }

  // Без списка выбраны первые кассеты по счёту: так фигура живёт и от одного числа
  function choose(count, ids) {
    const pickable = TAPES.filter((it) => !it.gpt).map((it) => it.id);
    const next = new Set(ids || pickable.slice(0, clamp(Math.round(count), 0, pickable.length)));
    if (next.size === chosen.size && [...next].every((id) => chosen.has(id))) return;
    chosen = next;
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
  name: 'shelf',
  means: 'The pack is a shelf of cassettes, one per skill, grouped by section; the skills you pick stand pulled out toward you.',
  rules: [1, 2, 3, 4, 5, 6],
  range: [0, 6, 21],
  tour: [[150, 118], [202, 151], [242, 166], [288, 185], null],
  mount,
};
