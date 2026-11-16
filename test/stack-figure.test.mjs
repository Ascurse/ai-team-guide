import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, PRICES } from '../src/lib/sim.js';
import { stackSheets } from '../src/lib/widget-figures.js';

const TERRA = PRICES['GPT-6.1 Terra'];

test('в стопке по листу на каждый ход истории', () => {
  assert.equal(stackSheets(simulate(1, {}, TERRA)[0]), 1);
  assert.equal(stackSheets(simulate(30, {}, TERRA)[29]), 30);
  assert.equal(stackSheets(simulate(50, {}, TERRA)[49]), 50);
});

test('после /compact стопка снова тонкая, MCP её не меняет', () => {
  assert.equal(stackSheets(simulate(32, { 32: 'compact' }, TERRA)[31]), 4);
  assert.equal(stackSheets(simulate(20, { 10: 'mcp' }, TERRA)[19]), 20);
});
