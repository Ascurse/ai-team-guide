import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ru from '../src/data/cycle.js';
import * as en from '../src/data/en/cycle.js';
import { cycleStation } from '../src/lib/scheme-figures.js';

const src = readFileSync(new URL('../src/scripts/figures/ring.js', import.meta.url), 'utf8');
const list = (re) => JSON.parse(src.match(re)[1].replace(/'/g, '"'));

test('кадр цикла ставит шар на станцию своего этапа', () => {
  assert.deepEqual(ru.CYCLE_FRAMES.map(cycleStation), [0, 1, 2, 3, 4, 2, 3, 5]);
});

test('станции фигуры идут в порядке CYCLE_NODES и называются так же', () => {
  assert.deepEqual(list(/const IDS = (\[[^\]]*\])/), ru.CYCLE_NODES.map((n) => n.id));
  for (const [lang, data] of [['ru', ru], ['en', en]]) {
    assert.deepEqual(list(new RegExp(`${lang}: \\{ rest: '[^']*', names: (\\[[^\\]]*\\])`)), data.CYCLE_NODES.map((n) => n.name), lang);
  }
});

test('отладка в фигуре стоит на внутренней дуге, той самой петле «нет»', () => {
  const loop = ru.CYCLE_EDGES.filter((e) => e.isLoop).map((e) => [e.from, e.to]);
  assert.deepEqual(loop, [['check', 'debug'], ['debug', 'build']]);
  assert.equal(list(/const IDS = (\[[^\]]*\])/)[Number(src.match(/const INNER = (\d+)/)[1])], 'debug');
});
