import { Socket } from '@/components/SocketType/SocketType';
import styles from './NodeInterface.module.css';

/**
 * ノードの「入力・出力・ウィジェット」の表。参照元サイトの InterfaceTable に相当する。
 *
 * ComfyUI のノードには3種類の口がある。
 *   入力ソケット … 左側の丸。他のノードの出力を線でつなぐ
 *   ウィジェット … ノードの中の欄。値を直接入れる（入力ソケットに変えることもできる）
 *   出力ソケット … 右側の丸。ここから次のノードへ線を伸ばす
 */

export type SocketRow = {
  /** ソケット名（例: latent_image） */
  name: string;
  /** 型（data/socket-types.ts の id） */
  type: string;
  /** 何を受け取る／渡すか */
  meaning: string;
  /** よくつなぐ相手 */
  connect: string;
  /** 省略できる入力か */
  optional?: boolean;
};

export type WidgetRow = {
  name: string;
  /** 値の種類（例: 整数 0〜、選択肢） */
  valueType: string;
  /** 何を決めるか */
  meaning: string;
  /** 目安の値 */
  typical: string;
  /** 共通作例での値 */
  example?: string;
};

function SocketTable({ kind, rows }: { kind: 'input' | 'output'; rows: SocketRow[] }) {
  const label = kind === 'input' ? '入力ソケット' : '出力ソケット';
  return (
    <section className={styles.group}>
      <h4 className={styles.groupTitle}>
        <span className={styles.badge} data-kind={kind}>
          {label}
        </span>
      </h4>
      <div className="table-scroll" tabIndex={0} role="group" aria-label={`${label}の一覧（表。横にスクロールできます）`}>
        <table>
          <thead>
            <tr>
              <th scope="col">名前</th>
              <th scope="col">型</th>
              <th scope="col">何を{kind === 'input' ? '受け取るか' : '渡すか'}</th>
              <th scope="col">{kind === 'input' ? 'よくつなぐ元' : 'よくつなぐ先'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${kind}-${row.name}`}>
                <th scope="row">
                  <code>{row.name}</code>
                  {row.optional ? <span className={styles.optional}>省略可</span> : null}
                </th>
                <td>
                  <Socket type={row.type} />
                </td>
                <td>{row.meaning}</td>
                <td>{row.connect}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function WidgetTable({ rows }: { rows: WidgetRow[] }) {
  const hasExample = rows.some((row) => row.example !== undefined);
  return (
    <section className={styles.group}>
      <h4 className={styles.groupTitle}>
        <span className={styles.badge} data-kind="widget">
          ウィジェット
        </span>
      </h4>
      <div className="table-scroll" tabIndex={0} role="group" aria-label="ウィジェットの一覧（表。横にスクロールできます）">
        <table>
          <thead>
            <tr>
              <th scope="col">名前</th>
              <th scope="col">値</th>
              <th scope="col">何を決めるか</th>
              <th scope="col">目安</th>
              {hasExample ? <th scope="col">共通作例</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`widget-${row.name}`}>
                <th scope="row">
                  <code>{row.name}</code>
                </th>
                <td>{row.valueType}</td>
                <td>{row.meaning}</td>
                <td className={styles.nowrapCell}>{row.typical}</td>
                {hasExample ? <td>{row.example ? <code>{row.example}</code> : '—'}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function NodeInterface({
  inputs = [],
  widgets = [],
  outputs = [],
}: {
  inputs?: SocketRow[];
  widgets?: WidgetRow[];
  outputs?: SocketRow[];
}) {
  return (
    <div className={styles.wrapper}>
      {inputs.length > 0 ? <SocketTable kind="input" rows={inputs} /> : null}
      {widgets.length > 0 ? <WidgetTable rows={widgets} /> : null}
      {outputs.length > 0 ? <SocketTable kind="output" rows={outputs} /> : null}
    </div>
  );
}
