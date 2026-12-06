import Link from 'next/link';
import type { CSSProperties } from 'react';
import { getSocketType, parseSocket } from '@/data/socket-types';
import styles from './SocketType.module.css';

/**
 * データ型のチップ。参照元サイトの Tensor 形状チップに相当する。
 *
 * 色は data/socket-types.ts の定義から取るので、図・一覧・接続練習と必ず一致する。
 * 型名をクリックするとデータ型一覧ページの該当箇所へ移動する。
 */

function socketStyle(typeId: string): CSSProperties {
  const type = getSocketType(typeId);
  if (!type) return {};
  return { '--sock-stroke': type.stroke, '--sock-fill': type.fill } as CSSProperties;
}

/** 型名だけのチップ（本文中で <Socket type="LATENT" /> のように使う） */
export function Socket({ type }: { type: string }) {
  const definition = getSocketType(type);
  return (
    <Link
      href={`/types#type-${type.toLowerCase()}`}
      className={styles.chip}
      style={socketStyle(type)}
      title={definition ? `${definition.label}: ${definition.meaning}` : undefined}
      aria-label={definition ? `${type}（${definition.label}）` : type}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.type}>{type}</span>
    </Link>
  );
}

/** "名前: 型" の宣言を、入力・出力の向き付きで表示するチップ（ページヘッダー用） */
export function SocketChip({
  declaration,
  direction,
}: {
  declaration: string;
  direction: 'input' | 'output';
}) {
  const { name, type } = parseSocket(declaration);
  return (
    <span className={styles.chip} data-direction={direction} style={socketStyle(type)}>
      <span className={styles.direction}>{direction === 'input' ? '入力' : '出力'}</span>
      {name ? <span className={styles.name}>{name}</span> : null}
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.type}>{type}</span>
    </span>
  );
}
