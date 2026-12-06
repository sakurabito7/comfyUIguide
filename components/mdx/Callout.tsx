import styles from './Callout.module.css';

/**
 * 本文中の注記ボックス。
 * 繰り返し必要になる注意書きは、
 * 文章を各ページに書き写さず専用コンポーネントとして用意する。
 */

type CalloutKind = 'note' | 'warn' | 'misconception' | 'accuracy';

const KIND_LABEL: Record<CalloutKind, string> = {
  note: '補足',
  warn: '注意',
  misconception: 'よくある誤解',
  accuracy: '正確さのための注記',
};

export function Callout({
  kind = 'note',
  title,
  children,
}: {
  kind?: CalloutKind;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <aside className={styles.callout} data-kind={kind}>
      <p className={styles.label}>{title ?? KIND_LABEL[kind]}</p>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}

/** 「よくある誤解 → 実際はこう」の型 */
export function Misconception({
  wrong,
  right,
}: {
  wrong: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <aside className={styles.callout} data-kind="misconception">
      <p className={styles.label}>よくある誤解</p>
      <div className={styles.body}>
        <p className={styles.wrong}>
          <span className={styles.tag}>誤</span>
          {wrong}
        </p>
        <p className={styles.right}>
          <span className={styles.tag}>正</span>
          {right}
        </p>
      </div>
    </aside>
  );
}

/**
 * ComfyUI の版によって画面や名前が変わりうる箇所の注意書き。
 * 全ページ共通の文面なので、ここ1箇所で管理する。
 */
export function VersionNote({ children }: { children?: React.ReactNode }) {
  return (
    <aside className={styles.callout} data-kind="warn">
      <p className={styles.label}>版による違いについて</p>
      <div className={styles.body}>
        <p>
          ComfyUI は更新が速く、メニューの位置・表示名・既定値が版によって変わることがあります。
          このサイトの説明は 2026 年 12 月時点の本体と新しいフロントエンドに基づいています。
          ノードの内部名（<code>class_type</code>）とソケットの型は、表示名よりも変わりにくいので、
          迷ったらそちらで確認してください。
        </p>
        {children}
      </div>
    </aside>
  );
}

/**
 * 説明のための仮の値であることを明示する。
 */
export function IllustrativeValues({ children }: { children?: React.ReactNode }) {
  return (
    <aside className={styles.callout} data-kind="accuracy">
      <p className={styles.label}>説明用の値です</p>
      <div className={styles.body}>
        <p>
          ここに示す数値や画像の変化は、仕組みを説明するために用意した目安です。
          モデル・サンプラー・解像度が変われば結果も変わります。
          同じ seed と同じ設定でも、GPU や版の違いでわずかに異なる絵になることがあります。
        </p>
        {children}
      </div>
    </aside>
  );
}
