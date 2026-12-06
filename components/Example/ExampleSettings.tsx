import { EXAMPLE_ROWS } from '@/data/example-workflow';
import styles from './ExampleSettings.module.css';

/**
 * 共通作例の設定表。参照元サイトの <ExampleSentence /> に相当する。
 * highlight にノード名を渡すと、そのノードの行だけを強調する。
 */
export function ExampleSettings({ highlight }: { highlight?: string }) {
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>
        共通作例（このサイトのすべてのページで同じ設定を使います）
      </figcaption>
      <div className="table-scroll" tabIndex={0} role="group" aria-label="共通作例の設定（表。横にスクロールできます）">
        <table>
          <thead>
            <tr>
              <th scope="col">ノード</th>
              <th scope="col">ウィジェット</th>
              <th scope="col">値</th>
              <th scope="col">意味</th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_ROWS.map((row) => (
              <tr
                key={`${row.node}-${row.widget}`}
                className={highlight && row.node.startsWith(highlight) ? styles.active : undefined}
              >
                <td>{row.node}</td>
                <td>
                  <code>{row.widget}</code>
                </td>
                <td className={styles.value}>
                  <code>{row.value}</code>
                </td>
                <td>{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
