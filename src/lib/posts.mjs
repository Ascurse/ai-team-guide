import { langBase, otherLang } from './pages.mjs';
import { POST_TYPES } from './post-types.mjs';

const POSTS_SEGMENT = 'posts/';
const TAGS_SEGMENT = 'tags/';
const RSS_FILE = 'rss.xml';
const TYPE_PARAM = 'type';

export const postLang = (id) => id.split('/')[0];
export const postSlug = (id) => id.split('/').slice(1).join('/');

export const feedUrl = (base, lang) => `${langBase(base, lang)}${POSTS_SEGMENT}`;
export const postUrl = (base, lang, slug) => `${feedUrl(base, lang)}${slug}/`;
export const tagUrl = (base, lang, tag) => `${langBase(base, lang)}${TAGS_SEGMENT}${tag}/`;
export const rssUrl = (base, lang) => `${langBase(base, lang)}${RSS_FILE}`;

function compareText(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

const byNewestThenSlug = (a, b) => b.data.date - a.data.date || compareText(postSlug(a.id), postSlug(b.id));

export function publishedPosts(entries, lang, { includeDrafts = false } = {}) {
  return entries
    .filter((entry) => postLang(entry.id) === lang && (includeDrafts || !entry.data.draft))
    .sort(byNewestThenSlug);
}

export function tagIndex(posts) {
  const index = new Map();
  for (const post of posts) {
    for (const tag of post.data.tags) index.set(tag, [...(index.get(tag) ?? []), post]);
  }
  return new Map([...index].sort(([a], [b]) => compareText(a, b)));
}

// Пара — опубликованная запись (или тег) с тем же slug в другом языке; без пары переключатель ведёт в ленту
export function postPair({ entries, lang, slug, base }) {
  const other = otherLang(lang);
  const hasPair = publishedPosts(entries, other).some((post) => postSlug(post.id) === slug);
  return { hasPair, switchHref: hasPair ? postUrl(base, other, slug) : feedUrl(base, other) };
}

export function tagPair({ entries, lang, tag, base }) {
  const other = otherLang(lang);
  const hasPair = tagIndex(publishedPosts(entries, other)).has(tag);
  return { hasPair, switchHref: hasPair ? tagUrl(base, other, tag) : feedUrl(base, other) };
}

export const postSwitchUrl = (options) => postPair(options).switchHref;
export const tagSwitchUrl = (options) => tagPair(options).switchHref;

export const feedItems = (posts, base) =>
  posts.map((post) => ({
    title: post.data.title,
    pubDate: post.data.date,
    description: post.data.summary,
    link: postUrl(base, postLang(post.id), postSlug(post.id)),
    categories: post.data.tags,
  }));

export const formatDate = (date) => date.toISOString().slice(0, 10);

export function typeFromSearch(search) {
  const type = new URLSearchParams(search).get(TYPE_PARAM);
  return POST_TYPES.includes(type) ? type : null;
}

// Повторное нажатие на выбранный тип снимает фильтр; null — кнопка «все»
export const nextFilterType = (current, pressed) => (pressed === current ? null : pressed);

export const isFilterEmpty = (types, current) => current !== null && !types.includes(current);

export function searchWithType(search, type) {
  const params = new URLSearchParams(search);
  if (type) params.set(TYPE_PARAM, type);
  else params.delete(TYPE_PARAM);
  const query = params.toString();
  return query ? `?${query}` : '';
}
