import test from 'node:test';
import assert from 'node:assert/strict';
import { postSchema } from '../src/lib/post-schema.mjs';

const valid = { title: 'Замер', date: '2026-09-18', type: 'measurement', tags: ['local-models'], summary: 'Что измерили и что вышло.' };
const parse = (patch) => postSchema.safeParse({ ...valid, ...patch });

test('полная запись проходит, дата становится Date, draft по умолчанию false', () => {
  const { success, data } = parse({});
  assert.ok(success);
  assert.ok(data.date instanceof Date);
  assert.equal(data.draft, false);
});

test('опубликованная запись без summary не проходит, черновик проходит', () => {
  assert.equal(parse({ summary: '' }).success, false);
  assert.equal(parse({ summary: '   ' }).success, false);
  assert.equal(parse({ summary: '', draft: true }).success, true);
});

test('тип, теги, источники и лишние поля проверяются', () => {
  assert.equal(parse({ type: 'essay' }).success, false);
  assert.equal(parse({ tags: ['Local Models'] }).success, false);
  assert.equal(parse({ tags: ['модели'] }).success, false);
  assert.equal(parse({ tags: [] }).success, true);
  assert.equal(parse({ sources: [{ title: 'Doc', url: 'not a url' }] }).success, false);
  assert.equal(parse({ sources: [{ title: 'Doc', url: 'https://example.com/a' }] }).success, true);
  assert.equal(parse({ slug: 'other' }).success, false);
  assert.equal(parse({ title: undefined }).success, false);
});

test('адрес источника только http или https', () => {
  const source = (url) => parse({ sources: [{ title: 'Doc', url }] }).success;
  assert.equal(source('javascript:alert(1)'), false);
  assert.equal(source('ftp://x'), false);
  assert.equal(source('https://example.com/a'), true);
});

test('заголовок из одних пробелов не проходит ни у записи, ни у источника', () => {
  assert.equal(parse({ title: '   ' }).success, false);
  assert.equal(parse({ sources: [{ title: '   ', url: 'https://example.com/a' }] }).success, false);
});

test('повторяющиеся теги не проходят', () => {
  assert.equal(parse({ tags: ['a', 'a'] }).success, false);
  assert.equal(parse({ tags: ['a', 'b'] }).success, true);
});
