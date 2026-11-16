import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/scripts/strings.js';
import { guessSharpness } from '../src/lib/widget-figures.js';

const src = readFileSync(new URL('../src/scripts/figures/odds.js', import.meta.url), 'utf8');
const arr = (name) => JSON.parse(src.match(new RegExp(`const ${name} = (\\[[^\\]]*\\])`))[1]);
const shares = (words, n) => words.map((w) => w[1]).concat(Array(n - words.length).fill(0));

test('столбики фигуры повторяют доли слов из примера', () => {
  for (const lang of ['ru', 'en']) {
    const g = STRINGS[lang].guess;
    assert.deepEqual(arr('SMEAR'), shares(g.unknown.words, arr('SMEAR').length));
    assert.deepEqual(arr('PEAK'), shares(g.known.words, arr('PEAK').length));
  }
});

test('известный факт даёт острое распределение, неизвестный размазанное', () => {
  assert.equal(guessSharpness('known'), 1);
  assert.equal(guessSharpness('unknown'), 0);
});
