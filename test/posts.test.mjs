import test from 'node:test';
import assert from 'node:assert/strict';
import { feedItems, feedUrl, formatDate, isFilterEmpty, nextFilterType, postLang, postPair, postSlug, postUrl, publishedPosts, rssUrl, searchWithType, tagIndex, tagPair, tagUrl, typeFromSearch } from '../src/lib/posts.mjs';

const BASE = '/g/';
const entry = (id, date, { type = 'note', tags = [], draft = false } = {}) => ({
  id,
  data: { title: `Заголовок ${id}`, date: new Date(date), type, tags, summary: `Кратко ${id}`, draft },
});
const entries = [
  entry('ru/a', '2026-11-07', { type: 'research', tags: ['agents'] }),
  entry('ru/b', '2026-09-18', { type: 'measurement', tags: ['agents', 'local-models'] }),
  entry('ru/c', '2026-10-01', { tags: ['secret'], draft: true }),
  entry('en/a', '2026-11-08', { tags: ['agents'] }),
  entry('en/d', '2026-10-02', { draft: true }),
];

test('язык и slug берутся из id записи', () => {
  assert.equal(postLang('en/a'), 'en');
  assert.equal(postLang('ru/b'), 'ru');
  assert.equal(postSlug('ru/some-post'), 'some-post');
});

test('лента языка: только свои, без черновиков, новые сверху', () => {
  assert.deepEqual(publishedPosts(entries, 'ru').map((p) => p.id), ['ru/a', 'ru/b']);
  assert.deepEqual(publishedPosts(entries, 'ru', { includeDrafts: true }).map((p) => p.id).sort(), ['ru/a', 'ru/b', 'ru/c']);
  assert.deepEqual(publishedPosts([], 'ru'), []);
});

test('при равных датах записи идут по slug', () => {
  const same = [entry('ru/z', '2026-11-07'), entry('ru/m', '2026-11-07'), entry('ru/x', '2026-11-07')];
  assert.deepEqual(publishedPosts(same, 'ru').map((p) => p.id), ['ru/m', 'ru/x', 'ru/z']);
});

test('черновик не попадает ни в теги, ни в RSS; опубликованная запись попадает', () => {
  const posts = publishedPosts(entries, 'ru');
  assert.deepEqual([...tagIndex(posts).keys()], ['agents', 'local-models']);
  const items = feedItems(posts, BASE);
  assert.deepEqual(items.map((item) => item.link), ['/g/posts/a/', '/g/posts/b/']);
  assert.equal(items[0].description, entries[0].data.summary);
  assert.deepEqual(feedItems([], BASE), []);
  assert.deepEqual(feedItems([entries[0], entries[3]], BASE).map((item) => item.link), ['/g/posts/a/', '/g/en/posts/a/']);
});

test('элемент RSS собран из полей записи', () => {
  const [item] = feedItems(publishedPosts(entries, 'ru'), BASE);
  assert.deepEqual(item, {
    title: 'Заголовок ru/a',
    pubDate: entries[0].data.date,
    description: 'Кратко ru/a',
    link: '/g/posts/a/',
    categories: ['agents'],
  });
});

test('индекс тегов: ключи по алфавиту, записи под своим тегом', () => {
  const index = tagIndex(publishedPosts(entries, 'ru'));
  assert.deepEqual(index.get('agents').map((p) => p.id), ['ru/a', 'ru/b']);
  assert.deepEqual(index.get('local-models').map((p) => p.id), ['ru/b']);
});

test('адреса записей, тегов и RSS в обоих языках', () => {
  assert.equal(postUrl(BASE, 'en', 'a'), '/g/en/posts/a/');
  assert.equal(tagUrl(BASE, 'ru', 'agents'), '/g/tags/agents/');
  assert.equal(rssUrl(BASE, 'en'), '/g/en/rss.xml');
  assert.equal(feedUrl(BASE, 'ru'), '/g/posts/');
});

test('переключатель языка: пара, если она опубликована, иначе лента другого языка', () => {
  assert.equal(postPair({ entries, lang: 'ru', slug: 'a', base: BASE }).switchHref, '/g/en/posts/a/');
  assert.equal(postPair({ entries, lang: 'ru', slug: 'b', base: BASE }).switchHref, '/g/en/posts/');
  assert.equal(postPair({ entries, lang: 'en', slug: 'd', base: BASE }).switchHref, '/g/posts/');
  assert.equal(tagPair({ entries, lang: 'ru', tag: 'local-models', base: BASE }).switchHref, '/g/en/posts/');
  assert.equal(tagPair({ entries, lang: 'ru', tag: 'agents', base: BASE }).switchHref, '/g/en/tags/agents/');
  assert.deepEqual(postPair({ entries, lang: 'ru', slug: 'b', base: BASE }), { hasPair: false, switchHref: '/g/en/posts/' });
  assert.deepEqual(tagPair({ entries, lang: 'ru', tag: 'agents', base: BASE }), { hasPair: true, switchHref: '/g/en/tags/agents/' });
});

test('дата печатается по UTC, а не по часовому поясу машины', () => {
  assert.equal(formatDate(new Date('2026-11-07')), '2026-11-07');
  assert.equal(formatDate(new Date('2026-11-07T23:30:00Z')), '2026-11-07');
});

test('фильтр по типу берёт из адреса только известный тип', () => {
  assert.equal(typeFromSearch('?type=research'), 'research');
  assert.equal(typeFromSearch('?type=essay'), null);
  assert.equal(typeFromSearch(''), null);
});

test('нажатие на тип: новый тип выбирается, повторное нажатие и «все» снимают фильтр', () => {
  assert.equal(nextFilterType(null, 'note'), 'note');
  assert.equal(nextFilterType('note', 'research'), 'research');
  assert.equal(nextFilterType('note', 'note'), null);
  assert.equal(nextFilterType('note', null), null);
});

test('строка запроса: тип ставится и снимается, прочие параметры остаются', () => {
  assert.equal(searchWithType('', 'note'), '?type=note');
  assert.equal(searchWithType('?type=note', 'research'), '?type=research');
  assert.equal(searchWithType('?a=1&type=note&b=2', null), '?a=1&b=2');
  assert.equal(searchWithType('?a=1', 'note'), '?a=1&type=note');
  assert.equal(searchWithType('?type=note', null), '');
});

test('пустой фильтр: выбран тип, которого нет ни у одной записи', () => {
  assert.equal(isFilterEmpty(['note', 'research'], 'measurement'), true);
  assert.equal(isFilterEmpty(['note', 'research'], 'note'), false);
  assert.equal(isFilterEmpty(['note'], null), false);
});
