import styles from './CodeFrame.module.css';

/**
 * Level 3（中身）でコードを見せるときの枠。参照元サイトの PythonInterface に相当する。
 * 中身のコードは MDX のコードフェンスで書き、ここでは見出しと共通の注記だけを提供する。
 *
 *   <ApiJson>          … ワークフローを API 形式で書き出したときの、このノードの部分
 *   <CustomNodeDef>    … 同じ入出力を持つノードを自作するとしたらどう書くか（Python）
 */

function CodeFrame({
  children,
  notesTitle,
  notes,
  footnote,
}: {
  children: React.ReactNode;
  notesTitle: string;
  notes: string[];
  footnote: string;
}) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.code}>{children}</div>
      <div className={styles.notes}>
        {notes.length > 0 ? (
          <>
            <p className={styles.notesTitle}>{notesTitle}</p>
            <ul>
              {notes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        ) : null}
        <p className={styles.footnote}>{footnote}</p>
      </div>
    </div>
  );
}

/** API 形式 JSON の枠。読み方の補足（points）を1つ以上書く */
export function ApiJson({ children, points }: { children: React.ReactNode; points: string[] }) {
  return (
    <CodeFrame
      notesTitle="読み方"
      notes={points}
      footnote="API 形式は、メニューの「書き出し（API）」で保存できる形式です。ノード ID（キーの数字）は書き出すたびに変わることがあります。"
    >
      {children}
    </CodeFrame>
  );
}

/** カスタムノードの Python 定義の枠。本体実装から単純化した点（simplifications）を必ず1つ以上書く */
export function CustomNodeDef({
  children,
  simplifications,
}: {
  children: React.ReactNode;
  simplifications: string[];
}) {
  return (
    <CodeFrame
      notesTitle="本体の実装から単純化している点"
      notes={simplifications}
      footnote="入力・出力の宣言の形を掴むための例です。本体のソースそのものではありません。custom_nodes フォルダに置けば動く形にしてあります。"
    >
      {children}
    </CodeFrame>
  );
}
