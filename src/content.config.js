import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { postSchema } from './lib/post-schema.mjs';

// id всегда путь файла (ru/<slug>), что бы ни лежало в front matter
const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '{ru,en}/*.md', generateId: ({ entry }) => entry.replace(/\.md$/, '') }),
  schema: postSchema,
});

export const collections = { posts };
