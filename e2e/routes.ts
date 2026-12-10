import fs from "node:fs";
import path from "node:path";

import { MODEL_FAMILIES } from "../data/model-families";

/** 記事の slug は content/topics から読む（記事が増えても E2E を直さなくてよい） */
export const TOPIC_SLUGS = fs
  .readdirSync(path.join(process.cwd(), "content", "topics"))
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => file.replace(/\.mdx$/, ""))
  .sort();

export const STATIC_ROUTES = [
  "/",
  "/basics",
  "/engine",
  "/sampling",
  "/recipes",
  "/recipes/model",
  "/recipes/conditioning",
  "/recipes/latent",
  "/recipes/families",
  "/families",
  // 系統別ワークフローは data/model-families.ts から（系統を足しても E2E を直さなくてよい）
  ...MODEL_FAMILIES.map((family) => `/families/${family.slug}`),
  "/external",
  "/types",
  "/practice",
  "/topics",
  "/about",
];

export const ALL_ROUTES = [
  ...STATIC_ROUTES,
  ...TOPIC_SLUGS.map((slug) => `/topics/${slug}`),
];
