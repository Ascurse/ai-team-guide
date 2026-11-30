// Ручная проверка собранного сайта после `yarn build && yarn offline`. В CI не входит
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS, OLD_GUIDE_SLUGS, PAGES, guideBase, langBase, pageUrl } from '../src/lib/pages.mjs';
import { postUrl, rssUrl } from '../src/lib/posts.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const OFFLINE = join(ROOT, 'dist-offline');
const BASE = '/ai-team-guide/';
const SITE_URL = 'https://ascurse.github.io/ai-team-guide/';
// Компонентов-виджетов 14, но ModelTree выводит два блока: fig-modeltree и fig-lanes
const OFFLINE_WIDGETS = 15;
const OFFLINE_FILES = ['ai-team-guide.html', 'ai-team-guide.en.html'];
// Черновики-канарейки лежат в src/content/posts и не должны попасть в сборку
const CANARY_SLUG = 'draft-canary';
const CANARY_TITLES = ['Черновик-канарейка', 'Draft canary'];

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const GUIDE_ARTICLE = '<article class="page"';
const WIDGET = /<section class="fig"/g;
const LOCAL_LINK = new RegExp(`\\b(?:href|src)="(${escapeRegExp(BASE)}[^"]*)"`, 'g');
// В офлайн-файле ссылки на сайт переписаны в абсолютные https://…/ai-team-guide/…
const BLOG_LINK = new RegExp(`\\bhref="[^"]*${escapeRegExp(BASE)}(?:en/)?(?:posts|projects)/[^"]*"`, 'g');

const distPath = (url) => join(DIST, decodeURIComponent(url.slice(BASE.length)));
const fileOf = (url) => join(distPath(url), 'index.html');
const count = (text, pattern) => (text.match(pattern) ?? []).length;

const XML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
// Генераторы экранируют по-разному: кавычки в тексте XML часто остаются как есть, апостроф бывает &apos; или &#39;
const xmlForms = (title) => {
  const escape = (pattern) => title.replace(pattern, (char) => XML_ENTITIES[char]);
  const escaped = escape(/[&<>"]/g);
  return [title, escape(/[&<>]/g), escaped.replaceAll("'", '&apos;'), escaped.replaceAll("'", '&#39;')];
};
export const canaryHits = (text, titles = CANARY_TITLES) => titles.filter((title) => xmlForms(title).some((form) => text.includes(form)));

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

function allFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? allFiles(path) : [path];
  });
}

function checkRedirect(lang, slug) {
  const url = pageUrl(langBase(BASE, lang), slug);
  const target = pageUrl(guideBase(BASE, lang), slug);
  const file = fileOf(url);
  if (!existsSync(file)) return [`редирект: ${url}: нет файла`];
  const html = readFileSync(file, 'utf8');
  const targetPattern = escapeRegExp(target);
  const reasons = [
    !html.includes(`<meta http-equiv="refresh" content="0;url=${target}">`) && `нет meta refresh на ${target}`,
    !new RegExp(`<link (?=[^>]*rel="canonical")(?=[^>]*href="(?:https?://[^"/]+)?${targetPattern}")[^>]*>`).test(html) && `нет canonical на ${target}`,
    html.includes(GUIDE_ARTICLE) && 'вместо редиректа страница гайда',
  ].filter(Boolean);
  return reasons.length ? [`редирект: ${url}: ${reasons.join('; ')}`] : [];
}

function checkGuidePage(lang, slug) {
  const url = pageUrl(guideBase(BASE, lang), slug);
  const file = fileOf(url);
  if (!existsSync(file)) return [`страница гайда: ${url}: нет файла`];
  return readFileSync(file, 'utf8').includes(GUIDE_ARTICLE) ? [] : [`страница гайда: ${url}: нет ${GUIDE_ARTICLE}`];
}

function resolves(url) {
  const direct = distPath(url.split(/[#?]/)[0]);
  return (existsSync(direct) && statSync(direct).isFile()) || existsSync(join(direct, 'index.html'));
}

function checkInternalLinks() {
  return htmlFiles(DIST).flatMap((file) => {
    const html = readFileSync(file, 'utf8');
    const broken = [...new Set([...html.matchAll(LOCAL_LINK)].map((match) => match[1]))].filter((url) => !resolves(url));
    return broken.map((url) => `внутренние ссылки: ${file.slice(DIST.length + 1)}: ${url} не найден в dist`);
  });
}

function checkOffline(name) {
  const file = join(OFFLINE, name);
  if (!existsSync(file)) return [`офлайн: ${name}: нет файла, сначала yarn offline`];
  const html = readFileSync(file, 'utf8');
  const widgets = count(html, WIDGET);
  const blogLinks = count(html, BLOG_LINK);
  const langLinks = count(html, /class="btn lang-switch"/g);
  const siteNavs = count(html, /<nav class="site-nav"/g);
  return [
    widgets !== OFFLINE_WIDGETS && `офлайн: ${name}: виджетов ${widgets}, ожидалось ${OFFLINE_WIDGETS}`,
    blogLinks && `офлайн: ${name}: ссылок на /posts/ или /projects/: ${blogLinks}`,
    langLinks !== 1 && `офлайн: ${name}: ссылок lang-switch ${langLinks}, ожидалась 1`,
    siteNavs && `офлайн: ${name}: навигации сайта site-nav: ${siteNavs}`,
  ].filter(Boolean);
}

function checkHome() {
  return [join(DIST, 'index.html'), join(DIST, 'en', 'index.html')]
    .filter((file) => !existsSync(file))
    .map((file) => `главная: нет файла ${file.slice(ROOT.length + 1)}`);
}

function checkDrafts() {
  const pages = LANGS.map((lang) => postUrl(BASE, lang, CANARY_SLUG))
    .filter((url) => existsSync(distPath(url)))
    .map((url) => `черновики: ${url}: страница черновика попала в dist`);
  const mentions = allFiles(DIST).flatMap((file) => {
    const text = readFileSync(file, 'utf8');
    return canaryHits(text).map((title) => `черновики: ${file.slice(DIST.length + 1)}: есть «${title}»`);
  });
  return [...pages, ...mentions];
}

function checkFeed(lang) {
  const url = rssUrl(BASE, lang);
  const file = distPath(url);
  if (!existsSync(file)) return [`rss: ${url}: нет файла`];
  const xml = readFileSync(file, 'utf8');
  const channelLink = `${SITE_URL}${langBase(BASE, lang).slice(BASE.length)}`;
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((match) => match[1]);
  const itemLinks = items.map((item) => item.match(/<link>([^<]*)<\/link>/)?.[1] ?? '');
  const channel = xml.replace(/<item>[\s\S]*?<\/item>/g, '');
  const badLinks = itemLinks.filter((link) => !link.startsWith(SITE_URL) || !resolves(`${BASE}${link.slice(SITE_URL.length)}`));
  return [
    !(xml.includes('<rss') && xml.includes('<channel>')) && `rss: ${url}: не RSS, нет <rss или <channel>`,
    channel.match(/<link>([^<]*)<\/link>/)?.[1] !== channelLink && `rss: ${url}: ссылка канала не ${channelLink}`,
    ...canaryHits(xml).map((title) => `rss: ${url}: есть черновик «${title}»`),
    ...badLinks.map((link) => `rss: ${url}: ссылка записи ${link} не ведёт в dist`),
  ].filter(Boolean);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(DIST)) {
    console.error('нет dist: сначала yarn build && yarn offline');
    process.exit(1);
  }

  const problems = [
    ...LANGS.flatMap((lang) => OLD_GUIDE_SLUGS.flatMap((slug) => checkRedirect(lang, slug))),
    ...LANGS.flatMap((lang) => PAGES.flatMap(({ slug }) => checkGuidePage(lang, slug))),
    ...checkInternalLinks(),
    ...OFFLINE_FILES.flatMap(checkOffline),
    ...checkHome(),
    ...checkDrafts(),
    ...LANGS.flatMap(checkFeed),
  ];
  if (problems.length) {
    const byCategory = Object.entries(Object.groupBy(problems, (problem) => problem.split(':')[0]));
    console.error(problems.join('\n'));
    console.error(`\ncheck:site не пройдена: проблем ${problems.length} (${byCategory.map(([name, list]) => `${name} ${list.length}`).join(', ')})`);
    process.exit(1);
  }
  console.log('check:site пройдена');
}
