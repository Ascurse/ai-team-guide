import { guideBase } from './pages.mjs';
import { feedUrl } from './posts.mjs';

const NAV_LABELS = {
  ru: { guide: 'Гайд', posts: 'Записи' },
  en: { guide: 'Guide', posts: 'Posts' },
};

// Пока нет ни одной опубликованной записи, шапка без навигации: единственный пункт был бы бесполезен
export function siteNav({ base, lang, hasPosts = false }) {
  if (!hasPosts) return [];
  const labels = NAV_LABELS[lang];
  return [
    { key: 'guide', href: guideBase(base, lang), label: labels.guide },
    { key: 'posts', href: feedUrl(base, lang), label: labels.posts },
  ];
}
