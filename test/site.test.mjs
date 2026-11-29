import test from 'node:test';
import assert from 'node:assert/strict';
import { siteNav } from '../src/lib/site.mjs';

test('до появления записей и главной в шапке нет навигации', () => {
  assert.deepEqual(siteNav({ base: '/g/', lang: 'ru' }), []);
  assert.deepEqual(siteNav({ base: '/g/', lang: 'en' }), []);
});
