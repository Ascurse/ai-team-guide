// Столбики фишек на игровом поле: по столбику на слово-кандидата, высота — его вероятность
import HL from '../../vendor/hairline-kernel.js';

const { Cam, clamp, disposer, facing, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put, register, ringAt, rings, run, solid, tdone, tset, tval, tween } = HL;

const TEXT = {
  ru: { rest: 'покой', share: (k, p) => `слово ${k} · ${String(p).replace('.', ',')}%` },
  en: { rest: 'rest', share: (k, p) => `word ${k} · ${p}%` },
};
const L = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// Доли слов из примера в strings.js: факта нет и факт известен
const SMEAR = [24, 17, 15, 14, 12, 11, 7];
const PEAK = [97, 1.5, 0.5, 0.5, 0.5, 0, 0];
const N = SMEAR.length, R = 7, PITCH = 19, CHIP = 4, FLOOR = 3, K = 0.95, PART = [0, 4.5, 2.5, 1.2], STAG = 40, PZ = 6;
const X0 = -R - 11, X1 = (N - 1) * PITCH + R + 11, Y = R + 9;

const share = (k, s) => lerp(SMEAR[k], PEAK[k], s);
const height = (p) => (p > 0 ? FLOOR + p * K : 0);
const pct = (p) => Math.round(p * 10) / 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[X0, -Y, -PZ], [X1, Y, -PZ], [X1, -Y, -PZ], [X0, Y, -PZ], [-R, -R, height(100)], [R, R, height(100)]], 200, 166);
  const P = proj(C), front = facing(C);

  let s = clamp(value, 0, 1), pick = 0, act = -2;
  const g = mk('g', {}, svg);
  const [br, bi] = rings(X0, -Y, X1, Y, 9, 2);
  put(solid(g), prism(P, front, br, bi, -PZ, 0));

  const stacks = [];
  for (let k = 0; k < N; k++) {
    const cx = k * PITCH;
    const [spot] = rings(cx - R - 2.2, -R - 2.2, cx + R + 2.2, R + 2.2, R + 2.2, 0.6);
    mk('path', { d: poly(ringAt(P, spot, 0)), class: 'nf lo' }, g);
  }
  for (let k = 0; k < N; k++) {
    const el = solid(g), seams = mk('path', { class: 'nf lo' }, g);
    stacks.push({ el, seams, h: tween(height(share(k, s))), dx: tween(0), drawn: '' });
  }

  function draw(k, now) {
    const st = stacks[k], h = tval(st.h, now), dx = tval(st.dx, now), key = h + ',' + dx;
    if (key === st.drawn) return;
    st.drawn = key;
    const cx = k * PITCH + dx;
    const [ring, inner] = rings(cx - R, -R, cx + R, R, R, 1.2);
    if (h < 0.3) { st.el.sil.setAttribute('d', ''); st.el.cr.setAttribute('d', ''); st.seams.setAttribute('d', ''); return; }
    put(st.el, prism(P, front, ring, inner, 0, h));
    const arc = run(ring, front), d = [];
    for (let z = CHIP; z < h - 1; z += CHIP) d.push(open(ringAt(P, arc, z)));
    st.seams.setAttribute('d', d.join(''));
  }

  // Попадание по позе покоя: столбики не раздвинуты, высота — целевая
  let hits = [];
  const inside = (pts, x, y) => {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
      if (c) { if (sg && c !== sg) return false; sg = c; }
    }
    return true;
  };
  function rehit() {
    hits = stacks.map((_, k) => {
      if (share(k, s) <= 0) return null;
      const [ring] = rings(k * PITCH - R - 2, -R - 2, k * PITCH + R + 2, R + 2, R + 2, 0.6);
      return hull(ringAt(P, ring, 0).concat(ringAt(P, ring, Math.max(height(share(k, s)), 8) + 2)));
    });
  }
  function hit([x, y]) {
    let best = -1, bd = Infinity;
    hits.forEach((hp, k) => {
      if (!hp || !inside(hp, x, y)) return;
      const d = Math.abs(P(k * PITCH, 0, 0)[0] - x);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    stacks.forEach((st, k) => { draw(k, now); if (!tdone(st.h, now) || !tdone(st.dx, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : pick;
    act = a;
    stacks.forEach((st, k) => {
      const d = k - (a < 0 ? k : a);
      tset(st.dx, Math.sign(d) * (PART[Math.abs(d)] ?? PART[PART.length - 1]), now, Math.abs(k - from) * STAG);
      // В покое ярок столбик выбранного слова: его модель и скажет, как бы низко он ни стоял
      st.el.sil.classList.toggle('hi', k === (a < 0 ? pick : a));
    });
    read.textContent = a < 0 ? L.rest : L.share(a + 1, pct(share(a, s)));
    B.wake();
  }

  function retarget() {
    const now = performance.now();
    stacks.forEach((st, k) => tset(st.h, height(share(k, s)), now, Math.abs(k - pick) * STAG));
    rehit();
  }
  rehit();
  setActive(-1, true);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    // pick — номер слова, которое выбрал виджет; без него ярок самый вероятный столбик
    set: (v, chosen = 0) => {
      const nv = clamp(v, 0, 1), np = clamp(Math.round(chosen), 0, N - 1);
      if (nv === s && np === pick) return;
      s = nv; pick = np;
      retarget();
      setActive(act >= 0 && share(act, s) <= 0 ? -1 : act, true);
    },
    destroy: bag.dispose,
  };
}

export default {
  name: 'odds',
  means: 'The model weighs the next word: with a known fact one stack of chips towers, without it the stacks are level and one is still picked.',
  rules: [1, 2, 4, 5, 9],
  range: [0, 0.5, 1],
  tour: [[129, 110], [176, 203], [247, 238], null],
  mount,
};
