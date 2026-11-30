import test from 'node:test';
import assert from 'node:assert/strict';
import { siteData, siteNav } from '../src/lib/site.mjs';

test('ссылка на записи появляется только там, где есть опубликованная запись', () => {
  assert.deepEqual(siteNav({ base: '/g/', lang: 'ru', hasPosts: false }), []);
  assert.deepEqual(siteNav({ base: '/g/', lang: 'en', hasPosts: true }).map((item) => [item.key, item.href]), [['guide', '/g/en/guides/ai-team/'], ['posts', '/g/en/posts/']]);
});

test('данные сайта берутся по языку страницы', () => {
  assert.equal(siteData('ru').tagline, 'Заметки о работе с AI-агентами: гайды, исследования, инструменты');
  assert.equal(siteData('en').tagline, 'Notes on working with AI agents: guides, research, tools');
  assert.equal(siteData('ru').name, siteData('en').name);
});
