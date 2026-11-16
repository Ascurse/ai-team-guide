import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionSlabs } from '../src/lib/session-slabs.js';
import { PRICES, simulate, compactCurve } from '../src/lib/sim.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test('плиты сессии без сжатия: по одной на ход, первая — полный контекст и ответ', () => {
  const slabs = sessionSlabs(10, 0);
  assert.equal(slabs.length, 10);
  near(slabs[0].cost, 38.5);
  assert.ok(slabs.every((slab) => !slab.sum));
});

test('плиты сессии со сжатием: перед ходом сжатия встаёт плита сводки', () => {
  const slabs = sessionSlabs(10, 5);
  assert.equal(slabs.length, 11);
  assert.deepEqual([slabs[4].turn, slabs[4].sum, slabs[5].turn], [5, true, 5]);
  near(slabs[4].cost, 79.9);
  // после сжатия история срезана до 15K, кэш промахивается: 25 + 15 + 6 и ответ
  near(slabs[5].cost, 53.5);
});

test('плиты сессии сходятся с simulate и compactCurve из sim.js', () => {
  const price = PRICES['GPT-6.1 Terra'];
  for (const [turns, at] of [[40, 0], [40, 5], [40, 30], [39, 39]]) {
    const run = simulate(turns, at ? { [at]: 'compact' } : {}, price);
    const turnSlabs = sessionSlabs(turns, at).filter((slab) => !slab.sum);
    turnSlabs.forEach((slab, i) => near(slab.cost, run[i].cost * 1e3));
    if (!at) continue;
    const total = sessionSlabs(turns, at).reduce((sum, slab) => sum + slab.cost, 0);
    near(total, compactCurve(turns, at, price).compacted.at(-1) * 1e3);
  }
});
