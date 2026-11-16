// Сцена Hairline внутри виджета: рисунок, подпись под указателем и кнопка обхода
import HL from '../vendor/hairline-kernel.js';

const VIEW_BOX = '0 0 400 320';

export function mountFigure(id, spec, value = spec.range[1]) {
  const stage = document.getElementById(id);
  HL.inject(document);
  const svg = HL.mk('svg', { viewBox: VIEW_BOX, 'aria-hidden': 'true' }, stage);
  const figure = spec.mount({ stage, svg, read: document.getElementById(`${id}-read`) }, value);

  const play = document.getElementById(`${id}-play`);
  let tour = null;
  // При «меньше движения» обход не идёт, кнопка была бы пустой
  if (play && HL.reducedMotion()) play.hidden = true;
  else if (play) {
    play.onclick = () => {
      if (tour) { tour.stop(); tour = null; } else tour = HL.tour(stage, spec.tour);
      play.setAttribute('aria-pressed', String(!!tour));
    };
  }
  return figure;
}
