import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ru from '../src/data/brief.js';
import * as en from '../src/data/en/brief.js';
import { filledCount } from '../src/lib/form-figures.js';

const literal = (name, file) => {
  const src = readFileSync(new URL(`../src/scripts/figures/${file}.js`, import.meta.url), 'utf8');
  return new Function(`return ${src.match(new RegExp(`^const ${name} = (.+);$`, 'm'))[1]}`)();
};

test('число заполненных частей постановки — это число включённых битов', () => {
  assert.equal(filledCount(0), 0);
  assert.equal(filledCount(4), 1);
  assert.equal(filledCount(5), 2);
  assert.equal(filledCount(7), 3);
});

test('блоки на планшете идут в порядке частей и по их битам', () => {
  for (const data of [ru, en]) data.BRIEF_PARTS.forEach((part, k) => assert.equal(part.bit, 1 << k));
});

test('подписи блоков в фигуре совпадают с кнопками виджета', () => {
  const names = literal('PARTS', 'brief');
  assert.deepEqual(names.ru, ru.BRIEF_PARTS.map((part) => part.label));
  assert.deepEqual(names.en, en.BRIEF_PARTS.map((part) => part.label));
});
