// Поиск черновиков-канареек в собранном сайте; вынесено из check-site.mjs, чтобы тест не запускал сами проверки
// Черновики-канарейки лежат в src/content/posts и не должны попасть в сборку
const CANARY_TITLES = ['Черновик-канарейка', 'Draft canary'];

const XML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
// Генераторы экранируют по-разному: кавычки в тексте XML часто остаются как есть, апостроф бывает &apos; или &#39;
const xmlForms = (title) => {
  const escape = (pattern) => title.replace(pattern, (char) => XML_ENTITIES[char]);
  const escaped = escape(/[&<>"]/g);
  return [title, escape(/[&<>]/g), escaped.replaceAll("'", '&apos;'), escaped.replaceAll("'", '&#39;')];
};

export const canaryHits = (text, titles = CANARY_TITLES) => titles.filter((title) => xmlForms(title).some((form) => text.includes(form)));
