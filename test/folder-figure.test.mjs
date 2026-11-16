import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ru from '../src/data/skill.js';
import * as en from '../src/data/en/skill.js';
import { routineIndex, skillLines } from '../src/lib/form-figures.js';

const literal = (name) => {
  const src = readFileSync(new URL('../src/scripts/figures/folder.js', import.meta.url), 'utf8');
  return new Function(`return ${src.match(new RegExp(`^const ${name} = (.+);$`, 'm'))[1]}`)();
};

test('номер рутины берётся по её id, чужой id даёт первую', () => {
  assert.equal(routineIndex(ru.SKILL_ROUTINES, 'report'), 0);
  assert.equal(routineIndex(ru.SKILL_ROUTINES, 'reconcile'), 3);
  assert.equal(routineIndex(ru.SKILL_ROUTINES, 'nope'), 0);
});

test('строки вкладыша: имя одной строкой, описание и границы по предложениям, шаги по числу шагов', () => {
  assert.deepEqual(skillLines({ description: 'Раз. Два.', steps: ['a', 'b', 'c'], limits: 'Нельзя.' }), [1, 2, 3, 1]);
});

test('строки вкладышей в фигуре совпадают с данными обоих языков', () => {
  const lines = literal('LINES');
  for (const data of [ru, en]) assert.deepEqual(lines, data.SKILL_ROUTINES.map(skillLines));
});

test('подписи частей и рутин в фигуре совпадают с виджетом', () => {
  const parts = literal('PARTS'), routines = literal('ROUTINES');
  for (const [lang, data] of [['ru', ru], ['en', en]]) {
    assert.deepEqual(parts[lang], data.SKILL_PARTS.map((part) => part.label));
    assert.deepEqual(routines[lang], data.SKILL_ROUTINES.map((routine) => routine.label));
  }
});
