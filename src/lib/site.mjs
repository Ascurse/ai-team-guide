import { guideBase } from './pages.mjs';
import { SITE as SITE_EN } from '../data/en/site.js';
import { SITE as SITE_RU } from '../data/site.js';
import { feedUrl } from './posts.mjs';

const SITES = { ru: SITE_RU, en: SITE_EN };

export const siteData = (lang) => SITES[lang];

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
