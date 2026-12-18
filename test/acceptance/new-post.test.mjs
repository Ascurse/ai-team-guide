// Приёмка первой облачной задачи: новая запись-черновик на двух языках.
// Не входит в `yarn test`: scripts/check.sh запускает её, только когда ACCEPTANCE=new-post
// (переменная задана в облачном окружении). Схему front matter проверяет сборка Astro.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const POSTS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'content', 'posts');
// Записи, которые были до задачи: новая должна отличаться от них
const EXISTING_SLUGS = ['draft-canary', 'subagents-by-context'];
const MIN_BODY_CHARS = 1500;
const CYRILLIC = /[Ѐ-ӿ]/;

const slugsIn = (lang) =>
  readdirSync(join(POSTS, lang))
    .filter((name) => name.endsWith('.md'))
    .map((name) => name.replace(/\.md$/, ''));

function readPost(lang, slug) {
  const text = readFileSync(join(POSTS, lang, `${slug}.md`), 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert.ok(match, `${lang}/${slug}.md: нет front matter`);
  const [, head, body] = match;
  const field = (name) => head.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'))?.[1].trim();
  return { head, body, field };
}

const newSlugs = slugsIn('ru').filter((slug) => !EXISTING_SLUGS.includes(slug));

test('появилась ровно одна новая запись на русском', () => {
  assert.equal(newSlugs.length, 1, `новые slug в ru/: ${JSON.stringify(newSlugs)}`);
});

test('у новой записи есть пара на английском с тем же slug', () => {
  for (const slug of newSlugs) assert.ok(existsSync(join(POSTS, 'en', `${slug}.md`)), `нет en/${slug}.md`);
});

test('обе версии — черновики', () => {
  for (const slug of newSlugs) {
    for (const lang of ['ru', 'en']) assert.equal(readPost(lang, slug).field('draft'), 'true', `${lang}/${slug}.md: draft не true`);
  }
});

test('дата, тип и теги совпадают в обеих версиях', () => {
  for (const slug of newSlugs) {
    const ru = readPost('ru', slug);
    const en = readPost('en', slug);
    for (const name of ['date', 'type', 'tags']) {
      assert.ok(ru.field(name), `ru/${slug}.md: нет поля ${name}`);
      assert.equal(en.field(name), ru.field(name), `${slug}: поле ${name} различается`);
    }
  }
});

test('у обеих версий есть summary и текст не короче порога', () => {
  for (const slug of newSlugs) {
    for (const lang of ['ru', 'en']) {
      const post = readPost(lang, slug);
      assert.ok(post.field('summary'), `${lang}/${slug}.md: пустой summary`);
      assert.ok(post.body.trim().length >= MIN_BODY_CHARS, `${lang}/${slug}.md: текст короче ${MIN_BODY_CHARS} знаков`);
    }
  }
});

test('в английской версии нет кириллицы', () => {
  for (const slug of newSlugs) {
    const { head, body } = readPost('en', slug);
    assert.ok(!CYRILLIC.test(head + body), `en/${slug}.md: есть кириллица`);
  }
});
