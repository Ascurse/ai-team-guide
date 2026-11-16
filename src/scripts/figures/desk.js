// Стол и лотки: двадцать листов-чтений лежат на столе главной сессии или расходятся по лоткам субагентов
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, disposer, mk, pointer, put, register, solid, tdone, tset, tval, tween } = HL;

const plural = (n, forms) => forms[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2];
const READS_RU = ['чтение', 'чтения', 'чтений'];
const TEXT = {
  ru: {
    rest: 'покой',
    desk: (n, k) => (k ? `стол · ${k} ${plural(k, ['вывод', 'вывода', 'выводов'])}` : `стол · ${n} ${plural(n, READS_RU)}`),
    tray: (j, n) => `лоток ${j} · ${n} ${plural(n, READS_RU)}`,
  },
  en: {
    rest: 'rest',
    desk: (n, k) => (k ? `desk · ${k} output${k === 1 ? '' : 's'}` : `desk · ${n} reads`),
    tray: (j, n) => `tray ${j} · ${n} read${n === 1 ? '' : 's'}`,
  },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// Чтения делятся поровну, остаток первым лоткам, как splitReads в src/data/delegation.js
const READS = 20, MAX = 6, share = (j, k) => Math.floor(READS / k) + (j < READS % k ? 1 : 0);
const DX = 38, DZ = 12, TOP = 16, INSET = 7;
const SW = 24, SD = 18, ST = 0.7, SP = 1.25, FAN = 26, FANMAX = 5, CW = 15, CD = 10;
// Под указателем стопка раскрывается веером: прибавка на лист ограничена, вся стопка вырастает не больше FAN
const fanStep = (n) => Math.min(FANMAX, FAN / Math.max(n, 1));
const TS = 15, WH = 3.5, WT = 2, FLOOR = 1.2, ARC = 28, STAG = 30;
// Лотки встают по очереди справа и слева от стола
const SLOTS = [[63, 0], [0, 63], [63, -33], [-33, 63], [63, 33], [33, 63]];
const jit = (i, a) => (((i * 7) % 5) - 2) * a;
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

// Лоток как в картотеке: первые три линии рисуются до листов, остальные после
function trayPaths(P, front, outer, inner, h) {
  const iF = LR(ringAt(P, run(inner, front), h)), oT = LR(ringAt(P, run(outer, front), h)), oB = LR(ringAt(P, run(outer, front), 0));
  return [
    poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, h)))), poly(ringAt(P, inner, h)),
    open(ringAt(P, run(inner, (q) => !front(q)), Math.min(FLOOR, h))),
    poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), open(oT), open(iF), open([oT[0], ...oB, oT[oT.length - 1]]),
  ];
}
const TRAY_CLS = ['sil', 'nf', 'nf lo', 'fo', 'nf lo', 'nf', 'nf sil'];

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
  const C = Cam(45, 0.5, 2), lift = READS * SP + FAN;
  fit(C, [[-DX, -DX, 0], [78, -48, 0], [-48, 78, 0], [78, 48, 0], [48, 78, 0], [0, 0, TOP + lift], [63, 0, FLOOR + lift], [-DX, -DX, TOP]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk('g', {}, svg);

  const deskG = mk('g', {}, g), base = solid(deskG), plate = solid(deskG), deskItems = mk('g', {}, deskG);
  const [bR, bI] = rings(-DX + INSET, -DX + INSET, DX - INSET, DX - INSET, 5, 1.4), [pR, pI] = rings(-DX, -DX, DX, DX, 6, 1.8);
  put(base, prism(P, front, bR, bI, 0, DZ - 0.2));
  put(plate, prism(P, front, pR, pI, DZ, TOP));

  const trays = SLOTS.map(([cx, cy]) => {
    const grp = mk('g', {}, g), far = mk('g', {}, grp), items = mk('g', {}, grp), near = mk('g', {}, grp);
    const paths = TRAY_CLS.map((cls, i) => mk('path', { class: cls }, i < 3 ? far : near));
    return { cx, cy, items, paths, h: tween(0), drawn: -1, outer: rrect(cx - TS, cy - TS, cx + TS, cy + TS, 4, 6), inner: rrect(cx - TS + WT, cy - TS + WT, cx + TS - WT, cy + TS - WT, 2, 6) };
  });
  const layers = [deskItems, ...trays.map((t) => t.items)];

  // Листы-чтения и карточки-выводы: у каждого свой путь из прежней позы в новую
  const items = [];
  for (let i = 0; i < READS + MAX; i++) {
    const card = i >= READS, grp = mk('g', {}, deskItems), el = solid(grp);
    grp.dataset.l = i;
    const at = { x: 0, y: 0, z: -1 };
    items.push({ i, card, grp, el, w: card ? CW : SW, d: card ? CD : SD, from: at, to: at, arc: 0, tw: tween(1), c: 0, l: 0, start: 0, home: deskItems, drawn: '' });
  }

  let K = clamp(Math.round(value), 0, MAX), over = -1, first = true;
  function rehome(it) {
    if (it.grp.parentNode === it.home) return;
    it.home.append(it.grp);
    [...it.home.children].sort((a, b) => a.dataset.l - b.dataset.l).forEach((n) => it.home.append(n));
  }
  const pose = (it, now) => {
    const p = tval(it.tw, now), f = it.from, t = it.to;
    return { x: lerp(f.x, t.x, p), y: lerp(f.y, t.y, p), z: lerp(f.z, t.z, p) + it.arc * Math.sin(Math.PI * p) };
  };
  const count = (c) => (c === 0 ? (K ? K : READS) : share(c - 1, K));

  function place(now) {
    let start = READS;
    items.forEach((it) => {
      let c = 0, l = it.i, shown = true;
      if (it.card) { l = it.i - READS; shown = l < K; } else if (K) {
        // Верхние листы стопки уходят первыми, в первый лоток
        const top = READS - 1 - it.i;
        let j = 0, acc = share(0, K);
        while (top >= acc) acc += share(++j, K);
        c = j + 1; l = acc - 1 - top; start = Math.min(start, 0);
      } else shown = !it.card;
      const sp = SP + (over === c ? fanStep(count(c)) : 0);
      const [bx, by, bz] = c ? [SLOTS[c - 1][0] + jit(it.i, 0.4), SLOTS[c - 1][1] + jit(it.i + 2, 0.4), FLOOR] : [jit(it.i, 1.2), jit(it.i + 2, 1.1), TOP];
      const to = shown ? { x: bx, y: by, z: bz + l * sp } : { x: bx, y: by, z: -1 };
      const moved = c !== it.c, delay = first ? 0 : moved ? (READS - 1 - it.i) * STAG : Math.abs(count(c) - 1 - l) * STAG;
      it.shown = shown;
      if (to.x === it.to.x && to.y === it.to.y && to.z === it.to.z) return;
      const was = it.to.z < 0 ? { ...to, z: to.z + ARC } : pose(it, now);
      it.from = first ? to : was; it.to = to; it.arc = moved && !first ? ARC : 0;
      it.c = c; it.l = l; it.start = now + delay; it.home = layers[c];
      it.grp.dataset.l = l + (it.card ? 0.5 : 0);
      // Без задержки лист сразу переходит в свой слой: кадр часов может отставать от performance.now()
      if (delay === 0) rehome(it);
      it.tw = tween(0); tset(it.tw, 1, now, delay);
    });
    trays.forEach((t, j) => tset(t.h, j < K ? WH : 0, now, j < K || first ? 0 : READS * STAG));
    first = false;
  }

  // Попадание по позе покоя: корпус стола или лотка вместе с его стопкой
  let hulls = [];
  function layout() {
    const stack = (n) => n * SP;
    hulls = [hull(ringAt(P, pR, 0).concat(ringAt(P, pR, TOP + stack(count(0)))))];
    trays.forEach((t, j) => { hulls.push(j < K ? hull(ringAt(P, t.outer, 0).concat(ringAt(P, t.outer, Math.max(WH, FLOOR + stack(count(j + 1)))))) : null); });
  }
  function hit(p) {
    for (let j = MAX; j >= 1; j--) if (hulls[j] && inside(p, hulls[j])) return j;
    return inside(p, hulls[0]) ? 0 : -1;
  }

  function drawItem(it, now) {
    if (now >= it.start) rehome(it);
    const q = pose(it, now), key = it.to.z < 0 && tval(it.tw, now) === 1 ? 'off' : `${q.x},${q.y},${q.z}`;
    if (key === it.drawn) return;
    it.drawn = key;
    if (key === 'off') { it.el.sil.setAttribute('d', ''); it.el.cr.setAttribute('d', ''); return; }
    const [ring, inner] = rings(q.x - it.w / 2, q.y - it.d / 2, q.x + it.w / 2, q.y + it.d / 2, 1.6, 0.5);
    put(it.el, prism(P, front, ring, inner, q.z, q.z + ST));
  }

  function drawTray(t, now) {
    const h = tval(t.h, now);
    if (h === t.drawn) return;
    t.drawn = h;
    const ds = h < 0.3 ? null : trayPaths(P, front, t.outer, t.inner, h);
    t.paths.forEach((el, i) => el.setAttribute('d', ds ? ds[i] : ''));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    items.forEach((it) => { drawItem(it, now); if (!tdone(it.tw, now)) moving = true; });
    trays.forEach((t) => { drawTray(t, now); if (!tdone(t.h, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function show() {
    place(performance.now());
    layout();
    const lit = over < 0 ? 0 : over;
    plate.sil.classList.toggle('hi', lit === 0);
    trays.forEach((t, j) => { t.paths[0].classList.toggle('hi', lit === j + 1); t.paths[6].classList.toggle('hi', lit === j + 1); });
    read.textContent = over < 0 ? L.rest : over === 0 ? L.desk(READS, K) : L.tray(over, count(over));
    B.wake();
  }
  show();

  bag.add(pointer(stage, {
    move: (p) => { const c = hit(p); if (c !== over) { over = c; show(); } },
    leave: () => { if (over !== -1) { over = -1; show(); } },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { const k = clamp(Math.round(v), 0, MAX); if (k !== K) { K = k; over = -1; show(); } },
    destroy: bag.dispose,
  };
}

export default {
  name: 'desk',
  means: 'Twenty sheets of reads pile on the main desk, or move to the subagents’ trays and leave one card each on the desk.',
  rules: [1, 2, 4, 5, 6, 9],
  range: [0, 1, 6],
  tour: [[289, 173], [200, 140], [130, 150], null],
  mount,
};
