import test from 'node:test';
import assert from 'node:assert/strict';
import { PACKED_MAX, PACKED_MIN, TURNS, caption, clampPacked, picked, verbatim } from '../src/lib/cardfile.js';
import { STRINGS } from '../src/scripts/strings.js';

const L = { rest: 'rest', summary: (k) => `S1-${k}`, turn: (n) => `T${n}` };

test('число сжатых ходов округляется и не выходит за пределы', () => {
  assert.equal(clampPacked(0), PACKED_MIN);
  assert.equal(clampPacked(99), PACKED_MAX);
  assert.equal(clampPacked(5.6), 6);
});

test('любая карточка блока отвечает как блок целиком, его лицевой карточкой', () => {
  assert.equal(picked(0, 6), 5);
  assert.equal(picked(5, 6), 5);
  assert.equal(picked(6, 6), 6);
  assert.equal(picked(-1, 6), -1);
});

test('подпись: покой, сводка по блоку, номер свежего хода', () => {
  assert.equal(caption(-1, 6, L), 'rest');
  assert.equal(caption(2, 6, L), 'S1-6');
  assert.equal(caption(6, 6, L), 'T7');
  assert.equal(caption(TURNS - 1, 6, L), `T${TURNS}`);
});

test('дословно остаются только ходы после блока', () => {
  assert.equal(verbatim(PACKED_MIN), TURNS - PACKED_MIN);
  assert.equal(verbatim(PACKED_MAX), TURNS - PACKED_MAX);
});

test('строки картотеки есть в обоих языках, английские без кириллицы', () => {
  for (const lang of ['ru', 'en']) {
    const strings = STRINGS[lang].cardfile;
    assert.equal(typeof strings.rest, 'string');
    assert.match(strings.summary(6), /6/);
    assert.match(strings.turn(7), /7/);
    assert.match(strings.inWindow(4), /4/);
  }
  const en = STRINGS.en.cardfile;
  assert.doesNotMatch([en.rest, en.summary(6), en.turn(7), en.inWindow(4)].join(' '), /[А-Яа-яЁё]/);
});
