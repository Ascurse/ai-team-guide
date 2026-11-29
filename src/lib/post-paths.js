import { getCollection } from 'astro:content';
import { otherLang } from './pages.mjs';
import { postSlug, postSwitchUrl, publishedPosts } from './posts.mjs';

const POSTS_COLLECTION = 'posts';

const siteBase = () => import.meta.env.BASE_URL.replace(/\/?$/, '/');

// Черновики видны только в yarn dev, в сборку не попадают
export async function loadPosts(lang) {
  return publishedPosts(await getCollection(POSTS_COLLECTION), lang, { includeDrafts: import.meta.env.DEV });
}

export async function postPaths(lang) {
  const entries = await getCollection(POSTS_COLLECTION);
  const pairSlugs = new Set(publishedPosts(entries, otherLang(lang)).map((post) => postSlug(post.id)));
  const base = siteBase();
  return (await loadPosts(lang)).map((post) => {
    const slug = postSlug(post.id);
    return {
      params: { slug },
      props: { post, switchHref: postSwitchUrl({ entries, lang, slug, base }), hasPair: pairSlugs.has(slug) },
    };
  });
}
