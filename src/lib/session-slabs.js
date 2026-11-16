// Плиты сессии для фигуры «ступени»: сжатая копия simulate из sim.js для Terra, в тысячных доллара.
// Отдельным файлом без импортов, чтобы стенд hairline/check.mjs мог подставить её целиком; сверка — в test/steps-figure.test.mjs
const CTX0 = 25, STEP = 6, OUT = 7.5, CACHE = 0.1, KEEP = 15, SUMMARY = 75;

export function sessionSlabs(turns, at) {
  const slabs = [];
  let hist = 0, prev = 0;
  for (let turn = 1; turn <= turns; turn++) {
    const compact = turn === at && turn > 1;
    if (compact) { slabs.push({ turn, cost: CACHE * prev + SUMMARY, sum: true }); hist = Math.min(hist, KEEP); }
    hist += STEP;
    const ctx = CTX0 + hist;
    slabs.push({ turn, cost: (turn === 1 || compact ? ctx : CACHE * prev + ctx - prev) + OUT });
    prev = ctx;
  }
  return slabs;
}
