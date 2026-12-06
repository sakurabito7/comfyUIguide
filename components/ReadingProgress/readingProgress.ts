'use client';

/**
 * 既読記録（localStorage）。
 * 「前提ページが未読の場合に分かる表示」（要件8）のために使う。
 * 将来の学習履歴・ブックマーク機能もこのキーを土台に拡張できる。
 *
 * localStorage は読めない環境（プライベートウィンドウ等）があるため、
 * 例外を握りつぶして「記録なし」として動作を続ける。
 */

export const READ_STORAGE_KEY = 'comfyui-guide:read-topics';

export function loadReadSlugs(): Set<string> {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function markAsRead(slug: string): void {
  try {
    const slugs = loadReadSlugs();
    if (slugs.has(slug)) return;
    slugs.add(slug);
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify([...slugs]));
  } catch {
    // 保存できない環境では既読管理を諦める（表示は既読不明として続行）
  }
}
