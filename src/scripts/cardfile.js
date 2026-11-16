// Картотека сжатия: двенадцать карточек-ходов в лотке, старые упакованы в один блок-сводку.
// Фигура в стиле Hairline; исходник для отдельной страницы лежит в hairline/cardfile.js
import HL from '../vendor/hairline-kernel.js';
import { PACKED_MAX, PACKED_MIN, TURNS, caption, clampPacked, picked, verbatim } from '../lib/cardfile.js';
import { T } from './lang.js';

const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, proj, rad, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, place, pointer, reflect, register,
} = HL;

const N = TURNS, W = 84, H = 54, G = 8, PK = 2, GAP = 16, TW = 22, TH = 7, TABS = [6, 31, 56], TK = 1.4;
const REST = -12, OPEN = 8, BACK = -24, FWD = 20, LIFT = 16, STAG = 40;
const X0 = -5, X1 = W + 5, Y0 = -9, Y1 = PACKED_MIN * PK + GAP + (N - 1 - PACKED_MIN) * G + 9, WH = 20, WR = 6, WT = 2.4;
const START = 6;
const TOUR = [[176, 141], [212, 123], [250, 108], null];

const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

// Лоток неподвижен: far рисуется до карточек, near после них
function tray(P, front, outer, inner) {
  const far = [
    [poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), 'sil'],
    [poly(ringAt(P, inner, WH)), 'nf'],
    [open(ringAt(P, run(inner, (q) => !front(q)), 2.5)), 'nf lo'],
  ];
  const iF = LR(ringAt(P, run(inner, front), WH)), oT = LR(ringAt(P, run(outer, front), WH)), oB = LR(ringAt(P, run(outer, front), 0));
  const hx = (X0 + X1) / 2, onFront = (ring) => ring.map((q) => P(q.u, Y1, q.v));
  const near = [
    [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), 'fo'],
    [open(oT), 'nf lo'],
    [open(iF), 'nf'],
    [open([oT[0], ...oB, oT[oT.length - 1]]), 'nf sil'],
    [poly(onFront(rrect(hx - 11, 6.5, hx + 11, 12.5, 3, 5))), 'nf'],
    [poly(onFront(rrect(hx - 9.4, 8, hx + 9.4, 11, 1.5, 5))), 'nf lo'],
  ];
  return { far, near };
}

function card(i) {
  const t0 = TABS[i % 3];
  const shape = fillet(
    [[0, 0], [W, 0], [W, H], [t0 + TW, H], [t0 + TW, H + TH], [t0, H + TH], [t0, H], [0, H]],
    [1, 1, 3.2, 1.8, 2.4, 2.4, 1.8, 3.2],
  );
  return { t0, shape };
}

// У сжатой карточки остаётся одна строка из четырёх
function pose(P, yb, t0, shape, th, lift, packed) {
  const s = Math.sin(rad(th)), c = Math.cos(rad(th));
  const w = (u, v) => P(u, yb + v * s, v * c + lift);
  const wb = (u, v) => P(u, yb + v * s - TK * c, v * c + TK * s + lift);
  const punch = [];
  for (let k = 0; k < N; k++) punch.push(w(t0 + TW / 2 + ((k % 6) - 2.5) * 3, H + TH / 2 + (0.5 - Math.floor(k / 6)) * 2.8));
  return {
    back: poly(shape.map((p) => wb(p[0], p[1]))),
    face: poly(shape.map((p) => w(p[0], p[1]))),
    head: seg(w(6, H - 11), w(W - 6, H - 11)),
    rules: (packed ? [H - 18] : [H - 18, H - 25, H - 32, H - 39]).map((v) => seg(w(6, v), w(W - 6, v))).join(''),
    punch,
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let K = clampPacked(value);
  const slot = (i) => (i < K ? i * PK : K * PK + GAP + (i - K) * G);

  const C = Cam(45, 0.5, 1.6);
  fit(C, [[X0, Y0, 0], [X1, Y1, -8], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, H + TH], [X1, Y0, H + TH + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = rrect(X0, Y0, X1, Y1, WR, 6), inner = rrect(X0 + WT, Y0 + WT, X1 - WT, Y1 - WT, WR - WT, 6);
  const paths = tray(P, front, outer, inner);

  const g = mk('g', {}, svg);
  reflect(svg, g, P, front, outer, 0, 14);
  for (const [d, cls] of paths.far) mk('path', { d, class: cls }, g);

  const cards = [];
  for (let i = 0; i < N; i++) {
    const { t0, shape } = card(i);
    const grp = mk('g', {}, g);
    const back = mk('path', { class: 'lo' }, grp), face = mk('path', { class: 'sil' }, grp);
    const head = mk('path', { class: 'nf' }, grp), rules = mk('path', { class: 'nf lo' }, grp);
    const punch = [];
    for (let k = 0; k < N; k++) punch.push(mk('circle', { r: 1.05, class: 'dot ' + (k === i ? 'm' : 'off') }, grp));
    cards.push({ t0, shape, back, face, head, rules, punch, a: tween(i < K ? REST : OPEN), z: tween(0), y: tween(slot(i)) });
  }

  for (const [d, cls] of paths.near) mk('path', { d, class: cls }, g);

  // Полосы попадания идут по верхним кромкам позы покоя и не двигаются вместе с карточками
  const top = (th) => P(W / 2, H * Math.sin(rad(th)), H * Math.cos(rad(th)));
  const cB = top(REST), cL = top(OPEN);
  const o = P(0, 0, 0), py = P(0, 1, 0), px = P(1, 0, 0);
  const d = [py[0] - o[0], py[1] - o[1]], ex = [px[0] - o[0], px[1] - o[1]];
  const HALF = W / 2 + 6, det = d[0] * ex[1] - d[1] * ex[0];

  function hit([x, y]) {
    const along = (c) => ((x - c[0]) * ex[1] - (y - c[1]) * ex[0]) / det;
    const sB = along(cB), sL = along(cL), r = (d[0] * (y - cL[1]) - d[1] * (x - cL[0])) / det;
    if (Math.abs(r) > HALF || sB < -5 || sL > slot(N - 1) + G * 1.5) return -1;
    // Между блоком и первой свежей карточкой видна лицевая сторона блока
    if (sL < slot(K) - G / 2) return K - 1;
    return clamp(K + Math.round((sL - slot(K)) / G), K, N - 1);
  }

  function draw(i, now) {
    const cd = cards[i], q = pose(P, tval(cd.y, now), cd.t0, cd.shape, tval(cd.a, now), tval(cd.z, now), i < K);
    cd.back.setAttribute('d', q.back);
    cd.face.setAttribute('d', q.face);
    cd.head.setAttribute('d', q.head);
    cd.rules.setAttribute('d', q.rules);
    cd.punch.forEach((el, k) => place(el, q.punch[k]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cards.forEach((cd, i) => { draw(i, now); if (!tdone(cd.a, now) || !tdone(cd.z, now) || !tdone(cd.y, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(next, force) {
    const a = picked(next, K);
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : K - 1;
    act = a;
    cards.forEach((cd, i) => {
      const j = Math.max(i, K - 1), delay = Math.abs(j - from) * STAG;
      const th = a < 0 ? (i < K ? REST : OPEN) : j < a ? BACK : j > a ? FWD : 0;
      tset(cd.a, th, now, delay); tset(cd.z, j === a ? LIFT : 0, now, delay); tset(cd.y, slot(i), now, delay);
      // В покое яркая кромка стоит на лицевой карточке блока: там лежит сводка
      const lit = i === (a < 0 ? K - 1 : a);
      cd.face.classList.toggle('hi', lit); cd.head.classList.toggle('hi', lit); cd.punch[i].classList.toggle('m', !lit);
    });
    read.textContent = caption(a, K, T.cardfile);
    B.wake();
  }
  setActive(-1);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { const k = clampPacked(v); if (k !== K) { K = k; setActive(act, true); } },
    destroy: bag.dispose,
  };
}

export function initCardfile() {
  const $ = (id) => document.getElementById(id);
  const stage = $('cf-stage'), slider = $('cf-packed'), play = $('cf-play');
  HL.inject(document);
  const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
  slider.min = PACKED_MIN; slider.max = PACKED_MAX; slider.value = START;

  const show = () => {
    const k = clampPacked(+slider.value);
    $('cf-packed-n').textContent = k;
    $('cf-window').textContent = T.cardfile.inWindow(verbatim(k));
  };
  const figure = mount({ stage, svg, read: $('cf-read') }, START);
  show();
  slider.oninput = () => { show(); figure.set(+slider.value); };

  // Обход: невидимый указатель проходит сводку и два свежих хода, пока не придёт настоящий
  let tour = null;
  play.onclick = () => {
    if (tour) { tour.stop(); tour = null; } else tour = HL.tour(stage, TOUR);
    play.setAttribute('aria-pressed', String(!!tour));
  };
}
