// Раскрытая папка скилла: по вкладышу с язычком на каждую часть SKILL.md, язычок самой папки отмечает рутину
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, fillet, fit, hull, mk, pointer, poly, proj, rad, register, seg, tdone, tset, tval, tween } = HL;

// Подписи — как в виджете (SKILL_PARTS, SKILL_ROUTINES); строки вкладышей — skillLines; всё сверяет тест
const PARTS = { ru: ['Имя', 'Описание', 'Шаги', 'Границы'], en: ['Name', 'Description', 'Steps', 'Limits'] };
const ROUTINES = { ru: ['Отчёт', 'Отзывы', 'Ответ', 'Сверка'], en: ['Report', 'Reviews', 'Reply', 'Reconciliation'] };
const LINES = [[1, 2, 3, 2], [1, 2, 3, 1], [1, 2, 3, 2], [1, 2, 3, 1]];
const LANG = document.documentElement.lang === 'en' ? 'en' : 'ru';
const TEXT = { ru: { rest: 'покой' }, en: { rest: 'rest' } }[LANG];

const W = 80, H = 56, TW = 17, TH = 7, TK = 1.2, FW = 92, FH = 62, FT = 26, FTH = 8;
const N = 4, LIFT = 18, STAG = 45, FALL = [1, 0.22, 0.06];
const ANG = [-17, -9, -1, 7], BACK = -25, FRONT = 30, FRONT_H = 34, X0 = (FW - W) / 2;
const TABS = [3, 22, 41, 60];
const tabAt = (r) => 3 + (r * (FW - FT - 6)) / 3;

// Плоский лист под наклоном th вокруг корешка (ось x на земле), поднятый на lift
const plane = (P, th, lift) => {
  const s = Math.sin(rad(th)), c = Math.cos(rad(th));
  return (u, v, d = 0) => P(u, v * s - d * c, v * c + d * s + lift);
};
const tabbed = (w, h, t0, tw, th) => fillet(
  [[0, 0], [w, 0], [w, h], [t0 + tw, h], [t0 + tw, h + th], [t0, h + th], [t0, h], [0, h]],
  [1, 1, 2.4, 1.6, 2.2, 2.2, 1.6, 2.4],
);

// Что написано на вкладыше: заголовок и строки, у шагов — короткие отметки номеров
function marks(k, n, w) {
  const line = (a, b, v) => seg(w(X0 + a, v), w(X0 + b, v));
  let d = line(6, k ? 30 : 40, H - 9);
  for (let j = 0; j < (k ? n : 0); j++) {
    const v = H - 18 - j * 7;
    d += k === 2 ? line(6, 8, v) + line(11, W - 8 - (j % 2) * 14, v) : line(6, W - 6 - (j === n - 1) * 22, v);
  }
  return d;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const sB = Math.sin(rad(BACK)), cB = Math.cos(rad(BACK)), sF = Math.sin(rad(FRONT));
  fit(C, [[0, 0, 0], [FW, 0, 0], [0, (FH + FTH) * sB, (FH + FTH) * cB], [FW, FH * sB, FH * cB], [0, FRONT_H * sF, 0], [FW, FRONT_H * sF, 0], [X0, (H + TH) * Math.sin(rad(ANG[0])), H + TH + LIFT]], 200, 166);
  const P = proj(C);

  let r = clamp(Math.round(value), 0, N - 1), act = -2;
  const g = mk('g', {}, svg);

  // Задняя обложка с язычком папки: он и отмечает выбранную рутину
  const back = plane(P, BACK, 0);
  const coverIn = mk('path', { class: 'lo' }, g), cover = mk('path', { class: 'sil' }, g);
  mk('path', { d: seg(back(4, 3), back(FW - 4, 3)), class: 'nf lo' }, g);
  const ft = tween(tabAt(r));

  const ins = TABS.map((t0, k) => {
    const grp = mk('g', {}, g);
    return { shape: tabbed(W, H, t0, TW, TH), back: mk('path', { class: 'lo' }, grp), face: mk('path', { class: 'sil' }, grp), lines: mk('path', { class: 'nf lo' }, grp), z: tween(0), drawn: '' };
  });

  // Передняя обложка ниже вкладышей, поэтому их верх и язычки видны
  const fr = plane(P, FRONT, 0), fshape = fillet([[0, 0], [FW, 0], [FW, FRONT_H], [0, FRONT_H]], [1, 1, 3, 3]);
  mk('path', { d: poly(fshape.map((p) => fr(p[0], p[1], -TK))), class: 'lo' }, g);
  const frontFace = fshape.map((p) => fr(p[0], p[1]));
  mk('path', { d: poly(frontFace), class: 'sil' }, g);
  mk('path', { d: seg(fr(4, 3), fr(FW - 4, 3)), class: 'nf lo' }, g);

  let coverDrawn = '';
  function drawCover(now) {
    const t0 = tval(ft, now);
    if (String(t0) === coverDrawn) return;
    coverDrawn = String(t0);
    const shape = tabbed(FW, FH, t0, FT, FTH);
    coverIn.setAttribute('d', poly(shape.map((p) => back(p[0], p[1], TK))));
    cover.setAttribute('d', poly(shape.map((p) => back(p[0], p[1]))));
  }

  function draw(k, now) {
    const it = ins[k], z = tval(it.z, now), key = `${z}:${r}`;
    if (key === it.drawn) return;
    it.drawn = key;
    const w = plane(P, ANG[k], z);
    it.back.setAttribute('d', poly(it.shape.map((p) => w(X0 + p[0], p[1], -TK))));
    it.face.setAttribute('d', poly(it.shape.map((p) => w(X0 + p[0], p[1]))));
    it.lines.setAttribute('d', marks(k, LINES[r][k], w));
  }

  // Попадание по позе покоя: спереди назад, первый вкладыш, чей лист накрывает указатель; передняя обложка не вкладыш
  const rest = ins.map((it, k) => { const w = plane(P, ANG[k], 0); return it.shape.map((p) => w(X0 + p[0], p[1])); });
  const inside = (pts, x, y) => {
    let n = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) n = !n;
    }
    return n;
  };
  const frontHull = hull(frontFace);
  function hit([x, y]) {
    if (inside(frontHull, x, y)) return -1;
    for (let k = N - 1; k >= 0; k--) if (inside(rest[k], x, y)) return k;
    return -1;
  }

  const B = register(stage, (_dt, now) => {
    drawCover(now);
    let moving = !tdone(ft, now);
    ins.forEach((it, k) => { draw(k, now); if (!tdone(it.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : 0;
    act = a;
    ins.forEach((it, k) => {
      tset(it.z, a >= 0 ? LIFT * (FALL[Math.abs(k - a)] || 0) : 0, now, Math.abs(k - from) * STAG);
      it.face.classList.toggle('hi', k === a);
    });
    // В покое ярок язычок папки: он говорит, какая рутина собрана
    cover.classList.toggle('hi', a < 0);
    read.textContent = a < 0 ? TEXT.rest : `${PARTS[LANG][a]} · ${ROUTINES[LANG][r]}`;
    B.wake();
  }
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      const k = clamp(Math.round(v), 0, N - 1);
      if (k === r) return;
      r = k;
      tset(ft, tabAt(r), performance.now(), 0);
      setActive(act, true);
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'folder',
  means: 'A skill is a folder of four tabbed inserts, one per part of SKILL.md; the folder’s own tab marks which routine it holds.',
  rules: [1, 2, 4, 5, 6],
  range: [0, 1, 3],
  tour: [[173, 95], [191, 113], [209, 134], [226, 157], null],
  mount,
};
