import test from 'node:test';
import assert from 'node:assert/strict';
import { siteNav } from '../src/lib/site.mjs';

test('ссылка на записи появляется только там, где есть опубликованная запись', () => {
  assert.deepEqual(siteNav({ base: '/g/', lang: 'ru', hasPosts: false }), []);
  assert.deepEqual(siteNav({ base: '/g/', lang: 'en', hasPosts: true }).map((item) => [item.key, item.href]), [['guide', '/g/en/guides/ai-team/'], ['posts', '/g/en/posts/']]);
});
