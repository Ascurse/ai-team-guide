import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OUTPUT_KEEP, PRICES, spendAt } from '../src/lib/sim.js';
import { spendFocus } from '../src/lib/scheme-figures.js';

const src = readFileSync(new URL('../src/scripts/figures/layers.js', import.meta.url), 'utf8');
const astro = readFileSync(new URL('../src/components/SpendMap.astro', import.meta.url), 'utf8');
const list = (re) => JSON.parse(src.match(re)[1].replace(/'/g, '"'));
// Формулу размеров берём из самой фигуры: она обязана считать как spendAt
const sizesAt = new Function(`${src.match(/const SYS = [^\n]*/)[0]}\n${src.match(/function sizesAt[\s\S]*?\n}\n/)[0]}\nreturn sizesAt;`)();

test('слои фигуры весят столько же, сколько слои spendAt', () => {
  const terra = PRICES['GPT-6.1 Terra'];
  for (const turn of [1, 7, 30, 50]) for (const toolsShare of [1, 0.25]) for (const keep of Object.values(OUTPUT_KEEP)) {
    const real = spendAt(turn, terra, { outputsKeep: keep, toolsShare }).layers.map((l) => l.size);
    assert.deepEqual(sizesAt(turn, toolsShare, keep), real, `${turn} ${toolsShare} ${keep}`);
  }
});

test('имена слоёв в фигуре совпадают с подписями виджета', () => {
  for (const lang of ['ru', 'en']) {
    const block = astro.match(new RegExp(`\\n  ${lang}: \\{([\\s\\S]*?)\\n  \\}`))[1];
    const say = (key) => block.match(new RegExp(`\\n    ${key}: '([^']*)'`))[1];
    assert.deepEqual(list(new RegExp(`${lang}: \\{ rest: '[^']*', names: (\\[[^\\]]*\\])`)), ['instructions', 'schemas', 'outputs', 'dialog'].map(say), lang);
  }
});

test('ярок слой, который усыхает от включённого приёма', () => {
  assert.equal(spendFocus({ tools: false, outputs: null }), 2);
  assert.equal(spendFocus({ tools: true, outputs: null }), 1);
  assert.equal(spendFocus({ tools: true, outputs: 'masked' }), 2);
  assert.equal(spendFocus({ tools: false, outputs: 'sandbox' }), 2);
});
