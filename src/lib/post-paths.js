import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { langBase, siteBase } from './pages.mjs';
import { feedItems, postPair, postSlug, publishedPosts, tagIndex, tagPair } from './posts.mjs';

const POSTS_COLLECTION = 'posts';
// Пока у сайта нет своего имени, лента подписана заголовком гайда (как в GuidePage.astro)
const FEED_TITLES = { ru: 'Как работать с AI', en: 'How to Work with AI' };

// Черновики видны только в yarn dev, в сборку не попадают
export async function loadPosts(lang) {
  return publishedPosts(await getCollection(POSTS_COLLECTION), lang, { includeDrafts: import.meta.env.DEV });
}

export async function postPaths(lang) {
  const entries = await getCollection(POSTS_COLLECTION);
  const base = siteBase();
  return (await loadPosts(lang)).map((post) => {
    const slug = postSlug(post.id);
    return { params: { slug }, props: { post, ...postPair({ entries, lang, slug, base }) } };
  });
}

export async function tagPaths(lang) {
  const entries = await getCollection(POSTS_COLLECTION);
  const base = siteBase();
  return [...tagIndex(await loadPosts(lang))].map(([tag, posts]) => ({
    params: { tag },
    props: { tag, posts, ...tagPair({ entries, lang, tag, base }) },
  }));
}

// У ленты пара есть всегда: лента другого языка строится и без записей, переключатель берёт её из alternates
export async function feedProps(lang) {
  return { posts: await loadPosts(lang) };
}

// context.site — только домен без base, поэтому адрес канала и ссылки записей собираем от главной языка
export async function rssResponse(context, lang) {
  const base = siteBase();
  const site = new URL(langBase(base, lang), context.site).href;
  const items = feedItems(await loadPosts(lang), base).map((item) => ({ ...item, link: new URL(item.link, site).href }));
  return rss({
    title: FEED_TITLES[lang],
    description: FEED_TITLES[lang],
    site,
    items,
    customData: `<language>${lang}</language>`,
  });
}
