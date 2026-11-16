// Планшет с зажимом и листом постановки: по бумажной полоске на каждую часть, пустые части — пунктирные места
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fillet, fit, mk, open, pointer, poly, prism, proj, put, reflect, register, rings, rrect, seg, solid, tdone, tset, tval, tween, unproj } = HL;

// Подписи частей — как на кнопках виджета (BRIEF_PARTS), сверяет тест
const PARTS = { ru: ['Цель и зачем', 'Критерий «готово»', 'Пример вместо описания'], en: ['The goal and why', 'Done criterion', 'An example instead of a description'] };
const TEXT = {
  ru: { rest: 'покой', base: 'Запрос к модели', on: 'добавлено', off: 'не добавлено' },
  en: { rest: 'rest', base: 'Prompt to the model', on: 'added', off: 'not added' },
};
const LANG = document.documentElement.lang === 'en' ? 'en' : 'ru';
const L = TEXT[LANG];

const BW = 64, BD = 94, BT = 2, SZ = BT + 0.7, TK = 0.8, U0 = 11, U1 = 53, LIFT = 7, DROP = 14, STAG = 45;
const FALL = [1, 0.3, 0.1];
// Полоски по длине листа: сам запрос, потом три части постановки
const ROWS = [[19, 28], [32, 48], [52, 68], [72, 87]];
const JIT = [0, -1.4, 1.1, -0.6];
const N = ROWS.length;

// Что написано на полоске: строки, пункты списка или образец-картинка с подписью
function marks(k, w) {
  const [v0, v1] = ROWS[k], line = (a, b, v) => seg(w(a, v), w(b, v));
  if (k === 0) return line(U0 + 4, U0 + 26, (v0 + v1) / 2);
  if (k === 1) return [5, 9.5, 14].map((d, j) => line(U0 + 4, j === 2 ? U0 + 24 : U1 - 4, v0 + d)).join('');
  if (k === 2) return [5, 9.5, 14].map((d) => line(U0 + 4, U0 + 6, v0 + d) + line(U0 + 9, U1 - 9 - d, v0 + d)).join('');
  return poly(fillet([[U0 + 4, v0 + 3], [U0 + 15, v0 + 3], [U0 + 15, v1 - 3], [U0 + 4, v1 - 3]], [1, 1, 1, 1]).map((p) => w(p[0], p[1])))
    + line(U0 + 4, U0 + 15, v1 - 6.5) + line(U0 + 19, U1 - 4, v0 + 6) + line(U0 + 19, U1 - 12, v0 + 10.5);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [BW, BD, 0], [BW, 0, 0], [0, BD, 0], [U0, ROWS[0][0], SZ + DROP], [U1, ROWS[0][0], SZ + LIFT], [14, 0, BT + 7]], 200, 166);
  const P = proj(C), front = facing(C);

  let mask = 0, act = -2;
  const isOn = (k) => k === 0 || Boolean(mask & (1 << (k - 1)));

  const g = mk('g', {}, svg);
  const [br, bi] = rings(0, 0, BW, BD, 5, 1.6);
  reflect(svg, g, P, front, br, 0, 12);
  put(solid(g), prism(P, front, br, bi, 0, BT));
  const sheet = fillet([[5, 6], [BW - 5, 6], [BW - 5, BD - 5], [5, BD - 5]], [1, 1, 1.6, 1]);
  mk('path', { d: poly(sheet.map((p) => P(p[0], p[1], BT))), class: 'lo' }, g);
  mk('path', { d: poly(sheet.map((p) => P(p[0], p[1], BT + 0.4))), class: 'lo' }, g);
  // Зажим держит лист сверху: колодка и рычаг над ней
  const [cr, ci] = rings(14, 1, 50, 13, 3, 1.2);
  put(solid(g), prism(P, front, cr, ci, BT, BT + 3.5));
  const [lr, li] = rings(20, 3, 44, 11, 4, 1.2);
  put(solid(g), prism(P, front, lr, li, BT + 3.5, BT + 6));
  mk('path', { d: poly(rrect(28, 5.5, 36, 8.5, 1.5, 4).map((q) => P(q.u, q.v, BT + 6))), class: 'nf' }, g);

  const slips = ROWS.map(([v0, v1], k) => {
    const grp = mk('g', {}, g);
    const shape = fillet([[U0, v0], [U1, v0], [U1, v1], [U0, v1]], [1.2, 1.2, 1.2, 1.2]);
    return { shape, back: mk('path', {}, grp), face: mk('path', {}, grp), lines: mk('path', { class: 'nf lo' }, grp), z: tween(0), drawn: '' };
  });

  function draw(k, now) {
    const s = slips[k], z = tval(s.z, now), key = z + (isOn(k) ? 'on' : 'off');
    if (key === s.drawn) return;
    s.drawn = key;
    const at = (h) => (u, v) => P(u + JIT[k], v, SZ + z + h);
    const on = isOn(k), w = at(TK);
    s.back.setAttribute('d', on ? poly(s.shape.map((p) => at(0)(p[0], p[1]))) : '');
    s.back.setAttribute('class', 'lo');
    s.face.setAttribute('d', poly(s.shape.map((p) => (on ? w : at(0))(p[0], p[1]))));
    s.lines.setAttribute('d', on ? marks(k, w) : '');
  }

  // Попадание по плоскости листа в позе покоя: полоски лежат на одной высоте
  function hit([x, y]) {
    const [u, v] = unproj(C, x, y, SZ);
    if (u < U0 - 3 || u > U1 + 3) return -1;
    return ROWS.findIndex(([v0, v1]) => v >= v0 - 2 && v <= v1 + 2);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    slips.forEach((s, k) => { draw(k, now); if (!tdone(s.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : 0;
    act = a;
    slips.forEach((s, k) => {
      tset(s.z, a >= 0 ? LIFT * (FALL[Math.abs(k - a)] || 0) : 0, now, Math.abs(k - from) * STAG);
      // В покое яркая кромка у самого запроса: с него постановка начинается
      const lit = k === (a < 0 ? 0 : a);
      s.face.setAttribute('class', (isOn(k) ? 'sil' : 'nf dash lo') + (lit ? ' hi' : ''));
      s.drawn = '';
    });
    read.textContent = a < 0 ? L.rest : a === 0 ? L.base : `${PARTS[LANG][a - 1]} · ${isOn(a) ? L.on : L.off}`;
    B.wake();
  }

  // Без маски заполнены первые части по счёту: так фигура живёт и от одного числа
  function fill(count, m) {
    const n = clamp(Math.round(count), 0, N - 1), next = m === undefined ? (1 << n) - 1 : m;
    if (next === mask) return;
    const now = performance.now();
    slips.forEach((s, k) => { if (k && isOn(k) !== Boolean(next & (1 << (k - 1))) && next & (1 << (k - 1))) { s.z = tween(DROP); tset(s.z, 0, now, 0); } });
    mask = next;
    setActive(act, true);
  }
  fill(value);
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return { set: fill, destroy: bag.dispose };
}

export default {
  name: 'brief',
  means: 'A brief on a clipboard: each part you add is a slip of paper on the sheet, the parts still missing are dashed gaps.',
  rules: [1, 2, 4, 5, 6],
  range: [0, 1, 3],
  tour: [[241, 143], [212, 158], [177, 175], [143, 193], null],
  mount,
};
