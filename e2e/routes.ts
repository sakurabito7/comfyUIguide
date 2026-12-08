import fs from 'node:fs';
import path from 'node:path';

/** 記事の slug は content/topics から読む（記事が増えても E2E を直さなくてよい） */
export const TOPIC_SLUGS = fs
  .readdirSync(path.join(process.cwd(), 'content', 'topics'))
  .filter((file) => file.endsWith('.mdx'))
  .map((file) => file.replace(/\.mdx$/, ''))
  .sort();

export const STATIC_ROUTES = [
  '/',
  '/basics',
  '/engine',
  '/sampling',
  '/recipes',
  '/recipes/model',
  '/recipes/conditioning',
  '/recipes/latent',
  '/recipes/families',
  '/external',
  '/types',
  '/practice',
  '/topics',
  '/about',
];

export const ALL_ROUTES = [...STATIC_ROUTES, ...TOPIC_SLUGS.map((slug) => `/topics/${slug}`)];
