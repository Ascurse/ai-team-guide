import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ru from '../src/data/pack.js';
import * as en from '../src/data/en/pack.js';
import { chosenSkills } from '../src/lib/form-figures.js';

const literal = (name) => {
  const src = readFileSync(new URL('../src/scripts/figures/shelf.js', import.meta.url), 'utf8');
  return new Function(`return ${src.match(new RegExp(`^const ${name} = (.+);$`, 'm'))[1]}`)();
};

test('выбранными считаются только отмеченные скиллы, порядок как на странице', () => {
  const picks = [{ id: 'a', checked: true }, { id: 'b', checked: false }, { id: 'c', checked: true }];
  assert.deepEqual(chosenSkills(picks), ['a', 'c']);
  assert.deepEqual(chosenSkills([]), []);
});

test('кассеты в фигуре совпадают со скиллами пака по разделам, без галочки — только ChatGPT', () => {
  const shelves = literal('SHELVES'), nopick = literal('NOPICK');
  for (const data of [ru, en]) {
    assert.deepEqual(nopick, data.PACK_SKILLS.filter((skill) => skill.audience !== 'dev').map((skill) => skill.id));
    assert.deepEqual(shelves, data.PACK_CATEGORIES.map((category) => data.PACK_SKILLS.filter((skill) => skill.category === category.id).map((skill) => skill.id)));
  }
});
