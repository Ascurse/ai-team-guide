import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ru from '../src/data/tools.js';
import * as en from '../src/data/en/tools.js';
import { shelfIndex } from '../src/lib/form-figures.js';

const literal = (name) => {
  const src = readFileSync(new URL('../src/scripts/figures/rack.js', import.meta.url), 'utf8');
  return new Function(`return ${src.match(new RegExp(`^const ${name} = (.+);$`, 'm'))[1]}`)();
};

test('полка стойки: все разделы — ноль, раздел — его номер с единицы', () => {
  assert.equal(shelfIndex(ru.TOOL_CATEGORIES, ru.ALL_CATEGORIES_FILTER), 0);
  assert.equal(shelfIndex(ru.TOOL_CATEGORIES, 'agents'), 1);
  assert.equal(shelfIndex(ru.TOOL_CATEGORIES, 'companion'), 4);
  assert.equal(shelfIndex(ru.TOOL_CATEGORIES, 'нет такого'), 0);
});

test('полки стойки совпадают с разделами каталога: подписи и число инструментов', () => {
  const names = literal('SHELVES'), counts = literal('COUNTS');
  for (const [lang, data] of [['ru', ru], ['en', en]]) {
    assert.deepEqual(names[lang], data.TOOL_CATEGORIES.map((category) => category.label));
    assert.deepEqual(counts, data.TOOL_CATEGORIES.map((category) => data.TOOLS.filter((tool) => tool.category === category.id).length));
  }
});
