import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ru from '../src/data/modeltree.js';
import * as en from '../src/data/en/modeltree.js';
import { hubNode } from '../src/lib/scheme-figures.js';

const src = readFileSync(new URL('../src/scripts/figures/hub.js', import.meta.url), 'utf8');
const list = (re) => JSON.parse(src.match(re)[1].replace(/'/g, '"'));

test('ярок тот узел, о котором говорит шаг: куда уходит работа', () => {
  const ids = ru.TREE_NODES.map((n) => n.id);
  assert.deepEqual(ru.TREE_STEPS.map((s) => ids[hubNode(s)]), ['main', 'jev', 'search', 'decider', 'advisor', 'audit', 'orca', 'jev']);
});

test('у каждого шага есть свой узел в обоих языках', () => {
  for (const tree of [ru, en]) for (const s of tree.TREE_STEPS) assert.ok(hubNode(s) >= 0, s.id);
});

test('имена и модели узлов в фигуре совпадают с TREE_NODES', () => {
  for (const [lang, tree] of [['ru', ru], ['en', en]]) {
    assert.deepEqual(list(new RegExp(`${lang}: \\{ rest: '[^']*', names: (\\[[^\\]]*\\])`)), tree.TREE_NODES.map((n) => n.label), lang);
    assert.deepEqual(list(/const MODELS = (\[[^\]]*\])/), tree.TREE_NODES.map((n) => n.model), lang);
  }
});
