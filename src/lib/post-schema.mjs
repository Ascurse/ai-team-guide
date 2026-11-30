import { z } from 'astro/zod';
import { POST_TYPES } from './post-types.mjs';

// Тег — безопасный сегмент пути и одинаков в обоих языках
export const TAG_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

// Адрес источника становится href: javascript: и прочие схемы не пропускаем
const SOURCE_PROTOCOL = /^https?$/;

const sourceSchema = z.strictObject({
  title: z.string().trim().min(1),
  url: z.url({ protocol: SOURCE_PROTOCOL }),
});

export const postSchema = z
  .strictObject({
    title: z.string().trim().min(1),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    type: z.enum(POST_TYPES),
    tags: z.array(z.string().regex(TAG_PATTERN)).refine((tags) => new Set(tags).size === tags.length, { message: 'теги повторяются' }),
    summary: z.string(),
    sources: z.array(sourceSchema).optional(),
    draft: z.boolean().default(false),
  })
  .refine((post) => post.draft || post.summary.trim() !== '', {
    path: ['summary'],
    message: 'summary обязателен для опубликованной записи',
  });
