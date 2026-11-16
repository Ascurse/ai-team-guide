// Кольцевой трек со станциями этапов и шаром на текущем; возврат после «нет» — внутренняя дуга через отладку
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fit, hull, mk, open, pointer, poly, prism, proj, put, register, ringAt, rrect, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой', names: ['Постановка', 'План', 'Исполнение', 'Проверка', 'Отладка', 'Ревью'] },
  en: { rest: 'rest', names: ['Task setup', 'Plan', 'Execution', 'Verification', 'Debugging', 'Review'] },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// Станции в порядке CYCLE_NODES из data/cycle.js
const IDS = ['goal', 'plan', 'build', 'check', 'debug', 'review'];
const INNER = 4, BUILD = 2, CHECK = 3;
// Углы станций на кольце; исполнение и проверка стоят сзади, чтобы дуга возврата не пряталась за ближними
const TURN = [0.25, 0.65, 1.05, 1.45, 0, 1.85].map((t) => t * Math.PI);
const R = 60, TW = 14, TH = 3, POST = 7, PH = 12, OUT = 17, DEBUG = 6, BALL = 4.5, RIB = 2.2, LIFT = 14, STAG = 50;
const FALL = [1, 0.3, 0.1];
const N = IDS.length;

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const onTrack = (a) => [R * Math.cos(a), R * Math.sin(a)];
const postAt = (k) => (k === INNER ? [DEBUG * Math.cos(1.25 * Math.PI), DEBUG * Math.sin(1.25 * Math.PI)] : [(R + OUT) * Math.cos(TURN[k]), (R + OUT) * Math.sin(TURN[k])]);
// Дуга возврата: от проверки через отладку к исполнению, кривая Безье через площадку отладки
const Q0 = onTrack(TURN[CHECK]), Q2 = onTrack(TURN[BUILD]), DP = postAt(INNER);
const CTRL = [2 * DP[0] - (Q0[0] + Q2[0]) / 2, 2 * DP[1] - (Q0[1] + Q2[1]) / 2];
const arc = (t) => [0, 1].map((i) => (1 - t) ** 2 * Q0[i] + 2 * (1 - t) * t * CTRL[i] + t * t * Q2[i]);
// Шар на станции: на треке напротив внешней станции или на площадке отладки
const seat = (k) => (k === INNER ? DP : onTrack(TURN[k]));

// Путь шара между станциями: по кругу, а всё, что касается отладки, — по дуге возврата
function route(a, b) {
  if (a === CHECK && b === INNER) return (u) => arc(u / 2);
  if (a === INNER && b === BUILD) return (u) => arc(0.5 + u / 2);
  if (a === INNER || b === INNER) return (u) => lerp(seat(a), seat(b), u);
  let d = TURN[b] - TURN[a];
  if (d < -Math.PI) d += 2 * Math.PI;
  return (u) => onTrack(TURN[a] + d * u);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  const E = R + OUT + POST + 2;
  fit(C, [[-E, -E, 0], [E, E, 0], [E, -E, 0], [-E, E, 0], [-E, -E, PH + LIFT], [E, E, PH + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const unit = Math.max(...[[1, 1], [1, -1]].map(([x, y]) => { const a = P(0, 0, 0), b = P(x / Math.SQRT2, y / Math.SQRT2, 0); return Math.hypot(b[0] - a[0], b[1] - a[1]); }));

  let cur = clamp(Math.round(value), 0, N - 1), act = -2;
  const g = mk('g', {}, svg);
  put(solid(g), prism(P, front, rrect(-R - TW / 2, -R - TW / 2, R + TW / 2, R + TW / 2, R + TW / 2, 24), rrect(TW / 2 - R, TW / 2 - R, R - TW / 2, R - TW / 2, R - TW / 2, 24), 0, TH));
  const steps = Array.from({ length: 25 }, (_, i) => arc(i / 24));
  const side = (s) => steps.map((p, i) => {
    const q = steps[Math.min(i + 1, 24)], o = steps[Math.max(i - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy);
    return [p[0] - (s * RIB * dy) / l, p[1] + (s * RIB * dx) / l];
  });
  const ribbon = side(1).concat(side(-1).reverse());

  const foot = (k) => { const [x, y] = postAt(k), r = k === INNER ? POST + 2 : POST; return rrect(x - r, y - r, x + r, y + r, r, 14); };
  const height = (k) => (k === INNER ? TH : PH);
  const posts = [];
  const order = IDS.map((_, k) => k).sort((a, b) => postAt(a)[0] + postAt(a)[1] - postAt(b)[0] - postAt(b)[1]);
  // Площадка отладки лежит под дугой, поэтому рисуется до неё
  const make = (k) => { const grp = mk('g', {}, g); posts[k] = { el: solid(grp), drop: mk('path', { class: 'dash lo' }, grp), z: tween(0), drawn: '' }; };
  make(INNER);
  mk('path', { class: 'sil', d: poly(ribbon.map(([x, y]) => P(x, y, TH + 0.6))) }, g);
  // Шар катится по треку внутри кольца станций: дальние станции рисуются до него, ближние после
  const depth = (k) => postAt(k)[0] + postAt(k)[1];
  order.filter((k) => k !== INNER && depth(k) < 0).forEach(make);
  const ball = mk('path', { class: 'sil' }, g);
  order.filter((k) => k !== INNER && depth(k) >= 0).forEach(make);
  let trip = { path: () => seat(cur), u: tween(1), drawn: '' };

  function drawPost(k, now) {
    const p = posts[k], z = tval(p.z, now);
    if (String(z) === p.drawn) return;
    p.drawn = String(z);
    put(p.el, prism(P, front, foot(k), null, z, z + height(k)));
    const [x, y] = postAt(k);
    p.drop.setAttribute('d', z < 1 ? '' : open([P(x, y, 0), P(x, y, z)]));
  }
  function drawBall(now) {
    const u = tval(trip.u, now), key = String(u);
    if (key === trip.drawn) return;
    trip.drawn = key;
    const [x, y] = trip.path(u), [cx, cy] = P(x, y, TH + BALL), r = BALL * unit;
    ball.setAttribute('d', `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`);
  }

  // Попадание по позе покоя; где оболочки перекрываются, побеждает ближняя к зрителю станция
  const hits = IDS.map((_, k) => hull(ringAt(P, foot(k), 0).concat(ringAt(P, foot(k), height(k)))));
  const inside = (pts, x, y) => {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (sg && c !== sg) return false; sg = c; }
    }
    return true;
  };
  const hit = ([x, y]) => order.slice().reverse().find((k) => inside(hits[k], x, y)) ?? -1;

  const B = register(stage, (_dt, now) => {
    posts.forEach((_, k) => drawPost(k, now));
    drawBall(now);
    return posts.some((p) => !tdone(p.z, now)) || !tdone(trip.u, now);
  });
  bag.add(B.unregister);

  // Соседи по ходу работы; отладка соседствует с проверкой и исполнением
  const gap = (i, j) => {
    if (i === j) return 0;
    if (i === INNER || j === INNER) return [i, j].some((k) => k === CHECK || k === BUILD) ? 1 : 2;
    const d = Math.abs(TURN[i] - TURN[j]) / (0.4 * Math.PI);
    return Math.round(Math.min(d, 5 - d));
  };
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : cur;
    act = a;
    posts.forEach((p, k) => {
      tset(p.z, a >= 0 ? LIFT * (FALL[gap(k, a)] || 0) : 0, now, gap(k, from) * STAG);
      // Яркая одна станция: под указателем, а в покое та, где стоит шар
      p.el.sil.classList.toggle('hi', k === (a < 0 ? cur : a));
    });
    read.textContent = a < 0 ? L.rest : L.names[a];
    B.wake();
  }
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      const k = clamp(Math.round(v), 0, N - 1);
      if (k === cur) return;
      trip = { path: route(cur, k), u: tween(0), drawn: '' };
      tset(trip.u, 1, performance.now(), 0);
      cur = k;
      setActive(act, true);
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'ring',
  means: 'A ring track with a station per stage and a ball on the current one; after a no it returns by the inner arc through debugging.',
  rules: [1, 2, 4, 5, 9],
  range: [0, 3, 5],
  tour: [[200, 230], [110, 150], [200, 70], [290, 150], null],
  mount,
};
