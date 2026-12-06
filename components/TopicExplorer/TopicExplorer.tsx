'use client';

import Link from 'next/link';
import MiniSearch from 'minisearch';
import { useMemo, useState } from 'react';
import type { SearchDocument } from '@/lib/content';
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  KIND_LABELS,
  SECTION_LABELS,
  SECTION_ORDER,
  type Category,
  type Kind,
  type Section,
} from '@/lib/schema';
import styles from './TopicExplorer.module.css';

/**
 * 記事一覧の検索と絞り込み（要件10）。
 *
 * 検索対象: タイトル・日本語名・英語名・別名・タグ・要約
 * 絞り込み: カテゴリ / 区分 / 難易度 / 記事の種類
 *
 * インデックスはビルド時に生成した Front Matter 由来のデータなので、
 * 記事を追加するだけで検索対象に入る。
 */

type Filters = {
  category: Category | 'all';
  section: Section | 'all';
  level: 1 | 2 | 3 | 'all';
  kind: Kind | 'all';
};

const INITIAL_FILTERS: Filters = {
  category: 'all',
  section: 'all',
  level: 'all',
  kind: 'all',
};

export function TopicExplorer({ documents }: { documents: SearchDocument[] }) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS);

  const index = useMemo(() => {
    const search = new MiniSearch<SearchDocument>({
      fields: ['title', 'englishTitle', 'nodeClass', 'summary', 'aliases', 'tags'],
      storeFields: ['slug'],
      idField: 'slug',
      searchOptions: { prefix: true, fuzzy: 0.2, boost: { title: 3, englishTitle: 2, aliases: 2 } },
    });
    search.addAll(documents);
    return search;
  }, [documents]);

  const results = useMemo(() => {
    const trimmed = query.trim();
    const matched = trimmed
      ? new Set(index.search(trimmed).map((result) => String(result.id)))
      : null;

    return documents.filter((doc) => {
      if (matched && !matched.has(doc.slug)) return false;
      if (filters.category !== 'all' && doc.category !== filters.category) return false;
      if (filters.section !== 'all' && doc.section !== filters.section) return false;
      if (filters.level !== 'all' && doc.level !== filters.level) return false;
      if (filters.kind !== 'all' && doc.kind !== filters.kind) return false;
      return true;
    });
  }, [documents, filters, index, query]);

  const update = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  // 選択肢は記事から導出する。カテゴリや区分を増やしても、ここを直す必要はない
  const categories = [...new Set(documents.map((d) => d.category))];
  const kinds = [...new Set(documents.map((d) => d.kind))] as Kind[];
  const presentSections = new Set(documents.map((d) => d.section));
  const sections = SECTION_ORDER.filter((section) => presentSections.has(section));

  return (
    <div className={styles.wrapper}>
      <div className={styles.controls}>
        <label className={styles.searchField}>
          <span className={styles.labelText}>キーワード検索</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="例: attention / 正規化 / softmax"
            className={styles.input}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.labelText}>カテゴリ</span>
          <select
            className={styles.select}
            value={filters.category}
            onChange={(event) => update('category', event.target.value as Filters['category'])}
          >
            <option value="all">すべて</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.labelText}>区分</span>
          <select
            className={styles.select}
            value={filters.section}
            onChange={(event) => update('section', event.target.value as Filters['section'])}
          >
            <option value="all">すべて</option>
            {sections.map((section) => (
              <option key={section} value={section}>
                {SECTION_LABELS[section]}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.labelText}>難易度</span>
          <select
            className={styles.select}
            value={String(filters.level)}
            onChange={(event) =>
              update(
                'level',
                event.target.value === 'all'
                  ? 'all'
                  : (Number(event.target.value) as 1 | 2 | 3),
              )
            }
          >
            <option value="all">すべて</option>
            {([1, 2, 3] as const).map((level) => (
              <option key={level} value={level}>
                {DIFFICULTY_LABELS[level]}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.labelText}>記事の種類</span>
          <select
            className={styles.select}
            value={filters.kind}
            onChange={(event) => update('kind', event.target.value as Filters['kind'])}
          >
            <option value="all">すべて</option>
            {kinds.map((kind) => (
              <option key={kind} value={kind}>
                {KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className={styles.count} aria-live="polite">
        {results.length} 件 / 全 {documents.length} 件
      </p>

      {results.length === 0 ? (
        <p className={styles.empty}>
          条件に一致する記事がありません。キーワードを短くするか、絞り込みを「すべて」に戻してください。
        </p>
      ) : (
        <ul className={styles.list}>
          {results.map((doc) => (
            <li key={doc.slug}>
              <Link href={`/topics/${doc.slug}`} className={styles.card}>
                <span className={styles.cardHead}>
                  <span className="section-badge" data-category={doc.category}>
                    {SECTION_LABELS[doc.section]}
                  </span>
                  <span className={styles.level}>{DIFFICULTY_LABELS[doc.level as 1 | 2 | 3]}</span>
                </span>
                <span className={styles.cardTitle}>{doc.title}</span>
                {doc.englishTitle !== doc.title ? (
                  <span className={styles.cardEnglish}>{doc.englishTitle}</span>
                ) : null}
                <span className={styles.cardSummary}>{doc.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
