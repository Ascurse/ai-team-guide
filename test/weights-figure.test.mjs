import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRICES } from '../src/lib/sim.js';
import { weightIndex } from '../src/lib/widget-figures.js';
import { STRINGS } from '../src/scripts/strings.js';

test('гиря модели идёт по возрастанию цены', () => {
  assert.equal(weightIndex('GPT-6 Luna'), 0);
  assert.equal(weightIndex('GPT-6.1 Terra'), 1);
  assert.equal(weightIndex('GPT-6.1 Sol'), 2);
  assert.equal(weightIndex('GPT-6 Astra'), 3);
});

test('у каждой задачи подбора есть своя гиря', () => {
  for (const lang of ['ru', 'en']) for (const t of STRINGS[lang].picker.tasks) assert.ok(weightIndex(t[1]) >= 0, t[1]);
});

test('имена и цены гирь в фигуре совпадают с PRICES', () => {
  const src = readFileSync(new URL('../src/scripts/figures/weights.js', import.meta.url), 'utf8');
  const arr = (name) => JSON.parse(src.match(new RegExp(`const ${name} = (\\[[^\\]]*\\])`))[1].replace(/'/g, '"'));
  const models = Object.keys(PRICES).sort((a, b) => PRICES[a][0] - PRICES[b][0]);
  const terra = PRICES['GPT-6.1 Terra'][0];
  assert.deepEqual(arr('NAMES'), models.map((m) => m.split(' ').pop()));
  assert.deepEqual(arr('COST'), models.map((m) => PRICES[m][0] / terra));
});
